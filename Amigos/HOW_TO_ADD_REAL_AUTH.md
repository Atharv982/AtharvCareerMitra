# How to Replace the Demo Sign-In with Real Supabase Auth

Right now, "logging in" on CareerMitra is theater: `AppState.login()` just writes a
name/email/role into `localStorage`. No password is checked, no session exists on
Supabase's side, and anyone can "sign in" as anyone. This guide walks through what
it takes to make it real, using **Supabase Auth** — the same Supabase project
that already powers `mentors`, `reviews`, `bookings`, etc.

It's split into two halves:
- **Part A — things only you can do**, in the Supabase and Google dashboards
  (I can't click buttons in your Supabase project for you).
- **Part B — the code changes**, which I can make once Part A is done. This
  guide shows exactly what they'd look like so you know what to expect, and
  you can hand this file back to me and say "do Part B" once you've finished
  Part A.

---

## Why this is a bigger change than it sounds

Real auth doesn't just mean "check the password." It touches almost every
place the site currently fakes an account:

| Today (demo) | With real Supabase Auth |
|---|---|
| `AppState.login(email, role, name)` just saves those three strings | A real session (JWT) is issued by Supabase and stored by the `supabase-js` SDK itself |
| Any password "works" | Password is actually verified server-side |
| "Forgot password" shows a toast, sends nothing | A real email goes out with a real reset link |
| The 6-digit MFA code is generated in the browser and shown to you in a toast | A real TOTP code from an authenticator app (Google Authenticator, Authy, etc.) is verified server-side |
| The 4 "anonymous demo mentors" are just a UI shortcut that fakes a login | Needs either real seeded accounts or Supabase's **Anonymous Sign-in** feature |
| `student_profiles` is insert/update-only, keyed by email, because there's no way to prove who's asking | Becomes properly private — each row can be locked to `auth.uid()`, so a student really can only see their own data |

None of this is hard individually, but it is a genuine migration, not a
toggle. Budget for testing each flow (signup, login, Google, reset, MFA)
end-to-end once it's wired up.

---

## Part A — Setup in the Supabase & Google dashboards

### A1. Turn on Email auth (usually already on)

1. Supabase Dashboard → your project → **Authentication → Providers**.
2. Confirm **Email** is enabled.
3. Decide on **Confirm email**: Authentication → Settings → "Enable email
   confirmations." Leave it ON for a real product (users must click a link
   in their inbox before they can log in). Turn it OFF only if you want
   people to be able to sign up and log in instantly for testing/demos.

### A2. Set up Google Sign-In

Google OAuth needs credentials from **Google Cloud Console**, not just Supabase:

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create
   or pick a project.
2. **APIs & Services → OAuth consent screen** → fill in the app name, your
   email, and (for testing) add your own Google account under "test users."
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
   - Application type: **Web application**.
   - Authorized redirect URI — this is the important part — paste in:
     ```
     https://ncyuzxqjplfdigayfsha.supabase.co/auth/v1/callback
     ```
     (that's your Supabase project's URL with `/auth/v1/callback` on the end).
4. Copy the **Client ID** and **Client Secret** it gives you.
5. Back in Supabase: **Authentication → Providers → Google** → paste the
   Client ID and Client Secret in → toggle it on → Save.

### A3. Set your Site URL and Redirect URLs

Supabase needs to know where to send people back to after Google login or
after they click a password-reset link.

1. Supabase Dashboard → **Authentication → URL Configuration**.
2. **Site URL**: wherever the site is actually hosted (e.g.
   `https://your-site.netlify.app`, or `http://localhost:8080` while you're
   testing locally).
3. **Redirect URLs**: add every URL the site might run on (your Netlify/Vercel
   URL, `http://localhost:8080`, etc.) — Supabase refuses to redirect anywhere
   not on this list, as a security measure.

### A4. (Optional but recommended) Enable Anonymous sign-ins

This is what would replace the current "pick a demo mentor and skip login"
shortcut with something real instead of fake:
**Authentication → Providers → Anonymous Sign-ins → enable.**

### A5. (Optional) Custom email templates

Authentication → Email Templates lets you edit the wording of the
confirmation and password-reset emails. Not required, but worth a look —
the defaults are plain and unbranded.

---

## Part B — The code changes

Once Part A is done, here's what changes in the codebase. I'm showing this
so you know what's coming — I'll write the real versions of these when you
give the go-ahead.

### B1. `js/supabase-client.js` — add an Auth helper

```js
const Auth = {
  async signUp(email, password, name, role) {
    return _supabaseClient.auth.signUp({
      email,
      password,
      options: { data: { name, role } }  // becomes user.user_metadata
    });
  },

  async signInWithPassword(email, password) {
    return _supabaseClient.auth.signInWithPassword({ email, password });
  },

  async signInWithGoogle() {
    return _supabaseClient.auth.signInWithOAuth({ provider: "google" });
  },

  async signInAnonymously() {
    return _supabaseClient.auth.signInAnonymously();
  },

  async signOut() {
    return _supabaseClient.auth.signOut();
  },

  async getSession() {
    const { data } = await _supabaseClient.auth.getSession();
    return data.session;
  },

  onAuthStateChange(callback) {
    return _supabaseClient.auth.onAuthStateChange(callback);
  },

  async resetPasswordForEmail(email) {
    return _supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/#/reset-password"
    });
  },

  async updatePassword(newPassword) {
    return _supabaseClient.auth.updateUser({ password: newPassword });
  },

  // Real MFA (TOTP, works with Google Authenticator / Authy)
  mfa: {
    enroll: () => _supabaseClient.auth.mfa.enroll({ factorType: "totp" }),
    challenge: (factorId) => _supabaseClient.auth.mfa.challenge({ factorId }),
    verify: (factorId, challengeId, code) =>
      _supabaseClient.auth.mfa.verify({ factorId, challengeId, code }),
    listFactors: () => _supabaseClient.auth.mfa.listFactors()
  }
};
```

