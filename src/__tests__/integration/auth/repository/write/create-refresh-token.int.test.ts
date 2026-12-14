import { localDatabase } from '../../../../../infraestructure/db/local/local-database';
import { generateId } from '../../../../../domain/common/utils/generate-id';
import { EErrorCode } from '../../../../../domain/common/errors/enums/EErrorCode';
import { RefreshTokenRepositoryWrite } from '../../../../../infraestructure/repository/auth/refresh-token.repository.write';

const repositoryWrite = new RefreshTokenRepositoryWrite();

describe('When creating refresh token with valid payload', () => {
  it('Should persist and return refresh token as domain object', async () => {
    const refreshToken = {
      id: generateId(),
      userId: generateId(),
      tokenHash: `hash-${Date.now()}`,
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
    };

    const createdToken = await repositoryWrite.createRefreshToken(refreshToken);
    const persistedToken = localDatabase.refreshTokens.findOne({
      id: refreshToken.id,
    });

    expect(createdToken).toMatchObject({
      id: refreshToken.id,
      userId: refreshToken.userId,
      tokenHash: refreshToken.tokenHash,
    });
    expect(persistedToken).not.toBeNull();
  });
});

describe('When creating refresh token with duplicated token hash', () => {
  it('Should throw DATABASE_ERROR', async () => {
    const tokenHash = `hash-duplicate-${Date.now()}`;
    localDatabase.refreshTokens.insert({
      id: generateId(),
      userId: generateId(),
      tokenHash,
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
    });

    await expect(
      repositoryWrite.createRefreshToken({
        id: generateId(),
        userId: generateId(),
        tokenHash,
        expiresAt: new Date(Date.now() + 120_000),
        createdAt: new Date(),
      }),
    ).rejects.toMatchObject({
      status: 500,
      errorCode: EErrorCode.DATABASE_ERROR,
    });
  });
});
