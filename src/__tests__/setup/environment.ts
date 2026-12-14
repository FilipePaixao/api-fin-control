// Runs before any module is imported, so no test can touch real settings.
Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  LOCAL_DATA_DIR: ':memory:',
  JWT_SECRET: 'test-only-secret-with-more-than-32-characters',
  JWT_ACCESS_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '7d',
});
