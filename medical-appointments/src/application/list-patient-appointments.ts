import { Appointment } from "../domain/modele";
import { Page, ScheduleRepository } from "./ports";

export class ListPatientAppointments {
  constructor(private schedules: ScheduleRepository) {}

  async execute(
    patientId: string,
    offset: number,
    limit: number
  ): Promise<Page<Appointment>> {
    return this.schedules.appointmentsOfPatient(patientId, offset, limit);
  }
}
