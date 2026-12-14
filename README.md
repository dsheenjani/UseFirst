# UseFirst

UseFirst is a kitchen inventory and recipe-planning application. Track dated food batches, find recipes that fit current stock, use ingredients closest to expiry first, manage shopping, and record discarded food.

The project is a JavaScript MERN application: a React/Vite client, an Express API, and MongoDB accessed through Mongoose. User data is private to each account. The interface is designed for both phone and desktop use.

## What it does

- Keeps pantry purchases as separate batches, each with a quantity, location, purchase date, and expiry date.
- Converts supported input units to integer base units: grams (`g`), millilitres (`ml`), and pieces (`pcs`).
- Highlights fresh, use-soon, and expired batches using the configured time zone.
- Ranks built-in and personal recipes by ingredient coverage and expiry urgency.
- Uses FEFO (first-expiring, first-out) when cooking; a MongoDB transaction prevents partial deductions.
- Adds missing recipe ingredients to a deduplicated shopping list and moves bought lines into pantry batches.
- Records discarded batches in a private waste log and summarizes it by month, reason, and category.
- Offers a fixed seeded ingredient catalogue, account registration, and cookie-based authentication.

## Stack

| Area | Implementation |
|---|---|
| Client | React 19, React Router 7, Vite 8, TanStack Query 5 |
| Styling | CSS Modules and global CSS tokens; self-hosted Nunito font |
| API | Node.js 24+, Express 5, Zod 4 |
| Persistence | MongoDB, Mongoose 9 |
| Authentication | bcryptjs password hashes; JWT in an httpOnly cookie |
| Tests | Vitest, Supertest, mongodb-memory-server replica set, Testing Library, jsdom |
| Development | npm workspaces-by-prefix scripts and `concurrently` |

## Architecture

```mermaid
flowchart LR
  Browser["Phone or desktop browser"] --> React["React app<br/>Vite · Router · TanStack Query"]
  React -->|"fetch /api · cookie included"| Express["Express API"]
  Express --> Middleware["Security · rate limits · auth · Zod validation"]
  Middleware --> Routes["Routes"]
  Routes --> Controllers["Thin controllers"]
  Controllers --> Services["Application services"]
  Services --> Domain["Pure domain functions<br/>units · expiry · ranking · FEFO"]
  Services --> Mongoose["Mongoose models"]
  Mongoose <--> MongoDB[("MongoDB Atlas")]
  Services --> Controllers
  Controllers -->|"JSON success or error envelope"| React
```

In development Vite proxies `/api` to `http://localhost:5000`, so the browser uses one origin for API calls and cookies. More detail is in [the architecture guide](docs/architecture.md).

## Data model

All records have Mongoose timestamps. `id` is exposed in JSON instead of `_id`; `__v` and `passwordHash` are omitted.

| Collection | Purpose and important fields |
|---|---|
| `users` | Account name, normalized unique email, password hash (`select: false`). |
| `ingredients` | Seeded read-only reference catalogue: name, category, base unit, shelf-life default, storage default, staple flag, aliases. |
| `pantryitems` | One user's one purchase batch: ingredient, integer base-unit quantity, location, `purchasedOn`, `expiresOn`, optional note. |
| `recipes` | Built-in recipe (`owner: null`) or a user's own recipe; title, serving count, cook time, tags, embedded ingredient quantities, steps. |
| `shoppingitems` | A user's ingredient and quantity, bought state, optional source recipe. A partial unique index allows one unbought line per ingredient per user. |
| `wastelogs` | A user's discarded quantity and reason, with ingredient name/category snapshots and a timestamp. |

Ownership is enforced in service queries. Recipe reads include built-ins and the signed-in user's recipes; only an owner can edit or delete a personal recipe. See the [schema and relationship notes](docs/architecture.md#data-model).

## API overview

