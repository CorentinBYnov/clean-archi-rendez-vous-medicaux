// Imports ---------------------------------------------------------------------

import Fastify, { FastifyRequest, type FastifyInstance } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { fileURLToPath } from "node:url";
import { BookAppointment } from "../../application/book-appointment";
import { CancelAppointment } from "../../application/cancel-appointment";
import { GetAppointment } from "../../application/get-appointment";
import { ListPatientAppointments } from "../../application/list-patient-appointments";
import { Appointment } from "../../domain/modele";
import { parse } from "./validation";
import {
  AppointmentParams,
  BookAppointmentBody,
  DoctorParams,
  ListQuery,
  PatientParams,
} from "./schemas";
import { registerErrorHandling } from "./error-handler";
import { AccessTokenVerifier, Requester } from "../../application/ports";
import { UnauthorizedError } from "../../application/errors";

// Initialization --------------------------------------------------------------

const contract = fileURLToPath(
  new URL("../../../openapi.yaml", import.meta.url)
);

// Use cases -------------------------------------------------------------------

export interface UseCases {
  bookAppointment: BookAppointment;
  cancelAppointment: CancelAppointment;
  getAppointment: GetAppointment;
  listPatientAppointments: ListPatientAppointments;
}

export interface AuthServices {
  accessTokenVerifier: AccessTokenVerifier;
}

// App routes ------------------------------------------------------------------

// Adapter HTTP entrant : il traduit HTTP <-> cas d'usage, rien de plus.
// Les cas d'usage lui seront passés en paramètre par la composition root (main.ts).
export async function construireApp(
  useCases: UseCases,
  authServices: AuthServices
): Promise<FastifyInstance> {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });
  registerErrorHandling(app);

  await app.register(swagger, {
    mode: "static",
    specification: { path: contract, baseDir: "" },
  });
  await app.register(swaggerUi, { routePrefix: "/docs" });

  app.get("/sante", async () => ({ statut: "ok" }));

  // -- Use cases routes -------------------------------------------------------

  // ----- Book appointment ----------------------------------------------------

  app.post("/doctors/:doctorId/appointments", async (request, reply) => {
    const { doctorId } = parse(DoctorParams, request.params, "params");
    const { patientId, start, end } = parse(
      BookAppointmentBody,
      request.body,
      "body"
    );

    const requester = await authenticate(request, authServices);

    const appointment = await useCases.bookAppointment.execute(
      requester,
      doctorId,
      patientId,
      new Date(start),
      new Date(end)
    );

    return reply
      .code(201)
      .header("Location", `/appointments/${appointment.id}`)
      .send(toJson(appointment));
  });

  // ----- List patient appointments -------------------------------------------

  app.get("/patients/:patientId/appointments", async (request) => {
    const { patientId } = parse(PatientParams, request.params, "params");
    const { offset, limit } = parse(ListQuery, request.query, "query");

    const requester = await authenticate(request, authServices);

    const page = await useCases.listPatientAppointments.execute(
      requester,
      patientId,
      offset,
      limit
    );

    return { items: page.items.map(toJson), offset, limit, total: page.total };
  });

  // ----- Get appointment -----------------------------------------------------

  app.get("/appointments/:appointmentId", async (request) => {
    const { appointmentId } = parse(
      AppointmentParams,
      request.params,
      "params"
    );

    const requester = await authenticate(request, authServices);

    const appointment = await useCases.getAppointment.execute(
      requester,
      appointmentId
    );
    return toJson(appointment);
  });

  // ----- Cancel appointment --------------------------------------------------

  app.post("/appointments/:appointmentId/cancellation", async (request) => {
    const { appointmentId } = parse(
      AppointmentParams,
      request.params,
      "params"
    );

    const requester = await authenticate(request, authServices);

    const appointment = await useCases.cancelAppointment.execute(
      requester,
      appointmentId
    );
    return toJson(appointment);
  });

  return app;
}

// Helpers ---------------------------------------------------------------------

function toJson(a: Appointment) {
  return {
    id: a.id,
    doctorId: a.doctorId,
    patientId: a.patientId,
    start: a.timeSlot.start.toISOString(),
    end: a.timeSlot.end.toISOString(),
    status: a.status,
  };
}

async function authenticate(
  request: FastifyRequest,
  authServices: AuthServices
): Promise<Requester> {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError();
  }

  const token = authHeader.slice(7);
  try {
    const verified = await authServices.accessTokenVerifier.verify(token);
    return {
      id: verified.sub,
      role: verified.role,
    };
  } catch (error) {
    throw new UnauthorizedError();
  }
}
