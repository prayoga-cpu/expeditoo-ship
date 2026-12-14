# Board chips (V22)

Status: built in 2.128.0 (client, 13 Dec: filter chips as on Cocolis).

Five single-choice chips above the driver board, held in the URL: **Voir tout**, **Mes trajets**, **Urgentes**, **Autour de moi**, **Résa instantanée**.

| Chip | Effect |
|---|---|
| Voir tout | clears the five below |
| Mes trajets | the existing « sur mes trajets » filter (declared trips) |
| Urgentes | `urgent=1`: pickup (window end if flexible) between now and now + `URGENT_WITHIN_HOURS` (`src/lib/urgency.ts`); SQL compares ISO strings with `::timestamptz` (gotcha 23) |
| Autour de moi | the board's « Ma position » (`useMyPosition`) with its radius |
| Résa instantanée | the existing `origin=expedion` lane (escalated jobs a driver may take at their budget) |

`patchForChip` / `activeChip` in `BoardChips.tsx` are the only place a chip is mapped to filters. Only « Urgentes » needed a server parameter. `activeFilterCount` counts the chip. Tests: `BoardChips.test.tsx`, `jobBoardUrl.test.ts`, `browse-listings-query.test.ts`.
