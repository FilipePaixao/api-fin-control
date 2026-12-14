import { IRefreshToken } from '../../../domain/auth/entity/interfaces/refresh-token.interface';
import { IRefreshTokenRepositoryRead } from '../../../domain/auth/repository/refresh-token.repository.read';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';

export class RefreshTokenRepositoryRead implements IRefreshTokenRepositoryRead {
  constructor(private readonly tokens = localDatabase.refreshTokens) {}

  findByTokenHash(tokenHash: string): Promise<IRefreshToken | null> {
    return guardPersistence('refreshTokens.findByHash', () =>
      this.tokens.findOne({ tokenHash }),
    );
  }
}
