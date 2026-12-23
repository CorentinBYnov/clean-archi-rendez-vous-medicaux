import { InvalidCredentials, Utilisateur } from "../domain/modele";
import { HacheurMotDePasse, UtilisateurRepository } from "./ports";

export class Login {
  constructor(
    private readonly utilisateurs: UtilisateurRepository,
    private readonly hacheur: HacheurMotDePasse
  ) {}

  async execute(credentials: {
    email: string;
    password: string;
  }): Promise<Utilisateur> {
    const utilisateur = await this.utilisateurs.parEmail(credentials.email);
    if (!utilisateur) {
      throw new InvalidCredentials();
    }
    const isPasswordValid = await this.hacheur.verifier(
      utilisateur.hashMotDePasse,
      credentials.password
    );
    if (!isPasswordValid) {
      throw new InvalidCredentials();
    }
    return utilisateur;
  }
}
