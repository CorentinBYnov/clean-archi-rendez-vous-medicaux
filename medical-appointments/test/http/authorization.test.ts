// Imports ---------------------------------------------------------------------

import { describe, expect, it, beforeAll } from "vitest";
import {
  generateKeyPair,
  SignJWT,
  exportJWK,
  calculateJwkThumbprint,
  jwtVerify,
} from "jose";
import { buildTestApp, DOCTOR_ID, PATIENT_ID } from "./helpers";
import type {
  AccessTokenVerifier,
  Role,
  VerifiedToken,
} from "../../src/application/ports";

// Types -----------------------------------------------------------------------

class TestJwtVerifier implements AccessTokenVerifier {
  async verify(token: string): Promise<VerifiedToken> {
    const { payload } = await jwtVerify(token, testKeyPair.publicKey, {
      algorithms: ["RS256"],
      issuer: "auth-service",
      audience: "medical-appointments",
    });
    return {
      sub: payload.sub as string,
      role: payload.role as Role,
    };
  }
}

// Constants -------------------------------------------------------------------

const nineToTen = [
  "2026-12-14T09:00:00.000Z",
  "2026-12-14T10:00:00.000Z",
] as const;

// Variables -------------------------------------------------------------------

let testKeyPair: { publicKey: CryptoKey; privateKey: CryptoKey; kid: string };

// Tests -----------------------------------------------------------------------

beforeAll(async () => {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = await exportJWK(publicKey);
  jwk.kid = await calculateJwkThumbprint(jwk);
  testKeyPair = { publicKey, privateKey, kid: jwk.kid };
});

// -- Without token ------------------------------------------------------------

describe("Without token", () => {
  it("returns 401 with WWW-Authenticate header", async () => {
    const app = await buildTestApp(undefined, new TestJwtVerifier());

    const r = await app.inject({
      method: "POST",
      url: `/doctors/${DOCTOR_ID}/appointments`,
      payload: {
        patientId: PATIENT_ID,
        start: nineToTen[0],
        end: nineToTen[1],
      },
    });

    expect(r.statusCode).toBe(401);
    expect(r.headers["www-authenticate"]).toBe("Bearer");
    expect(r.json().type).toBe("/problems/unauthorized");
  });
});

// -- Expired token ------------------------------------------------------------

describe("Expired token", () => {
  it("returns 401 when the token is expired", async () => {
    const app = await buildTestApp(undefined, new TestJwtVerifier());
    const token = await generateToken(PATIENT_ID, "membre", { expired: true });

    const r = await app.inject({
      method: "POST",
      url: `/doctors/${DOCTOR_ID}/appointments`,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        patientId: PATIENT_ID,
        start: nineToTen[0],
        end: nineToTen[1],
      },
    });

    expect(r.statusCode).toBe(401);
    expect(r.headers["www-authenticate"]).toBe("Bearer");
    expect(r.json().type).toBe("/problems/unauthorized");
  });
});

// -- Wrong audience -----------------------------------------------------------

describe("Wrong audience", () => {
  it("returns 401 when the audience is wrong", async () => {
    const app = await buildTestApp(undefined, new TestJwtVerifier());
    const token = await generateToken(PATIENT_ID, "membre", {
      wrongAudience: true,
    });

    const r = await app.inject({
      method: "POST",
      url: `/doctors/${DOCTOR_ID}/appointments`,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        patientId: PATIENT_ID,
        start: nineToTen[0],
        end: nineToTen[1],
      },
    });

    expect(r.statusCode).toBe(401);
    expect(r.headers["www-authenticate"]).toBe("Bearer");
    expect(r.json().type).toBe("/problems/unauthorized");
  });
});

// -- Insufficient role --------------------------------------------------------

describe("Insufficient role", () => {
  it("returns 403 when a member tries to book for another patient", async () => {
    const app = await buildTestApp(undefined, new TestJwtVerifier(), {
      sub: "other-patient",
      role: "membre",
    });
    const token = await generateToken("other-patient", "membre");

    const r = await app.inject({
      method: "POST",
      url: `/doctors/${DOCTOR_ID}/appointments`,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        patientId: PATIENT_ID,
        start: nineToTen[0],
        end: nineToTen[1],
      },
    });

    expect(r.statusCode).toBe(403);
    expect(r.json().type).toBe("/problems/forbidden");
  });
});

// -- Success ------------------------------------------------------------------

describe("Success", () => {
  it("returns 201 with a valid token and the correct role", async () => {
    const app = await buildTestApp(undefined, new TestJwtVerifier(), {
      sub: PATIENT_ID,
      role: "membre",
    });
    const token = await generateToken(PATIENT_ID, "membre");

    const r = await app.inject({
      method: "POST",
      url: `/doctors/${DOCTOR_ID}/appointments`,
      headers: { authorization: `Bearer ${token}` },
      payload: {
        patientId: PATIENT_ID,
        start: nineToTen[0],
        end: nineToTen[1],
      },
    });

    expect(r.statusCode).toBe(201);
  });
});

// Helpers ---------------------------------------------------------------------

async function generateToken(
  sub: string,
  role: string,
  options: { expired?: boolean; wrongAudience?: boolean } = {}
): Promise<string> {
  const jwt = new SignJWT({ role })
    .setProtectedHeader({ alg: "RS256", kid: testKeyPair.kid })
    .setIssuedAt()
    .setIssuer("auth-service")
    .setSubject(sub);

  if (options.expired) {
    jwt.setExpirationTime(Math.floor(Date.now() / 1000) - 3600);
  } else {
    jwt.setExpirationTime("1h");
  }

  if (options.wrongAudience) {
    jwt.setAudience("wrong-audience");
  } else {
    jwt.setAudience("medical-appointments");
  }

  return jwt.sign(testKeyPair.privateKey);
}
