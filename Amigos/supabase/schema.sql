-- ============================================================================
-- CareerMitra Supabase Schema
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query
-- Project: https://ncyuzxqjplfdigayfsha.supabase.co
--
-- This file creates every table CareerMitra needs and fills the catalog
-- tables (mentors, opportunities) with the same data the site already
-- ships with, so the site keeps looking identical the moment it's switched
-- over to reading from the database.
--
-- Tables in this file, grouped by what they're for:
--   CATALOG (site content, public read-only, edited by you in Table Editor)
--     1. mentors
--     2. opportunities
--   ACTIVITY (things visitors submit through the site, public insert-only)
--     3. reviews
--     4. support_tickets
--     5. bookings
--   PROFILE (a backup copy of each student's onboarding data)
--     6. student_profiles
--
-- Not included on purpose: colleges (65 entries with nested branch/hostel
-- data — deliberately kept as static site data to keep this schema
-- manageable).
--
-- Accounts & Security: this schema uses Supabase Auth (auth.users).
-- student_profiles and bookings link each record to auth.users(id) via user_id
-- and enforce Row Level Security scoped to auth.uid(), so authenticated users
-- can only view and update their own private profile and booking records.
-- ============================================================================


-- ============================================================================
-- CATALOG TABLES
-- These hold the content shown on the Mentors and Opportunities pages.
-- Only you (via the Supabase dashboard) can add/edit/delete rows — visitors
-- can only read them. Add a new mentor or scholarship any time by inserting
-- a row here; no code change or redeploy needed.
-- ============================================================================

-- 1. Every mentor shown in the marketplace and on the sign-in mentor picker
create table if not exists public.mentors (
  id text primary key,
  name text not null,
  title text not null,
  location text not null,
  distance_km int not null default 0,
  price int not null,
  rating numeric(2,1) not null default 4.5,
  reviews_count int not null default 0,
  match_score int not null default 80,
  languages jsonb not null default '[]'::jsonb,
  expertise jsonb not null default '[]'::jsonb,
  next_slot text,
  initials text not null,
  accent text not null default 'emerald',
  bio text,
  available_slots jsonb not null default '[]'::jsonb,
  anonymous boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Every scholarship / apprenticeship shown on the Opportunities page
create table if not exists public.opportunities (
  id text primary key,
  name text not null,
  type text not null check (type in ('Scholarship', 'Apprenticeship')),
  badge_color text not null default 'sky',
  eligibility text,
  target_audience text,
  grant_amount text,
  deadline text,
  match_score int not null default 80,
  details text,
  portal text,
  portal_url text,
  status text not null default 'Active',
  created_at timestamptz not null default now()
);


-- ============================================================================
-- ACTIVITY TABLES
-- These hold whatever visitors submit through the site's forms. Anyone can
-- insert a row (that's how the forms work without a login), but only
-- reviews are readable back out — support tickets and bookings stay
-- private once submitted.
-- ============================================================================

-- 3. Student reviews written from the "Write a Review" form on the Reviews page
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  stream text not null,
  rating int not null check (rating between 1 and 5),
  text text not null,
  tag text,
  created_at timestamptz not null default now()
);

-- 4. Customer Care / Customer Support tickets from the Help dropdown pages
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('Customer Care', 'Customer Support')),
  name text not null,
  email text not null,
  phone text,
  message text not null,
  status text not null default 'Open',
  created_at timestamptz not null default now()
);

-- 5. A live copy of every mentor session booked, linked to the authenticated user
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  mentor_id text not null,
  mentor_name text not null,
  slot text,
  session_type text,
  topic text,
  status text not null default 'Confirmed',
  created_at timestamptz not null default now()
);


-- ============================================================================
-- PROFILE TABLE (Authenticated User Profiles, keyed by auth.users.id UID)
-- ============================================================================

-- 6. User profile & onboarding data, linked to Supabase Auth user_id (UID).
-- Each authenticated student or mentor owns exactly one row (user_id unique),
-- protected by Row Level Security policies scoped to auth.uid().
create table if not exists public.student_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text not null unique,
  name text,
  role text not null default 'Student' check (role in ('Student', 'Mentor')),
  avatar_url text,
  login_method text,
  qualification text,
  stream text,
  percentage numeric(5,2),
  state text,
  exams jsonb not null default '[]'::jsonb,
  assessment text,
  interests jsonb not null default '[]'::jsonb,
  skills jsonb not null default '{}'::jsonb,
  geo_mode text,
  area text,
  radius text,
  budget int,
  hostel boolean not null default false,
  language text,
  mentor_priority text,
  onboarding_step int not null default 0,
  bookmarked_colleges jsonb not null default '[]'::jsonb,
  roadmap_progress jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe migration statements for existing databases
