import supertest from 'supertest';
import { EErrorCode } from '../../../../domain/common/errors/enums/EErrorCode';
import { ErrorCatalog } from '../../../../infraestructure/i18n/error-catalog';
import { validUserMock } from '../../../__mocks__/user.mock';
import { app } from '../../helpers/app.helper';

const api = supertest(app);

async function createUser() {
  const user = validUserMock();
  await api.post('/api/users').send(user).expect(201);
  return user;
}

describe('POST /api/users', () => {
  it('Should create a user', async () => {
    const { id, name, email } = validUserMock();

    const { body } = await api
      .post('/api/users')
      .send({ id, name, email })
      .expect(201);

    expect(body).toMatchObject({ id, name, email });
  });

  it('Should list what is missing in the payload', async () => {
    const { body } = await api.post('/api/users').send({}).expect(400);

    expect(body.errors).toHaveLength(3);
  });

  it('Should refuse an email in use', async () => {
    const { email } = await createUser();

    const { body } = await api
      .post('/api/users')
      .send(validUserMock({ email }))
      .expect(409);

    expect(body.code).toBe(EErrorCode.RESOURCE_CONFLICT);
  });
});

describe('GET /api/users', () => {
  it.each(['BACKOFFICE', 'admin', 'OTHER, ADMIN'])(
    'Should list the users for the group %s',
    async (groups) => {
      const { id } = await createUser();

      const { body } = await api
        .get('/api/users')
        .set('x-user-groups', groups)
        .expect(200);

      expect(body).toEqual([expect.objectContaining({ id })]);
    },
  );

  it('Should reject callers without an allowed group', async () => {
    await api.get('/api/users').expect(400);
    await api.get('/api/users').set('x-user-groups', 'OTHER').expect(403);
  });
});

describe('/api/users/:id', () => {
  it('Should read, change and delete a user', async () => {
    const { id, name, email } = await createUser();
    const url = `/api/users/${id}`;

    const found = await api.get(url).expect(200);
    const changed = await api.put(url).send({ name: 'Outro' }).expect(200);
    await api.delete(url).expect(200);

    expect(found.body).toMatchObject({ id, name, email });
    expect(changed.body).toMatchObject({ id, name: 'Outro', email });
    await api.get(url).expect(404);
  });

  it('Should ignore fields that are not part of the contract', async () => {
    const { id } = await createUser();

    const { body } = await api
      .put(`/api/users/${id}`)
      .send({ name: 'Outro', salary: { amount: 1, currency: 'BRL' } })
      .expect(200);

    expect(body.salary).toBeUndefined();
  });

  it.each([
    ['en', 'en'],
    ['pt-BR', 'pt-BR'],
    ['es', 'es'],
    ['fr', 'en'],
  ] as const)(
    'Should answer an unknown id in the accepted language %s',
    async (accepted, expected) => {
      const { body } = await api
        .get('/api/users/unknown')
        .set('Accept-Language', accepted)
        .expect(404);

      expect(body).toMatchObject({
        code: EErrorCode.RESOURCE_NOT_FOUND,
        error: ErrorCatalog[EErrorCode.RESOURCE_NOT_FOUND][expected],
      });
      await api.put('/api/users/unknown').send({ name: 'X' }).expect(404);
      await api.delete('/api/users/unknown').expect(404);
    },
  );
});
