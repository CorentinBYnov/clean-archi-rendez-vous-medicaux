# ADR 0001 - Pagination of the patient appointments list

- Statut : accepté
- Date : 2026-12-13

## Contexte

`GET /patients/{patientId}/appointments` returns a collection that only grows:
every booking adds an item, and cancelled appointments stay in the list. The response must be bounded, so the list has to be paginated. Items are sorted by start date, then by id, so that the order is the same from one request to the next.

Constraints:

- The data lives in PostgreSQL and the contract is described in OpenAPI.
- A patient has a small number of appointments.
- Appointments change between two page requests (bookings and cancellations).
- Clients may want to show the number of results and jump to a given page.

## Options envisagées

1. **Offset pagination** (`offset` and `limit`).
    - Advantages:
        + very simple;
        + allows a `total` and direct access to any page;
        + easy to describe in the contract.
    - Drawbacks:
        + if an item is added or removed between two requests, the next page shifts (an item can be seen twice or skipped);
        + the database must skip the first `offset` rows, so the cost grows with the offset;
        + the `total` needs a second `COUNT(*)` query.
2. **Cursor pagination** (opaque `cursor` and `limit`, keyset on `(start_at, id)`).
    - Advantages:
        + stable when data changes;
        + constant cost thanks to an index.
    - Drawbacks:
        + no direct access to page N and no cheap `total`;
        + the cursor must be encoded and decoded;
        + the sort must be strictly deterministic;
        + more complex contract and tests.

## Décision

We use offset pagination: `offset` (default 0) and `limit` (default 20), sorted by `start_at` then `id`, with `total` in the response.

## Conséquences

- Easier: a simple implementation and contract, page numbers and a result count for clients.
- Harder: a booking or cancellation between two page requests can shift the items of the next page. This is acceptable for the short list of a single patient.
- Cost: one extra `COUNT(*)` query per request.
- To watch: if a list becomes large or is read while it changes a lot we may need to switch to cursors. That would change the contract (new parameter, no more `total`).
