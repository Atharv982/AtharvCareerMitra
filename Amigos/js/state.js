/**
 * CareerMitra - State Management & Storage
 */

const STORAGE_KEYS = {
  PROFILE: "careermitra_profile",
  BOOKINGS: "careermitra_bookings",
  BOOKMARKS: "careermitra_bookmarks",
  MESSAGES: "careermitra_messages",
  AUTH: "careermitra_auth_user",
  THEME: "careermitra_theme",
  ONBOARDING_STEP: "careermitra_onboarding_step",
  ROADMAP_PROGRESS: "careermitra_roadmap_progress"
};

class StateManager {
  constructor() {
    this.listeners = new Set();
    this.profile = this.normalizeProfile(this.load(STORAGE_KEYS.PROFILE, INITIAL_PROFILE));
    this.bookings = this.load(STORAGE_KEYS.BOOKINGS, [
      {
        id: "bkg-101",
        mentorId: "aarti-deshmukh",
        mentorName: "Aarti Deshmukh",
        date: "2026-09-04",
        slot: "Today, 7:30 PM",
        type: "20-Min Video Call (Google Meet)",
        topic: "DSE CAP preference filling advice for VJTI vs SPIT",
        status: "Confirmed",
        bookedAt: new Date().toISOString()
      }
    ]);
    this.bookmarks = this.load(STORAGE_KEYS.BOOKMARKS, ["vjti-mumbai", "coep-pune"]);
    this.messages = this.load(STORAGE_KEYS.MESSAGES, {
      "aarti-deshmukh": [
        { sender: "mentor", text: "Namaste! I saw you are looking at DSE admissions for Electronics. How can I help you?", time: "2:15 PM" }
      ],
      "rohan-kulkarni": [
        { sender: "mentor", text: "Hello! COEP Pune cutoffs are out for the first merit list. Let me know if you need branch advice!", time: "11:30 AM" }
      ]
    });
    this.auth = this.load(STORAGE_KEYS.AUTH, {
      isLoggedIn: true,
      user: {
        name: "Shreay",
        email: "shreay.student@careermitra.org",
        role: "Student",
        avatar: "S"
      }
    });
    this.theme = this.load(STORAGE_KEYS.THEME, "light");
    this.onboardingStep = this.load(STORAGE_KEYS.ONBOARDING_STEP, 0);
    this.roadmapProgress = this.load(STORAGE_KEYS.ROADMAP_PROGRESS, []);

    // Apply theme on initialization
    this.applyTheme();
  }

  normalizeProfile(profile) {
    const suggestedLanguage = inferRegionalLanguage(profile?.state, profile?.area);
    const supportedLanguages = LANGUAGE_OPTIONS.map(lang => lang.name);
    const legacyDefault = !profile?.languageSource && (!profile?.language || profile.language === "English");
    const savedLanguage = legacyDefault ? suggestedLanguage : (profile.language || suggestedLanguage);
    const primaryLanguage = supportedLanguages.includes(savedLanguage) ? savedLanguage : suggestedLanguage;
    const languageList = Array.isArray(profile.languages) && profile.languages.length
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
      console.warn("Storage load failed for", key, e);
      return fallback;
    }
  }

  save(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.warn("Storage save failed for", key, e);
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
    this.save(STORAGE_KEYS.PROFILE, this.profile);
    this.notify("profile", this.profile);
  }

  resetProfile() {
    this.profile = { ...INITIAL_PROFILE };
    this.save(STORAGE_KEYS.PROFILE, this.profile);
    this.notify("profile", this.profile);
  }

  // Onboarding Step
  setStep(step) {
    this.onboardingStep = Math.max(0, Math.min(6, step));
    this.save(STORAGE_KEYS.ONBOARDING_STEP, this.onboardingStep);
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
    this.save(STORAGE_KEYS.BOOKINGS, this.bookings);
    this.notify("bookings", this.bookings);
  }

  // Roadmap progress
  toggleRoadmapStep(step) {
    if (this.roadmapProgress.includes(step)) {
      this.roadmapProgress = this.roadmapProgress.filter((s) => s !== step);
    } else {
      this.roadmapProgress = [...this.roadmapProgress, step];
    }
    this.save(STORAGE_KEYS.ROADMAP_PROGRESS, this.roadmapProgress);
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
    this.save(STORAGE_KEYS.MESSAGES, this.messages);
    this.notify("messages", { mentorId, message: userMsg });

    // Simulate a mentor response, tailored to what was actually asked
    setTimeout(() => {
      const mentor = MENTORS_DATA.find(m => m.id === mentorId);
      const reply = {
        sender: "mentor",
        text: this.generateMentorReply(mentor, text),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };
      this.messages[mentorId].push(reply);
      this.save(STORAGE_KEYS.MESSAGES, this.messages);
      this.notify("messages", { mentorId, message: reply });
      window.dispatchEvent(new CustomEvent("mentor-reply", { detail: { mentorId, reply } }));
    }, 1200);
  }

  // Builds a mentor reply that actually addresses the question asked,
  // instead of picking a random unrelated line.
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
    this.save(STORAGE_KEYS.BOOKMARKS, this.bookmarks);
    this.notify("bookmarks", this.bookmarks);
    return this.bookmarks.includes(collegeId);
  }

  isBookmarked(collegeId) {
    return this.bookmarks.includes(collegeId);
  }

  // Auth
  login(email, role = "Student", name = "Shreay", mfaEnabled = false, method = "Email & Password") {
    this.auth = {
      isLoggedIn: true,
      user: {
        name: name || email.split("@")[0],
        email,
        role,
        avatar: (name || email)[0].toUpperCase(),
        mfaEnabled: !!mfaEnabled,
        loginMethod: method
      }
    };
    this.save(STORAGE_KEYS.AUTH, this.auth);
    this.notify("auth", this.auth);
  }

  updateUserName(name) {
    if (!this.auth.isLoggedIn || !this.auth.user || !name) return;
    this.auth.user.name = name;
    this.auth.user.avatar = name[0].toUpperCase();
    this.save(STORAGE_KEYS.AUTH, this.auth);
    this.notify("auth", this.auth);
  }

  toggleMfa() {
    if (!this.auth.isLoggedIn || !this.auth.user) return false;
    this.auth.user.mfaEnabled = !this.auth.user.mfaEnabled;
    this.save(STORAGE_KEYS.AUTH, this.auth);
    this.notify("auth", this.auth);
    return this.auth.user.mfaEnabled;
  }

  logout() {
    this.auth = {
      isLoggedIn: false,
      user: null
    };
    this.save(STORAGE_KEYS.AUTH, this.auth);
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
