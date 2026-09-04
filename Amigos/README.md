# CareerMitra | Student Career Pathway & Verified Mentor Marketplace

CareerMitra is a modern, responsive web application designed for students—especially polytechnic diploma holders, engineering aspirants, and students from rural/tier-2/tier-3 regions—to make informed educational and career decisions.

---

## 🚀 Live Instant Access

### Option 1: Direct Browser URL (Zero Setup)
Open `index.html` directly in any web browser (Chrome, Microsoft Edge, Brave, Firefox). All CSS/JS paths are relative, so this works from any folder location.

### Option 2: Local HTTP Server
Any static server works, e.g.:
```
python3 -m http.server 8080
```
Then visit `http://localhost:8080/`.

### Option 3: 1-Click Free Web Deployment
This project has **zero build steps or node dependencies**. Deploy it in under 60 seconds:
- **Netlify**: Drag and drop this folder into [app.netlify.com/drop](https://app.netlify.com/drop).
- **Vercel**: Run `npx vercel` or drag-and-drop on the Vercel dashboard.
- **GitHub Pages**: Push this folder to a GitHub repository, go to **Settings > Pages**, and select the `main` branch root.

---

## 🗄️ Supabase Backend Setup (required once)

The site is wired to a real Supabase project (`js/supabase-client.js`). Two kinds of tables are involved:

- **Catalog tables** (`mentors`, `opportunities`) hold the content shown on the Mentors and Opportunities pages. The site fetches these on load and uses them in place of the built-in JS data — so once this is set up, adding a mentor or scholarship is just adding a row in Supabase, no code change needed.
- **Activity tables** (`reviews`, `support_tickets`, `bookings`) hold whatever visitors submit through the site's forms.

### Setup

1. Open your project's [SQL Editor](https://ncyuzxqjplfdigayfsha.supabase.co) in the Supabase dashboard.
2. Paste the entire contents of `supabase/schema.sql` and run it. This creates all 5 tables, sets up Row Level Security, and seeds `mentors` + `opportunities` with the same data the site already ships with.
3. That's it — no other config needed. The anon key in `js/supabase-client.js` is safe to ship in frontend code; it can only do what the RLS policies in `schema.sql` allow.

A full plain-language walkthrough of this (written for someone doing it for the very first time) is in [`HOW_TO_CONNECT.md`](./HOW_TO_CONNECT.md).

**Heads up:** the site's sign-in (email/password, Google, MFA) is currently a demo — it doesn't check real passwords or issue real sessions, it just fakes the account locally. If you want real accounts backed by Supabase Auth, see [`HOW_TO_ADD_REAL_AUTH.md`](./HOW_TO_ADD_REAL_AUTH.md) for exactly what that migration involves.

**What reads from Supabase:**
- The **Mentors** page and the **Sign In → Mentor** picker load their list from the `mentors` table.
- The **Opportunities** page loads its scholarship/apprenticeship list from the `opportunities` table.
- If Supabase is unreachable or a table is empty, the site quietly falls back to its built-in data — it never breaks.

**What writes to Supabase:**
- Submitting the **"Write a Review"** form on `#/reviews` inserts a row into `reviews`, and the Reviews page pulls live rows back out on every load.
- Submitting either the **Customer Care** (`#/customer-care`) or **Customer Support** (`#/customer-support`) form inserts a row into `support_tickets`, tagged with the category.
- Confirming a mentor session in the **Book Session** modal inserts a row into `bookings`, mirroring what's saved to `localStorage`.

You can watch rows appear in real time under **Table Editor** in the Supabase dashboard as you use the site.

**What's intentionally NOT in Supabase:** the 65-entry `colleges` catalog (kept as static JS data — it has deeply nested branch/hostel data that would make the schema much harder to maintain for a hackathon-scale project).

**Student profile backup (`student_profiles`):** every time a student finishes or edits the onboarding wizard, updates their shortlist, checks off a roadmap stage, or renames their profile, the site also backs that up to a `student_profiles` row in Supabase, keyed by email. This table is **write-only from the site** — insert and update, no public read access — because the site's sign-in is a demo/local one, not real Supabase Auth, so there's no secure way to prove who's asking to read a row back. In practice that means: the site keeps working exactly as before (it still reads the student's own profile from local storage), and this table exists purely as a private backup/analytics record you can browse in the Supabase dashboard. See the big comment above the table in `schema.sql` for the full reasoning.

---

## ✨ Features & User-Operable Workflows

1. **8-Step Interactive Onboarding Wizard (`#/onboarding`)**:
   - Qualification, stream, percentage, entrance exams, self-assessment, interest selection, skill sliders, budget slider, cluster selection, mentor ranking priority, and language preferences.
   - Saves in real-time to `localStorage` and immediately recalculates mentor match rankings.

2. **Verified Mentor Marketplace (`#/mentors`)**:
   - Filter and search mentors in real time by name, branch, city, DSE credentials, and consultation rate.
   - Sort by Best Match, Highest Rating, Nearest Location, or Lowest Price.
   - **Interactive Booking System**: Modal to pick slots, select session format (Google Meet, Phone Call, Form Review), input student questions, and confirm booking — now also written to Supabase.
   - **Interactive Chat System**: Sliding drawer to ask questions directly to mentors, with replies tailored to what was actually asked (scholarships, admissions, fees, placements, hostels, languages, booking, etc).

3. **College Outcomes & ROI Comparison Hub (`#/colleges` & `#/colleges/:id`)**:
   - Pathway filters (`JEE / CET`, `State CET`, `Diploma Lateral Entry DSE`).
   - Dynamic compatibility alert (e.g. alerts polytechnic students when an institution does not offer direct lateral entry).
   - Side-by-side comparison spotlight (VJTI Mumbai vs COEP Pune).
   - **Return on Education (ROI) Calculator**: Live slider for monthly PG/living expenses calculating degree payback time in years vs median placement CTC.
   - Interactive Campus Map with GPS coordinates and transit markers.
   - Verified PGs and Hostels nearby with rent, distances, and amenities.

4. **Scholarships & Government Opportunities (`#/opportunities`)**:
   - AICTE Pragati, NATS Apprenticeship, NAPS Skill India, MahaDBT EBC 50% tuition waiver, and Tata Trust grants.
   - **Interactive Eligibility Calculator**: Computes guaranteed educational grants based on gender, category, and family income.

5. **Career Pathway Roadmap (`#/roadmap`)**:
   - Milestone-driven interactive graph from SSC / Diploma to core engineering positions.

6. **Authentication & Profile State (`#/signin`)**:
   - One-click demo student and mentor login with persistent session state and avatar chips.

7. **About, Reviews & Help (`#/about`, `#/reviews`, `#/help`)**:
   - About page with real impact stats and founding story.
   - Reviews page with 9 seeded testimonials plus a live "Write a Review" form backed by Supabase.
   - Help nav item is now a dropdown: **Help Center & FAQ**, **Customer Care** (`#/customer-care`), and **Customer Support** (`#/customer-support`), each with its own contact form saved to Supabase.

8. **Guided "Next Step" Banner (homepage)**:
   - Looks at the student's actual progress (profile completion, bookings, shortlist) and surfaces the single next action to take, instead of listing every option at once.

9. **UI/UX & Aesthetics**:
   - Light and dark theme toggle with instant persistence.
   - Emerald and slate design system.
   - Toast notification feedback system.

