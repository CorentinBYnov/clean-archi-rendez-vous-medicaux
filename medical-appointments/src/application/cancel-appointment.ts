import { Appointment, AppointmentNotFoundError } from "../domain/modele";
import { ScheduleRepository } from "./ports";

export class CancelAppointment {
  constructor(private schedules: ScheduleRepository) {}

  async execute(appointmentId: string): Promise<Appointment> {
    const schedule = await this.schedules.byAppointmentId(appointmentId);
    if (!schedule) throw new AppointmentNotFoundError(appointmentId);

    const appointment = schedule.cancelAppointment(appointmentId);

    await this.schedules.save(schedule);
    return appointment;
  }
}
