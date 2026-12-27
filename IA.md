# Usage des IA

Déclarez ici tout usage d'un assistant d'IA (intelligence artificielle) générative.

| Date | Outil | Ce qui a été demandé | Ce qui a été gardé ou corrigé |
|---|---|---|---|
| 2026-11-26 | Claude Sonnet 5.5 | Revérifier `modele.ts` | `SlotAlreadyBooked` renommé `SlotAlreadyBookedError` ; `Object.freeze` sur `TimeSlot` ; liste `_appointments` désormé privé |
| 2026-12-08 | Claude Sonnet 5.5 | Expliquer vitest | _ |
| 2026-12-08 | Claude Sonnet 5.5 | Revérifier les tests unitaires | Ajout du test de chevauchement de créneaux par inclusion (exemple : R1 de 9 à 10, R2 de 9:30 à 9:45) |
| _ | Claude Sonnet 5.5 | Divers échanges sur le code déjà existant dans `auth-service` pour mieux le comprendre | _ |
| 2026-12-11 | Claude Sonnet 5.5 | Échanger sur le choix des routes | Liste paginé sous patient ; routes validées |
| 2026-12-11 | Claude Sonnet 5.5 | Expliquer la pagination par curseur | Choix de pagination par décalage |
| 2026-12-12 | Claude Sonnet 5.5 | Vérifier les tests des routes | Création de l'helper buildTestApp |
| 2026-12-13 | Claude Sonnet 5.5 | Revérifier le schéma SQL | Ajout des index |
| 2026-12-13 | Claude Sonnet 5.5 | Échanger sur la pagination | Création d'une fonction retry |
| 2026-12-13 | Claude Sonnet 5.5 | Aider à la sauvegarde dans PostgresScheduleRepository | `pool.connect` ; séparation en deux requètes : architecture try catch ; `client.release` |
| 2026-12-13 | Claude Sonnet 5.5 | Expliquer le fonctionnement de Bruno | Création d'un environement `local` |
| 2026-12-14 | Claude Sonnet 5.5 | Aider à lister toutes les erreurs possibles par route | Ajout de JSON mal formé |
| 2026-12-20 | Claude Sonnet 5.5 | Vérifier la séparation entre erreurs domaine et application | Séparation de `AppointmentNotInScheduleError` et `AppointmentNotFoundError` |
| 2026-12-21 | Claude Sonner 5.5 | Vérifier `errors.test.ts` | Ajout de `UnavailableScheduleRepository` |
| 2026-12-23 | Qwen3.7-Plus | Vérifier `port.ts` de `auth-service` | _ |
| 2026-12-23 | Qwen3.7-plus | Aider avec `jwt-access-token-issuer.ts` de `auth-service` | Création de la classe `JwtAccessTokenIssuer` |
| 2026-12-24 | Qwen3.7-Plus | Vérifier le schéma SQL de `auth-service` | Ajout des index |
| 2026-12-24 | Qwen3.7-Plus | Vérifier `logout.ts` de `auth-service` | _ |
| 2026-12-24 | Qwen3.7-Plus | Vérifier les tests unitaires de `auth-service` | Ajout de `repo.markUsed = async () => false;` pour simuler la concurrence |
| 2026-12-25 | Qwen3.7-Plus | Échanger sur les autorisations du rôle admin | L'admin peut consulter et modifier les rendez-vous de tout patient |
| 2026-12-27 | Qwen3.7-Plus | Expliquer comment intégrer l'autorisation dans l'existant | Création de la classe `FakeAccessTokenVerifier` |
