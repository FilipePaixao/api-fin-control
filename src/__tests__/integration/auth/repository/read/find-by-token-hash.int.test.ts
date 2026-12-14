import { localDatabase } from '../../../../../infraestructure/db/local/local-database';
import { generateId } from '../../../../../domain/common/utils/generate-id';
import { RefreshTokenRepositoryRead } from '../../../../../infraestructure/repository/auth/refresh-token.repository.read';

const repositoryRead = new RefreshTokenRepositoryRead();

describe('When finding refresh token by hash and token exists', () => {
  it('Should return refresh token as domain object', async () => {
    const refreshToken = {
      id: generateId(),
      userId: generateId(),
      tokenHash: `hash-${Date.now()}`,
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
    };
    localDatabase.refreshTokens.insert(refreshToken);

    const foundToken = await repositoryRead.findByTokenHash(
      refreshToken.tokenHash,
    );

    expect(foundToken).toMatchObject({
      id: refreshToken.id,
      userId: refreshToken.userId,
      tokenHash: refreshToken.tokenHash,
    });
  });
});

describe('When finding refresh token by hash and token does not exist', () => {
  it('Should return null', async () => {
    const foundToken =
      await repositoryRead.findByTokenHash('unknown-token-hash');
    expect(foundToken).toBeNull();
  });
});
