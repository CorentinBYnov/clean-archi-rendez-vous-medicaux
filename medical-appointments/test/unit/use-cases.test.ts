// Imports ---------------------------------------------------------------------

import { beforeEach, describe, expect, it } from "vitest";
import { BookAppointment } from "../../src/application/book-appointment";
import { CancelAppointment } from "../../src/application/cancel-appointment";
import { InMemoryScheduleRepository } from "../../src/infrastructure/memory/schedule-repository-memory";
import {
  DoctorSchedule,
  InvalidTimeSlotError,
  SlotAlreadyBookedError,
} from "../../src/domain/modele";
import { SequentialIds } from "./doubles";
import {
  AppointmentNotFoundError,
  ScheduleNotFoundError,
} from "../../src/application/errors";
import { Requester } from "../../src/application/ports";

// Initialization --------------------------------------------------------------

const at = (hour: number) =>
  new Date(`2026-11-24T${String(hour).padStart(2, "0")}:00:00Z`);

const requester: Requester = { id: "patient-1", role: "admin" };

let schedules: InMemoryScheduleRepository;
let bookAppointment: BookAppointment;
let cancelAppointment: CancelAppointment;

beforeEach(async () => {
  schedules = new InMemoryScheduleRepository();
  await schedules.save(new DoctorSchedule("doctor-1"));
  bookAppointment = new BookAppointment(schedules, new SequentialIds("appt"));
  cancelAppointment = new CancelAppointment(schedules);
});

// Tests -----------------------------------------------------------------------

// -- BookAppointment ----------------------------------------------------------

describe("BookAppointment", () => {
  it("books an appointment and persists it", async () => {
    const appointment = await bookAppointment.execute(
      requester,
      "doctor-1",
      "patient-1",
      at(9),
      at(10)
    );

    expect(appointment.id).toBe("appt-001");
    expect(appointment.patientId).toBe("patient-1");
    expect(appointment.status).toBe("Booked");

    const stored = await schedules.byDoctorId("doctor-1");
    expect(stored?.appointments).toHaveLength(1);
    expect(stored?.appointments[0].id).toBe("appt-001");
  });

  it("rejects a slot that overlaps a booked appointment", async () => {
    await bookAppointment.execute(
      requester,
      "doctor-1",
      "patient-1",
      at(9),
      at(11)
    );

    await expect(
      bookAppointment.execute(
        requester,
        "doctor-1",
        "patient-2",
        at(10),
        at(12)
      )
    ).rejects.toThrow(SlotAlreadyBookedError);
  });

  it("allows booking a slot freed by a cancellation", async () => {
    const first = await bookAppointment.execute(
      requester,
      "doctor-1",
      "patient-1",
      at(9),
      at(10)
    );
    await cancelAppointment.execute(requester, first.id);

    const second = await bookAppointment.execute(
      requester,
      "doctor-1",
      "patient-2",
      at(9),
      at(10)
    );
    expect(second.status).toBe("Booked");
  });

  it("fails when the doctor has no schedule", async () => {
    await expect(
      bookAppointment.execute(
        requester,
        "unknown-doctor",
        "patient-1",
        at(9),
        at(10)
      )
    ).rejects.toThrow(ScheduleNotFoundError);
  });

  it("fails when the time slot is invalid", async () => {
    await expect(
      bookAppointment.execute(requester, "doctor-1", "patient-1", at(10), at(9))
    ).rejects.toThrow(InvalidTimeSlotError);
  });
});

// -- CancelAppointment --------------------------------------------------------

describe("CancelAppointment", () => {
  it("cancels an appointment and persists the change", async () => {
    const booked = await bookAppointment.execute(
      requester,
      "doctor-1",
      "patient-1",
      at(9),
      at(10)
    );

    const cancelled = await cancelAppointment.execute(requester, booked.id);

    expect(cancelled.status).toBe("Cancelled");
    const stored = await schedules.byAppointmentId(booked.id);
    expect(stored?.appointments[0].status).toBe("Cancelled");
  });

  it("fails when the appointment does not exist", async () => {
    await expect(
      cancelAppointment.execute(requester, "appt-999")
    ).rejects.toThrow(AppointmentNotFoundError);
  });
});
