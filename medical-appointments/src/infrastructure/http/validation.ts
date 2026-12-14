// Imports ---------------------------------------------------------------------

import { z } from "zod";

// Types -----------------------------------------------------------------------

export class RequestValidationError extends Error {
  constructor(public readonly fields: FieldError[]) {
    super("Request validation failed");
  }
}

export interface FieldError {
  field: string;
  message: string;
}

type Source = "body" | "params" | "query";

// Validation ------------------------------------------------------------------

export function parse<T extends z.ZodType>(
  schema: T,
  input: unknown,
  source: Source
): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success)
    throw new RequestValidationError(toFieldErrors(result.error, source));
  return result.data;
}

// Helpers ---------------------------------------------------------------------

function toFieldErrors(error: z.ZodError, source: Source): FieldError[] {
  return error.issues.flatMap((issue): FieldError[] => {
    if (issue.code === "unrecognized_keys") {
      return issue.keys.map((key) => ({
        field: [...issue.path, key].map(String).join("."),
        message: "Unknown field",
      }));
    }

    return [
      {
        field: issue.path.map(String).join(".") || source,
        message: issue.message,
      },
    ];
  });
}
