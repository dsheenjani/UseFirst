# Architecture and implementation notes

This guide describes the checked-in implementation. It is not a deployment diagram: no hosted client/API URL is configured here.

## Runtime shape

```mermaid
flowchart LR
  User["User agent"] --> Vite["Vite dev server<br/>React app"]
  Vite -->|"same-origin /api proxy<br/>credentials: include"| Express["Node.js · Express 5"]
  Express --> Middleware["Helmet · CORS · JSON · cookies<br/>rate limit · content type"]
  Middleware --> Router["/api route modules"]
  Router --> Auth["Cookie JWT authentication<br/>on private route groups"]
  Auth --> Validate["Zod validation<br/>req.validated"]
  Validate --> Controller["Thin controller"]
  Controller --> Service["Service / use-case logic"]
  Service --> Domain["Pure functions<br/>unit conversion · expiry<br/>ranking · FEFO"]
  Service --> Model["Mongoose"]
  Model <--> Mongo[("MongoDB")]
  Service --> Controller
  Controller --> Express
```

The client uses a small `fetch` wrapper (`client/src/api/http.js`); `credentials: 'include'` sends the httpOnly cookie and response bodies are JSON. Vite forwards `/api` to port 5000. The backend can also run independently, but the client development proxy expects the default API port.

## Repository map

```text
client/
  src/App.jsx                    Routes and unauthorized-session redirect
  src/api/                       Fetch wrappers by resource
  src/components/                Auth, layout, forms, pantry, common, recipes
  src/hooks/useData.js           TanStack Query reads and mutation invalidation
  src/pages/                     Dashboard, pantry, cook, recipes, shopping, waste
  src/styles/                    Global tokens and baseline styles
  src/tests/                     UI and formatter tests
server/
  data/                          Ingredient, system recipe, and demo fixtures
  scripts/                       Reference seed, demo seed, DB check
  src/app.js                     Express middleware composition
  src/server.js                  DB connect, listen, graceful shutdown
  src/config/                    Environment schema and Mongoose connection
  src/controllers/               HTTP request/response adapters
  src/domain/                    Side-effect-free business calculations
  src/middleware/                Auth, JSON guard, rate limit, validation, errors
  src/models/                    Mongoose collections and indexes
  src/routes/                    Public and authenticated API route groups
  src/services/                  Persistence-facing use cases
  src/validators/                Zod schemas for request bodies, ids, and queries
  tests/                         Unit and integration suites
docs/                            Project documentation and existing screenshots
scripts/run-command.mjs          Root command runner for sequential test/build tasks
```

## Request lifecycle and trust boundaries

`server/src/app.js` composes Helmet, a CORS policy for `CLIENT_URL` with credentials, a 100 KB JSON parser, cookie parsing, development request logging, the global rate limiter, the JSON content-type guard, `/api` routes, not-found handling, and centralized error handling. The auth router adds an auth-specific limiter. Both limiters skip requests in test mode.

The route index leaves health, config, and auth routes outside a global authenticated group. Ingredients, pantry, recipes, shopping, and waste are mounted behind `authenticate`. Authentication reads `usefirst_token`, verifies the JWT, loads the current user from MongoDB, and sets `req.user`; the token payload stores the user id as `sub`.

Each route validates the appropriate request body, params, or query with Zod before calling a controller. Validated values are attached to `req.validated`; parsed query values are not written back to Express's read-only `req.query`. Controllers pass `req.user.id` and validated inputs to services and serialize the result envelope. Services own business rules, queries, transactions, and domain-function calls.

The central error handler maps application errors, Mongoose validation and cast errors, duplicate-key errors, JWT errors, and malformed JSON into `{ error: { code, message, details? } }`. Production hides unknown 500 details. A body-bearing state-changing request must be JSON; bodyless DELETE requests are permitted. The global and auth-specific rate limits are 300 and 20 requests per 15-minute window, respectively.

## Client architecture

