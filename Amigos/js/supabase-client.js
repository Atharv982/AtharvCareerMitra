/**
 * CareerMitra - Supabase Auth & Database Client
 * ------------------------------------------------------------------
 * Wires CareerMitra to Supabase Auth (Email/Password, Google OAuth,
 * Password Recovery, TOTP 2FA) and Postgres tables (mentors,
 * opportunities, reviews, support_tickets, bookings, student_profiles).
 *
 * No passwords, tokens, or secrets are ever logged to the console.
 */

const SUPABASE_URL = "https://hcggwakvhbrnnegvvhxi.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Tw-0usPceBh4CdcARSjURw_JHxtoVtc";

let _supabaseClient = null;
try {
  if (window.supabase && typeof window.supabase.createClient === "function") {
    _supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
  }
} catch (err) {
  console.error("Supabase client failed to initialize.");
}

const OAUTH_INTENDED_ROLE_KEY = "careermitra_oauth_intended_role";
const OAUTH_PENDING_KEY = "careermitra_oauth_pending";

function isMissingColumnError(error, columnName) {
  const msg = String(error?.message || error?.details || "").toLowerCase();
  return msg.includes(columnName.toLowerCase()) && (msg.includes("column") || msg.includes("schema cache") || error?.code === "PGRST204" || error?.code === "42703");
}

function getRedirectBaseUrl() {
  return `${window.location.origin}${window.location.pathname}`;
}

const Auth = {
  isAvailable() {
    return !!_supabaseClient?.auth;
  },

  consumeIntendedRole() {
    try {
      const role = sessionStorage.getItem(OAUTH_INTENDED_ROLE_KEY);
      if (role) sessionStorage.removeItem(OAUTH_INTENDED_ROLE_KEY);
      return role;
    } catch {
      return null;
    }
  },

  consumeOAuthPending() {
    try {
      const pending = sessionStorage.getItem(OAUTH_PENDING_KEY) === "1";
      sessionStorage.removeItem(OAUTH_PENDING_KEY);
      return pending;
    } catch {
      return false;
    }
  },

  async signUp({ email, password, name, role = "Student" }) {
    if (!_supabaseClient) {
      return { data: null, error: new Error("Authentication service is unavailable.") };
    }
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanName = String(name || "").trim();
    const cleanRole = role === "Mentor" || role === "mentor" ? "Mentor" : "Student";

    return _supabaseClient.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: `${getRedirectBaseUrl()}#/signin`,
        data: {
          full_name: cleanName,
          name: cleanName,
          role: cleanRole
        }
      }
    });
  },

  async signInWithPassword({ email, password }) {
    if (!_supabaseClient) {
      return { data: null, error: new Error("Authentication service is unavailable.") };
    }
    return _supabaseClient.auth.signInWithPassword({
      email: String(email || "").trim().toLowerCase(),
      password
    });
  },

  async signInWithGoogle(role = "student") {
    if (!_supabaseClient) {
      return { data: null, error: new Error("Authentication service is unavailable.") };
    }
    const cleanRole = role === "Mentor" || role === "mentor" ? "Mentor" : "Student";

    // Pre-check whether Google provider is enabled on Supabase before leaving the page
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_ANON_KEY }
      });
      if (res.ok) {
        const settings = await res.json();
        if (settings?.external && settings.external.google === false) {
          return {
            data: null,
            error: new Error("Unsupported provider: provider is not enabled")
          };
        }
      }
    } catch {
      // If preflight fails due to transient network, let signInWithOAuth handle it
    }

    try {
      sessionStorage.setItem(OAUTH_INTENDED_ROLE_KEY, cleanRole);
      sessionStorage.setItem(OAUTH_PENDING_KEY, "1");
    } catch {
      // Ignore sessionStorage restrictions
    }

    return _supabaseClient.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: getRedirectBaseUrl(),
        queryParams: {
          access_type: "offline",
          prompt: "select_account"
        }
      }
    });
  },

  async resendConfirmation(email) {
    if (!_supabaseClient) {
      return { data: null, error: new Error("Authentication service is unavailable.") };
    }
    return _supabaseClient.auth.resend({
      type: "signup",
      email: String(email || "").trim().toLowerCase(),
      options: {
        emailRedirectTo: `${getRedirectBaseUrl()}#/signin`
      }
    });
  },

  async signOut() {
    if (!_supabaseClient) return { error: null };
    try {
      sessionStorage.removeItem(OAUTH_INTENDED_ROLE_KEY);
      sessionStorage.removeItem(OAUTH_PENDING_KEY);
    } catch {
      // Ignore
    }
    return _supabaseClient.auth.signOut({ scope: "local" });
  },

  async getSession() {
    if (!_supabaseClient) return { session: null, error: new Error("Auth unavailable") };
    const { data, error } = await _supabaseClient.auth.getSession();
    return { session: data?.session || null, error };
  },

  async getUser() {
    if (!_supabaseClient) return { user: null, error: new Error("Auth unavailable") };
    const { data, error } = await _supabaseClient.auth.getUser();
    return { user: data?.user || null, error };
  },

  onAuthStateChange(callback) {
    if (!_supabaseClient) return { data: { subscription: { unsubscribe() {} } } };
    return _supabaseClient.auth.onAuthStateChange(callback);
  },

  async resetPasswordForEmail(email) {
    if (!_supabaseClient) {
      return { data: null, error: new Error("Authentication service is unavailable.") };
    }
    return _supabaseClient.auth.resetPasswordForEmail(String(email || "").trim().toLowerCase(), {
      redirectTo: `${getRedirectBaseUrl()}#/reset-password`
    });
  },

  async updateUser(updates) {
    if (!_supabaseClient) {
      return { data: null, error: new Error("Authentication service is unavailable.") };
    }
    return _supabaseClient.auth.updateUser(updates);
  },

  mfa: {
    async listFactors() {
      if (!_supabaseClient?.auth?.mfa) return { data: { totp: [], all: [] }, error: null };
      return _supabaseClient.auth.mfa.listFactors();
    },

    async getAssuranceLevel() {
      if (!_supabaseClient?.auth?.mfa) return { data: null, error: null };
      return _supabaseClient.auth.mfa.getAuthenticatorAssuranceLevel();
    },

    async enrollTotp(friendlyName = "CareerMitra Authenticator") {
      if (!_supabaseClient?.auth?.mfa) {
        return { data: null, error: new Error("MFA is unavailable.") };
      }
      return _supabaseClient.auth.mfa.enroll({
        factorType: "totp",
        friendlyName
      });
    },

    async challengeAndVerify(factorId, code) {
      if (!_supabaseClient?.auth?.mfa) {
        return { data: null, error: new Error("MFA is unavailable.") };
      }
      const { data: challengeData, error: challengeErr } = await _supabaseClient.auth.mfa.challenge({ factorId });
      if (challengeErr) return { data: null, error: challengeErr };
      return _supabaseClient.auth.mfa.verify({
        factorId,
        challengeId: challengeData.id,
        code: String(code || "").trim()
      });
    },

    async unenroll(factorId) {
      if (!_supabaseClient?.auth?.mfa) {
        return { data: null, error: new Error("MFA is unavailable.") };
      }
      return _supabaseClient.auth.mfa.unenroll({ factorId });
    }
  }
};

