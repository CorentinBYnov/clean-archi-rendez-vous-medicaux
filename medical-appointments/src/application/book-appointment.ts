import { Appointment, TimeSlot } from "../domain/modele";
import { ForbiddenError, ScheduleNotFoundError } from "./errors";
import { IdGenerator, Requester, ScheduleRepository } from "./ports";
import { retryOnConflict } from "./retry";

export class BookAppointment {
  constructor(
    private schedules: ScheduleRepository,
    private ids: IdGenerator
  ) {}

  async execute(
    requester: Requester,
    doctorId: string,
    patientId: string,
    start: Date,
    end: Date
  ): Promise<Appointment> {
    if (requester.role !== "admin" && requester.id !== patientId) {
      throw new ForbiddenError();
    }

    const timeSlot = new TimeSlot(start, end);
    const appointmentId = this.ids.next();

    return retryOnConflict(async () => {
      const schedule = await this.schedules.byDoctorId(doctorId);
      if (!schedule) throw new ScheduleNotFoundError(doctorId);

      const appointment = schedule.bookAppointment(
        appointmentId,
        patientId,
        timeSlot
      );

      await this.schedules.save(schedule);
      return appointment;
    });
  }
}
