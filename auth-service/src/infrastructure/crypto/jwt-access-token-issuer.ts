// Imports ---------------------------------------------------------------------

import {
  calculateJwkThumbprint,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";
import { AccessTokenIssuer, AccessTokenPayload } from "../../application/ports";

// Types -----------------------------------------------------------------------

export interface KeyPair {
  privateKey: CryptoKey;
  publicKey: CryptoKey;
  kid: string;
  jwk: JsonWebKey;
}

// Constants -------------------------------------------------------------------

const algorithm = "RS256";
const expirationTime = "15m";
const issuer = "auth-service";
const audience = "medical-appointments";

// JWT access token issuer -----------------------------------------------------

export class JwtAccessTokenIssuer implements AccessTokenIssuer {
  constructor(
    private readonly privateKey: CryptoKey,
    private readonly kid: string
  ) {}

  async emit(payload: AccessTokenPayload): Promise<string> {
    return new SignJWT({ role: payload.role })
      .setProtectedHeader({ alg: algorithm, kid: this.kid })
      .setIssuedAt()
      .setIssuer(issuer)
      .setAudience(audience)
      .setSubject(payload.sub)
      .setExpirationTime(expirationTime)
      .sign(this.privateKey);
  }
}

// Helpers ---------------------------------------------------------------------

export async function generateRsaKeyPair(): Promise<KeyPair> {
  const { publicKey, privateKey } = await generateKeyPair(algorithm);
  const jwk = await exportJWK(publicKey);
  jwk.kid = await calculateJwkThumbprint(jwk);
  return { privateKey, publicKey, kid: jwk.kid, jwk };
}
