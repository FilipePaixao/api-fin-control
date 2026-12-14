import { createHash } from 'crypto';
import { generateId } from '../../common/utils/generate-id';
import { IDomainError } from '../../common/errors/domain-error';
import { EErrorCode } from '../../common/errors/enums/EErrorCode';
import { IUserRepositoryRead } from '../../user/repository/user.repository.read';
import { IUserRepositoryWrite } from '../../user/repository/user.repository.write';
import {
  RegisterUserServiceEntity,
  toUserPublicProfile,
} from '../../user/entity/user.entity';
import { IRefreshToken } from '../entity/interfaces/refresh-token.interface';
import { IRefreshTokenRepositoryRead } from '../repository/refresh-token.repository.read';
import { IRefreshTokenRepositoryWrite } from '../repository/refresh-token.repository.write';
import { IPasswordHasher } from '../interfaces/password-hasher.interface';
import { IAuthTokenProvider } from '../interfaces/auth-token-provider.interface';
import {
  IAuthService,
  IAuthTokens,
  ILoginUserParams,
  ILogoutParams,
  IParamsAuthService,
  IRefreshSessionParams,
  IRegisterUserParams,
  IRegisterUserResult,
} from '../interfaces/auth.service.interface';
import { isOnboardingRequired } from '../../user/utils/user-profile.utils';
import { EUserVerificationStatus } from '../../user/entity/enums/EUserVerificationStatus';

export class AuthService implements IAuthService {
  private readonly userRepositoryRead: IUserRepositoryRead;
  private readonly userRepositoryWrite: IUserRepositoryWrite;
  private readonly refreshTokenRepositoryRead: IRefreshTokenRepositoryRead;
  private readonly refreshTokenRepositoryWrite: IRefreshTokenRepositoryWrite;
  private readonly passwordHasher: IPasswordHasher;
  private readonly authTokenProvider: IAuthTokenProvider;

  constructor({
    userRepositoryRead,
    userRepositoryWrite,
    refreshTokenRepositoryRead,
    refreshTokenRepositoryWrite,
    passwordHasher,
    authTokenProvider,
  }: IParamsAuthService) {
    this.userRepositoryRead = userRepositoryRead;
    this.userRepositoryWrite = userRepositoryWrite;
    this.refreshTokenRepositoryRead = refreshTokenRepositoryRead;
    this.refreshTokenRepositoryWrite = refreshTokenRepositoryWrite;
    this.passwordHasher = passwordHasher;
    this.authTokenProvider = authTokenProvider;
  }

  async registerUser(
    params: IRegisterUserParams,
  ): Promise<IRegisterUserResult> {
    const existingUserByEmail = await this.userRepositoryRead.findUserByEmail(
      params.email,
    );
    if (existingUserByEmail) {
      throw {
        status: 409,
        errorCode: EErrorCode.RESOURCE_CONFLICT,
        message: 'A user with this email already exists',
        details: { field: 'email' },
      } as IDomainError;
    }

    if (params.document) {
      const existingUserByDocument =
        await this.userRepositoryRead.findUserByDocument(params.document.value);
      if (existingUserByDocument) {
        throw {
          status: 409,
          errorCode: EErrorCode.RESOURCE_CONFLICT,
          message: 'A user with this document already exists',
          details: { field: 'document', documentType: params.document.type },
        } as IDomainError;
      }
    }

    if (!params.document) {
      throw {
        status: 400,
        errorCode: EErrorCode.FIELD_INVALID,
        message: 'Document is required',
      } as IDomainError;
    }

    const passwordHash = await this.passwordHasher.hash(params.password);
    const userEntity = new RegisterUserServiceEntity({
      name: params.name,
      email: params.email,
      password: params.password,
      document: params.document,
      age: params.age,
      passwordHash,
    });
    const createdUser = await this.userRepositoryWrite.createUser({
      ...userEntity,
      profile: {
        verificationStatus: EUserVerificationStatus.PENDING_ADDRESS,
      },
    });
    const tokens = await this.issueAuthTokens(createdUser.id);
    const user = toUserPublicProfile(createdUser);

    return {
      user,
      ...tokens,
      onboardingRequired: isOnboardingRequired(createdUser.profile),
    };
  }

  async loginUser(params: ILoginUserParams): Promise<IAuthTokens> {
    const user = await this.userRepositoryRead.findUserByEmailWithPasswordHash(
      params.email.trim().toLowerCase(),
    );
    if (!user?.passwordHash) {
      throw this.invalidCredentialsError();
    }

    const isPasswordValid = await this.passwordHasher.compare(
      params.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw this.invalidCredentialsError();
    }

    return this.issueAuthTokens(user.id);
  }

  async refreshSession(params: IRefreshSessionParams): Promise<IAuthTokens> {
    const storedRefreshToken = await this.findActiveRefreshToken(
      params.refreshToken,
    );
    await this.refreshTokenRepositoryWrite.revokeById(storedRefreshToken.id);
    return this.issueAuthTokens(storedRefreshToken.userId);
  }

  async logout(params: ILogoutParams): Promise<void> {
    const tokenHash = this.hashRefreshToken(params.refreshToken);
    const storedRefreshToken =
      await this.refreshTokenRepositoryRead.findByTokenHash(tokenHash);

    if (!storedRefreshToken || storedRefreshToken.revokedAt) {
      return;
    }

    await this.refreshTokenRepositoryWrite.revokeById(storedRefreshToken.id);
  }

  private async issueAuthTokens(userId: string): Promise<IAuthTokens> {
    const { token: accessToken, expiresIn } =
      this.authTokenProvider.generateAccessToken(userId);
    const refreshTokenValue =
      this.authTokenProvider.generateRefreshTokenValue();
    const tokenHash = this.hashRefreshToken(refreshTokenValue);

    const refreshTokenEntity: IRefreshToken = {
      id: generateId(),
      userId,
      tokenHash,
      expiresAt: this.authTokenProvider.getRefreshTokenExpiresAt(),
      createdAt: new Date(),
    };

    await this.refreshTokenRepositoryWrite.createRefreshToken(
      refreshTokenEntity,
    );

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      expiresIn,
    };
  }

  private async findActiveRefreshToken(
    refreshToken: string,
  ): Promise<IRefreshToken> {
    const tokenHash = this.hashRefreshToken(refreshToken);
    const storedRefreshToken =
      await this.refreshTokenRepositoryRead.findByTokenHash(tokenHash);

    if (!storedRefreshToken) {
      throw {
        status: 401,
        errorCode: EErrorCode.AUTH_UNAUTHORIZED,
        message: 'Invalid refresh token',
      } as IDomainError;
    }

    if (storedRefreshToken.revokedAt) {
      throw {
        status: 401,
        errorCode: EErrorCode.AUTH_TOKEN_REVOKED,
        message: 'Refresh token has been revoked',
      } as IDomainError;
    }

    if (storedRefreshToken.expiresAt.getTime() <= Date.now()) {
      throw {
        status: 401,
        errorCode: EErrorCode.AUTH_TOKEN_EXPIRED,
        message: 'Refresh token has expired',
      } as IDomainError;
    }

    return storedRefreshToken;
  }

  private hashRefreshToken(refreshToken: string): string {
    return createHash('sha256').update(refreshToken).digest('hex');
  }

  private invalidCredentialsError(): IDomainError {
    return {
      status: 401,
      errorCode: EErrorCode.AUTH_INVALID_CREDENTIALS,
      message: 'Invalid email or password',
    } as IDomainError;
  }
}
