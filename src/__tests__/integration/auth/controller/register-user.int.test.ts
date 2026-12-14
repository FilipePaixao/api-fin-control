import { localDatabase } from '../../../../infraestructure/db/local/local-database';
import supertest from 'supertest';
import { app } from '../../helpers/app.helper';
import { EDocumentType } from '../../../../domain/user/entity/enums/EDocumentType';

const registerPayload = {
  name: 'Marina Teste',
  email: 'marina.register@example.com',
  password: 'StrongPassword123',
  document: { type: EDocumentType.CPF, value: '12345678901' },
  age: 25,
};

describe('when registering a user via auth', () => {
  it('should register user without exposing password hash', async () => {
    const { body, statusCode } = await supertest(app)
      .post('/api/auth/register')
      .send(registerPayload);

    const userInDatabase = localDatabase.users.findOne({
      email: registerPayload.email,
    });

    expect(statusCode).toBe(201);
    expect(body).toMatchObject({
      user: {
        name: registerPayload.name,
        email: registerPayload.email,
        document: registerPayload.document,
        onboardingRequired: true,
      },
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
      expiresIn: expect.any(Number),
      onboardingRequired: true,
    });
    expect(body.user.passwordHash).toBeUndefined();
    expect(userInDatabase?.passwordHash).toBeDefined();
    expect(userInDatabase?.passwordHash).not.toBe(registerPayload.password);
  });

  it('should return conflict when email is duplicated', async () => {
    await supertest(app).post('/api/auth/register').send(registerPayload);

    const { statusCode } = await supertest(app)
      .post('/api/auth/register')
      .send({
        ...registerPayload,
        document: { type: EDocumentType.CPF, value: '98765432100' },
      });

    expect(statusCode).toBe(409);
  });
});
