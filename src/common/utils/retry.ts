export interface RetryOptions {
  retries?: number;
  baseMs?: number;
  factor?: number;
  onRetry?: (error: unknown, attempt: number) => void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Run `fn`, retrying on rejection with exponential backoff.
 * Used to absorb transient provider/network errors in agents.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: RetryOptions = {},
): Promise<T> {
  const { retries = 2, baseMs = 500, factor = 2, onRetry } = opts;
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt === retries) break;
      onRetry?.(error, attempt + 1);
      await sleep(baseMs * Math.pow(factor, attempt));
    }
  }
  throw lastError;
}
