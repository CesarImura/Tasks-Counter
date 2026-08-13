# Tasks Counter — Build Plan

A shared web app where designers log what they did, for which client, in which category — and supervisors read day / week / month reports from a live dashboard.

**All decisions are now locked** (§8 records them). This document is ready to build from.

---

## 1. The one design decision everything hangs on

Clients change. Designers change. Categories change. So **nothing is ever deleted — it is archived.**

Every taxonomy table (`clients`, `categories`, `statuses`, `users`) gets an `is_active` flag and an `archived_at` timestamp. Archiving hides a client from the "new entry" dropdown but leaves every past log entry pointing at it, so a report for March still says "Client X" even if Client X left in April.

The alternative — hard deletes with `ON DELETE CASCADE` — silently rewrites history and will eventually make a supervisor report disagree with itself. Not worth it.

Same principle for the entry itself: edits are allowed, but the app records `created_at` / `updated_at` / `created_by` so there's a trail.

---

## 2. Data model

```
users            id · email · name · role (admin|designer|viewer) · is_active
clients          id · name · code · color · is_active · archived_at · sort_order
categories       id · name · color · is_active · archived_at · sort_order
                 (the "applications" — admin-editable, global across all clients)
statuses         id · name · color · is_terminal · sort_order · is_active
                 (seeded: To do / In progress / In review / Done / Blocked)
effort_levels    id · name · weight · sort_order
                 (seeded: S=1 · M=3 · L=8 — weights editable by admin)

entries          id
                 work_date        DATE      -- the single day the work counts for
                 user_id          → users
                 client_id        → clients
                 category_id      → categories
                 status_id        → statuses
                 effort_id        → effort_levels   (nullable)
                 title            TEXT      -- free text, required
                 notes            TEXT      -- free description, optional
                 links            JSONB     -- [{label, url}] Figma/Drive/etc.
                 created_by · created_at · updated_at
```

**`work_date` is a plain `DATE`, not a timestamp.** You're in America/São Paulo; as a `timestamptz`, an entry logged at 22:00 shows up on the wrong day in any UTC-based grouping and every weekly report drifts. A date has no timezone and can't move.

**One entry = one day.** No date ranges, no spanning. Every view in §3 is therefore a simple `work_date BETWEEN` filter, and "what happened on Tuesday" is always answerable without interval math. A task running three days gets logged three times, which is also a more honest record of effort.

**Categories are global**, not scoped per client. This keeps cross-client questions possible — "how much motion work did the whole team do in July?" — which a per-client taxonomy makes impossible to answer. If a client's dropdown gets noisy later, the fix is a display-order tweak, not a schema change.

**Indexes:** `(work_date)`, `(user_id, work_date)`, `(client_id, work_date)`. Every query is a date-range scan plus a filter.

---

## 3. The three views

All three share one filter bar — **client · designer · category · status** — and the filter state lives in the URL, so a supervisor can bookmark "Client X, this month" or paste it into a message.

**Day.** Pick a date. Table grouped by designer (toggle: group by client), showing title, client, category, status chip, effort, links. This is also where a designer works: an always-visible "add entry" row at the top, defaulting to today and to that designer.

**Week.** Monday–Sunday grid. Rows = designers, columns = days, each cell holding compact entry chips colored by client. Answers "what did the team do this week and who was on what" at a glance. A toggle swaps rows to clients — same data, the view a client conversation needs.

**Month.** Calendar grid with per-day counts, plus a **client × category matrix** of totals below it. That matrix is the thing you screenshot into a supervisor deck.

**Dashboard (the supervisor landing page).** For any selected period:

- total entries and total effort weight, split by status (how much is Done vs Blocked)
- entries per client — horizontal bar, sorted, with a count/effort toggle
- entries per category — same
- entries per designer — same
- trend across the period — by day, week, or month depending on range
- a plain list of everything currently **Blocked** — the one thing a supervisor can actually act on

Every chart gets that **count ↔ effort-weight toggle**. Count answers "how many things happened"; weight answers "where did the work actually go." Showing only the first is what makes task-counting misleading.

---

## 4. Roles

| | designer | admin | viewer (supervisor) |
|---|---|---|---|
| Create / edit own entries | ✅ | ✅ | ❌ |
| Edit others' entries | ❌ | ✅ | ❌ |
| See all entries | ✅ | ✅ | ✅ |
| Manage clients / categories / statuses | ❌ | ✅ | ❌ |
| Manage users | ❌ | ✅ | ❌ |

Designers see the whole team's log — that's what makes the week grid useful to them, not just to management.

Enforced with Postgres **row-level security**, not only in the UI, otherwise the rules are advisory. Supervisors get real accounts (viewer role) since reporting lives in the app.

---

## 5. Stack

- **Next.js (App Router) + TypeScript + Tailwind + shadcn/ui** — server components read straight from the DB, so day/week/month need no client-side data layer.
- **Supabase** — Postgres, Auth (magic link, no passwords to manage), RLS. The free tier is far past what this needs.
- **Recharts** for dashboard charts.
- **Vercel** for hosting — push to main, it deploys.

At ~8 people/clients, every view fits comfortably on one screen. No virtualization, no pagination, no caching layer, no background jobs. This app stays simple for years.

---

## 6. Two habits the app should encourage

**Effort is one click.** S / M / L buttons on the entry form, no timer, no typing. Defaults to unset rather than to M, so an unanswered field reads as "unknown" instead of quietly polluting the averages. Weights (1/3/8) are admin-editable so you can tune them after a month of real data.

**"Repeat yesterday."** A button that clones a designer's previous-day entries as editable drafts. The single biggest risk to this app is designers not logging consistently — and most of a designer's day resembles the one before. Cheap to build, and it's what turns this into a daily habit instead of a Friday-afternoon reconstruction.

One consequence of free-text titles worth knowing: reports aggregate by client, category, status, and designer — never by title. Titles are for humans reading the day view. That's the right trade for logging speed, but it means the category list is doing all the analytical work, so it's worth seeding thoughtfully.

---

## 7. Build phases

**Phase 1 — Foundation.** Supabase project, schema + RLS migrations, seed data (your real clients, categories, effort levels), magic-link auth, app shell and nav. Nothing user-visible works yet, but everything after it goes fast.

**Phase 2 — Logging.** Entry form and "My day" view. **The team can start logging for real at the end of this phase** — worth doing early so data accumulates while the rest gets built.

**Phase 3 — Views.** Day, week, month, shared filter bar, URL state.

**Phase 4 — Admin.** CRUD + archive for clients, categories, statuses, effort weights; user management and roles. Until this ships, taxonomy edits happen in the Supabase table editor — annoying but fine for a couple of weeks.

**Phase 5 — Dashboard.** Aggregate queries, charts with the count/effort toggle, blocked list, client × category matrix.

**Phase 6 — Polish.** Keyboard-first entry, repeat-yesterday, empty and loading states, mobile layout for logging on the go.

Phases 1–3 alone are already a usable product.

---

## 8. Decisions on record

| Question | Decision |
|---|---|
| Do designers see each other's entries? | Yes — full team visibility |
| Can an entry span multiple days? | No — one entry, one day |
| Entry title | Free text |
| Scale | ~8 (clients / designers / categories) — small, everything fits one screen |
| Category scope | Global, shared across all clients |
| Effort field | In — S/M/L, optional per entry, admin-tunable weights |
| Storage | Cloud, shared Postgres (Supabase) |
| What an entry records | Status + notes/links (+ effort) — no time tracking |
| "Applications" means | Task category, admin-configurable |
| Reporting | In-app dashboard, viewer accounts for supervisors |
