// Imports ---------------------------------------------------------------------

import { beforeEach, describe, expect, it } from "vitest";
import { DoctorSchedule, TimeSlot } from "../../src/domain/modele";
import { InMemoryScheduleRepository } from "../../src/infrastructure/memory/schedule-repository-memory";

// Initialization --------------------------------------------------------------

const slot = new TimeSlot(
  new Date("2026-11-24T09:00:00Z"),
  new Date("2026-11-24T10:00:00Z")
);

let repo: InMemoryScheduleRepository;
let schedule: DoctorSchedule;

beforeEach(async () => {
  repo = new InMemoryScheduleRepository();
  schedule = new DoctorSchedule("doctor-1");
  schedule.bookAppointment("appt-1", "patient-1", slot);
  await repo.save(schedule);
});

// Tests -----------------------------------------------------------------------

describe("InMemoryScheduleRepository", () => {
  it("does not change the storage when a loaded schedule is modified without save", async () => {
    const loaded = await repo.byDoctorId("doctor-1");
    loaded!.cancelAppointment("appt-1");

    const reloaded = await repo.byDoctorId("doctor-1");
    expect(reloaded?.appointments[0].status).toBe("Booked");
  });

  it("does not change the storage when a saved schedule is modified afterwards", async () => {
    schedule.cancelAppointment("appt-1");

    const reloaded = await repo.byDoctorId("doctor-1");
    expect(reloaded?.appointments[0].status).toBe("Booked");
  });

  it("returns null for an unknown doctor or appointment", async () => {
    expect(await repo.byDoctorId("nobody")).toBeNull();
    expect(await repo.byAppointmentId("nothing")).toBeNull();
  });
});
