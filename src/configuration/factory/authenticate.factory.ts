import { createAuthenticateMiddleware } from '../../application/middleware/authenticate.middleware';
import { JwtTokenProvider } from '../../infraestructure/security/jwt-token.provider';

export const createAuthenticate = () =>
  createAuthenticateMiddleware(new JwtTokenProvider());
