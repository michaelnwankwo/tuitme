# TuitMe — Build Plan & Engineering Decisions

## Runtime architecture

TuitMe is a Next.js App Router + TypeScript application. The default runtime is deliberately self-contained: route handlers use a server-only repository with seeded data and atomic JSON persistence, so registration, matching, role switching, requests, and the weekly Study Hall all work without external credentials.

The `supabase/` directory is the production deployment contract: normalized Postgres tables, RLS, guarded request transitions, verified-member chat policies, contact reveal through a participant-checked function, and `pg_cron` cleanup. UI and API code share strict TypeScript domain types.

## Security and data decisions

- Matric IDs are trimmed, uppercased, format-checked, and uniquely indexed.
- Passwords are salted and hashed with Node `scrypt`; sessions are signed, HTTP-only cookies.
- The browser never receives password hashes or unrelated users' email addresses.
- Tutor discovery returns verified tutor/dual-role profiles only.
- Contact email and meetup details are added to a request response only for its participants after acceptance.
- Match transitions are validated on the server, not just hidden in the UI.
- Study Hall posts are text-only, limited to 280 characters, and rejected after expiration.
- Every hall read and write filters expired rows and permanently removes them. Pinned system notices are exempt.
- Weekly expiration is Monday 00:00 in Africa/Lagos (WAT, UTC+1), represented as an absolute UTC timestamp.

## Delivery sequence

1. Database migration, RLS, purge schedule, seed model, shared domain types.
2. Authentication, matric verification, application shell, dual-role mode switch.
3. Tutor profiles, discovery/filtering, session request dialog and lifecycle.
4. Weekly Study Hall, countdown, quick post types, cross-tab refresh, request-from-post action.
5. Responsive polish, accessibility, empty/loading/error states, build and API integration audit.

## Module audit gates

- `[PASS] Types & Imports`
- `[PASS] White & Burgundy UI Consistency`
- `[PASS] Matric ID & Dual-Role Security`
- `[PASS] Weekly Chat Reset & Storage Safety`
- `[PASS] Empty/Loading/Error States`

A gate is only marked after the corresponding code has been exercised or statically verified. Final results and test evidence are recorded in `AUDIT.md`.