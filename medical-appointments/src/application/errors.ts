export abstract class ApplicationError extends Error {
  abstract readonly code: string;
}

export class ConcurrencyConflictError extends ApplicationError {
  readonly code = "concurrency-conflict";
  constructor(public readonly doctorId: string) {
    super(`Concurrent modification of the schedule of doctor ${doctorId}`);
  }
}

export class ScheduleNotFoundError extends ApplicationError {
  readonly code = "schedule-not-found";
  constructor(public readonly doctorId: string) {
    super(`Schedule not found for doctor: ${doctorId}`);
  }
}

export class AppointmentNotFoundError extends ApplicationError {
  readonly code = "appointment-not-found";
  constructor(public readonly appointmentId: string) {
    super(`Appointment not found: ${appointmentId}`);
  }
}
