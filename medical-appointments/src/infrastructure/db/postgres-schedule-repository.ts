// Imports ---------------------------------------------------------------------

import { Pool } from "pg";
import { Page, ScheduleRepository } from "../../application/ports";
import { Appointment, DoctorSchedule, TimeSlot } from "../../domain/modele";
import { ConcurrencyConflictError } from "../../application/errors";

// Types -----------------------------------------------------------------------

interface AppointmentRow {
  id: string;
  doctor_id: string;
  patient_id: string;
  start_at: Date;
  end_at: Date;
  status: Appointment["status"];
}

// Repository ------------------------------------------------------------------

export class PostgresScheduleRepository implements ScheduleRepository {
  // Version of each schedule at the moment it was loaded or last saved.
  private versions = new WeakMap<DoctorSchedule, number>();

  constructor(private pool: Pool) {}

  // -- Find by doctor ID and load schedule ------------------------------------

  async byDoctorId(doctorId: string) {
    // Get current version number of the schedule
    const doctor = await this.pool.query<{ version: number }>(
      "SELECT version FROM doctors WHERE id = $1",
      [doctorId]
    );
    if (doctor.rowCount === 0) return null;

    // Get all appointments for this doctor
    const rows = await this.pool.query<AppointmentRow>(
      "SELECT id, doctor_id, patient_id, start_at, end_at, status FROM appointments WHERE doctor_id = $1",
      [doctorId]
    );
    const schedule = new DoctorSchedule(doctorId, rows.rows.map(toAppointment));
    this.versions.set(schedule, doctor.rows[0].version);
    return schedule;
  }

  // -- Find by appointment ID and load schedule -------------------------------

  async byAppointmentId(appointmentId: string) {
    const result = await this.pool.query<{ doctor_id: string }>(
      "SELECT doctor_id FROM appointments WHERE id = $1",
      [appointmentId]
    );
    if (result.rowCount === 0) return null;
    return this.byDoctorId(result.rows[0].doctor_id);
  }

  // -- Find appointments of a patient -----------------------------------------

  async appointmentsOfPatient(
    patientId: string,
    offset: number,
    limit: number
  ): Promise<Page<Appointment>> {
    const [rows, count] = await Promise.all([
      this.pool.query<AppointmentRow>(
        `SELECT id, doctor_id, patient_id, start_at, end_at, status
         FROM appointments
         WHERE patient_id = $1
         ORDER BY start_at, id
         LIMIT $2 OFFSET $3`,
        [patientId, limit, offset]
      ),
      this.pool.query<{ total: string }>(
        "SELECT COUNT(*) AS total FROM appointments WHERE patient_id = $1",
        [patientId]
      ),
    ]);
    return {
      items: rows.rows.map(toAppointment),
      total: Number(count.rows[0].total),
    };
  }

  // -- Save schedule ----------------------------------------------------------

  async save(schedule: DoctorSchedule) {
    const expected = this.versions.get(schedule);
    if (expected === undefined) {
      throw new Error(
        `Schedule of doctor ${schedule.doctorId} was not loaded from this repository`
      );
    }

    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");

      const updated = await client.query(
        "UPDATE doctors SET version = version + 1 WHERE id = $1 AND version = $2",
        [schedule.doctorId, expected]
      );
      if (updated.rowCount === 0)
        throw new ConcurrencyConflictError(schedule.doctorId);

      for (const a of schedule.appointments) {
        await client.query(
          `INSERT INTO appointments (id, doctor_id, patient_id, start_at, end_at, status)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status`,
          [
            a.id,
            a.doctorId,
            a.patientId,
            a.timeSlot.start,
            a.timeSlot.end,
            a.status,
          ]
        );
      }

      await client.query("COMMIT");
      this.versions.set(schedule, expected + 1);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

// Helpers ---------------------------------------------------------------------

function toAppointment(row: AppointmentRow): Appointment {
  return {
    id: row.id,
    doctorId: row.doctor_id,
    patientId: row.patient_id,
    timeSlot: new TimeSlot(row.start_at, row.end_at),
    status: row.status,
  };
}