`client/src/main.jsx` creates a single TanStack Query client (`staleTime: 30 seconds`, `retry: 1`), wraps the app in `BrowserRouter`, loads Nunito, and imports global tokens/base styles. React Router routes public login/register pages separately from the protected shell. `useAuth` reads `GET /api/auth/me`; protected pages show a loading state before redirecting anonymous users. On a non-auth 401 response, the fetch wrapper invokes a handler that clears the `me` query and routes to login.

Resource functions in `client/src/api/` use the shared fetch wrapper. `client/src/hooks/useData.js` defines query keys for pantry, summary, ingredients, recipes, suggestions, shopping, waste, and config; mutations invalidate the resource views affected by a change. Page components combine those hooks with shared empty, error, loading, dialog, toast, and form components. CSS Modules scope page/component styles, while `tokens.css` and `base.css` hold global styles.

The layout exposes a skip link, desktop navigation, a compact bottom navigation, an account menu, and a main-content landmark. Reusable controls include accessible status labels, quantity formatting, ingredient selection, and recipe suggestion cards. Automated UI tests cover key components and form behavior; the manual plan captures wider interaction and responsive checks.

### Authentication cache boundary

The browser keeps the current user under the TanStack Query key `['me']`. Account-specific data uses separate query keys for pantry, recipes, suggestions, shopping, and waste. Before logout, session expiration, or a successful login/registration, `client/src/auth/sessionBoundary.js` advances a session epoch and cancels/removes the Query Client cache.

The logout mutation calls `clearAuthenticatedSession` after the API cookie is cleared. The 401 handler in `client/src/App.jsx` uses the same boundary for expired or invalid sessions and redirects to `/login`. The login and registration success handlers call `establishAuthenticatedSession`, which clears previous-user data before installing the new `['me']` value.

`client/src/api/http.js` records the session epoch for each request and invokes the unauthorized handler only if the epoch has not changed. This prevents an old account's delayed 401 response from clearing a newly established session. Authentication state is not stored in localStorage or in an API response body.

Logout mutations also capture the session epoch before the request starts. Their success handler clears the client cache and navigates only if that epoch is still current. The navigation waits for the logout request to complete, reducing stale logout/Set-Cookie ordering races. This architecture remains stateless: logout clears the browser cookie but does not revoke a separately copied JWT until it expires.

## Data model

All schemas use Mongoose timestamps and a JSON transform that exposes `id` and omits `_id`, `__v`, and `passwordHash`. Calendar dates use checked `YYYY-MM-DD` strings to avoid treating an expiry day as a UTC instant.

| Collection | Ownership and principal fields | Indexes / constraints |
|---|---|---|
| `users` | `name`, normalized `email`, `passwordHash` (`select: false`) | Unique email. |
| `ingredients` | Seeded master data: name, category, base unit (`g`, `ml`, `pcs`), shelf-life and location defaults, staple flag, aliases. | Unique name with case-insensitive collation; aliases index. |
| `pantryitems` | `user`, ingredient reference, integer base quantity, location, purchase/expiry dates, optional note. One document is one purchase batch. | `{ user, expiresOn }`; `{ user, ingredient, expiresOn }`. Purchase date cannot be future; expiry must be on/after purchase and no more than 3,650 days later. |
| `recipes` | Nullable `owner` (`null` means built-in), descriptive fields, tags, embedded `{ ingredient, quantity }` lines, steps. | Owner, tags, title text, and unique `{ owner, title }` indexes. Ingredient lines must be unique. |
| `shoppingitems` | `user`, ingredient, integer base quantity, `isBought`, optional source recipe. | Partial unique `{ user, ingredient }` index for `isBought: false`. |
| `wastelogs` | `user`, ingredient reference, ingredient name/category snapshot, quantity, base unit, reason, log timestamp. | `{ user, loggedAt: -1 }`. |

### Relationships

