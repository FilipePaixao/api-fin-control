import supertest from 'supertest';
import { EUserVerificationStatus } from '../../../domain/user/entity/enums/EUserVerificationStatus';
import { addressMock } from '../../__mocks__/address.mock';
import { app } from '../helpers/app.helper';
import { createAuthenticatedUser } from '../helpers/auth.helper';

const profileAt = (address: Partial<typeof addressMock>) => ({
  address: { ...addressMock, ...address },
  verificationStatus: EUserVerificationStatus.PENDING_OCCUPATION,
});

async function getRegionalProfile(address?: Partial<typeof addressMock>) {
  const { token } = await createAuthenticatedUser(
    address ? { profile: profileAt(address) } : {},
  );
  return supertest(app)
    .get('/api/users/me/regional-profile')
    .set('Authorization', `Bearer ${token}`);
}

describe('GET /api/users/me/regional-profile', () => {
  it('Should combine zip code rent and city averages', async () => {
    const { statusCode, body } = await getRegionalProfile({});

    expect(statusCode).toBe(200);
    expect(body).toMatchObject({
      city: 'Porto Aurora',
      dataSource: 'BLENDED',
      confidence: 'HIGH',
      rentPerM2: { average: 70, median: 68, support: 120 },
      estimatedRent: { studio: 2450, oneBedroom: 3500, twoBedroom: 4900 },
      costOfLivingIndex: 140,
    });
  });

  it('Should fall back to the city, the state and the country', async () => {
    const zipCode = '99999000';
    const city = await getRegionalProfile({ zipCode });
    const state = await getRegionalProfile({ zipCode, city: 'Sem Dados' });
    const country = await getRegionalProfile({
      zipCode,
      city: 'Sem Dados',
      state: 'ZZ',
    });

    expect(city.body.rentPerM2.average).toBe(60);
    expect(state.body.rentPerM2.average).toBe(48);
    expect(country.body.rentPerM2.average).toBe(40);
    expect(country.body.confidence).toBe('LOW');
  });

  it('Should return 404 without an address and 401 without a token', async () => {
    expect((await getRegionalProfile()).statusCode).toBe(404);
    await supertest(app).get('/api/users/me/regional-profile').expect(401);
  });
});

describe('GET /api/address/zip/:zipCode', () => {
  const lookUp = async (zipCode: string) => {
    const { token } = await createAuthenticatedUser();
    return supertest(app)
      .get(`/api/address/zip/${zipCode}`)
      .set('Authorization', `Bearer ${token}`);
  };

  it('Should find an address of the fixture', async () => {
    const { number: _number, ...address } = addressMock;

    const { statusCode, body } = await lookUp('00110-000');

    expect(statusCode).toBe(200);
    expect(body).toEqual(address);
  });

  it('Should tell unknown from malformed zip codes', async () => {
    expect((await lookUp('99999000')).statusCode).toBe(404);
    expect((await lookUp('123')).statusCode).toBe(400);
  });
});
