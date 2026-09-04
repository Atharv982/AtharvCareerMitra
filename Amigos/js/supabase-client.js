/**
 * CareerMitra - Supabase Backend Connection
 * ------------------------------------------------------------------
 * This file wires the CareerMitra frontend to a real Supabase project.
 *
 * On page load, App.hydrateFromBackend() calls Backend.mentors.list() and
 * Backend.opportunities.list() and uses whatever comes back to replace the
 * built-in MENTORS_DATA / OPPORTUNITIES_DATA arrays in data.js — so the
 * mentor marketplace and scholarships page are genuinely reading from your
 * database, not just hardcoded JS.
 *
 * Anything submitted through the "Write a Review", "Customer Care",
 * "Customer Support", and "Book Session" forms is written straight
 * into your Supabase tables, and the Reviews page reads live data
 * back out on every page load.
 *
 * SETUP (one-time): run supabase/schema.sql in your Supabase project's
 * SQL Editor before using the site. See README.md for details.
 * ------------------------------------------------------------------
 */

const SUPABASE_URL = "https://ncyuzxqjplfdigayfsha.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5jeXV6eHFqcGxmZGlnYXlmc2hhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg0MzYzODIsImV4cCI6MjEwNDAxMjM4Mn0.QRM8wQMN-iqWXZgV14BbMMAHejIugJJkr47iKUJwudU";

let _supabaseClient = null;
try {
  if (window.supabase && typeof window.supabase.createClient === "function") {
    _supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
} catch (err) {
  console.error("Supabase client failed to initialize:", err);
}

// Single shared object the rest of the app talks to. Every method is
// safe to call even if Supabase is unreachable (e.g. offline demo mode) -
// it will resolve/return gracefully instead of throwing.
const Backend = {
  isConnected() {
    return !!_supabaseClient;
  },

  reviews: {
    /** Pull all reviews written through Supabase, newest first. */
    async list() {
      if (!_supabaseClient) return [];
      const { data, error } = await _supabaseClient
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Supabase reviews.list error:", error.message);
        return [];
      }
      return data || [];
    },

    /** Insert a new student review. Returns the inserted row or null. */
    async add({ name, location, stream, rating, text, tag }) {
      if (!_supabaseClient) return null;
      const { data, error } = await _supabaseClient
        .from("reviews")
        .insert([{ name, location, stream, rating, text, tag }])
        .select();
      if (error) {
        console.error("Supabase reviews.add error:", error.message);
        throw error;
      }
      return data ? data[0] : null;
    }
  },

  support: {
    /** Submit a Customer Care / Customer Support ticket. */
    async submit({ category, name, email, phone, message }) {
      if (!_supabaseClient) return null;
      const { data, error } = await _supabaseClient
        .from("support_tickets")
        .insert([{ category, name, email, phone, message, status: "Open" }])
        .select();
      if (error) {
        console.error("Supabase support.submit error:", error.message);
        throw error;
      }
      return data ? data[0] : null;
    }
  },

  bookings: {
    /** Mirror a mentor session booking into Supabase. */
    async add(booking) {
      if (!_supabaseClient) return null;
      const { data, error } = await _supabaseClient
        .from("bookings")
        .insert([{
          mentor_id: booking.mentorId,
          mentor_name: booking.mentorName,
          slot: booking.slot,
          session_type: booking.type,
          topic: booking.topic,
          status: booking.status || "Confirmed"
        }])
        .select();
      if (error) {
        console.error("Supabase bookings.add error:", error.message);
        return null;
      }
      return data ? data[0] : null;
    }
  },

  mentors: {
    /** Pull the mentor catalog from Supabase, highest match first. */
    async list() {
      if (!_supabaseClient) return [];
      const { data, error } = await _supabaseClient
        .from("mentors")
        .select("*")
        .order("match_score", { ascending: false });
      if (error) {
        console.error("Supabase mentors.list error:", error.message);
        return [];
      }
      // Map DB snake_case columns back to the camelCase shape the app uses everywhere.
      return (data || []).map((row) => ({
        id: row.id,
        name: row.name,
        title: row.title,
        location: row.location,
        distanceKm: row.distance_km,
        price: row.price,
        rating: Number(row.rating),
        reviews: row.reviews_count,
        match: row.match_score,
        languages: row.languages || [],
        expertise: row.expertise || [],
        nextSlot: row.next_slot,
        initials: row.initials,
        accent: row.accent,
        bio: row.bio,
        availableSlots: row.available_slots || [],
        anonymous: !!row.anonymous
      }));
    }
  },

  opportunities: {
    /** Pull the scholarship/apprenticeship catalog from Supabase. */
    async list() {
      if (!_supabaseClient) return [];
      const { data, error } = await _supabaseClient
        .from("opportunities")
        .select("*")
        .order("match_score", { ascending: false });
      if (error) {
        console.error("Supabase opportunities.list error:", error.message);
        return [];
      }
      return (data || []).map((row) => ({
        id: row.id,
        name: row.name,
        type: row.type,
        badgeColor: row.badge_color,
        eligibility: row.eligibility,
        targetAudience: row.target_audience,
        grantAmount: row.grant_amount,
        deadline: row.deadline,
        match: row.match_score,
        details: row.details,
        portal: row.portal,
        portalUrl: row.portal_url,
        status: row.status
      }));
    }
  },

  studentProfile: {
    /**
     * Backs up a student's onboarding profile to Supabase, keyed by email.
     * Write-only by design (see schema.sql) — the site never reads this
     * back out; it's a private copy for the site owner, and a safety net
     * in case the student clears their browser's local storage.
     */
    async save({ email, name, profile, onboardingStep, bookmarks, roadmapProgress }) {
      if (!_supabaseClient || !email) return null;
      const { data, error } = await _supabaseClient
        .from("student_profiles")
        .upsert([{
          email,
          name,
          qualification: profile.qualification,
          stream: profile.stream,
          percentage: profile.percentage,
          state: profile.state,
          exams: profile.exams || [],
          assessment: profile.assessment,
          interests: profile.interests || [],
          skills: profile.skills || {},
          geo_mode: profile.geoMode,
          area: profile.area,
          radius: profile.radius,
          budget: profile.budget,
          hostel: !!profile.hostel,
          language: profile.language,
          mentor_priority: profile.mentorPriority,
          onboarding_step: onboardingStep || 0,
          bookmarked_colleges: bookmarks || [],
          roadmap_progress: roadmapProgress || [],
          updated_at: new Date().toISOString()
        }], { onConflict: "email" })
        .select();
      if (error) {
        console.error("Supabase studentProfile.save error:", error.message);
        return null;
      }
      return data ? data[0] : null;
    }
  }
};
