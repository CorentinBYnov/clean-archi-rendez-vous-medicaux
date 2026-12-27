// Imports ---------------------------------------------------------------------

import {
  FastifyError,
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from "fastify";
import { FieldError, RequestValidationError } from "./validation";
import { DomainError } from "../../domain/modele";
import { ApplicationError } from "../../application/errors";

// Types -----------------------------------------------------------------------

type ErrorCode =
  | "invalid-time-slot"
  | "schedule-not-found"
  | "appointment-not-found"
  | "slot-already-booked"
  | "concurrency-conflict"
  | "unauthorized"
  | "forbidden"
  | string;

interface HttpRecord {
  status: number;
  title: string;
}

interface Problem {
  type: string;
  title: string;
  status: number;
  detail?: string;
  errors?: FieldError[];
}

// Error code to HTTP record ---------------------------------------------------

const problems: Record<ErrorCode, HttpRecord> = {
  "invalid-time-slot": { status: 422, title: "Invalid time slot" },
  "schedule-not-found": { status: 404, title: "Schedule not found" },
  "appointment-not-found": { status: 404, title: "Appointment not found" },
  "slot-already-booked": { status: 409, title: "Time slot already booked" },
  "concurrency-conflict": { status: 409, title: "Concurrent modification" },
  unauthorized: { status: 401, title: "Unauthorized" },
  forbidden: { status: 403, title: "Forbidden" },
};

// Error handler ---------------------------------------------------------------

export function registerErrorHandling(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error instanceof RequestValidationError) {
      return send(request, reply, {
        type: "/problems/validation-error",
        title: "Invalid request",
        status: 400,
        errors: error.fields,
      });
    }

    if (error instanceof DomainError || error instanceof ApplicationError) {
      const known = problems[error.code];
      if (known) {
        if (known.status === 401) {
          reply.header("WWW-Authenticate", "Bearer");
        }

        return send(request, reply, {
          type: `/problems/${error.code}`,
          title: known.title,
          status: known.status,
          detail: error.message,
        });
      }
    }

    const status = error.statusCode ?? 500;
    if (status === 400) {
      return send(request, reply, {
        type: "/problems/malformed-request",
        title: "Malformed request",
        status: 400,
      });
    }
    if (status >= 400 && status < 500) {
      return send(request, reply, {
        type: "/problems/request-rejected",
        title: "Request rejected",
        status,
      });
    }

    request.log.error(error);
    return send(request, reply, {
      type: "/problems/internal-error",
      title: "Internal server error",
      status: 500,
    });
  });

  app.setNotFoundHandler((request, reply) =>
    send(request, reply, {
      type: "/problems/route-not-found",
      title: "Route not found",
      status: 404,
    })
  );
}

// Helpers ---------------------------------------------------------------------

function send(request: FastifyRequest, reply: FastifyReply, problem: Problem) {
  return reply
    .code(problem.status)
    .type("application/problem+json")
    .send({ ...problem, instance: request.url });
}