alter table public.bookings add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.student_profiles add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.student_profiles add column if not exists role text not null default 'Student';
alter table public.student_profiles add column if not exists avatar_url text;
alter table public.student_profiles add column if not exists login_method text;
create unique index if not exists idx_student_profiles_user_id on public.student_profiles(user_id);


-- ============================================================================
-- Row Level Security
-- ============================================================================

alter table public.mentors enable row level security;
alter table public.opportunities enable row level security;
alter table public.reviews enable row level security;
alter table public.support_tickets enable row level security;
alter table public.bookings enable row level security;
alter table public.student_profiles enable row level security;

drop policy if exists "Anyone can read mentors" on public.mentors;
create policy "Anyone can read mentors" on public.mentors
  for select using (true);

drop policy if exists "Anyone can read opportunities" on public.opportunities;
create policy "Anyone can read opportunities" on public.opportunities
  for select using (true);

drop policy if exists "Anyone can read reviews" on public.reviews;
create policy "Anyone can read reviews" on public.reviews
  for select using (true);

drop policy if exists "Anyone can submit a review" on public.reviews;
create policy "Anyone can submit a review" on public.reviews
  for insert with check (true);

drop policy if exists "Anyone can submit a support ticket" on public.support_tickets;
create policy "Anyone can submit a support ticket" on public.support_tickets
  for insert with check (true);

drop policy if exists "Anyone can submit a booking" on public.bookings;
drop policy if exists "Authenticated users can read own bookings" on public.bookings;
drop policy if exists "Authenticated users can insert own bookings" on public.bookings;
create policy "Authenticated users can read own bookings" on public.bookings
  for select using (auth.uid() = user_id);
create policy "Authenticated users can insert own bookings" on public.bookings
  for insert with check (auth.uid() = user_id or user_id is null);

drop policy if exists "Anyone can create a student profile" on public.student_profiles;
drop policy if exists "Anyone can update a student profile" on public.student_profiles;
drop policy if exists "Users can view their own profile" on public.student_profiles;
drop policy if exists "Users can insert their own profile" on public.student_profiles;
drop policy if exists "Users can update their own profile" on public.student_profiles;

create policy "Users can view their own profile" on public.student_profiles
  for select using (auth.uid() = user_id);

create policy "Users can insert their own profile" on public.student_profiles
  for insert with check (auth.uid() = user_id);

create policy "Users can update their own profile" on public.student_profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ============================================================================
-- Seed data
-- Fills mentors and opportunities with the exact same content the site
-- already shows, generated directly from the live app data — so nothing
-- visually changes once the frontend starts reading from these tables.
-- Safe to re-run: "on conflict do nothing" skips rows that already exist.
-- ============================================================================

