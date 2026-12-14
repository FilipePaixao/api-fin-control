import { generateId } from '../../../domain/common/utils/generate-id';
import { EErrorCode } from '../../../domain/common/errors/enums/EErrorCode';
import { EDocumentType } from '../../../domain/user/entity/enums/EDocumentType';
import { UserRepositoryRead } from '../../../infraestructure/repository/user/user.repository.read';
import { UserRepositoryWrite } from '../../../infraestructure/repository/user/user.repository.write';
import { validUserMock } from '../../__mocks__/user.mock';

const reader = new UserRepositoryRead();
const writer = new UserRepositoryWrite();
const databaseError = { status: 500, errorCode: EErrorCode.DATABASE_ERROR };

describe('User repositories', () => {
  it('Should find a stored user by id, email and document', async () => {
    const document = { type: EDocumentType.CPF, value: '00000000191' };
    const user = await writer.createUser(validUserMock({ document }));

    await expect(reader.findUserById(user.id)).resolves.toEqual(user);
    await expect(
      reader.findUserByEmail(user.email.toUpperCase()),
    ).resolves.toEqual(user);
    await expect(reader.findUserByDocument(document.value)).resolves.toEqual(
      user,
    );
  });

  it('Should return null for unknown users', async () => {
    const id = generateId();

    await expect(reader.findUserById(id)).resolves.toBeNull();
    await expect(reader.findUserByEmail('no@example.com')).resolves.toBeNull();
    await expect(writer.updateUserById(id, { name: 'X' })).resolves.toBeNull();
    await expect(writer.deleteUserById(id)).resolves.toBeNull();
  });

  it('Should expose the password hash to the credentials query only', async () => {
    const { id, email } = await writer.createUser(
      validUserMock({ passwordHash: 'hash' }),
    );

    const credentials = await reader.findUserByEmailWithPasswordHash(email);
    const [listed] = await reader.listUsers({});

    expect(credentials?.passwordHash).toBe('hash');
    expect(await reader.findUserById(id)).not.toHaveProperty('passwordHash');
    expect(listed).not.toHaveProperty('passwordHash');
  });

  it('Should keep the password hash when other fields change', async () => {
    const { id, email } = await writer.createUser(
      validUserMock({ passwordHash: 'hash' }),
    );

    const updated = await writer.updateUserById(id, { name: 'Novo Nome' });
    const credentials = await reader.findUserByEmailWithPasswordHash(email);

    expect(updated?.name).toBe('Novo Nome');
    expect(credentials?.passwordHash).toBe('hash');
  });

  it('Should filter the list', async () => {
    const wanted = await writer.createUser(validUserMock({ name: 'Alvo' }));
    await writer.createUser(validUserMock());

    await expect(reader.listUsers({ name: 'Alvo' })).resolves.toEqual([wanted]);
  });

  it('Should refuse a repeated or malformed email', async () => {
    const { email } = await writer.createUser(validUserMock());

    await expect(
      writer.createUser(validUserMock({ email })),
    ).rejects.toMatchObject(databaseError);
    await expect(
      writer.createUser(validUserMock({ email: 'not-an-email' })),
    ).rejects.toMatchObject(databaseError);
  });

  it('Should delete a user', async () => {
    const { id } = await writer.createUser(validUserMock());

    await expect(writer.deleteUserById(id)).resolves.toMatchObject({ id });
    await expect(reader.findUserById(id)).resolves.toBeNull();
  });
});