```mermaid
erDiagram
  USER ||--o{ PANTRYITEM : owns
  USER ||--o{ RECIPE : authors
  USER ||--o{ SHOPPINGITEM : plans
  USER ||--o{ WASTELOG : records
  INGREDIENT ||--o{ PANTRYITEM : batches
  INGREDIENT ||--o{ SHOPPINGITEM : requested
  RECIPE }o--o{ INGREDIENT : embeds_quantity_lines
  RECIPE ||--o{ SHOPPINGITEM : may_be_source
```

Pantry, shopping, and waste reads are filtered by the current user's id. A private recipe is visible only to its owner; built-in recipes are visible to all authenticated users, but cannot be edited or deleted. Looking up another user's document id returns the same 404 behavior as a missing record.

## Domain rules

### Units and quantities

Stored quantities are positive whole numbers, bounded at 1,000,000 base units. `toBaseQuantity(value, unit, baseUnit)` allows `g`/`kg`, `ml`/`l`, and `pcs`/`pcs`; kg and l multiply by 1,000. It rounds and then rejects any conversion whose difference from an integer is at least `0.000001`. This means a fractional gram or millilitre is invalid, while input such as 1.5 kg becomes 1,500 g. Incompatible dimensions fail validation.

The tolerance is intentional: 1.0000001 g converts to 1 g because the difference from the rounded result is below `0.000001`, while 1.0000011 g is rejected because the difference reaches the threshold. `NaN`, infinity and values outside 1–1,000,000 are rejected.

### Expiry status

`getExpiryInfo` compares ISO calendar-day strings using Luxon in UTC date arithmetic after the application has selected today's date in `APP_TIMEZONE`. Negative `daysLeft` means expired; day zero through `USE_SOON_DAYS` inclusive is use-soon; later is fresh. Expired batches are excluded from recipe availability and cooking. A same-day batch remains usable by this rule.

### Recipe score and ordering

`rankRecipe` drops staple lines, then calculates available non-expired quantity for each remaining ingredient. Per-line coverage is `min(available, required) / required`; recipe coverage is the mean. `cookable` requires every non-staple line to be fully covered. For an ingredient with stock, its earliest-expiring batch can add urgency when it expires within the use-soon window:

```text
urgency_i = (USE_SOON_DAYS + 1 - daysLeft) / (USE_SOON_DAYS + 1)
score = round(0.7 * coverage + 0.3 * mean(urgency_i), 3)
matchPercent = round(coverage * 100)
```

Here `mean(urgency_i)` is calculated as the sum of eligible non-staple urgency values divided by the total number of non-staple recipe lines. A missing or fresh ingredient contributes zero but remains in the denominator.

No non-staple lines yields coverage 1 and urgency 0. Suggestions filter by `minMatch` (default 1), can exclude partial recipes, and sort cookable first, then score descending, cook time ascending, and title ascending. Staples do not count as missing and are never deducted.

### FEFO deduction and transactions

`planDeduction` copies and sorts a batch list by expiry date then creation time. It returns per-batch `{ batchId, taken, remaining }` steps plus a shortfall. Cooking loads the visible recipe and current non-expired user batches inside a MongoDB session. The service plans every non-staple ingredient first. Any shortfall produces a 409 `INSUFFICIENT_STOCK`; no writes are committed. If all lines are covered, consumed batches are deleted at zero or updated to their remainder, and the transaction commits atomically.

Transactions are also used to discard pantry stock into a waste snapshot and to move a bought shopping line into a new pantry batch while deleting the shopping line. These operations need a replica set (Atlas clusters satisfy this; the integration test harness uses `MongoMemoryReplSet`).

### Shopping idempotency

Quick-add increments an existing open quantity for the same user and ingredient. Recipe missing-item addition computes the current shortfall and sets an existing open line to the greater of its quantity and the new shortfall; repeating the same operation does not repeatedly add that shortfall. Bought lines are distinct from open lines, enabled by the partial unique index.

## API and request flow

API root: `/api`. Private endpoints require a signed JWT in an httpOnly, SameSite=Lax cookie. The cookie is Secure in production and uses the configured token lifetime. Password hashes use bcryptjs cost 10; login failure uses a generic message. CORS is restricted to `CLIENT_URL`. Request bodies are validated with Zod, and ingredient search escapes user text before constructing prefix regexes.

