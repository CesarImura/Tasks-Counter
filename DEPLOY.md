# Putting Tasks Counter online

Three stages: GitHub, Vercel, then one Supabase setting. About 15 minutes.

The git repository is already created and committed on your machine — you only need to push it.

---

## 1. GitHub

Create an **empty** repository at <https://github.com/new>:

- Name: `tasks-counter`
- **Private**
- Do **not** tick "Add a README", "Add .gitignore", or "Choose a license" — the repo must be empty or the first push is rejected

Then in Terminal, in your `Tasks Counter` folder:

```bash
git remote add origin https://github.com/YOUR-USERNAME/tasks-counter.git
git branch -M main
git push -u origin main
```

If it asks for a password, GitHub wants a **personal access token**, not your account password — or run `gh auth login` if you have the GitHub CLI.

---

## 2. Vercel

1. <https://vercel.com/new> → **Import** the `tasks-counter` repo.
2. Framework preset: **Next.js** (detected automatically). Leave root directory and build settings alone.
3. Before clicking Deploy, open **Environment Variables** and add all four, exactly as they appear in your `.env.local`:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://vscehwbwfjzxgmcytxzm.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `sb_publishable_…` (copy from `.env.local`) |
   | `SIGNUP_CODE` | `YUNICORN` |
   | `SUPABASE_SERVICE_ROLE_KEY` | the long `eyJ…` secret (copy from `.env.local`) — tick **Sensitive** |

   Apply all four to **Production, Preview and Development**.

   The last two must NOT have a `NEXT_PUBLIC_` prefix. That prefix is what tells Next.js to bake a value into the browser bundle — on the service role key it would publish a credential that bypasses every security rule in your database.

   `.env.local` is deliberately not in git — that's why Vercel needs them typed in.

4. **Deploy.** Two or three minutes.

You'll get a URL like `https://tasks-counter-xxxx.vercel.app`.

---

## 3. Supabase — the step everything hinges on

Supabase → **Authentication** → **URL Configuration**:

- **Site URL**: your Vercel production URL, e.g. `https://tasks-counter.vercel.app`
- **Redirect URLs**: add all three lines

  ```
  http://localhost:3000/auth/callback
  https://tasks-counter.vercel.app/auth/callback
  https://tasks-counter-*.vercel.app/auth/callback
  ```

The wildcard line covers Vercel's preview deployments, which get a fresh URL on every push. Without it, sign-in works in production but mysteriously fails on any preview link.

**If sign-in is broken, this is why, 95% of the time.** The magic link only returns to addresses on that list; anything else silently bounces.

---

## 4. Check it

1. Open the Vercel URL in a private window.
2. Sign in with your email.
3. You should land on the Day view with your clients and categories already there — same database as localhost, so nothing to re-enter.

Then send the URL to your team. They sign in once and appear under **Admin → Team**.

---

## Shipping changes later

```bash
git add .
git commit -m "what changed"
git push
```

Vercel redeploys on every push to `main`. Roughly 90 seconds.

Database changes are separate: SQL files in `supabase/migrations/` still have to be pasted into the Supabase SQL Editor by hand. Pushing code never changes the database.

---

## A note on the keys

`NEXT_PUBLIC_SUPABASE_ANON_KEY` ships to the browser by design — anyone can read it from your deployed site. That's fine: it only grants what the row-level security policies in `supabase/migrations/` allow, and those check the signed-in user on every query.

The `service_role` key on the same Supabase page is the opposite — it bypasses every policy. It is not used anywhere in this project and must never go into Vercel, git, or a chat window.
