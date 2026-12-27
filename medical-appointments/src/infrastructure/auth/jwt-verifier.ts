import { createRemoteJWKSet, jwtVerify } from "jose";
import {
  AccessTokenVerifier,
  Role,
  VerifiedToken,
} from "../../application/ports";

const algorithm = "RS256";
const issuer = "auth-service";
const audience = "medical-appointments";

export class RemoteJwtVerifier implements AccessTokenVerifier {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(jwksUrl: string) {
    this.jwks = createRemoteJWKSet(new URL(jwksUrl));
  }

  async verify(token: string): Promise<VerifiedToken> {
    const { payload } = await jwtVerify(token, this.jwks, {
      algorithms: [algorithm],
      issuer,
      audience,
    });

    return {
      sub: payload.sub as string,
      role: payload.role as Role,
    };
  }
}
