import { Appointment } from "../domain/modele";
import { AppointmentNotFoundError } from "./errors";
import { ScheduleRepository } from "./ports";
import { retryOnConflict } from "./retry";

export class CancelAppointment {
  constructor(private schedules: ScheduleRepository) {}

  async execute(appointmentId: string): Promise<Appointment> {
    return retryOnConflict(async () => {
      const schedule = await this.schedules.byAppointmentId(appointmentId);
      if (!schedule) throw new AppointmentNotFoundError(appointmentId);

      const appointment = schedule.cancelAppointment(appointmentId);

      await this.schedules.save(schedule);
      return appointment;
    });
  }
}
