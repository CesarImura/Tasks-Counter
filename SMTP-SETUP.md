# Fixing "email rate limit exceeded"

Magic links stay exactly as they are. The only thing changing is **who delivers the email**.

Right now Supabase is sending through its own built-in service, which is capped at **2 emails per hour** and is explicitly not meant for production. Point it at Gmail instead and that cap becomes roughly **500 a day** — for a team of eight, effectively unlimited.

Why Gmail rather than a service like Resend or Brevo: you have no domain. Every proper email service wants you to verify one before it will send to other people's inboxes. Gmail sending as your own Gmail address sidesteps that entirely — Google is both the sender and the authority for `@gmail.com`, so the mail is properly authenticated and lands in inboxes rather than spam.

Total time: about 10 minutes.

---

## 1. Create a Google App Password

An App Password is a 16-character code that lets one specific app sign in to your Google account. It is not your Google password, it only works for mail, and you can revoke it any time without changing anything else.

1. Google requires 2-Step Verification first. Check <https://myaccount.google.com/security> — if 2-Step Verification is off, turn it on. (If it's already on, skip.)
2. Go to <https://myaccount.google.com/apppasswords>
3. Name it `Tasks Counter` and click **Create**.
4. Google shows a 16-character code in four groups, like `abcd efgh ijkl mnop`. **Copy it now** — it is never shown again.

You'll paste it with the spaces removed: `abcdefghijklmnop`.

> Can't reach that page? Some accounts hide App Passwords until 2-Step Verification has been on for a few minutes, and Google Workspace admins can disable them entirely. If it's genuinely unavailable, tell me and we'll use Brevo instead — same result, one extra signup.

---

## 2. Point Supabase at Gmail

Supabase → **Project Settings** → **Authentication** → **SMTP Settings**
(newer projects: **Authentication** → **Emails** → **SMTP**)

Turn on **Enable Custom SMTP** and fill in:

| Field | Value |
|---|---|
| Sender email | `cesar.imura@gmail.com` |
| Sender name | `Tasks Counter` |
| Host | `smtp.gmail.com` |
| Port | `587` |
| Username | `cesar.imura@gmail.com` |
| Password | the 16-character App Password, no spaces |

**Save.**

The sender address must be the same Gmail account the App Password belongs to. Google refuses to send as anyone else.

---

## 3. Raise the rate limit — don't skip this

This is the step that catches people. Enabling SMTP does **not** raise the limit by itself; the old cap sits in a separate setting and will keep blocking you.

Supabase → **Authentication** → **Rate Limits** → **Rate limit for sending emails**

Change it from `2` to something like `30` per hour. Thirty is plenty: normal use is one email per person per sign-in, and it still caps the damage if something ever loops.

---

## 4. Test

Wait a minute for the settings to take, then sign in from a private window.

The email now comes **from your Gmail address** rather than `noreply@mail.app.supabase.io`, which for an internal tool is an improvement — your team will recognise the sender.

If it doesn't arrive:

- **Check spam once.** Mark it "not spam" and Gmail learns.
- **"Invalid login" in Supabase logs** → the App Password has spaces in it, or you used your real Google password.
- **Still rate limited** → step 3 wasn't saved.

---

## What this doesn't change

Nothing in the app's code. No redeploy, no migration, no environment variable. Supabase sends the emails; you only changed which mail server it hands them to. The change applies to local and production at the same time, because both talk to the same Supabase project.

---

## If the team outgrows it

500 a day is far beyond eight people signing in. If this ever became a client-facing product on a real domain, the move would be Resend or Brevo with that domain verified — better deliverability reporting and a proper sending reputation. For an internal tool, Gmail is the right amount of machinery.
