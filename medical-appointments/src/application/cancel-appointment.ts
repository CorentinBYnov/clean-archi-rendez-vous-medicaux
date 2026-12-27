import { Appointment } from "../domain/modele";
import { AppointmentNotFoundError, ForbiddenError } from "./errors";
import { Requester, ScheduleRepository } from "./ports";
import { retryOnConflict } from "./retry";

export class CancelAppointment {
  constructor(private schedules: ScheduleRepository) {}

  async execute(
    requester: Requester,
    appointmentId: string
  ): Promise<Appointment> {
    return retryOnConflict(async () => {
      const schedule = await this.schedules.byAppointmentId(appointmentId);

      if (!schedule) {
        if (requester.role !== "admin") throw new ForbiddenError();
        else throw new AppointmentNotFoundError(appointmentId);
      }

      const appointment = schedule.cancelAppointment(appointmentId);

      if (
        requester.role !== "admin" &&
        requester.id !== appointment.patientId
      ) {
        throw new ForbiddenError();
      }

      await this.schedules.save(schedule);
      return appointment;
    });
  }
}
