import { Appointment, DoctorSchedule } from "../domain/modele";

export interface Page<T> {
  items: T[];
  total: number;
}

export interface ScheduleRepository {
  byDoctorId(doctorId: string): Promise<DoctorSchedule | null>;
  byAppointmentId(appointmentId: string): Promise<DoctorSchedule | null>;
  appointmentsOfPatient(
    patientId: string,
    offset: number,
    limit: number
  ): Promise<Page<Appointment>>;
  save(schedule: DoctorSchedule): Promise<void>;
}

export interface IdGenerator {
  next(): string;
}

export interface AccessTokenVerifier {
  verify(token: string): Promise<VerifiedToken>;
}

export interface VerifiedToken {
  sub: string;
  role: Role;
}

export interface Requester {
  id: string;
  role: Role;
}

export type Role = "membre" | "admin";
