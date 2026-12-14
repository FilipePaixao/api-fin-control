import { RequestHandler } from 'express';
import { IAuthTokenProvider } from '../../domain/auth/interfaces/auth-token-provider.interface';
import { IDomainError } from '../../domain/common/errors/domain-error';
import { EErrorCode } from '../../domain/common/errors/enums/EErrorCode';
import { respondWithError } from '../http/respond-with-error';

const BEARER_PREFIX = 'Bearer ';

export function createAuthenticateMiddleware(
  authTokenProvider: IAuthTokenProvider,
): RequestHandler {
  return (req, res, next) => {
    const header = req.headers.authorization ?? '';
    const accessToken = header.startsWith(BEARER_PREFIX)
      ? header.slice(BEARER_PREFIX.length).trim()
      : '';

    if (!accessToken) {
      const unauthorized: IDomainError = {
        status: 401,
        errorCode: EErrorCode.AUTH_UNAUTHORIZED,
        message: 'Missing bearer token',
      };
      respondWithError(unauthorized, res);
      return;
    }

    try {
      req.userId = authTokenProvider.verifyAccessToken(accessToken).sub;
    } catch (error) {
      respondWithError(error, res);
      return;
    }
    next();
  };
}
