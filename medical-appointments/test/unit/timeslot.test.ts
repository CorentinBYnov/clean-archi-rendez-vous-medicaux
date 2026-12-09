import { describe, expect, it } from "vitest";
import { TimeSlot, InvalidTimeSlotError } from "../../src/domain/modele";

describe("TimeSlot", () => {
  it("should not throw an error if start is before end", () => {
    const timeslot = () =>
      new TimeSlot(
        new Date("2026-11-24T09:00:00Z"),
        new Date("2026-11-24T10:00:00Z")
      );

    expect(timeslot).not.toThrow();
  });

  it("should throw an error if start is not before end", () => {
    const timeslot = () =>
      new TimeSlot(
        new Date("2026-11-24T09:00:00Z"),
        new Date("2026-11-24T08:00:00Z")
      );

    expect(timeslot).toThrow(InvalidTimeSlotError);
  });

  it("should throw an error if start is equal to end", () => {
    const timeslot = () =>
      new TimeSlot(
        new Date("2026-11-24T09:00:00Z"),
        new Date("2026-11-24T09:00:00Z")
      );

    expect(timeslot).toThrow(InvalidTimeSlotError);
  });

  it("should return false when the slots are disjoint", () => {
    const timeslot1 = new TimeSlot(
      new Date("2026-11-24T09:00:00Z"),
      new Date("2026-11-24T10:00:00Z")
    );

    const timeslot2 = new TimeSlot(
      new Date("2026-11-24T11:00:00Z"),
      new Date("2026-11-24T12:00:00Z")
    );

    expect(timeslot1.overlaps(timeslot2)).toBe(false);
  });

  it("should return false when the slots are adjacent", () => {
    const timeslot1 = new TimeSlot(
      new Date("2026-11-24T09:00:00Z"),
      new Date("2026-11-24T10:00:00Z")
    );

    const timeslot2 = new TimeSlot(
      new Date("2026-11-24T10:00:00Z"),
      new Date("2026-11-24T11:00:00Z")
    );

    expect(timeslot1.overlaps(timeslot2)).toBe(false);
  });

  it("should return true when the slots partially overlap", () => {
    const timeslot1 = new TimeSlot(
      new Date("2026-11-24T09:00:00Z"),
      new Date("2026-11-24T10:00:00Z")
    );

    const timeslot2 = new TimeSlot(
      new Date("2026-11-24T09:30:00Z"),
      new Date("2026-11-24T10:30:00Z")
    );

    expect(timeslot1.overlaps(timeslot2)).toBe(true);
  });

  it("should return true when one slot is contained in the other", () => {
    const timeslot1 = new TimeSlot(
      new Date("2026-11-24T09:00:00Z"),
      new Date("2026-11-24T10:00:00Z")
    );

    const timeslot2 = new TimeSlot(
      new Date("2026-11-24T09:15:00Z"),
      new Date("2026-11-24T09:45:00Z")
    );

    expect(timeslot1.overlaps(timeslot2)).toBe(true);
  });

   it("should return true when one slot is contained in the other (inside-out)", () => {
    const timeslot1 = new TimeSlot(
      new Date("2026-11-24T09:00:00Z"),
      new Date("2026-11-24T10:00:00Z")
    );

    const timeslot2 = new TimeSlot(
      new Date("2026-11-24T09:15:00Z"),
      new Date("2026-11-24T09:45:00Z")
    );

    expect(timeslot2.overlaps(timeslot1)).toBe(true);
  });
});
