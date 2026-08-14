# Sign-in — email and password, no emails sent

Nobody waits on an email any more. Your team creates an account once with a shared code, then signs in with email and password forever after.

Magic links are still there as a fallback for a forgotten password, but nothing in normal use sends mail — so the 2/hour limit stops mattering.

---

## Do this first (60 seconds, and nothing works without it)

Supabase → **Authentication** → **Sign In / Providers** → **Email**

Turn **Confirm email OFF**. Save.

Strictly speaking this is now optional — sign-up bypasses Supabase's mail entirely — but turning it off keeps things predictable.

While that's on, creating an account fires a confirmation email and the new account can't sign in until someone clicks it — straight back into the rate limit. With it off, sign-up is instant and silent.

Leaving it off is the right call here because sign-up is protected by a team code instead. It's an internal tool for eight people, not a public product.

---

## Your service role key — do this once

Sign-up now creates the account through Supabase's admin API, which never sends mail of any kind. That needs one extra key.

Supabase → **Project Settings** → **API** → copy the **service_role** (secret) key, and paste it into `.env.local`:

```
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

Then restart `npm run dev`.

This key bypasses every security policy, so: it has no `NEXT_PUBLIC_` prefix (it never reaches the browser), it is only read by `src/lib/supabase/admin.ts`, that file imports `server-only` so bundling it into client code is a build error, and `.env.local` is gitignored. Do not paste it anywhere else.

---

## Your team code

```
YUNICORN
```

It lives in `.env.local` as `SIGNUP_CODE`. Anyone creating an account has to type it. Change it to whatever you like — a word your team will remember is fine — and restart `npm run dev` afterwards.

Note it has **no** `NEXT_PUBLIC_` prefix. That's deliberate: the code is checked on the server and never reaches the browser, so nobody can read it out of the page source.

Without this gate, anyone who found your Vercel URL could create an account and read every client's work.

---

## Getting yourself in

1. `npm run dev`, open <http://localhost:3000>
2. **Create account** tab → your name, email, a password, the team code
3. You're straight in — no email, no confirmation

If you already created a user in the Supabase dashboard while fighting the rate limit, just use **Sign in** with that email and password instead.

Already claimed admin? You keep it. If not, the yellow banner will offer it.

---

## Adding your team

Send them the URL and the team code. Each person picks their own password. They appear under **Admin → Team** as a Designer the moment they sign up — switch supervisors to Viewer there.

No invites to send, no passwords for you to hand out or store.

---

## Account page

Click your name in the top-right corner. Two things live there:

- **Your name** — Supabase guesses it from the email address, which is usually wrong. This is what appears on every entry and in the week grid.
- **Password** — change it any time.

---

## For Vercel

`SIGNUP_CODE` is a server-side variable, so Vercel needs it too — it isn't in git:

Vercel → your project → **Settings** → **Environment Variables** → add

| Name | Value |
|---|---|
| `SIGNUP_CODE` | `YUNICORN` |

Apply to Production, Preview and Development, then **redeploy**. Environment variables only take effect on a fresh build.

Miss this and sign-up on the live site says *"Sign-up is closed: no team code is configured"* — which is the code failing safe rather than letting anyone in.

---

## If you still want magic links later

They already work — the **Forgot your password?** link on the sign-in screen sends one. They just need a real mail server behind them to be reliable, which is what `SMTP-SETUP.md` covers. That's now optional rather than blocking.
