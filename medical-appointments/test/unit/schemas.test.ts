// Imports ---------------------------------------------------------------------

import { describe, expect, it } from "vitest";
import {
  FieldError,
  parse,
  RequestValidationError,
} from "../../src/infrastructure/http/validation";
import {
  AppointmentParams,
  BookAppointmentBody,
  ListQuery,
} from "../../src/infrastructure/http/schemas";

// Constants -------------------------------------------------------------------

const valid = {
  patientId: "22222222-2222-4222-8222-222222222222",
  start: "2026-12-14T09:00:00.000Z",
  end: "2026-12-14T10:00:00.000Z",
};

// Tests -----------------------------------------------------------------------

describe("request schemas", () => {
  it("accepts a valid body", () => {
    const body = parse(BookAppointmentBody, valid, "body")
    expect(body).toEqual(valid);
  });

  it("rejects an identifier that is not a UUID", () => {
    const fields = fieldsOf(() =>
      parse(AppointmentParams, { appointmentId: "42" }, "params")
    );
    expect(fields.map((f) => f.field)).toEqual(["appointmentId"]);
  });

  it("rejects an invalid date", () => {
    const fields = fieldsOf(() =>
      parse(BookAppointmentBody, { ...valid, start: "tomorrow" }, "body")
    );
    expect(fields.map((f) => f.field)).toEqual(["start"]);
  });

  it("rejects a number where a text is expected", () => {
    const fields = fieldsOf(() =>
      parse(BookAppointmentBody, { ...valid, patientId: 123 }, "body")
    );
    expect(fields.map((f) => f.field)).toEqual(["patientId"]);
  });

  it("rejects a missing field", () => {
    const { end: _, ...withoutEnd } = valid;
    const fields = fieldsOf(() =>
      parse(BookAppointmentBody, { ...withoutEnd }, "body")
    );
    expect(fields.map((f) => f.field).sort()).toEqual(["end"]);
  });

  it("rejects unknown fields and names them", () => {
    const fields = fieldsOf(() =>
      parse(BookAppointmentBody, { ...valid, status: "Cancelled" }, "body")
    );
    expect(fields).toEqual([{ field: "status", message: "Unknown field" }]);
  });

  it("reports a missing body", () => {
    const fields = fieldsOf(() =>
      parse(BookAppointmentBody, undefined, "body")
    );
    expect(fields.map((f) => f.field)).toEqual(["body"]);
  });

  it("applies the defaults of the list query and refuses out-of-range values", () => {
    expect(parse(ListQuery, {}, "query")).toEqual({ offset: 0, limit: 20 });
    expect(parse(ListQuery, { offset: "40", limit: "10" }, "query")).toEqual({
      offset: 40,
      limit: 10,
    });
    expect(
      fieldsOf(() => parse(ListQuery, { limit: "0" }, "query")).map(
        (f) => f.field
      )
    ).toEqual(["limit"]);
    expect(
      fieldsOf(() => parse(ListQuery, { limit: "101" }, "query")).map(
        (f) => f.field
      )
    ).toEqual(["limit"]);
  });
});

// Helpers ---------------------------------------------------------------------

function fieldsOf(run: () => unknown): FieldError[] {
  try {
    run();
  } catch (error) {
    if (error instanceof RequestValidationError) return error.fields;
    throw error;
  }
  return [];
}
