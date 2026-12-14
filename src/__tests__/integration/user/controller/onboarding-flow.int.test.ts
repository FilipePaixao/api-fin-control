import supertest from 'supertest';
import { EErrorCode } from '../../../../domain/common/errors/enums/EErrorCode';
import { EInvestmentProfile } from '../../../../domain/user/entity/enums/EInvestmentProfile';
import { ELivingSituation } from '../../../../domain/user/entity/enums/ELivingSituation';
import { EUserVerificationStatus } from '../../../../domain/user/entity/enums/EUserVerificationStatus';
import { addressMock } from '../../../__mocks__/address.mock';
import { app } from '../../helpers/app.helper';
import { uniqueRegisterPayload } from '../../helpers/auth.helper';

async function startOnboarding() {
  const { body } = await supertest(app)
    .post('/api/auth/register')
    .send(uniqueRegisterPayload())
    .expect(201);
  const authorization = `Bearer ${body.accessToken}`;
  const call = (
    method: 'get' | 'put' | 'post',
    path: string,
    payload?: object,
  ) =>
    supertest(app)
      [method](`/api/users/me/${path}`)
      .set('Authorization', authorization)
      .send(payload);

  return {
    status: async () => (await call('get', 'onboarding').expect(200)).body,
    sendAddress: () => call('put', 'profile/address', addressMock),
    sendProfile: (payload: object) => call('put', 'profile', payload),
    complete: () => call('post', 'onboarding/complete'),
  };
}

describe('Onboarding', () => {
  it('Should go through every step in order', async () => {
    const onboarding = await startOnboarding();
    expect(await onboarding.status()).toEqual({
      completed: false,
      verificationStatus: EUserVerificationStatus.PENDING_ADDRESS,
      currentField: 'address',
      missingFields: [
        'address',
        'occupationArea',
        'investmentProfile',
        'livingSituation',
      ],
    });

    await onboarding.sendAddress().expect(200);
    expect((await onboarding.status()).currentField).toBe('occupationArea');

    await onboarding.sendProfile({ occupationArea: 'Tecnologia' }).expect(200);
    await onboarding
      .sendProfile({ investmentProfile: EInvestmentProfile.MODERATE })
      .expect(200);
    await onboarding
      .sendProfile({ livingSituation: ELivingSituation.WITH_PARENTS })
      .expect(200);
    expect(await onboarding.status()).toMatchObject({
      verificationStatus: EUserVerificationStatus.READY_TO_COMPLETE,
      missingFields: [],
    });

    const { body } = await onboarding.complete().expect(200);
    expect(body).toMatchObject({
      completed: true,
      verificationStatus: EUserVerificationStatus.COMPLETED,
      missingFields: [],
    });
  });

  it('Should refuse steps out of order', async () => {
    const onboarding = await startOnboarding();

    const early = await onboarding
      .sendProfile({ occupationArea: 'Tecnologia' })
      .expect(400);
    const unfinished = await onboarding.complete().expect(400);

    expect(early.body.code).toBe(EErrorCode.ONBOARDING_INVALID_STATE);
    expect(unfinished.body.code).toBe(EErrorCode.ONBOARDING_INVALID_STATE);
  });

  it('Should refuse two fields in the same step', async () => {
    const onboarding = await startOnboarding();
    await onboarding.sendAddress().expect(200);

    await onboarding
      .sendProfile({
        occupationArea: 'Tecnologia',
        investmentProfile: EInvestmentProfile.MODERATE,
      })
      .expect(400);
  });
});
