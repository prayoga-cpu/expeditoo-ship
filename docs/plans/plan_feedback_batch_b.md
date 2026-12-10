# Plan — batch B of the open feedback (December 2026)

Source: the portal at the top of `STATUS.md`, rows decided on 2026-12-10.
One release per group; each row goes ✅ in the release that builds it.

| Step | Rows | What | Files | Migration |
|---|---|---|---|---|
| 1 | W2 | Saved messages in a conversation | `saved_messages` schema, DAL, service, `/api/saved-messages`, `SavedMessagesButton` in the composer | `0051` |
| 2 | W1 | A 1–5 rating of the app in the feedback dialog, average in the console | `feedback_tickets.rating`, DTO, `FeedbackDialog`, `FeedbackConsole` | `0051` (same file) |
| 3 | U2 | Envelope with the unread count beside the bell | `HeaderToolbox` | — |
| 4 | T11 | Access note and on-site contacts on the run page | driver run detail | — |
| 5 | T1 / T3 | « Sur mes trajets » filter and count on the board | board search, `carrier_routes` | — |
| 6 | H1 | Home button that opens `/create` with the assistant | landing, `RequestAssistant` | — |
| 7 | L1 | Phone rows to the density standard | the rows named in L1 | — |
| 8 | A2, H2, S1 | Town-level map on the home page, public driver page, sign-in photo | marketing | — |

Specs: `saved_messages_spec.md` (step 1), `app_rating_spec.md` (step 2). The
other steps change no contract and are specified by their portal row.

Order is by dependency only: 1 and 2 share the migration, the rest are
independent. Each step ends with its tests, `tsc`, eslint on the touched files.
