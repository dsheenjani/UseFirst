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

## Testing and build

Run the root command:

```powershell
npm test
npm run build
```

Most recently run for this documentation update: server **13 test files / 56 tests passed**; client **5 test files / 13 tests passed**. The production client build and server `node --check` build completed successfully. These facts and the live Atlas report are recorded in [test results](docs/test-results.md). The automated tests use an in-memory MongoDB replica set; the first run may download a MongoDB binary. Browser manual checks have **not** been run; all rows in the [manual test plan](docs/manual-test-plan.md) remain `Not run`.

## Screenshots

The files linked below already existed in `docs/screenshots/`; no screenshots were generated for this documentation update.

| Screen | Image |
|---|---|
| Dashboard | [dashboard.png](docs/screenshots/dashboard.png) |
| Dashboard on mobile | [mobile-dashboard.png](docs/screenshots/mobile-dashboard.png) |
| Pantry | [pantry.png](docs/screenshots/pantry.png) |
| Cooking | [cook.png](docs/screenshots/cook.png) |
| Shopping | [shopping.png](docs/screenshots/shopping.png) |
| Waste insights | [waste.png](docs/screenshots/waste.png) |

The image directory also has a [screenshots index](docs/screenshots/README.md).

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

## CodeZero status

Pending. No CodeZero activity has been recorded in the project documentation.
