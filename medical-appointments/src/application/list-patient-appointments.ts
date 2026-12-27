import { Appointment } from "../domain/modele";
import { ForbiddenError } from "./errors";
import { Page, Requester, ScheduleRepository } from "./ports";

export class ListPatientAppointments {
  constructor(private schedules: ScheduleRepository) {}

  async execute(
    requester: Requester,
    patientId: string,
    offset: number,
    limit: number
  ): Promise<Page<Appointment>> {
    if (requester.role !== "admin" && requester.id !== patientId) {
      throw new ForbiddenError();
    }
    return this.schedules.appointmentsOfPatient(patientId, offset, limit);
  }
}
