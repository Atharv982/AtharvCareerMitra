/**
 * CareerMitra - UID-Scoped State Management & Storage
 */

const STORAGE_KEYS = {
  THEME: "careermitra_theme",
  GUEST_LANGUAGE: "careermitra_guest_language",
  USER_STATE_PREFIX: "careermitra_user_state_",
  LEGACY_KEYS: [
    "careermitra_profile",
    "careermitra_bookings",
    "careermitra_bookmarks",
    "careermitra_messages",
    "careermitra_auth_user",
    "careermitra_onboarding_step",
    "careermitra_roadmap_progress"
  ]
};

function computeInitials(name, email) {
  const source = String(name || "").trim();
  if (source) {
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }
  const emailSource = String(email || "").trim();
  return emailSource ? emailSource[0].toUpperCase() : "U";
}

class StateManager {
  constructor() {
    this.listeners = new Set();

    // Remove legacy un-scoped demo storage so stale "Shreay" data can never leak.
    this.purgeLegacyStorage();

    this.guestLanguage = this.load(STORAGE_KEYS.GUEST_LANGUAGE, "English");
    this.theme = this.load(STORAGE_KEYS.THEME, "light");

    // Auth always starts in "loading" until Supabase resolves the active session.
    this.auth = {
      status: "loading",
      isLoggedIn: false,
      mfaRequired: false,
      user: null
    };

    this.resetUserDataInMemory();
    this.applyTheme();
  }

  purgeLegacyStorage() {
    try {
      STORAGE_KEYS.LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
    } catch {
      // Ignore storage access errors
    }
  }

  getUserStorageKey(uid) {
    return uid ? `${STORAGE_KEYS.USER_STATE_PREFIX}${uid}` : null;
  }

  resetUserDataInMemory() {
    const baseProfile = {
      ...INITIAL_PROFILE,
      language: this.guestLanguage || "English",
      languages: [this.guestLanguage || "English", "Hindi", "English"].filter((l, i, a) => a.indexOf(l) === i),
      languageSource: this.guestLanguage ? "manual" : "state"
    };
    this.profile = this.normalizeProfile(baseProfile);
    this.bookings = [];
    this.bookmarks = [];
    this.messages = {};
    this.onboardingStep = 0;
    this.roadmapProgress = [];
  }

  persistCurrentUserData() {
    const uid = this.auth?.user?.uid;
    const key = this.getUserStorageKey(uid);
    if (!key) return;
    this.save(key, {
      profile: this.profile,
      bookings: this.bookings,
      bookmarks: this.bookmarks,
      messages: this.messages,
      onboardingStep: this.onboardingStep,
      roadmapProgress: this.roadmapProgress
    });
  }

  loadUserDataForUid(uid) {
    this.resetUserDataInMemory();
    const key = this.getUserStorageKey(uid);
    if (!key) return;
    const saved = this.load(key, null);
    if (!saved || typeof saved !== "object") return;

    if (saved.profile) this.profile = this.normalizeProfile(saved.profile);
    if (Array.isArray(saved.bookings)) this.bookings = saved.bookings;
    if (Array.isArray(saved.bookmarks)) this.bookmarks = saved.bookmarks;
    if (saved.messages && typeof saved.messages === "object") this.messages = saved.messages;
    if (typeof saved.onboardingStep === "number") this.onboardingStep = Math.max(0, Math.min(6, saved.onboardingStep));
    if (Array.isArray(saved.roadmapProgress)) this.roadmapProgress = saved.roadmapProgress;
  }

  normalizeProfile(profile) {
    const suggestedLanguage = inferRegionalLanguage(profile?.state, profile?.area);
    const supportedLanguages = LANGUAGE_OPTIONS.map(lang => lang.name);
    const legacyDefault = !profile?.languageSource && (!profile?.language || profile.language === "English");
    const savedLanguage = legacyDefault ? suggestedLanguage : (profile?.language || suggestedLanguage);
    const primaryLanguage = supportedLanguages.includes(savedLanguage) ? savedLanguage : suggestedLanguage;
    const languageList = Array.isArray(profile?.languages) && profile.languages.length
      ? profile.languages
      : [primaryLanguage, primaryLanguage === "Hindi" ? "English" : "Hindi"].filter((lang, idx, arr) => arr.indexOf(lang) === idx);
    const languages = languageList
      .filter(lang => supportedLanguages.includes(lang))
      .filter((lang, idx, arr) => arr.indexOf(lang) === idx);
    if (!languages.includes(primaryLanguage)) languages.unshift(primaryLanguage);

    return {
      ...INITIAL_PROFILE,
      ...profile,
      language: primaryLanguage,
      languages,
      languageSource: profile?.languageSource || (legacyDefault ? "state" : "manual")
    };
  }

