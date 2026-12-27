// Imports ---------------------------------------------------------------------

import { describe, expect, it } from "vitest";
import { buildTestApp, DOCTOR_ID, PATIENT_ID } from "./helpers";
import { FastifyInstance } from "fastify";

// Constants -------------------------------------------------------------------

const NINE_TO_TEN = [
  "2026-12-14T09:00:00.000Z",
  "2026-12-14T10:00:00.000Z",
] as const;

const ELEVEN_TO_TWELVE = [
  "2026-12-14T11:00:00.000Z",
  "2026-12-14T12:00:00.000Z",
] as const;

// Tests -----------------------------------------------------------------------

// -- Book appointment ---------------------------------------------------------

describe("POST /doctors/:doctorId/appointments", () => {
  it("books an appointment: 201, Location header and JSON body", async () => {
    const app = await buildTestApp();

    const r = await book(app, ...NINE_TO_TEN);

    expect(r.statusCode).toBe(201);
    const body = r.json();
    expect(r.headers.location).toBe(`/appointments/${body.id}`);
    expect(body).toEqual({
      id: body.id,
      doctorId: DOCTOR_ID,
      patientId: PATIENT_ID,
      start: NINE_TO_TEN[0],
      end: NINE_TO_TEN[1],
      status: "Booked",
    });
  });
});

// -- List appointments --------------------------------------------------------

describe("GET /patients/:patientId/appointments", () => {
  it("returns one page, sorted by start date", async () => {
    const app = await buildTestApp();
    await book(app, ...ELEVEN_TO_TWELVE);
    await book(app, ...NINE_TO_TEN);

    const r = await app.inject({
      method: "GET",
      headers: {
        authorization: "Bearer fake-token",
      },
      url: `/patients/${PATIENT_ID}/appointments?offset=0&limit=1`,
    });

    expect(r.statusCode).toBe(200);
    const page = r.json();
    expect(page.offset).toBe(0);
    expect(page.limit).toBe(1);
    expect(page.total).toBe(2);
    expect(page.items).toHaveLength(1);
    expect(page.items[0].start).toBe(NINE_TO_TEN[0]);
  });
});

// -- Get appointment ----------------------------------------------------------

describe("GET /appointments/:appointmentId", () => {
  it("returns the appointment", async () => {
    const app = await buildTestApp();
    const created = (await book(app, ...NINE_TO_TEN)).json();

    const r = await app.inject({
      method: "GET",
      headers: {
        authorization: "Bearer fake-token",
      },
      url: `/appointments/${created.id}`,
    });

    expect(r.statusCode).toBe(200);
    expect(r.json()).toEqual(created);
  });
});

// -- Cancel appointment -------------------------------------------------------

describe("POST /appointments/:appointmentId/cancellation", () => {
  it("cancels the appointment and returns it", async () => {
    const app = await buildTestApp();
    const created = (await book(app, ...NINE_TO_TEN)).json();

    const r = await app.inject({
      method: "POST",
      headers: {
        authorization: "Bearer fake-token",
      },
      url: `/appointments/${created.id}/cancellation`,
    });

    expect(r.statusCode).toBe(200);
    expect(r.json().status).toBe("Cancelled");
  });
});

// Helpers ---------------------------------------------------------------------

async function book(app: FastifyInstance, start: string, end: string) {
  return app.inject({
    method: "POST",
    url: `/doctors/${DOCTOR_ID}/appointments`,
    headers: {
      authorization: "Bearer fake-token",
    },
    payload: { patientId: PATIENT_ID, start, end },
  });
}
