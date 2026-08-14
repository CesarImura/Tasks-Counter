# Tasks Counter

A shared log of what the design team did, for which client, in which category — with day, week and month views for reporting to supervisors.

Built with Next.js and Supabase. Free to run at your size.

---

## What works right now

- **Email + password sign-in** — sign-up is gated by a shared team code, and no email is ever sent (see `LOGIN.md`). A one-time email link is kept as a forgotten-password fallback
- **Logging** — title, client, category, S/M/L effort, notes, links, and a *Repeat my previous day* button. Only finished work gets logged, so there is no status field: an entry existing *is* the completion record
- **Dashboard** — any date range (presets or custom), a hero total, output-over-time trend, and ranked bars for client / category / designer. Every bar is a link that filters the whole view. Below it, a **changelog** grouped by client and date, with a per-client Copy button
- **Day view** — grouped by designer or by client
- **Week view** — Monday-first grid, rows switchable between designers and clients
- **Month view** — calendar heat-grid plus a client × category matrix, toggleable between entry count and effort weight
- **Text export** — *Export report* on any view builds a plain-text summary, formatted so the headings turn bold when pasted into WhatsApp. Group by client, designer or category; every task or totals only; copy to clipboard or download as `.txt`
- **Admin** — add, rename, recolour, reorder and archive clients and categories; set everyone's role
- **Roles** — admin, designer, viewer (supervisor), enforced inside Postgres rather than only in the interface

Still to come: the supervisor dashboard with charts, and mobile polish.

---

## Setup

### 1. Run the two SQL files

In Supabase → **SQL Editor** → **New query**, paste and Run each of these in order:

1. `supabase/migrations/0001_init.sql` — tables, indexes, security rules
2. `supabase/migrations/0002_role_guard.sql` — locks role changes to admins
3. `supabase/migrations/0003_drop_status.sql` — removes the status field

Expect *Success. No rows returned.* each time.

> **If you already ran 0001 earlier:** you still need 0002. Without it, any designer could quietly set themselves to admin.

### 2. Point Supabase at your app

Supabase → **Authentication** → **URL Configuration**:

- **Site URL**: `http://localhost:3000` while you're testing, your Vercel URL once deployed
- **Redirect URLs**: add both
  - `http://localhost:3000/auth/callback`
  - `https://your-app.vercel.app/auth/callback`

Magic links silently fail to come back if this list doesn't contain the address you're signing in from. It's the single most common thing to get stuck on.

### 3. Run it locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000>, enter your email, click the link in your inbox.

`.env.local` already has your project URL and publishable key. Both are meant to be public — the row-level security rules are what actually protect the data.

> Also switch **Confirm email OFF** under Authentication → Sign In / Providers → Email, and add `SIGNUP_CODE` to `.env.local`. See `LOGIN.md` — sign-up does not work without both.

### 4. Claim admin

The first time you sign in, a yellow banner appears offering to make you admin. Click it.

That button only works while **no** admin exists — the database refuses it afterwards. So claim it before sharing the link with anyone else.

### 5. Add your clients and categories

**Admin → Clients** and **Admin → Categories**. Add them one at a time, pick a colour, reorder with the arrows.

Take your time on the category list. Every chart groups by it, and it's the one thing that's awkward to change once you have months of entries. Eight to twelve is the sweet spot.

### 6. Add your team

There's no invite to send. Give people the app link, they sign in once with their work email, and they appear under **Admin → Team** as a Designer. Switch supervisors to **Viewer** there.

---

## Deploying

```bash
git init
git add .
git commit -m "Tasks Counter"
git remote add origin https://github.com/YOUR-USERNAME/tasks-counter.git
git push -u origin main
```

Then in Vercel: **Add New → Project → import the repo**. Under Environment Variables add the same two lines that are in `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Deploy, then go back to step 2 and add the real Vercel URL to Supabase's redirect list.

---

## How it's put together

```
src/app/(app)/          the signed-in app — day, week, month, admin
src/app/actions/        server actions: every write goes through these
src/app/auth/           magic-link callback and sign-out
src/lib/queries.ts      all reads
src/lib/dates.ts        week/month maths, pinned to America/São_Paulo
supabase/migrations/    the schema — the source of truth for permissions
```

Two decisions worth knowing if you ever change the code:

**`work_date` is a plain `DATE`.** Not a timestamp. As a timestamp, work logged after 21:00 in São Paulo lands on the next day in UTC and every weekly report drifts by one.

**Nothing is deleted, only archived.** Foreign keys use `ON DELETE RESTRICT`, so Postgres physically refuses to erase a client that has history. Archiving hides it from the dropdowns and leaves every past entry intact.
