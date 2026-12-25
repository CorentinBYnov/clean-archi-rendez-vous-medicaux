import { UnknownRefreshToken } from "../domain/modele";
import { Horloge, RefreshTokenFactory, RefreshTokenRepository } from "./ports";

export class Logout {
  constructor(
    private readonly repository: RefreshTokenRepository,
    private readonly factory: RefreshTokenFactory,
    private readonly clock: Horloge
  ) {}

  async execute(rawToken: string): Promise<void> {
    const hash = this.factory.hash(rawToken);
    const record = await this.repository.findByHash(hash);

    if (!record) {
      throw new UnknownRefreshToken();
    }

    await this.repository.revokeFamily(
      record.familyId,
      this.clock.maintenant()
    );
  }
}
