import { generateId } from '../../domain/common/utils/generate-id';
import { IUser } from '../../domain/user/entity/interfaces/user.interface';

/** Fictional user. The id is part of the email, so emails never collide. */
export function validUserMock(override: Partial<IUser> = {}): IUser {
  const id = override.id ?? generateId();
  return {
    id,
    name: 'Bento Exemplo',
    email: `bento.${id}@example.com`,
    createdAt: new Date('2026-01-10T12:00:00.000Z'),
    ...override,
  };
}
