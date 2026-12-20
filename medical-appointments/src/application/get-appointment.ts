import { Appointment } from "../domain/modele";
import { AppointmentNotFoundError } from "./errors";
import { ScheduleRepository } from "./ports";

export class GetAppointment {
  constructor(private schedules: ScheduleRepository) {}

  async execute(appointmentId: string): Promise<Appointment> {
    const schedule = await this.schedules.byAppointmentId(appointmentId);
    const appointment = schedule?.appointments.find(
      (a) => a.id === appointmentId
    );
    if (!appointment) throw new AppointmentNotFoundError(appointmentId);
    return appointment;
  }
}
