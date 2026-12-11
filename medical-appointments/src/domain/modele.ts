// Errors ----------------------------------------------------------------------

export abstract class DomainError extends Error {
  abstract readonly code: string;
}

export class InvalidTimeSlotError extends DomainError {
  readonly code = "invalid-time-slot";
  constructor(public readonly start: Date, public readonly end: Date) {
    super(`Invalid time slot: start (${start}) is not before end (${end})`);
  }
}

export class SlotAlreadyBookedError extends DomainError {
  readonly code = "slot-already-booked";
  constructor() {
    super("This time slot is already booked");
  }
}

export class AppointmentNotFoundError extends DomainError {
  readonly code = "appointment-not-found";
  constructor(public readonly appointmentId: string) {
    super(`Appointment not found: ${appointmentId}`);
  }
}

export class ScheduleNotFoundError extends DomainError {
  readonly code = "schedule-not-found";
  constructor(public readonly doctorId: string) {
    super(`Schedule not found for doctor: ${doctorId}`);
  }
}

// Domain ----------------------------------------------------------------------

export type AppointmentStatus = "Booked" | "Cancelled";

export interface Appointment {
  readonly id: string;
  readonly timeSlot: TimeSlot;
  readonly patientId: string;
  readonly doctorId: string;
  status: AppointmentStatus;
}

export class TimeSlot {
  constructor(readonly start: Date, readonly end: Date) {
    if (start >= end) {
      throw new InvalidTimeSlotError(start, end);
    }
    Object.freeze(this);
  }

  overlaps(other: TimeSlot): boolean {
    return this.start < other.end && other.start < this.end;
  }
}

// Agregates -------------------------------------------------------------------

export class DoctorSchedule {
  private readonly _appointments: Appointment[] = [];

  constructor(readonly doctorId: string, appointments: Appointment[] = []) {
    this._appointments = [...appointments];
  }

  get appointments(): readonly Appointment[] {
    return this._appointments;
  }

  bookAppointment(
    appointmentId: string,
    patientId: string,
    timeSlot: TimeSlot
  ): Appointment {
    const isTaken = this.appointments.some(
      (a) => a.status === "Booked" && a.timeSlot.overlaps(timeSlot)
    );
    if (isTaken) throw new SlotAlreadyBookedError();

    const appointment: Appointment = {
      id: appointmentId,
      doctorId: this.doctorId,
      patientId,
      timeSlot,
      status: "Booked",
    };
    this._appointments.push(appointment);

    return appointment;
  }

  cancelAppointment(appointmentId: string): Appointment {
    const appointment = this.appointments.find((a) => a.id === appointmentId);
    if (!appointment) throw new AppointmentNotFoundError(appointmentId);
    appointment.status = "Cancelled";
    return appointment;
  }
}
