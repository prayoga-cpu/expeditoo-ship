# Importing a file of requests (R15)

Status: built in 2.128.0. Client ask (sheet, « demander »): « créer une commande pour importer un fichier de demandes ».

## 1. What it is

A requester with many jobs exports them from their own system and uploads the file on « Mes demandes » → **Importer**. The app reads it, shows what it understood row by row, returns the same rows **in Expeditop's format** (a file to download and fix), and on confirmation creates **drafts**. Nothing is ever published by the import: the requester opens each draft and publishes it (gotcha 19).

v1 reads **CSV** (`;`, `,` or tab; quotes, BOM). PDF and photo slips stay with `/admin/bordereaux` (`expedion-extraction.service.ts`), a staff tool for auction-house slips; a client's own export is a table, not a picture. A real sample was not available when this was written (production slips are not readable from the build session): the synonym list in `src/lib/listing-import.ts` is the part to extend when one arrives.

## 2. Our format

`titre; poids_kg; quantite; adresse_depart; code_postal_depart; ville_depart; adresse_arrivee; code_postal_arrivee; ville_arrivee; date_retrait; date_livraison; budget_eur; description` and, on the way back only, `remarque`.

Required per row: titre, poids_kg (> 0), ville_depart, ville_arrivee, date_retrait, budget_eur (> 0). The postal code is required by the schema for France. `date_livraison` empty = the pickup day. A day is `AAAA-MM-JJ` or `JJ/MM/AAAA` (day first). A day becomes the « n'importe quand » window 06:00–22:00, not flexible. Every endpoint is `locationType: house` (no floor question) and every row `publish: false`.

## 3. `POST /api/listings/import` — read, create nothing

Body `{ csv }`. Signed in; 10 calls a minute per user. Limits: 1 MB, 200 rows (`FILE_TOO_LARGE` 413, `TOO_MANY_ROWS` 422, `FILE_EMPTY` 422).

1. If the headers are already ours: identity mapping.
2. Else a **deterministic** mapping: exact synonym match, then « contains », the longest synonym wins, a column is used once.
3. Only if a required field is still unmapped and a key exists (`getAssistantClient`, Groq or OpenAI): **the model names columns** — it receives the field list, the headers and the first three rows, answers the exact header per field or null (strict JSON schema, one try, 15 s). `mergeModelMapping` accepts only a real header, a free column and an empty field. **The model never rewrites a value**; mapping is applied by code. A model that fails costs the guess, not the import.
4. Each row goes through `rowToInput`, then `createListingSchema.safeParse` — the schema has the last word. The reason is French (`poids manquant ou illisible`, `code postal de départ : code postal invalide`).

Answer: per-row report (`line`, `title`, `from`, `to`, `problem`), `valid`, `invalid`, `ignoredColumns` (their columns the mapping left out, so nothing is dropped silently), `csv` (our format with the `remarque` column), `usedModel`.

## 4. `POST /api/listings/import/confirm` — only our own format

Body `{ csv }`. Refuses a borrowed session (`IMPERSONATED_READ_ONLY`), 5 calls an hour. A file whose headers are not ours is refused (`NOT_OWN_FORMAT`): a foreign file always goes through §3 first, so what is created is what the client saw. Each valid row → `listingsService.createListing(userId, { …, publish: false })` (pin lookup, phone and the other publication rules apply as they do for a draft); a row that fails is reported in `skipped` and the rest go on. Answer `{ created, skipped[{line, problem}], draftIds }`.

## 5. UI

« Importer » beside « Trouver un transporteur » on `MyRequestsScreen`: a dialog with a file picker, the counts, the ignored columns, up to eight rows to fix, **Télécharger le fichier corrigé**, **Créer N brouillons** (disabled at 0). Picking the corrected file again re-runs §3 on an own-format file. The `ImportRequestsDialog` is stubbed in suites that render the screen without a query client.

## 6. Safety

A cell starting `= + - @` is written with a leading `'` by `toCsv` and read back without it. No file is stored. No pin or `origin` can be set by the file. The model gets headers and three sample rows only.

## 7. Not in v1

XLSX, PDF and photo import; import by an operator on behalf of a client; a saved mapping per client; flexible windows and several precise dates (a day is the only time the file expresses).

## 8. Test coverage

`src/lib/__tests__/listing-import.test.ts` (parser, numbers, days, mapping, rows, rewritten file round trip, formula guard), `listing-import.service.test.ts` (analyse, model limited to three rows, model down, size/row caps, confirm creates drafts and refuses a foreign file, a failing row), `ImportRequestsDialog.test.tsx`.
