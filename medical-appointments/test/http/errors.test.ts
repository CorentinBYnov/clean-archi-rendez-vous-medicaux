// Imports ---------------------------------------------------------------------

import { FastifyInstance, LightMyRequestResponse } from "fastify";
import { describe, expect, it } from "vitest";
import { buildTestApp, DOCTOR_ID, PATIENT_ID } from "./helpers";
import { InMemoryScheduleRepository } from "../../src/infrastructure/memory/schedule-repository-memory";

// Types -----------------------------------------------------------------------

interface ProblemBody {
  type: string;
  title: string;
  status: number;
  instance: string;
  detail?: string;
  errors?: FieldErrorBody[];
}

interface FieldErrorBody {
  field: string;
  message: string;
}

class UnavailableScheduleRepository extends InMemoryScheduleRepository {
  async byDoctorId(): Promise<never> {
    throw new Error("Database unavailable: db-internal-host");
  }
}

// Constants -------------------------------------------------------------------

const unknownDoctorId = "dddddddd-0000-4000-8000-000000000099";
const unknownAppointmentId = "aaaaaaaa-0000-4000-8000-000000000099";

const nineToTen = [
  "2026-12-14T09:00:00.000Z",
  "2026-12-14T10:00:00.000Z",
] as const;

const elevenToTwelve = [
  "2026-12-14T11:00:00.000Z",
  "2026-12-14T12:00:00.000Z",
] as const;

// Tests -----------------------------------------------------------------------

// -- Bad request --------------------------------------------------------------

describe("400 Bad Request", () => {
  it("names each invalid field", async () => {
    const app = await buildTestApp();

    const response = await app.inject({
      method: "POST",
      url: `/doctors/${DOCTOR_ID}/appointments`,
      headers: { authorization: "Bearer fake-token" },
      payload: { patientId: "not-a-uuid", start: nineToTen[0] },
    });

    const body = expectProblem(response, 400, "/problems/validation-error");
    expect(body.errors?.map((e) => e.field).sort()).toEqual([
      "end",
      "patientId",
    ]);
  });

  it("refuses an unknown query parameter and names it", async () => {
    const app = await buildTestApp();

    const response = await app.inject({
      method: "GET",
      headers: { authorization: "Bearer fake-token" },
      url: `/patients/${PATIENT_ID}/appointments?ofset=20`,
    });

    const body = expectProblem(response, 400, "/problems/validation-error");
    expect(body.errors?.map((e) => e.field)).toEqual(["ofset"]);
  });

  it("refuses a malformed JSON body", async () => {
    const app = await buildTestApp();

    const response = await app.inject({
      method: "POST",
      url: `/doctors/${DOCTOR_ID}/appointments`,
      headers: {
        "content-type": "application/json",
        authorization: "Bearer fake-token"
      },
      payload: "{bad",
    });

    expectProblem(response, 400, "/problems/malformed-request");
  });
});

// -- Not found ----------------------------------------------------------------

describe("404 Not Found", () => {
  it("returns 'not found' for an unknown appointment", async () => {
    const app = await buildTestApp();

    const response = await app.inject({
      method: "GET",
      headers: { authorization: "Bearer fake-token" },
      url: `/appointments/${unknownAppointmentId}`,
    });

    const body = expectProblem(
      response,
      404,
      "/problems/appointment-not-found"
    );
    expect(body.instance).toBe(`/appointments/${unknownAppointmentId}`);
  });

  it("returns 'not found' for an unknown doctor when booking", async () => {
    const app = await buildTestApp();

    const response = await app.inject({
      method: "POST",
      url: `/doctors/${unknownDoctorId}/appointments`,
      headers: { authorization: "Bearer fake-token" },
      payload: {
        patientId: PATIENT_ID,
        start: nineToTen[0],
        end: nineToTen[1],
      },
    });

    expectProblem(response, 404, "/problems/schedule-not-found");
  });

  it("returns 'not found' for an unknown route", async () => {
    const app = await buildTestApp();

    const response = await app.inject({
      method: "GET",
      url: "/nowhere",
      headers: { authorization: "Bearer fake-token" },
    });

    expectProblem(response, 404, "/problems/route-not-found");
  });
});

// -- Conflict -----------------------------------------------------------------

describe("409 Conflict", () => {
  it("returns a conflict if the slot is already booked", async () => {
    const app = await buildTestApp();
    await book(app, ...nineToTen);

    const response = await book(app, ...nineToTen);

    expectProblem(response, 409, "/problems/slot-already-booked");
  });
});

// -- Unprocessable content ----------------------------------------------------

describe("422 Unprocessable Content", () => {
  it("does not process a time slot that ends before it starts", async () => {
    const app = await buildTestApp();

    const response = await book(app, nineToTen[1], nineToTen[0]);

    expectProblem(response, 422, "/problems/invalid-time-slot");
  });
});

// -- Internal server error ----------------------------------------------------

describe("500 Internal Server Error", () => {
  it("returns an internal error without any internal detail", async () => {
    const app = await buildTestApp(new UnavailableScheduleRepository());

    const response = await book(app, ...elevenToTwelve);

    const body = expectProblem(response, 500, "/problems/internal-error");

    expect(body).toEqual({
      type: "/problems/internal-error",
      title: "Internal server error",
      status: 500,
      instance: `/doctors/${DOCTOR_ID}/appointments`,
    });

    expect(response.body).not.toContain("db-internal-host");
  });
});

// Helpers ---------------------------------------------------------------------

function expectProblem(
  response: LightMyRequestResponse,
  status: number,
  type: string
): ProblemBody {
  expect(response.statusCode).toBe(status);
  expect(response.headers["content-type"]).toMatch(
    /^application\/problem\+json/
  );
  const body = response.json<ProblemBody>();
  expect(body.type).toBe(type);
  expect(body.status).toBe(status);
  return body;
}

async function book(app: FastifyInstance, start: string, end: string) {
  return app.inject({
    method: "POST",
    url: `/doctors/${DOCTOR_ID}/appointments`,
    headers: { authorization: "Bearer fake-token" },
    payload: { patientId: PATIENT_ID, start, end },
  });
}
