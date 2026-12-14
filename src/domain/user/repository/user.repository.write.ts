import type { IUser } from '../entity/interfaces/user.interface';

/** Commands. Updates and deletes resolve to `null` when the user is unknown. */
export interface IUserRepositoryWrite {
  createUser(user: IUser): Promise<IUser>;
  updateUserById(id: string, changes: Partial<IUser>): Promise<IUser | null>;
  deleteUserById(id: string): Promise<IUser | null>;
}
