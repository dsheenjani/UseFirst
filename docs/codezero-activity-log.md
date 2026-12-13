# CodeZero activity log

**Status: All four genuine activities completed.**

CodeZero 2.3.2 was used for the four genuine repository reviews below. No activities were simulated or fabricated. Applicant-performed M1–M18 manual verification remains separate and outstanding until Sheenjani confirms it.

## Verified login repair context

The Demo Cook and Guest login failures were not caused by password hashing, JWT signing, validators or the auth controller. The verified root cause was database reachability: the laptop public IP changed, the exact `/32` Atlas allowlist entry was stale, and the Atlas CLI session was expired. After renewing Atlas CLI browser authorization and confirming the current exact IP, `npm run check:db` returned `MongoDB connection successful (usefirst)`.

Both demo password hashes and JWT sign/verify operations passed a secret-safe database diagnostic. Direct API login then succeeded for both accounts. Real browser verification confirmed Demo and Guest dashboards, 36 versus 3 pantry batches, page refresh session persistence, and logout. The normal application was restarted after verification.

No authentication code was weakened and no database reset or demo reseed was required to repair the login.

## Activity 1 - Architecture and request lifecycle

**Status: Complete. Genuine CodeZero review received and independently verified.**

**Objective:** Review frontend/backend architecture and trace login and pantry creation request lifecycles.

**Genuine findings:**

1. CodeZero identified that the unauthorized 401 handler cleared only `['me']`, unlike logout, which cleared the complete Query Client cache.
2. It identified duplicate but substantially aligned frontend/backend pantry validation, with the backend remaining more authoritative.
3. It confirmed the waste summary counts discard-log events rather than summing incompatible quantities.
4. It identified CSRF as a possible defense-in-depth consideration rather than an established defect.
5. It identified the documentation opportunity to describe cache boundaries and authentication state transitions.

**Independently confirmed:**

- The React entry point, routes, shared API transport, TanStack Query setup and Express/middleware/model/service structure broadly match the repository and [architecture documentation](architecture.md).
- The cache finding was confirmed. The unauthorized handler in `client/src/App.jsx` previously changed only `['me']`, while logout called `queryClient.clear()`.
- The successful-login cache shape was also found during browser verification and corrected: account data is cached as `{ user }`, matching `authApi.me` and `useAuth`.
- Frontend pantry validation in `client/src/pages/PantryFormPage.jsx` and `client/src/utils/validators.js` agrees with core server constraints. Backend Zod/domain validation in `server/src/validators/pantry.js` and `server/src/services/pantry.service.js` remains authoritative and covers unit conversion, 1,000,000-unit bounds and the 3,650-day expiry limit.
- The waste summary in `server/src/services/waste.service.js` uses `$count` and counts log records. This satisfies the implementation contract and is not a quantity sum.
- The existing SameSite=Lax httpOnly JWT cookie, restricted CORS origin and JSON content-type guard do not establish a confirmed CSRF vulnerability in the current same-origin architecture. Explicit CSRF tokens were not added.
- The recipe-ranking suggestion about `requiredCount` as the urgency denominator was not confirmed as a defect and remains an algorithm review item for Activity 2.

**Files changed:**

- `client/src/auth/sessionBoundary.js` - added shared session epoch and cache-boundary helpers.
- `client/src/api/http.js` - stale 401 responses are ignored after the session epoch changes.
- `client/src/hooks/useAuth.js` - logout now uses the shared cache boundary.
- `client/src/components/auth/AuthPage.jsx` - login and registration establish a clean authenticated-session cache.
- `client/src/App.jsx` - unauthorized responses use the shared cache boundary.
- `client/src/tests/sessionBoundary.test.js` - cache isolation and stale-401 regressions.
- `docs/architecture.md` - documents stateless cookie auth, user lookup, cache boundaries and 401 handling.
- `docs/codezero-activity-log.md` - records this genuine activity.

**Tests:** At the Activity 1 completion point, client Vitest passed 6 test files / 16 tests. The complete server and client run passed 56 server tests and 16 client tests (72 total). The Playwright M1-M18 suite passed 18/18 after the cache fix. Browser verification covered Demo login, Guest login, Demo-to-Guest account switching, Guest refresh/session persistence, and logout.

**Rejected recommendations:** No shared validation architecture refactor, no ranking formula change, no quantity summation in waste summaries, and no explicit CSRF architecture were justified at this stage.

## Activity 2 - Core algorithms, expiry, ranking and FEFO

**Status: Complete. Genuine CodeZero review independently verified; focused regressions added.**

