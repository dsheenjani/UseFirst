# CodeZero activity log

**Status: Pending applicant authentication.**

CodeZero 2.3.2 is installed. The extension exposes supported `CodeZero: Sign Out` and `CodeZero: Sign In` commands. A previous login hint/rate-limit issue has not been resolved through a confirmed Sheenjani-authenticated session.

The Copilot CLI is independently installed and available, but it was not treated as evidence of CodeZero authentication. The Frigga sign-in flow, organisation selection and all four requested genuine activities remain pending.

No activity has been recorded as completed, and no applicant participation has been claimed.

## Verified login repair context

The Demo Cook and Guest login failures were not caused by password hashing, JWT signing, validators or the auth controller. The verified root cause was database reachability: the laptop public IP changed, the exact `/32` Atlas allowlist entry was stale, and the Atlas CLI session was expired. After renewing Atlas CLI browser authorization and confirming the current exact IP, `npm run check:db` returned `MongoDB connection successful (usefirst)`.

Both demo password hashes and JWT sign/verify operations passed a secret-safe database diagnostic. Direct API login then succeeded for both accounts. Real browser verification confirmed Demo and Guest dashboards, 36 versus 3 pantry batches, page refresh session persistence, and logout. The normal application was restarted after verification.

No authentication code was weakened and no database reset or demo reseed was required to repair the login.
