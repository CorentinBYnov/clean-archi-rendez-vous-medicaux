// Imports ---------------------------------------------------------------------

import { ScheduleRepository } from "../../application/ports";
import { DoctorSchedule } from "../../domain/modele";

// Repository ------------------------------------------------------------------

export class InMemoryScheduleRepository implements ScheduleRepository {
  private byDoctorIdMap = new Map<string, DoctorSchedule>();

  async byDoctorId(doctorId: string) {
    const schedule = this.byDoctorIdMap.get(doctorId);
    return schedule ? copyOf(schedule) : null;
  }

  async byAppointmentId(appointmentId: string) {
    const schedule = [...this.byDoctorIdMap.values()].find((s) =>
      s.appointments.some((a) => a.id === appointmentId)
    );
    return schedule ? copyOf(schedule) : null;
  }

  async appointmentsOfPatient(
    patientId: string,
    offset: number,
    limit: number
  ) {
    const all = [...this.byDoctorIdMap.values()]
      .flatMap((s) => s.appointments)
      .filter((a) => a.patientId === patientId)
      .sort(
        (a, b) =>
          a.timeSlot.start.getTime() - b.timeSlot.start.getTime() ||
          a.id.localeCompare(b.id)
      );
    return {
      items: all.slice(offset, offset + limit).map((a) => ({ ...a })),
      total: all.length,
    };
  }

  async save(schedule: DoctorSchedule) {
    this.byDoctorIdMap.set(schedule.doctorId, copyOf(schedule));
  }
}

// Helpers ---------------------------------------------------------------------

function copyOf(schedule: DoctorSchedule): DoctorSchedule {
  return new DoctorSchedule(
    schedule.doctorId,
    schedule.appointments.map((a) => ({ ...a }))
  );
}
