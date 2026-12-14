/**
 * Minimal structured logger. Each entry is one JSON line, so Vercel's log search
 * and any log drain (Axiom, Datadog, Better Stack, ...) can filter by `event`,
 * `level` and fields instead of grepping free text.
 *
 * Error-tracking SDKs (e.g. Sentry) can be wired into `error()` later without
 * touching call sites.
 */
type Level = 'info' | 'warn' | 'error';
type Fields = Record<string, unknown>;

function serializeError(err: unknown): Fields {
  if (err instanceof Error) {
    return { errorName: err.name, errorMessage: err.message, stack: err.stack };
  }
  return { error: String(err) };
}

function write(level: Level, event: string, fields?: Fields) {
  const entry = JSON.stringify({ level, event, time: new Date().toISOString(), ...fields });
  if (level === 'error') console.error(entry);
  else if (level === 'warn') console.warn(entry);
  else console.info(entry);
}

export const logger = {
  info: (event: string, fields?: Fields) => write('info', event, fields),
  warn: (event: string, fields?: Fields) => write('warn', event, fields),
  error: (event: string, err?: unknown, fields?: Fields) =>
    write('error', event, { ...fields, ...(err === undefined ? {} : serializeError(err)) }),
};
