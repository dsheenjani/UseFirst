# Test and build results

## Automated checks

Commands were run from the project root on the current `main` checkout.

| Command | Result |
|---|---|
| `npm test` | Exit code 0. Server: **13 test files, 56 tests passed**. Client: **5 test files, 13 tests passed**. Total: 18 test files and 69 passing tests. |
| `npm run build` | Exit code 0. Vite production client build succeeded (Vite 8.4.2; 1,798 modules transformed). Server build ran `node --check src/server.js` successfully. |
| `npm run test:e2e` | Exit code 0. **18/18 Playwright acceptance scenarios passed** on 13 Dec 2026. |
| `npm audit --omit=dev` (root, server, client) | Exit code 0. **0 vulnerabilities** in each audited dependency set. |

The server suite includes domain units, model/index serialization checks, and integration tests backed by the in-memory replica set. The client suite uses Vitest, jsdom, and Testing Library. Passing automated tests are not evidence that the manual browser checklist has been completed.

## Live Atlas report

The live Atlas project and cluster exist in the correct Sheenjani organization. The current public IP was added as an exact `/32` allowlist entry and `npm run check:db` now returns `MongoDB connection successful (usefirst)`. The demo seed, demo login, guest login and live record counts were verified.

This status is recorded as provided for the live demonstration; the documentation update itself did not rerun the Atlas seed, login, TLS, or database-check scripts. No connection string, account password, or Atlas-specific host is included here.

## Manual checks

Automated browser verification passed all M1–M18 Playwright scenarios on 13 Dec 2026. Sheenjani's independent manual verification is still required and remains `Not run` in [the manual test plan](manual-test-plan.md).
