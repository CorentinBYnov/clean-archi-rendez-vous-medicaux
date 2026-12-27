import pg from "pg";
import { Inscrire } from "./application/cas-usage";
import { HacheurArgon2 } from "./infrastructure/crypto/argon2";
import { construireApp } from "./infrastructure/http/app";
import { UtilisateurRepositoryPostgres } from "./infrastructure/postgres/repositories-postgres";
import {
  GenerateurUuid,
  RolesParConfiguration,
} from "./infrastructure/systeme/systeme";
import {
  generateRsaKeyPair,
  JwtAccessTokenIssuer,
} from "./infrastructure/crypto/jwt-access-token-issuer";
import { Login } from "./application/login";

// Composition root du service d'authentification.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const utilisateurs = new UtilisateurRepositoryPostgres(pool);

const keyPair = await generateRsaKeyPair();
const accessTokenIssuer = new JwtAccessTokenIssuer(
  keyPair.privateKey,
  keyPair.kid
);
const jwks = { keys: [keyPair.jwk] };

const app = await construireApp(
  {
    inscrire: new Inscrire(
      utilisateurs,
      new HacheurArgon2(),
      new GenerateurUuid(),
      new RolesParConfiguration(process.env.ROLES_ADMIN)
    ),
    login: new Login(utilisateurs, new HacheurArgon2()),
  },
  { accessTokenIssuer },
  jwks
);

await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 3001) });
