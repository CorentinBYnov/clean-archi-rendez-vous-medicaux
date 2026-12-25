import {
  GenerateurId,
  Horloge,
  RefreshTokenFactory,
  RefreshTokenRecord,
  RefreshTokenRepository,
  UtilisateurRepository,
} from "../../src/application/ports";
import { Utilisateur } from "../../src/domain/modele";

export class MutableClock implements Horloge {
  private _now: Date;
  constructor(now: Date) {
    this._now = now;
  }
  maintenant() {
    return this._now;
  }
  setNow(now: Date) {
    this._now = now;
  }
}

export class SequentialIds implements GenerateurId {
  private counter = 0;
  nouveau() {
    return `id-${++this.counter}`;
  }
}

export class InMemoryUtilisateurRepository implements UtilisateurRepository {
  private users = new Map<string, Utilisateur>();

  async parEmail(email: string) {
    return (
      Array.from(this.users.values()).find((u) => u.email.valeur === email) ??
      null
    );
  }

  async parId(id: string) {
    return this.users.get(id) ?? null;
  }

  async enregistrer(u: Utilisateur) {
    this.users.set(u.id, u);
  }
}

export class FakeRefreshTokenFactory implements RefreshTokenFactory {
  private counter = 0;

  create() {
    const value = `raw-token-${++this.counter}`;
    return { value, hash: this.hash(value) };
  }

  hash(value: string) {
    return `hash-${value}`;
  }
}

export class InMemoryRefreshTokenRepository implements RefreshTokenRepository {
  private tokens = new Map<string, RefreshTokenRecord>();

  async findByHash(hash: string) {
    return this.tokens.get(hash) ?? null;
  }

  async save(record: RefreshTokenRecord) {
    this.tokens.set(record.hash, record);
  }

  async markUsed(hash: string, usedAt: Date): Promise<boolean> {
    const record = this.tokens.get(hash);
    if (!record || record.usedAt) return false;
    record.usedAt = usedAt;
    return true;
  }

  async revokeFamily(familyId: string, revokedAt: Date) {
    for (const record of this.tokens.values()) {
      if (record.familyId === familyId) {
        record.revokedAt = revokedAt;
      }
    }
  }
}
