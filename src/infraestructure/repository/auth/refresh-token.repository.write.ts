import { IRefreshToken } from '../../../domain/auth/entity/interfaces/refresh-token.interface';
import { IRefreshTokenRepositoryWrite } from '../../../domain/auth/repository/refresh-token.repository.write';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';

export class RefreshTokenRepositoryWrite implements IRefreshTokenRepositoryWrite {
  constructor(private readonly tokens = localDatabase.refreshTokens) {}

  createRefreshToken(refreshToken: IRefreshToken): Promise<IRefreshToken> {
    return guardPersistence('refreshTokens.create', () =>
      this.tokens.insert(refreshToken),
    );
  }

  async revokeById(id: string): Promise<void> {
    await guardPersistence('refreshTokens.revoke', () =>
      this.tokens.update(id, { revokedAt: new Date() }),
    );
  }
}