-- Seed data: mentors
insert into public.mentors (id, name, title, location, distance_km, price, rating, reviews_count, match_score, languages, expertise, next_slot, initials, accent, bio, available_slots, anonymous) values
  ('aarti-deshmukh', 'Aarti Deshmukh', 'DSE Admissions Mentor, VJTI Alumna', 'Mumbai', 7, 299, 4.9, 186, 96, '["English", "Hindi", "Marathi"]'::jsonb, '["Maharashtra DSE", "Electronics", "College Shortlist"]'::jsonb, 'Today, 7:30 PM', 'AD', 'emerald', 'Helped 400+ diploma holders navigate Direct Second Year engineering CAP rounds into VJTI, COEP, and SPIT.', '["Today, 7:30 PM", "Tomorrow, 5:00 PM", "Friday, 8:00 PM"]'::jsonb, false),
  ('rohan-kulkarni', 'Rohan Kulkarni', 'COEP Senior, Lateral-Entry Guide', 'Pune', 2, 199, 4.8, 142, 94, '["English", "Marathi"]'::jsonb, '["Pune Cluster", "DSE CAP", "Budget Planning"]'::jsonb, 'Tomorrow, 6:00 PM', 'RK', 'sky', 'COEP Computer Engineering senior. Specialized in document verification, category benefits, and cutoffs for Pune institutes.', '["Tomorrow, 6:00 PM", "Saturday, 11:30 AM", "Sunday, 4:00 PM"]'::jsonb, false),
  ('farah-shaikh', 'Farah Shaikh', 'Scholarship & Hostel Advisor', 'Nashik', 18, 149, 4.7, 98, 89, '["Hindi", "Marathi"]'::jsonb, '["AICTE Pragati", "Hostels", "Parent Counselling"]'::jsonb, 'Today, 9:00 PM', 'FS', 'amber', 'Dedicated advisor focusing on rural and girl students looking for government aid, hostel admissions, and low-cost living solutions.', '["Today, 9:00 PM", "Thursday, 7:00 PM", "Saturday, 3:00 PM"]'::jsonb, false),
  ('sameer-nair', 'Sameer Nair', 'Embedded Systems Career Coach', 'Bengaluru', 740, 399, 4.9, 211, 86, '["English", "Hindi"]'::jsonb, '["Electronics Jobs", "IoT Roadmap", "Core Internships"]'::jsonb, 'Sat, 11:00 AM', 'SN', 'indigo', '10+ years in semiconductor and automotive firmware. Guides electronics and polytechnic graduates into core hardware tech roles.', '["Saturday, 11:00 AM", "Sunday, 2:00 PM", "Tuesday, 8:30 PM"]'::jsonb, false),
  ('tanvi-patil', 'Tanvi Patil', 'Software Engineer & SPIT Mentor', 'Mumbai', 12, 249, 4.8, 114, 91, '["English", "Marathi", "Hindi"]'::jsonb, '["Coding Prep", "MHT-CET Counseling", "DSE IT/CS"]'::jsonb, 'Tomorrow, 8:00 PM', 'TP', 'emerald', 'Ex-Diploma to B.Tech top scorer at SPIT Mumbai. Passionate about helping students transition into software development.', '["Tomorrow, 8:00 PM", "Friday, 6:30 PM", "Sunday, 10:00 AM"]'::jsonb, false),
  ('aniket-shinde', 'Aniket Shinde', 'Polytechnic Lecturer & Career Guide', 'Satara', 45, 179, 4.6, 79, 88, '["Marathi", "Hindi"]'::jsonb, '["Rural Mentorship", "Govt Poly Options", "MahaDBT"]'::jsonb, 'Today, 8:30 PM', 'AS', 'sky', 'Helps tier-3 and rural students build high-confidence career trajectories without spending on expensive coaching.', '["Today, 8:30 PM", "Thursday, 5:30 PM", "Saturday, 7:00 PM"]'::jsonb, false),
  ('mentor-anon-a', 'Mentor A', 'Verified Mechanical Placement Mentor', 'Nagpur', 12, 149, 4.7, 61, 90, '["Marathi", "Hindi", "English"]'::jsonb, '["Mechanical", "Campus Placements", "Resume Review"]'::jsonb, 'Today, 6:00 PM', 'M1', 'emerald', 'A verified senior kept anonymous by request. Specializes in mechanical branch placements and interview preparation for tier-2 city students.', '["Today, 6:00 PM", "Tomorrow, 7:00 PM", "Saturday, 4:00 PM"]'::jsonb, true),
  ('mentor-anon-b', 'Mentor B', 'Verified DSE Admissions Mentor', 'Thane', 9, 179, 4.8, 73, 91, '["English", "Hindi"]'::jsonb, '["DSE CAP", "Computer Engineering", "College Shortlist"]'::jsonb, 'Tomorrow, 6:30 PM', 'M2', 'sky', 'A verified senior kept anonymous by request. Guides diploma students through DSE lateral-entry form filling and preference ordering.', '["Tomorrow, 6:30 PM", "Friday, 5:00 PM", "Sunday, 11:00 AM"]'::jsonb, true),
  ('mentor-anon-c', 'Mentor C', 'Verified Scholarship & Aid Mentor', 'Aurangabad', 18, 149, 4.6, 54, 87, '["Marathi", "English"]'::jsonb, '["MahaDBT", "AICTE Pragati", "Budget Planning"]'::jsonb, 'Today, 8:00 PM', 'M3', 'amber', 'A verified senior kept anonymous by request. Focuses on helping first-generation students identify every scholarship they qualify for.', '["Today, 8:00 PM", "Wednesday, 6:00 PM", "Saturday, 9:00 AM"]'::jsonb, true),
  ('mentor-anon-d', 'Mentor D', 'Verified Electronics & Telecom Mentor', 'Kolhapur', 22, 199, 4.9, 88, 93, '["English", "Marathi", "Hindi"]'::jsonb, '["Electronics", "Interview Prep", "Portfolio Projects"]'::jsonb, 'Tomorrow, 7:30 PM', 'M4', 'emerald', 'A verified senior kept anonymous by request. Helps electronics and telecom students build placement-ready portfolios.', '["Tomorrow, 7:30 PM", "Thursday, 8:00 PM", "Sunday, 5:00 PM"]'::jsonb, true)
on conflict (id) do nothing;

