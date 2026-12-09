import { describe, expect, it } from "vitest";
import {
  DoctorSchedule,
  TimeSlot,
  AppointmentBooked,
  AppointmentCancelled,
  InvalidTimeSlotError,
  SlotAlreadyBookedError,
  AppointmentNotFoundError,
} from "../../src/domain/modele";

describe("DoctorSchedule", () => {
  it("should book an appointment successfully", () => {
    const doctorSchedule = new DoctorSchedule("doctor1");

    const timeSlot = new TimeSlot(new Date("2026-11-24T09:00:00Z"), new Date("2026-11-24T10:00:00Z"));
    const event = doctorSchedule.bookAppointment("appointment1", "patient1", timeSlot);

    expect(event).toBeInstanceOf(AppointmentBooked);
    expect(doctorSchedule.appointments).toHaveLength(1);
  }),

  it("should cancel an appointment successfully", () => {
    const doctorSchedule = new DoctorSchedule(
      "doctor1",
      [{
        id: "appointment1",
        doctorId: "doctor1",
        patientId: "patient1",
        timeSlot: new TimeSlot(
          new Date("2026-11-24T09:00:00Z"),
          new Date("2026-11-24T10:00:00Z")
        ),
        status: "Booked"
      }]
    );

    const event = doctorSchedule.cancelAppointment("appointment1");

    expect(event).toBeInstanceOf(AppointmentCancelled);
    expect(doctorSchedule.appointments[0].status).toBe("Cancelled");
  }),

  it("should throw an error when trying to book an appointment in an already booked slot", () => {
    const doctorSchedule = new DoctorSchedule(
      "doctor1",
      [{
        id: "appointment1",
        doctorId: "doctor1",
        patientId: "patient1",
        timeSlot: new TimeSlot(
          new Date("2026-11-24T09:00:00Z"),
          new Date("2026-11-24T10:00:00Z")
        ),
        status: "Booked"
      }]
    );

    const bookAppointment = () => doctorSchedule.bookAppointment(
      "appointment2",
      "patient2",
      new TimeSlot(
        new Date("2026-11-24T09:00:00Z"),
        new Date("2026-11-24T10:00:00Z")
      )
    )

    expect(bookAppointment).toThrow(SlotAlreadyBookedError)
  }),

  it("should throw an error when trying to cancel a non-existent appointment", () => {
    const doctorSchedule = new DoctorSchedule("doctor1");
    const cancelAppointment = () => doctorSchedule.cancelAppointment("appointment1");

    expect(cancelAppointment).toThrow(AppointmentNotFoundError)
  })
});
