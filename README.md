# TuitMe

**Find your people. Learn better.**

TuitMe is a calm, mobile-first campus tutor-matching and study-hall application. It supports student, tutor, and dual-role accounts; unique matric/student ID verification; course-based tutor discovery with Bayesian top-rated ranking; a guarded session-request lifecycle with authentic completed-session ratings; and a text-only Study Hall that permanently clears unpinned posts every Monday at 00:00 WAT.

## Run immediately

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and choose **One-tap demo login**.

- Demo email: `demo@tuitme.app`
- Demo password: `DemoPass123!`
- Seeded tutor accounts use the same password.
- No Supabase keys, external database, CDN assets, or media services are required.

For a production-mode local run:

```bash
npm run build
npm start
```

Set a strong `TUITME_SESSION_SECRET` in the environment before any non-local deployment. See `.env.example`.

## What is included

### Identity and roles

- Full registration with name, email, password, matric/student ID, institution, department, level, and initial role.
- `UPPER(TRIM(...))` matric normalization and case-insensitive uniqueness.
- Validation for campus formats such as `ESUT/2023/104920` and `UNILAG-210805`, plus `DEMO-*` and `TEST-*` IDs.
- Clear **ID Verified** and **Pending Verification** states.
- One-tap local verification for frictionless testing.
- Persistent Student/Tutor mode switch. A single-role user who enters the other mode becomes a dual-role user without logging out.

### Matching and sessions

- Verified tutor discovery with course/topic/department search, subject autocomplete, meetup filters, price filters, and availability filters.
- Tutor bio, course tags, meetup modes, campus spot, free peer-help badge, or custom hourly rate.
- Session requests with date, time, duration, topic, and a specific note.
- Server-enforced transitions: `pending → accepted/declined → completed`, plus requester cancellation.
- Contact and meetup details are omitted from API responses until acceptance.

### Ratings and top-rated reputation

- Students can leave one 1–5 star rating and an optional 200-character note after a session is marked completed.
- Completed-session gating, one-rating uniqueness, and requester-only authorization are enforced in the API, SQL constraints, RLS, and a validation trigger.
- Tutor cards and profiles show a refined gold star summary (`★ 4.9 (12)`) or a calm `New` badge for unrated tutors.
- Discovery sorts by a Bayesian ranking score with a 4.6 baseline and confidence weight of 3, then rating count, availability, completed sessions, and name. A single 5.0 review cannot outrank a consistent body of excellent sessions.
- Denormalized `avg_rating`, `rating_count`, and `ranking_score` fields keep sorting fast; a SQL trigger maintains them.

### Weekly Study Hall

- Verified members only.
- Shoutout, Need a Tutor, and Offering Help posts.
- Text only, maximum 280 characters, with optional/required course tags.
- Live weekly reset countdown and cycle progress.
- Seven-second polling, focus refresh, and cross-tab BroadcastChannel updates.
- Expired rows are filtered and permanently removed on every server read/write path.
- Pinned admin/system notices survive cleanup.
- Offering Help posts include a direct **Request Session** action.

### Brand and presentation surfaces

- The official burgundy open-book-with-checkmark emblem is served from `public/logo.svg` and shared by the landing, authentication, loading, and workspace brand placements.
- `app/icon.svg`, `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`, and `app/manifest.ts` provide browser and home-screen icon metadata.
- The balanced landing hero pairs concise Matric-verified value copy with compact course-match, verification, contact-gating, and weekly-reset previews.
- A direct-only `/pitch` route provides a five-slide interactive product presentation. It is intentionally absent from public navigation and marked `noindex, nofollow`.

## Architecture

- **Framework:** Next.js 16 App Router, React 19, TypeScript.
- **Styling:** Tailwind CSS with a custom White & Burgundy editorial design system.
- **Icons:** Lucide.
- **Local runtime:** server-only repository with seeded data and atomic JSON persistence in `data/runtime.json`.
- **Authentication:** salted `scrypt` password hashes and signed HTTP-only session cookies.
- **Production database contract:** Supabase/Postgres SQL with RLS, transition triggers, contact-reveal function, Realtime publication, and `pg_cron` cleanup.

The local repository is intentionally isolated in `lib/server/db.ts`; UI components and route handlers do not depend on filesystem details. The included app is fully functional as a single-instance local deployment. For a hosted multi-user deployment, use the included Supabase schema with a Supabase implementation of that repository boundary and configure a strong session secret.

