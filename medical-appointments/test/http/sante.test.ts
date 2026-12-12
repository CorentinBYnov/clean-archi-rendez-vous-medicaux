import { describe, expect, it } from "vitest";
import { buildTestApp } from "./helpers";

describe("API", () => {
  it("GET /sante répond 200", async () => {
    const app = await buildTestApp();
    const r = await app.inject({ method: "GET", url: "/sante" });
    expect(r.json()).toEqual({ statut: "ok" });
  });

  it("sert le contrat OpenAPI", async () => {
    const app = await buildTestApp();
    expect((await app.inject({ method: "GET", url: "/docs/json" })).json().openapi).toBe("3.1.0");
  });
});
