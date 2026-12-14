import type { IUser } from '../entity/interfaces/user.interface';

type MaybeUser = Promise<IUser | null>;

/** Queries. Results never include the password hash unless the name says so. */
export interface IUserRepositoryRead {
  findUserById(id: string): MaybeUser;
  findUserByEmail(email: string): MaybeUser;
  findUserByEmailWithPasswordHash(email: string): MaybeUser;
  findUserByDocument(documentValue: string): MaybeUser;
  listUsers(filter: Partial<IUser>): Promise<IUser[]>;
}
