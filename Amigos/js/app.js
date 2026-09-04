/**
 * CareerMitra - Main Application & Controller
 */

const App = {
  activeCollegeTab: "map",
  activeLivingExpense: 8500,
  collegeAreaFilter: "All Clusters",
  collegeSearchQuery: "",
  collegePathwayFilter: "All Pathways",
  collegeBudgetFilter: 600000,
  collegeSortBy: "placement",

  init() {
    // Initial listeners
    window.addEventListener("hashchange", () => this.handleRoute());
    AppState.subscribe((type, data) => this.handleStateChange(type, data));

    // Global Click Handler for theme toggle & user actions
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

    // Render initial route immediately with built-in data so the page
    // never looks empty while we wait on the network.
    this.handleRoute();

    // Then quietly hydrate mentors/opportunities from Supabase, if connected.
    this.hydrateFromBackend();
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
    const hash = window.location.hash || "#/";
    const appEl = document.getElementById("app");
    const headerContainer = document.getElementById("header-container");
    const footerContainer = document.getElementById("footer-container");

    if (headerContainer) headerContainer.innerHTML = UI.renderHeader();
    if (footerContainer) footerContainer.innerHTML = UI.renderFooter();

    window.scrollTo({ top: 0, behavior: "smooth" });

    // Route dispatching
    if (hash === "#/" || hash === "") {
      this.renderHome(appEl);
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
    } else if (hash === "#/about") {
      this.renderAbout(appEl);
    } else if (hash === "#/reviews") {
      this.renderReviews(appEl);
    } else if (hash === "#/help") {
      this.renderHelp(appEl);
    } else if (hash === "#/customer-care") {
      this.renderCustomerCare(appEl);
    } else if (hash === "#/customer-support") {
      this.renderCustomerSupport(appEl);
    } else if (hash === "#/team") {
      this.renderTeam(appEl);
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
    const p = AppState.profile;
    const skillEntries = Object.entries(p.skills || {});
    const stepsCompleted = Math.min(AppState.onboardingStep + 1, 7);

    container.innerHTML = `
      <div class="container" style="padding: 2.5rem 0; max-width: 920px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 2rem;">
          <div>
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
    if (!AppState.auth.isLoggedIn) {
      window.location.hash = "#/signin";
      this.renderSignIn(container);
      return;
    }
    const user = AppState.auth.user;

    container.innerHTML = `
      <div class="container" style="padding: 3rem 0; display: flex; justify-content: center;">
        <div class="my-profile-card">
          <div class="my-profile-header">
            <div class="avatar avatar-emerald my-profile-avatar">${user.avatar}</div>
            <strong class="my-profile-name">${user.name}</strong>
            <span class="my-profile-email">${user.email}</span>
            <div style="margin-top: 0.6rem; display: flex; gap: 0.4rem; justify-content: center; flex-wrap: wrap;">
              <span class="badge badge-emerald">${user.role}</span>
              ${user.mfaEnabled ? `<span class="badge badge-sky">${UI.icon("shield", 11)} 2FA On</span>` : `<span class="badge badge-outline">2FA Off</span>`}
            </div>
          </div>

          <div class="my-profile-actions">
            <div class="my-profile-action-row" style="cursor: default;">
              <span class="nav-dropdown-item-icon">${UI.icon("info", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem; margin-bottom: 0.5rem;">Customize Profile</strong>
                <form onsubmit="event.preventDefault(); App.handleRenameProfile();" style="display: flex; gap: 0.5rem;">
                  <input type="text" id="profile-name-input" class="text-input" value="${user.name}" style="font-size: 0.85rem; padding: 0.45rem 0.65rem;" required>
                  <button type="submit" class="btn btn-primary btn-sm" style="flex-shrink: 0;">Save</button>
                </form>
              </span>
            </div>

            <a href="#/my-profile" class="my-profile-action-row" onclick="App.toggleMfaFromProfile(); return false;">
              <span class="nav-dropdown-item-icon">${UI.icon("shield", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Two-Factor Authentication</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">${user.mfaEnabled ? "Enabled — tap to turn off" : "Disabled — tap to turn on"}</span>
              </span>
              <span class="badge ${user.mfaEnabled ? "badge-emerald" : "badge-outline"}" style="font-size: 0.68rem; flex-shrink: 0;">${user.mfaEnabled ? "ON" : "OFF"}</span>
            </a>

            <a href="#/signin" class="my-profile-action-row" onclick="App.authStep='forgot'; App.loginRole='${user.role === "Mentor" ? "mentor" : "student"}';">
              <span class="nav-dropdown-item-icon">${UI.icon("lock", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Passwords &amp; Autofill</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">Reset or change your password.</span>
              </span>
              <span style="color: var(--muted-text); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
            </a>

            <div class="my-profile-action-row" style="cursor: default;">
              <span class="nav-dropdown-item-icon">${UI.icon(user.loginMethod === "Google" ? "google" : "mail", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Login Method</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">Signed in with ${user.loginMethod || "Email & Password"}.</span>
              </span>
            </div>

            <a href="#/career-profile" class="my-profile-action-row">
              <span class="nav-dropdown-item-icon">${UI.icon("target", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Career Profile</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">View your academic details, skills, and interests.</span>
              </span>
              <span style="color: var(--muted-text); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
            </a>

            <a href="#/signin" class="my-profile-action-row" onclick="App.loginRole='${user.role === "Mentor" ? "student" : "mentor"}'; App.authStep='login';">
              <span class="nav-dropdown-item-icon">${UI.icon("users", 17)}</span>
              <span style="flex: 1; min-width: 0;">
                <strong style="display: block; font-size: 0.88rem;">Switch Account</strong>
                <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.1rem;">Sign in as a different student or mentor.</span>
              </span>
              <span style="color: var(--muted-text); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
            </a>

            <a href="#/" class="my-profile-action-row" onclick="App.handleLogout(); return false;" style="color: var(--amber);">
              <span class="nav-dropdown-item-icon" style="color: var(--amber);">${UI.icon("arrowRight", 17)}</span>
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

  toggleMfaFromProfile() {
    const enabled = AppState.toggleMfa();
    UI.toast(`Two-factor authentication ${enabled ? "enabled" : "disabled"}.`, "success");
    this.renderMyProfile(document.getElementById("app"));
  },

  handleRenameProfile() {
    const input = document.getElementById("profile-name-input");
    const newName = input?.value.trim();
    if (!newName) {
      UI.toast("Name cannot be empty.", "error");
      return;
    }
    AppState.updateUserName(newName);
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

  // Backs up the student's onboarding profile, shortlist, and roadmap
  // progress to Supabase (student_profiles table) whenever they're signed
  // in with an email. Silent, non-blocking — the site never reads this
  // back out, so a failure here never affects what the student sees.
  syncProfileToBackend() {
    const user = AppState.auth.user;
    if (!Backend.isConnected() || !AppState.auth.isLoggedIn || !user?.email) return;
    Backend.studentProfile.save({
      email: user.email,
      name: user.name,
      profile: AppState.profile,
      onboardingStep: AppState.onboardingStep,
      bookmarks: AppState.bookmarks,
      roadmapProgress: AppState.roadmapProgress
    }).catch((err) => console.error("Failed to sync profile to Supabase:", err));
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
     8. SIGN IN & ACCOUNT
     ======================================================================== */
  renderSignIn(container) {
    const role = this.loginRole || "student";
    const step = this.authStep || "login";

    container.innerHTML = `
      <div class="container" style="padding: 3rem 0; display: flex; justify-content: center;">
        <div class="login-shell">
          <div class="login-brand-panel">
            <div class="brand-icon logo-mark" style="width: 52px; height: 52px; margin-bottom: 1.25rem;">${UI.icon("logoMark", 30)}</div>
            <h2 style="font-size: 1.6rem; color: #ffffff; margin-bottom: 0.5rem;">CareerMitra</h2>
            <p style="color: rgba(255,255,255,0.85); font-size: 0.9rem; line-height: 1.6;">
              India's verified mentor marketplace for polytechnic, diploma, and rural engineering aspirants.
            </p>
            <ul style="margin-top: 1.5rem; display: flex; flex-direction: column; gap: 0.75rem; font-size: 0.85rem; color: rgba(255,255,255,0.92); list-style: none;">
              <li style="display:flex; gap:0.5rem; align-items:center;">${UI.icon("check", 16)} 120+ verified mentors</li>
              <li style="display:flex; gap:0.5rem; align-items:center;">${UI.icon("check", 16)} Transparent college ROI data</li>
              <li style="display:flex; gap:0.5rem; align-items:center;">${UI.icon("lock", 16)} Google sign-in &amp; 2FA supported</li>
            </ul>
          </div>

          <div class="login-form-panel">
            ${step === "login" ? `
              <div class="login-role-toggle">
                <button class="login-role-btn ${role === 'student' ? 'active' : ''}" onclick="App.setLoginRole('student')">${UI.icon("users", 16)} I'm a Student</button>
                <button class="login-role-btn ${role === 'mentor' ? 'active' : ''}" onclick="App.setLoginRole('mentor')">${UI.icon("headset", 16)} I'm a Mentor</button>
              </div>
              ${this.renderLoginForm(role)}
            ` : step === "forgot" ? this.renderForgotPasswordForm() : step === "firewall" ? this.renderFirewallForm() : this.renderMfaForm()}
          </div>
        </div>
      </div>
    `;
  },

  setLoginRole(role) {
    this.loginRole = role;
    this.authStep = "login";
    this.renderSignIn(document.getElementById("app"));
  },

  renderLoginForm(role) {
    const isStudent = role === "student";
    const demoMentors = MENTORS_DATA.filter(m => m.anonymous);

    return `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div class="brand-icon" style="margin: 0 auto 1rem; width: 48px; height: 48px;">${UI.icon(isStudent ? "users" : "headset", 24)}</div>
        <h2 style="font-size: 1.5rem;">Welcome back${isStudent ? "" : ", Mentor"}</h2>
        <p style="color: var(--muted-text); font-size: 0.85rem; margin-top: 0.3rem;">
          ${isStudent ? "Log in to access your shortlist, saved mentors, and verified scholarships." : "Log in to manage your mentor profile, bookings, and student messages."}
        </p>
      </div>

      <button type="button" class="google-btn" style="margin-bottom: 1.25rem;" onclick="App.handleGoogleLogin('${role}');">
        ${UI.icon("google", 18)} Continue with Google
      </button>

      <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1.25rem;">
        <div style="flex: 1; height: 1px; background: var(--border);"></div>
        <span style="font-size: 0.75rem; color: var(--muted-text); text-transform: uppercase;">OR</span>
        <div style="flex: 1; height: 1px; background: var(--border);"></div>
      </div>

      <form onsubmit="event.preventDefault(); App.handlePasswordLogin('${role}');">
        <div style="margin-bottom: 0.4rem;">
          <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem;">Email</label>
          <div class="input-with-icon">
            <span class="input-icon">${UI.icon("mail", 16)}</span>
            <input type="email" id="login-email" class="text-input" placeholder="you@example.com" value="${isStudent ? "student@careermitra.org" : "mentor@careermitra.org"}" oninput="App.validateLoginEmail()" onblur="App.validateLoginEmail()" required>
          </div>
          <div id="login-email-error" style="display: none; color: var(--red, #dc2626); font-size: 0.76rem; margin-top: 0.35rem;"></div>
        </div>

        <details style="margin-bottom: 1.1rem;">
          <summary style="cursor: pointer; font-size: 0.78rem; color: var(--primary); font-weight: 600; list-style: none; display: flex; align-items: center; gap: 0.3rem;">
            ${UI.icon("info", 13)} Email guidelines
          </summary>
          <ul style="margin: 0.5rem 0 0; padding-left: 1.2rem; font-size: 0.76rem; color: var(--muted-text); line-height: 1.7;">
            <li>Must be a valid address in the form <code>name@example.com</code></li>
            <li>No spaces, and only letters, numbers, and <code>. _ % + -</code> before the @</li>
            <li>Use the same email you originally signed up with</li>
            <li>College or institutional emails (e.g. <code>@vjti.ac.in</code>) are accepted</li>
            <li>Not case-sensitive — <code>Name@X.com</code> and <code>name@x.com</code> are the same account</li>
            <li>Each account needs a unique email — one login per address</li>
          </ul>
        </details>

        <div style="margin-bottom: 1rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.35rem;">
            <label style="font-size: 0.85rem; font-weight: 600;">Password</label>
            <a href="#" onclick="App.showForgotPassword(); return false;" style="font-size: 0.8rem; color: var(--primary); font-weight: 600;">Forgot password?</a>
          </div>
          <div class="input-with-icon">
            <span class="input-icon">${UI.icon("lock", 16)}</span>
            <input type="password" id="login-pwd" class="text-input" placeholder="••••••••" value="careermitra2026" required>
          </div>
        </div>

        <label class="checkbox-row">
          <input type="checkbox" id="login-mfa-toggle">
          <span>
            <strong style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.85rem;">${UI.icon("shield", 13)} Enable two-factor authentication</strong>
            <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.15rem;">We'll ask for a 6-digit code every time you log in with a password.</span>
          </span>
        </label>

        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">
          Log In
        </button>
      </form>

      ${isStudent ? `
        <p style="text-align: center; font-size: 0.85rem; color: var(--muted-text); margin-top: 1.25rem;">
          Don't have an account? <a href="#/onboarding" style="color: var(--primary); font-weight: 600;">Create one</a>
        </p>
      ` : `
        <div style="margin-top: 1.5rem; padding-top: 1.25rem; border-top: 1px solid var(--border);">
          <p style="text-align: center; font-size: 0.8rem; color: var(--muted-text); margin-bottom: 0.85rem;">Or preview as a verified demo mentor</p>
          <div style="display: flex; flex-direction: column; gap: 0.6rem;">
            ${demoMentors.map(m => `
              <button type="button" class="mentor-login-card" onclick="App.handleMentorLogin('${m.id}')">
                <div class="avatar avatar-${m.accent}" style="width: 38px; height: 38px; font-size: 0.85rem; flex-shrink: 0;">${m.initials}</div>
                <div style="flex: 1; min-width: 0; text-align: left;">
                  <strong style="font-size: 0.85rem; display: block;">${m.name}</strong>
                  <span style="font-size: 0.72rem; color: var(--muted-text);">${m.title}</span>
                </div>
                <span style="color: var(--primary); flex-shrink: 0;">${UI.icon("arrowRight", 14)}</span>
              </button>
            `).join("")}
          </div>
        </div>
      `}
    `;
  },

  renderForgotPasswordForm() {
    return `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div class="brand-icon" style="margin: 0 auto 1rem; width: 48px; height: 48px;">${UI.icon("mail", 26)}</div>
        <h2 style="font-size: 1.5rem;">Reset password</h2>
        <p style="color: var(--muted-text); font-size: 0.85rem; margin-top: 0.3rem;">We'll send you a link to reset it.</p>
      </div>

      <form onsubmit="event.preventDefault(); App.handleSendResetLink();">
        <div style="margin-bottom: 1.25rem;">
          <label style="display: block; font-size: 0.85rem; font-weight: 600; margin-bottom: 0.35rem;">Email address</label>
          <div class="input-with-icon">
            <span class="input-icon">${UI.icon("mail", 16)}</span>
            <input type="email" id="reset-email" class="text-input" placeholder="you@example.com" required>
          </div>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.75rem;">
          Send reset link
        </button>
      </form>

      <p style="text-align: center; margin-top: 1.25rem;">
        <a href="#" onclick="App.backToLogin(); return false;" style="font-size: 0.85rem; color: var(--primary); font-weight: 600;">← Back to log in</a>
      </p>
    `;
  },

  renderMfaForm() {
    const pending = this.pendingAuth || {};
    return `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div class="brand-icon" style="margin: 0 auto 1rem; width: 48px; height: 48px;">${UI.icon("shield", 26)}</div>
        <h2 style="font-size: 1.5rem;">Two-factor authentication</h2>
        <p style="color: var(--muted-text); font-size: 0.85rem; margin-top: 0.3rem;">
          Enter the 6-digit code we sent to <strong>${pending.email || "your email"}</strong>.
        </p>
      </div>

      <div class="otp-row">
        ${[0, 1, 2, 3, 4, 5].map(i => `
          <input type="text" inputmode="numeric" maxlength="1" class="otp-box" id="otp-${i}"
            oninput="App.handleOtpInput(${i}, this)" onkeydown="App.handleOtpKeydown(${i}, event)">
        `).join("")}
      </div>

      <button type="button" class="btn btn-primary" style="width: 100%; padding: 0.75rem; margin-bottom: 1rem;" onclick="App.handleMfaVerify();">
        Verify &amp; Log In
      </button>

      <p style="text-align: center; font-size: 0.8rem; color: var(--muted-text);">
        Didn't get a code? <a href="#" onclick="App.resendMfaCode(); return false;" style="color: var(--primary); font-weight: 600;">Resend</a>
        &nbsp;&bull;&nbsp;
        <a href="#" onclick="App.backToLogin(); return false;" style="color: var(--primary); font-weight: 600;">Back to log in</a>
      </p>
    `;
  },

  showForgotPassword() {
    this.authStep = "forgot";
    this.renderSignIn(document.getElementById("app"));
  },

  backToLogin() {
    this.authStep = "login";
    this.pendingAuth = null;
    this.renderSignIn(document.getElementById("app"));
  },

  handleSendResetLink() {
    const email = document.getElementById("reset-email")?.value.trim();
    if (!email) {
      UI.toast("Enter your email first.", "error");
      return;
    }
    if (!this.isValidEmail(email)) {
      UI.toast("Enter a valid email address, e.g. name@example.com", "error");
      return;
    }
    UI.toast(`If an account exists for ${email}, a reset link has been sent.`, "success");
    this.backToLogin();
  },

  handleGoogleLogin(role) {
    const isStudent = role === "student";
    UI.toast("Connecting to Google...", "info");
    setTimeout(() => {
      this.completeLogin(
        isStudent ? "shreay.student@careermitra.org" : "mentor.google@careermitra.org",
        isStudent ? "Student" : "Mentor",
        isStudent ? "Shreay" : "Google Mentor",
        false,
        null,
        "Google"
      );
    }, 500);
  },

  handlePasswordLogin(role) {
    const email = document.getElementById("login-email")?.value.trim();
    const password = document.getElementById("login-pwd")?.value;
    const mfaEnabled = !!document.getElementById("login-mfa-toggle")?.checked;

    if (!email || !password) {
      UI.toast("Enter your email and password.", "error");
      return;
    }
    if (!this.validateLoginEmail()) {
      UI.toast("That email address doesn't look right — check the guidelines below the field.", "error");
      return;
    }

    const isStudent = role === "student";
    const roleLabel = isStudent ? "Student" : "Mentor";
    const name = isStudent ? "Shreay" : email.split("@")[0];

    // Every password login passes through the firewall security check first.
    this.pendingAuth = { email, role: roleLabel, name, mfaEnabled, code: null };
    this.authStep = "firewall";
    this.renderSignIn(document.getElementById("app"));
  },

  isValidEmail(email) {
    return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test((email || "").trim());
  },

  validateLoginEmail() {
    const input = document.getElementById("login-email");
    const errorEl = document.getElementById("login-email-error");
    if (!input) return true;
    const value = input.value.trim();
    const valid = value === "" || this.isValidEmail(value);
    if (errorEl) {
      if (!valid) {
        errorEl.textContent = "Enter a valid email address, e.g. name@example.com";
        errorEl.style.display = "block";
      } else {
        errorEl.style.display = "none";
      }
    }
    return valid && value !== "";
  },

  renderFirewallForm() {
    const pending = this.pendingAuth || {};
    return `
      <div style="text-align: center; margin-bottom: 1.5rem;">
        <div class="brand-icon" style="margin: 0 auto 1rem; width: 48px; height: 48px;">${UI.icon("shield", 26)}</div>
        <h2 style="font-size: 1.5rem;">Security verification</h2>
        <p style="color: var(--muted-text); font-size: 0.85rem; margin-top: 0.3rem;">
          For your protection, every login is checked against our firewall before access is granted to authorized users only.
        </p>
      </div>

      <div style="background: var(--soft); border-radius: var(--radius-md); padding: 0.9rem 1rem; margin-bottom: 1.25rem; font-size: 0.82rem; display: flex; flex-direction: column; gap: 0.55rem;">
        <div style="display: flex; justify-content: space-between; align-items: center;"><span>Connection</span><span style="color: var(--primary); font-weight: 600; display: flex; align-items: center; gap: 0.25rem;">${UI.icon("check", 13)} Encrypted (TLS)</span></div>
        <div style="display: flex; justify-content: space-between; align-items: center;"><span>Request origin</span><span style="color: var(--primary); font-weight: 600; display: flex; align-items: center; gap: 0.25rem;">${UI.icon("check", 13)} Verified</span></div>
        <div style="display: flex; justify-content: space-between; align-items: center;"><span>Rate limit check</span><span style="color: var(--primary); font-weight: 600; display: flex; align-items: center; gap: 0.25rem;">${UI.icon("check", 13)} Within limits</span></div>
        <div style="display: flex; justify-content: space-between; align-items: center;"><span>Account</span><span style="color: var(--muted-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 160px;">${pending.email || ""}</span></div>
      </div>

      <label class="checkbox-row">
        <input type="checkbox" id="firewall-confirm-toggle">
        <span>
          <strong style="display: flex; align-items: center; gap: 0.35rem; font-size: 0.85rem;">${UI.icon("lock", 13)} I confirm I am an authorized user of this account</strong>
          <span style="display: block; font-size: 0.75rem; color: var(--muted-text); margin-top: 0.15rem;">Unauthorized access attempts are blocked and logged by our firewall.</span>
        </span>
      </label>

      <button type="button" class="btn btn-primary" style="width: 100%; padding: 0.75rem; margin-bottom: 1rem;" onclick="App.handleFirewallContinue();">
        Continue
      </button>

      <p style="text-align: center; font-size: 0.8rem;">
        <a href="#" onclick="App.backToLogin(); return false;" style="color: var(--primary); font-weight: 600;">← Back to log in</a>
      </p>
    `;
  },

  handleFirewallContinue() {
    if (!this.pendingAuth) {
      this.backToLogin();
      return;
    }
    const confirmed = document.getElementById("firewall-confirm-toggle")?.checked;
    if (!confirmed) {
      UI.toast("Please confirm you're an authorized user to continue.", "error");
      return;
    }

    if (this.pendingAuth.mfaEnabled) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      this.pendingAuth.code = code;
      UI.toast(`Demo mode — your 6-digit code is ${code}`, "info");
      this.authStep = "mfa";
      this.renderSignIn(document.getElementById("app"));
    } else {
      const { email, role, name } = this.pendingAuth;
      this.completeLogin(email, role, name, false);
    }
  },

  handleOtpInput(index, el) {
    // keep digits only, then auto-advance to the next box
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

  resendMfaCode() {
    if (!this.pendingAuth) return;
    const code = String(Math.floor(100000 + Math.random() * 900000));
    this.pendingAuth.code = code;
    UI.toast(`Demo mode — your new code is ${code}`, "info");
  },

  handleMfaVerify() {
    if (!this.pendingAuth) {
      this.backToLogin();
      return;
    }
    const entered = [0, 1, 2, 3, 4, 5].map(i => document.getElementById(`otp-${i}`)?.value || "").join("");
    if (entered.length < 6) {
      UI.toast("Enter all 6 digits.", "error");
      return;
    }
    if (entered !== this.pendingAuth.code) {
      UI.toast("Incorrect code. Please try again.", "error");
      return;
    }
    const { email, role, name } = this.pendingAuth;
    this.completeLogin(email, role, name, true);
  },

  completeLogin(email, role, name, mfaEnabled, customMessage, method) {
    AppState.login(email, role, name, mfaEnabled, method || "Email & Password");
    this.pendingAuth = null;
    this.authStep = "login";
    UI.toast(customMessage || `Welcome back, ${name}!`, "success");
    window.location.hash = "#/mentors";
    this.syncProfileToBackend();
  },

  handleMentorLogin(mentorId) {
    const mentor = MENTORS_DATA.find(m => m.id === mentorId);
    if (!mentor) return;
    this.completeLogin(
      `${mentor.id}@careermitra.org`,
      "Mentor",
      mentor.name,
      false,
      `Signed in as ${mentor.name} (Verified Mentor Demo)`,
      "Demo Account"
    );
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

        <!-- Learn More Accordion: Website Info / Team / Problems Solved -->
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

          ${this.renderAboutAccordionItem(1, "Meet the Team", "users",
            `<p style="color: var(--muted-text); line-height: 1.6; font-size: 0.88rem; margin-bottom: 1.25rem;">
              A 4-person team spanning product research, frontend, data, and backend engineering — built for a hackathon, kept running like a real product.
            </p>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
              ${TEAM_MEMBERS.map(t => `
                <div style="text-align: center; padding: 1.25rem; background: var(--soft); border-radius: var(--radius-md);">
                  <div class="avatar avatar-emerald" style="margin: 0 auto 0.75rem; width: 52px; height: 52px; font-size: 1.1rem;">${t.initials || 'CM'}</div>
                  <h4 style="font-size: 1rem;">${t.role}</h4>
                  <span style="font-size: 0.8rem; color: var(--primary); font-weight: 600;">${t.lead}</span>
                  <p style="color: var(--muted-text); font-size: 0.8rem; margin-top: 0.4rem;">${t.bio || t.desc}</p>
                </div>
              `).join('')}
            </div>`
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

    // Mirror the booking into Supabase so it shows up in the backend table
    Backend.bookings.add({ mentorId, mentorName: mentor.name, slot, type, topic, status: "Confirmed" })
      .catch((err) => console.error("Failed to sync booking to Supabase:", err));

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

  handleLogout() {
    const name = AppState.auth.user?.name || "";
    AppState.logout();
    UI.toast(`Signed out${name ? ` — see you soon, ${name}!` : ""}`, "info");
    window.location.hash = "#/";
    this.handleRoute();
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
