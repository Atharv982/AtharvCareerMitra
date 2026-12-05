/**
 * CareerMitra - Main Application & Controller
 */

const PROTECTED_ROUTES = new Set(["#/dashboard", "#/career-profile", "#/my-profile", "#/onboarding"]);

const App = {
  activeCollegeTab: "map",
  activeLivingExpense: 8500,
  collegeAreaFilter: "All Clusters",
  collegeSearchQuery: "",
  collegePathwayFilter: "All Pathways",
  collegeBudgetFilter: 600000,
  collegeSortBy: "placement",
  loginRole: "student",
  authStep: "login",
  authNotice: null,
  authBusy: false,
  postLoginHash: null,
  mfaEnrollData: null,
  isPasswordRecoveryMode: false,

  init() {
    // Initial listeners
    window.addEventListener("hashchange", () => this.handleRoute());
    AppState.subscribe((type, data) => this.handleStateChange(type, data));

    // Global Click Handler for theme toggle & dropdown dismissal
    document.addEventListener("click", (e) => {
      if (e.target.closest("#theme-toggle-btn")) {
        AppState.toggleTheme();
        UI.toast(`Switched to ${AppState.theme} mode`, "info");
      }

      // Close any open nav dropdown when clicking outside of it
      document.querySelectorAll(".nav-dropdown.open").forEach((dd) => {
        if (!dd.contains(e.target)) dd.classList.remove("open");
      });
    });

    // Render initial shell immediately (auth starts in "loading" state — never a hardcoded default user)
    this.handleRoute();

    // Wire up Supabase Auth session listener & resolve initial session
    this.initAuth();

    // Quietly hydrate mentors/opportunities from Supabase, if connected.
    this.hydrateFromBackend();
  },

  async initAuth() {
    if (!Auth.isAvailable()) {
      AppState.clearSession();
      this.handleRoute();
      return;
    }

    Auth.onAuthStateChange(async (event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        this.isPasswordRecoveryMode = true;
        this.authStep = "reset";
        this.authNotice = { type: "info", message: "Enter your new password below to complete your reset." };
        if (session) {
          await this.hydrateAuthSession(session, event);
        }
        window.location.hash = "#/reset-password";
        this.handleRoute();
        return;
      }

      if (event === "SIGNED_OUT") {
        this.isPasswordRecoveryMode = false;
        this.mfaEnrollData = null;
        AppState.clearSession();
        this.handleRoute();
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        await this.hydrateAuthSession(session, event);
        this.handleRoute();
      }
    });

    await this.resolveInitialSession();
  },

  parseOAuthCallbackParams() {
    const searchParams = new URLSearchParams(window.location.search || "");
    const rawHash = window.location.hash || "";
    const hashQuery = rawHash.startsWith("#error=") || rawHash.startsWith("#access_token=")
      ? rawHash.slice(1)
      : "";
    const hashParams = new URLSearchParams(hashQuery);

    const error = searchParams.get("error") || hashParams.get("error");
    const errorCode = searchParams.get("error_code") || hashParams.get("error_code");
    const errorDescription = searchParams.get("error_description") || hashParams.get("error_description");
    const hasCode = searchParams.has("code");
    const hasAccessToken = hashParams.has("access_token");

    return { error, errorCode, errorDescription, hasCode, hasAccessToken };
  },

  cleanOAuthUrlParams(targetHash = null) {
    try {
      const nextHash = targetHash || window.location.hash || "#/";
      if (window.location.search || nextHash !== window.location.hash) {
        window.history.replaceState(null, "", `${window.location.pathname}${nextHash}`);
      }
    } catch {
      if (targetHash) window.location.hash = targetHash;
    }
  },

  async resolveInitialSession() {
    try {
      const cb = this.parseOAuthCallbackParams();
      if (cb.error) {
        Auth.consumeIntendedRole();
        Auth.consumeOAuthPending();
        const isCancelled = cb.error === "access_denied" || /cancel|denied/i.test(cb.errorDescription || "");
        this.authNotice = {
          type: "error",
          message: isCancelled
            ? "Google sign-in was cancelled. Please try again or sign in with Email & Password."
            : (cb.errorDescription || "Google authentication failed. Please try again.")
        };
        AppState.clearSession();
        this.authStep = "login";
        this.cleanOAuthUrlParams("#/signin");
        this.handleRoute();
        return;
      }

      const { session, error } = await Auth.getSession();
      if (error || !session) {
        if (error) await Auth.signOut();
        const wasOAuthPending = Auth.consumeOAuthPending();
        if (wasOAuthPending && !this.authNotice) {
          this.authNotice = {
            type: "error",
            message: "Google sign-in did not complete. Please try again."
          };
        }
        AppState.clearSession();
        if (cb.hasCode || cb.hasAccessToken) {
          this.cleanOAuthUrlParams("#/signin");
        }
        this.handleRoute();
        return;
      }

      // Verify user token is still valid server-side (handles revoked/expired sessions gracefully)
      const { user, error: userErr } = await Auth.getUser();
      if (userErr || !user) {
        await Auth.signOut();
        AppState.clearSession();
        this.authNotice = { type: "info", message: "Your previous session expired. Please sign in again." };
        this.handleRoute();
        return;
      }

      await this.hydrateAuthSession(session, cb.hasCode || cb.hasAccessToken ? "SIGNED_IN" : "INITIAL_SESSION");
      if (cb.hasCode || cb.hasAccessToken) {
        this.cleanOAuthUrlParams(window.location.hash || "#/dashboard");
      }
      this.handleRoute();
    } catch {
      AppState.clearSession();
      this.handleRoute();
    }
  },

  async hydrateAuthSession(session, event = "INITIAL_SESSION") {
    if (!session?.user) {
      AppState.clearSession();
      return;
    }

    const u = session.user;
    const meta = u.user_metadata || {};
    const provider = u.app_metadata?.provider || "email";
    const loginMethod = provider === "google" ? "Google" : "Email & Password";
    const rawName = meta.full_name || meta.name || [meta.given_name, meta.family_name].filter(Boolean).join(" ") || "";
    const email = u.email || "";
    const displayName = rawName.trim() || (email ? email.split("@")[0] : "User");
    const avatarUrl = meta.avatar_url || meta.picture || "";
    const intendedRole = Auth.consumeIntendedRole();
    const role = (meta.role || intendedRole || "Student") === "Mentor" ? "Mentor" : "Student";
    const wasOAuthPending = Auth.consumeOAuthPending();

    // Persist selected Student/Mentor role onto a brand-new OAuth user's metadata if not yet stored
    if (provider === "google" && !meta.role && intendedRole) {
      Auth.updateUser({ data: { role } }).catch(() => {});
    }

    // Check TOTP 2FA factors & assurance level
    let mfaInfo = { enabled: false, factorId: null, requiresChallenge: false };
    try {
      const [{ data: factorData }, { data: aalData }] = await Promise.all([
        Auth.mfa.listFactors(),
        Auth.mfa.getAssuranceLevel()
      ]);
      const verifiedTotp = (factorData?.totp || []).filter((f) => f.status === "verified");
      const requiresChallenge = Boolean(
        verifiedTotp.length > 0 &&
        aalData?.nextLevel === "aal2" &&
        aalData?.currentLevel !== "aal2"
      );
      mfaInfo = {
        enabled: verifiedTotp.length > 0,
        factorId: verifiedTotp[0]?.id || null,
        requiresChallenge
      };
    } catch {
      // MFA check unavailable — continue without blocking login
    }

    // Fetch or create user profile in database keyed by UID (never duplicating)
    let dbProfile = null;
    let dbBookings = [];
    try {
      [dbProfile, dbBookings] = await Promise.all([
        Backend.studentProfile.ensureForAuthUser({
          userId: u.id,
          email,
          name: displayName,
          role,
          avatarUrl,
          loginMethod,
          profile: AppState.profile
        }),
        Backend.bookings.listMine(u.id)
      ]);
    } catch {
      // Continue with auth session metadata + UID-scoped local cache
    }

    AppState.syncFromSupabaseSession(session, dbProfile, mfaInfo, dbBookings, role);

    if (mfaInfo.requiresChallenge) {
      this.authStep = "mfa";
      if ((window.location.hash || "#/") !== "#/signin") {
        window.location.hash = "#/signin";
      }
      return;
    }

    const currentHash = (window.location.hash || "#/").split("?")[0];
    const isAuthRoute = ["#/signin", "#/register", "#/signup", "#/auth-callback"].includes(currentHash) || currentHash.startsWith("#access_token=");

    if ((event === "SIGNED_IN" || wasOAuthPending) && !this.isPasswordRecoveryMode && (isAuthRoute || wasOAuthPending)) {
      const target = this.postLoginHash || (this.redirectToMfaSetup ? "#/my-profile" : "#/dashboard");
      this.postLoginHash = null;
      this.redirectToMfaSetup = false;
      this.authStep = "login";
      this.authNotice = null;
      window.location.hash = target;
    } else if (currentHash === "#/auth-callback" || currentHash.startsWith("#access_token=")) {
      window.location.hash = this.postLoginHash || "#/dashboard";
      this.postLoginHash = null;
    }
  },

  // Replaces the contents of MENTORS_DATA / OPPORTUNITIES_DATA in place
  // (same array, same reference) with whatever Supabase returns, so every
  // existing render function automatically picks up live backend data
  // without needing to know where it came from.
  async hydrateFromBackend() {
    if (!Backend.isConnected()) return;
    try {
      const [mentors, opportunities] = await Promise.all([
        Backend.mentors.list(),
        Backend.opportunities.list()
      ]);

      let changed = false;
      if (mentors.length) {
        MENTORS_DATA.length = 0;
        mentors.forEach((m) => MENTORS_DATA.push(enrichMentorLanguageSupport(m)));
        changed = true;
      }
      if (opportunities.length) {
        OPPORTUNITIES_DATA.length = 0;
        opportunities.forEach((o) => OPPORTUNITIES_DATA.push(o));
        changed = true;
      }

      // Re-render the current page so any already-drawn mentor/opportunity
      // cards refresh with the live data (e.g. someone loaded #/mentors
      // before the fetch finished).
      if (changed) this.handleRoute();
    } catch (err) {
      console.error("Failed to hydrate from Supabase, keeping built-in data:", err);
    }
  },

  handleStateChange(type, data) {
    // Re-render header if theme, bookmarks, or auth change
    if (["theme", "bookmarks", "auth", "profile"].includes(type)) {
      const headerContainer = document.getElementById("header-container");
      if (headerContainer) {
        headerContainer.innerHTML = UI.renderHeader();
      }
    }
  },

  handleRoute() {
    const rawHash = window.location.hash || "#/";
    const hash = rawHash.split("?")[0] || "#/";
    const appEl = document.getElementById("app");
    const headerContainer = document.getElementById("header-container");
    const footerContainer = document.getElementById("footer-container");

    if (headerContainer) headerContainer.innerHTML = UI.renderHeader();
    if (footerContainer) footerContainer.innerHTML = UI.renderFooter();

    window.scrollTo({ top: 0, behavior: "smooth" });

    // Handle Supabase OAuth/recovery hash redirects gracefully
    if (hash.startsWith("#access_token=") || hash.startsWith("#error=") || hash === "#/auth-callback") {
      if (AppState.auth.status === "loading") {
        this.renderAuthLoadingState(appEl, "Completing sign-in...");
        this.applyPageLanguage();
        return;
      }
      if (AppState.auth.isLoggedIn) {
        window.location.hash = this.postLoginHash || "#/dashboard";
        return;
      }
      window.location.hash = "#/signin";
      return;
    }

    // Protected route guard: never render user dashboards with loading/unauthenticated/default data
    if (PROTECTED_ROUTES.has(hash)) {
      if (AppState.auth.status === "loading") {
        this.renderAuthLoadingState(appEl, "Verifying your session...");
        this.applyPageLanguage();
        return;
      }
      if (AppState.auth.mfaRequired) {
        this.authStep = "mfa";
        window.location.hash = "#/signin";
        this.renderSignIn(appEl);
        this.applyPageLanguage();
        return;
      }
      if (!AppState.auth.isLoggedIn || !AppState.auth.user) {
        this.postLoginHash = hash;
        this.authStep = "login";
        this.authNotice = {
          type: "info",
          message: "Please sign in to access your private dashboard and profile."
        };
        window.location.hash = "#/signin";
        this.renderSignIn(appEl);
        this.applyPageLanguage();
        return;
      }
    }

    // Route dispatching
    if (hash === "#/" || hash === "") {
      this.renderHome(appEl);
    } else if (hash === "#/dashboard") {
      this.renderDashboard(appEl);
    } else if (hash === "#/onboarding") {
      this.renderOnboarding(appEl);
    } else if (hash === "#/career-profile") {
      this.renderCareerProfile(appEl);
    } else if (hash === "#/my-profile") {
      this.renderMyProfile(appEl);
    } else if (hash.startsWith("#/mentors")) {
      this.renderMentors(appEl);
    } else if (hash === "#/colleges") {
      this.renderColleges(appEl);
    } else if (hash.startsWith("#/colleges/")) {
      const collegeId = hash.replace("#/colleges/", "").split("?")[0];
      this.renderCollegeDetail(appEl, collegeId);
    } else if (hash === "#/opportunities") {
      this.renderOpportunities(appEl);
    } else if (hash === "#/roadmap") {
      this.renderRoadmap(appEl);
    } else if (hash === "#/signin") {
      this.renderSignIn(appEl);
    } else if (hash === "#/register" || hash === "#/signup") {
      this.authStep = "register";
      this.renderSignIn(appEl);
    } else if (hash === "#/forgot-password") {
      this.authStep = "forgot";
      this.renderSignIn(appEl);
    } else if (hash === "#/reset-password") {
      this.authStep = "reset";
      this.renderSignIn(appEl);
    } else if (hash === "#/about") {
      this.renderAbout(appEl);
    } else if (hash === "#/reviews") {
      window.location.hash = "#/";
      return;
    } else if (hash === "#/help") {
      this.renderHelp(appEl);
    } else if (hash === "#/customer-care") {
      this.renderCustomerCare(appEl);
    } else if (hash === "#/customer-support") {
      this.renderCustomerSupport(appEl);
    } else if (hash === "#/team") {
      window.location.hash = "#/about";
      return;
    } else {
      appEl.innerHTML = `
        <div class="container" style="padding: 5rem 0; text-align: center;">
          <h2 style="font-size: 2.5rem; margin-bottom: 1rem;">Page Not Found</h2>
          <p style="color: var(--muted-text); margin-bottom: 2rem;">The requested page could not be located.</p>
          <a href="#/" class="btn btn-primary">Return Home</a>
        </div>
      `;
    }

    this.applyPageLanguage();
  },

  renderAuthLoadingState(container, label = "Loading your account...") {
    container.innerHTML = `
      <div class="container" style="padding: 3rem 1.25rem;">
        <div class="card auth-loading-card" role="status" aria-live="polite">
          <div class="auth-spinner-lg" aria-hidden="true"></div>
          <h2 style="font-size: 1.35rem; margin-bottom: 0.4rem;">${UI.escapeHtml(label)}</h2>
          <p style="color: var(--muted-text); font-size: 0.9rem;">
            Retrieving your authenticated profile and preferences securely.
          </p>
        </div>
      </div>
    `;
  },

  renderDashboard(container) {
    const user = AppState.auth.user;
    if (!user) return;
    const p = AppState.profile;
    const stepsCompleted = Math.min(AppState.onboardingStep + 1, 7);
    const roadmapPct = Math.round(((AppState.roadmapProgress || []).length / ROADMAP_STEPS.length) * 100);
    const shortlisted = COLLEGES_DATA.filter((c) => AppState.bookmarks.includes(c.id));

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0;">
        <div class="card dashboard-hero-card">
          <div style="display: flex; align-items: center; gap: 1rem; min-width: 0;">
            ${UI.renderUserAvatar(user, 64)}
            <div style="min-width: 0;" translate="no">
              <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.25rem;">
                <span class="badge badge-emerald">${UI.escapeHtml(user.role)}</span>
                <span class="badge badge-outline">${UI.escapeHtml(user.loginMethod)}</span>
                ${user.mfaEnabled ? `<span class="badge badge-sky">${UI.icon("shield", 11)} 2FA Active</span>` : ""}
              </div>
              <h1 style="font-size: 1.75rem; margin: 0;">Welcome, ${UI.escapeHtml(user.name)}</h1>
              <p style="color: var(--muted-text); font-size: 0.88rem; margin-top: 0.15rem; overflow: hidden; text-overflow: ellipsis;">
                ${UI.escapeHtml(user.email)}
              </p>
            </div>
          </div>
          <div style="display: flex; gap: 0.65rem; flex-wrap: wrap;">
            <a href="#/career-profile" class="btn btn-outline btn-sm">${UI.icon("target", 15)} Career Profile</a>
            <a href="#/my-profile" class="btn btn-primary btn-sm">${UI.icon("user", 15)} Account &amp; Security</a>
          </div>
        </div>

        <div class="dashboard-kpi-grid">
          <div class="card">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase;">Profile Wizard</span>
            <div style="font-size: 1.75rem; font-weight: 800; color: var(--primary); font-family: var(--font-display); margin-top: 0.25rem;">${stepsCompleted}/7</div>
            <p style="font-size: 0.8rem; color: var(--muted-text); margin-top: 0.2rem;">Steps completed</p>
          </div>
          <div class="card">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase;">Shortlisted Colleges</span>
            <div style="font-size: 1.75rem; font-weight: 800; color: var(--primary); font-family: var(--font-display); margin-top: 0.25rem;">${shortlisted.length}</div>
            <p style="font-size: 0.8rem; color: var(--muted-text); margin-top: 0.2rem;">Saved to your account</p>
          </div>
          <div class="card">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase;">Scheduled Calls</span>
            <div style="font-size: 1.75rem; font-weight: 800; color: var(--primary); font-family: var(--font-display); margin-top: 0.25rem;">${AppState.bookings.length}</div>
            <p style="font-size: 0.8rem; color: var(--muted-text); margin-top: 0.2rem;">Mentor consultations</p>
          </div>
          <div class="card">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase;">Roadmap Progress</span>
            <div style="font-size: 1.75rem; font-weight: 800; color: var(--primary); font-family: var(--font-display); margin-top: 0.25rem;">${roadmapPct}%</div>
            <p style="font-size: 0.8rem; color: var(--muted-text); margin-top: 0.2rem;">Milestones checked</p>
          </div>
        </div>

        <div class="dashboard-main-grid">
          <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
              <h2 style="font-size: 1.2rem;">${user.role === "Mentor" ? "Mentor Workspace" : "Your Academic Snapshot"}</h2>
              <a href="#/onboarding" class="btn btn-outline btn-sm">Edit Wizard</a>
            </div>
            <div style="display: flex; flex-direction: column; gap: 0.65rem; font-size: 0.9rem;">
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Stream / Focus</span><strong>${UI.escapeHtml(p.stream)}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Target Cluster</span><strong>${UI.escapeHtml(p.area)}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Primary Language</span><strong>${UI.escapeHtml(p.language)}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Annual Budget</span><strong style="color: var(--primary);">₹${(p.budget || 0).toLocaleString("en-IN")}</strong></div>
            </div>
            <div style="margin-top: 1.25rem; display: flex; gap: 0.65rem; flex-wrap: wrap;">
              <a href="#/mentors" class="btn btn-primary btn-sm">${UI.icon("users", 15)} Browse Mentors</a>
              <a href="#/colleges" class="btn btn-outline btn-sm">${UI.icon("building", 15)} Explore Colleges</a>
              <a href="#/opportunities" class="btn btn-outline btn-sm">${UI.icon("award", 15)} Scholarships</a>
            </div>
          </div>

          <div class="card">
            <h2 style="font-size: 1.2rem; margin-bottom: 1rem;">Scheduled Mentor Calls</h2>
            ${AppState.bookings.length === 0 ? `
              <p style="color: var(--muted-text); font-size: 0.88rem; margin-bottom: 1rem;">No sessions booked for your account yet.</p>
              <a href="#/mentors" class="btn btn-outline btn-sm">Find a Mentor</a>
            ` : AppState.bookings.slice(0, 4).map((b) => `
              <div style="padding: 0.75rem; background: var(--soft); border-radius: var(--radius-sm); margin-bottom: 0.65rem;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <strong style="font-size: 0.9rem;">${UI.escapeHtml(b.mentorName)}</strong>
                  <span class="badge badge-emerald" style="font-size: 0.65rem;">${UI.escapeHtml(b.status)}</span>
                </div>
                <p style="font-size: 0.78rem; color: var(--muted-text); margin-top: 0.2rem;">${UI.escapeHtml(b.slot || "Scheduled")}</p>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  },

  applyPageLanguage() {
    if (typeof applyLanguageToPage === "function") {
      applyLanguageToPage(AppState.profile.language || "English");
    }
  },

  /* ========================================================================
     1. HOME PAGE
     ======================================================================== */

  // Works out the single most useful thing this student should do next,
  // so the homepage can show one clear direction instead of ten equal options.
  getNextStep() {
    const hasBookings = AppState.bookings.length > 0;
    const profileComplete = AppState.onboardingStep >= 6;
    const hasShortlist = AppState.bookmarks.length > 0;

    if (!profileComplete) {
      return {
        num: 1, total: 3,
        title: "Complete your student profile",
        desc: "Takes about 3 minutes and unlocks mentor matches ranked specifically for your marks, stream, and budget.",
        cta: "Continue Profile Wizard", href: "#/onboarding", icon: "target"
      };
    }
    if (!hasBookings) {
      return {
        num: 2, total: 3,
        title: "Book your first mentor session",
        desc: "Talk to a verified senior before you finalize any admission decision — sessions start at ₹149.",
        cta: "Browse Mentors", href: "#/mentors", icon: "users"
      };
    }
    if (!hasShortlist) {
      return {
        num: 3, total: 3,
        title: "Shortlist colleges & check scholarships",
        desc: "You've booked a mentor call — now compare ROI across colleges and see which grants you qualify for.",
        cta: "Compare Colleges", href: "#/colleges", icon: "building"
      };
    }
    return {
      num: 3, total: 3,
      title: "You're all set — track your progress",
      desc: "Review your scheduled calls and shortlisted colleges any time from your profile.",
      cta: "View Career Roadmap", href: "#/roadmap", icon: "map"
    };
  },

  renderNextStepBanner() {
    const s = this.getNextStep();
    return `
      <section style="padding: 0 0 0.5rem;">
        <div class="container">
          <div class="card next-step-card">
            <div class="next-step-icon">${UI.icon(s.icon, 26)}</div>
            <div style="flex: 1; min-width: 0;">
              <span style="font-size: 0.72rem; font-weight: 700; color: var(--primary); text-transform: uppercase; letter-spacing: 0.06em;">
                Your Next Step &bull; ${s.num} of ${s.total}
              </span>
              <h3 style="font-size: 1.15rem; margin: 0.2rem 0 0.3rem;">${s.title}</h3>
              <p style="color: var(--muted-text); font-size: 0.88rem; line-height: 1.5; margin: 0;">${s.desc}</p>
            </div>
            <a href="${s.href}" class="btn btn-primary" style="white-space: nowrap;">${s.cta} ${UI.icon("arrowRight", 16)}</a>
          </div>
        </div>
      </section>
    `;
  },

  renderHome(container) {
    const topMentors = MENTORS_DATA.slice(0, 3);

    container.innerHTML = `
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <div style="margin-bottom: 1.25rem;">
              <span class="badge badge-emerald" style="padding: 0.35rem 0.85rem; font-size: 0.8rem;">
                ${UI.icon("compass", 14)} Career Guidance Marketplace for Tier-2, 3 & Rural India
              </span>
            </div>

            <h1 class="hero-title">Find the right mentor before choosing the wrong path.</h1>

            <p class="hero-desc">
              CareerMitra ranks verified mentors by profile match, location, rating, or budget, then seamlessly connects you to degree admissions, DSE lateral entry, scholarships, and verified nearby living options.
            </p>

            <div style="display: flex; gap: 0.85rem; flex-wrap: wrap;">
              <a href="#/onboarding" class="btn btn-primary btn-lg">
                Complete Student Profile ${UI.icon("arrowRight", 18)}
              </a>
              <a href="#/mentors" class="btn btn-outline btn-lg">
                ${UI.icon("users", 18)} Browse Mentors
              </a>
            </div>

            <div class="stats-bar">
              <div class="stat-box">
                <div class="stat-value">120+</div>
                <div class="stat-label">Verified Mentors</div>
              </div>
              <div class="stat-box">
                <div class="stat-value">4.8 / 5</div>
                <div class="stat-label">Average Rating</div>
              </div>
              <div class="stat-box">
                <div class="stat-value">₹149</div>
                <div class="stat-label">Starting 1-on-1 Fee</div>
              </div>
            </div>
          </div>

          <!-- Hero Spotlight Card -->
          <div class="card hero-visual-card">
            <div class="hero-photo-strip" aria-label="CareerMitra student guidance photos">
              <div class="hero-photo" style="background-image: url('https://images.unsplash.com/photo-1523580846011-d3a5bc25702b?auto=format&fit=crop&w=900&q=75');">
                <span class="photo-caption">Students comparing real admission options</span>
              </div>
              <div class="hero-photo" style="background-image: url('https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=720&q=75');">
                <span class="photo-caption">Mentor calls, forms, scholarships, and ROI in one place</span>
              </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
              <div>
                <span style="font-size: 0.75rem; font-weight: 700; color: var(--primary); text-transform: uppercase; letter-spacing: 0.05em;">
                  Live Recommendation Engine
                </span>
                <h3 style="font-size: 1.2rem; margin-top: 0.2rem;">Matches for ${AppState.profile.stream}</h3>
              </div>
              <span class="badge badge-emerald">Sorted by Match</span>
            </div>

            <div style="display: flex; flex-direction: column; gap: 0.85rem;">
              ${topMentors.map((m, idx) => `
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.85rem; background-color: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md); box-shadow: var(--card-shadow);">
                  <div style="display: flex; align-items: center; gap: 0.85rem;">
                    <div class="avatar avatar-${m.accent}" style="width: 42px; height: 42px; font-size: 1rem;">${m.initials}</div>
                    <div>
                      <strong style="font-size: 0.95rem; display: block;">${m.name}</strong>
                      <span style="font-size: 0.8rem; color: var(--muted-text);">${m.title}</span>
                    </div>
                  </div>
                  <div style="text-align: right;">
                    <strong style="color: var(--primary); font-size: 1.05rem;">${m.match}%</strong>
                    <span style="display: block; font-size: 0.7rem; color: var(--muted-text);">match</span>
                  </div>
                </div>
              `).join('')}
            </div>

            <div style="margin-top: 1.25rem; text-align: center;">
              <a href="#/mentors" class="btn btn-primary" style="width: 100%;">
                View All Ranked Mentors (${MENTORS_DATA.length} Available)
              </a>
            </div>

            <div class="trust-row">
              <div class="trust-chip">
                <strong>Verified Seniors</strong>
                <span>Identity, branch, and college checked before listing.</span>
              </div>
              <div class="trust-chip">
                <strong>CAP + DSE Ready</strong>
                <span>Guidance for CET, JEE, and direct second-year paths.</span>
              </div>
              <div class="trust-chip">
                <strong>Budget Aware</strong>
                <span>Mentor fees, college ROI, and aid matched together.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Guided Next-Step Banner: tells the student exactly what to do next -->
      ${this.renderNextStepBanner()}

      <!-- Pathway Highlights Section -->
      <section class="section-showcase">
        <div class="container">
          <div style="text-align: center; max-width: 680px; margin: 0 auto 3rem;">
            <span class="badge badge-sky" style="margin-bottom: 0.5rem;">Connecting Every Step</span>
            <h2 style="font-size: 2.25rem; margin-bottom: 0.75rem;">One Unified Guidance Architecture</h2>
            <p style="color: var(--muted-text);">
              Traditional education platforms separate college cutoffs, scholarships, and accommodations. CareerMitra ties them directly to your personal academic route.
            </p>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem;">
            <div class="card feature-card" style="--feature-image: url('https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=70');">
              <div class="feature-icon">${UI.icon("users", 30)}</div>
              <h3 style="font-size: 1.25rem; margin-bottom: 0.5rem;">1. Mentor-First Decisions</h3>
              <p style="color: var(--muted-text); font-size: 0.9rem; line-height: 1.6;">
                Talk directly to seniors from VJTI, COEP, and SPIT who walked the exact same polytechnic or state admission path.
              </p>
              <p style="color: var(--primary); font-size: 0.82rem; font-weight: 700; margin-top: 1rem;">Best for: branch confusion, CAP option order, DSE doubts</p>
            </div>

            <div class="card feature-card" style="--feature-image: url('https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=900&q=70');">
              <div class="feature-icon" style="background: linear-gradient(135deg, var(--sky), var(--indigo));">${UI.icon("building", 30)}</div>
              <h3 style="font-size: 1.25rem; margin-bottom: 0.5rem;">2. Transparent Outcome & ROI</h3>
              <p style="color: var(--muted-text); font-size: 0.9rem; line-height: 1.6;">
                Calculate true Return on Education (tuition + local PG rent vs median placement CTC) with our real-time payback slider.
              </p>
              <p style="color: var(--sky); font-size: 0.82rem; font-weight: 700; margin-top: 1rem;">Compare: fees, median CTC, hostels, commute, top branches</p>
            </div>

            <div class="card feature-card" style="--feature-image: url('https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=900&q=70');">
              <div class="feature-icon" style="background: linear-gradient(135deg, var(--amber), var(--coral));">${UI.icon("award", 30)}</div>
              <h3 style="font-size: 1.25rem; margin-bottom: 0.5rem;">3. Scholarships & Aid</h3>
              <p style="color: var(--muted-text); font-size: 0.9rem; line-height: 1.6;">
                Get matched with AICTE Pragati, MahaDBT EBC 50% tuition freeships, and NATS apprenticeships tailored to your profile.
              </p>
              <p style="color: var(--amber); font-size: 0.82rem; font-weight: 700; margin-top: 1rem;">Includes: eligibility, grants, deadlines, official portals</p>
            </div>
          </div>
        </div>
      </section>
    `;
  },

  /* ========================================================================
     2. ONBOARDING 8-STEP PROFILE WIZARD
     ======================================================================== */
  /* ========================================================================
     2A. CAREER PROFILE (advanced read-only view of the onboarding data)
     ======================================================================== */
  renderCareerProfile(container) {
    const user = AppState.auth.user;
    if (!user) return;
    const p = AppState.profile;
    const skillEntries = Object.entries(p.skills || {});
    const stepsCompleted = Math.min(AppState.onboardingStep + 1, 7);

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0; max-width: 920px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 0.65rem;" translate="no">
              ${UI.renderUserAvatar(user, 32)}
              <div>
                <strong style="font-size: 0.9rem; display: block; line-height: 1.2;">${UI.escapeHtml(user.name)}</strong>
                <span style="font-size: 0.76rem; color: var(--muted-text);">${UI.escapeHtml(user.email)} &bull; ${UI.escapeHtml(user.role)}</span>
              </div>
            </div>
            <span class="badge badge-emerald" style="margin-bottom: 0.5rem;">${UI.icon("target", 14)} Career Profile</span>
            <h1 style="font-size: 2.1rem;">Your Academic &amp; Career Snapshot</h1>
            <p style="color: var(--muted-text); margin-top: 0.25rem;">Everything mentors and the matching engine use to rank colleges, mentors, and scholarships for you.</p>
          </div>
          <a href="#/onboarding" class="btn btn-primary btn-sm">${UI.icon("target", 15)} Edit in Wizard</a>
        </div>

        <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 2rem; background: var(--soft); padding: 0.85rem 1.1rem; border-radius: var(--radius-md);">
          <span style="font-size: 0.85rem; font-weight: 600;">Profile completeness</span>
          <div style="flex: 1; height: 8px; background: var(--border); border-radius: 9999px; overflow: hidden;">
            <div style="width: ${(stepsCompleted / 7) * 100}%; height: 100%; background: var(--primary-gradient);"></div>
          </div>
          <span style="font-size: 0.8rem; color: var(--primary); font-weight: 700;">${stepsCompleted}/7 steps</span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.5rem; margin-bottom: 1.5rem;">
          <div class="card">
            <h3 style="font-size: 1.05rem; margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.5rem;">${UI.icon("building", 17)} Academic Details</h3>
            <div style="display: flex; flex-direction: column; gap: 0.6rem; font-size: 0.87rem;">
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Qualification</span><strong>${p.qualification}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Stream</span><strong>${p.stream}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Aggregate</span><strong style="color: var(--primary);">${p.percentage}%</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">State</span><strong>${p.state}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Self-Assessment</span><strong>${p.assessment}</strong></div>
            </div>
            <div style="margin-top: 0.85rem; display: flex; gap: 0.4rem; flex-wrap: wrap;">
              ${(p.exams || []).map(e => `<span class="badge badge-sky">${e}</span>`).join("")}
            </div>
          </div>

          <div class="card">
            <h3 style="font-size: 1.05rem; margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.5rem;">${UI.icon("map", 17)} Location &amp; Budget</h3>
            <div style="display: flex; flex-direction: column; gap: 0.6rem; font-size: 0.87rem;">
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Preference</span><strong>${p.geoMode}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Cluster</span><strong>${p.area}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Commute Radius</span><strong>${p.radius}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Annual Budget</span><strong style="color: var(--primary);">₹${(p.budget || 0).toLocaleString("en-IN")}</strong></div>
              <div style="display: flex; justify-content: space-between;"><span style="color: var(--muted-text);">Needs Hostel?</span><strong>${p.hostel ? "Yes" : "No"}</strong></div>
              <div style="display: flex; justify-content: space-between; gap: 1rem;"><span style="color: var(--muted-text);">Primary Language</span><strong>${p.language}</strong></div>
              <div style="display: flex; justify-content: space-between; gap: 1rem;"><span style="color: var(--muted-text);">Also Comfortable</span><strong style="text-align: right;">${(p.languages || [p.language]).join(', ')}</strong></div>
            </div>
          </div>

          <div class="card">
            <h3 style="font-size: 1.05rem; margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.5rem;">${UI.icon("filter", 17)} Skill Self-Rating</h3>
            <div style="display: flex; flex-direction: column; gap: 0.65rem;">
              ${skillEntries.map(([skill, val]) => `
                <div>
                  <div style="display: flex; justify-content: space-between; font-size: 0.82rem; margin-bottom: 0.25rem;">
                    <span>${skill}</span><strong>${val}/10</strong>
                  </div>
                  <div style="width: 100%; height: 6px; background: var(--border); border-radius: 9999px; overflow: hidden;">
                    <div style="width: ${val * 10}%; height: 100%; background: var(--primary-gradient);"></div>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>

          <div class="card">
            <h3 style="font-size: 1.05rem; margin-bottom: 0.85rem; display: flex; align-items: center; gap: 0.5rem;">${UI.icon("star", 17)} Interests &amp; Matching Priority</h3>
            <div style="margin-bottom: 0.85rem;">
              <span style="font-size: 0.78rem; color: var(--muted-text); display: block; margin-bottom: 0.4rem;">Domains of interest</span>
              <div style="display: flex; gap: 0.4rem; flex-wrap: wrap;">
                ${(p.interests || []).map(i => `<span class="badge badge-emerald">${i}</span>`).join("")}
              </div>
            </div>
            <div style="background: var(--soft); padding: 0.7rem 0.85rem; border-radius: var(--radius-sm);">
              <span style="font-size: 0.75rem; color: var(--muted-text); display: block;">Mentor Ranking Priority</span>
              <strong style="font-size: 0.95rem; color: var(--primary);">${p.mentorPriority}</strong>
            </div>
          </div>
        </div>

        <div class="card" style="text-align: center; padding: 1.75rem;">
          <h3 style="font-size: 1.1rem; margin-bottom: 0.4rem;">This data powers your match scores</h3>
          <p style="color: var(--muted-text); font-size: 0.87rem; margin-bottom: 1rem;">Update it any time — mentor, college, and scholarship rankings recalculate instantly.</p>
          <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
            <a href="#/mentors" class="btn btn-outline btn-sm">View Matched Mentors</a>
            <a href="#/onboarding" class="btn btn-primary btn-sm">Edit Career Profile</a>
          </div>
        </div>
      </div>
    `;
  },

  /* ========================================================================
     2B. MY PROFILE (account details for the logged-in user)
     ======================================================================== */
  renderMyProfile(container) {
    const user = AppState.auth.user;
    if (!AppState.auth.isLoggedIn || !user) return;

    const enroll = this.mfaEnrollData;

    container.innerHTML = `
      <div class="container" style="padding: 3rem 0; display: flex; justify-content: center;">
        <div class="my-profile-card" style="max-width: 500px;">
          <div class="my-profile-header" translate="no">
            <div style="margin-bottom: 0.9rem;">
              ${UI.renderUserAvatar(user, 76, "my-profile-avatar")}
            </div>
            <strong class="my-profile-name">${UI.escapeHtml(user.name)}</strong>
            <span class="my-profile-email">${UI.escapeHtml(user.email)}</span>
            <div style="margin-top: 0.7rem; display: flex; gap: 0.4rem; justify-content: center; flex-wrap: wrap;">
              <span class="badge" style="background: rgba(255,255,255,0.2); color: #ffffff; border: 1px solid rgba(255,255,255,0.35);">${UI.escapeHtml(user.role)}</span>
              ${user.mfaEnabled
                ? `<span class="badge" style="background: rgba(255,255,255,0.2); color: #ffffff; border: 1px solid rgba(255,255,255,0.35);">${UI.icon("shield", 11)} 2FA On</span>`
                : `<span class="badge" style="background: rgba(255,255,255,0.12); color: rgba(255,255,255,0.9); border: 1px solid rgba(255,255,255,0.25);">2FA Off</span>`}
            </div>
            <span style="margin-top: 0.55rem; font-size: 0.7rem; opacity: 0.8; font-family: monospace;">
              UID: ${UI.escapeHtml(user.uid)}
            </span>
          </div>

          <div class="my-profile-actions">
            <div class="my-profile-action-row" style="cursor: default;">
              <span class="nav-dropdown-item-icon">${UI.icon("user", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <label for="profile-name-input" style="display: block; font-size: 0.88rem; font-weight: 700; margin-bottom: 0.45rem;">Full Name</label>
                <form onsubmit="event.preventDefault(); App.handleRenameProfile();" style="display: flex; gap: 0.5rem;">
                  <input type="text" id="profile-name-input" name="full_name" autocomplete="name" class="text-input" value="${UI.escapeHtml(user.name)}" style="font-size: 0.85rem; padding: 0.45rem 0.65rem;" required>
                  <button type="submit" class="btn btn-primary btn-sm" style="flex-shrink: 0;">Save</button>
                </form>
              </span>
            </div>

            <div class="my-profile-action-row" style="cursor: default; flex-direction: column; align-items: stretch;">
              <div style="display: flex; align-items: center; gap: 0.75rem;">
                <span class="nav-dropdown-item-icon">${UI.icon("shield", 17)}</span>
                <span style="flex: 1; min-width: 0;">
                  <strong style="display: block; font-size: 0.88rem;">Two-Factor Authentication (TOTP)</strong>
                  <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">
                    ${user.mfaEnabled ? "Authenticator app protection is active on this account." : "Protect password logins with an authenticator app (Google Authenticator / Authy)."}
                  </span>
                </span>
                <button type="button" class="btn btn-sm ${user.mfaEnabled ? 'btn-outline' : 'btn-primary'}" onclick="App.toggleMfaFromProfile()">
                  ${user.mfaEnabled ? "Disable" : "Set Up 2FA"}
                </button>
              </div>
              ${enroll ? `
                <div style="margin-top: 1rem; padding: 1rem; background: var(--soft); border-radius: var(--radius-md); text-align: center;">
                  <p style="font-size: 0.82rem; font-weight: 600; margin-bottom: 0.35rem;">Scan this QR code in your authenticator app</p>
                  ${enroll.qrCode ? `<div class="mfa-qr-box"><img src="${enroll.qrCode}" alt="2FA QR Code" width="160" height="160"></div>` : ""}
                  <p style="font-size: 0.72rem; color: var(--muted-text); word-break: break-all; margin-bottom: 0.75rem;">Secret: <code>${UI.escapeHtml(enroll.secret)}</code></p>
                  <form onsubmit="event.preventDefault(); App.confirmMfaEnrollment();" style="display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap;">
                    <input type="text" id="mfa-enroll-code" name="totp_code" inputmode="numeric" pattern="\\d{6}" maxlength="6" class="text-input" placeholder="6-digit code" style="max-width: 150px; text-align: center; font-weight: 700;" required>
                    <button type="submit" class="btn btn-primary btn-sm">Verify &amp; Enable</button>
                    <button type="button" class="btn btn-outline btn-sm" onclick="App.cancelMfaEnrollment()">Cancel</button>
                  </form>
                </div>
              ` : ""}
            </div>

            <a href="#/forgot-password" class="my-profile-action-row" onclick="App.authStep='forgot'; App.loginRole='${user.role === "Mentor" ? "mentor" : "student"}';">
              <span class="nav-dropdown-item-icon">${UI.icon("lock", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Password &amp; Recovery</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">Send a password reset email to ${UI.escapeHtml(user.email)}.</span>
              </span>
              <span style="color: var(--muted-text); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
            </a>

            <div class="my-profile-action-row" style="cursor: default;">
              <span class="nav-dropdown-item-icon">${UI.icon(user.loginMethod === "Google" ? "google" : "mail", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Login Method</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">Signed in with ${UI.escapeHtml(user.loginMethod || "Email & Password")}.</span>
              </span>
            </div>

            <a href="#/dashboard" class="my-profile-action-row">
              <span class="nav-dropdown-item-icon">${UI.icon("layoutDashboard", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Dashboard</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">View shortlisted colleges and scheduled mentor calls.</span>
              </span>
              <span style="color: var(--muted-text); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
            </a>

            <a href="#/career-profile" class="my-profile-action-row">
              <span class="nav-dropdown-item-icon">${UI.icon("target", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Career Profile</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">View your academic details, skills, and interests.</span>
              </span>
              <span style="color: var(--muted-text); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
            </a>

            <a href="#/signin" class="my-profile-action-row" onclick="App.handleSwitchAccount(); return false;">
              <span class="nav-dropdown-item-icon">${UI.icon("users", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Switch Account</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">Sign out and log in as a different student or mentor.</span>
              </span>
              <span style="color: var(--muted-text); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
            </a>

            <a href="#/signin" class="my-profile-action-row" onclick="App.handleLogout(); return false;" style="color: var(--rose);">
              <span class="nav-dropdown-item-icon" style="color: var(--rose);">${UI.icon("logOut", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Log Out</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">End your current session on this device.</span>
              </span>
            </a>
          </div>
        </div>
      </div>
    `;
  },

  async toggleMfaFromProfile() {
    const user = AppState.auth.user;
    if (!user) return;

    if (user.mfaEnabled && user.mfaFactorId) {
      const { error } = await Auth.mfa.unenroll(user.mfaFactorId);
      if (error) {
        UI.toast(error.message || "Could not disable 2FA.", "error");
        return;
      }
      this.mfaEnrollData = null;
      AppState.setMfaState({ enabled: false, factorId: null, requiresChallenge: false });
      UI.toast("Two-factor authentication disabled.", "success");
      this.renderMyProfile(document.getElementById("app"));
      return;
    }

    const { data, error } = await Auth.mfa.enrollTotp();
    if (error || !data) {
      UI.toast(error?.message || "Could not start 2FA setup. Check Supabase MFA settings.", "error");
      return;
    }
    this.mfaEnrollData = {
      factorId: data.id,
      qrCode: data.totp?.qr_code || "",
      secret: data.totp?.secret || ""
    };
    this.renderMyProfile(document.getElementById("app"));
  },

  async confirmMfaEnrollment() {
    if (!this.mfaEnrollData?.factorId) return;
    const code = document.getElementById("mfa-enroll-code")?.value.trim();
    if (!/^\d{6}$/.test(code || "")) {
      UI.toast("Enter the 6-digit code from your authenticator app.", "error");
      return;
    }
    const { error } = await Auth.mfa.challengeAndVerify(this.mfaEnrollData.factorId, code);
    if (error) {
      UI.toast(error.message || "Invalid verification code.", "error");
      return;
    }
    const factorId = this.mfaEnrollData.factorId;
    this.mfaEnrollData = null;
    AppState.setMfaState({ enabled: true, factorId, requiresChallenge: false });
    UI.toast("Two-factor authentication enabled!", "success");
    this.renderMyProfile(document.getElementById("app"));
  },

  async cancelMfaEnrollment() {
    if (this.mfaEnrollData?.factorId) {
      await Auth.mfa.unenroll(this.mfaEnrollData.factorId).catch(() => {});
    }
    this.mfaEnrollData = null;
    this.renderMyProfile(document.getElementById("app"));
  },

  async handleRenameProfile() {
    const input = document.getElementById("profile-name-input");
    const newName = input?.value.trim();
    if (!newName) {
      UI.toast("Name cannot be empty.", "error");
      return;
    }
    if (Auth.isAvailable()) {
      const { error } = await Auth.updateUser({ data: { full_name: newName, name: newName } });
      if (error) {
        UI.toast(error.message || "Could not update profile name.", "error");
        return;
      }
    }
    AppState.updateUserProfileMeta({ name: newName });
    UI.toast("Profile name updated!", "success");
    this.renderMyProfile(document.getElementById("app"));
    this.syncProfileToBackend();
  },

  renderOnboarding(container) {
    const step = AppState.onboardingStep;
    const profile = AppState.profile;

    const stepTitles = [
      "Academic Details & Exams",
      "Assessment Level",
      "Interests & Domains",
      "Skill Ratings",
      "Location & Budget",
      "Mentor Sorting Priority",
      "Preferred Language"
    ];

    const stepDescriptions = [
      "Add your branch, percentage, and entrance exams so mentors can provide realistic admission cutoff advice.",
      "Select your confidence level honestly. Mentors use this to calibrate your first consultation.",
      "Select domains and technologies you are genuinely enthusiastic about exploring.",
      "A quick self-assessment slider helps rank practical mentors with matching technical backgrounds.",
      "Tell us your preferred study cluster, commuting radius, and annual tuition budget.",
      "Choose what matters most to you right now for ranking verified mentors.",
      "Pick your primary language for 1-on-1 calls and advice notes."
    ];

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0;">
        <div style="margin-bottom: 2rem;">
          <span class="badge badge-emerald" style="margin-bottom: 0.5rem;">Interactive Assessment Wizard</span>
          <h1 style="font-size: 2.25rem;">Complete Your Career Profile</h1>
          <p style="color: var(--muted-text); margin-top: 0.25rem;">
            Step ${step + 1} of ${stepTitles.length}: <strong>${stepTitles[step]}</strong>
          </p>
          <div style="width: 100%; height: 8px; background-color: var(--border); border-radius: 9999px; margin-top: 1rem; overflow: hidden;">
            <div style="width: ${((step + 1) / stepTitles.length) * 100}%; height: 100%; background-color: var(--primary); transition: width 0.3s ease;"></div>
          </div>
        </div>

        <div class="wizard-layout">
          <!-- Step Navigation Sidebar -->
          <div class="card step-indicator" style="height: fit-content;">
            <h4 style="font-size: 0.95rem; margin-bottom: 0.75rem; color: var(--muted-text);">WIZARD PROGRESS</h4>
            ${stepTitles.map((t, idx) => `
              <div class="step-item ${idx === step ? 'active' : idx < step ? 'completed' : ''}" style="cursor: pointer;" onclick="AppState.setStep(${idx}); App.renderOnboarding(document.getElementById('app'));">
                <span class="step-num">${idx < step ? UI.icon("check", 14) : idx + 1}</span>
                <span>${t}</span>
              </div>
            `).join('')}
          </div>

          <!-- Step Form Body -->
          <div class="card" style="padding: 2rem;">
            <span class="badge badge-sky" style="margin-bottom: 0.75rem;">Step ${step + 1}</span>
            <h2 style="font-size: 1.5rem; margin-bottom: 0.4rem;">${stepTitles[step]}</h2>
            <p style="color: var(--muted-text); font-size: 0.9rem; margin-bottom: 1.5rem;">${stepDescriptions[step]}</p>

            <div id="step-content-area">
              ${this.getStepFormHTML(step, profile)}
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 2.5rem; border-top: 1px solid var(--border); padding-top: 1.5rem;">
              <button class="btn btn-outline" ${step === 0 ? 'disabled style="opacity: 0.4; cursor: not-allowed;"' : ''} onclick="AppState.prevStep(); App.renderOnboarding(document.getElementById('app'));">
                Back
              </button>

              <button class="btn btn-primary" onclick="App.handleNextOnboardingStep(${step});">
                ${step === stepTitles.length - 1 ? 'Save Profile & View Ranked Mentors' : 'Continue ' + UI.icon('arrowRight', 16)}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  getLanguageMeta(languageName) {
    return LANGUAGE_OPTIONS.find(lang => lang.name === languageName) || LANGUAGE_OPTIONS[0];
  },

  getSuggestedLanguage(profile = AppState.profile) {
    return inferRegionalLanguage(profile.state, profile.area);
  },

  handleStateInputChange(value) {
    const suggestedLanguage = inferRegionalLanguage(value, AppState.profile.area);
    AppState.updateProfile({
      state: value,
      language: suggestedLanguage,
      languages: Array.from(new Set([suggestedLanguage, "Hindi", "English"])),
      languageSource: "state"
    });
    const suggestionEl = document.getElementById("state-language-suggestion");
    if (suggestionEl) {
      const meta = this.getLanguageMeta(suggestedLanguage);
      suggestionEl.innerHTML = `Suggested for this location: <strong>${meta.name} (${meta.nativeName})</strong>`;
    }
    this.applyPageLanguage();
  },

  handleAreaChange(value) {
    const suggestedLanguage = inferRegionalLanguage(AppState.profile.state, value);
    AppState.updateProfile({
      area: value,
      language: suggestedLanguage,
      languages: Array.from(new Set([suggestedLanguage, "Hindi", "English"])),
      languageSource: "state"
    });
    this.renderOnboarding(document.getElementById("app"));
    this.applyPageLanguage();
  },

  setPrimaryLanguage(languageName) {
    const current = AppState.profile.languages || [];
    AppState.updateProfile({
      language: languageName,
      languages: Array.from(new Set([languageName, ...current])),
      languageSource: "manual"
    });
    UI.toast(`Primary guidance language set to ${languageName}.`, "success");
    if ((window.location.hash || "#/") === "#/onboarding") {
      this.renderOnboarding(document.getElementById("app"));
    } else {
      this.handleRoute();
    }
    this.applyPageLanguage();
  },

  toggleCommunicationLanguage(languageName) {
    const current = AppState.profile.languages || [AppState.profile.language];
    let next = current.includes(languageName)
      ? current.filter(lang => lang !== languageName)
      : [...current, languageName];

    if (!next.includes(AppState.profile.language)) {
      next = [AppState.profile.language, ...next];
    }

    AppState.updateProfile({
      languages: Array.from(new Set(next)),
      languageSource: "manual"
    });
    this.renderOnboarding(document.getElementById("app"));
    this.applyPageLanguage();
  },

  getStepFormHTML(step, profile) {
    if (step === 0) {
      return `
        <div style="display: flex; flex-direction: column; gap: 1.25rem;">
          <div>
            <label style="display: block; font-size: 0.875rem; font-weight: 600; margin-bottom: 0.4rem;">Stream / Branch</label>
            <input type="text" class="text-input" id="profile-stream" value="${profile.stream}" placeholder="e.g. Electronics and Telecommunication, Computer Tech">
          </div>

          <div>
            <label style="display: block; font-size: 0.875rem; font-weight: 600; margin-bottom: 0.4rem;">State Domicile</label>
            <input type="text" class="text-input" id="profile-state" value="${profile.state}" placeholder="e.g. Maharashtra, Rajasthan, Tamil Nadu" oninput="App.handleStateInputChange(this.value)">
            <p id="state-language-suggestion" style="font-size: 0.8rem; color: var(--muted-text); margin-top: 0.4rem;">
              Suggested for this location: <strong>${this.getLanguageMeta(this.getSuggestedLanguage(profile)).name} (${this.getLanguageMeta(this.getSuggestedLanguage(profile)).nativeName})</strong>
            </p>
          </div>

          <div class="range-control">
            <div class="range-header">
              <span>Aggregate Percentage / Score:</span>
              <strong id="percentage-val" style="color: var(--primary); font-size: 1.1rem;">${profile.percentage}%</strong>
            </div>
            <input type="range" min="50" max="100" value="${profile.percentage}" oninput="document.getElementById('percentage-val').innerText = this.value + '%'; AppState.updateProfile({ percentage: parseInt(this.value) });">
          </div>

          <div>
            <label style="display: block; font-size: 0.875rem; font-weight: 600; margin-bottom: 0.4rem;">Target Admission Exams (comma separated)</label>
            <input type="text" class="text-input" id="profile-exams" value="${profile.exams.join(', ')}">
          </div>
        </div>
      `;
    }

    if (step === 1) {
      const levels = [
        { key: "Beginner", desc: "Need step-by-step guidance on how college forms, cutoffs, and fees work." },
        { key: "Good", desc: "Know my branch interest and marks; need help shortlisting colleges and finding scholarships." },
        { key: "Advanced", desc: "Have shortlisted institutes; looking for senior advice on syllabus, professors, and placements." }
      ];
      return `
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          ${levels.map(lvl => `
            <div class="option-card ${profile.assessment === lvl.key ? 'selected' : ''}" onclick="AppState.updateProfile({ assessment: '${lvl.key}' }); App.renderOnboarding(document.getElementById('app'));">
              <strong style="font-size: 1.1rem; display: block; margin-bottom: 0.25rem;">${lvl.key}</strong>
              <p style="font-size: 0.85rem; color: var(--muted-text);">${lvl.desc}</p>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (step === 2) {
      const allInterests = ["Electronics", "Computers", "Defence", "AI & Machine Learning", "Robotics", "Civil & Infrastructure", "Renewable Energy", "Medical Technology"];
      return `
        <div class="option-grid">
          ${allInterests.map(interest => {
            const isSelected = profile.interests.includes(interest);
            return `
              <div class="option-card ${isSelected ? 'selected' : ''}" onclick="App.toggleInterest('${interest}')">
                <strong style="font-size: 0.95rem;">${interest}</strong>
                <span style="display: block; font-size: 0.75rem; margin-top: 0.25rem; color: var(--muted-text);">
                  ${isSelected ? '✓ Selected' : '+ Add interest'}
                </span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (step === 3) {
      const skills = Object.entries(profile.skills);
      return `
        <div style="display: flex; flex-direction: column; gap: 1.25rem;">
          ${skills.map(([skill, val]) => `
            <div class="range-control">
              <div class="range-header">
                <span>${skill}</span>
                <strong style="color: var(--primary);">${val} / 10</strong>
              </div>
              <input type="range" min="1" max="10" value="${val}" oninput="App.updateSkill('${skill}', parseInt(this.value));">
            </div>
          `).join('')}
        </div>
      `;
    }

    if (step === 4) {
      return `
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          <div>
            <label style="display: block; font-size: 0.875rem; font-weight: 600; margin-bottom: 0.4rem;">Target Geographic Cluster</label>
            <select class="text-input" onchange="App.handleAreaChange(this.value);">
              <option value="Pune Cluster" ${profile.area === 'Pune Cluster' ? 'selected' : ''}>Pune Cluster (COEP, PICT, Walchand)</option>
              <option value="Mumbai Cluster" ${profile.area === 'Mumbai Cluster' ? 'selected' : ''}>Mumbai Cluster (VJTI, SPIT, IITB)</option>
              <option value="Nashik Cluster" ${profile.area === 'Nashik Cluster' ? 'selected' : ''}>Nashik / North Maharashtra Cluster</option>
              <option value="Nagpur & Vidarbha" ${profile.area === 'Nagpur & Vidarbha' ? 'selected' : ''}>Nagpur / Vidarbha Cluster</option>
              <option value="Bengaluru Cluster" ${profile.area === 'Bengaluru Cluster' ? 'selected' : ''}>Bengaluru / Karnataka Cluster</option>
              <option value="Tamil Nadu Cluster" ${profile.area === 'Tamil Nadu Cluster' ? 'selected' : ''}>Tamil Nadu Cluster (Chennai / Trichy)</option>
              <option value="Gujarat Cluster" ${profile.area === 'Gujarat Cluster' ? 'selected' : ''}>Gujarat Cluster</option>
              <option value="Pan-India" ${profile.area === 'Pan-India' ? 'selected' : ''}>Pan-India (Open to any state)</option>
            </select>
            <p style="font-size: 0.8rem; color: var(--muted-text); margin-top: 0.4rem;">
              Language recommendation updates from your state and target cluster.
            </p>
          </div>

          <div class="range-control">
            <div class="range-header">
              <span>Annual College Tuition Budget:</span>
              <strong style="color: var(--primary); font-size: 1.15rem;">₹${profile.budget.toLocaleString('en-IN')} / year</strong>
            </div>
            <input type="range" min="30000" max="600000" step="10000" value="${profile.budget}" oninput="AppState.updateProfile({ budget: parseInt(this.value) }); App.renderOnboarding(document.getElementById('app'));">
            <span style="font-size: 0.75rem; color: var(--muted-text);">Adjust based on your family's annual college fee budget limit.</span>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <input type="checkbox" id="hostel-chk" style="width: 18px; height: 18px;" ${profile.hostel ? 'checked' : ''} onchange="AppState.updateProfile({ hostel: this.checked });">
            <label for="hostel-chk" style="font-size: 0.9rem; font-weight: 500;">I will require verified nearby hostel / PG accommodations</label>
          </div>
        </div>
      `;
    }

    if (step === 5) {
      const priorities = [
        { title: "Best Match", desc: "Balances marks, stream alignment, cluster proximity, and reviews." },
        { title: "Highest Rating", desc: "Top-rated verified senior mentors with 4.8+ star track records." },
        { title: "Nearest Location", desc: "Mentors from your chosen cluster for local college knowledge." },
        { title: "Lowest Price", desc: "Affordable 1-on-1 sessions starting from ₹149." }
      ];
      return `
        <div class="option-grid">
          ${priorities.map(p => `
            <div class="option-card ${profile.mentorPriority === p.title ? 'selected' : ''}" onclick="AppState.updateProfile({ mentorPriority: '${p.title}' }); App.renderOnboarding(document.getElementById('app'));">
              <strong style="font-size: 1.05rem; display: block; margin-bottom: 0.25rem;">${p.title}</strong>
              <p style="font-size: 0.85rem; color: var(--muted-text);">${p.desc}</p>
            </div>
          `).join('')}
        </div>
      `;
    }

    if (step === 6) {
      const suggestedLanguage = this.getSuggestedLanguage(profile);
      const suggestedMeta = this.getLanguageMeta(suggestedLanguage);
      const selectedLanguages = profile.languages || [profile.language || suggestedLanguage];
      return `
        <div style="display: flex; flex-direction: column; gap: 1.25rem;">
          <div class="card language-suggestion-card" style="box-shadow: none;">
            <span class="badge badge-emerald" style="margin-bottom: 0.65rem;">${UI.icon("map", 14)} Auto suggested from location</span>
            <h3 style="font-size: 1.25rem; margin-bottom: 0.35rem;">${suggestedMeta.name} (${suggestedMeta.nativeName})</h3>
            <p style="font-size: 0.88rem; color: var(--muted-text); line-height: 1.6;">
              Based on <strong>${profile.state || "your state"}</strong> and <strong>${profile.area || "your target cluster"}</strong>, CareerMitra recommends this as the primary guidance language so students and parents can understand counselling clearly.
            </p>
            <button type="button" class="btn btn-primary btn-sm" style="margin-top: 0.9rem;" onclick="App.setPrimaryLanguage('${suggestedMeta.name}')">
              Use ${suggestedMeta.name} as primary language
            </button>
          </div>

          <div>
            <h3 style="font-size: 1.05rem; margin-bottom: 0.35rem;">Choose Primary Guidance Language</h3>
            <p style="font-size: 0.85rem; color: var(--muted-text); margin-bottom: 0.85rem;">This is used first for mentor calls, parent counselling, and simplified advice notes.</p>
            <div class="language-grid">
              ${LANGUAGE_OPTIONS.map(lang => `
                <button type="button" class="language-card ${profile.language === lang.name ? 'selected' : ''}" onclick="App.setPrimaryLanguage('${lang.name}')">
                  <span>
                    <strong>${lang.name}</strong>
                    <em>${lang.nativeName}</em>
                  </span>
                  ${lang.name === suggestedLanguage ? '<span class="badge badge-emerald">Suggested</span>' : ''}
                </button>
              `).join('')}
            </div>
          </div>

          <div>
            <h3 style="font-size: 1.05rem; margin-bottom: 0.35rem;">Also Comfortable With</h3>
            <p style="font-size: 0.85rem; color: var(--muted-text); margin-bottom: 0.85rem;">Mentor matches can include any of these languages. Keep Hindi or English selected if you want more mentor options.</p>
            <div class="language-grid">
              ${LANGUAGE_OPTIONS.map(lang => {
                const checked = selectedLanguages.includes(lang.name);
                const locked = lang.name === profile.language;
                return `
                  <label class="language-check ${checked ? 'selected' : ''} ${locked ? 'locked' : ''}">
                    <input type="checkbox" ${checked ? 'checked' : ''} ${locked ? 'disabled' : ''} onchange="App.toggleCommunicationLanguage('${lang.name}')">
                    <span>
                      <strong>${lang.name} <em>${lang.nativeName}</em></strong>
                      <small>${locked ? 'Primary language, always included.' : lang.note}</small>
                    </span>
                  </label>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }
  },

  handleNextOnboardingStep(currentStep) {
    if (currentStep === 0) {
      const stream = document.getElementById("profile-stream")?.value;
      const state = document.getElementById("profile-state")?.value;
      const examsStr = document.getElementById("profile-exams")?.value;
      const exams = examsStr ? examsStr.split(",").map(s => s.trim()).filter(Boolean) : [];
      AppState.updateProfile({ stream, state, exams });
    }

    if (currentStep === 6) {
      UI.toast("Profile saved! Mentors ranked based on your credentials.", "success");
      this.syncProfileToBackend();
      window.location.hash = "#/mentors";
    } else {
      AppState.nextStep();
      this.renderOnboarding(document.getElementById("app"));
    }
  },

  // Backs up the authenticated user's onboarding profile, shortlist, and roadmap
  // progress to Supabase (student_profiles table), keyed by user_id (UID).
  syncProfileToBackend() {
    const user = AppState.auth.user;
    if (!Backend.isConnected() || !AppState.auth.isLoggedIn || !user?.uid || !user?.email) return;
    Backend.studentProfile.save({
      userId: user.uid,
      email: user.email,
      name: user.name,
      role: user.role,
      avatarUrl: user.avatarUrl,
      loginMethod: user.loginMethod,
      profile: AppState.profile,
      onboardingStep: AppState.onboardingStep,
      bookmarks: AppState.bookmarks,
      roadmapProgress: AppState.roadmapProgress
    }).catch(() => console.error("Failed to sync profile to Supabase."));
  },

  toggleInterest(interest) {
    const current = [...AppState.profile.interests];
    const index = current.indexOf(interest);
    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push(interest);
    }
    AppState.updateProfile({ interests: current });
    this.renderOnboarding(document.getElementById("app"));
  },

  updateSkill(skill, val) {
    const skills = { ...AppState.profile.skills, [skill]: val };
    AppState.updateProfile({ skills });
    this.renderOnboarding(document.getElementById("app"));
  },

  /* ========================================================================
     3. MENTORS MARKETPLACE
     ======================================================================== */
  renderMentors(container) {
    const profile = AppState.profile;
    const priority = profile.mentorPriority || "Best Match";
    const searchQuery = this.mentorSearchQuery || "";
    const selectedLanguages = profile.languages || [profile.language || "Hindi"];
    const primaryLanguage = profile.language || selectedLanguages[0] || "Hindi";

    // Filter & Sort mentors
    let list = MENTORS_DATA.map(m => enrichMentorLanguageSupport(m)).filter(m => {
      const searchTerms = [m.name, m.title, m.location, ...m.expertise, ...m.languages].join(" ").toLowerCase();
      return searchTerms.includes(searchQuery.toLowerCase());
    });

    if (priority === "Highest Rating") {
      list.sort((a, b) => b.rating - a.rating);
    } else if (priority === "Nearest Location") {
      list.sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (priority === "Lowest Price") {
      list.sort((a, b) => a.price - b.price);
    } else {
      // Best Match
      list.sort((a, b) => {
        const aPrimary = a.languages.includes(primaryLanguage) ? 10 : 0;
        const bPrimary = b.languages.includes(primaryLanguage) ? 10 : 0;
        const aAny = a.languages.some(lang => selectedLanguages.includes(lang)) ? 4 : 0;
        const bAny = b.languages.some(lang => selectedLanguages.includes(lang)) ? 4 : 0;
        return (b.match + bPrimary + bAny) - (a.match + aPrimary + aAny);
      });
    }

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem;">
          <div>
            <span class="badge badge-emerald" style="margin-bottom: 0.5rem;">Verified Marketplace</span>
            <h1 style="font-size: 2.25rem;">Available Mentors Ranked For You</h1>
            <p style="color: var(--muted-text); margin-top: 0.25rem;">
              Customized for <strong>${profile.stream}</strong>, near <strong>${profile.area}</strong>, with <strong>${primaryLanguage}</strong> guidance preferred.
            </p>
          </div>

          <div style="display: flex; gap: 0.5rem; align-items: center;">
            <a href="#/onboarding" class="btn btn-outline btn-sm">
              Edit Preferences
            </a>
          </div>
        </div>

        <!-- Filter & Search Bar -->
        <div class="card" style="padding: 1rem 1.25rem; margin-bottom: 2rem;">
          <div style="display: grid; grid-template-columns: 1fr auto; gap: 1rem; align-items: center;">
            <input type="text" class="text-input" placeholder="Search mentor by name, city, DSE, branch, or expertise..." value="${searchQuery}" oninput="App.mentorSearchQuery = this.value; App.renderMentors(document.getElementById('app'));">

            <div style="display: flex; align-items: center; gap: 0.5rem;">
              <span style="font-size: 0.85rem; font-weight: 600; color: var(--muted-text); white-space: nowrap;">Sort by:</span>
              <select class="text-input" style="padding: 0.55rem 0.85rem; font-size: 0.85rem; width: auto;" onchange="AppState.updateProfile({ mentorPriority: this.value }); App.renderMentors(document.getElementById('app'));">
                <option value="Best Match" ${priority === 'Best Match' ? 'selected' : ''}>Best Match %</option>
                <option value="Highest Rating" ${priority === 'Highest Rating' ? 'selected' : ''}>Highest Rating</option>
                <option value="Nearest Location" ${priority === 'Nearest Location' ? 'selected' : ''}>Nearest Location</option>
                <option value="Lowest Price" ${priority === 'Lowest Price' ? 'selected' : ''}>Lowest Price</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Mentors Grid & Sidebar Layout -->
        <div style="display: grid; grid-template-columns: 1fr 340px; gap: 2rem; align-items: start;">
          <div style="display: flex; flex-direction: column; gap: 1.25rem;">
            ${list.length === 0 ? `
              <div class="card" style="text-align: center; padding: 3rem;">
                <h3>No mentors found matching "${searchQuery}"</h3>
                <p style="color: var(--muted-text); margin-top: 0.5rem;">Try clearing your search keyword.</p>
                <button class="btn btn-primary" style="margin-top: 1rem;" onclick="App.mentorSearchQuery = ''; App.renderMentors(document.getElementById('app'));">Clear Search</button>
              </div>
            ` : list.map((m, idx) => UI.renderMentorCard(m, idx + 1)).join('')}
          </div>

          <!-- Sidebar Information -->
          <div style="display: flex; flex-direction: column; gap: 1.5rem;">
            <div class="card">
              <h3 style="font-size: 1.15rem; margin-bottom: 0.75rem;">What Happens in a Session?</h3>
              <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.85rem; font-size: 0.875rem;">
                <li style="display: flex; gap: 0.5rem; align-items: flex-start;">
                  <span style="color: var(--primary);">${UI.icon("check", 18)}</span>
                  <span><strong>1-on-1 Video or Call:</strong> Connect 20 mins privately to review your marks & admission forms.</span>
                </li>
                <li style="display: flex; gap: 0.5rem; align-items: flex-start;">
                  <span style="color: var(--primary);">${UI.icon("check", 18)}</span>
                  <span><strong>Cutoff & CAP Strategy:</strong> Get real seat-allotment stats from someone who cracked it.</span>
                </li>
                <li style="display: flex; gap: 0.5rem; align-items: flex-start;">
                  <span style="color: var(--primary);">${UI.icon("check", 18)}</span>
                  <span><strong>Actionable Plan:</strong> Receive a follow-up checklist of scholarships and hostel contacts.</span>
                </li>
              </ul>
            </div>

            <!-- Booked Sessions Widget -->
            <div class="card" style="border-left: 4px solid var(--primary);">
              <h3 style="font-size: 1.1rem; margin-bottom: 0.5rem;">Your Scheduled Calls</h3>
              ${AppState.bookings.length === 0 ? `
                <p style="font-size: 0.85rem; color: var(--muted-text);">No booked sessions yet. Pick a mentor on the left to schedule a call.</p>
              ` : AppState.bookings.map(b => `
                <div style="padding: 0.75rem; background-color: var(--soft); border-radius: var(--radius-sm); margin-top: 0.5rem;">
                  <div style="display: flex; justify-content: space-between; align-items: center;">
                    <strong style="font-size: 0.9rem;">${b.mentorName}</strong>
                    <span class="badge badge-emerald" style="font-size: 0.65rem;">${b.status}</span>
                  </div>
                  <p style="font-size: 0.8rem; color: var(--muted-text); margin-top: 0.2rem; display: flex; align-items: center; gap: 0.25rem;">${UI.icon("calendar", 13)} ${b.slot}</p>
                  <p style="font-size: 0.75rem; color: var(--foreground); margin-top: 0.25rem;">${b.topic}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  /* ========================================================================
     4. COLLEGES OUTCOMES & COMPARISON HUB
     ======================================================================== */
  renderColleges(container) {
    const profile = AppState.profile;
    const isDiploma = profile.qualification === "Polytechnic Diploma";
    const selectedCluster = this.collegeAreaFilter || "All Clusters";
    const searchQuery = (this.collegeSearchQuery || "").toLowerCase().trim();
    const selectedPathway = this.collegePathwayFilter || (isDiploma ? "Diploma Lateral Entry (DSE)" : "All Pathways");
    const budgetLimit = this.collegeBudgetFilter || 600000;
    const sortBy = this.collegeSortBy || "placement";

    // Cluster List with Dynamic Counts
    const clusters = [
      "All Clusters",
      "Pune Cluster",
      "Mumbai Cluster",
      "Sangli / Kolhapur",
      "Nashik & North Maharashtra",
      "Nagpur & Vidarbha",
      "Pan-India"
    ];

    const clusterCounts = {};
    clusters.forEach(c => {
      if (c === "All Clusters") {
        clusterCounts[c] = COLLEGES_DATA.length;
      } else {
        clusterCounts[c] = COLLEGES_DATA.filter(col => col.cluster === c).length;
      }
    });

    // Filter Colleges
    let list = COLLEGES_DATA.filter(col => {
      // Cluster filter
      if (selectedCluster !== "All Clusters" && col.cluster !== selectedCluster) {
        return false;
      }
      // Pathway filter
      if (selectedPathway === "Diploma Lateral Entry (DSE)" && !col.acceptsDiplomaLateral) {
        return false;
      }
      if (selectedPathway === "Regular 4-Year B.Tech" && col.route === "DSE") {
        return false;
      }
      // Budget filter
      if (col.fees > budgetLimit) {
        return false;
      }
      // Search query
      if (searchQuery) {
        const matchName = col.name.toLowerCase().includes(searchQuery);
        const matchShort = col.shortName.toLowerCase().includes(searchQuery);
        const matchCity = col.city.toLowerCase().includes(searchQuery);
        const matchCluster = col.cluster.toLowerCase().includes(searchQuery);
        const matchBranch = col.branches.some(b => b.branch.toLowerCase().includes(searchQuery));
        if (!matchName && !matchShort && !matchCity && !matchCluster && !matchBranch) {
          return false;
        }
      }
      return true;
    });

    // Sort Colleges
    if (sortBy === "placement") {
      list.sort((a, b) => b.median - a.median);
    } else if (sortBy === "fees") {
      list.sort((a, b) => a.fees - b.fees);
    } else if (sortBy === "overallAvg") {
      list.sort((a, b) => b.overallAvg - a.overallAvg);
    }

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0;">
        <!-- Header -->
        <div style="margin-bottom: 2rem;">
          <span class="badge badge-sky" style="margin-bottom: 0.5rem;">
            <span class="pulse-dot"></span> Verified Directory • ${COLLEGES_DATA.length} Campuses
          </span>
          <h1 style="font-size: 2.25rem;">Explore Colleges by Area & Compare Outcomes</h1>
          <p style="color: var(--muted-text); margin-top: 0.25rem;">
            Interactive Google Maps locations, real CTC packages, verified nearby student PGs, and direct DSE lateral entry compatibility.
          </p>
        </div>

        <!-- Area / Cluster Filter Tabs -->
        <div class="cluster-tabs-container">
          <div class="cluster-tabs">
            ${clusters.map(clusterName => `
              <button 
                class="cluster-pill ${selectedCluster === clusterName ? 'active' : ''}" 
                onclick="App.collegeAreaFilter = '${clusterName}'; App.renderColleges(document.getElementById('app'));">
                <span>${clusterName}</span>
                <span class="count-badge">${clusterCounts[clusterName]}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Filter & Search Controls Bar -->
        <div class="card" style="padding: 1.25rem; margin-bottom: 2rem;">
          <div style="display: grid; grid-template-columns: 1.5fr 1fr 1fr 1.2fr; gap: 1rem; align-items: center;">
            <!-- Search input -->
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase; margin-bottom: 0.35rem;">Search Colleges</label>
              <input type="text" class="text-input" placeholder="Search by name, city, branch..." value="${this.collegeSearchQuery || ''}" oninput="App.collegeSearchQuery = this.value; App.renderColleges(document.getElementById('app'));" style="padding: 0.6rem 0.85rem;">
            </div>

            <!-- Pathway dropdown -->
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase; margin-bottom: 0.35rem;">Admission Pathway</label>
              <select class="text-input" style="padding: 0.6rem 0.85rem;" onchange="App.collegePathwayFilter = this.value; App.renderColleges(document.getElementById('app'));">
                <option value="All Pathways" ${selectedPathway === 'All Pathways' ? 'selected' : ''}>All Pathways</option>
                <option value="Diploma Lateral Entry (DSE)" ${selectedPathway === 'Diploma Lateral Entry (DSE)' ? 'selected' : ''}>Diploma Lateral (DSE Only)</option>
                <option value="Regular 4-Year B.Tech" ${selectedPathway === 'Regular 4-Year B.Tech' ? 'selected' : ''}>Regular 4-Year B.Tech</option>
              </select>
            </div>

            <!-- Sort By dropdown -->
            <div>
              <label style="display: block; font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase; margin-bottom: 0.35rem;">Sort By</label>
              <select class="text-input" style="padding: 0.6rem 0.85rem;" onchange="App.collegeSortBy = this.value; App.renderColleges(document.getElementById('app'));">
                <option value="placement" ${sortBy === 'placement' ? 'selected' : ''}>Highest Median CTC</option>
                <option value="fees" ${sortBy === 'fees' ? 'selected' : ''}>Lowest Tuition Fees</option>
                <option value="overallAvg" ${sortBy === 'overallAvg' ? 'selected' : ''}>Overall Average Package</option>
              </select>
            </div>

            <!-- Tuition Fee Slider -->
            <div class="range-control" style="margin: 0;">
              <div class="range-header" style="margin-bottom: 0.3rem;">
                <span style="font-size: 0.75rem; font-weight: 700; color: var(--muted-text); text-transform: uppercase;">Max Annual Tuition</span>
                <strong style="color: var(--primary); font-size: 0.9rem;">₹${(budgetLimit / 1000).toFixed(0)}k</strong>
              </div>
              <input type="range" min="50000" max="600000" step="25000" value="${budgetLimit}" oninput="App.collegeBudgetFilter = parseInt(this.value); App.renderColleges(document.getElementById('app'));">
            </div>
          </div>
        </div>

        <!-- Results Counter & Reset -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
          <span style="font-size: 0.9rem; color: var(--muted-text);">
            Showing <strong>${list.length}</strong> ${list.length === 1 ? 'college' : 'colleges'} in <strong>${selectedCluster}</strong>
            ${searchQuery ? ` matching "<em>${searchQuery}</em>"` : ''}
          </span>
          ${(selectedCluster !== 'All Clusters' || searchQuery || budgetLimit < 600000 || selectedPathway !== 'All Pathways') ? `
            <button class="btn btn-outline btn-sm" onclick="App.collegeAreaFilter = 'All Clusters'; App.collegeSearchQuery = ''; App.collegeBudgetFilter = 600000; App.collegePathwayFilter = 'All Pathways'; App.renderColleges(document.getElementById('app'));">
              Reset Filters
            </button>
          ` : ''}
        </div>

        <!-- College Cards Grid -->
        ${list.length > 0 ? `
          <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 1.5rem;">
            ${list.map(col => UI.renderCollegeCard(col)).join('')}
          </div>
        ` : `
          <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
            <div class="feature-icon" style="margin: 0 auto 1rem; background: linear-gradient(135deg, var(--sky), var(--indigo));">${UI.icon("building", 30)}</div>
            <h3 style="font-size: 1.35rem; margin-bottom: 0.5rem;">No Colleges Match Your Current Filter</h3>
            <p style="color: var(--muted-text); margin-bottom: 1.5rem;">
              Try loosening the budget ceiling or selecting "All Clusters" to view colleges across Maharashtra.
            </p>
            <button class="btn btn-primary" onclick="App.collegeAreaFilter = 'All Clusters'; App.collegeSearchQuery = ''; App.collegeBudgetFilter = 600000; App.collegePathwayFilter = 'All Pathways'; App.renderColleges(document.getElementById('app'));">
              Reset All Filters
            </button>
          </div>
        `}
      </div>
    `;
  },

  /* ========================================================================
     5. COLLEGE DETAIL VIEW & ROI CALCULATOR WITH GOOGLE MAPS
     ======================================================================== */
  renderCollegeDetail(container, collegeId) {
    const college = COLLEGES_DATA.find(c => c.id === collegeId) || COLLEGES_DATA[0];
    const profile = AppState.profile;
    const isDiploma = profile.qualification === "Polytechnic Diploma";
    const monthlyLiving = this.activeLivingExpense || 8500;
    const yearlyLiving = monthlyLiving * 12;
    const totalYearlyCost = college.fees + yearlyLiving;
    const medianCTC = college.median * 100000;
    const paybackYears = (totalYearlyCost * (isDiploma ? 3 : 4)) / medianCTC;

    const activeTab = this.activeCollegeTab || "map";

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0;">
        <div style="margin-bottom: 1.5rem;">
          <a href="#/colleges" class="btn btn-outline btn-sm" style="margin-bottom: 1rem;">
            ← Back to All Colleges
          </a>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
            <div>
              <div style="display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.4rem;">
                <span class="badge badge-emerald">${college.type}</span>
                <span class="badge badge-sky">${college.cluster}</span>
                ${college.acceptsDiplomaLateral ? '<span class="badge badge-emerald"><span class="pulse-dot"></span> DSE Lateral Eligible</span>' : '<span class="badge badge-amber">No Direct DSE</span>'}
              </div>
              <h1 style="font-size: 2.25rem;">${college.name}</h1>
              <p style="color: var(--muted-text); margin-top: 0.2rem;">
                ${UI.icon("map", 14)} ${college.city}, ${college.state} • Established ${college.established} • ${college.accreditation}
              </p>
            </div>

            <div style="display: flex; gap: 0.5rem; align-items: center;">
              <a href="https://www.google.com/maps/dir/?api=1&destination=${college.coordinates.lat},${college.coordinates.lng}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">
                ${UI.icon("map", 16)} Open Google Maps ↗
              </a>
              <button class="btn btn-primary" onclick="App.toggleCollegeBookmark('${college.id}')">
                ${UI.icon(AppState.isBookmarked(college.id) ? 'bookmarkFilled' : 'bookmark', 18)}
                ${AppState.isBookmarked(college.id) ? 'Shortlisted' : 'Shortlist College'}
              </button>
            </div>
          </div>
        </div>

        ${isDiploma && !college.acceptsDiplomaLateral ? `
          <div style="background-color: var(--amber-light); border: 1px solid var(--amber-border); color: var(--foreground); padding: 1rem 1.25rem; border-radius: var(--radius-md); margin-bottom: 1.5rem; display: flex; gap: 0.75rem; align-items: center;">
            <div style="color: var(--amber); flex-shrink: 0;">${UI.icon("info", 24)}</div>
            <div>
              <strong style="color: var(--amber);">Admissions Notice for Diploma Holders:</strong> Direct lateral entry is not offered under central quota for this program. You must apply to state autonomous institutions like VJTI Mumbai, COEP Pune, or Walchand Sangli for direct 2nd-year B.Tech seats.
            </div>
          </div>
        ` : ''}

        <!-- Top Metrics & ROI Grid -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 2rem;">
          <!-- Campus & Academic Breakdown -->
          <div class="card">
            <h3 style="font-size: 1.2rem; margin-bottom: 1rem;">Academic & Admission Specs</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1.25rem;">
              <div style="background: var(--soft); padding: 0.85rem; border-radius: var(--radius-md); border: 1px solid var(--border);">
                <span style="font-size: 0.75rem; color: var(--muted-text); display: block;">Annual Tuition Fees</span>
                <strong style="font-size: 1.15rem; color: var(--foreground);">₹${college.fees.toLocaleString('en-IN')}</strong>
              </div>
              <div style="background: var(--primary-light); padding: 0.85rem; border-radius: var(--radius-md); border: 1px solid var(--primary-border);">
                <span style="font-size: 0.75rem; color: var(--primary); display: block; font-weight: 600;">Median CTC Package</span>
                <strong style="font-size: 1.15rem; color: var(--primary);">₹${college.median} LPA</strong>
              </div>
            </div>

            <p style="font-size: 0.85rem; margin-bottom: 0.6rem;">
              <strong>Cutoffs:</strong> ${college.cutoffs}
            </p>
            <p style="font-size: 0.85rem; margin-bottom: 0.6rem;">
              <strong>Admission Quota:</strong> ${college.lateralDetails}
            </p>
            <p style="font-size: 0.85rem; margin-bottom: 0.6rem;">
              <strong>Top Recruiters:</strong> ${college.topRecruiters.join(', ')}
            </p>
          </div>

          <!-- Interactive Return on Education (ROI) Payback Calculator -->
          <div class="card" style="border: 1.5px solid var(--primary-border);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <h3 style="font-size: 1.2rem;">Return on Education (ROI) Calculator</h3>
              <span class="badge badge-emerald">Live Simulation</span>
            </div>
            <p style="font-size: 0.85rem; color: var(--muted-text); margin-bottom: 1rem;">
              Simulate true cost of degree (Tuition + monthly living/PG) vs placement package.
            </p>

            <div class="range-control">
              <div class="range-header">
                <span>Monthly Living & PG Rent:</span>
                <strong style="color: var(--primary); font-size: 1.1rem;">₹${monthlyLiving.toLocaleString('en-IN')} / mo</strong>
              </div>
              <input type="range" min="4000" max="20000" step="500" value="${monthlyLiving}" oninput="App.activeLivingExpense = parseInt(this.value); App.renderCollegeDetail(document.getElementById('app'), '${college.id}');">
            </div>

            <div style="background: var(--soft); padding: 1rem; border-radius: var(--radius-md); margin-top: 1rem;">
              <div style="display: flex; justify-content: space-between; font-size: 0.9rem; margin-bottom: 0.4rem;">
                <span>Total Annual Degree Expense:</span>
                <strong>₹${(totalYearlyCost / 100000).toFixed(2)} Lakhs</strong>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.9rem; margin-bottom: 0.4rem;">
                <span>Median Placement CTC:</span>
                <strong style="color: var(--primary);">₹${college.median} LPA</strong>
              </div>
              <div style="border-top: 1px solid var(--border); padding-top: 0.5rem; margin-top: 0.5rem; display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 700;">Estimated ROI Payback Period:</span>
                <span class="badge badge-emerald" style="font-size: 0.9rem; font-weight: 800;">
                  ${paybackYears.toFixed(1)} Years
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Detail Tabs -->
        <div class="tabs">
          <button class="tab-btn ${activeTab === 'map' ? 'active' : ''}" onclick="App.activeCollegeTab = 'map'; App.renderCollegeDetail(document.getElementById('app'), '${college.id}');">
            Google Maps & Transit
          </button>
          <button class="tab-btn ${activeTab === 'pg' ? 'active' : ''}" onclick="App.activeCollegeTab = 'pg'; App.renderCollegeDetail(document.getElementById('app'), '${college.id}');">
            Nearby PGs & Hostels (${college.pgs.length})
          </button>
          <button class="tab-btn ${activeTab === 'placement' ? 'active' : ''}" onclick="App.activeCollegeTab = 'placement'; App.renderCollegeDetail(document.getElementById('app'), '${college.id}');">
            Branch Placement Breakdown
          </button>
        </div>

        <!-- Tab Content -->
        <div>
          ${activeTab === 'map' ? `
            <div class="card" style="padding: 1.5rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; margin-bottom: 1rem;">
                <div>
                  <h3 style="font-size: 1.25rem;">Interactive Google Maps Campus View</h3>
                  <p style="color: var(--muted-text); font-size: 0.85rem;">
                    Exact GPS coordinates: ${college.coordinates.lat}° N, ${college.coordinates.lng}° E • ${college.campusSize} Campus
                  </p>
                </div>
                <div style="display: flex; gap: 0.5rem;">
                  <a href="https://www.google.com/maps/dir/?api=1&destination=${college.coordinates.lat},${college.coordinates.lng}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
                    ${UI.icon("map", 14)} Get Live Directions ↗
                  </a>
                  <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(college.name)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">
                    Open in Full Google Maps ↗
                  </a>
                </div>
              </div>

              <!-- Interactive Google Maps Iframe -->
              <div class="gmap-frame-wrapper">
                <iframe
                  title="Google Maps Location of ${college.name}"
                  src="https://maps.google.com/maps?q=${college.coordinates.lat},${college.coordinates.lng}&hl=en&z=15&output=embed"
                  loading="lazy"
                  allowfullscreen
                  referrerpolicy="no-referrer-when-downgrade">
                </iframe>
                <div class="gmap-overlay-card">
                  <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
                    <span class="pulse-dot"></span>
                    <strong style="font-size: 0.95rem;">${college.shortName} Campus</strong>
                  </div>
                  <p style="font-size: 0.8rem; color: var(--muted-text); margin-bottom: 0.6rem;">
                    ${college.city}, ${college.cluster} • ${college.campusSize}
                  </p>
                  <a href="https://www.google.com/maps/dir/?api=1&destination=${college.coordinates.lat},${college.coordinates.lng}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm" style="width: 100%; justify-content: center; font-size: 0.8rem;">
                    ${UI.icon("map", 14)} Navigate with Google Maps ↗
                  </a>
                </div>
              </div>

              <!-- Transit Connection Cards -->
              <div class="transit-grid">
                <div class="transit-card">
                  <div class="transit-icon" style="background-color: var(--sky-light); color: var(--sky);">
                    ${UI.icon("map", 22)}
                  </div>
                  <div>
                    <span style="font-size: 0.72rem; color: var(--muted-text); display: block; font-weight: 700; text-transform: uppercase;">Nearest Railway Station</span>
                    <strong style="font-size: 0.9rem;">${college.nearestStation || (college.city + ' Junction')}</strong>
                  </div>
                </div>

                <div class="transit-card">
                  <div class="transit-icon" style="background-color: var(--primary-light); color: var(--primary);">
                    ${UI.icon("map", 22)}
                  </div>
                  <div>
                    <span style="font-size: 0.72rem; color: var(--muted-text); display: block; font-weight: 700; text-transform: uppercase;">Transit & Bus Stop</span>
                    <strong style="font-size: 0.9rem;">${college.nearestBus || (college.city + ' Central Bus Stand')}</strong>
                  </div>
                </div>

                <div class="transit-card">
                  <div class="transit-icon" style="background-color: var(--amber-light); color: var(--amber);">
                    ${UI.icon("building", 22)}
                  </div>
                  <div>
                    <span style="font-size: 0.72rem; color: var(--muted-text); display: block; font-weight: 700; text-transform: uppercase;">Region & Cluster</span>
                    <strong style="font-size: 0.9rem;">${college.cluster}</strong>
                  </div>
                </div>
              </div>
            </div>
          ` : activeTab === 'pg' ? `
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1.25rem;">
              ${college.pgs.map(pg => `
                <div class="card">
                  <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.5rem;">
                    <div>
                      <h4 style="font-size: 1.15rem;">${pg.name}</h4>
                      <span style="font-size: 0.8rem; color: var(--muted-text);">${pg.type} • ${pg.distance}</span>
                    </div>
                    <span style="color: var(--amber); font-weight: 700; font-size: 0.9rem; display: flex; align-items: center; gap: 0.25rem;">
                      ${UI.icon("star", 15)} ${pg.rating}
                    </span>
                  </div>

                  <p style="font-size: 1.1rem; font-weight: 800; color: var(--primary); margin: 0.75rem 0;">
                    ${pg.rent}
                  </p>

                  <div style="display: flex; flex-wrap: wrap; gap: 0.4rem; margin-bottom: 1rem;">
                    ${pg.amenities.map(a => `<span class="badge badge-outline">${a}</span>`).join('')}
                  </div>

                  <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(pg.name + ' ' + college.city)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" style="width: 100%; justify-content: center;">
                    ${UI.icon("map", 14)} View PG on Google Maps ↗
                  </a>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="card">
              <h3 style="font-size: 1.2rem; margin-bottom: 1.25rem;">Branch-wise Average & Placement Percentage</h3>
              <div style="display: flex; flex-direction: column; gap: 1rem;">
                ${college.branches.map(b => `
                  <div>
                    <div style="display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: 600; margin-bottom: 0.35rem;">
                      <span>${b.branch}</span>
                      <span>Avg: <strong style="color: var(--primary);">₹${b.avg} LPA</strong> (Placed: ${b.placed}%)</span>
                    </div>
                    <div style="width: 100%; height: 10px; background: var(--soft); border-radius: 9999px; overflow: hidden;">
                      <div style="width: ${Math.min(b.avg * 2.2, 100)}%; height: 100%; background: var(--primary-gradient); border-radius: 9999px;"></div>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  },

  /* ========================================================================
     6. SCHOLARSHIPS & OPPORTUNITIES HUB
     ======================================================================== */
  renderOpportunities(container) {
    const typeFilter = this.opportunityTypeFilter || "All";
    const filteredOpportunities = typeFilter === "All" ? OPPORTUNITIES_DATA : OPPORTUNITIES_DATA.filter(op => op.type === typeFilter);

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0;">
        <div style="margin-bottom: 2rem;">
          <span class="badge badge-amber" style="margin-bottom: 0.5rem;">Financial Aid & Training</span>
          <h1 style="font-size: 2.25rem;">Scholarships, Apprenticeships & Government Grants</h1>
          <p style="color: var(--muted-text); margin-top: 0.25rem;">
            Verified financial opportunities matched to diploma, degree, and rural student profiles.
          </p>
          <div style="display: flex; gap: 0.5rem; margin-top: 1rem; flex-wrap: wrap;">
            <button class="btn btn-sm ${typeFilter === 'All' ? 'btn-primary' : 'btn-outline'}" onclick="App.opportunityTypeFilter='All'; App.renderOpportunities(document.getElementById('app'));">All (${OPPORTUNITIES_DATA.length})</button>
            <button class="btn btn-sm ${typeFilter === 'Scholarship' ? 'btn-primary' : 'btn-outline'}" onclick="App.opportunityTypeFilter='Scholarship'; App.renderOpportunities(document.getElementById('app'));">Scholarships (${OPPORTUNITIES_DATA.filter(o=>o.type==='Scholarship').length})</button>
            <button class="btn btn-sm ${typeFilter === 'Apprenticeship' ? 'btn-primary' : 'btn-outline'}" onclick="App.opportunityTypeFilter='Apprenticeship'; App.renderOpportunities(document.getElementById('app'));">Apprenticeships (${OPPORTUNITIES_DATA.filter(o=>o.type==='Apprenticeship').length})</button>
          </div>
        </div>

        <!-- Interactive Scholarship Eligibility Calculator -->
        <div class="card" style="border: 1.5px solid var(--primary-border); background: linear-gradient(145deg, var(--surface) 0%, var(--primary-light) 100%); margin-bottom: 2.5rem;">
          <h3 style="font-size: 1.3rem; margin-bottom: 0.5rem;">Scholarship Eligibility Calculator</h3>
          <p style="color: var(--muted-text); font-size: 0.875rem; margin-bottom: 1.25rem;">
            Enter your basic category and family income to see guaranteed government grant amounts.
          </p>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
            <div>
              <label style="display: block; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.3rem;">Gender</label>
              <select class="text-input" id="calc-gender" onchange="App.calculateScholarships()">
                <option value="female">Female (Pragati Eligible)</option>
                <option value="male">Male</option>
              </select>
            </div>

            <div>
              <label style="display: block; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.3rem;">Social Category</label>
              <select class="text-input" id="calc-category" onchange="App.calculateScholarships()">
                <option value="ebc">General / EBC (50% Tuition Waiver)</option>
                <option value="obc">OBC (50% Tuition + Maintenance)</option>
                <option value="sc_st">SC / ST (100% Tuition Waiver)</option>
              </select>
            </div>

            <div>
              <label style="display: block; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.3rem;">Annual Family Income</label>
              <select class="text-input" id="calc-income" onchange="App.calculateScholarships()">
                <option value="under_2_5">Under ₹2.5 Lakhs</option>
                <option value="under_8">₹2.5L to ₹8 Lakhs</option>
                <option value="above_8">Above ₹8 Lakhs</option>
              </select>
            </div>
          </div>

          <div id="calc-result" style="margin-top: 1.25rem; padding: 1rem; background: var(--surface); border-radius: var(--radius-md); border: 1px solid var(--border);">
            <strong style="color: var(--primary); font-size: 1.1rem;">You are eligible for AICTE Pragati (₹50,000/yr) + MahaDBT EBC 50% Tuition Waiver!</strong>
            <p style="font-size: 0.85rem; color: var(--muted-text); margin-top: 0.25rem;">
              Estimated 3-Year Educational Aid: <strong>₹1,50,000 to ₹2,25,000</strong>
            </p>
          </div>
        </div>

        <!-- Opportunities Grid -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 1.5rem;">
          ${filteredOpportunities.map(op => `
            <div class="card" style="display: flex; flex-direction: column; justify-content: space-between;">
              <div>
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem;">
                  <span class="badge badge-${op.badgeColor}">${op.type}</span>
                  <span class="badge badge-emerald">${op.match}% Match</span>
                </div>

                <h3 style="font-size: 1.25rem; margin-bottom: 0.4rem;">${op.name}</h3>
                <p style="font-size: 0.85rem; color: var(--muted-text); margin-bottom: 0.75rem;">${op.details}</p>

                <div style="background: var(--soft); padding: 0.75rem; border-radius: var(--radius-sm); margin-bottom: 0.75rem;">
                  <span style="font-size: 0.75rem; color: var(--muted-text); display: block;">Grant / Stipend</span>
                  <strong style="font-size: 1.05rem; color: var(--primary);">${op.grantAmount}</strong>
                </div>

                <div style="font-size: 0.8rem; color: var(--muted-text); line-height: 1.6;">
                  <p><strong>Eligibility:</strong> ${op.eligibility}</p>
                  <p><strong>Target:</strong> ${op.targetAudience}</p>
                  <p><strong>Portal:</strong> <a href="${op.portalUrl || '#'}" target="_blank" rel="noopener noreferrer" style="color: var(--sky); font-weight: 600;">${op.portal} ↗</a></p>
                  <p><strong>Deadline:</strong> ${op.deadline}</p>
                </div>
              </div>

              <div style="border-top: 1px solid var(--border); padding-top: 1rem; margin-top: 1rem; display: flex; justify-content: space-between; align-items: center;">
                <span class="badge badge-outline">${op.status}</span>
                <a class="btn btn-primary btn-sm" href="${op.portalUrl || '#'}" target="_blank" rel="noopener noreferrer">
                  Apply via Portal ${UI.icon("arrowRight", 14)}
                </a>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  calculateScholarships() {
    const gender = document.getElementById("calc-gender")?.value;
    const cat = document.getElementById("calc-category")?.value;
    const income = document.getElementById("calc-income")?.value;
    const resultEl = document.getElementById("calc-result");

    if (!resultEl) return;

    let text = "";
    let amount = "";

    if (gender === "female" && income !== "above_8") {
      text = "Eligible for AICTE Pragati (₹50,000/yr) + State MahaDBT Fee Concession!";
      amount = "₹1,50,000 to ₹2,50,000";
    } else if (cat === "sc_st") {
      text = "Eligible for 100% Government Tuition Waiver + Maintenance Allowance!";
      amount = "Full Tuition (₹2.5L - ₹4L Value)";
    } else if (cat === "ebc" && income !== "above_8") {
      text = "Eligible for MahaDBT EBC 50% Tuition Fee Reimbursement!";
      amount = "Up to ₹1,50,000 across 3 years";
    } else {
      text = "Eligible for Merit-based Tata Trusts & NATS Apprenticeship Openings.";
      amount = "₹9,000 - ₹14,000/month stipend";
    }

    resultEl.innerHTML = `
      <strong style="color: var(--primary); font-size: 1.1rem;">${text}</strong>
      <p style="font-size: 0.85rem; color: var(--muted-text); margin-top: 0.25rem;">
        Estimated Grant / Saving: <strong>${amount}</strong>
      </p>
    `;
  },

  /* ========================================================================
     7. CAREER PATHWAY ROADMAP
     ======================================================================== */
  renderRoadmap(container) {
    const completed = AppState.roadmapProgress || [];
    const pct = Math.round((completed.length / ROADMAP_STEPS.length) * 100);

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0;">
        <div style="margin-bottom: 1.5rem; text-align: center; max-width: 680px; margin-left: auto; margin-right: auto;">
          <span class="badge badge-sky" style="margin-bottom: 0.5rem;">Visual Career Trajectory</span>
          <h1 style="font-size: 2.25rem;">From Diploma / SSC to Core Engineering Role</h1>
          <p style="color: var(--muted-text); margin-top: 0.25rem;">
            A practical, milestone-driven pathway mapped with admissions, scholarships, cost estimates, and salary milestones. Check off each stage as you complete it.
          </p>
        </div>

        <div style="max-width: 800px; margin: 0 auto 2.5rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; font-size: 0.85rem;">
            <strong>Your Progress</strong>
            <span style="color: var(--primary); font-weight: 700;">${completed.length} of ${ROADMAP_STEPS.length} stages complete</span>
          </div>
          <div style="width: 100%; height: 10px; background-color: var(--border); border-radius: 9999px; overflow: hidden;">
            <div style="width: ${pct}%; height: 100%; background: var(--primary-gradient); transition: width 0.3s ease;"></div>
          </div>
        </div>

        <div style="max-width: 800px; margin: 0 auto;" class="roadmap-flow">
          ${ROADMAP_STEPS.map(node => {
            const isDone = completed.includes(node.step);
            return `
            <div class="roadmap-node ${isDone ? 'roadmap-node-done' : ''}">
              <div class="roadmap-marker">${isDone ? UI.icon("check", 16) : node.step}</div>
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap;">
                <div>
                  <span class="badge badge-emerald" style="margin-bottom: 0.4rem;">Stage ${node.step}</span>
                  <span class="badge badge-outline" style="margin-bottom: 0.4rem; margin-left: 0.35rem;">${node.duration || ''}</span>
                  <h3 style="font-size: 1.3rem; margin-bottom: 0.4rem;">${node.title}</h3>
                </div>
                <button class="btn ${isDone ? 'btn-primary' : 'btn-outline'} btn-sm" onclick="App.toggleRoadmapStep(${node.step})">
                  ${isDone ? UI.icon("check", 14) + ' Completed' : 'Mark as Complete'}
                </button>
              </div>
              <p style="color: var(--muted-text); font-size: 0.9rem; line-height: 1.6; margin-bottom: 1rem;">${node.desc}</p>

              <div style="background: var(--soft); padding: 0.85rem; border-radius: var(--radius-md); margin-bottom: 0.85rem;">
                <strong style="font-size: 0.85rem; display: block; margin-bottom: 0.4rem;">Key Milestones & Deliverables:</strong>
                <ul style="list-style: none; display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.85rem; color: var(--foreground);">
                  ${node.milestones.map(m => `
                    <li style="display: flex; align-items: center; gap: 0.5rem;">
                      <span style="color: var(--primary);">${UI.icon("check", 14)}</span> ${m}
                    </li>
                  `).join('')}
                </ul>
              </div>

              <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
                ${node.avgCost ? `
                  <div style="flex: 1; min-width: 200px; background: var(--primary-light); border: 1px solid var(--primary-border); padding: 0.65rem 0.85rem; border-radius: var(--radius-sm);">
                    <span style="font-size: 0.7rem; color: var(--primary); font-weight: 700; text-transform: uppercase; display: block;">Avg. Cost</span>
                    <span style="font-size: 0.85rem;">${node.avgCost}</span>
                  </div>
                ` : ''}
                ${node.tip ? `
                  <div style="flex: 2; min-width: 240px; background: var(--amber-light); border: 1px solid var(--amber-border); padding: 0.65rem 0.85rem; border-radius: var(--radius-sm);">
                    <span style="font-size: 0.7rem; color: var(--amber); font-weight: 700; text-transform: uppercase; display: block;">Mentor Tip</span>
                    <span style="font-size: 0.85rem;">${node.tip}</span>
                  </div>
                ` : ''}
              </div>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    `;
  },

  toggleRoadmapStep(step) {
    AppState.toggleRoadmapStep(step);
    this.renderRoadmap(document.getElementById("app"));
    this.syncProfileToBackend();
  },

  /* ========================================================================
     8. SIGN IN, REGISTRATION, RECOVERY & 2FA
     ======================================================================== */
  renderAuthNotice() {
    if (!this.authNotice) return "";
    const { type = "info", message, resendEmail } = this.authNotice;
    const cls = type === "error" ? "auth-alert-error" : type === "success" ? "auth-alert-success" : "auth-alert-info";
    const iconName = type === "error" ? "alertCircle" : type === "success" ? "check" : "info";
    return `
      <div class="auth-alert ${cls}" role="${type === "error" ? "alert" : "status"}" aria-live="polite">
        <span style="flex-shrink: 0; margin-top: 0.05rem;">${UI.icon(iconName, 17)}</span>
        <div style="flex: 1;">
          <span>${UI.escapeHtml(message)}</span>
          ${resendEmail ? `
            <div style="margin-top: 0.45rem;">
              <button type="button" class="btn btn-outline btn-sm" onclick="App.handleResendConfirmation('${UI.escapeHtml(resendEmail)}')">
                Resend confirmation email
              </button>
            </div>
          ` : ""}
        </div>
      </div>
    `;
  },

  renderSignIn(container) {
    const role = this.loginRole || "student";
    const step = this.authStep || "login";

    if (AppState.auth.status === "loading" && step === "login") {
      this.renderAuthLoadingState(container, "Checking your session...");
      return;
    }

    container.innerHTML = `
      <div class="login-page-wrap">
        <div class="login-shell">
          <div class="login-brand-panel">
            <div>
              <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.4rem;" translate="no">
                <div class="brand-icon logo-mark" style="width: 46px; height: 46px;">${UI.icon("logoMark", 26)}</div>
                <div>
                  <h2 style="font-size: 1.55rem; color: #ffffff; margin: 0;">CareerMitra</h2>
                  <span style="font-size: 0.76rem; color: rgba(255,255,255,0.8);">Student &amp; Mentor Portal</span>
                </div>
              </div>
              <h3 style="font-size: 1.35rem; color: #ffffff; line-height: 1.3; margin-bottom: 0.65rem;">
                Verified mentorship &amp; transparent college ROI.
              </h3>
              <p style="color: rgba(255,255,255,0.88); font-size: 0.9rem; line-height: 1.6;">
                India's career guidance platform built for polytechnic, diploma, DSE lateral-entry, and rural engineering aspirants.
              </p>
              <ul class="login-brand-benefits">
                <li>
                  <span class="login-benefit-icon">${UI.icon("check", 13)}</span>
                  <span>120+ verified seniors from VJTI, COEP, and SPIT matched to your marks and budget</span>
                </li>
                <li>
                  <span class="login-benefit-icon">${UI.icon("check", 13)}</span>
                  <span>Transparent college placement CTCs, tuition ROI &amp; MahaDBT/AICTE scholarship matching</span>
                </li>
                <li>
                  <span class="login-benefit-icon">${UI.icon("lock", 13)}</span>
                  <span>Private UID-scoped profile with Google OAuth &amp; authenticator 2FA support</span>
                </li>
              </ul>
            </div>

            <div class="login-brand-footer">
              <div class="login-brand-stat">
                <strong>120+</strong>
                <span>Verified Mentors</span>
              </div>
              <div class="login-brand-stat">
                <strong>65+</strong>
                <span>Colleges Tracked</span>
              </div>
              <div class="login-brand-stat">
                <strong>4.8/5</strong>
                <span>Student Rating</span>
              </div>
            </div>
          </div>

          <div class="login-form-panel">
            ${step === "login" || step === "register" ? `
              <div class="login-role-toggle" role="group" aria-label="Account role">
                <button type="button" class="login-role-btn ${role === 'student' ? 'active' : ''}" aria-pressed="${role === 'student'}" onclick="App.setLoginRole('student', '${step}')">
                  ${UI.icon("users", 16)} I'm a Student
                </button>
                <button type="button" class="login-role-btn ${role === 'mentor' ? 'active' : ''}" aria-pressed="${role === 'mentor'}" onclick="App.setLoginRole('mentor', '${step}')">
                  ${UI.icon("headset", 16)} I'm a Mentor
                </button>
              </div>
            ` : ""}

            ${this.renderAuthNotice()}

            ${step === "login"
              ? this.renderLoginForm(role)
              : step === "register"
                ? this.renderRegisterForm(role)
                : step === "forgot"
                  ? this.renderForgotPasswordForm()
                  : step === "reset"
                    ? this.renderResetPasswordForm()
                    : this.renderMfaForm()}
          </div>
        </div>
      </div>
    `;
  },

  setLoginRole(role, step = "login") {
    this.loginRole = role === "mentor" ? "mentor" : "student";
    this.authStep = step;
    this.authNotice = null;
    this.renderSignIn(document.getElementById("app"));
  },

  togglePasswordVisibility(inputId, btnId) {
    const input = document.getElementById(inputId);
    const btn = document.getElementById(btnId);
    if (!input || !btn) return;
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    btn.setAttribute("aria-pressed", String(isHidden));
    btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
    btn.innerHTML = UI.icon(isHidden ? "eyeOff" : "eye", 17);
  },

  renderLoginForm(role) {
    const isStudent = role === "student";
    const busyAttr = this.authBusy ? "disabled" : "";

    if (AppState.auth.isLoggedIn && AppState.auth.user) {
      const u = AppState.auth.user;
      return `
        <div style="text-align: center; padding: 1rem 0;">
          <div style="display: flex; justify-content: center; margin-bottom: 1rem;">
            ${UI.renderUserAvatar(u, 64)}
          </div>
          <h2 style="font-size: 1.45rem; margin-bottom: 0.35rem;" translate="no">Signed in as ${UI.escapeHtml(u.name)}</h2>
          <p style="color: var(--muted-text); font-size: 0.88rem; margin-bottom: 1.5rem;" translate="no">
            ${UI.escapeHtml(u.email)} &bull; ${UI.escapeHtml(u.role)}
          </p>
          <div style="display: flex; flex-direction: column; gap: 0.75rem;">
            <a href="#/dashboard" class="btn btn-primary" style="width: 100%;">Go to Dashboard</a>
            <button type="button" class="btn btn-outline" style="width: 100%;" onclick="App.handleSwitchAccount()">
              Switch to another account
            </button>
          </div>
        </div>
      `;
    }

    return `
      <div style="margin-bottom: 1.35rem;">
        <h1 style="font-size: 1.65rem; margin-bottom: 0.3rem;">Welcome back${isStudent ? "" : ", Mentor"}</h1>
        <p style="color: var(--muted-text); font-size: 0.88rem;">
          ${isStudent
            ? "Sign in to access your personalized shortlist, booked mentor calls, and saved roadmap."
            : "Sign in to your verified mentor account to manage sessions and student guidance."}
        </p>
      </div>

      <button type="button" class="google-btn" style="margin-bottom: 1.25rem;" onclick="App.handleGoogleLogin('${role}');" ${busyAttr}>
        ${UI.icon("google", 18)} Continue with Google
      </button>

      <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem;">
        <div style="flex: 1; height: 1px; background: var(--border);"></div>
        <span style="font-size: 0.74rem; color: var(--muted-text); font-weight: 600; text-transform: uppercase;">Or sign in with email</span>
        <div style="flex: 1; height: 1px; background: var(--border);"></div>
      </div>

      <form id="login-form" onsubmit="event.preventDefault(); App.handlePasswordLogin('${role}');" novalidate>
        <div class="auth-field">
          <label for="login-email">Email address</label>
          <div class="input-with-icon">
            <span class="input-icon">${UI.icon("mail", 16)}</span>
            <input
              type="email"
              id="login-email"
              name="email"
              class="text-input"
              placeholder="you@example.com"
              autocomplete="username"
              spellcheck="false"
              enterkeyhint="next"
              aria-invalid="false"
              data-error="login-email-error"
              onblur="App.validateLoginEmail(true)"
              oninput="App.clearFieldError('login-email', 'login-email-error')"
              required
            >
          </div>
          <div id="login-email-error" class="auth-field-error"></div>
        </div>

        <div class="auth-field">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label for="login-pwd" style="margin-bottom: 0;">Password</label>
            <a href="#/forgot-password" onclick="App.showForgotPassword(); return false;" style="font-size: 0.8rem; color: var(--primary); font-weight: 600;">Forgot password?</a>
          </div>
          <div class="input-with-icon input-with-toggle">
            <span class="input-icon">${UI.icon("lock", 16)}</span>
            <input
              type="password"
              id="login-pwd"
              name="password"
              class="text-input"
              placeholder="Enter your password"
              autocomplete="current-password"
              enterkeyhint="done"
              aria-invalid="false"
              data-error="login-pwd-error"
              onblur="App.validateLoginPassword(true)"
              oninput="App.clearFieldError('login-pwd', 'login-pwd-error')"
              required
            >
            <button
              type="button"
              id="login-pwd-toggle"
              class="password-toggle-btn"
              aria-label="Show password"
              aria-pressed="false"
              onclick="App.togglePasswordVisibility('login-pwd', 'login-pwd-toggle')"
            >
              ${UI.icon("eye", 17)}
            </button>
          </div>
          <div id="login-pwd-error" class="auth-field-error"></div>
        </div>

        <label class="checkbox-row" for="login-mfa-toggle">
          <input type="checkbox" id="login-mfa-toggle" name="setup_mfa">
          <span>
            <strong style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.84rem;">${UI.icon("shield", 13)} Two-factor authentication (2FA)</strong>
            <span style="display: block; font-size: 0.74rem; color: var(--muted-text); margin-top: 0.15rem;">
              Enrolled accounts are prompted for a 6-digit authenticator code; check this to configure 2FA after sign-in.
            </span>
          </span>
        </label>

        <button type="submit" id="login-submit-btn" class="btn btn-primary" style="width: 100%; padding: 0.8rem;" ${busyAttr}>
          ${this.authBusy ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p style="text-align: center; font-size: 0.86rem; color: var(--muted-text); margin-top: 1.35rem;">
        New to CareerMitra? <a href="#/register" onclick="App.showRegister('${role}'); return false;" style="color: var(--primary); font-weight: 700;">Create an account</a>
      </p>
    `;
  },

  renderRegisterForm(role) {
    const isStudent = role === "student";
    const busyAttr = this.authBusy ? "disabled" : "";

    return `
      <div style="margin-bottom: 1.35rem;">
        <h1 style="font-size: 1.65rem; margin-bottom: 0.3rem;">Create your ${isStudent ? "Student" : "Mentor"} account</h1>
        <p style="color: var(--muted-text); font-size: 0.88rem;">
          ${isStudent
            ? "Save your academic profile, shortlisted colleges, and mentor sessions securely."
            : "Register as a CareerMitra mentor to connect with diploma & engineering aspirants."}
        </p>
      </div>

      <button type="button" class="google-btn" style="margin-bottom: 1.25rem;" onclick="App.handleGoogleLogin('${role}');" ${busyAttr}>
        ${UI.icon("google", 18)} Continue with Google
      </button>

      <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem;">
        <div style="flex: 1; height: 1px; background: var(--border);"></div>
        <span style="font-size: 0.74rem; color: var(--muted-text); font-weight: 600; text-transform: uppercase;">Or register with email</span>
        <div style="flex: 1; height: 1px; background: var(--border);"></div>
      </div>

      <form id="register-form" onsubmit="event.preventDefault(); App.handleRegister('${role}');" novalidate>
        <div class="auth-field">
          <label for="reg-name">Full name</label>
          <div class="input-with-icon">
            <span class="input-icon">${UI.icon("user", 16)}</span>
            <input
              type="text"
              id="reg-name"
              name="full_name"
              class="text-input"
              placeholder="Your full name"
              autocomplete="name"
              enterkeyhint="next"
              aria-invalid="false"
              data-error="reg-name-error"
              onblur="App.validateRegisterName(true)"
              oninput="App.clearFieldError('reg-name', 'reg-name-error')"
              required
            >
          </div>
          <div id="reg-name-error" class="auth-field-error"></div>
        </div>

        <div class="auth-field">
          <label for="reg-email">Email address</label>
          <div class="input-with-icon">
            <span class="input-icon">${UI.icon("mail", 16)}</span>
            <input
              type="email"
              id="reg-email"
              name="email"
              class="text-input"
              placeholder="you@example.com"
              autocomplete="username"
              spellcheck="false"
              enterkeyhint="next"
              aria-invalid="false"
              data-error="reg-email-error"
              onblur="App.validateRegisterEmail(true)"
              oninput="App.clearFieldError('reg-email', 'reg-email-error')"
              required
            >
          </div>
          <div id="reg-email-error" class="auth-field-error"></div>
        </div>

        <div class="auth-field">
          <label for="reg-pwd">Password</label>
          <span id="reg-pwd-hint" style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-bottom: 0.35rem;">
            Minimum 8 characters with letters and numbers recommended.
          </span>
          <div class="input-with-icon input-with-toggle">
            <span class="input-icon">${UI.icon("lock", 16)}</span>
            <input
              type="password"
              id="reg-pwd"
              name="password"
              class="text-input"
              placeholder="Create a strong password"
              autocomplete="new-password"
              minlength="8"
              enterkeyhint="done"
              aria-describedby="reg-pwd-hint"
              aria-invalid="false"
              data-error="reg-pwd-error"
              onblur="App.validateRegisterPassword(true)"
              oninput="App.clearFieldError('reg-pwd', 'reg-pwd-error')"
              required
            >
            <button
              type="button"
              id="reg-pwd-toggle"
              class="password-toggle-btn"
              aria-label="Show password"
              aria-pressed="false"
              onclick="App.togglePasswordVisibility('reg-pwd', 'reg-pwd-toggle')"
            >
              ${UI.icon("eye", 17)}
            </button>
          </div>
          <div id="reg-pwd-error" class="auth-field-error"></div>
        </div>

        <button type="submit" id="register-submit-btn" class="btn btn-primary" style="width: 100%; padding: 0.8rem; margin-top: 0.4rem;" ${busyAttr}>
          ${this.authBusy ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <p style="text-align: center; font-size: 0.86rem; color: var(--muted-text); margin-top: 1.35rem;">
        Already have an account? <a href="#/signin" onclick="App.backToLogin(); return false;" style="color: var(--primary); font-weight: 700;">Sign in</a>
      </p>
    `;
  },

  renderForgotPasswordForm() {
    const busyAttr = this.authBusy ? "disabled" : "";
    return `
      <div style="margin-bottom: 1.5rem;">
        <div class="brand-icon" style="margin-bottom: 1rem; width: 46px; height: 46px;">${UI.icon("mail", 24)}</div>
        <h1 style="font-size: 1.55rem; margin-bottom: 0.3rem;">Reset your password</h1>
        <p style="color: var(--muted-text); font-size: 0.88rem;">Enter your registered email and we'll send you a secure reset link.</p>
      </div>

      <form onsubmit="event.preventDefault(); App.handleSendResetLink();" novalidate>
        <div class="auth-field" style="margin-bottom: 1.25rem;">
          <label for="reset-email">Email address</label>
          <div class="input-with-icon">
            <span class="input-icon">${UI.icon("mail", 16)}</span>
            <input type="email" id="reset-email" name="email" class="text-input" placeholder="you@example.com" autocomplete="username" spellcheck="false" required>
          </div>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem;" ${busyAttr}>
          ${this.authBusy ? "Sending reset link..." : "Send reset link"}
        </button>
      </form>

      <p style="text-align: center; margin-top: 1.25rem;">
        <a href="#/signin" onclick="App.backToLogin(); return false;" style="font-size: 0.85rem; color: var(--primary); font-weight: 600;">← Back to sign in</a>
      </p>
    `;
  },

  renderResetPasswordForm() {
    const busyAttr = this.authBusy ? "disabled" : "";
    return `
      <div style="margin-bottom: 1.5rem;">
        <div class="brand-icon" style="margin-bottom: 1rem; width: 46px; height: 46px;">${UI.icon("lock", 24)}</div>
        <h1 style="font-size: 1.55rem; margin-bottom: 0.3rem;">Choose a new password</h1>
        <p style="color: var(--muted-text); font-size: 0.88rem;">Enter a new password (minimum 8 characters) for your CareerMitra account.</p>
      </div>

      <form onsubmit="event.preventDefault(); App.handleCompletePasswordReset();" novalidate>
        <div class="auth-field" style="margin-bottom: 1.25rem;">
          <label for="new-reset-pwd">New password</label>
          <div class="input-with-icon input-with-toggle">
            <span class="input-icon">${UI.icon("lock", 16)}</span>
            <input type="password" id="new-reset-pwd" name="new_password" class="text-input" placeholder="Minimum 8 characters" autocomplete="new-password" minlength="8" required>
            <button type="button" id="new-reset-pwd-toggle" class="password-toggle-btn" aria-label="Show password" aria-pressed="false" onclick="App.togglePasswordVisibility('new-reset-pwd', 'new-reset-pwd-toggle')">
              ${UI.icon("eye", 17)}
            </button>
          </div>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem;" ${busyAttr}>
          ${this.authBusy ? "Updating password..." : "Update password"}
        </button>
      </form>
    `;
  },

  renderMfaForm() {
    const user = AppState.auth.user || {};
    const busyAttr = this.authBusy ? "disabled" : "";
    return `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div class="brand-icon" style="margin: 0 auto 1rem; width: 48px; height: 48px;">${UI.icon("shield", 26)}</div>
        <h1 style="font-size: 1.55rem; margin-bottom: 0.3rem;">Two-factor verification</h1>
        <p style="color: var(--muted-text); font-size: 0.86rem;" translate="no">
          Enter the 6-digit code from your authenticator app for <strong>${UI.escapeHtml(user.email || "your account")}</strong>.
        </p>
      </div>

      <form onsubmit="event.preventDefault(); App.handleMfaVerify();">
        <div class="otp-row">
          ${[0, 1, 2, 3, 4, 5].map(i => `
            <input type="text" inputmode="numeric" maxlength="1" class="otp-box" id="otp-${i}" name="otp_${i}" aria-label="Digit ${i + 1}"
              oninput="App.handleOtpInput(${i}, this)" onkeydown="App.handleOtpKeydown(${i}, event)">
          `).join("")}
        </div>

        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem; margin-bottom: 1rem;" ${busyAttr}>
          ${this.authBusy ? "Verifying..." : "Verify & Continue"}
        </button>
      </form>

      <p style="text-align: center; font-size: 0.84rem; color: var(--muted-text);">
        <a href="#/signin" onclick="App.handleSwitchAccount(); return false;" style="color: var(--primary); font-weight: 600;">Cancel &amp; sign in with another account</a>
      </p>
    `;
  },

  showRegister(role) {
    this.loginRole = role === "mentor" ? "mentor" : "student";
    this.authStep = "register";
    this.authNotice = null;
    window.location.hash = "#/register";
  },

  showForgotPassword() {
    this.authStep = "forgot";
    this.authNotice = null;
    window.location.hash = "#/forgot-password";
  },

  backToLogin() {
    this.authStep = "login";
    this.authNotice = null;
    if ((window.location.hash || "#/") !== "#/signin") {
      window.location.hash = "#/signin";
    } else {
      this.renderSignIn(document.getElementById("app"));
    }
  },

  setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (errorEl) {
      errorEl.textContent = message || "";
      errorEl.style.display = message ? "block" : "none";
    }
    if (input) {
      input.setAttribute("aria-invalid", message ? "true" : "false");
      input.classList.toggle("input-invalid", Boolean(message));
      if (message && errorId) {
        input.setAttribute("aria-describedby", errorId);
      } else {
        const defaultDesc = inputId === "reg-pwd" ? "reg-pwd-hint" : null;
        if (defaultDesc) input.setAttribute("aria-describedby", defaultDesc);
        else input.removeAttribute("aria-describedby");
      }
    }
  },

  clearFieldError(inputId, errorId) {
    this.setFieldError(inputId, errorId, "");
  },

  isValidEmail(email) {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test((email || "").trim());
  },

  validateLoginEmail(fromBlur = false) {
    const input = document.getElementById("login-email");
    if (!input) return false;
    const val = input.value.trim();
    if (!val) {
      if (fromBlur) this.setFieldError("login-email", "login-email-error", "Please enter your email address.");
      return false;
    }
    if (!this.isValidEmail(val)) {
      this.setFieldError("login-email", "login-email-error", "Enter a valid email address, e.g. name@example.com.");
      return false;
    }
    this.setFieldError("login-email", "login-email-error", "");
    return true;
  },

  validateLoginPassword(fromBlur = false) {
    const input = document.getElementById("login-pwd");
    if (!input) return false;
    const val = input.value;
    if (!val) {
      if (fromBlur) this.setFieldError("login-pwd", "login-pwd-error", "Please enter your password.");
      return false;
    }
    this.setFieldError("login-pwd", "login-pwd-error", "");
    return true;
  },

  validateRegisterName(fromBlur = false) {
    const input = document.getElementById("reg-name");
    if (!input) return false;
    const val = input.value.trim();
    if (val.length < 2) {
      if (fromBlur || val.length > 0) {
        this.setFieldError("reg-name", "reg-name-error", "Please enter your full name (at least 2 characters).");
      }
      return false;
    }
    this.setFieldError("reg-name", "reg-name-error", "");
    return true;
  },

  validateRegisterEmail(fromBlur = false) {
    const input = document.getElementById("reg-email");
    if (!input) return false;
    const val = input.value.trim();
    if (!val) {
      if (fromBlur) this.setFieldError("reg-email", "reg-email-error", "Please enter your email address.");
      return false;
    }
    if (!this.isValidEmail(val)) {
      this.setFieldError("reg-email", "reg-email-error", "Enter a valid email address, e.g. name@example.com.");
      return false;
    }
    this.setFieldError("reg-email", "reg-email-error", "");
    return true;
  },

  validateRegisterPassword(fromBlur = false) {
    const input = document.getElementById("reg-pwd");
    if (!input) return false;
    const val = input.value;
    if (!val || val.length < 8) {
      if (fromBlur || val.length > 0) {
        this.setFieldError("reg-pwd", "reg-pwd-error", "Password must be at least 8 characters long.");
      }
      return false;
    }
    this.setFieldError("reg-pwd", "reg-pwd-error", "");
    return true;
  },

  async handleGoogleLogin(role) {
    if (this.authBusy) return;
    this.authBusy = true;
    this.authNotice = { type: "info", message: "Redirecting to Google sign-in..." };
    this.renderSignIn(document.getElementById("app"));

    try {
      const { error } = await Auth.signInWithGoogle(role);
      if (error) {
        const msg = String(error.message || "");
        const providerDisabled = /provider is not enabled|unsupported provider/i.test(msg);
        this.authNotice = {
          type: "error",
          message: providerDisabled
            ? "Google OAuth is not yet enabled in this Supabase project. Enable Google under Supabase Dashboard → Authentication → Providers → Google, or sign in with Email & Password below."
            : (msg || "Could not start Google sign-in. Please try again.")
        };
        this.authBusy = false;
        this.renderSignIn(document.getElementById("app"));
      }
    } catch {
      this.authNotice = { type: "error", message: "Unable to connect to Google authentication right now." };
      this.authBusy = false;
      this.renderSignIn(document.getElementById("app"));
    }
  },

  async handlePasswordLogin(role) {
    const emailOk = this.validateLoginEmail(true);
    const pwdOk = this.validateLoginPassword(true);
    if (!emailOk || !pwdOk) {
      const firstInvalid = document.querySelector("#login-form [aria-invalid='true']");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const email = document.getElementById("login-email").value.trim().toLowerCase();
    const password = document.getElementById("login-pwd").value;
    const setupMfa = !!document.getElementById("login-mfa-toggle")?.checked;

    this.authBusy = true;
    this.authNotice = null;
    this.redirectToMfaSetup = setupMfa;
    this.renderSignIn(document.getElementById("app"));

    try {
      const { data, error } = await Auth.signInWithPassword({ email, password });
      this.authBusy = false;

      if (error) {
        const msg = String(error.message || "");
        const unconfirmed = /email not confirmed/i.test(msg);
        this.redirectToMfaSetup = false;
        this.authNotice = {
          type: "error",
          message: unconfirmed
            ? `Please confirm ${email} using the verification link sent to your inbox before signing in.`
            : (/invalid login credentials/i.test(msg)
              ? "Incorrect email or password. Please check your credentials and try again."
              : (msg || "Sign-in failed. Please try again.")),
          resendEmail: unconfirmed ? email : null
        };
        this.renderSignIn(document.getElementById("app"));
        return;
      }

      if (data?.session) {
        await this.hydrateAuthSession(data.session, "SIGNED_IN");
        this.handleRoute();
      }
    } catch {
      this.authBusy = false;
      this.redirectToMfaSetup = false;
      this.authNotice = { type: "error", message: "Network error while signing in. Please try again." };
      this.renderSignIn(document.getElementById("app"));
    }
  },

  async handleRegister(role) {
    const nameOk = this.validateRegisterName(true);
    const emailOk = this.validateRegisterEmail(true);
    const pwdOk = this.validateRegisterPassword(true);
    if (!nameOk || !emailOk || !pwdOk) {
      const firstInvalid = document.querySelector("#register-form [aria-invalid='true']");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const name = document.getElementById("reg-name").value.trim();
    const email = document.getElementById("reg-email").value.trim().toLowerCase();
    const password = document.getElementById("reg-pwd").value;
    const roleLabel = role === "mentor" ? "Mentor" : "Student";

    this.authBusy = true;
    this.authNotice = null;
    this.renderSignIn(document.getElementById("app"));

    try {
      const { data, error } = await Auth.signUp({ email, password, name, role: roleLabel });
      this.authBusy = false;

      if (error) {
        this.authNotice = {
          type: "error",
          message: error.message || "Could not create your account. Please try again."
        };
        this.renderSignIn(document.getElementById("app"));
        return;
      }

      // Supabase returns an empty identities array if the email is already registered when confirmation is on
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        this.authStep = "login";
        this.authNotice = {
          type: "info",
          message: `An account with ${email} already exists. Please sign in or reset your password.`
        };
        window.location.hash = "#/signin";
        return;
      }

      if (data?.session) {
        await this.hydrateAuthSession(data.session, "SIGNED_IN");
        UI.toast(`Welcome to CareerMitra, ${name}!`, "success");
        this.handleRoute();
      } else {
        this.authStep = "login";
        this.authNotice = {
          type: "success",
          message: `Account created for ${name}! Check ${email} for a confirmation link, then sign in.`,
          resendEmail: email
        };
        window.location.hash = "#/signin";
      }
    } catch {
      this.authBusy = false;
      this.authNotice = { type: "error", message: "Network error while creating your account. Please try again." };
      this.renderSignIn(document.getElementById("app"));
    }
  },

  async handleResendConfirmation(email) {
    if (!email) return;
    const { error } = await Auth.resendConfirmation(email);
    if (error) {
      UI.toast(error.message || "Could not resend confirmation email.", "error");
      return;
    }
    UI.toast(`Confirmation link sent to ${email}.`, "success");
  },

  async handleSendResetLink() {
    const email = document.getElementById("reset-email")?.value.trim().toLowerCase();
    if (!email || !this.isValidEmail(email)) {
      this.authNotice = { type: "error", message: "Enter a valid email address, e.g. name@example.com." };
      this.renderSignIn(document.getElementById("app"));
      return;
    }

    this.authBusy = true;
    this.renderSignIn(document.getElementById("app"));
    const { error } = await Auth.resetPasswordForEmail(email);
    this.authBusy = false;

    if (error) {
      this.authNotice = { type: "error", message: error.message || "Could not send reset email." };
      this.renderSignIn(document.getElementById("app"));
      return;
    }

    this.authStep = "login";
    this.authNotice = {
      type: "success",
      message: `If an account exists for ${email}, a password reset link has been sent to your inbox.`
    };
    window.location.hash = "#/signin";
  },

  async handleCompletePasswordReset() {
    const newPassword = document.getElementById("new-reset-pwd")?.value || "";
    if (newPassword.length < 8) {
      this.authNotice = { type: "error", message: "Password must be at least 8 characters long." };
      this.renderSignIn(document.getElementById("app"));
      return;
    }

    this.authBusy = true;
    this.renderSignIn(document.getElementById("app"));
    const { error } = await Auth.updateUser({ password: newPassword });
    this.authBusy = false;

    if (error) {
      this.authNotice = { type: "error", message: error.message || "Could not update password." };
      this.renderSignIn(document.getElementById("app"));
      return;
    }

    this.isPasswordRecoveryMode = false;
    this.authStep = "login";
    this.authNotice = { type: "success", message: "Your password has been updated." };
    UI.toast("Password updated successfully!", "success");
    window.location.hash = AppState.auth.isLoggedIn ? "#/dashboard" : "#/signin";
  },

  handleOtpInput(index, el) {
    el.value = el.value.replace(/[^0-9]/g, "").slice(0, 1);
    if (el.value && index < 5) {
      const next = document.getElementById(`otp-${index + 1}`);
      if (next) next.focus();
    }
  },

  handleOtpKeydown(index, e) {
    if (e.key === "Backspace" && !e.target.value && index > 0) {
      const prev = document.getElementById(`otp-${index - 1}`);
      if (prev) prev.focus();
    }
  },

  async handleMfaVerify() {
    const factorId = AppState.auth.user?.mfaFactorId;
    if (!factorId) {
      this.backToLogin();
      return;
    }
    const entered = [0, 1, 2, 3, 4, 5].map(i => document.getElementById(`otp-${i}`)?.value || "").join("");
    if (entered.length < 6) {
      this.authNotice = { type: "error", message: "Enter all 6 digits from your authenticator app." };
      this.renderSignIn(document.getElementById("app"));
      return;
    }

    this.authBusy = true;
    this.renderSignIn(document.getElementById("app"));
    const { error } = await Auth.mfa.challengeAndVerify(factorId, entered);
    this.authBusy = false;

    if (error) {
      this.authNotice = { type: "error", message: error.message || "Incorrect verification code. Please try again." };
      this.renderSignIn(document.getElementById("app"));
      return;
    }

    AppState.setMfaState({ enabled: true, factorId, requiresChallenge: false });
    this.authStep = "login";
    this.authNotice = null;
    UI.toast(`Welcome back, ${AppState.auth.user?.name || ""}!`, "success");
    window.location.hash = this.postLoginHash || "#/dashboard";
    this.postLoginHash = null;
  },

  /* ========================================================================
     9. ABOUT, REVIEWS, HELP, TEAM
     ======================================================================== */
  renderAbout(container) {
    container.innerHTML = `
      <div class="page-banner">
        <div class="container" style="max-width: 900px;">
          <span class="badge badge-emerald" style="margin-bottom: 0.5rem;">About Us</span>
          <h1 style="font-size: 2.5rem; margin-bottom: 0;">Empowering India's Next Generation of Engineers</h1>
        </div>
      </div>
      <div class="container" style="padding: 3rem 0; max-width: 900px;">
        <p style="font-size: 1.15rem; color: var(--muted-text); line-height: 1.7; margin-bottom: 1rem;">
          Over 60% of students graduating from polytechnic diplomas and rural schools face predatory counseling agencies charging exorbitant fees for basic admission lists. CareerMitra was founded to democratize transparent college outcome metrics and direct senior mentorship.
        </p>
        <p style="font-size: 1rem; color: var(--muted-text); line-height: 1.7; margin-bottom: 2rem;">
          We started as a small pilot in Nashik in 2024, connecting a handful of diploma students to seniors already studying at VJTI and COEP. What we heard back was consistent: students weren't short on ambition, they were short on someone honest to ask. CareerMitra exists to be that someone, at a price a student can actually afford, in a language their family understands.
        </p>

        <!-- Impact Stats -->
        <div class="card" style="background: linear-gradient(145deg, var(--surface) 0%, var(--primary-light) 100%); border: 1.5px solid var(--primary-border); margin-bottom: 2.5rem;">
          <span style="font-size: 0.75rem; font-weight: 700; color: var(--primary); text-transform: uppercase; letter-spacing: 0.05em;">Our Impact So Far</span>
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 1.25rem; margin-top: 1rem;">
            ${IMPACT_STATS.map(s => `
              <div>
                <div style="font-size: 1.65rem; font-weight: 800; color: var(--primary); font-family: var(--font-display);">${s.value}</div>
                <div style="font-size: 0.85rem; font-weight: 600; margin-top: 0.15rem;">${s.label}</div>
                <div style="font-size: 0.78rem; color: var(--muted-text); margin-top: 0.25rem; line-height: 1.4;">${s.desc}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <h2 style="font-size: 1.5rem; margin-bottom: 1rem;">What We Focus On</h2>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 2.5rem;">
          <div class="card">
            <h3>Rural & Vernacular First</h3>
            <p style="color: var(--muted-text); font-size: 0.9rem; margin-top: 0.4rem;">
              Mentorship available in Marathi, Hindi, and English with zero educational jargon.
            </p>
          </div>
          <div class="card">
            <h3>Outcome-Aware Pricing</h3>
            <p style="color: var(--muted-text); font-size: 0.9rem; margin-top: 0.4rem;">
              Every session is capped at transparent, affordable student rates from ₹149.
            </p>
          </div>
          <div class="card">
            <h3>DSE Lateral Entry Clarity</h3>
            <p style="color: var(--muted-text); font-size: 0.9rem; margin-top: 0.4rem;">
              We flag which colleges actually accept polytechnic Direct Second Year entry before a student wastes an application.
            </p>
          </div>
          <div class="card">
            <h3>Verified, Not Anonymous</h3>
            <p style="color: var(--muted-text); font-size: 0.9rem; margin-top: 0.4rem;">
              Every mentor is a real, named senior with a verified badge, not an anonymous "counselor" account.
            </p>
          </div>
        </div>

        <div class="card" style="text-align: center; padding: 2rem;">
          <h3 style="font-size: 1.25rem; margin-bottom: 0.5rem;">Have a question before you start?</h3>
          <p style="color: var(--muted-text); font-size: 0.9rem; margin-bottom: 1rem;">Our Help Center covers FAQs, or you can reach a real person through Customer Care.</p>
          <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
            <a href="#/help" class="btn btn-outline btn-sm">Visit Help Center</a>
            <a href="#/customer-care" class="btn btn-primary btn-sm">Contact Customer Care</a>
          </div>
        </div>

        <!-- Learn More Accordion: Website Info / Problems Solved -->
        <h2 style="font-size: 1.5rem; margin: 2.5rem 0 1rem;">Learn More</h2>
        <div style="display: flex; flex-direction: column; gap: 1rem;">
          ${this.renderAboutAccordionItem(0, "Complete Website Information", "info",
            `<p style="color: var(--muted-text); line-height: 1.7; margin-bottom: 1rem;">
              CareerMitra is a single platform that ties together everything a diploma, degree, or rural engineering aspirant needs to make one good decision at a time: who to ask, which college actually fits their eligibility, what it will really cost, and which scholarships they qualify for.
            </p>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 1.25rem;">
              <div style="background: var(--soft); padding: 0.85rem; border-radius: var(--radius-sm);"><strong>Mentor Marketplace</strong><p style="font-size: 0.82rem; color: var(--muted-text); margin-top: 0.25rem;">Book verified seniors by match, rating, location, or price.</p></div>
              <div style="background: var(--soft); padding: 0.85rem; border-radius: var(--radius-sm);"><strong>College ROI Hub</strong><p style="font-size: 0.82rem; color: var(--muted-text); margin-top: 0.25rem;">Compare tuition, placement CTC, and living costs side by side.</p></div>
              <div style="background: var(--soft); padding: 0.85rem; border-radius: var(--radius-sm);"><strong>Scholarship Matching</strong><p style="font-size: 0.82rem; color: var(--muted-text); margin-top: 0.25rem;">Eligibility calculator across 9 government & private grants.</p></div>
              <div style="background: var(--soft); padding: 0.85rem; border-radius: var(--radius-sm);"><strong>Career Roadmap</strong><p style="font-size: 0.82rem; color: var(--muted-text); margin-top: 0.25rem;">A trackable, milestone-driven path from SSC to placement.</p></div>
            </div>
            <strong style="font-size: 0.92rem; display: block; margin-bottom: 0.5rem;">How it works, in 3 steps</strong>
            <ol style="padding-left: 1.1rem; color: var(--muted-text); font-size: 0.85rem; line-height: 1.9; margin-bottom: 1.25rem;">
              <li>Complete the 7-step profile wizard so mentor and college matches are ranked for your marks, stream, and budget — not generic.</li>
              <li>Book a mentor session or browse colleges/scholarships directly; every listing shows verified outcome data, not marketing copy.</li>
              <li>Track your progress on the Career Roadmap and shortlist colleges as you go — your decisions stay saved to your profile.</li>
            </ol>
            <strong style="font-size: 0.92rem; display: block; margin-bottom: 0.5rem;">Who this is for</strong>
            <p style="color: var(--muted-text); font-size: 0.85rem; line-height: 1.6; margin-bottom: 1.25rem;">
              Polytechnic diploma holders considering DSE lateral entry, 12th-pass students choosing between CET and JEE-based colleges, and rural or vernacular-first families who want admissions and scholarship guidance without agent fees or English-only jargon.
            </p>
            <strong style="font-size: 0.92rem; display: block; margin-bottom: 0.5rem;">Where the data comes from</strong>
            <p style="color: var(--muted-text); font-size: 0.85rem; line-height: 1.6;">
              College fee, placement, and cutoff figures are cross-checked against NIRF and state CET published data; mentors are manually verified before being listed; scholarship details are checked against the National Scholarship Portal, MahaDBT, and each program's official site.
            </p>`
          )}

          ${this.renderAboutAccordionItem(2, "Problems We've Solved", "shield",
            `<div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1.25rem;">
              ${PROBLEMS_SOLVED.map((p, i) => `
                <div style="background: var(--soft); padding: 1rem 1.25rem; border-radius: var(--radius-md); border-left: 3px solid var(--primary);">
                  <strong style="font-size: 0.9rem; display: block; margin-bottom: 0.3rem;">Problem ${i + 1}: ${p.problem}</strong>
                  <p style="font-size: 0.85rem; color: var(--foreground); margin-bottom: 0.35rem;"><strong>Our fix:</strong> ${p.solution}</p>
                  <p style="font-size: 0.82rem; color: var(--primary); font-weight: 600;">${p.outcome}</p>
                </div>
              `).join('')}
            </div>
            <p style="color: var(--muted-text); font-size: 0.85rem; line-height: 1.6;">
              Every one of these started as a specific complaint from a real student during our Nashik pilot, not a feature we assumed would be useful. If you run into a problem CareerMitra doesn't solve yet, <a href="#/customer-care" style="color: var(--primary); font-weight: 600;">tell Customer Care</a> — that's how the last four got built.
            </p>`
          )}
        </div>
      </div>
    `;

    if (this.aboutAutoExpand !== undefined && this.aboutAutoExpand !== null) {
      const targetIdx = this.aboutAutoExpand;
      this.aboutAutoExpand = null;
      setTimeout(() => {
        const card = document.getElementById(`about-acc-card-${targetIdx}`);
        if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  },

  renderAboutAccordionItem(idx, title, icon, bodyHtml) {
    const autoOpen = this.aboutAutoExpand === idx;
    return `
      <div class="card" id="about-acc-card-${idx}" style="padding: 0; overflow: visible;">
        <button class="about-accordion-header" onclick="App.toggleAboutAccordion(${idx})">
          <span style="display: flex; align-items: center; gap: 0.65rem;">
            <span style="color: var(--primary);">${UI.icon(icon, 18)}</span>
            <strong style="font-size: 1.02rem;">${title}</strong>
          </span>
          <span id="about-acc-chevron-${idx}" style="color: var(--muted-text); transition: transform 0.2s; ${autoOpen ? 'transform: rotate(180deg);' : ''}">${UI.icon("chevronDown", 18)}</span>
        </button>
        <div id="about-acc-${idx}" class="about-accordion-body" style="display: ${autoOpen ? 'block' : 'none'};">
          ${bodyHtml}
        </div>
      </div>
    `;
  },

  toggleAboutAccordion(idx) {
    const body = document.getElementById(`about-acc-${idx}`);
    const chevron = document.getElementById(`about-acc-chevron-${idx}`);
    if (!body) return;
    const isOpen = body.style.display !== "none";
    body.style.display = isOpen ? "none" : "block";
    if (chevron) chevron.style.transform = isOpen ? "rotate(0deg)" : "rotate(180deg)";
  },

  // Navigate to a page from a nav dropdown, optionally auto-expanding an
  // About accordion panel or scrolling to a specific element once rendered.
  navFrom(hash, opts = {}) {
    if (opts.expandAbout !== undefined) this.aboutAutoExpand = opts.expandAbout;
    window.location.hash = hash;
    if (opts.scrollId) {
      setTimeout(() => {
        const el = document.getElementById(opts.scrollId);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  },

  renderReviews(container) {
    container.innerHTML = `
      <div class="container" style="padding: 3rem 0;">
        <div style="text-align: center; max-width: 600px; margin: 0 auto 2.5rem;">
          <span class="badge badge-amber" style="margin-bottom: 0.5rem;">Verified Feedback</span>
          <h1 style="font-size: 2.25rem;">What Students Say</h1>
          <p style="color: var(--muted-text); margin-top: 0.5rem;">Real students, real towns, real outcomes.</p>
        </div>

        <div id="rating-chart">${this.renderRatingChart(REVIEWS_DATA)}</div>

        <div class="card" id="write-review-form" style="max-width: 640px; margin: 0 auto 3rem;">
          <h3 style="margin-bottom: 0.25rem;">Write a Review</h3>
          <p style="font-size: 0.85rem; color: var(--muted-text); margin-bottom: 1rem;">Submitted reviews are saved live and shown to future students.</p>
          <form onsubmit="event.preventDefault(); App.submitReview();">
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; margin-bottom: 0.85rem;">
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.3rem;">Your Name</label>
                <input class="text-input" id="rev-name" placeholder="e.g. Sanika More" required>
              </div>
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.3rem;">Town / City</label>
                <input class="text-input" id="rev-location" placeholder="e.g. Jalgaon" required>
              </div>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; margin-bottom: 0.85rem;">
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.3rem;">Stream</label>
                <input class="text-input" id="rev-stream" placeholder="e.g. Mechanical" required>
              </div>
              <div>
                <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.3rem;">Rating</label>
                <select class="text-input" id="rev-rating">
                  <option value="5">5 - Excellent</option>
                  <option value="4">4 - Good</option>
                  <option value="3">3 - Okay</option>
                </select>
              </div>
            </div>
            <div style="margin-bottom: 1rem;">
              <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.3rem;">Your Experience</label>
              <textarea class="text-input" id="rev-text" rows="3" placeholder="Tell future students what helped you most..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%;" id="rev-submit-btn">Submit Review</button>
          </form>
        </div>

        <div id="reviews-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem;">
          ${REVIEWS_DATA.map(r => this.renderReviewCard(r)).join('')}
        </div>
        <p id="reviews-live-note" style="text-align:center; font-size:0.8rem; color: var(--muted-text); margin-top:1.5rem;"></p>
      </div>
    `;

    this.loadLiveReviews();
  },

  renderRatingChart(list) {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    list.forEach((r) => { if (counts[r.rating] !== undefined) counts[r.rating]++; });
    const total = list.length || 1;
    const avg = list.length ? (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1) : "0.0";

    return `
      <div class="card" style="max-width: 640px; margin: 0 auto 2.5rem;">
        <span style="font-size: 0.75rem; font-weight: 700; color: var(--primary); text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 1rem;">Rating Breakdown</span>
        <div style="display: flex; align-items: center; gap: 1.75rem; flex-wrap: wrap;">
          <div style="text-align: center; flex-shrink: 0;">
            <div style="font-size: 2.5rem; font-weight: 800; color: var(--primary); font-family: var(--font-display); line-height: 1;">${avg}</div>
            <div style="color: var(--amber); display: flex; gap: 0.15rem; justify-content: center; margin: 0.35rem 0;">${Array(Math.round(avg)).fill(UI.icon("star", 14)).join('')}</div>
            <div style="font-size: 0.78rem; color: var(--muted-text);">${list.length} review${list.length === 1 ? '' : 's'}</div>
          </div>
          <div style="flex: 1; min-width: 220px; display: flex; flex-direction: column; gap: 0.45rem;">
            ${[5, 4, 3, 2, 1].map((star) => {
              const count = counts[star];
              const pct = Math.round((count / total) * 100);
              return `
                <div style="display: flex; align-items: center; gap: 0.6rem; font-size: 0.8rem;">
                  <span style="width: 40px; flex-shrink: 0; display: flex; align-items: center; gap: 0.2rem;">${star} ${UI.icon("star", 11)}</span>
                  <div style="flex: 1; height: 8px; background: var(--border); border-radius: 9999px; overflow: hidden;">
                    <div style="width: ${pct}%; height: 100%; background: var(--amber); border-radius: 9999px;"></div>
                  </div>
                  <span style="width: 26px; flex-shrink: 0; color: var(--muted-text); text-align: right;">${count}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  },

  renderReviewCard(r) {
    return `
      <div class="card">
        <div style="display: flex; gap: 0.25rem; color: var(--amber); margin-bottom: 0.75rem;">
          ${Array(r.rating).fill(UI.icon("star", 16)).join('')}
        </div>
        <p style="font-size: 0.95rem; line-height: 1.6; margin-bottom: 1.25rem;">"${r.text}"</p>
        <div style="border-top: 1px solid var(--border); padding-top: 0.75rem; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <strong>${r.name}</strong>
            <span style="display: block; font-size: 0.8rem; color: var(--muted-text);">${r.location} • ${r.stream}</span>
          </div>
          <span class="badge badge-emerald" style="font-size: 0.7rem;">${r.tag || 'Verified Student'}</span>
        </div>
      </div>
    `;
  },

  async loadLiveReviews() {
    const note = document.getElementById("reviews-live-note");
    if (!Backend.isConnected()) return;
    try {
      const live = await Backend.reviews.list();
      const grid = document.getElementById("reviews-grid");
      const chart = document.getElementById("rating-chart");
      if (live.length && grid) {
        grid.innerHTML = live.map(r => this.renderReviewCard(r)).join('') + REVIEWS_DATA.map(r => this.renderReviewCard(r)).join('');
        if (note) note.textContent = `${live.length} review${live.length === 1 ? '' : 's'} loaded live from the CareerMitra database.`;
        if (chart) chart.innerHTML = this.renderRatingChart([...live, ...REVIEWS_DATA]);
      }
    } catch (err) {
      console.error("Failed to load live reviews:", err);
    }
  },

  async submitReview() {
    const btn = document.getElementById("rev-submit-btn");
    const name = document.getElementById("rev-name")?.value.trim();
    const location = document.getElementById("rev-location")?.value.trim();
    const stream = document.getElementById("rev-stream")?.value.trim();
    const rating = parseInt(document.getElementById("rev-rating")?.value || "5", 10);
    const text = document.getElementById("rev-text")?.value.trim();

    if (!name || !location || !stream || !text) {
      UI.toast("Please fill in every field.", "error");
      return;
    }
    if (!Backend.isConnected()) {
      UI.toast("Backend not connected — review not saved.", "error");
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "Submitting..."; }
    try {
      await Backend.reviews.add({ name, location, stream, rating, text, tag: "New Review" });
      UI.toast(`Thanks ${name}! Your review is live.`, "success");
      this.renderReviews(document.getElementById("app"));
    } catch (err) {
      UI.toast("Could not submit your review. Please check your Supabase table setup and try again.", "error");
      if (btn) { btn.disabled = false; btn.textContent = "Submit Review"; }
    }
  },

  renderHelp(container) {
    container.innerHTML = `
      <div class="container" style="padding: 3rem 0; max-width: 800px;">
        <span class="badge badge-sky" style="margin-bottom: 0.5rem;">Help Center</span>
        <h1 style="font-size: 2.25rem; margin-bottom: 2rem;">Frequently Asked Questions</h1>

        <div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 2.5rem;">
          ${HELP_FAQS.map((faq, idx) => `
            <div class="card" style="padding: 1.25rem; cursor: pointer;" onclick="document.getElementById('faq-ans-${idx}').style.display = document.getElementById('faq-ans-${idx}').style.display === 'none' ? 'block' : 'none';">
              <strong style="font-size: 1.05rem; display: flex; justify-content: space-between; align-items: center;">
                ${faq.q}
                <span>+</span>
              </strong>
              <div id="faq-ans-${idx}" style="margin-top: 0.75rem; font-size: 0.9rem; color: var(--muted-text); line-height: 1.6;">
                ${faq.a}
              </div>
            </div>
          `).join('')}
        </div>

        <div class="card" style="display: flex; flex-wrap: wrap; gap: 1.5rem; align-items: center; justify-content: space-between; background-color: var(--soft);">
          <div>
            <h3 style="font-size: 1.1rem; margin-bottom: 0.25rem;">Didn't find your answer?</h3>
            <p style="color: var(--muted-text); font-size: 0.9rem;">Reach a real person for account issues or general questions.</p>
          </div>
          <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
            <a href="#/customer-care" class="btn btn-outline btn-sm">${UI.icon("headset", 15)} Customer Care</a>
            <a href="#/customer-support" class="btn btn-primary btn-sm">${UI.icon("lifeBuoy", 15)} Customer Support</a>
          </div>
        </div>
      </div>
    `;
  },

  renderCustomerCare(container) {
    this.renderSupportPage(container, {
      category: "Customer Care",
      badge: "badge-emerald",
      icon: "headset",
      title: "Customer Care",
      description: "General questions about your profile, mentor matches, colleges, or scholarships — our care team typically responds within one business day.",
      formIdPrefix: "care"
    });
  },

  renderCustomerSupport(container) {
    this.renderSupportPage(container, {
      category: "Customer Support",
      badge: "badge-sky",
      icon: "lifeBuoy",
      title: "Customer Support",
      description: "Technical issues, booking or payment problems, or something not working as expected — flag it here and our support team will investigate.",
      formIdPrefix: "support"
    });
  },

  renderSupportPage(container, cfg) {
    container.innerHTML = `
      <div class="container" style="padding: 3rem 0; max-width: 640px;">
        <span class="badge ${cfg.badge}" style="margin-bottom: 0.5rem;">${UI.icon(cfg.icon, 14)} ${cfg.category}</span>
        <h1 style="font-size: 2.25rem; margin-bottom: 0.5rem;">${cfg.title}</h1>
        <p style="color: var(--muted-text); margin-bottom: 2rem; line-height: 1.6;">${cfg.description}</p>

        <div class="card">
          <form onsubmit="event.preventDefault(); App.submitSupportTicket('${cfg.category}', '${cfg.formIdPrefix}');">
            <div style="margin-bottom: 1rem;">
              <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:0.35rem;">Your Name</label>
              <input class="text-input" id="${cfg.formIdPrefix}-name" placeholder="Full name" required>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; margin-bottom: 1rem;">
              <div>
                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:0.35rem;">Email</label>
                <input type="email" class="text-input" id="${cfg.formIdPrefix}-email" placeholder="you@example.com" required>
              </div>
              <div>
                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:0.35rem;">Phone (optional)</label>
                <input class="text-input" id="${cfg.formIdPrefix}-phone" placeholder="+91 ...">
              </div>
            </div>
            <div style="margin-bottom: 1.5rem;">
              <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:0.35rem;">How can we help?</label>
              <textarea class="text-input" id="${cfg.formIdPrefix}-message" rows="4" placeholder="Describe your question or issue in detail..." required></textarea>
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%;" id="${cfg.formIdPrefix}-submit-btn">Send to ${cfg.category}</button>
          </form>
        </div>
      </div>
    `;
  },

  async submitSupportTicket(category, prefix) {
    const btn = document.getElementById(`${prefix}-submit-btn`);
    const name = document.getElementById(`${prefix}-name`)?.value.trim();
    const email = document.getElementById(`${prefix}-email`)?.value.trim();
    const phone = document.getElementById(`${prefix}-phone`)?.value.trim();
    const message = document.getElementById(`${prefix}-message`)?.value.trim();

    if (!name || !email || !message) {
      UI.toast("Please fill in the required fields.", "error");
      return;
    }
    if (!Backend.isConnected()) {
      UI.toast("Backend not connected — message not saved.", "error");
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "Sending..."; }
    try {
      await Backend.support.submit({ category, name, email, phone, message });
      UI.toast(`Thanks ${name}! Your message reached our ${category} team.`, "success");
      window.location.hash = "#/help";
    } catch (err) {
      UI.toast("Could not send your message. Please check your Supabase table setup and try again.", "error");
      if (btn) { btn.disabled = false; btn.textContent = `Send to ${category}`; }
    }
  },

  renderTeam(container) {
    const team = TEAM_MEMBERS;

    container.innerHTML = `
      <div class="container" style="padding: 3rem 0;">
        <span class="badge badge-emerald" style="margin-bottom: 0.5rem;">Team Members</span>
        <h1 style="font-size: 2.25rem; margin-bottom: 2rem;">CareerMitra Hackathon Project Team</h1>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.5rem;">
          ${team.map(t => `
            <div class="card" style="text-align: center; padding: 2rem;">
              <div class="avatar avatar-emerald" style="margin: 0 auto 1rem; width: 64px; height: 64px; font-size: 1.3rem;">
                ${t.initials || 'CM'}
              </div>
              <h3 style="font-size: 1.2rem;">${t.role}</h3>
              <span style="font-size: 0.85rem; color: var(--primary); font-weight: 600;">${t.lead}</span>
              <p style="color: var(--muted-text); font-size: 0.85rem; margin-top: 0.5rem;">${t.desc}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  },

  /* ========================================================================
     10. INTERACTIVE MODALS & DRAWERS (BOOKING & MESSAGING)
     ======================================================================== */
  openBooking(mentorId) {
    const mentor = MENTORS_DATA.find(m => m.id === mentorId);
    if (!mentor) return;

    let backdrop = document.getElementById("booking-modal");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "booking-modal";
      backdrop.className = "modal-backdrop";
      document.body.appendChild(backdrop);
    }

    backdrop.innerHTML = `
      <div class="modal-content">
        <button class="modal-close" onclick="document.getElementById('booking-modal').classList.remove('open')">✕</button>

        <span class="badge badge-emerald" style="margin-bottom: 0.5rem;">Schedule 1-on-1 Consultation</span>
        <h2 style="font-size: 1.4rem; margin-bottom: 0.25rem;">Book Session with ${mentor.name}</h2>
        <p style="font-size: 0.85rem; color: var(--muted-text); margin-bottom: 1.25rem;">
          ${mentor.title} • ₹${mentor.price} for 20-min private slot
        </p>

        <form onsubmit="event.preventDefault(); App.submitBooking('${mentor.id}');">
          <div style="margin-bottom: 1rem;">
            <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem;">Select Slot</label>
            <select class="text-input" id="bkg-slot">
              ${mentor.availableSlots.map(s => `<option value="${s}">${s}</option>`).join('')}
            </select>
          </div>

          <div style="margin-bottom: 1rem;">
            <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem;">Session Mode</label>
            <select class="text-input" id="bkg-type">
              <option value="Google Meet Video Call">Google Meet Video Call (Recommended)</option>
              <option value="Phone Call">WhatsApp / Phone Call</option>
              <option value="Option Form Review">Document & Form Review</option>
            </select>
          </div>

          <div style="margin-bottom: 1.5rem;">
            <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem;">What is your primary question or constraint?</label>
            <textarea class="text-input" id="bkg-topic" rows="3" placeholder="e.g. Which college should I rank first between VJTI and SPIT with my 88% diploma aggregate?" required></textarea>
          </div>

          <div style="background: var(--soft); padding: 0.85rem; border-radius: var(--radius-md); margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 0.85rem;">Total Payable (Demo):</span>
            <strong style="font-size: 1.15rem; color: var(--primary);">₹${mentor.price}</strong>
          </div>

          <button type="submit" class="btn btn-primary" style="width: 100%;">
            Confirm & Reserve Slot
          </button>
        </form>
      </div>
    `;

    setTimeout(() => backdrop.classList.add("open"), 10);
  },

  submitBooking(mentorId) {
    const mentor = MENTORS_DATA.find(m => m.id === mentorId);
    const slot = document.getElementById("bkg-slot")?.value;
    const type = document.getElementById("bkg-type")?.value;
    const topic = document.getElementById("bkg-topic")?.value;

    AppState.addBooking({
      id: "bkg-" + Date.now(),
      mentorId,
      mentorName: mentor.name,
      date: new Date().toISOString().split("T")[0],
      slot,
      type,
      topic,
      status: "Confirmed",
      bookedAt: new Date().toISOString()
    });

    document.getElementById("booking-modal").classList.remove("open");
    UI.toast(`Session confirmed with ${mentor.name}! Check 'Your Scheduled Calls'.`, "success");

    // Mirror the booking into Supabase so it shows up in the user's bookings table
    Backend.bookings.add({
      userId: AppState.auth.user?.uid || null,
      mentorId,
      mentorName: mentor.name,
      slot,
      type,
      topic,
      status: "Confirmed"
    }).catch(() => console.error("Failed to sync booking to Supabase."));

    // Re-render mentors page if active
    if (window.location.hash.startsWith("#/mentors")) {
      this.renderMentors(document.getElementById("app"));
    }
  },

  openChat(mentorId) {
    const mentor = MENTORS_DATA.find(m => m.id === mentorId);
    if (!mentor) return;

    let drawer = document.getElementById("chat-drawer");
    if (!drawer) {
      drawer = document.createElement("div");
      drawer.id = "chat-drawer";
      drawer.className = "chat-drawer";
      document.body.appendChild(drawer);
    }

    const messages = AppState.messages[mentorId] || [];

    drawer.innerHTML = `
      <div class="chat-header">
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <div class="avatar avatar-${mentor.accent}" style="width: 38px; height: 38px; font-size: 0.9rem;">${mentor.initials}</div>
          <div>
            <strong style="font-size: 0.95rem; display: block;">${mentor.name}</strong>
            <span style="font-size: 0.75rem; color: var(--primary);">● Online for questions</span>
          </div>
        </div>
        <button class="icon-btn" onclick="document.getElementById('chat-drawer').classList.remove('open')">✕</button>
      </div>

      <div class="chat-messages" id="chat-messages-container">
        ${messages.map(m => `
          <div class="chat-bubble ${m.sender}">
            ${m.text}
            <div style="font-size: 0.65rem; opacity: 0.7; text-align: right; margin-top: 0.2rem;">${m.time}</div>
          </div>
        `).join('')}
      </div>

      <form class="chat-input-bar" onsubmit="event.preventDefault(); App.sendChatMessage('${mentor.id}');">
        <input type="text" id="chat-text-input" class="text-input" placeholder="Type a message to ${mentor.name}..." autocomplete="off" required>
        <button type="submit" class="btn btn-primary" style="padding: 0.5rem 1rem;">Send</button>
      </form>
    `;

    setTimeout(() => drawer.classList.add("open"), 10);
  },

  sendChatMessage(mentorId) {
    const input = document.getElementById("chat-text-input");
    if (!input || !input.value.trim()) return;
    const text = input.value.trim();
    input.value = "";

    AppState.sendMessage(mentorId, text);
    this.refreshChatMessages(mentorId);

    // Auto-scroll to bottom
    const c = document.getElementById("chat-messages-container");
    if (c) c.scrollTop = c.scrollHeight;
  },

  refreshChatMessages(mentorId) {
    const c = document.getElementById("chat-messages-container");
    if (!c) return;
    const messages = AppState.messages[mentorId] || [];
    c.innerHTML = messages.map(m => `
      <div class="chat-bubble ${m.sender}">
        ${m.text}
        <div style="font-size: 0.65rem; opacity: 0.7; text-align: right; margin-top: 0.2rem;">${m.time}</div>
      </div>
    `).join('');
    c.scrollTop = c.scrollHeight;
  },

  toggleCollegeBookmark(collegeId) {
    const isNow = AppState.toggleBookmark(collegeId);
    UI.toast(isNow ? "College added to your shortlist!" : "Removed from shortlist", "info");
    const appEl = document.getElementById("app");
    if (window.location.hash.startsWith("#/colleges")) {
      this.handleRoute();
    }
    this.syncProfileToBackend();
  },

  async handleLogout() {
    const name = AppState.auth.user?.name || "";
    this.mfaEnrollData = null;
    this.postLoginHash = null;
    this.redirectToMfaSetup = false;
    this.authStep = "login";
    this.authNotice = { type: "info", message: "You have been signed out cleanly." };
    await Auth.signOut();
    AppState.clearSession();
    UI.toast(`Signed out${name ? ` — see you soon, ${name}!` : ""}`, "info");
    window.location.hash = "#/signin";
  },

  async handleSwitchAccount() {
    this.mfaEnrollData = null;
    this.postLoginHash = null;
    this.redirectToMfaSetup = false;
    this.authStep = "login";
    this.authNotice = {
      type: "info",
      message: "Signed out of the previous account. Sign in with another Student or Mentor account."
    };
    await Auth.signOut();
    AppState.clearSession();
    window.location.hash = "#/signin";
  },

  toggleDropdown(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const willOpen = !el.classList.contains("open");
    // Close every other open dropdown first
    document.querySelectorAll(".nav-dropdown.open").forEach((dd) => dd.classList.remove("open"));
    if (willOpen) el.classList.add("open");
  }
};

// Global mentor-reply event listener to auto-refresh open chat
window.addEventListener("mentor-reply", (e) => {
  App.refreshChatMessages(e.detail.mentorId);
});

// Initialize on DOM ready
document.addEventListener("DOMContentLoaded", () => App.init());
