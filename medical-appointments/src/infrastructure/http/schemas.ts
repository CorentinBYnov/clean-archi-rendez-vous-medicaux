import { z } from "zod";

const dateTime = z.iso.datetime({ offset: true });

export const DoctorParams = z.strictObject({ doctorId: z.uuid() });
export const PatientParams = z.strictObject({ patientId: z.uuid() });
export const AppointmentParams = z.strictObject({ appointmentId: z.uuid() });

export const BookAppointmentBody = z.strictObject({
  patientId: z.uuid(),
  start: dateTime,
  end: dateTime,
});

export const ListQuery = z.strictObject({
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
