// Imports ---------------------------------------------------------------------

import Fastify, { type FastifyInstance } from "fastify";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { fileURLToPath } from "node:url";
import { BookAppointment } from "../../application/book-appointment";
import { CancelAppointment } from "../../application/cancel-appointment";
import { GetAppointment } from "../../application/get-appointment";
import { ListPatientAppointments } from "../../application/list-patient-appointments";
import { Appointment } from "../../domain/modele";

// Initialization --------------------------------------------------------------

const CONTRAT = fileURLToPath(
  new URL("../../../openapi.yaml", import.meta.url)
);

// Use cases -------------------------------------------------------------------

export interface UseCases {
  bookAppointment: BookAppointment;
  cancelAppointment: CancelAppointment;
  getAppointment: GetAppointment;
  listPatientAppointments: ListPatientAppointments;
}

// App routes ------------------------------------------------------------------

// Adapter HTTP entrant : il traduit HTTP <-> cas d'usage, rien de plus.
// Les cas d'usage lui seront passés en paramètre par la composition root (main.ts).
export async function construireApp(
  useCases: UseCases
): Promise<FastifyInstance> {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" });

  await app.register(swagger, {
    mode: "static",
    specification: { path: CONTRAT, baseDir: "" },
  });
  await app.register(swaggerUi, { routePrefix: "/docs" });

  app.get("/sante", async () => ({ statut: "ok" }));

  // -- Use cases routes -------------------------------------------------------

  // ----- Book appointment ----------------------------------------------------

  app.post<{
    Params: { doctorId: string };
    Body: { patientId: string; start: string; end: string };
  }>("/doctors/:doctorId/appointments", async (request, reply) => {
    const { doctorId } = request.params;
    const { patientId, start, end } = request.body;

    const appointment = await useCases.bookAppointment.execute(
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

  app.get<{
    Params: { patientId: string };
    Querystring: { offset?: string; limit?: string };
  }>("/patients/:patientId/appointments", async (request) => {
    const offset = Number(request.query.offset ?? 0);
    const limit = Number(request.query.limit ?? 20);

    const page = await useCases.listPatientAppointments.execute(
      request.params.patientId,
      offset,
      limit
    );

    return { items: page.items.map(toJson), offset, limit, total: page.total };
  });

  // ----- Get appointment -----------------------------------------------------

  app.get<{ Params: { appointmentId: string } }>(
    "/appointments/:appointmentId",
    async (request) => {
      const appointment = await useCases.getAppointment.execute(
        request.params.appointmentId
      );

      return toJson(appointment);
    }
  );

  // ----- Cancel appointment --------------------------------------------------

  app.post<{ Params: { appointmentId: string } }>(
    "/appointments/:appointmentId/cancellation",
    async (request) => {
      const appointment = await useCases.cancelAppointment.execute(
        request.params.appointmentId
      );

      return toJson(appointment);
    }
  );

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
