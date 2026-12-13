# Test and build results

## Automated checks

Commands were run from the project root on the current `main` checkout.

| Command | Result |
|---|---|
| `npm test` | Exit code 0. Server: **13 test files, 56 tests passed**. Client: **5 test files, 13 tests passed**. Total: 18 test files and 69 passing tests. |
| `npm run build` | Exit code 0. Vite production client build succeeded (Vite 8.4.2; 1,798 modules transformed). Server build ran `node --check src/server.js` successfully. |

The server suite includes domain units, model/index serialization checks, and integration tests backed by the in-memory replica set. The client suite uses Vitest, jsdom, and Testing Library. Passing automated tests are not evidence that the manual browser checklist has been completed.

## Live Atlas report

The live Atlas project and cluster exist. The demo seed and demo login succeeded against the live environment. TLS connectivity and database-check scripts were intermittent and had to be retried. Treat those checks as retry-dependent rather than as evidence of consistently reliable connectivity.

This status is recorded as provided for the live demonstration; the documentation update itself did not rerun the Atlas seed, login, TLS, or database-check scripts. No connection string, account password, or Atlas-specific host is included here.

## Manual checks

No browser/manual test was run as part of this documentation change. All M1–M18 rows in [the manual test plan](manual-test-plan.md) remain `Not run`.
