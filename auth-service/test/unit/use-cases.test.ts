// Imports ---------------------------------------------------------------------

import { beforeEach, describe, expect, it } from "vitest";
import { Login } from "../../src/application/login";
import {
  FakeRefreshTokenFactory,
  InMemoryRefreshTokenRepository,
  InMemoryUtilisateurRepository,
  MutableClock,
  SequentialIds,
} from "./doubles";
import { RefreshToken } from "../../src/application/refresh-token";
import {
  ExpiredRefreshToken,
  InvalidCredentials,
  ReusedRefreshToken,
  RevokedRefreshToken,
  UnknownRefreshToken,
  Utilisateur,
} from "../../src/domain/modele";
import { Logout } from "../../src/application/logout";

// Constants -------------------------------------------------------------------

const now = new Date("2024-01-01T12:00:00Z");

// Tests -----------------------------------------------------------------------

// -- Login --------------------------------------------------------------------

describe("Login", () => {
  let login: Login;
  let users: InMemoryUtilisateurRepository;

  beforeEach(() => {
    users = new InMemoryUtilisateurRepository();
    login = new Login(users, {
      hacher: async (motDePasse: string) => motDePasse,
      verifier: async (_hash: string, password: string) =>
        password === "correct-password",
    });
  });

  it("should return user on valid credentials", async () => {
    const user: Utilisateur = {
      id: "u1",
      email: { valeur: "test@example.com" },
      hashMotDePasse: "hash",
      role: "membre",
    };
    await users.enregistrer(user);

    const result = await login.execute({
      email: "test@example.com",
      password: "correct-password",
    });
    expect(result.id).toBe("u1");
  });

  it("should throw InvalidCredentials on unknown email", async () => {
    await expect(
      login.execute({
        email: "unknown@example.com",
        password: "correct-password",
      })
    ).rejects.toThrow(InvalidCredentials);
  });

  it("should throw InvalidCredentials on wrong password", async () => {
    const user: Utilisateur = {
      id: "u1",
      email: { valeur: "test@example.com" },
      hashMotDePasse: "hash",
      role: "membre",
    };
    await users.enregistrer(user);

    await expect(
      login.execute({ email: "test@example.com", password: "wrong-password" })
    ).rejects.toThrow(InvalidCredentials);
  });
});

// -- RefreshToken -------------------------------------------------------------

describe("RefreshToken", () => {
  let refreshToken: RefreshToken;
  let repo: InMemoryRefreshTokenRepository;
  let factory: FakeRefreshTokenFactory;
  let clock: MutableClock;
  let ids: SequentialIds;

  beforeEach(() => {
    repo = new InMemoryRefreshTokenRepository();
    factory = new FakeRefreshTokenFactory();
    clock = new MutableClock(now);
    ids = new SequentialIds();
    refreshToken = new RefreshToken(repo, factory, ids, clock);
  });

  it("should return a new token and mark the old as used", async () => {
    const initialToken = factory.create();
    const record = {
      id: ids.nouveau(),
      familyId: "fam-1",
      userId: "u1",
      hash: initialToken.hash,
      expiresAt: new Date(now.getTime() + 86400000),
      usedAt: null,
      revokedAt: null,
    };
    await repo.save(record);

    const newValue = await refreshToken.execute(initialToken.value);

    expect(typeof newValue).toBe("string");
    expect(newValue.length).toBeGreaterThan(0);
    expect((await repo.findByHash(initialToken.hash))!.usedAt).toEqual(now);
  });

  it("should throw UnknownRefreshToken if the hash is not found", async () => {
    await expect(refreshToken.execute("unknown")).rejects.toThrow(
      UnknownRefreshToken
    );
  });

  it("should throw ExpiredRefreshToken if past expiresAt", async () => {
    const initialToken = factory.create();
    await repo.save({
      id: "1",
      familyId: "f1",
      userId: "u1",
      hash: initialToken.hash,
      expiresAt: new Date(now.getTime() - 1000),
      usedAt: null,
      revokedAt: null,
    });
    await expect(refreshToken.execute(initialToken.value)).rejects.toThrow(
      ExpiredRefreshToken
    );
  });

  it("should throw RevokedRefreshToken if revokedAt is set", async () => {
    const initialToken = factory.create();
    await repo.save({
      id: "1",
      familyId: "f1",
      userId: "u1",
      hash: initialToken.hash,
      expiresAt: new Date(now.getTime() + 86400000),
      usedAt: null,
      revokedAt: now,
    });
    await expect(refreshToken.execute(initialToken.value)).rejects.toThrow(
      RevokedRefreshToken
    );
  });

  it("should throw ReusedRefreshToken if usedAt is already set", async () => {
    const initialToken = factory.create();
    await repo.save({
      id: "1",
      familyId: "f1",
      userId: "u1",
      hash: initialToken.hash,
      expiresAt: new Date(now.getTime() + 86400000),
      usedAt: now,
      revokedAt: null,
    });
    await expect(refreshToken.execute(initialToken.value)).rejects.toThrow(
      ReusedRefreshToken
    );
  });

  it("should throw ReusedRefreshToken and revoke family if markUsed returns false (concurrency)", async () => {
    const initialToken = factory.create();
    await repo.save({
      id: "1",
      familyId: "f1",
      userId: "u1",
      hash: initialToken.hash,
      expiresAt: new Date(now.getTime() + 86400000),
      usedAt: null,
      revokedAt: null,
    });

    // Simulate concurrency by making markUsed return false
    repo.markUsed = async () => false;

    await expect(refreshToken.execute(initialToken.value)).rejects.toThrow(
      ReusedRefreshToken
    );

    const record = await repo.findByHash(initialToken.hash);
    expect(record!.revokedAt).toEqual(now);
  });
});

// -- Logout -------------------------------------------------------------------

describe("Logout", () => {
  let logout: Logout;
  let repo: InMemoryRefreshTokenRepository;
  let factory: FakeRefreshTokenFactory;
  let clock: MutableClock;

  beforeEach(() => {
    repo = new InMemoryRefreshTokenRepository();
    factory = new FakeRefreshTokenFactory();
    clock = new MutableClock(now);
    logout = new Logout(repo, factory, clock);
  });

  it("should revoke family after logout", async () => {
    const token = factory.create();
    await repo.save({
      id: "1",
      familyId: "f1",
      userId: "u1",
      hash: token.hash,
      expiresAt: new Date(now.getTime() + 86400000),
      usedAt: null,
      revokedAt: null,
    });

    await logout.execute(token.value);

    const record = await repo.findByHash(token.hash);
    expect(record!.revokedAt).toEqual(now);
  });

  it("should throw UnknownRefreshToken if not found", async () => {
    await expect(logout.execute("unknown")).rejects.toThrow(
      UnknownRefreshToken
    );
  });
});
