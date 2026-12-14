import supertest from 'supertest';
import { app } from './app.helper';
import { createAuthenticatedUser } from './auth.helper';

/** HTTP client already signed in as a new user. */
export async function signedInApi() {
  const { user, token } = await createAuthenticatedUser();
  const call =
    (method: 'get' | 'post' | 'put' | 'patch' | 'delete') =>
    (path: string, payload?: object) =>
      supertest(app)
        [method](`/api${path}`)
        .set('Authorization', `Bearer ${token}`)
        .send(payload);

  return {
    user,
    get: call('get'),
    post: call('post'),
    put: call('put'),
    patch: call('patch'),
    delete: call('delete'),
  };
}
