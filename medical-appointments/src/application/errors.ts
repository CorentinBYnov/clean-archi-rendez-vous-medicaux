export class ConcurrencyConflictError extends Error {
  readonly code = "concurrency-conflict";
  constructor(public readonly doctorId: string) {
    super(`Concurrent modification of the schedule of doctor ${doctorId}`);
  }
}
