import { Request, Response } from 'express';
import { EErrorCode } from '../../domain/common/errors/enums/EErrorCode';
import { isDomainError } from '../../domain/common/errors/domain-error';
import {
  ErrorCatalog,
  Language,
  SUPPORTED_LANGUAGES,
} from '../../infraestructure/i18n/error-catalog';
import { logger } from '../../infraestructure/logging/logger';

function pickLanguage(req?: Request): Language {
  const accepted = req?.acceptsLanguages([...SUPPORTED_LANGUAGES]);
  return SUPPORTED_LANGUAGES.find((language) => language === accepted) ?? 'en';
}

/** Turns anything thrown by a service into `{ code, error, contextInfo? }`. */
export function respondWithError(error: unknown, res: Response): void {
  const language = pickLanguage(res.req);

  if (isDomainError(error)) {
    const messages =
      ErrorCatalog[error.errorCode] ?? ErrorCatalog[EErrorCode.INTERNAL_ERROR];
    res.status(error.status).json({
      code: error.errorCode,
      error: messages[language],
      ...(error.details ? { contextInfo: error.details } : {}),
    });
    return;
  }

  logger.error('http.unexpected_error', {
    message: error instanceof Error ? error.message : String(error),
  });
  res.status(500).json({
    code: EErrorCode.INTERNAL_ERROR,
    error: ErrorCatalog[EErrorCode.INTERNAL_ERROR][language],
  });
}