const Backend = {
  isConnected() {
    return !!_supabaseClient;
  },

  reviews: {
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
    async listMine(userId) {
      if (!_supabaseClient || !userId) return [];
      const { data, error } = await _supabaseClient
        .from("bookings")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) {
        if (!isMissingColumnError(error, "user_id")) {
          console.error("Supabase bookings.listMine error:", error.message);
        }
        return [];
      }
      return (data || []).map((row) => ({
        id: row.id,
        mentorId: row.mentor_id,
        mentorName: row.mentor_name,
        date: row.created_at ? row.created_at.split("T")[0] : new Date().toISOString().split("T")[0],
        slot: row.slot,
        type: row.session_type,
        topic: row.topic,
        status: row.status || "Confirmed",
        bookedAt: row.created_at
      }));
    },

    async add(booking) {
      if (!_supabaseClient) return null;
      const basePayload = {
        mentor_id: booking.mentorId,
        mentor_name: booking.mentorName,
        slot: booking.slot,
        session_type: booking.type,
        topic: booking.topic,
        status: booking.status || "Confirmed"
      };
      const payload = booking.userId ? { ...basePayload, user_id: booking.userId } : basePayload;
      let { data, error } = await _supabaseClient
        .from("bookings")
        .insert([payload])
        .select();
      if (error && booking.userId && isMissingColumnError(error, "user_id")) {
        ({ data, error } = await _supabaseClient
          .from("bookings")
          .insert([basePayload])
          .select());
      }
      if (error) {
        console.error("Supabase bookings.add error:", error.message);
        return null;
      }
      return data ? data[0] : null;
    }
  },

  mentors: {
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
     * Fetch the authenticated user's profile row by UID (primary) or email (fallback).
     * Never returns another user's profile.
     */
    async getByUser({ userId, email }) {
      if (!_supabaseClient || !userId) return null;

      let { data, error } = await _supabaseClient
        .from("student_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error && isMissingColumnError(error, "user_id")) {
        if (!email) return null;
        ({ data, error } = await _supabaseClient
          .from("student_profiles")
          .select("*")
          .eq("email", String(email).trim().toLowerCase())
          .maybeSingle());
      } else if (!data && !error && email) {
        // Legacy row created by email prior to adding user_id: look up by email and claim UID if unowned.
        const legacy = await _supabaseClient
          .from("student_profiles")
          .select("*")
          .eq("email", String(email).trim().toLowerCase())
          .maybeSingle();
        if (!legacy.error && legacy.data && (!legacy.data.user_id || legacy.data.user_id === userId)) {
          data = legacy.data;
        }
      }

      if (error) {
        // RLS or missing table: fail softly so local UID-scoped state still works.
        return null;
      }
      return data || null;
    },

    /**
     * Ensures a database profile exists for the authenticated UID without creating duplicates.
     */
    async ensureForAuthUser({ userId, email, name, role, avatarUrl, loginMethod, profile }) {
      if (!_supabaseClient || !userId || !email) return null;
      const existing = await this.getByUser({ userId, email });
      if (existing) {
        // Backfill missing metadata (user_id, avatar_url, name) if needed.
        const needsBackfill =
          (!existing.user_id && userId) ||
          (!existing.avatar_url && avatarUrl) ||
          (!existing.name && name);
        if (needsBackfill) {
          const updated = await this.save({
            userId,
            email,
            name: existing.name || name,
            role: existing.role || role,
            avatarUrl: existing.avatar_url || avatarUrl,
            loginMethod: loginMethod || existing.login_method,
            profile: {
              ...profile,
              qualification: existing.qualification ?? profile.qualification,
              stream: existing.stream ?? profile.stream,
              percentage: existing.percentage !== null && existing.percentage !== undefined ? Number(existing.percentage) : profile.percentage,
              state: existing.state ?? profile.state,
              exams: existing.exams ?? profile.exams,
              assessment: existing.assessment ?? profile.assessment,
              interests: existing.interests ?? profile.interests,
              skills: existing.skills ?? profile.skills,
              geoMode: existing.geo_mode ?? profile.geoMode,
              area: existing.area ?? profile.area,
              radius: existing.radius ?? profile.radius,
              budget: existing.budget !== null && existing.budget !== undefined ? Number(existing.budget) : profile.budget,
              hostel: existing.hostel !== null && existing.hostel !== undefined ? !!existing.hostel : profile.hostel,
              language: existing.language ?? profile.language,
              mentorPriority: existing.mentor_priority ?? profile.mentorPriority
            },
            onboardingStep: existing.onboarding_step ?? 0,
            bookmarks: existing.bookmarked_colleges ?? [],
            roadmapProgress: existing.roadmap_progress ?? []
          });
          return updated || existing;
        }
        return existing;
      }

      return this.save({
        userId,
        email,
        name,
        role,
        avatarUrl,
        loginMethod,
        profile,
        onboardingStep: 0,
        bookmarks: [],
        roadmapProgress: []
      });
    },

    async save({ userId, email, name, role, avatarUrl, loginMethod, profile, onboardingStep, bookmarks, roadmapProgress }) {
      if (!_supabaseClient || !email) return null;

      const cleanEmail = String(email).trim().toLowerCase();
      const baseRow = {
        email: cleanEmail,
        name: name || null,
        qualification: profile?.qualification || null,
        stream: profile?.stream || null,
        percentage: profile?.percentage ?? null,
        state: profile?.state || null,
        exams: profile?.exams || [],
        assessment: profile?.assessment || null,
        interests: profile?.interests || [],
        skills: profile?.skills || {},
        geo_mode: profile?.geoMode || null,
        area: profile?.area || null,
        radius: profile?.radius || null,
        budget: profile?.budget ?? null,
        hostel: !!profile?.hostel,
        language: profile?.language || null,
        mentor_priority: profile?.mentorPriority || null,
        onboarding_step: onboardingStep || 0,
        bookmarked_colleges: bookmarks || [],
        roadmap_progress: roadmapProgress || [],
        updated_at: new Date().toISOString()
      };

      const fullRow = {
        ...baseRow,
        ...(userId ? { user_id: userId } : {}),
        ...(role ? { role: role === "Mentor" ? "Mentor" : "Student" } : {}),
        ...(avatarUrl !== undefined ? { avatar_url: avatarUrl || null } : {}),
        ...(loginMethod ? { login_method: loginMethod } : {})
      };

      let { data, error } = await _supabaseClient
        .from("student_profiles")
        .upsert([fullRow], { onConflict: userId ? "user_id" : "email" })
        .select();

      // Fallback if schema migration columns (user_id / role / avatar_url / login_method) are not yet applied in Supabase
      if (error && (
        isMissingColumnError(error, "user_id") ||
        isMissingColumnError(error, "role") ||
        isMissingColumnError(error, "avatar_url") ||
        isMissingColumnError(error, "login_method")
      )) {
        ({ data, error } = await _supabaseClient
          .from("student_profiles")
          .upsert([baseRow], { onConflict: "email" })
          .select());
      }

      if (error) {
        console.error("Supabase studentProfile.save error:", error.message);
        return null;
      }
      return data ? data[0] : null;
    }
  }
};
