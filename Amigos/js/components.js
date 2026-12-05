/**
 * CareerMitra - UI Components Library
 */

const UI = {
  escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  renderUserAvatar(user, sizePx = 28, extraClass = "") {
    const initials = UI.escapeHtml(user?.avatar || "U");
    const name = UI.escapeHtml(user?.name || "User");
    const avatarUrl = String(user?.avatarUrl || "").trim();
    const safeStyle = `width: ${sizePx}px; height: ${sizePx}px; font-size: ${Math.max(11, Math.round(sizePx * 0.4))}px; flex-shrink: 0;`;

    if (avatarUrl) {
      return `
        <span class="avatar-frame ${extraClass}" style="${safeStyle}" translate="no">
          <img
            src="${UI.escapeHtml(avatarUrl)}"
            alt="${name}"
            referrerpolicy="no-referrer"
            class="avatar-photo"
            onerror="this.style.display='none'; if(this.nextElementSibling){this.nextElementSibling.style.display='grid';}"
          >
          <span class="avatar avatar-emerald" style="width: 100%; height: 100%; font-size: inherit; display: none;">${initials}</span>
        </span>
      `;
    }

    return `<span class="avatar avatar-emerald ${extraClass}" style="${safeStyle}" translate="no">${initials}</span>`;
  },

  // SVG Icons helper
  icon(name, size = 18) {
    const icons = {
      compass: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>`,
      users: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
      building: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/></svg>`,
      award: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`,
      map: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>`,
      star: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
      check: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
      calendar: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
      message: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>`,
      sun: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
      moon: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
      bookmark: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
      bookmarkFilled: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`,
      arrowRight: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" x2="19" y1="12" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>`,
      filter: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
      shield: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
      info: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
      chevronDown: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
      headset: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>`,
      lifeBuoy: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><line x1="4.93" y1="4.93" x2="9.17" y2="9.17"/><line x1="14.83" y1="14.83" x2="19.07" y2="19.07"/><line x1="14.83" y1="9.17" x2="19.07" y2="4.93"/><line x1="14.83" y1="9.17" x2="18.36" y2="5.64"/><line x1="4.93" y1="19.07" x2="9.17" y2="14.83"/></svg>`,
      target: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
      mail: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
      lock: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
      smartphone: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`,
      eye: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
      eyeOff: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>`,
      user: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
      logOut: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`,
      layoutDashboard: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
      alertCircle: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`,
      google: `<svg width="${size}" height="${size}" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.9 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l6-6C34.6 6.1 29.6 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.9 18.9 13 24 13c3.1 0 5.8 1.1 8 3l6-6C34.6 6.1 29.6 4 24 4c-7.5 0-14 4.2-17.7 10.7z"/><path fill="#4CAF50" d="M24 44c5.5 0 10.4-1.9 14.2-5.1l-6.6-5.6C29.6 34.9 26.9 36 24 36c-5.3 0-9.7-3.1-11.3-7.9l-6.6 5.1C9.9 39.7 16.4 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.4-2.3 4.4-4.3 5.8l6.6 5.6C41.4 36.6 44 30.9 44 24c0-1.3-.1-2.7-.4-3.5z"/></svg>`,
      logoMark: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M12 3L22 8L12 13L2 8L12 3Z" fill="white"/><path d="M6.5 9.6V14C6.5 15.66 8.96 17 12 17C15.04 17 17.5 15.66 17.5 14V9.6L12 12.3L6.5 9.6Z" fill="white" fill-opacity="0.82"/><path d="M21 8V13.5" stroke="white" stroke-width="1.3" stroke-linecap="round"/><circle cx="21" cy="14.3" r="1.1" fill="#fbbf24"/><path d="M5 2.2L5.6 3.6L7 4.2L5.6 4.8L5 6.2L4.4 4.8L3 4.2L4.4 3.6L5 2.2Z" fill="#fbbf24"/></svg>`
    };
    return icons[name] || "";
  },

  // Renders one row inside a nav mega-menu: icon + label + one-line description
  megaMenuItem(icon, label, desc, href, onclickAttr) {
    return `
      <a href="${href}" class="nav-dropdown-item" ${onclickAttr ? `onclick="${onclickAttr}"` : ""}>
        <span class="nav-dropdown-item-icon">${UI.icon(icon, 16)}</span>
        <span>
          <strong style="display: block; font-size: 0.85rem;">${label}</strong>
          <span style="display: block; font-size: 0.72rem; color: var(--muted-text); margin-top: 0.1rem; line-height: 1.35;">${desc}</span>
        </span>
      </a>
    `;
  },

  // Toast notification
  toast(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `
      <span style="color: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#0284c7'};">
        ${UI.icon(type === 'success' ? 'check' : 'info', 18)}
      </span>
      <span>${UI.escapeHtml(message)}</span>
    `;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(10px)";
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  },

  // Header Component
  renderHeader() {
    const currentRoute = window.location.hash || "#/";
    const bookmarkCount = AppState.bookmarks.length;
    const isDark = AppState.theme === "dark";
    const user = AppState.auth.user;

    return `
      <header class="header">
        <div class="container header-inner">
          <a href="#/" class="brand" translate="no">
            <span class="brand-icon logo-mark">${UI.icon("logoMark", 22)}</span>
            <span>CareerMitra</span>
          </a>

          <nav class="nav-links" aria-label="Primary">
            <div class="nav-dropdown">
              <a href="#/mentors" class="nav-link ${currentRoute.startsWith('#/mentors') ? 'active' : ''}">
                ${UI.icon("users", 16)} Mentors ${UI.icon("chevronDown", 12)}
              </a>
              <div class="nav-dropdown-menu">
                <div class="nav-dropdown-heading">Talk to a verified senior before you decide anything.</div>
                ${UI.megaMenuItem("users", "All Mentors", "Browse all 120+ verified mentors by match, rating, or price.", "#/mentors", "App.mentorSearchQuery=''; App.renderMentors(document.getElementById('app'));")}
                ${UI.megaMenuItem("target", "Electronics Mentors", "DSE and admissions guidance for E&TC / Electronics students.", "#/mentors", "App.mentorSearchQuery='Electronics'; App.renderMentors(document.getElementById('app'));")}
                ${UI.megaMenuItem("target", "Computer Mentors", "Software, coding, and placement-focused mentorship.", "#/mentors", "App.mentorSearchQuery='Computer'; App.renderMentors(document.getElementById('app'));")}
                ${UI.megaMenuItem("target", "Mechanical Mentors", "Core mechanical branch admissions & placement advice.", "#/mentors", "App.mentorSearchQuery='Mechanical'; App.renderMentors(document.getElementById('app'));")}
                ${UI.megaMenuItem("calendar", "Book a Session", "Schedule a 20-minute 1-on-1 call starting at ₹149.", "#/mentors")}
              </div>
            </div>

            <div class="nav-dropdown">
              <a href="#/colleges" class="nav-link ${currentRoute.startsWith('#/colleges') ? 'active' : ''}">
                ${UI.icon("building", 16)} Colleges ${UI.icon("chevronDown", 12)}
                ${bookmarkCount > 0 ? `<span class="badge badge-emerald" style="padding: 0.1rem 0.4rem; font-size: 0.65rem;">${bookmarkCount}</span>` : ''}
              </a>
              <div class="nav-dropdown-menu">
                <div class="nav-dropdown-heading">Compare tuition, placements, and ROI before you apply.</div>
                ${UI.megaMenuItem("building", "Compare All Colleges", "65+ colleges with verified placement and fee data.", "#/colleges", "App.collegeSearchQuery=''; App.collegePathwayFilter='All Pathways'; App.renderColleges(document.getElementById('app'));")}
                ${UI.megaMenuItem("shield", "DSE Lateral Entry Colleges", "Only colleges that accept polytechnic Direct 2nd Year entry.", "#/colleges", "App.collegePathwayFilter='Diploma Lateral Entry (DSE)'; App.renderColleges(document.getElementById('app'));")}
                ${UI.megaMenuItem("award", "VJTI Mumbai", "Top-ranked autonomous government engineering college.", "#/colleges/vjti-mumbai")}
                ${UI.megaMenuItem("award", "COEP Pune", "One of India's oldest and most reputed engineering colleges.", "#/colleges/coep-pune")}
                ${UI.megaMenuItem("award", "SPIT Mumbai", "Private-aided college known for strong tech placements.", "#/colleges/spit-mumbai")}
              </div>
            </div>

            <div class="nav-dropdown">
              <a href="#/opportunities" class="nav-link ${currentRoute.startsWith('#/opportunities') ? 'active' : ''}">
                ${UI.icon("award", 16)} Opportunities ${UI.icon("chevronDown", 12)}
              </a>
              <div class="nav-dropdown-menu">
                <div class="nav-dropdown-heading">9 verified scholarships, grants & apprenticeships.</div>
                ${UI.megaMenuItem("award", "All Opportunities", "Browse every scholarship, grant, and apprenticeship.", "#/opportunities", "App.opportunityTypeFilter='All'; App.renderOpportunities(document.getElementById('app'));")}
                ${UI.megaMenuItem("shield", "Scholarships Only", "Government & private tuition grants and fee waivers.", "#/opportunities", "App.opportunityTypeFilter='Scholarship'; App.renderOpportunities(document.getElementById('app'));")}
                ${UI.megaMenuItem("target", "Apprenticeships Only", "Paid, stipend-based industry training programs.", "#/opportunities", "App.opportunityTypeFilter='Apprenticeship'; App.renderOpportunities(document.getElementById('app'));")}
                ${UI.megaMenuItem("filter", "Eligibility Calculator", "Check what you qualify for by category & income.", "#/opportunities")}
              </div>
            </div>

            <div class="nav-dropdown">
              <a href="#/roadmap" class="nav-link ${currentRoute.startsWith('#/roadmap') ? 'active' : ''}">
                ${UI.icon("map", 16)} Roadmap ${UI.icon("chevronDown", 12)}
              </a>
              <div class="nav-dropdown-menu">
                <div class="nav-dropdown-heading">5 tracked stages from SSC to your first tech role.</div>
                ${ROADMAP_STEPS.map(s => UI.megaMenuItem("check", `${s.step}. ${s.title}`, `${s.duration || ''} &bull; ${s.desc.slice(0, 60)}...`, "#/roadmap")).join('')}
              </div>
            </div>

            <div class="nav-dropdown">
              <a href="#/about" class="nav-link ${currentRoute === '#/about' ? 'active' : ''}">
                About ${UI.icon("chevronDown", 12)}
              </a>
              <div class="nav-dropdown-menu">
                <div class="nav-dropdown-heading">Who we are and what problems we solve.</div>
                ${UI.megaMenuItem("info", "About CareerMitra", "Our mission, focus areas, and impact stats.", "#/about", "App.aboutAutoExpand=0;")}
                ${UI.megaMenuItem("shield", "Problems We've Solved", "3 real problems this platform was built to fix.", "#/about", "App.aboutAutoExpand=2;")}
              </div>
            </div>

            <div class="nav-dropdown">
              <a href="#/reviews" class="nav-link ${currentRoute === '#/reviews' ? 'active' : ''}">
                Reviews ${UI.icon("chevronDown", 12)}
              </a>
              <div class="nav-dropdown-menu">
                <div class="nav-dropdown-heading">Real, non-anonymous feedback from students.</div>
                ${UI.megaMenuItem("star", "All Reviews", "Read all student testimonials and outcomes.", "#/reviews")}
                ${UI.megaMenuItem("message", "Write a Review", "Share your own experience — saved live.", "#/reviews", "setTimeout(() => document.getElementById('write-review-form')?.scrollIntoView({behavior:'smooth', block:'start'}), 80);")}
                ${UI.megaMenuItem("filter", "Rating Breakdown", "See the 5-star to 1-star ratings chart.", "#/reviews", "setTimeout(() => document.getElementById('rating-chart')?.scrollIntoView({behavior:'smooth', block:'start'}), 80);")}
              </div>
            </div>

            <div class="nav-dropdown" id="help-nav-dropdown">
              <a href="#/help" class="nav-link ${['#/help', '#/customer-care', '#/customer-support'].includes(currentRoute) ? 'active' : ''}">
                Help ${UI.icon("chevronDown", 12)}
              </a>
              <div class="nav-dropdown-menu">
                <div class="nav-dropdown-heading">FAQs, or reach a real person.</div>
                ${UI.megaMenuItem("info", "Help Center & FAQ", "Answers to the most common student questions.", "#/help")}
                ${UI.megaMenuItem("headset", "Customer Care", "General questions about profile, mentors, colleges.", "#/customer-care")}
                ${UI.megaMenuItem("lifeBuoy", "Customer Support", "Technical, booking, or payment issues.", "#/customer-support")}
              </div>
            </div>
          </nav>

          <div class="nav-actions">
            <label class="header-language-select" for="header-language-select" title="Choose primary guidance language">
              <span>${UI.icon("message", 15)}</span>
              <select id="header-language-select" name="header_language" aria-label="Choose primary guidance language" onchange="App.setPrimaryLanguage(this.value)">
                ${LANGUAGE_OPTIONS.map(lang => `
                  <option value="${lang.name}" ${AppState.profile.language === lang.name ? 'selected' : ''}>${lang.name}</option>
                `).join('')}
              </select>
            </label>

            <button id="theme-toggle-btn" type="button" class="icon-btn" title="Toggle Theme" aria-label="Toggle Theme">
              ${UI.icon(isDark ? "sun" : "moon", 18)}
            </button>

            ${AppState.auth.status === "loading" ? `
              <div class="auth-loading-pill" aria-live="polite" aria-label="Checking session">
                <span class="auth-spinner-dot"></span>
                <span>Loading...</span>
              </div>
            ` : (AppState.auth.isLoggedIn && user) ? `
              <div class="nav-dropdown" id="account-nav-dropdown">
                <button type="button" class="btn btn-sm btn-outline nav-dropdown-trigger account-pill-trigger" onclick="App.toggleDropdown('account-nav-dropdown')" aria-haspopup="true" aria-expanded="false" aria-controls="account-dropdown-menu">
                  ${UI.renderUserAvatar(user, 28)}
                  <span class="account-pill-label" translate="no">
                    <strong>${UI.escapeHtml(user.name)}</strong>
                    <span class="account-pill-role">(${UI.escapeHtml(user.role)})</span>
                  </span>
                  ${UI.icon("chevronDown", 12)}
                </button>
                <div id="account-dropdown-menu" class="nav-dropdown-menu account-dropdown-menu">
                  <div class="account-dropdown-header" translate="no">
                    <div style="display: flex; align-items: center; gap: 0.7rem;">
                      ${UI.renderUserAvatar(user, 42)}
                      <div style="min-width: 0; flex: 1;">
                        <strong style="display: block; font-size: 0.94rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${UI.escapeHtml(user.name)}</strong>
                        <span style="display: block; font-size: 0.75rem; color: var(--muted-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${UI.escapeHtml(user.email)}</span>
                      </div>
                    </div>
                    <div style="display: flex; gap: 0.35rem; flex-wrap: wrap; margin-top: 0.6rem;">
                      <span class="badge badge-emerald" style="font-size: 0.68rem;">${UI.escapeHtml(user.role)}</span>
                      ${user.mfaEnabled ? `<span class="badge badge-sky" style="font-size: 0.68rem;">${UI.icon("shield", 11)} 2FA On</span>` : ""}
                    </div>
                  </div>
                  ${UI.megaMenuItem("layoutDashboard", "Dashboard", "Your shortlist, booked calls, and roadmap overview.", "#/dashboard")}
                  ${UI.megaMenuItem("target", "Career Profile", "Your academic details, skills & matching priority.", "#/career-profile")}
                  ${UI.megaMenuItem("user", "My Profile", "Account details, security, and 2FA settings.", "#/my-profile")}
                  <a href="#/signin" class="nav-dropdown-item" onclick="App.handleSwitchAccount(); return false;">
                    <span class="nav-dropdown-item-icon">${UI.icon("users", 16)}</span>
                    <span>
                      <strong style="display: block; font-size: 0.85rem;">Switch Account</strong>
                      <span style="display: block; font-size: 0.72rem; color: var(--muted-text); margin-top: 0.1rem; line-height: 1.35;">Sign in as a different student or mentor.</span>
                    </span>
                  </a>
                  <a href="#/signin" class="nav-dropdown-item account-logout-item" onclick="App.handleLogout(); return false;">
                    <span class="nav-dropdown-item-icon" style="color: var(--rose);">${UI.icon("logOut", 16)}</span>
                    <span>
                      <strong style="display: block; font-size: 0.85rem; color: var(--rose);">Log Out</strong>
                      <span style="display: block; font-size: 0.72rem; color: var(--muted-text); margin-top: 0.1rem; line-height: 1.35;">End your current session on this device.</span>
                    </span>
                  </a>
                </div>
              </div>
            ` : `
              <a href="#/signin" class="btn btn-outline btn-sm">Sign In</a>
              <a href="#/register" class="btn btn-primary btn-sm">Get Started</a>
            `}
          </div>
        </div>

        <div class="mobile-nav-bar">
          <a href="#/mentors" class="btn btn-sm ${currentRoute.startsWith('#/mentors') ? 'btn-primary' : 'btn-outline'}">Mentors</a>
          <a href="#/colleges" class="btn btn-sm ${currentRoute.startsWith('#/colleges') ? 'btn-primary' : 'btn-outline'}">Colleges</a>
          <a href="#/opportunities" class="btn btn-sm ${currentRoute.startsWith('#/opportunities') ? 'btn-primary' : 'btn-outline'}">Scholarships</a>
          <a href="#/roadmap" class="btn btn-sm ${currentRoute.startsWith('#/roadmap') ? 'btn-primary' : 'btn-outline'}">Roadmap</a>
          <a href="#/reviews" class="btn btn-sm ${currentRoute.startsWith('#/reviews') ? 'btn-primary' : 'btn-outline'}">Reviews</a>
          <a href="${AppState.auth.isLoggedIn ? '#/dashboard' : '#/signin'}" class="btn btn-sm ${['#/dashboard', '#/signin', '#/register'].includes(currentRoute) ? 'btn-primary' : 'btn-outline'}">${AppState.auth.isLoggedIn ? 'Dashboard' : 'Sign In'}</a>
        </div>
      </header>
    `;
  },

  // Footer Component
  renderFooter() {
    return `
      <footer class="footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-col">
              <div class="brand" style="margin-bottom: 1rem;" translate="no">
                <span class="brand-icon logo-mark">${UI.icon("logoMark", 20)}</span>
                <span>CareerMitra</span>
              </div>
              <p style="max-width: 320px; line-height: 1.6;">
                India's trusted career pathway marketplace connecting students with verified mentors, college outcome metrics, and rural-friendly educational aid.
              </p>
              <p style="margin-top: 1rem; font-size: 0.8rem; color: var(--muted-text);">
                Designed for DSE, Polytechnic, ITI, and Engineering aspirants.
              </p>
            </div>

            <div class="footer-col">
              <h4>Platform</h4>
              <ul>
                <li><a href="#/mentors">Browse Mentors</a></li>
                <li><a href="#/colleges">Compare Colleges</a></li>
                <li><a href="#/opportunities">Scholarships & Grants</a></li>
                <li><a href="#/roadmap">Career Pathway Graph</a></li>
                <li><a href="#/dashboard">Dashboard</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Admissions</h4>
              <ul>
                <li><a href="#/colleges/vjti-mumbai">VJTI Mumbai DSE</a></li>
                <li><a href="#/colleges/coep-pune">COEP Technological Univ</a></li>
                <li><a href="#/colleges/spit-mumbai">SPIT Mumbai</a></li>
                <li><a href="#/opportunities">AICTE Pragati Portal</a></li>
                <li><a href="#/opportunities">MahaDBT Aid</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Company & Support</h4>
              <ul>
                <li><a href="#/about">About CareerMitra</a></li>
                <li><a href="#/reviews">Student Testimonials</a></li>
                <li><a href="#/help">Help Center & FAQ</a></li>
                <li><a href="#/customer-care">Customer Care</a></li>
                <li><a href="#/customer-support">Customer Support</a></li>
                <li><a href="#/signin">Sign In</a></li>
                <li><a href="#/register">Create Account</a></li>
              </ul>
            </div>
          </div>

          <div style="border-top: 1px solid var(--border); padding-top: 1.5rem; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 1rem; font-size: 0.8rem;">
            <p>© 2026 CareerMitra Marketplace. Built for rural & tier-2/3 student empowerment.</p>
            <p style="color: var(--primary); font-weight: 600;">Directly Deployable Web Application • Ready for Browser</p>
          </div>
        </div>
      </footer>
    `;
  },

  // Mentor Card
  renderMentorCard(mentor, rank = 1) {
    const primaryLanguage = AppState.profile?.language || "Hindi";
    const selectedLanguages = AppState.profile?.languages || [primaryLanguage];
    const hasPrimaryLanguage = mentor.languages.includes(primaryLanguage);
    const sharedLanguages = mentor.languages.filter(lang => selectedLanguages.includes(lang));
    return `
      <div class="card mentor-card" id="mentor-card-${mentor.id}">
        <div style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
          <div class="avatar avatar-${mentor.accent} avatar-large">${mentor.initials}</div>
          <span class="badge badge-emerald" style="font-size: 0.7rem;">${mentor.match}% Match</span>
        </div>

        <div style="min-width: 0;">
          <div class="mentor-meta">
            <span class="badge badge-dark">#${rank} Priority</span>
            <span class="badge badge-emerald" style="display: inline-flex; align-items: center; gap: 0.25rem;">
              ${UI.icon("shield", 13)} Verified
            </span>
            ${hasPrimaryLanguage ? `<span class="badge badge-sky" style="display: inline-flex; align-items: center; gap: 0.25rem;">${UI.icon("message", 13)} ${primaryLanguage} Match</span>` : sharedLanguages.length ? `<span class="badge badge-outline">${sharedLanguages.join(", ")} available</span>` : ''}
            <span style="font-size: 0.85rem; color: var(--muted-text);">
              ${UI.icon("map", 14)} ${mentor.location} (${mentor.distanceKm} km away)
            </span>
          </div>

          <h3 style="font-size: 1.35rem; margin-bottom: 0.2rem;">${mentor.name}</h3>
          <p style="color: var(--muted-text); font-size: 0.9rem; font-weight: 500;">${mentor.title}</p>
          <p style="font-size: 0.85rem; margin-top: 0.4rem; color: var(--foreground); line-height: 1.5;">${mentor.bio}</p>

          <div class="expertise-tags">
            ${mentor.expertise.map(t => `<span class="badge badge-outline">${t}</span>`).join('')}
          </div>

          <div style="margin-top: 0.75rem; display: flex; align-items: center; gap: 1.25rem; font-size: 0.85rem;">
            <span style="color: var(--amber); display: inline-flex; align-items: center; gap: 0.25rem; font-weight: 700;">
              ${UI.icon("star", 15)} ${mentor.rating} (${mentor.reviews} reviews)
            </span>
            <span style="color: var(--muted-text);">
              ${UI.icon("message", 15)} ${mentor.languages.join(", ")}
            </span>
            <span style="color: var(--primary); font-weight: 600;">
              ${UI.icon("calendar", 15)} Next Slot: ${mentor.nextSlot}
            </span>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; align-items: flex-end; justify-content: space-between; height: 100%; gap: 1rem;">
          <div style="text-align: right;">
            <span style="font-size: 0.75rem; color: var(--muted-text); display: block;">Per 20-min session</span>
            <div class="price-tag">₹${mentor.price}</div>
          </div>

          <div style="display: flex; gap: 0.5rem;">
            <button class="btn btn-outline btn-sm" onclick="App.openChat('${mentor.id}')" title="Ask a quick question">
              ${UI.icon("message", 15)} Message
            </button>
            <button class="btn btn-primary btn-sm" onclick="App.openBooking('${mentor.id}')">
              ${UI.icon("calendar", 15)} Book Call
            </button>
          </div>
        </div>
      </div>
    `;
  },

  // College Card
  renderCollegeCard(college) {
    const profile = AppState.profile;
    const isDiploma = profile.qualification === "Polytechnic Diploma";
    const isBookmarked = AppState.isBookmarked(college.id);

    let compatBadge = "";
    if (isDiploma && !college.acceptsDiplomaLateral) {
      compatBadge = `<span class="badge badge-amber" style="font-size: 0.7rem;">Regular 4-Yr (No Direct DSE)</span>`;
    } else if (isDiploma && college.acceptsDiplomaLateral) {
      compatBadge = `<span class="badge badge-emerald" style="font-size: 0.7rem;"><span class="pulse-dot"></span> DSE Lateral Eligible</span>`;
    } else {
      compatBadge = `<span class="badge badge-sky" style="font-size: 0.7rem;">Regular 4-Year B.Tech</span>`;
    }

    return `
      <div class="card" style="display: flex; flex-direction: column; justify-content: space-between; gap: 1.25rem;">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 0.75rem;">
            <div>
              <div style="display: flex; gap: 0.4rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.4rem;">
                ${compatBadge}
                <span class="badge badge-sky" style="font-size: 0.7rem;">${college.cluster}</span>
                <span class="badge badge-outline" style="font-size: 0.7rem;">${college.type}</span>
              </div>
              <h3 style="font-size: 1.2rem; line-height: 1.35;">
                <a href="#/colleges/${college.id}" style="color: inherit; text-decoration: none;">${college.name}</a>
              </h3>
              <p style="color: var(--muted-text); font-size: 0.85rem; margin-top: 0.25rem;">
                ${UI.icon("map", 14)} ${college.city}, ${college.state} • Route: <strong>${college.route}</strong>
              </p>
            </div>

            <button class="icon-btn" onclick="App.toggleCollegeBookmark('${college.id}')" title="${isBookmarked ? 'Remove Bookmark' : 'Shortlist College'}" style="color: ${isBookmarked ? 'var(--primary)' : 'var(--muted-text)'};">
              ${UI.icon(isBookmarked ? 'bookmarkFilled' : 'bookmark', 18)}
            </button>
          </div>

          <p style="font-size: 0.825rem; color: var(--foreground); line-height: 1.5; margin-bottom: 1rem; background-color: var(--soft); padding: 0.65rem 0.85rem; border-radius: var(--radius-sm); border-left: 3px solid var(--primary);">
            ${college.lateralDetails}
          </p>

          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.65rem; text-align: center; margin-bottom: 1rem;">
            <div style="background-color: var(--soft); padding: 0.6rem; border-radius: var(--radius-sm); border: 1px solid var(--border);">
              <span style="font-size: 0.7rem; color: var(--muted-text); display: block; font-weight: 600; text-transform: uppercase;">Tuition</span>
              <strong style="font-size: 1rem; color: var(--foreground);">₹${(college.fees / 1000).toFixed(0)}k</strong>
            </div>
            <div style="background: var(--primary-light); padding: 0.6rem; border-radius: var(--radius-sm); border: 1px solid var(--primary-border);">
              <span style="font-size: 0.7rem; color: var(--primary); display: block; font-weight: 700; text-transform: uppercase;">Median CTC</span>
              <strong style="font-size: 1rem; color: var(--primary);">₹${college.median} LPA</strong>
            </div>
            <div style="background-color: var(--soft); padding: 0.6rem; border-radius: var(--radius-sm); border: 1px solid var(--border);">
              <span style="font-size: 0.7rem; color: var(--muted-text); display: block; font-weight: 600; text-transform: uppercase;">Overall Avg</span>
              <strong style="font-size: 1rem; color: var(--foreground);">₹${college.overallAvg} LPA</strong>
            </div>
          </div>

          <div style="font-size: 0.8rem; color: var(--muted-text); margin-bottom: 0.5rem;">
            <strong>Top Branches:</strong> ${college.branches.slice(0, 3).map(b => `${b.branch} (${b.avg}L)`).join(', ')}
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 0.85rem;">
          <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(college.name)}" target="_blank" rel="noopener noreferrer" style="font-size: 0.8rem; color: var(--sky); font-weight: 600; display: inline-flex; align-items: center; gap: 0.3rem;">
            ${UI.icon("map", 14)} Maps Location ↗
          </a>
          <a href="#/colleges/${college.id}" class="btn btn-primary btn-sm">
            Map & ROI ${UI.icon("arrowRight", 14)}
          </a>
        </div>
      </div>
    `;
  }
};