**Objective:** Review quantity conversion, calendar expiry, recipe ranking, availability and FEFO.

**Genuine findings:**

- Quantity conversion, epsilon rounding, integer base units and incompatible-unit rejection were confirmed as intentionally implemented.
- Calendar-day expiry and same-day usability were confirmed.
- The ranking urgency denominator includes every non-staple recipe line.
- FEFO ordering and equal-expiry tie-breaking were confirmed.
- Multi-ingredient planning needed a database-backed regression assertion.

**Independently confirmed and changed:**

- Added unit boundary coverage for exact 1,000,000, fractional pieces, accepted/rejected epsilon values, NaN and Infinity.
- Added expiry coverage for invalid dates, leap/non-leap dates, zero and negative use-soon thresholds.
- Added an exact 3,650-day pantry boundary and 3,651-day rejection integration check.
- Added fresh-only stock, no-stock and exact ranking tie-breaker unit coverage.
- Added exact FEFO consumption and zero-need pure-function coverage.
- Added a two-ingredient shortage integration regression proving that sufficient inventory for the first ingredient remains unchanged when a later ingredient is insufficient.

**Unchanged and rejected:** No quantity-conversion, expiry, ranking or FEFO implementation change was needed. The pure FEFO function's contract remains responsible for needed-quantity validation and batch ordering, while the service filters expired stock and owns transactions.

**Tests:** Focused domain/model suites passed 38/38. Focused pantry/recipe integration suites passed 11/11.
At the Activity 2 completion point, the server suite passed 67/67 and the client suite passed 16/16; Playwright passed 18/18 and production build passed.

## Activity 3 - Backend security, transactions and data integrity

**Status: Complete. Genuine CodeZero findings independently verified; confirmed fixes applied.**

**Confirmed defects and fixes:**

- Shopping quick-add quantity overflow was reproducible in source and fixed. `server/src/services/shopping.service.js:addShoppingItem` now performs an atomic conditional `$inc` with `quantity <= 1,000,000 - requestedQuantity`. Concurrent first creation uses upsert metadata and a duplicate-key retry, preserving open-line partial uniqueness and HTTP 200/201 behavior.
- Stale logout completion was possible in the frontend. `client/src/hooks/useAuth.js` now captures the session epoch in `mutationFn`, and cache clearance occurs only for the current epoch. `client/src/components/layout/AppShell.jsx` waits for logout success before navigation. A stale logout response cannot clear a newly established account cache or navigate away from the new session.

**Confirmed secure behavior:** bcrypt cost 10, generic login failures, JWT expiry, httpOnly/SameSite=Lax/Secure-in-production cookies, restricted CORS, ownership filtering, partial shopping uniqueness, JSON/validation handling and 500 detail hiding remain intact.

**Rejected optional changes:** No refresh-token/session store, JWT revocation, issuer/audience expansion or explicit CSRF-token architecture was added; none was established as a current vulnerability for the existing same-origin/SameSite/JSON architecture.

**JWT limitation documented:** Logout clears the browser cookie only; it cannot revoke a copied JWT before its normal expiry.

**Independent regressions:** Added concurrent shopping overflow and first-create tests, concurrent shopping transfer test, concurrent cooking and duplicate-recipe tests, repeated-discard test, malformed/expired/invalid-signature/invalid-subject/nonexistent-user JWT tests, and stale-logout epoch coverage.

**Final verified baseline:** Server 74/74, client 17/17, total 91/91, Playwright 18/18, production build passed, and dependency audits reported zero vulnerabilities.

## Activity 4 - Frontend and documentation review

**Status: Complete. Genuine read-only CodeZero review; no tests or files were executed or modified during this activity.**

**Verified observations:**

- React Router 7 separates public auth pages from protected application routes, with desktop and mobile navigation implemented in `client/src/App.jsx` and `client/src/components/layout/AppShell.jsx`.
- Pantry and auth forms combine local input feedback with authoritative server validation.
- Shared UI components provide loading, empty, error, retry, pagination, alert and toast states.
- Responsive CSS provides a five-item bottom navigation below 900 px, safe-area inset handling and reduced-motion support.
- Accessibility foundations include skip links, named landmarks, ARIA menu and combobox controls, live regions, progress values and keyboard account-menu navigation. This is a source review, not an accessibility certification.
- TanStack Query uses a shared QueryClient, 30-second stale time, resource-oriented query keys, mutation invalidation and the session cache boundary.
- README, architecture and test documentation broadly match the implementation and explain setup, models, algorithms, transactions and session behavior.

**Applicant verification:** Independent manual M1–M18 verification remains outstanding and is not claimed in this activity.