All routes are under `/api`. Health and config are public; registration and login are public; the rest require the `usefirst_token` cookie. Success responses use `{ "data": ... }`; paginated lists also include `pagination`. Errors use `{ "error": { "code", "message", "details" } }`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/health` | Database-aware health response (503 when MongoDB is disconnected). |
| `GET` | `/config` | Time zone, use-soon threshold, supported units, categories, locations, reasons, and recipe tags. |
| `POST` | `/auth/register` | Register and set the auth cookie. |
| `POST` | `/auth/login` | Authenticate and set the auth cookie. |
| `POST` | `/auth/logout` | Clear the auth cookie. |
| `GET` | `/auth/me` | Return the current user. |
| `GET` | `/ingredients` | Search the seeded ingredient catalogue by name/alias prefix or category. |
| `GET`, `POST` | `/pantry` | List/filter/paginate pantry batches; create a batch. |
| `GET` | `/pantry/summary` | Pantry status counts and items to use first. |
| `GET`, `PUT`, `DELETE` | `/pantry/:id` | Read, update, or remove an owned batch. |
| `POST` | `/pantry/:id/discard` | Atomically log and remove a batch. |
| `GET` | `/recipes` | List visible recipes with scope, tag, search, and pagination filters. |
| `GET` | `/recipes/suggestions` | Return ranked recipe suggestions for current stock. |
| `POST` | `/recipes` | Create a personal recipe. |
| `GET`, `PUT`, `DELETE` | `/recipes/:id` | Read a visible recipe, or update/delete an owned recipe. |
| `POST` | `/recipes/:id/cook` | Atomically deduct ingredients using FEFO. |
| `GET`, `POST` | `/shopping` | List shopping items or add/increment an open line. |
| `POST` | `/shopping/from-recipe/:recipeId` | Add recipe shortfalls without repeatedly increasing an existing line. |
| `PATCH`, `DELETE` | `/shopping/:id` | Update or remove an owned shopping line. |
| `POST` | `/shopping/:id/move-to-pantry` | Atomically create a pantry batch from a bought line and remove that line. |
| `DELETE` | `/shopping/bought` | Clear bought lines. |
| `GET` | `/waste` | Paginated waste history. |
| `GET` | `/waste/summary` | Waste totals grouped by category, reason, and local month. |

For query parameters, validation rules, and status-code conventions, see [architecture and API details](docs/architecture.md#api-and-request-flow). State-changing requests with a body must use JSON; the API limits JSON bodies to 100 KB.

## Setup

### Requirements

- Node.js 24 or newer and npm.
- MongoDB Atlas (or another MongoDB replica-set deployment). Transactions are used by cooking, discarding, and moving bought items to pantry.
- Network access to the configured MongoDB deployment.

### Quick start (Windows PowerShell)

From the project checkout:

```powershell
npm run install:all
Copy-Item server\.env.example server\.env
```

Edit `server\.env`. Set `MONGODB_URI` to your database connection string and replace `JWT_SECRET` with a private random value of at least 32 characters. Keep `.env` local; `.env.example` contains placeholders only.

```powershell
npm run seed
npm run dev
```

Open `http://localhost:5173`. The client dev server proxies API requests to port `5000`.

Before seeding a new checkout, verify the database connection:

```powershell
npm run check:db
npm run seed
```

The Atlas project must contain an M0 or larger replica set, and the laptop or server IP must be allowlisted as an exact `/32` entry. MongoDB transactions require replica-set support.

If login returns an unexpected server error, run `npm run check:db` before troubleshooting the frontend. A public-IP change can require a new exact `/32` Atlas allowlist entry, and an expired Atlas CLI session must be renewed through `atlas auth login`. Do not disable TLS verification or use a broad network allowlist.

### Configuration and other commands

| Variable | Meaning |
|---|---|
| `NODE_ENV` | `development`, `test`, or `production`; defaults to `development`. |
| `PORT` | API port; defaults to `5000`. |
| `MONGODB_URI` | Required MongoDB connection URI. |
| `JWT_SECRET` | Required signing secret, at least 32 characters. |
| `JWT_EXPIRES_IN` | Token and cookie lifetime; defaults to `7d`. |
| `CLIENT_URL` | Allowed client origin; defaults to `http://localhost:5173`. |
| `APP_TIMEZONE` | IANA zone for calendar-day expiry and waste reports; defaults to `Asia/Kolkata`. |
| `USE_SOON_DAYS` | Inclusive number of days considered use-soon; defaults to `3`. |

Root scripts:

```powershell
npm run dev
npm run seed
npm run seed:reference
npm run check:db
npm test
npm run build
```

`npm run seed:reference` upserts the catalogue and built-in recipes. `npm run seed` also recreates only the two demo accounts and their demo-owned records; it does not clear unrelated user accounts. The reference seed is safe to repeat. To run one side directly, use `npm --prefix server run test` or `npm --prefix client run test`.

## Demo accounts

These are seeded demonstration accounts, not production credentials. The same values are defined in `server/data/demo-data.js`.

| Account | Email | Password | Demonstrates |
|---|---|---|---|
| Demo Cook | `demo@usefirst.test` | `Demo12345` | Pantry batches, use-soon and expired items, recipe suggestions, shopping, waste history, and a personal recipe. |
| Guest | `guest@usefirst.test` | `Guest12345` | Three pantry batches and account data isolation. |