| Method and path | Access | Behavior |
|---|---|---|
| `GET /health` | Public | Returns database connection status; 503 when disconnected. |
| `GET /config` | Public | Returns UI enums and application settings. |
| `POST /auth/register`, `POST /auth/login` | Public | Create/authenticate account and set cookie; response does not return token. |
| `POST /auth/logout`, `GET /auth/me` | Cookie | Clear cookie or return current user. |
| `GET /ingredients` | Cookie | Search by escaped prefix on name or alias; optional category and bounded limit. |
| `GET /pantry`, `GET /pantry/summary` | Cookie | Filter, sort, paginate, and summarize only the current user's batches. |
| `POST /pantry`, `GET /pantry/:id`, `PUT /pantry/:id`, `DELETE /pantry/:id` | Cookie | Create/read/update/delete one owned batch. |
| `POST /pantry/:id/discard` | Cookie | Transactionally create a waste log and delete the owned batch. |
| `GET /recipes`, `GET /recipes/suggestions` | Cookie | List built-in + owned recipes; rank recommendations. |
| `POST /recipes`, `GET /recipes/:id`, `PUT /recipes/:id`, `DELETE /recipes/:id` | Cookie | Create or manage owned recipes; built-ins are read-only. |
| `POST /recipes/:id/cook` | Cookie | Atomic FEFO consumption; 409 includes shortages. |
| `GET /shopping`, `POST /shopping` | Cookie | List lines or add/increment an open item. |
| `POST /shopping/from-recipe/:recipeId` | Cookie | Add missing non-staple amounts without double-counting repeats. |
| `PATCH /shopping/:id`, `DELETE /shopping/:id`, `DELETE /shopping/bought` | Cookie | Update/remove owned lines or clear bought lines. |
| `POST /shopping/:id/move-to-pantry` | Cookie | Require bought state, create a dated pantry batch, remove line atomically. |
| `GET /waste`, `GET /waste/summary` | Cookie | Paginated private history and aggregation for 1–12 months. |

Common API errors include 400 `VALIDATION_ERROR`, 401 `UNAUTHENTICATED`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `DUPLICATE_VALUE`/`INSUFFICIENT_STOCK`, 415 `UNSUPPORTED_MEDIA_TYPE`, 429 `RATE_LIMITED`, and 500 `INTERNAL_ERROR`. Collection/list handlers return `data` and pagination metadata; see the service/controller code for response shapes.

## Seeds and demo data

`server/data/ingredients.js` and `server/data/system-recipes.js` define the fixed reference catalogue and built-in recipes. `npm run seed:reference` upserts by ingredient name and by built-in recipe identity/title. `server/data/demo-data.js` contains two demo account fixtures and deterministic relative-date inventory, shopping, recipe, and waste examples. `npm run seed` first seeds reference data, then deletes/recreates only records belonging to the two demo emails. Use it only with a database where refreshing demo fixtures is acceptable.

## Tests and verification

The server Vitest config sets test environment variables and serializes test execution; integration test files use a MongoDB in-memory replica set so transaction behavior can be exercised. Current recorded results are 13 server test files / 56 tests and 5 client test files / 13 tests, all passing on the documented run. `npm run build` runs the Vite client production build and the server's `node --check` command. The broader M1–M18 manual test plan has not been run and remains unverified.

## Operational limits and next steps

Use a private `server/.env`; never commit it. Environment validation runs during server startup and requires `MONGODB_URI` and a 32-character minimum JWT secret. `npm run check:db` checks live database connectivity; a successful earlier demo seed/login does not guarantee future connectivity. See [test results](test-results.md) for the recorded intermittent Atlas/TLS note.

Current product constraints include the fixed ingredient catalogue, fixed recipe quantities, limited units, a single configured time zone, no password reset, and fixed ranking weights. Possible future work includes custom ingredients, recipe scaling, notification scheduling, shared kitchens, barcode capture, and nutrition data.
