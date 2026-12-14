import { IUser } from '../../../domain/user/entity/interfaces/user.interface';
import { IUserRepositoryRead } from '../../../domain/user/repository/user.repository.read';
import { localDatabase } from '../../db/local/local-database';
import { guardPersistence } from '../persistence-guard';
import { normalizeEmail, withoutPasswordHash } from './user-record.utils';

export class UserRepositoryRead implements IUserRepositoryRead {
  constructor(private readonly users = localDatabase.users) {}

  findUserById(id: string): Promise<IUser | null> {
    return guardPersistence('users.findById', () =>
      withoutPasswordHash(this.users.findOne({ id })),
    );
  }

  findUserByEmail(email: string): Promise<IUser | null> {
    return guardPersistence('users.findByEmail', () =>
      withoutPasswordHash(this.users.findOne({ email: normalizeEmail(email) })),
    );
  }

  /** Only the login flow needs the hash; every other read leaves it out. */
  findUserByEmailWithPasswordHash(email: string): Promise<IUser | null> {
    return guardPersistence('users.findCredentials', () =>
      this.users.findOne({ email: normalizeEmail(email) }),
    );
  }

  findUserByDocument(documentValue: string): Promise<IUser | null> {
    return guardPersistence('users.findByDocument', () =>
      withoutPasswordHash(
        this.users.findOne((user) => user.document?.value === documentValue),
      ),
    );
  }

  listUsers(filter: Partial<IUser>): Promise<IUser[]> {
    return guardPersistence('users.list', () =>
      this.users.find(filter).map((user) => withoutPasswordHash(user)),
    );
  }
}
