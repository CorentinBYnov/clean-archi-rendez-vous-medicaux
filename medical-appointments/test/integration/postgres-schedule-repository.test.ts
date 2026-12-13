// Imports ---------------------------------------------------------------------

import { Pool } from "pg";
import { TimeSlot } from "../../src/domain/modele";
import { PostgresScheduleRepository } from "../../src/infrastructure/db/postgres-schedule-repository";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ConcurrencyConflictError } from "../../src/application/errors";

// Constants -------------------------------------------------------------------

const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://app:app@localhost:5432/metier";

const DOCTOR_ID = "dddddddd-0000-4000-8000-000000000001";
const PATIENT_ID = "eeeeeeee-0000-4000-8000-000000000001";
const APPT_1_ID = "aaaaaaaa-0000-4000-8000-000000000001";
const APPT_2_ID = "aaaaaaaa-0000-4000-8000-000000000002";

const NINE_TO_TEN = new TimeSlot(
  new Date("2026-12-14T09:00:00Z"),
  new Date("2026-12-14T10:00:00Z")
);

const ELEVEN_TO_TWELVE = new TimeSlot(
  new Date("2026-12-14T11:00:00Z"),
  new Date("2026-12-14T12:00:00Z")
);

// Initialization --------------------------------------------------------------

const pool = new Pool({ connectionString: DATABASE_URL });
let repo: PostgresScheduleRepository;

beforeEach(async () => {
  await cleanup(pool, DOCTOR_ID, PATIENT_ID);
  await pool.query(
    "INSERT INTO doctors (id, last_name, first_name) VALUES ($1, 'Test', 'Doctor')",
    [DOCTOR_ID]
  );
  await pool.query(
    "INSERT INTO patients (id, last_name, first_name, email) VALUES ($1, 'Test', 'Patient', 'integration-test@example.com')",
    [PATIENT_ID]
  );
  repo = new PostgresScheduleRepository(pool);
});

afterAll(async () => {
  await cleanup(pool, DOCTOR_ID, PATIENT_ID);
  await pool.end();
});

// Tests -----------------------------------------------------------------------

describe("PostgresScheduleRepository", () => {
  it("saves a schedule, reads it back, and can save it again", async () => {
    const schedule = await repo.byDoctorId(DOCTOR_ID);
    schedule!.bookAppointment(APPT_1_ID, PATIENT_ID, NINE_TO_TEN);
    await repo.save(schedule!);

    const reloaded = await repo.byDoctorId(DOCTOR_ID);
    expect(reloaded?.appointments).toEqual([
      {
        id: APPT_1_ID,
        doctorId: DOCTOR_ID,
        patientId: PATIENT_ID,
        timeSlot: NINE_TO_TEN,
        status: "Booked",
      },
    ]);

    schedule!.cancelAppointment(APPT_1_ID);
    await repo.save(schedule!);

    const afterCancel = await repo.byAppointmentId(APPT_1_ID);
    expect(afterCancel?.appointments[0].status).toBe("Cancelled");
  });

  it("refuses a write based on a stale version", async () => {
    const first = await repo.byDoctorId(DOCTOR_ID);
    const second = await repo.byDoctorId(DOCTOR_ID);

    first!.bookAppointment(APPT_1_ID, PATIENT_ID, NINE_TO_TEN);
    second!.bookAppointment(APPT_2_ID, PATIENT_ID, ELEVEN_TO_TWELVE);

    await repo.save(first!);
    await expect(repo.save(second!)).rejects.toThrow(ConcurrencyConflictError);

    const stored = await repo.byDoctorId(DOCTOR_ID);
    expect(stored?.appointments).toHaveLength(1);
    expect(stored?.appointments[0].id).toBe(APPT_1_ID);
  });
});

// Helpers ---------------------------------------------------------------------

async function cleanup(pool: Pool, doctorId: string, patientId: string) {
  await pool.query("DELETE FROM appointments WHERE doctor_id = $1", [doctorId]);
  await pool.query("DELETE FROM doctors WHERE id = $1", [doctorId]);
  await pool.query("DELETE FROM patients WHERE id = $1", [patientId]);
}
