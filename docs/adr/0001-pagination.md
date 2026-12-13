# ADR 0001 - Pagination de la liste des rendez-vous des patients

- Statut: accepté
- Date : 2026-12-13

## Contexte

`GET /patients/{patientId}/appointments` renvoie une collection qui ne fait que croître :
chaque réservation ajoute un élément et les rendez-vous annulés restent dans la liste. La réponse doit être limitée, donc la liste doit être paginée. Les articles sont triés par date de début, puis par identifiant, de sorte que l'ordre soit le même d'une demande à l'autre.

Contraintes:

- Les données résident dans PostgreSQL et le contrat est décrit dans OpenAPI.
- Un patient a un petit nombre de rendez-vous.
- Les rendez-vous changent entre deux demandes de page (réservations et annulations).
- Les clients peuvent vouloir afficher le nombre de résultats et accéder à une page donnée.

## Options envisagées

1. **Pagination par décalage** (`offset` et `limit`).
    - Avantages:
        + très simple;
        + permet de retourner un `total` et d'avoir un accès direct à n'importe quelle page;
        + facile à décrire dans le contrat.
    - Inconvénients:
        + si un élément est ajouté ou supprimé entre deux requêtes, la page suivante se décale (un élément peut être vu deux fois ou ignoré);
        + la base de données doit lire et ignorer les premières lignes, le coût augmentant donc avec le décalage;
        + le `total` nécessite une deuxième requête `COUNT (*)`.
2. **Pagination avec curseur** (`cursor` opaque et `limit`, jeu de clés sur `(start_at, id)`).
    - Avantages:
        + stable lorsque les données changent;
        + coût constant grâce à un index.
    - Inconvénients:
        + pas d'accès direct à la page N et pas de `total` peu couteux;
        + le curseur doit être encodé et décodé;
        + le tri doit être strictement déterministe;
        + contrat et tests plus complexes.

## Décision

Nous utilisons la pagination par décalage "offset" : `offset` (par défaut 0) et `limit` (par défaut 20), triés par `start_at` puis `id`, avec `total` dans la réponse.

## Conséquences

- Plus facile : une implémentation et un contrat simples, des numéros de page et un total des résultats pour les clients.
- Plus difficile : une réservation ou une annulation entre deux demandes de page peut décaler les éléments de la page suivante. Ceci est acceptable pour la courte liste d'un seul patient.
- Coût: une requête supplémentaire `COUNT (*)` par requête.
- À surveiller : si une liste devient volumineuse ou est lue alors qu'elle change beaucoup, nous devrons peut-être passer aux curseurs. Cela changerait le contrat (nouveau paramètre, plus de `total`).