### Important files

```text
app/api/                  Route handlers
components/               App shell, views, dialogs, design-system primitives
lib/server/               Auth, persistence, validation, security serializers
lib/client/               Browser API helper and hooks
lib/types.ts              Shared domain model
lib/utils.ts              Matric, formatting, and WAT weekly-cycle logic
supabase/migrations/      Schema, RLS, triggers, functions, cleanup schedule
supabase/seed.sql         Supabase seed data
scripts/                  Domain, storage, API, and browser verification
artifacts/                Browser-test screenshots
```

## Weekly reset semantics

Africa/Lagos is WAT (UTC+1) year-round. The application computes the next **strictly future** Monday 00:00 in that timezone. In UTC this is Sunday 23:00.

- Local reads/writes call the same purge path and persist the deletion.
- `general_messages` has an absolute `expires_at` timestamp.
- The SQL trigger forces unpinned posts into the current weekly cycle.
- SQL RLS excludes expired rows.
- `purge_expired_hall_messages()` permanently deletes expired, unpinned rows.
- The Supabase cron expression is `0 23 * * 0` in UTC.

## Verification and test commands

```bash
npm run lint             # ESLint
npm run typecheck        # Strict TypeScript
npm run test:domain      # Matric, WAT reset, and Bayesian ranking tests
npm run test:storage     # Permanent purge + rating summaries
npm run build            # Production build
```

API and browser tests expect a running server:

```bash
npm run dev
npm run test:integration # 48 API/security/lifecycle/rating checks
npm run test:ui          # 31 Playwright browser checks
```

The current suite totals **92 checks**: 10 domain, 3 storage, 48 API, and 31 browser. For deterministic browser lifecycle assertions, restart the server with a freshly seeded `data/runtime.json` before `npm run test:ui`.

The browser suite captures the balanced landing at 320/640/1440px, every pitch slide at 320/640/1024/1440px, the closing pitch CTA at 320px, intro, student/tutor dashboards, request dialog, Study Hall, sessions, and mobile profile screenshots in `artifacts/`.

## Entry routes

- `/` shows the concise landing page to anonymous visitors and the workspace to signed-in users.
- `/intro` keeps the same concise intro available even when a user is already signed in. Its primary action returns to the workspace without losing the current session or the new-user profile handoff.
- `/pitch` is an unlisted, direct-URL-only five-slide presentation with directional controls, keyboard navigation, fullscreen, and pausable four-second autoplay. It has no public navigation links and is excluded from indexing.

## Supabase files

**Important:** the included Next.js runtime still uses the local repository. The Supabase files define the production database contract; they do not switch the app to Supabase Auth/Postgres by themselves.

For a new Supabase project, apply these files in order:

1. `supabase/migrations/202612030001_tuitme_init.sql`
2. `supabase/migrations/202612030002_tuitme_auth_and_hardening.sql`
3. `supabase/migrations/202612030003_tuitme_session_ratings.sql`
4. `supabase/seed.sql` — demo/staging only, optional for a clean production project.

The second migration adds Supabase Auth-to-profile provisioning, a safe member directory, private matric-ID handling, an administrative verification path, and idempotent Realtime enrollment. The third adds completed-session ratings, one-rating uniqueness, immutable feedback, trigger-maintained rating summaries, and Bayesian top-rated ranking. See **`SUPABASE.md`** for the audit verdict, executed PostgreSQL test evidence, complete credential table, and exact CLI/Dashboard migration workflows.

The production one-tap SQL function is deliberately restricted to `DEMO-*` and `TEST-*` IDs. Real campus IDs remain pending for an administrative/registrar verification process; the second migration adds `admin_list_pending_verifications()` and `admin_set_verification(...)` for that workflow. Change all seeded passwords before using a hosted environment.

## Security notes

- Public profile serializers exclude email and matric ID.
- Email is returned only inside an accepted/completed request's participant contact object.
- Request updates are participant-checked and transition-guarded on the server.
- RLS mirrors those boundaries in the Supabase schema.
- Hall content is rendered as text, never HTML.
- Cookies are HTTP-only, SameSite=Lax, and Secure in production.
- The local JSON store is for a single Node process; use the Postgres deployment path for multi-instance hosting.
