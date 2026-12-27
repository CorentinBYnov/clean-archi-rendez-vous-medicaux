import { Appointment } from "../domain/modele";
import { AppointmentNotFoundError, ForbiddenError } from "./errors";
import { Requester, ScheduleRepository } from "./ports";

export class GetAppointment {
  constructor(private schedules: ScheduleRepository) {}

  async execute(
    requester: Requester,
    appointmentId: string
  ): Promise<Appointment> {
    const schedule = await this.schedules.byAppointmentId(appointmentId);
    const appointment = schedule?.appointments.find(
      (a) => a.id === appointmentId
    );

    if (requester.role !== "admin" && requester.id !== appointment?.patientId) {
      throw new ForbiddenError();
    }

    if (!appointment) throw new AppointmentNotFoundError(appointmentId);
    return appointment;
  }
}