-- Seed data: opportunities
insert into public.opportunities (id, name, type, badge_color, eligibility, target_audience, grant_amount, deadline, match_score, details, portal, portal_url, status) values
  ('aicte-pragati', 'AICTE Pragati Scholarship for Girls', 'Scholarship', 'sky', 'Diploma / degree eligible girls admitted to 1st or 2nd year', 'Girls from families with annual income < ₹8 Lakhs', '₹50,000 / year', '30th October 2026', 92, 'Provides tuition fee support and incidental allowances throughout the program duration.', 'National Scholarship Portal (NSP)', 'https://scholarships.gov.in/', 'Active - Applications Open'),
  ('nats-portal', 'NATS National Apprenticeship Training Scheme', 'Apprenticeship', 'emerald', 'Diploma holders in Electronics, Mechanical, Electrical, Civil', 'Fresh polytechnic graduates seeking paid industry experience', '₹9,000 - ₹14,000 / month stipend', 'Rolling Monthly Intakes', 88, '1-year on-the-job training in top PSUs, automobile giants (Tata, Mahindra), and electronics fabrication units.', 'NATS 2.0 Portal (MHRD/MoE)', 'https://nats.education.gov.in/', 'Active - 4,200+ Open Positions'),
  ('naps-skill-india', 'NAPS Skill India Industry Openings', 'Apprenticeship', 'emerald', 'Local technician, IT support, automation and CNC operators', 'ITI & Diploma holders', '₹8,000 - ₹12,500 / month stipend', 'Open All Year', 83, 'Government co-funded apprenticeship programs connecting students directly to regional industrial belts.', 'Apprenticeship India Portal', 'https://www.apprenticeshipindia.gov.in/', 'Active'),
  ('mahadbt-post-matric', 'MahaDBT Post Matric Scholarship / Freeship', 'Scholarship', 'sky', 'Maharashtra domicile students (SC, ST, VJNT, OBC, EBC, SEBC)', 'Income up to ₹8 Lakhs (EBC 50% tuition waiver; 100% for reserved categories)', '50% to 100% Tuition Fee Waiver + Maintenance Allowance', '15th November 2026', 78, 'Major financial lifeline for Maharashtra engineering and diploma students across state colleges like VJTI and COEP.', 'MahaDBT Portal', 'https://mahadbt.maharashtra.gov.in/', 'Verification Phase Active'),
  ('tata-trust-grant', 'Tata Trusts Educational Grant', 'Scholarship', 'amber', 'Undergraduate and Professional Degree / Diploma Students', 'Meritorious students from economically underprivileged backgrounds', 'Up to ₹60,000 / year', '20th December 2026', 85, 'Direct need-cum-merit educational grants covering college tuition and study material.', 'Tata Trusts Grants Portal', 'https://www.tatatrusts.org/', 'Upcoming'),
  ('csss-central-sector', 'Central Sector Scheme of Scholarship (CSSS)', 'Scholarship', 'sky', 'Students in top 20th percentile of their Class 12 / diploma board', 'Family income under ₹4.5 Lakhs, pursuing regular degree/diploma courses', '₹12,000 / year (₹20,000 for professional courses)', '31st October 2026', 80, 'Central government merit scholarship renewable each year subject to maintaining minimum 50% marks.', 'National Scholarship Portal (NSP)', 'https://scholarships.gov.in/', 'Active - Applications Open'),
  ('minority-post-matric', 'Post-Matric Scholarship for Minorities', 'Scholarship', 'sky', 'Muslim, Christian, Sikh, Buddhist, Parsi & Jain community students', 'Family income under ₹2 Lakhs, enrolled in recognized diploma/degree programs', 'Full tuition + maintenance allowance up to ₹10,000 / year', '30th November 2026', 76, 'Ministry of Minority Affairs scheme covering course fees, hostel charges, and a monthly maintenance allowance.', 'National Scholarship Portal (NSP)', 'https://scholarships.gov.in/', 'Active - Applications Open'),
  ('reliance-foundation-ug', 'Reliance Foundation Undergraduate Scholarship', 'Scholarship', 'amber', 'First-year undergraduate students across any recognized stream', 'Meritorious students from economically weaker sections', 'Up to ₹2,00,000 over the course duration', '15th September 2026', 82, 'One of India''s largest private scholarship programs, also offering mentorship and career-readiness workshops alongside the grant.', 'Reliance Foundation Scholarships Portal', 'https://scholarships.reliancefoundation.org/', 'Active - Applications Open'),
  ('lnt-building-india', 'L&T Building India Scholarship', 'Scholarship', 'emerald', 'Diploma & degree students in Civil, Mechanical, or Electrical engineering', 'Students from construction-worker or economically disadvantaged families', '₹25,000 - ₹40,000 / year', '10th December 2026', 74, 'Industry-funded scholarship aimed at engineering students likely to enter infrastructure and construction careers, with optional internship placement.', 'L&T Construction Skills Portal', 'https://www.larsentoubro.com/corporate/sustainability/', 'Upcoming')
on conflict (id) do nothing;
