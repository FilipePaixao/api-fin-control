import { EErrorCode } from './enums/EErrorCode';

/** Plain error object thrown by the domain and translated to HTTP at the edge. */
export interface IDomainError {
  status: number;
  errorCode: EErrorCode;
  message?: string;
  details?: Record<string, unknown>;
}

export function isDomainError(error: unknown): error is IDomainError {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const candidate = error as Partial<IDomainError>;
  return (
    typeof candidate.status === 'number' &&
    typeof candidate.errorCode === 'string'
  );
}

export function notFound(
  message: string,
  details?: Record<string, unknown>,
): IDomainError {
  return {
    status: 404,
    errorCode: EErrorCode.RESOURCE_NOT_FOUND,
    message,
    details,
  };
}

export function invalidField(
  message: string,
  details?: Record<string, unknown>,
): IDomainError {
  return { status: 400, errorCode: EErrorCode.FIELD_INVALID, message, details };
}