  load(key, fallback) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  save(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify(changeType, payload) {
    this.listeners.forEach(cb => {
      try {
        cb(changeType, payload);
      } catch (err) {
        console.error("Listener error:", err);
      }
    });
  }

  // Profile Actions
  updateProfile(updates) {
    this.profile = { ...this.profile, ...updates };
    if (!this.auth.isLoggedIn && updates.language) {
      this.guestLanguage = updates.language;
      this.save(STORAGE_KEYS.GUEST_LANGUAGE, this.guestLanguage);
    }
    this.persistCurrentUserData();
    this.notify("profile", this.profile);
  }

  resetProfile() {
    this.profile = this.normalizeProfile({ ...INITIAL_PROFILE });
    this.persistCurrentUserData();
    this.notify("profile", this.profile);
  }

  // Onboarding Step
  setStep(step) {
    this.onboardingStep = Math.max(0, Math.min(6, step));
    this.persistCurrentUserData();
    this.notify("step", this.onboardingStep);
  }

  nextStep() {
    this.setStep(this.onboardingStep + 1);
  }

  prevStep() {
    this.setStep(this.onboardingStep - 1);
  }

  // Bookings
  addBooking(booking) {
    this.bookings.unshift(booking);
    this.persistCurrentUserData();
    this.notify("bookings", this.bookings);
  }

  // Roadmap progress
  toggleRoadmapStep(step) {
    if (this.roadmapProgress.includes(step)) {
      this.roadmapProgress = this.roadmapProgress.filter((s) => s !== step);
    } else {
      this.roadmapProgress = [...this.roadmapProgress, step];
    }
    this.persistCurrentUserData();
    this.notify("roadmapProgress", this.roadmapProgress);
  }

  // Messages
  sendMessage(mentorId, text) {
    if (!this.messages[mentorId]) {
      this.messages[mentorId] = [];
    }
    const userMsg = {
      sender: "user",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    this.messages[mentorId].push(userMsg);
    this.persistCurrentUserData();
    this.notify("messages", { mentorId, message: userMsg });

    setTimeout(() => {
      const mentor = MENTORS_DATA.find(m => m.id === mentorId);
      const reply = {
        sender: "mentor",
        text: this.generateMentorReply(mentor, text),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };
      this.messages[mentorId].push(reply);
      this.persistCurrentUserData();
      this.notify("messages", { mentorId, message: reply });
      window.dispatchEvent(new CustomEvent("mentor-reply", { detail: { mentorId, reply } }));
    }, 1200);
  }

  generateMentorReply(mentor, question) {
    const q = (question || "").toLowerCase();
    const expertise = mentor?.expertise?.[0] || "your branch";
    const name = mentor?.name || "your mentor";
    const location = mentor?.location || "your cluster";
    const price = mentor?.price || 199;
    const slot = mentor?.nextSlot || "the next available slot";
    const langs = (mentor?.languages || ["English"]).join(", ");
    const stream = this.profile?.stream || "your stream";
    const percentage = this.profile?.percentage;
    const budget = this.profile?.budget;

    if (/\b(hi|hello|hey|namaste|good (morning|evening|afternoon))\b/.test(q)) {
      return `Hi! I'm ${name}, happy to help with ${expertise} questions. What's on your mind — admissions, scholarships, placements, or something else?`;
    }
    if (/scholarship|mahadbt|pragati|grant|stipend|financial aid|freeship/.test(q)) {
      return `For financial aid, check the Opportunities page — MahaDBT and AICTE Pragati are the two most relevant for most students${percentage ? ` with a ${percentage}% aggregate` : ""}. I can also review your income category during our call to confirm what you qualify for.`;
    }
    if (/dse|lateral|cap round|preference|cutoff|admission|college shortlist/.test(q)) {
      return `On admissions: rank government autonomous colleges first in your CAP preference list, then DSE-friendly options. Based on your profile in ${stream}, I'd suggest we go through your exact preference order on a call so you don't waste a round.`;
    }
    if (/fee|cost|price|budget|afford|expensive|charge/.test(q)) {
      return `My sessions are ₹${price} for a focused 20-minute call — no hidden charges. If you mean college costs, we can map tuition + living expenses against your budget${budget ? ` of ₹${budget.toLocaleString("en-IN")}` : ""} during the session.`;
    }
    if (/placement|job|salary|ctc|package|career|company|interview/.test(q)) {
      return `Placement CTCs in ${expertise} typically range 4-10 LPA for fresh graduates from the colleges I mentor students into, more with strong internships. Happy to review your resume and mock-interview you before placement season.`;
    }
    if (/hostel|pg|accommodation|stay|rent|room/.test(q)) {
      return `For accommodation near ${location}, check the Colleges page — most listings include verified nearby PGs and hostels with rent and distance. I can also point you to ones I've personally seen while at college there.`;
    }
    if (/language|marathi|hindi|english|vernacular/.test(q)) {
      return `I can guide you in ${langs} — whichever you're most comfortable with. Just let me know your preference before we book the call.`;
    }
    if (/slot|time|available|book|schedule|when|call/.test(q)) {
      return `My next available slot is ${slot}. You can lock it in from the "Book Call" button on my profile — I'll send discussion points to prepare beforehand.`;
    }
    if (/who are you|about you|experience|background/.test(q)) {
      return `${mentor?.bio || `I'm a verified mentor specializing in ${expertise}.`} Let me know what specifically you'd like help with.`;
    }

    return `Good question about "${question.length > 60 ? question.slice(0, 60) + "..." : question}" — that's exactly the kind of thing worth covering on a proper call. I specialize in ${expertise}, so let's book a session and go through it in detail.`;
  }

  // Bookmarks
  toggleBookmark(collegeId) {
    if (this.bookmarks.includes(collegeId)) {
      this.bookmarks = this.bookmarks.filter(id => id !== collegeId);
    } else {
      this.bookmarks.push(collegeId);
    }
    this.persistCurrentUserData();
    this.notify("bookmarks", this.bookmarks);
    return this.bookmarks.includes(collegeId);
  }

  isBookmarked(collegeId) {
    return this.bookmarks.includes(collegeId);
  }

  // Auth State Management (Single Source of Truth: Supabase Session + UID)
  setAuthLoading() {
    this.auth = {
      status: "loading",
      isLoggedIn: false,
      mfaRequired: false,
      user: null
    };
    this.notify("auth", this.auth);
  }

  syncFromSupabaseSession(session, dbProfile = null, mfaInfo = null, dbBookings = null, resolvedRole = null) {
    if (!session?.user) {
      this.clearSession();
      return;
    }

    const u = session.user;
    const meta = u.user_metadata || {};
    const provider = u.app_metadata?.provider || "email";
    const prevUid = this.auth?.user?.uid;

    // Switch UID-scoped workspace cleanly when a different user signs in
    if (prevUid !== u.id) {
      this.loadUserDataForUid(u.id);
    }

    // Hydrate profile from database record if available
    if (dbProfile) {
      const mergedProfile = {
        ...this.profile,
        ...(dbProfile.qualification ? { qualification: dbProfile.qualification } : {}),
        ...(dbProfile.stream ? { stream: dbProfile.stream } : {}),
        ...(dbProfile.percentage !== null && dbProfile.percentage !== undefined ? { percentage: Number(dbProfile.percentage) } : {}),
        ...(dbProfile.state ? { state: dbProfile.state } : {}),
        ...(Array.isArray(dbProfile.exams) && dbProfile.exams.length ? { exams: dbProfile.exams } : {}),
        ...(dbProfile.assessment ? { assessment: dbProfile.assessment } : {}),
        ...(Array.isArray(dbProfile.interests) && dbProfile.interests.length ? { interests: dbProfile.interests } : {}),
        ...(dbProfile.skills && Object.keys(dbProfile.skills).length ? { skills: dbProfile.skills } : {}),
        ...(dbProfile.geo_mode ? { geoMode: dbProfile.geo_mode } : {}),
        ...(dbProfile.area ? { area: dbProfile.area } : {}),
        ...(dbProfile.radius ? { radius: dbProfile.radius } : {}),
        ...(dbProfile.budget !== null && dbProfile.budget !== undefined ? { budget: Number(dbProfile.budget) } : {}),
        ...(dbProfile.hostel !== null && dbProfile.hostel !== undefined ? { hostel: !!dbProfile.hostel } : {}),
        ...(dbProfile.language ? { language: dbProfile.language, languageSource: "manual" } : {}),
        ...(dbProfile.mentor_priority ? { mentorPriority: dbProfile.mentor_priority } : {})
      };
      this.profile = this.normalizeProfile(mergedProfile);
      if (typeof dbProfile.onboarding_step === "number") {
        this.onboardingStep = Math.max(0, Math.min(6, dbProfile.onboarding_step));
      }
      if (Array.isArray(dbProfile.bookmarked_colleges)) {
        this.bookmarks = dbProfile.bookmarked_colleges;
      }
      if (Array.isArray(dbProfile.roadmap_progress)) {
        this.roadmapProgress = dbProfile.roadmap_progress;
      }
    }

    if (Array.isArray(dbBookings) && dbBookings.length) {
      const existingIds = new Set(this.bookings.map(b => b.id));
      const merged = [...dbBookings, ...this.bookings.filter(b => !existingIds.has(b.id))];
      this.bookings = merged;
    }

    const rawName = dbProfile?.name || meta.full_name || meta.name || [meta.given_name, meta.family_name].filter(Boolean).join(" ") || "";
    const email = u.email || dbProfile?.email || "";
    const displayName = rawName.trim() || (email ? email.split("@")[0] : "User");
    const rawRole = dbProfile?.role || meta.role || resolvedRole || "Student";
    const role = rawRole === "Mentor" || rawRole === "mentor" ? "Mentor" : "Student";
    const avatarUrl = meta.avatar_url || meta.picture || dbProfile?.avatar_url || "";
    const loginMethod = provider === "google" ? "Google" : "Email & Password";

    const mfaRequired = !!mfaInfo?.requiresChallenge;

    this.auth = {
      status: mfaRequired ? "mfa_pending" : "authenticated",
      isLoggedIn: !mfaRequired,
      mfaRequired,
      user: {
        uid: u.id,
        name: displayName,
        email,
        role,
        avatar: computeInitials(displayName, email),
        avatarUrl,
        mfaEnabled: !!mfaInfo?.enabled,
        mfaFactorId: mfaInfo?.factorId || null,
        loginMethod
      }
    };

    this.persistCurrentUserData();
    this.notify("auth", this.auth);
  }

  updateUserProfileMeta({ name, role, avatarUrl }) {
    if (!this.auth.user) return;
    const nextName = name ? String(name).trim() : this.auth.user.name;
    const nextRole = role ? (role === "Mentor" ? "Mentor" : "Student") : this.auth.user.role;
    this.auth.user = {
      ...this.auth.user,
      name: nextName,
      role: nextRole,
      avatar: computeInitials(nextName, this.auth.user.email),
      ...(avatarUrl !== undefined ? { avatarUrl } : {})
    };
    this.notify("auth", this.auth);
  }

  setMfaState({ enabled, factorId, requiresChallenge = false }) {
    if (!this.auth.user) return;
    this.auth.user = {
      ...this.auth.user,
      mfaEnabled: !!enabled,
      mfaFactorId: factorId || null
    };
    this.auth.mfaRequired = !!requiresChallenge;
    this.auth.isLoggedIn = !requiresChallenge;
    this.auth.status = requiresChallenge ? "mfa_pending" : "authenticated";
    this.notify("auth", this.auth);
  }

  clearSession() {
    this.auth = {
      status: "unauthenticated",
      isLoggedIn: false,
      mfaRequired: false,
      user: null
    };
    this.resetUserDataInMemory();
    this.purgeLegacyStorage();
    this.notify("auth", this.auth);
  }

  // Theme
  toggleTheme() {
    this.theme = this.theme === "light" ? "dark" : "light";
    this.save(STORAGE_KEYS.THEME, this.theme);
    this.applyTheme();
    this.notify("theme", this.theme);
  }

  applyTheme() {
    if (this.theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }
}

const AppState = new StateManager();
