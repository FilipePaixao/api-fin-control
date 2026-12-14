import { IUser } from '../../../domain/user/entity/interfaces/user.interface';
import { IUserRepositoryWrite } from '../../../domain/user/repository/user.repository.write';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';
import { normalizeEmail, withoutPasswordHash } from './user-record.utils';

export class UserRepositoryWrite implements IUserRepositoryWrite {
  constructor(private readonly users = localDatabase.users) {}

  createUser(userData: IUser): Promise<IUser> {
    return guardPersistence('users.create', () =>
      withoutPasswordHash(
        this.users.insert({
          ...userData,
          email: normalizeEmail(userData.email),
          createdAt: userData.createdAt ?? new Date(),
          updatedAt: new Date(),
        }),
      ),
    );
  }

  updateUserById(id: string, userData: Partial<IUser>): Promise<IUser | null> {
    return guardPersistence('users.update', () =>
      withoutPasswordHash(
        this.users.update(id, {
          ...userData,
          ...(userData.email ? { email: normalizeEmail(userData.email) } : {}),
          updatedAt: new Date(),
        }),
      ),
    );
  }

  deleteUserById(id: string): Promise<IUser | null> {
    return guardPersistence('users.delete', () =>
      withoutPasswordHash(this.users.remove({ id })[0] ?? null),
    );
  }
}
