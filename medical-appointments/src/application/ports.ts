import { DoctorSchedule } from "../domain/modele";

export interface ScheduleRepository {
  byDoctorId(doctorId: string): Promise<DoctorSchedule | null>;
  byAppointmentId(appointmentId: string): Promise<DoctorSchedule | null>;
  save(schedule: DoctorSchedule): Promise<void>;
}

export interface IdGenerator {
  next(): string;
}
