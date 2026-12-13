import { ConcurrencyConflictError } from "./errors";

export async function retryOnConflict<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const retryable = error instanceof ConcurrencyConflictError;
      if (!retryable || attempt >= maxAttempts) throw error;
    }
  }
}
