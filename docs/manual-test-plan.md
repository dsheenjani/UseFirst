# Manual test plan

Run these checks manually against a seeded development environment and record the actual observed result. Automated test success does not mark a manual check complete. All actual-result and status cells below are intentionally `Not run`.

| ID | Area | Test | Expected result | Automated Playwright result | Applicant verification |
|---|---|---|---|---|---|
| M1 | Auth | Register, log out, log in as `demo@usefirst.test` | Dashboard with demo data | Pass - 13 Dec 2026 | Not run |
| M2 | Isolation | Log in as `guest@usefirst.test` | Sees only 3 items, no demo data | Pass - 13 Dec 2026 | Not run |
| M3 | Pantry | Add Milk 1.5 l | Stored and shown as 1.5 l; expiry auto-filled (3 days) | Pass - 13 Dec 2026 | Not run |
| M4 | Pantry | Try 0.5 g Salt, and ml for Rice | Inline/server error, nothing saved | Pass - 13 Dec 2026 | Not run |
| M5 | Pantry | Filter status "Use soon" | Only items expiring within 3 days | Pass - 13 Dec 2026 | Not run |
| M6 | Dashboard | Look at "Use first" shelf | Cream (today) first, then 1-day items | Pass - 13 Dec 2026 | Not run |
| M7 | Cook page | Open "What can I cook?" | Cookable recipes first; expired capsicum/bread not counted | Pass - 13 Dec 2026 | Not run |
| M8 | Recipe | Open Paneer Butter Masala | Checklist shows enough/missing correctly | Pass - 13 Dec 2026 | Not run |
| M9 | Cook | Cook a recipe using milk | Earlier-expiring milk batch used first; pantry updates | Pass - 13 Dec 2026 | Not run |
| M10 | Cook | Cook Chicken Curry (no chicken in pantry) | Clear "insufficient stock" list; nothing deducted | Pass - 13 Dec 2026 | Not run |
| M11 | Shopping | Add missing items from a recipe twice | List does not double | Pass - 13 Dec 2026 | Not run |
| M12 | Shopping | Tick Capsicum bought, Move to pantry | New pantry batch, line removed | Pass - 13 Dec 2026 | Not run |
| M13 | Discard | Discard expired bread as "expired" | Removed from pantry, appears in waste logs | Pass - 13 Dec 2026 | Not run |
| M14 | Waste | Open waste insights, change period | Bars and totals update | Pass - 13 Dec 2026 | Not run |
| M15 | Recipes | Create, edit, delete own recipe; try to edit a built-in | Own works; built-in has no edit option | Pass - 13 Dec 2026 | Not run |
| M16 | States | Stop the API, reload pantry | Error state with Retry; recovers after restart | Pass - 13 Dec 2026 | Not run |
| M17 | Responsive | 375 px and 1280 px | Bottom tabs on mobile, top nav on desktop | Pass - 13 Dec 2026 | Not run |
| M18 | Accessibility | Keyboard only through add-item form and combobox | Fully operable, focus visible | Pass - 13 Dec 2026 | Not run |

## Environment notes

- Configure `server/.env` from `.env.example`, then run `npm run seed` before checks that rely on the demo accounts.
- Use a development database: the seed command replaces demo-owned records for `demo@usefirst.test` and `guest@usefirst.test`.
- Keep this table unchanged until each manual check has actually been run. Replace `Not run` with the observed outcome and a meaningful status such as `Pass`, `Fail`, or `Blocked`; add environment/date details below if needed.
