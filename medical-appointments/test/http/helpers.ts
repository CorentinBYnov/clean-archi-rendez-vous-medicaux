import { BookAppointment } from "../../src/application/book-appointment";
import { CancelAppointment } from "../../src/application/cancel-appointment";
import { GetAppointment } from "../../src/application/get-appointment";
import { ListPatientAppointments } from "../../src/application/list-patient-appointments";
import { DoctorSchedule } from "../../src/domain/modele";
import { construireApp } from "../../src/infrastructure/http/app";
import { InMemoryScheduleRepository } from "../../src/infrastructure/memory/schedule-repository-memory";
import { SequentialUuids } from "../unit/doubles";

export const DOCTOR_ID = "dddddddd-0000-4000-8000-000000000001";
export const PATIENT_ID = "eeeeeeee-0000-4000-8000-000000000001";

export async function buildTestApp(repository?: InMemoryScheduleRepository) {
  const schedules = repository ?? new InMemoryScheduleRepository();
  await schedules.save(new DoctorSchedule(DOCTOR_ID));
  const ids = new SequentialUuids("a");

  return construireApp({
    bookAppointment: new BookAppointment(schedules, ids),
    cancelAppointment: new CancelAppointment(schedules),
    getAppointment: new GetAppointment(schedules),
    listPatientAppointments: new ListPatientAppointments(schedules),
  });
}
