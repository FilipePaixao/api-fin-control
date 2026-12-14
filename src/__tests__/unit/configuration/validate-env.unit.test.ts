import { validateEnv } from '../../../configuration/env-constants/validate-env';

describe('When validating the environment', () => {
  it('Should require the signing secret', () => {
    expect(() => validateEnv({})).toThrow(/JWT_SECRET/);
    expect(() => validateEnv({ JWT_SECRET: '   ' })).toThrow(/Missing/);
  });

  it('Should reject a short secret', () => {
    expect(() => validateEnv({ JWT_SECRET: 'short' })).toThrow(
      /at least 32 characters/,
    );
  });

  it('Should accept a long secret', () => {
    expect(() => validateEnv({ JWT_SECRET: 'x'.repeat(32) })).not.toThrow();
  });
});
