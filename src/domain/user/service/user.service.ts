import {
  IDomainError,
  invalidField,
  isDomainError,
  notFound,
} from '../../common/errors/domain-error';
import { EErrorCode } from '../../common/errors/enums/EErrorCode';
import { EUserVerificationStatus } from '../entity/enums/EUserVerificationStatus';
import { IAddress } from '../entity/interfaces/address.interface';
import { ISalary } from '../entity/interfaces/salary.interface';
import {
  IOnboardingStatus,
  IUserProfile,
  OnboardingField,
} from '../entity/interfaces/user-profile.interface';
import { IUser, IUserPublicProfile } from '../entity/interfaces/user.interface';
import { toUserPublicProfile, UserServiceEntity } from '../entity/user.entity';
import {
  ICreateUserInput,
  IUpdateProfileInput,
  IUpdateSalaryInput,
  IUserService,
  IUserServiceDependencies,
} from '../interfaces/user.service.interface';
import {
  getCurrentOnboardingField,
  getOnboardingMissingFields,
  isOnboardingComplete,
} from '../utils/user-profile.utils';
import {
  assertFieldAllowedForStatus,
  assertStatusAllowsCompletion,
  getNextStatus,
  resolveVerificationStatus,
} from '../utils/user-verification-state.utils';

const PROFILE_FIELDS = [
  'occupationArea',
  'investmentProfile',
  'livingSituation',
] as const satisfies readonly OnboardingField[];

/** Re-throws domain errors as they are and reports entity errors as a 400. */
function checkInput(validate: () => void): void {
  try {
    validate();
  } catch (error) {
    throw isDomainError(error) ? error : invalidField((error as Error).message);
  }
}

export class UserService implements IUserService {
  private readonly reader: IUserServiceDependencies['userRepositoryRead'];
  private readonly writer: IUserServiceDependencies['userRepositoryWrite'];

  constructor(dependencies: IUserServiceDependencies) {
    this.reader = dependencies.userRepositoryRead;
    this.writer = dependencies.userRepositoryWrite;
  }

  async createUser(input: ICreateUserInput): Promise<IUser> {
    if (await this.reader.findUserByEmail(input.email)) {
      const conflict: IDomainError = {
        status: 409,
        errorCode: EErrorCode.RESOURCE_CONFLICT,
        message: 'Email already in use',
        details: { email: input.email },
      };
      throw conflict;
    }

    return this.writer.createUser(
      new UserServiceEntity({
        ...input,
        createdAt: input.createdAt ?? new Date(),
        profile: {
          verificationStatus: EUserVerificationStatus.PENDING_ADDRESS,
        },
      }),
    );
  }

  listUsers(filter: Partial<IUser> = {}): Promise<IUser[]> {
    return this.reader.listUsers(filter);
  }

  /** Also stores the onboarding status of users saved before it existed. */
  async getUserById(id: string): Promise<IUser> {
    const user = await this.load(id);
    const verificationStatus = resolveVerificationStatus(user.profile);
    if (user.profile?.verificationStatus === verificationStatus) {
      return user;
    }

    const profile: IUserProfile = { ...user.profile, verificationStatus };
    const saved = await this.writer.updateUserById(id, { profile });
    return saved ?? { ...user, profile };
  }

  async getUserByEmail(email: string): Promise<IUser> {
    const user = await this.reader.findUserByEmail(email);
    if (!user) {
      throw notFound('No user with this email', { email });
    }
    return user;
  }

  async updateUserById(id: string, changes: Partial<IUser>): Promise<IUser> {
    const current = await this.load(id);
    return this.save(
      id,
      changes.profile
        ? { ...changes, profile: { ...current.profile, ...changes.profile } }
        : changes,
    );
  }

  async deleteUserById(id: string): Promise<IUser> {
    const user = await this.load(id);
    await this.writer.deleteUserById(id);
    return user;
  }

  async getAuthenticatedProfile(userId: string): Promise<IUserPublicProfile> {
    return toUserPublicProfile(await this.getUserById(userId));
  }

  async updateSalary(
    userId: string,
    input: IUpdateSalaryInput,
  ): Promise<ISalary> {
    const user = await this.load(userId);
    const updatedAt = new Date();
    const salary: ISalary = {
      amount: input.amount,
      currency: input.currency,
      paymentDay: input.paymentDay,
      source: input.source,
      createdAt: user.salary?.createdAt ?? updatedAt,
      updatedAt,
    };
    checkInput(() => UserServiceEntity.validateSalary(salary));

    const saved = await this.save(userId, { salary });
    return saved.salary ?? salary;
  }

  async updateProfileAddress(
    userId: string,
    input: IAddress,
  ): Promise<IAddress> {
    const user = await this.getUserById(userId);
    const address = UserServiceEntity.normalizeAddress(input);
    checkInput(() => UserServiceEntity.validateAddress(address));

    const status = resolveVerificationStatus(user.profile);
    const profile: IUserProfile = { ...user.profile, address };
    // After onboarding the address can change freely, without moving the status.
    if (status !== EUserVerificationStatus.COMPLETED) {
      assertFieldAllowedForStatus(status, 'address');
      profile.verificationStatus = getNextStatus(status);
    }

    const saved = await this.save(userId, { profile });
    return saved.profile?.address ?? address;
  }

  async updateProfile(
    userId: string,
    input: IUpdateProfileInput,
  ): Promise<IUserProfile | undefined> {
    const user = await this.getUserById(userId);
    const status = resolveVerificationStatus(user.profile);
    const sentFields = PROFILE_FIELDS.filter(
      (field) => input[field] !== undefined,
    );
    const isOnboarding = status !== EUserVerificationStatus.COMPLETED;

    if (isOnboarding && sentFields.length !== 1) {
      throw invalidField('Onboarding accepts exactly one field per request');
    }

    const profile: IUserProfile = { ...user.profile };
    for (const field of sentFields) {
      Object.assign(profile, { [field]: input[field] });
    }
    if (input.occupationArea !== undefined) {
      profile.occupationArea = input.occupationArea.trim();
    }
    if (isOnboarding) {
      assertFieldAllowedForStatus(status, sentFields[0]);
      profile.verificationStatus = getNextStatus(status);
    }
    checkInput(() => UserServiceEntity.validateProfile(profile));

    return (await this.save(userId, { profile })).profile;
  }

  async getOnboardingStatus(userId: string): Promise<IOnboardingStatus> {
    const { profile } = await this.getUserById(userId);
    return {
      completed: isOnboardingComplete(profile),
      verificationStatus: resolveVerificationStatus(profile),
      currentField: getCurrentOnboardingField(profile),
      missingFields: getOnboardingMissingFields(profile),
    };
  }

  async completeOnboarding(userId: string): Promise<IOnboardingStatus> {
    const { profile } = await this.getUserById(userId);
    assertStatusAllowsCompletion(resolveVerificationStatus(profile));
    await this.save(userId, {
      profile: {
        ...profile,
        verificationStatus: EUserVerificationStatus.COMPLETED,
        onboardingCompletedAt: new Date(),
      },
    });
    return this.getOnboardingStatus(userId);
  }

  private async load(id: string): Promise<IUser> {
    const user = await this.reader.findUserById(id);
    if (!user) {
      throw notFound('Unknown user', { id });
    }
    return user;
  }

  private async save(id: string, changes: Partial<IUser>): Promise<IUser> {
    const saved = await this.writer.updateUserById(id, changes);
    if (!saved) {
      throw notFound('Unknown user', { id });
    }
    return saved;
  }
}