### B2. `js/state.js` — replace the fake `login()`/`logout()`

Instead of `AppState.login()` writing fake data, it becomes a *reaction* to
whatever Supabase says the session is:

```js
// Called once on page load, and again every time auth state changes
syncFromSupabaseSession(session) {
  if (session?.user) {
    const u = session.user;
    this.auth = {
      isLoggedIn: true,
      user: {
        name: u.user_metadata?.name || u.email?.split("@")[0] || "Student",
        email: u.email,
        role: u.user_metadata?.role || "Student",
        avatar: (u.user_metadata?.name || u.email || "?")[0].toUpperCase(),
        loginMethod: u.app_metadata?.provider === "google" ? "Google" : "Email & Password"
      }
    };
  } else {
    this.auth = { isLoggedIn: false, user: null };
  }
  this.save(STORAGE_KEYS.AUTH, this.auth);
  this.notify("auth", this.auth);
}
```

And in `App.init()`, you'd hook it up:

```js
Auth.getSession().then((session) => AppState.syncFromSupabaseSession(session));
Auth.onAuthStateChange((_event, session) => AppState.syncFromSupabaseSession(session));
```

This is the biggest conceptual shift: **Supabase becomes the single source of
truth for "who's logged in," not `localStorage`.**

### B3. `js/app.js` — swap the handlers

- `handlePasswordLogin()` → calls `Auth.signInWithPassword(email, password)`
  instead of skipping straight to the fake "firewall" screen. A wrong
  password now genuinely fails (Supabase returns an error you show in a toast).
- `handleGoogleLogin()` → calls `Auth.signInWithGoogle()`, which **redirects
  the whole page to Google** and back — there's no more "Connecting to
  Google..." toast simulating it, because the browser really leaves the page.
- `handleSendResetLink()` → calls `Auth.resetPasswordForEmail(email)` — a
  real email goes out.
- A new route, `#/reset-password`, needs to exist to catch people coming
  back from that email link and call `Auth.updatePassword(newPassword)`.
- The demo "mentor picker" buttons on the sign-in page → either become real
  seeded accounts (see B5) or call `Auth.signInAnonymously()`.
- MFA: instead of generating a 6-digit code in JS, `handlePasswordLogin`
  would call `Auth.mfa.enroll()` the *first* time a user turns 2FA on
  (this returns a QR code to scan with an authenticator app), then on every
  future login calls `Auth.mfa.challenge()` + `Auth.mfa.verify()` against
  the code the user's app generates. The 6-box OTP UI you already have stays
  — only what it's checking against changes.

### B4. Database — make `student_profiles` genuinely private

Once real accounts exist, every authenticated request carries a verified
`auth.uid()`. That lets RLS actually lock a row to its owner:

```sql
-- Add a real owner column
alter table public.student_profiles
  add column user_id uuid references auth.users(id);

-- Replace the old "anyone can insert/update" policies with owner-scoped ones
drop policy "Anyone can create a student profile" on public.student_profiles;
drop policy "Anyone can update a student profile" on public.student_profiles;

create policy "Users can insert their own profile" on public.student_profiles
  for insert with check (auth.uid() = user_id);

create policy "Users can view their own profile" on public.student_profiles
  for select using (auth.uid() = user_id);

create policy "Users can update their own profile" on public.student_profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

This is the payoff: the exact limitation described in `schema.sql` today
("no public read access, because there's no way to prove who's asking")
goes away, because `auth.uid()` *is* a cryptographically verified proof of
who's asking.

### B5. The demo mentor picker — two real options

Pick one:
- **Anonymous sign-in** (simplest): the 4 mentor cards call
  `Auth.signInAnonymously()`, then immediately set that anonymous user's
  `user_metadata` to the mentor's name/role. Fully real session, zero setup
  per-mentor, but the "account" disappears if they clear cookies.
- **4 real seeded accounts**: actually run `supabase.auth.admin.createUser()`
  once (via a small script using your **service role key**, never the anon
  key) for `mentor-anon-a@careermitra.org` etc. with a known password, then
  the "demo mentor" buttons call `Auth.signInWithPassword()` with those
  hardcoded credentials. More realistic, slightly more setup.

---

## Testing checklist (once B is wired up)

- [ ] Sign up with a new email + password → confirmation email arrives → clicking it lets you log in
- [ ] Log in with the wrong password → fails with a real error, not a fake success
- [ ] "Continue with Google" → redirects to Google, comes back logged in
- [ ] "Forgot password" → real email arrives → link logs you into a password-update screen
- [ ] Enable 2FA → scan the QR code in an authenticator app → log out → log back in and it asks for the app's code, not a toast
- [ ] Open the site in a private/incognito window → confirm you're logged out there, logged in in your normal window
- [ ] In Supabase → Table Editor → `student_profiles`: confirm a student can no longer see rows that aren't theirs (test with two different accounts)

---

## What this does NOT change

- `mentors`, `opportunities`, `reviews`, `support_tickets`, `bookings` keep
  working exactly as they do today — none of that depends on real auth.
- The visual design of the login/signup pages doesn't need to change, only
  what the buttons *do*.

---

**Ready when you are** — once Part A (Supabase + Google dashboard setup) is
done, tell me and I'll make the Part B code changes for real, test them the
same way I've tested everything else in this project, and ship an updated
build.
