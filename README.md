# Card Grader

Inventory and valuation tool for collectors of trading cards. You record the copies you own, grade their condition by hand, and see what they are worth based on past sales.

Every set, character and price in this repository is invented.

## Getting started

You need Node.js 24 or later. There is nothing else to install: the database is the SQLite built into Node.

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. The first run creates the database and fills it with demo data: 3 sets, 120 cards, 40 copies and 500 sales.

| Command | What it does |
|---|---|
| `npm run dev` | API on port 3001 and web app on port 5173, both reloading on changes |
| `npm test` | Tests for the core and the API |
| `npm run typecheck` | Strict type check of every package |
| `npm run build` | Compiles everything into the `dist` folders |
| `npm run seed` | **Deletes everything in the database** and loads the demo data again |

To try the compiled version, run `npm run build`, then `npm start --workspace apps/server` and `npm run preview --workspace apps/web` in two terminals.

The API reads two optional environment variables: `CARD_GRADER_DB` (database file, by default `apps/server/data/card-grader.db`) and `PORT` (3001; the web app's proxy expects this port). It has no user accounts, so it only accepts connections from your own computer.

## Structure

| Folder | Contents |
|---|---|
| `packages/core` | Business rules as pure functions: grading, median, valuation, CSV parsing. No I/O and no runtime dependencies. |
| `apps/server` | REST API with Fastify and SQLite, plus the demo data generator |
| `apps/web` | React app built with Vite |

The server and the web app both import the core, so the grade you preview in the browser is computed by the same code that values your collection. In development they read its TypeScript sources directly, through the `source` export condition, so you never have to build it first.

## How a grade is calculated

You score four subgrades with whole numbers from 1 (worst) to 10 (best).

| Subgrade | Weight |
|---|---|
| Centering | 20% |
| Corners | 25% |
| Edges | 25% |
| Surface | 30% |

1. Take the weighted average and round it to the nearest whole number. Halves round up.
2. The final grade can be at most one point above the worst subgrade.

For example, 10 / 10 / 10 / 6 averages 8.8, which rounds to 9. The worst subgrade is 6, so the final grade is **7**.

The weights and the cap are constants in [`grading.ts`](packages/core/src/grading.ts).

## How a copy is valued

- **Reference price:** the median of the 5 latest sales of that card at exactly that grade, or of however many there are if fewer.
- **Gain or loss:** reference price minus purchase price.
- **No estimate:** an ungraded copy, or one whose grade has no sales, has no value. It is not counted as zero: it stays out of the collection's value and gain, and the app says how many copies were left out.

Amounts are stored as whole cents, in US dollars.

## Importing sales

Use **My collection → Import reference sales** with a CSV file like this:

```csv
date,card,grade,price
2026-03-14,EMB-012,8,12.50
2026-03-15,TID-001,10,4
```

- `date` is `YYYY-MM-DD`, `card` is the code shown in the catalog, `grade` is a whole number from 1 to 10, and `price` is a positive amount with a decimal point and no symbols.
- Columns must be separated by commas. Spreadsheets in some languages export semicolons instead.
- If any line is wrong, nothing is imported and you get a list of what to fix, line by line.
- Duplicates are not detected: importing a file twice adds its sales twice.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/sets` | List sets |
| GET | `/api/cards?setId=&q=` | List cards, optionally by set and by name or code |
| GET | `/api/cards/:id/sales` | Sales of a card, newest first |
| GET | `/api/copies` | List copies with their grade and value |
| POST | `/api/copies` | Add a copy: `cardId`, `purchaseDate`, `purchasePriceCents`, optional `notes` |
| GET | `/api/copies/:id` | One copy |
| PATCH | `/api/copies/:id` | Change `purchaseDate`, `purchasePriceCents` or `notes` |
| DELETE | `/api/copies/:id` | Delete a copy |
| PUT | `/api/copies/:id/grade` | Set the four subgrades |
| POST | `/api/sales/import` | Import sales, with a `text/csv` body |
| GET | `/api/collection/summary` | Totals for the collection |

The catalog is read-only and comes from the demo data.

## License

[MIT](LICENSE)
