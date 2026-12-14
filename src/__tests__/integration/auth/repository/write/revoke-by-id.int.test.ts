import { localDatabase } from '../../../../../infraestructure/db/local/local-database';
import { generateId } from '../../../../../domain/common/utils/generate-id';
import { RefreshTokenRepositoryWrite } from '../../../../../infraestructure/repository/auth/refresh-token.repository.write';

const repositoryWrite = new RefreshTokenRepositoryWrite();

describe('When revoking refresh token by an existing id', () => {
  it('Should set revokedAt in persistence', async () => {
    const token = localDatabase.refreshTokens.insert({
      id: generateId(),
      userId: generateId(),
      tokenHash: `hash-${Date.now()}`,
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
    });

    await repositoryWrite.revokeById(token.id);

    const revokedToken = localDatabase.refreshTokens.findOne({ id: token.id });
    expect(revokedToken?.revokedAt).toBeDefined();
  });
});

describe('When revoking refresh token by a non-existing id', () => {
  it('Should resolve without throwing', async () => {
    await expect(
      repositoryWrite.revokeById(generateId()),
    ).resolves.toBeUndefined();
  });
});
