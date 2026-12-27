import type { Role, Utilisateur } from "../domain/modele";

export interface UtilisateurRepository {
  parEmail(email: string): Promise<Utilisateur | null>;
  parId(id: string): Promise<Utilisateur | null>;
  enregistrer(u: Utilisateur): Promise<void>;
}

export interface HacheurMotDePasse {
  hacher(motDePasse: string): Promise<string>;
  verifier(hash: string, motDePasse: string): Promise<boolean>;
}

export interface PolitiqueRoles {
  roleInitial(email: string): Role;
}

export interface Horloge {
  maintenant(): Date;
}

export interface GenerateurId {
  nouveau(): string;
}

export interface AccessTokenIssuer {
  emit(payload: AccessTokenPayload): Promise<string>;
}

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export interface RefreshTokenFactory {
  create(): RefreshToken;
  hash(value: string): string;
}

export interface RefreshToken {
  value: string;
  hash: string;
}

export interface RefreshTokenRecord {
  id: string;
  familyId: string;
  userId: string;
  hash: string;
  expiresAt: Date;
  usedAt: Nullable<Date>;
  revokedAt: Nullable<Date>;
}

export interface RefreshTokenRepository {
  findByHash(hash: string): Promise<Nullable<RefreshTokenRecord>>;
  save(record: RefreshTokenRecord): Promise<void>;
  markUsed(hash: string, usedAt: Date): Promise<boolean>;
  revokeFamily(familyId: string, revokedAt: Date): Promise<void>;
}

type Nullable<T> = T | null;
