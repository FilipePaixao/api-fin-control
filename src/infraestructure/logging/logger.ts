type LogLevel = 'info' | 'warn' | 'error';

const isSilent = () => process.env.LOG_LEVEL === 'silent';

function write(
  level: LogLevel,
  event: string,
  context: Record<string, unknown> = {},
): void {
  if (isSilent()) {
    return;
  }
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    event,
    ...context,
  });
  const stream = level === 'error' ? process.stderr : process.stdout;
  stream.write(`${line}\n`);
}

/** One JSON object per line. Never pass user payloads as context. */
export const logger = {
  info: (event: string, context?: Record<string, unknown>) =>
    write('info', event, context),
  warn: (event: string, context?: Record<string, unknown>) =>
    write('warn', event, context),
  error: (event: string, context?: Record<string, unknown>) =>
    write('error', event, context),
};
