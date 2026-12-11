import { Appointment, ScheduleNotFoundError, TimeSlot } from "../domain/modele";
import { IdGenerator, ScheduleRepository } from "./ports";

export class BookAppointment {
  constructor(
    private schedules: ScheduleRepository,
    private ids: IdGenerator,
  ) {}

  async execute(
    doctorId: string,
    patientId: string,
    start: Date,
    end: Date,
  ): Promise<Appointment> { 
    const schedule = await this.schedules.byDoctorId(doctorId);
    if (!schedule) throw new ScheduleNotFoundError(doctorId);

    const appointment = schedule.bookAppointment(
        this.ids.next(),
        patientId,
        new TimeSlot(start, end)
    );

    await this.schedules.save(schedule);
    return appointment;
  }
}
