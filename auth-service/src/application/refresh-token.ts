// Imports ---------------------------------------------------------------------

import {
  ExpiredRefreshToken,
  ReusedRefreshToken,
  RevokedRefreshToken,
  UnknownRefreshToken,
} from "../domain/modele";
import {
  GenerateurId,
  Horloge,
  RefreshTokenFactory,
  RefreshTokenRepository,
} from "./ports";

// Constants -------------------------------------------------------------------

const refreshTokenExpirationDays = 14;

// RefreshToken ----------------------------------------------------------------

export class RefreshToken {
  constructor(
    private readonly repository: RefreshTokenRepository,
    private readonly factory: RefreshTokenFactory,
    private readonly ids: GenerateurId,
    private readonly clock: Horloge
  ) {}

  async execute(rawToken: string): Promise<string> {
    const hash = this.factory.hash(rawToken);
    const record = await this.repository.findByHash(hash);

    if (!record) {
      throw new UnknownRefreshToken();
    }
    if (record.revokedAt) {
      throw new RevokedRefreshToken();
    }
    if (record.expiresAt < this.clock.maintenant()) {
      throw new ExpiredRefreshToken();
    }

    if (record.usedAt) {
      await this.repository.revokeFamily(
        record.familyId,
        this.clock.maintenant()
      );
      throw new ReusedRefreshToken();
    }

    const now = this.clock.maintenant();
    const marked = await this.repository.markUsed(hash, now);
    if (!marked) {
      await this.repository.revokeFamily(record.familyId, now);
      throw new ReusedRefreshToken();
    }

    const newToken = this.factory.create();
    const newRecord = {
      id: this.ids.nouveau(),
      familyId: record.familyId,
      userId: record.userId,
      hash: newToken.hash,
      expiresAt: new Date(
        now.getTime() + refreshTokenExpirationDays * 24 * 60 * 60 * 1000
      ),
      usedAt: null,
      revokedAt: null,
    };
    await this.repository.save(newRecord);

    return newToken.value;
  }
}
