import { Pool } from "pg";
import { construireApp } from "./infrastructure/http/app";
import { PostgresScheduleRepository } from "./infrastructure/db/postgres-schedule-repository";
import { UuidGenerator } from "./infrastructure/uuid-generator";
import { BookAppointment } from "./application/book-appointment";
import { CancelAppointment } from "./application/cancel-appointment";
import { GetAppointment } from "./application/get-appointment";
import { ListPatientAppointments } from "./application/list-patient-appointments";
import { RemoteJwtVerifier } from "./infrastructure/auth/jwt-verifier";

// Composition root : le seul endroit qui crée les implémentations concrètes (pool PostgreSQL,
// client Redis, adapters) et les injecte dans les cas d'usage, puis dans l'adapter HTTP.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not set");

const authUrl = process.env.AUTH_SERVICE_URL;
if (!authUrl) throw new Error("AUTH_SERVICE_URL is not set");

const pool = new Pool({ connectionString: databaseUrl });
const schedules = new PostgresScheduleRepository(pool);
const ids = new UuidGenerator();

const verifier = new RemoteJwtVerifier(`${authUrl}/.well-known/jwks.json`);

const app = await construireApp(
  {
    bookAppointment: new BookAppointment(schedules, ids),
    cancelAppointment: new CancelAppointment(schedules),
    getAppointment: new GetAppointment(schedules),
    listPatientAppointments: new ListPatientAppointments(schedules),
  },
  { accessTokenVerifier: verifier }
);

app.addHook("onClose", async () => {
  await pool.end();
});
process.on("SIGTERM", () => void app.close());

await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3000) });
