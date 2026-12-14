const MIN_SECRET_LENGTH = 32;

/** Refuses to boot with a missing or weak signing secret. */
export function validateEnv(env: NodeJS.ProcessEnv = process.env): void {
  const secret = env.JWT_SECRET?.trim() ?? '';
  if (!secret) {
    throw new Error('Missing required environment variables: JWT_SECRET');
  }
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters`,
    );
  }
}
