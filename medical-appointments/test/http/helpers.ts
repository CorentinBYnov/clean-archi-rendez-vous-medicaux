// Imports ---------------------------------------------------------------------

import { BookAppointment } from "../../src/application/book-appointment";
import { CancelAppointment } from "../../src/application/cancel-appointment";
import { GetAppointment } from "../../src/application/get-appointment";
import { ListPatientAppointments } from "../../src/application/list-patient-appointments";
import {
  AccessTokenVerifier,
  Requester,
  Role,
  VerifiedToken,
} from "../../src/application/ports";
import { DoctorSchedule } from "../../src/domain/modele";
import { construireApp } from "../../src/infrastructure/http/app";
import { InMemoryScheduleRepository } from "../../src/infrastructure/memory/schedule-repository-memory";
import { SequentialUuids } from "../unit/doubles";

// Types -----------------------------------------------------------------------

class FakeAccessTokenVerifier implements AccessTokenVerifier {
  constructor(
    private readonly sub = "eeeeeeee-0000-4000-8000-000000000001",
    private readonly role: Role = "admin"
  ) {}

  async verify(): Promise<VerifiedToken> {
    return { sub: this.sub, role: this.role };
  }
}

// Constants -------------------------------------------------------------------

export const DOCTOR_ID = "dddddddd-0000-4000-8000-000000000001";
export const PATIENT_ID = "eeeeeeee-0000-4000-8000-000000000001";

// Build test app --------------------------------------------------------------

export async function buildTestApp(
  repository?: InMemoryScheduleRepository,
  verifier?: AccessTokenVerifier,
  fakeVerifierParams?: { sub: string; role: Role }
) {
  const schedules = repository ?? new InMemoryScheduleRepository();
  await schedules.save(new DoctorSchedule(DOCTOR_ID));
  const ids = new SequentialUuids("a");

  const fakeVerifier = new FakeAccessTokenVerifier(
    fakeVerifierParams?.sub,
    fakeVerifierParams?.role
  );

  return construireApp(
    {
      bookAppointment: new BookAppointment(schedules, ids),
      cancelAppointment: new CancelAppointment(schedules),
      getAppointment: new GetAppointment(schedules),
      listPatientAppointments: new ListPatientAppointments(schedules),
    },
    { accessTokenVerifier: verifier ?? fakeVerifier }
  );
}