Run the seed command against a database you control before using these accounts. Do not reuse these demo passwords.

## Core algorithms

**Recipe ranking:** for every non-staple recipe line, coverage is `min(have, need) / need`. The final score is `0.7 * mean coverage + 0.3 * mean expiry urgency`, rounded to three decimals. In the specification worked example, coverage is `0.75`, urgency is `0.3125`, and score is `0.619`; the recipe is not cookable because Cream is missing. Staple ingredients such as salt and cooking oil are ignored, while expired batches do not contribute stock.

The urgency bonus uses the number of all non-staple recipe lines as its denominator, including missing and fresh ingredients. Only stock with an earliest batch inside the use-soon window contributes a non-zero urgency value.

**FEFO deduction:** when cooking, the earliest non-expired batch of each ingredient is consumed first, then the next earliest batch. Equal expiry dates are ordered by creation time. For example, 300 ml of milk expiring in one day and 500 ml expiring in four days can satisfy a 600 ml requirement by fully consuming the first batch and leaving 200 ml in the second.

**Transactions:** cooking, discarding, and moving a purchased shopping line into the pantry use MongoDB sessions and transactions. This prevents a stock update or waste record from being committed while a second ingredient is short or a later transaction step fails.

**Authentication limitation:** logout clears the httpOnly cookie but does not revoke a separately copied JWT before it expires. A JWT session store or refresh-token system is not implemented.

## Testing and build

Run the root command:

```powershell
npm test
npm run test:e2e
npm run build
```

Current automated results: server **13 test files / 74 tests passed**; client **6 test files / 17 tests passed**; total **91 unit/component/integration tests**; Playwright **18/18 acceptance scenarios passed**. The production client build and server `node --check` build completed successfully. Root, server, and client dependency audits reported zero vulnerabilities. These facts and the live Atlas report are recorded in [test results](docs/test-results.md). Automated tests use an in-memory MongoDB replica set where required; the first run may download a MongoDB binary. Applicant manual verification remains separate and the M1–M18 rows are marked `Not run` until Sheenjani confirms them in [the manual test plan](docs/manual-test-plan.md).

## Screenshots

The following screenshots showcase UseFirst's core features, user interface, and responsive design.

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Pantry Management
![Pantry Management](docs/screenshots/pantry.png)

### Recipe and Cooking
![Recipe and Cooking](docs/screenshots/cook.png)

### Shopping List
![Shopping List](docs/screenshots/shopping.png)

### Waste Insights
![Waste Insights](docs/screenshots/waste.png)

### Mobile Dashboard
<img src="docs/screenshots/mobile-dashboard.png" alt="Mobile Dashboard" width="320">

[View screenshots directory](docs/screenshots/)

## Known limitations

- Ingredient selection comes from a fixed seeded catalogue; users cannot create ingredients.
- A recipe is cooked at its stated serving quantities; there is no scaling.
- Only `g`/`kg`, `ml`/`l`, and `pcs` are supported; there are no cup/spoon conversions.
- Expiry is user-entered or prefilled from an ingredient's typical shelf-life default. It is not a food-safety guarantee.
- One configured application time zone is used for date-sensitive behavior.
- Ranking weights are fixed in the implementation (70% coverage and 30% expiry urgency).
- There is no password reset, household sharing, calendar planner, notification service, barcode scanner, nutrition database, or external recipe service.
- MongoDB Atlas Free has provider quotas and availability constraints; transactions require a replica set.
- The in-memory integration database may need a one-time MongoDB binary download and network access.

## Future improvements

Potential additions include user-defined ingredients, recipe scaling, expiry notifications, barcode entry, shared household kitchens, and nutrition data. These are not current features.

## CodeZero development experience

All four CodeZero repository reviews are:

| Activity | Review outcome |
|---|---|
| 1 - Architecture and request lifecycles | Verified frontend/backend architecture and authentication flows; fixed account-cache isolation and stale-401 handling. |
| 2 - Core algorithms and FEFO | Verified quantity, expiry, ranking and FEFO behavior; clarified documentation and added boundary regressions. |
| 3 - Security and transaction integrity | Verified authentication, ownership and transactions; fixed concurrent shopping overflow and stale logout handling. |
| 4 - Frontend and documentation review | Read-only review confirmed navigation, form, state, responsive, accessibility and documentation foundations. |

Activity 4 did not execute tests or modify files. Detailed findings and actual verification results are recorded in [the CodeZero activity log](docs/codezero-activity-log.md).
