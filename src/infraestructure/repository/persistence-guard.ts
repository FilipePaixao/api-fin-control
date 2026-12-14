import { EErrorCode } from '../../domain/common/errors/enums/EErrorCode';
import { IDomainError } from '../../domain/common/errors/domain-error';
import { logger } from '../logging/logger';

/** Runs a storage operation and hides its internals behind DATABASE_ERROR. */
export async function guardPersistence<T>(
  operation: string,
  run: () => T,
): Promise<T> {
  try {
    return run();
  } catch (error) {
    logger.error('persistence.failed', {
      operation,
      reason: error instanceof Error ? error.message : String(error),
    });
    const failure: IDomainError = {
      status: 500,
      errorCode: EErrorCode.DATABASE_ERROR,
    };
    throw failure;
  }
}

/** Comparator for optional dates, newest first and missing dates last. */
export function newestFirst(a?: Date, b?: Date): number {
  return (b?.getTime() ?? -Infinity) === (a?.getTime() ?? -Infinity)
    ? 0
    : (b?.getTime() ?? -Infinity) - (a?.getTime() ?? -Infinity);
}
