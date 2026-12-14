import { IUser } from '../../../domain/user/entity/interfaces/user.interface';

export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

export function withoutPasswordHash<T extends IUser | null>(user: T): T {
  if (user) {
    delete user.passwordHash;
  }
  return user;
}
