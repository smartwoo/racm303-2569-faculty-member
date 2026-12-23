/* ==========================================================================
   RACM 303 (2569) — Apple TV (tvOS) & Google TV Launcher + Remote Navigator
   Works seamlessly across both Student (Blue) and Faculty Member (Red) Portals
   ========================================================================== */
(function () {
  "use strict";

  const ROLE = window.PORTAL_ROLE === "faculty" ? "faculty" : "student";
  const SCHED = window.RACM_SCHEDULE_DATA || {};
  const ROSTER = window.RACM_ROSTER_DATA || { students: [], courseTeachers: [] };
  const HSD = window.RACM_HS_DISCUSSION_DATA || { modules: [] };
  const equitySession = (SCHED.sessions || []).find(s => s.code === "PANEL-6BB");
  const policySession = (SCHED.sessions || []).find(s => s.id === "w5-d4-policy" || s.code === "PANEL-POLICY" || s.code === "PANEL-HP");
  const $ = (id) => document.getElementById(id);

  let lastHomeTileFocusSelector = "";
  let selectedProfileAreaFilter = "";

  function getApi() {
    return window.RACM_PORTAL_API || null;
  }

  function customPanelForSession(sessObj) {
    const api = getApi();
    if (!sessObj) return null;
    const rec = api?.getSessionSlideRecord?.(sessObj.id);
    const forum = api?.getSystemsForumSessions?.().find(s => s.id === sessObj.id);
    if (!rec?.isBuiltInPanelDeck || !forum) return null;
    return { sess: sessObj, rec, forum, open: () => api.openSessionSlide(sessObj.id) };
  }

  function equityPanel() {
    return customPanelForSession(equitySession);
  }

  function policyPanel() {
    return customPanelForSession(policySession);
  }

  function matchCustomPanel(sessionId) {
    if (!sessionId) return null;
    if (sessionId === equitySession?.id) return equityPanel();
    if (sessionId === policySession?.id) return policyPanel();
    return null;
  }

  function getLang() {
    const api = getApi();
    if (api && api.getState) return api.getState().lang || "th";
    return document.documentElement.getAttribute("data-lang") === "en" ? "en" : "th";
  }

  function t(th, en) {
    return getLang() === "en" && en ? en : th;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Extract clean base consonant/letter without orphan Thai combining vowel/tone marks */
  function getCleanMonogram(raw) {
    const str = String(raw || "").trim();
    const m = str.match(/[ก-ฮA-Za-z0-9]/);
    return m ? m[0].toUpperCase() : "R";
  }

  let heroSessionOffset = 0;
  let lastHeroSyncSignature = "";
  let heroAutoSyncTimer = null;

  const HERO_TH_DOW_SHORT = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
  const HERO_EN_DOW_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const HERO_TH_MON_SHORT = ["", "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
  const HERO_EN_MON_SHORT = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function getBangkokNow() {
    if (window.__RACM_HERO_MOCK_NOW && typeof window.__RACM_HERO_MOCK_NOW === "object") {
      const mk = window.__RACM_HERO_MOCK_NOW;
      return {
        todayISO: String(mk.todayISO || "2026-11-25"),
        nowMin: Number.isFinite(mk.nowMin) ? Number(mk.nowMin) : 0,
        hhmm: String(mk.hhmm || "00.00")
      };
    }
    const now = new Date();
    let todayISO = "2026-11-25";
    let nowMin = 0;
    let hhmm = "00.00";
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Bangkok",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false
      }).formatToParts(now);
      const get = (k) => (parts.find((p) => p.type === k) || {}).value || "00";
      const h = Number(get("hour")) % 24;
      const m = Number(get("minute"));
      todayISO = `${get("year")}-${get("month")}-${get("day")}`;
      nowMin = h * 60 + m;
      hhmm = `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
    } catch (_) {
      const y = now.getFullYear();
      const mo = String(now.getMonth() + 1).padStart(2, "0");
      const d = String(now.getDate()).padStart(2, "0");
      const h = now.getHours();
      const m = now.getMinutes();
      todayISO = `${y}-${mo}-${d}`;
      nowMin = h * 60 + m;
      hhmm = `${String(h).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
    }
    return { todayISO, nowMin, hhmm };
  }

  function getBangkokTodayISO() {
    return getBangkokNow().todayISO;
  }

  function parseTimeMin(hhmm, fallbackMin) {
    const [h, m] = String(hhmm || "").split(":").map(Number);
    if (!Number.isFinite(h)) return fallbackMin;
    return h * 60 + (Number.isFinite(m) ? m : 0);
  }

  function diffDaysISO(targetISO, baseISO) {
    const m1 = String(targetISO || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const m2 = String(baseISO || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m1 || !m2) return 0;
    const t1 = Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3]));
    const t2 = Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3]));
    return Math.round((t1 - t2) / 86400000);
  }

  function formatDurationShort(mins) {
    const clean = Math.max(1, Math.round(Number(mins) || 0));
    if (clean < 60) return t(`${clean} นาที`, `${clean}m`);
    const h = Math.floor(clean / 60);
    const m = clean % 60;
    if (m === 0) return t(`${h} ชม.`, `${h}h`);
    return t(`${h} ชม. ${m} นาที`, `${h}h ${m}m`);
  }

  function formatShortDateLabel(iso) {
    const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return String(iso || "");
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    const dow = dt.getUTCDay();
    if (getLang() === "en") {
      return `${HERO_EN_DOW_SHORT[dow]} ${d} ${HERO_EN_MON_SHORT[mo]}`;
    }
    return `${HERO_TH_DOW_SHORT[dow]} ${d} ${HERO_TH_MON_SHORT[mo]}`;
  }

  /* ---------- Crisp Monochrome Vector Icons ---------- */
  const ICONS = {
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    slides: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2.5"/><path d="M8 21h8"/><path d="M12 17v4"/><polygon points="10 8 15 10.5 10 13 10 8" fill="currentColor" stroke="none"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`,
    map: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    upload: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="m9.5 14.5 2.5-2.5 2.5 2.5"/></svg>`,
    quiz: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    user: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    edit: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
    video: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`,
    bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    sliders: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    search: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    sun: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    moon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="3" y1="20" x2="21" y2="20"/></svg>`,
    discussion: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/></svg>`,
    dots: `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`,
    back: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
  };

  function renderUniversalNavPairHtml(opts) {
    const o = opts || {};
    const cls = [
      "racm-unav-pair",
      o.compact ? "is-compact" : "",
      o.darkHud ? "is-dark-hud" : "",
      o.mobileTight ? "is-mobile-tight" : "",
      o.extraClass || ""
    ]
      .filter(Boolean)
      .join(" ");
    const focusAttr = o.modalFocus
      ? " data-tv-modal-focus"
      : o.tvRow != null
        ? ` data-tv-focus data-tv-row="${esc(String(o.tvRow))}"`
        : o.tvFocus
          ? " data-tv-focus"
          : "";
    const backLbl = esc(t("ย้อนกลับ", "Back"));
    const homeLbl = esc(t("หน้าหลักใหญ่", "Main Home"));
    const backTitle = esc(t("ย้อนกลับ 1 หน้าก่อนหน้านี้", "Go back 1 previous screen"));
    const homeTitle = esc(t("กลับหน้าหลักใหญ่พอร์ทัล RACM 303", "Return to Main RACM 303 Home Page"));
    return (
      `<div class="${cls}" role="navigation" aria-label="${o.onlyBack ? "ปุ่มย้อนกลับ" : "ปุ่มย้อนกลับและหน้าหลักใหญ่"}">` +
      `<button type="button" class="racm-unav-btn is-back" data-racm-nav="back" title="${backTitle}"${focusAttr}>${ICONS.back}<span class="racm-unav-lbl">${backLbl}</span></button>` +
      (o.onlyBack
        ? ""
        : `<button type="button" class="racm-unav-btn is-home" data-racm-nav="home" title="${homeTitle}"${focusAttr}>${ICONS.home}<span class="racm-unav-lbl">${homeLbl}</span></button>`) +
      `</div>`
    );
  }

  function createUniversalNavPairDOM(opts) {
    const tmp = document.createElement("div");
    tmp.innerHTML = renderUniversalNavPairHtml(opts);
    return tmp.firstElementChild;
  }

  const NAV_GROUP_MAP = {
    home: "home",
    schedule: "schedule",
    fieldwork: "groups",
    discussion: "groups",
    "hs-discussion": "health-systems",
    textbooks: "health-systems",
    "systems-forum": "health-systems",
    practice: "health-systems",
    manual: "manual",
    "faculty-docs": "health-systems",
    epidemiology: "epidemiology",
    "survey-design": "survey-design",
    submissions: "admin",
    leave: "admin",
    audit: "admin"
  };

  const rememberedSubTab = {
    "health-systems": "textbooks",
    groups: "fieldwork",
    admin: "submissions"
  };

  let portalViewMode = "tv";
  let driveBrowserActive = false;
  let drivePath = []; // [] | ["schedule"] | ["health-systems"] | ["health-systems","HS1"] | ["epidemiology"] | ["survey-design"] | ["fieldwork"] | ["manuals"] | ["admin"]
  let driveLayout = localStorage.getItem("racm303_course_drive_layout") === "list" ? "list" : "grid";
  let driveSearchQuery = "";

  const COURSE_DRIVE_TRIANGLE_SVG =
    `<svg class="gdrive-logo-svg" viewBox="0 0 87.3 78" aria-hidden="true">` +
    `<path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>` +
    `<path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z" fill="#00ac47"/>` +
    `<path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335"/>` +
    `<path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>` +
    `<path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>` +
    `<path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>` +
    `</svg>`;

  const COURSE_DRIVE_FOLDER_SVG =
    `<svg class="gdrive-folder-svg" viewBox="0 0 24 24" aria-hidden="true">` +
    `<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h3.9c.7 0 1.36.3 1.82.82l1.16 1.36c.3.35.74.55 1.2.55H18.5A2.5 2.5 0 0 1 21 9.23v8.27A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5v-11z" fill="#f59e0b"/>` +
    `<path d="M3 9.2h18v8.3A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5V9.2z" fill="#fbbf24"/>` +
    `</svg>`;

  /* ---------- 1. Mount Floating Top TV Capsule Bar ---------- */
  function mountTvTopCapsule() {
    const header = document.querySelector("header.masthead");
    if (!header || $("tvHeaderDock")) return;
    header.classList.add("tv-masthead");

    const dock = document.createElement("div");
    dock.className = "tv-header-dock";
    dock.id = "tvHeaderDock";

    const otherPortalUrl =
      ROLE === "faculty"
        ? "https://smartwoo.github.io/racm303-2569-student/"
        : "https://smartwoo.github.io/racm303-2569-faculty-member/";

    dock.innerHTML = `
      <div class="tv-nav-capsule" role="navigation" aria-label="เมนูนำทางหลัก">
        <div class="tv-capsule-left-cluster">
          ${renderUniversalNavPairHtml({ compact: true, tvRow: "0", onlyBack: true })}
          <button type="button" class="tv-brand-pill" id="tvBrandHomeBtn" data-tv-focus data-tv-row="0" title="กลับหน้าหลักใหญ่ RACM 303">
            <span class="tv-brand-badge">${ROLE === "faculty" ? "FAC" : "STU"}</span>
            <span class="tv-brand-text">
              <span class="tv-brand-title">RACM 303</span>
              <span class="tv-brand-role" id="tvBrandRoleLabel">${ROLE === "faculty" ? "อาจารย์" : "นักศึกษา"}</span>
            </span>
          </button>
        </div>

        <div class="tv-pill-nav" id="tvPillNavList">
          <button type="button" class="tv-nav-pill" data-tv-nav="home" data-tv-focus data-tv-row="0" aria-current="page">หน้าหลัก</button>
          <button type="button" class="tv-nav-pill" data-tv-nav="schedule" data-tv-focus data-tv-row="0">${ROLE === "faculty" ? "ตารางสอน" : "ตารางเรียน"}</button>
          <button type="button" class="tv-nav-pill" data-tv-nav="groups" data-tv-focus data-tv-row="0">กลุ่ม &amp; พื้นที่</button>
          <button type="button" class="tv-nav-pill" data-tv-nav="health-systems" data-tv-focus data-tv-row="0">ระบบสุขภาพ</button>
          <button type="button" class="tv-nav-pill" data-tv-nav="epidemiology" data-tv-focus data-tv-row="0">ระบาดวิทยา</button>
          <button type="button" class="tv-nav-pill" data-tv-nav="survey-design" data-tv-focus data-tv-row="0">การออกแบบ Study Design for Health Survey</button>
          <button type="button" class="tv-nav-pill" data-tv-nav="manual" data-tv-focus data-tv-row="0">คู่มือรายวิชา</button>
          <button type="button" class="tv-nav-pill" data-tv-nav="admin" data-tv-focus data-tv-row="0">
            <span>${ROLE === "faculty" ? "ตรวจงาน & ใบลา" : "ส่งงาน & ใบลา"}</span>
            <span class="tv-pill-dot" id="tvAdminNotifDot" hidden>0</span>
          </button>
        </div>

        <div class="tv-utility-cluster">
          ${
            ROLE === "faculty"
              ? `<button type="button" class="tv-corner-upload-pill is-faculty-upload" id="tvCornerUploadBtn" data-tv-focus data-tv-row="0" title="มุม Upload Slide & ไฟล์ประกอบการสอน (ซิงค์เว็บ & GitHub)">
                  ${ICONS.upload}
                  <span class="tv-corner-upload-label">Upload สื่อสอน</span>
                  <span class="tv-corner-upload-count" id="tvCornerUploadCount">0</span>
                </button>`
              : ""
          }
          <button type="button" class="tv-icon-pill" id="tvSearchBtn" data-tv-focus data-tv-row="0" title="ค้นหาด่วน (⌘K หรือ /)" aria-label="ค้นหา">${ICONS.search}</button>
          <button type="button" class="tv-profile-pill" id="tvProfileBtn" data-tv-focus data-tv-row="0" title="ตั้งค่าชื่อหรือกลุ่มของฉัน">
            <span class="tv-profile-avatar" id="tvProfileAvatar">${ICONS.user}</span>
            <span class="tv-profile-label" id="tvProfileLabel">${ROLE === "faculty" ? "เลือกอาจารย์" : "เลือกโปรไฟล์"}</span>
          </button>
          <button type="button" class="tv-icon-pill" id="tvProfileQuickClearBtn" hidden title="ล้างโปรไฟล์ที่เลือกไว้ / สลับผู้ใช้" aria-label="ล้างโปรไฟล์" style="color:#dc2626;font-weight:700;font-size:13px">✕</button>
          <button type="button" class="tv-icon-pill" id="tvThemeQuickBtn" data-tv-focus data-tv-row="0" title="สลับโหมดสว่าง / โหมดมืด" aria-label="สลับโหมดสี">${ICONS.moon}</button>
          <button type="button" class="tv-icon-pill" id="tvMoreBtn" data-tv-focus data-tv-row="0" aria-expanded="false" title="ตัวเลือกเพิ่มเติม" aria-label="ตัวเลือกเพิ่มเติม">${ICONS.dots}</button>
        </div>
      </div>

      <div class="tv-more-popover" id="tvMorePopover" hidden>
        <button type="button" class="tv-menu-item" id="tvMenuLangBtn">
          <span>สลับภาษา (Language)</span>
          <strong id="tvMenuLangCode">TH / EN</strong>
        </button>
        <button type="button" class="tv-menu-item" id="tvMenuCourseDriveBtn">
          <span>📁 โฟลเดอร์ไฟล์ทั้งรายวิชา (Course Drive)</span>
          <span>→</span>
        </button>
        ${
          ROLE === "faculty"
            ? `<button type="button" class="tv-menu-item" id="tvMenuPrintoutHubBtn"><span>🖨️ เอกสารสำหรับอาจารย์ (Print-out PDF)</span><span>→</span></button>
               <button type="button" class="tv-menu-item" id="tvMenuUploadSlideBtn"><span>อัปโหลด Slide ประกอบการสอน</span><span>→</span></button>`
            : `<a class="tv-menu-item" href="https://forms.gle/1Gsg2SmSfuuEwmcE9" target="_blank" rel="noopener"><span>ส่งสไลด์ &amp; Health Survey</span><span>↗</span></a>`
        }
        <a class="tv-menu-item" href="https://elearning.ra.mahidol.ac.th/ramed/course/view.php?id=398" target="_blank" rel="noopener">
          <span>ห้องเรียน RAMA E-learning</span>
          <span>↗</span>
        </a>
        <div class="tv-menu-divider"></div>
        <a class="tv-menu-item" href="${otherPortalUrl}" target="_blank" rel="noopener">
          <span>${ROLE === "faculty" ? "สลับไปฝั่งนักศึกษา (Student)" : "สำหรับอาจารย์ (Faculty Portal)"}</span>
          <span>↗</span>
        </a>
      </div>
    `;

    header.appendChild(dock);

    $("tvBrandHomeBtn").addEventListener("click", () => {
      navigateTvTab("home");
    });

    dock.querySelectorAll("[data-tv-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const navKey = btn.dataset.tvNav;
        const api = getApi();
        const st = api && api.getState ? api.getState() : null;
        if (navKey === "epidemiology") {
          hideCourseDriveBrowser();
          if (api && api.openEpidemiology) {
            api.openEpidemiology("all");
            syncSubpageBar();
          } else {
            navigateTvTab("epidemiology");
          }
        } else if (navKey === "home" || navKey === "schedule" || navKey === "survey-design" || navKey === "manual") {
          navigateTvTab(navKey);
        } else if (navKey === "health-systems") {
          const targetHsTab = rememberedSubTab["health-systems"] || "textbooks";
          const pracVal = ($("practiceModuleFilter") && $("practiceModuleFilter").value) || "";
          const hasStaleEpReaderOrPractice =
            st &&
            (/^(EP[1-9]|RAGE301)/i.test(String(st.activeHsModule || st.activeDocId || "")) ||
              (targetHsTab === "practice" && /^(EP[1-9]|RAGE301)$/i.test(String(pracVal || st.activeHsModule || ""))) ||
              (targetHsTab === "textbooks" && (st.textbookSubMode !== "docs-drive" || st.tbDriveScope !== "folders")));
          if (api && api.openTextbookDriveFolder && (targetHsTab === "textbooks" || hasStaleEpReaderOrPractice)) {
            hideCourseDriveBrowser();
            if (st && !/^HS[1-6]$/i.test(String(st.activeHsModule || ""))) {
              st.activeHsModule = "HS1";
            }
            api.openTextbookDriveFolder("FOLDERS");
            syncSubpageBar();
          } else {
            navigateTvTab(targetHsTab);
          }
        } else if (navKey === "groups") {
          navigateTvTab(rememberedSubTab.groups || "fieldwork");
        } else if (navKey === "admin") {
          navigateTvTab(rememberedSubTab.admin || "submissions");
        }
      });
    });

    $("tvSearchBtn").addEventListener("click", () => {
      const api = getApi();
      if (api && api.openGlobalSpotlight) api.openGlobalSpotlight();
    });

    $("tvProfileBtn").addEventListener("click", () => openProfileModal());

    const quickClrProfBtn = $("tvProfileQuickClearBtn");
    if (quickClrProfBtn) {
      quickClrProfBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        selectedProfileAreaFilter = "";
        const api = getApi();
        if (api && typeof api.clearAllPersonalization === "function") {
          api.clearAllPersonalization({ keepCurrentTab: true });
        }
        syncProfilePill();
        if (!api || !api.getState || api.getState().activeTab === "home") {
          renderHomeLauncher();
        }
      });
    }

    $("tvThemeQuickBtn").addEventListener("click", () => {
      const legacyThemeBtn = $("themeToggleBtn");
      if (legacyThemeBtn) legacyThemeBtn.click();
      syncThemeIcon();
    });

    const moreBtn = $("tvMoreBtn");
    const morePop = $("tvMorePopover");
    moreBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const next = morePop.hidden;
      morePop.hidden = !next;
      moreBtn.setAttribute("aria-expanded", next ? "true" : "false");
    });

    $("tvMenuLangBtn").addEventListener("click", () => {
      morePop.hidden = true;
      moreBtn.setAttribute("aria-expanded", "false");
      if ($("langToggleBtn")) $("langToggleBtn").click();
      setTimeout(() => {
        syncTopBarLabels();
        renderHomeLauncher();
        syncSubpageBar();
      }, 30);
    });

    const cdMenuBtn = $("tvMenuCourseDriveBtn");
    if (cdMenuBtn) {
      cdMenuBtn.addEventListener("click", () => {
        morePop.hidden = true;
        moreBtn.setAttribute("aria-expanded", "false");
        openCourseDriveAtPath([]);
      });
    }

    const cornerUpBtn = $("tvCornerUploadBtn");
    if (cornerUpBtn) {
      cornerUpBtn.addEventListener("click", () => openGlobalUploadModal("w1-d1-st"));
    }

    if (ROLE === "faculty" && !$("tvFloatingUploadFab")) {
      const fab = document.createElement("button");
      fab.type = "button";
      fab.className = "tv-floating-upload-fab hsd-no-print";
      fab.id = "tvFloatingUploadFab";
      fab.title = "เปิดมุม Upload Slide / ไฟล์ประกอบการสอน & ซิงค์ GitHub";
      fab.innerHTML = `${ICONS.upload} <span>Upload Slide / GitHub</span>`;
      fab.addEventListener("click", () => openGlobalUploadModal("w1-d1-st"));
      document.body.appendChild(fab);
    }

    const prHubBtn = $("tvMenuPrintoutHubBtn");
    if (prHubBtn) {
      prHubBtn.addEventListener("click", () => {
        morePop.hidden = true;
        moreBtn.setAttribute("aria-expanded", "false");
        hideCourseDriveBrowser();
        const api = getApi();
        if (api && api.openFacultyPrintoutHub) api.openFacultyPrintoutHub();
        else navigateTvTab("manual");
      });
    }

    const upSlideBtn = $("tvMenuUploadSlideBtn");
    if (upSlideBtn) {
      upSlideBtn.addEventListener("click", () => {
        morePop.hidden = true;
        moreBtn.setAttribute("aria-expanded", "false");
        openGlobalUploadModal("w1-d1-st");
      });
    }

    document.addEventListener("click", (ev) => {
      if (!morePop.hidden && !dock.contains(ev.target)) {
        morePop.hidden = true;
        moreBtn.setAttribute("aria-expanded", "false");
      }
    });

    syncThemeIcon();
    syncProfilePill();
    setTimeout(syncUploadCountBadge, 60);
  }

  function syncThemeIcon() {
    const btn = $("tvThemeQuickBtn");
    if (!btn) return;
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    btn.innerHTML = isDark ? ICONS.sun : ICONS.moon;
    btn.title = isDark ? t("สลับเป็นโหมดสว่าง", "Switch to Light Mode") : t("สลับเป็นโหมดมืด", "Switch to Dark Mode");
  }

  function syncTopBarLabels() {
    const roleLbl = $("tvBrandRoleLabel");
    if (roleLbl) {
      roleLbl.textContent = ROLE === "faculty" ? t("อาจารย์", "Faculty") : t("นักศึกษา", "Student");
    }
    const labels = {
      home: t("หน้าหลัก", "Home"),
      schedule: ROLE === "faculty" ? t("ตารางสอน", "Schedule") : t("ตารางเรียน", "Schedule"),
      groups: t("กลุ่ม & พื้นที่", "Groups & Sites"),
      "health-systems": t("ระบบสุขภาพ", "Health Systems"),
      epidemiology: t("ระบาดวิทยา", "Epidemiology"),
      "survey-design": t("การออกแบบ Study Design for Health Survey", "Study Design for Health Survey"),
      manual: t("คู่มือรายวิชา", "Manual"),
      admin: ROLE === "faculty" ? t("ตรวจงาน & ใบลา", "Admin & Leave") : t("ส่งงาน & ใบลา", "Submit & Leave")
    };
    document.querySelectorAll("[data-tv-nav]").forEach((btn) => {
      const k = btn.dataset.tvNav;
      if (k === "admin") {
        const span = btn.querySelector("span:first-child");
        if (span) span.textContent = labels[k];
      } else if (labels[k]) {
        btn.textContent = labels[k];
      }
    });
    syncViewModeSwitchUI();
    syncProfilePill();
    if (typeof syncUniversalNavLabels === "function") {
      syncUniversalNavLabels();
    }
  }

  function syncProfilePill() {
    const api = getApi();
    const st = api && api.getState ? api.getState() : {};
    const pill = $("tvProfileBtn");
    const avatar = $("tvProfileAvatar");
    const label = $("tvProfileLabel");
    if (!pill || !avatar || !label) return;

    const quickClr = $("tvProfileQuickClearBtn");
    if (ROLE === "student" && st.myStudent) {
      const s = st.myStudent;
      const nick = s.nickname ? s.nickname : s.name.split(" ")[0];
      pill.classList.add("has-profile");
      avatar.textContent = getCleanMonogram(nick);
      label.textContent = `${nick} · ${s.area}`;
      if (quickClr) quickClr.hidden = false;
    } else if (ROLE === "faculty" && st.myTeacherKey) {
      pill.classList.add("has-profile");
      avatar.textContent = getCleanMonogram(st.myTeacherKey);
      label.textContent = `อ.${st.myTeacherKey}`;
      if (quickClr) quickClr.hidden = false;
    } else {
      pill.classList.remove("has-profile");
      avatar.innerHTML = ICONS.user;
      label.textContent = ROLE === "faculty" ? t("เลือกอาจารย์", "Select Faculty") : t("เลือกโปรไฟล์", "My Profile");
      if (quickClr) quickClr.hidden = true;
    }

    const legacyLeaveBadge = $("facTopLeaveBadge");
    const dot = $("tvAdminNotifDot");
    if (dot && legacyLeaveBadge) {
      const cnt = Number(legacyLeaveBadge.textContent || "0");
      dot.hidden = legacyLeaveBadge.hidden || !(cnt > 0);
      dot.textContent = String(cnt);
    }
  }

  function navigateTvTab(tabId) {
    if (window.RACM_HSD_ROOM_PAGE && tabId === "home") {
      window.location.href = "./";
      return;
    }
    hideCourseDriveBrowser();
    const api = getApi();
    if (!api) return;
    api.switchTab(tabId, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- 2. Mount Apple TV / Google TV Home Launcher (#panel-home) ---------- */
  function ensureHomePanelExists() {
    const main = document.querySelector(".portal-main");
    if (!main) return null;
    let panel = $("panel-home");
    if (!panel) {
      panel = document.createElement("section");
      panel.className = "tab-panel";
      panel.id = "panel-home";
      panel.setAttribute("aria-label", "หน้าหลัก RACM 303");
      const api = getApi();
      const st = api && api.getState ? api.getState() : null;
      if ((st && st.activeTab && st.activeTab !== "home") || window.RACM_HSD_ROOM_PAGE) {
        panel.hidden = true;
      }
      main.insertBefore(panel, main.firstChild);
    }
    return panel;
  }

  function doesTeacherMatchHeroSession(s, teacherKey) {
    if (!teacherKey) return true;
    if (String(s.lecturers || "").includes(teacherKey)) return true;
    if (s.hsModule) {
      const rotMatch = (SCHED.hsRotation || []).some((r) => {
        const slot = r && r[s.hsModule];
        const inst = slot && typeof slot === "object" ? slot.instructor : slot;
        return String(inst || "").includes(teacherKey);
      });
      if (rotMatch) return true;
    }
    if (s.isFieldGroupSession) {
      const siteMatch = (SCHED.fieldworkSites || []).some((site) => {
        const advMatch =
          String(site.advisors || "").includes(teacherKey) ||
          (Array.isArray(site.advisorKeys) && site.advisorKeys.includes(teacherKey));
        if (!advMatch) return false;
        return !Array.isArray(s.allowedSites) || s.allowedSites.includes(site.id);
      });
      if (siteMatch) return true;
    }
    return JSON.stringify(s.groupRooms || "").includes(teacherKey);
  }

  function resolveHeroPrimaryActionSpec(sess, ctx) {
    const api = getApi();
    if (!sess) return null;

    if (sess.id === "w1-d1-orient" || sess.code === "ORIENT") {
      return {
        label: t("เปิดสไลด์ปฐมนิเทศ (Orientation)", "Open Orientation Slides"),
        run: () => {
          if (window.RACM_ORIENTATION_DECK) window.RACM_ORIENTATION_DECK.open(0);
          else if (api && api.openEventModal) api.openEventModal(sess);
          else navigateTvTab("schedule");
        }
      };
    }

    if (sess.id === "w1-d1-st" || sess.code === "ST1") {
      return {
        label: t("เปิดสไลด์ & บทเรียน ST1", "Open ST1 Slides & Hub"),
        run: () => {
          if (window.RACM_ST1_DECK) window.RACM_ST1_DECK.open(0);
          else openEpisodeModal("ST1");
        }
      };
    }

    if (sess.id === "w5-d2-cld-ws") {
      return {
        label: t("เปิดสไลด์ ST2: System Archetypes (48 สไลด์)", "Open ST2: System Archetypes (48 Slides)"),
        run: () => {
          if (window.RACM_ST2_DECK) window.RACM_ST2_DECK.open(0);
          else if (api && api.openSystemsForum) api.openSystemsForum("w5-d2-cld-ws");
        }
      };
    }

    if (sess.hsModule && /^HS[1-6]$/i.test(sess.hsModule)) {
      const mod = sess.hsModule.toUpperCase();
      return {
        label: t(`เปิด Case Discussion ${mod}`, `Open ${mod} Case Discussion`),
        run: () => {
          hideCourseDriveBrowser();
          if (api && api.openHsDiscussion) api.openHsDiscussion(mod);
          else openEpisodeModal(mod);
        }
      };
    }

    if (sess.id === "w2-d1-hs2-lec") {
      return {
        label: t("เปิดสไลด์บรรยาย HS2 (94 สไลด์ · 16:9)", "Open HS2 Lecture Slides (94 Slides)"),
        run: () => {
          if (window.RACM_HS2_DECK) window.RACM_HS2_DECK.open(0);
          else openEpisodeModal("HS2");
        }
      };
    }

    const hsDocMatch = String(sess.code || sess.docLink || "").match(/^(HS[1-6])$/i);
    if (hsDocMatch) {
      const mod = hsDocMatch[1].toUpperCase();
      return {
        label: t(`เปิดบทเรียน & สไลด์ ${mod}`, `Open ${mod} Hub & Slides`),
        run: () => openEpisodeModal(mod)
      };
    }

    if (sess.category === "PANEL") {
      const panel = matchCustomPanel(sess.id);
      if (panel) {
        return {
          label:
            ROLE === "student"
              ? t(`💬 ส่งคำถามสดถึงวิทยากร · ${panel.forum.caseLabel}`, "💬 Submit Live Q&A Question")
              : t(`เปิดสไลด์เสวนา · ${panel.forum.caseLabel}`, `Open ${panel.forum.code} Panel Slides`),
          run: panel.open
        };
      }
      const hasDeck =
        window.RACM_PANEL_DECK &&
        typeof window.RACM_PANEL_DECK.hasDeck === "function" &&
        window.RACM_PANEL_DECK.hasDeck(sess.id);
      return {
        label: hasDeck
          ? t("เปิดสไลด์เวทีเสวนา", "Open Panel Slides")
          : t("เปิดรายละเอียดเวทีเสวนา", "Open Panel Hub"),
        run: () => {
          if (hasDeck) window.RACM_PANEL_DECK.open(sess.id, 0);
          else if (api && api.openSystemsForum) api.openSystemsForum(sess.id);
          else if (api && api.openEventModal) api.openEventModal(sess);
          else navigateTvTab("systems-forum");
        }
      };
    }

    if (sess.category === "EP") {
      if (sess.actionUrl && !sess.zoom) {
        return {
          label: sess.actionLabel || t("เปิดทำแบบฝึกหัด E-learning ↗", "Open E-learning Exercise ↗"),
          href: sess.actionUrl
        };
      }
      if (sess.id === "w3-d2-spss") {
        return {
          label: t("เปิดสไลด์ & ปฏิบัติการ SPSS", "Open SPSS Workshop Slides"),
          run: () => {
            if (window.RACM_SPSS_DECK && typeof window.RACM_SPSS_DECK.open === "function") {
              window.RACM_SPSS_DECK.open(0);
            } else if (api && api.openEpidemiology) {
              api.openEpidemiology("spss");
            } else {
              navigateTvTab("epidemiology");
            }
          }
        };
      }
      const epSecMap = {
        "w1-d3-ep123": { sec: "ep1", label: t("เปิด Video & สไลด์ EP1–EP3", "Open EP1–EP3 Video Studio") },
        "w2-d3-ep45": { sec: "ep4", label: t("เปิด Video & สไลด์ EP4–EP5", "Open EP4–EP5 Video Studio") },
        "w2-d3-ex34": { sec: "ep4", label: t("เปิดทบทวน EP4–EP5 & โจทย์", "Open EP4–EP5 Studio") },
        "w2-d4-ep678": { sec: "ep6", label: t("เปิด Video & สไลด์ EP6–EP8", "Open EP6–EP8 Video Studio") },
        "w2-d4-ep9-ex56": { sec: "ep9", label: t("เปิด Video & สไลด์ EP9 (EBM)", "Open EP9 EBM Studio") }
      };
      const mapped = epSecMap[sess.id] || {
        sec: "all",
        label: t("เปิดหมวดระบาดวิทยา (EP1–EP9)", "Open Epidemiology Hub")
      };
      return {
        label: mapped.label,
        run: () => {
          if (api && api.openEpidemiology) api.openEpidemiology(mapped.sec);
          else navigateTvTab("epidemiology");
        }
      };
    }

    if (sess.isFieldGroupSession) {
      const areaName = (ctx && ctx.areaVal) || "";
      return {
        label: areaName
          ? t(`เปิดข้อมูลกลุ่ม${areaName}`, `Open ${areaName} Site`)
          : t("เปิดผัง 9 กลุ่มพื้นที่ภาคสนาม", "Open 9 Fieldwork Sites"),
        run: () => {
          if (api && api.openFieldworkSite) api.openFieldworkSite(areaName);
          else navigateTvTab("fieldwork");
        }
      };
    }

    if (sess.category === "EXAM") {
      if (sess.actionUrl) {
        return {
          label: sess.actionLabel || t("เปิดหน้าส่งงาน ↗", "Open Submission Link ↗"),
          href: sess.actionUrl
        };
      }
      return {
        label: t("ดูรายละเอียด & เกณฑ์การสอบ", "View Exam Details & Rules"),
        run: () => {
          if (api && api.openEventModal) api.openEventModal(sess);
          else navigateTvTab("schedule");
        }
      };
    }

    if (String(sess.code || "").startsWith("SDL")) {
      return {
        label: t("เปิดคลังบทเรียนเตรียมสอบ HS1–HS6", "Open HS1–HS6 Study Hub"),
        run: () => {
          if (api && api.openTextbookDriveFolder) api.openTextbookDriveFolder("FOLDERS");
          else navigateTvTab("textbooks");
        }
      };
    }

    return {
      label: t("ดูรายละเอียดคาบเรียน", "View Session Details"),
      run: () => {
        if (api && api.openEventModal) api.openEventModal(sess);
        else navigateTvTab("schedule");
      }
    };
  }

  function getHeroTimetableSnapshot() {
    const api = getApi();
    const st = api && api.getState ? api.getState() : {};
    const now = getBangkokNow();
    const rawCtx = api && api.getActivePersonalContext ? api.getActivePersonalContext() : {};
    const activeTeacherKey = ROLE === "faculty" ? st.myTeacherKey || rawCtx.teacherVal || "" : "";
    const ctx = activeTeacherKey && !rawCtx.teacherVal ? { ...rawCtx, teacherVal: activeTeacherKey } : rawCtx;

    let basePool = (SCHED.sessions || []).filter(
      (s) => (ROLE === "faculty" || s.studentVisible !== false) && s.category !== "STAFF" && s.category !== "HOLIDAY"
    );

    if (ctx.siteObj && ctx.siteObj.id) {
      basePool = basePool.filter(
        (s) => !Array.isArray(s.allowedSites) || s.allowedSites.includes(ctx.siteObj.id)
      );
    }

    if (ROLE === "faculty" && activeTeacherKey) {
      const tMatches = basePool.filter((s) => doesTeacherMatchHeroSession(s, activeTeacherKey));
      if (tMatches.length) basePool = tMatches;
    }

    const items = basePool
      .map((s) => {
        const eff =
          api && api.resolveEffectiveSessionDetails ? api.resolveEffectiveSessionDetails(s, ctx) : null;
        const startISO = (eff && eff.startISO) || s.dateISO || "";
        const endISO = (eff && eff.endISO) || s.endDateISO || startISO;
        const isMultiDay = endISO > startISO || s.code === "FIELD";
        const startMin = parseTimeMin(s.startTime, 8 * 60 + 30);
        const endMin = parseTimeMin(s.endTime, 17 * 60);

        let temporalStatus = "upcoming";
        if (endISO < now.todayISO) {
          temporalStatus = "past";
        } else if (startISO > now.todayISO) {
          temporalStatus = "upcoming";
        } else if (isMultiDay) {
          if (now.todayISO === endISO && now.nowMin >= endMin) temporalStatus = "past";
          else if (now.todayISO === startISO && now.nowMin < startMin) temporalStatus = "upcoming";
          else temporalStatus = "live";
        } else {
          if (now.nowMin >= endMin) temporalStatus = "past";
          else if (now.nowMin >= startMin) temporalStatus = "live";
          else temporalStatus = "upcoming";
        }

        return { session: s, eff, startISO, endISO, isMultiDay, startMin, endMin, temporalStatus };
      })
      .sort((a, b) => {
        if (a.startISO !== b.startISO) return a.startISO.localeCompare(b.startISO);
        if (a.isMultiDay !== b.isMultiDay) return a.isMultiDay ? 1 : -1;
        return a.startMin - b.startMin;
      });

    let autoIdx = items.findIndex((x) => x.temporalStatus === "live" && !x.isMultiDay);
    if (autoIdx < 0) {
      const soonTimedIdx = items.findIndex(
        (x) =>
          x.temporalStatus === "upcoming" &&
          !x.isMultiDay &&
          x.startISO === now.todayISO &&
          x.startMin - now.nowMin <= 90
      );
      const liveMultiIdx = items.findIndex((x) => x.temporalStatus === "live" && x.isMultiDay);
      if (soonTimedIdx >= 0) autoIdx = soonTimedIdx;
      else if (liveMultiIdx >= 0) autoIdx = liveMultiIdx;
    }
    if (autoIdx < 0) {
      autoIdx = items.findIndex((x) => x.temporalStatus === "upcoming");
    }

    let courseCompleted = false;
    if (autoIdx < 0 && items.length > 0) {
      courseCompleted = true;
      autoIdx = items.length - 1;
    }

    const maxOffset = items.length ? items.length - 1 - Math.max(0, autoIdx) : 0;
    const minOffset = items.length ? -Math.max(0, autoIdx) : 0;
    if (heroSessionOffset > maxOffset) heroSessionOffset = maxOffset;
    if (heroSessionOffset < minOffset) heroSessionOffset = minOffset;

    const activeIdx = items.length ? Math.min(items.length - 1, Math.max(0, autoIdx + heroSessionOffset)) : -1;
    const featured = activeIdx >= 0 ? items[activeIdx] : null;
    const isPreviewingOther = heroSessionOffset !== 0;

    const hasProfile = Boolean(
      (ROLE === "student" && st.myStudent) || (ROLE === "faculty" && st.myTeacherKey)
    );

    let profileBadgeText = "";
    if (ROLE === "student" && st.myStudent) {
      const s = st.myStudent;
      const shortName = s.nickname ? `${s.fullName.split(" ")[0]} (${s.nickname})` : s.fullName;
      profileBadgeText = `${shortName} · Disc ${s.disc} · ${s.area}`;
    } else if (ROLE === "student" && ctx.areaVal) {
      profileBadgeText = t(`กลุ่มพื้นที่ ${ctx.areaVal}`, `Site: ${ctx.areaVal}`);
    } else if (ROLE === "faculty" && activeTeacherKey) {
      const foundT = (ROSTER.courseTeachers || []).find((x) => x.key === activeTeacherKey);
      profileBadgeText = foundT ? foundT.label : `อ.${activeTeacherKey}`;
    }

    let kickerText = "";
    let kickerClass = "";
    let kickerDotHtml = "";
    let isLiveNow = false;
    let isStartingSoon = false;
    let showProgressBar = false;
    let progressPct = 0;

    if (!featured) {
      kickerText =
        ROLE === "faculty"
          ? t("สำหรับคณาจารย์ · ตารางสอน RACM 303", "Faculty · Timetable")
          : t("สำหรับนักศึกษา · ตารางเรียน RACM 303", "Student · Timetable");
    } else if (isPreviewingOther) {
      const stepDiff = heroSessionOffset;
      const dirLabel =
        stepDiff > 0
          ? t(`ดูล่วงหน้า +${stepDiff} คาบ`, `Preview +${stepDiff}`)
          : t(`ย้อนดู ${stepDiff} คาบ`, `History ${stepDiff}`);
      const stateTag =
        featured.temporalStatus === "past"
          ? t("ผ่านแล้ว", "Completed")
          : featured.temporalStatus === "live"
            ? t("กำลังเรียน", "Live")
            : formatShortDateLabel(featured.startISO);
      kickerClass = "is-preview";
      kickerText = `${dirLabel} · ${stateTag}`;
    } else if (courseCompleted) {
      kickerClass = "is-completed";
      kickerText = t("🏁 สิ้นสุดตารางเรียนรายวิชา RACM 303 ปีการศึกษา 2569", "🏁 RACM 303 Course Timetable Completed");
    } else if (featured.temporalStatus === "live") {
      isLiveNow = true;
      kickerClass = "is-live";
      kickerDotHtml = `<span class="tv-hero-pulse-dot is-live" aria-hidden="true"></span>`;
      if (featured.isMultiDay) {
        const daysLeft = Math.max(0, diffDaysISO(featured.endISO, now.todayISO)) + 1;
        kickerText = t(
          `กำลังฝึกปฏิบัติงานภาคสนาม · เหลืออีก ${daysLeft} วัน`,
          `Fieldwork Live · ${daysLeft}d remaining`
        );
      } else {
        const remainMin = Math.max(1, featured.endMin - now.nowMin);
        const totalMin = Math.max(1, featured.endMin - featured.startMin);
        progressPct = Math.min(98, Math.max(5, Math.round(((now.nowMin - featured.startMin) / totalMin) * 100)));
        showProgressBar = true;
        kickerText =
          ROLE === "faculty"
            ? t(
                `กำลังสอน / ดำเนินการตอนนี้ · เหลืออีก ${formatDurationShort(remainMin)}`,
                `LIVE NOW · ${formatDurationShort(remainMin)} left`
              )
            : t(
                `กำลังเรียนอยู่ตอนนี้ · เหลืออีก ${formatDurationShort(remainMin)}`,
                `LIVE NOW · ${formatDurationShort(remainMin)} left`
              );
      }
    } else {
      const dDiff = diffDaysISO(featured.startISO, now.todayISO);
      if (dDiff === 0) {
        const waitMin = Math.max(1, featured.startMin - now.nowMin);
        if (waitMin <= 15) {
          isStartingSoon = true;
          kickerClass = "is-soon";
          kickerDotHtml = `<span class="tv-hero-pulse-dot is-soon" aria-hidden="true"></span>`;
          kickerText =
            ROLE === "faculty"
              ? t(`กำลังจะเริ่มสอนในอีก ${waitMin} นาที`, `Starting in ${waitMin}m`)
              : t(`เปิดเช็คชื่อเข้าเรียนแล้ว · เริ่มในอีก ${waitMin} นาที`, `Check-in Open · Starts in ${waitMin}m`);
        } else {
          kickerClass = "is-today-next";
          kickerDotHtml = `<span class="tv-hero-pulse-dot is-upcoming" aria-hidden="true"></span>`;
          kickerText =
            ROLE === "faculty"
              ? t(`คาบสอนถัดไปวันนี้ · อีก ${formatDurationShort(waitMin)}`, `Up Next Today · In ${formatDurationShort(waitMin)}`)
              : t(`คาบเรียนถัดไปวันนี้ · อีก ${formatDurationShort(waitMin)}`, `Up Next Today · In ${formatDurationShort(waitMin)}`);
        }
      } else {
        kickerClass = "is-upcoming";
        const startDisp = String(featured.session.startTime || "08:30").replace(":", ".");
        const relLabel =
          dDiff === 1
            ? t(`พรุ่งนี้ · เริ่ม ${startDisp} น.`, `Tomorrow · ${featured.session.startTime || "08:30"}`)
            : t(`อีก ${dDiff} วัน (${formatShortDateLabel(featured.startISO)})`, `In ${dDiff} days (${formatShortDateLabel(featured.startISO)})`);
        kickerText =
          ROLE === "faculty"
            ? `${t("คาบสอนถัดไป", "Up Next")} · ${relLabel}`
            : `${t("คาบเรียนถัดไป", "Up Next")} · ${relLabel}`;
      }
    }

    const nextSess = featured ? featured.session : null;
    const eff = featured ? featured.eff : null;
    const heroTitle = nextSess
      ? (eff && eff.title) || nextSess.title
      : t("เวชศาสตร์ชุมชนและวิทยาศาสตร์ระบบสุขภาพ (RACM 303)", "Community Medicine & Health Systems Science");
    const heroRoom = (eff && eff.room) || (nextSess && nextSess.room) || "";
    const heroCheckIn = nextSess && nextSess.checkIn && nextSess.checkIn !== "—" ? nextSess.checkIn : "";
    const heroMeta = nextSess
      ? [
          nextSess.dateTH || nextSess.dateISO,
          nextSess.timeLabel || "",
          heroRoom ? `📍 ${heroRoom}` : "",
          (nextSess.id === equitySession?.id || nextSess.id === policySession?.id) ? nextSess.format : "",
          heroCheckIn ? heroCheckIn : ""
        ]
          .filter(Boolean)
          .join("  ·  ")
      : t("พุธที่ 25 พฤศจิกายน – พุธที่ 30 ธันวาคม 2569", "25 Nov – 30 Dec 2026");

    const zoomUrl = nextSess && nextSess.zoom && nextSess.zoom.url ? nextSess.zoom.url : "";
    const upNextItems = [];
    if (featured && items.length > activeIdx + 1) {
      for (let i = activeIdx + 1; i < Math.min(items.length, activeIdx + 3); i++) {
        const u = items[i];
        const sameDate = u.startISO === featured.startISO;
        const timeCompact = String(u.session.timeLabel || u.session.startTime || "").replace(/\s*น\.$/, "");
        const whenLabel = sameDate
          ? timeCompact
          : `${formatShortDateLabel(u.startISO)} ${String(u.session.startTime || "").replace(":", ".")}`;
        const rawName = (u.eff && u.eff.title) || u.session.title || u.session.code || "";
        const cleanShort = rawName.length > 48 ? `${rawName.slice(0, 46).trim()}…` : rawName;
        upNextItems.push({
          index: i,
          sessionId: u.session.id,
          whenLabel,
          shortTitle: cleanShort,
          fullTitle: `${u.session.dateTH || u.startISO} (${u.session.timeLabel || ""}) — ${rawName}`
        });
      }
    }

    return {
      now,
      ctx,
      items,
      autoAnchorIndex: Math.max(0, autoIdx),
      activeIdx,
      featured,
      nextSess,
      eff,
      hasProfile,
      profileBadgeText,
      profileSignature: `${profileBadgeText}|${ctx.discVal || ""}|${ctx.areaVal || ""}|${activeTeacherKey}`,
      kickerText,
      kickerClass,
      kickerDotHtml,
      isLiveNow,
      isStartingSoon,
      showProgressBar,
      progressPct,
      heroTitle,
      heroMeta,
      zoomUrl,
      primaryAction: resolveHeroPrimaryActionSpec(nextSess, ctx),
      companionAction: resolveHeroCompanionActionSpec(nextSess, featured, items),
      upNextItems,
      canStepPrev: activeIdx > 0,
      canStepNext: activeIdx >= 0 && activeIdx < items.length - 1,
      syncClockText: t(`ซิงค์เวลา ${now.hhmm} น.`, `Synced ${now.hhmm.replace(".", ":")}`)
    };
  }

  function resolveHeroCompanionActionSpec(sess, featured, items) {
    const api = getApi();
    if (sess && (sess.id === equitySession?.id || sess.id === policySession?.id)) {
      const forum = api?.getSystemsForumSessions?.().find(s => s.id === sess.id);
      if (forum?.caseModule) return {
        icon: ICONS.discussion,
        extraClass: "is-case-disc-pill",
        label: `Case Discussion ${forum.caseModule} · ${forum.caseLabel}`,
        run: () => {
          hideCourseDriveBrowser();
          api.openHsDiscussion(forum.caseModule);
        }
      };
    }
    if (sess && sess.hsModule && /^HS[1-6]$/i.test(sess.hsModule)) {
      const mod = sess.hsModule.toUpperCase();
      return {
        icon: ICONS.book,
        extraClass: "",
        label: t(`เปิดบทเรียน & สไลด์ ${mod}`, `Open ${mod} Hub & Slides`),
        run: () => openEpisodeModal(mod)
      };
    }

    const hsDocMatch = sess ? String(sess.code || sess.docLink || "").match(/^(HS[1-6])$/i) : null;
    if (hsDocMatch) {
      const mod = hsDocMatch[1].toUpperCase();
      return {
        icon: ICONS.discussion,
        extraClass: "is-case-disc-pill",
        label: t(`ไปยัง Case Discussion ${mod}`, `Go to ${mod} Case Discussion`),
        run: () => {
          hideCourseDriveBrowser();
          if (api && api.openHsDiscussion) api.openHsDiscussion(mod);
          else openEpisodeModal(mod);
        }
      };
    }

    const targetISO = (featured && featured.startISO) || getBangkokTodayISO();
    const sameDayHsItem = Array.isArray(items)
      ? items.find(
          (x) =>
            x.startISO === targetISO &&
            ((x.session && x.session.hsModule && /^HS[1-6]$/i.test(x.session.hsModule)) ||
              (x.session && /^(HS[1-6])$/i.test(String(x.session.code || x.session.docLink || ""))))
        )
      : null;
    const sameDayMod = sameDayHsItem
      ? String(
          sameDayHsItem.session.hsModule || sameDayHsItem.session.code || sameDayHsItem.session.docLink || ""
        ).toUpperCase()
      : "";

    if (/^HS[1-6]$/.test(sameDayMod)) {
      return {
        icon: ICONS.discussion,
        extraClass: "is-case-disc-pill",
        label: t(`ไปยัง Case Discussion ${sameDayMod}`, `Go to ${sameDayMod} Case Discussion`),
        run: () => {
          hideCourseDriveBrowser();
          if (api && api.openHsDiscussion) api.openHsDiscussion(sameDayMod);
          else openEpisodeModal(sameDayMod);
        }
      };
    }

    return {
      icon: ICONS.discussion,
      extraClass: "is-case-disc-pill",
      label: t("ไปยัง Case Discussion", "Case Discussion"),
      run: () => {
        hideCourseDriveBrowser();
        if (api && api.openHsDiscussion) api.openHsDiscussion("DRIVE");
        else navigateTvTab("hs-discussion");
      }
    };
  }

  function renderHeroStageOnly(opts) {
    const options = opts || {};
    const heroEl = $("tvHeroStage");
    if (!heroEl) return;

    const api = getApi();
    const snap = getHeroTimetableSnapshot();
    const sig = [
      getLang(),
      ROLE,
      snap.now.todayISO,
      snap.now.hhmm,
      snap.nextSess ? snap.nextSess.id : "none",
      snap.kickerClass,
      snap.kickerText,
      snap.progressPct,
      heroSessionOffset,
      snap.profileSignature
    ].join("||");

    if (!options.force && sig === lastHeroSyncSignature) return;
    lastHeroSyncSignature = sig;

    const prevFocusedId =
      options.preserveFocus && document.activeElement && heroEl.contains(document.activeElement)
        ? document.activeElement.id
        : "";
    const wasTvFocused = Boolean(
      prevFocusedId && document.activeElement && document.activeElement.classList.contains("is-tv-focused")
    );

    heroEl.classList.toggle("is-hero-live", snap.isLiveNow);
    heroEl.classList.toggle("is-hero-soon", snap.isStartingSoon);

    const primaryIsGlass = Boolean(snap.zoomUrl && (snap.isLiveNow || snap.isStartingSoon));
    const primaryBtnHtml = snap.primaryAction
      ? snap.primaryAction.href
        ? `<a class="tv-hero-btn ${primaryIsGlass ? "is-glass" : "is-primary"}" id="tvHeroPrimaryBtn" href="${esc(snap.primaryAction.href)}" target="_blank" rel="noopener" data-tv-focus data-tv-row="1">▶ <span>${esc(snap.primaryAction.label)}</span></a>`
        : `<button type="button" class="tv-hero-btn ${primaryIsGlass ? "is-glass" : "is-primary"}" id="tvHeroPrimaryBtn" data-tv-focus data-tv-row="1">▶ <span>${esc(snap.primaryAction.label)}</span></button>`
      : "";

    const zoomBtnHtml = snap.zoomUrl
      ? `<a class="tv-hero-btn ${primaryIsGlass ? "is-primary" : "is-glass is-zoom-pill"}" id="tvHeroZoomBtn" href="${esc(snap.zoomUrl)}" target="_blank" rel="noopener" data-tv-focus data-tv-row="1">${ICONS.video} <span>${esc(t("เข้าห้องเรียน Zoom", "Join Zoom Room"))}</span></a>`
      : "";

    const companionBtnHtml = snap.companionAction
      ? `<button type="button" class="tv-hero-btn is-glass ${esc(snap.companionAction.extraClass || "")}" id="tvHeroCompanionBtn" data-tv-focus data-tv-row="1">${snap.companionAction.icon || ICONS.discussion} <span>${esc(snap.companionAction.label)}</span></button>`
      : "";

    heroEl.innerHTML = `
      <div class="tv-hero-top-row">
        <div class="tv-hero-status-cluster">
          <span class="tv-hero-kicker ${esc(snap.kickerClass)}">${snap.kickerDotHtml}<span>${esc(snap.kickerText)}</span></span>
          ${
            snap.profileBadgeText
              ? `<button type="button" class="tv-hero-profile-chip" id="tvHeroInlineProfileChip" title="${esc(t("คลิกเพื่อเปลี่ยนโปรไฟล์ / กลุ่ม", "Click to switch profile or group"))}">${ICONS.user} <span>${esc(snap.profileBadgeText)}</span></button>`
              : ""
          }
          <span class="tv-hero-sync-pill" role="group" aria-label="${esc(t("ตัวควบคุมซิงค์ตารางเวลา", "Timetable sync controls"))}">
            <button type="button" class="tv-hero-step-btn" id="tvHeroPrevSessBtn" title="${esc(t("ดูคาบก่อนหน้า", "Previous session"))}" aria-label="${esc(t("ดูคาบก่อนหน้า", "Previous session"))}" ${snap.canStepPrev ? "" : "disabled"}>‹</button>
            <span class="tv-hero-clock-txt">${esc(snap.syncClockText)}</span>
            <button type="button" class="tv-hero-step-btn" id="tvHeroNextSessBtn" title="${esc(t("ดูคาบถัดไป", "Next session"))}" aria-label="${esc(t("ดูคาบถัดไป", "Next session"))}" ${snap.canStepNext ? "" : "disabled"}>›</button>
            ${
              heroSessionOffset !== 0
                ? `<button type="button" class="tv-hero-reset-sync-btn" id="tvHeroResetSyncBtn" title="${esc(t("กลับมาซิงค์คาบปัจจุบัน/ถัดไปอัตโนมัติ", "Return to live/up-next sync"))}">${esc(t("↺ ซิงค์ปัจจุบัน", "↺ Live"))}</button>`
                : ""
            }
          </span>
        </div>
        <span class="tv-remote-hint"><kbd>◀</kbd><kbd>▲</kbd><kbd>▼</kbd><kbd>▶</kbd> ${esc(t("เลื่อนเลือกเหมือนรีโมต TV", "Arrow keys to navigate"))} · <kbd>Enter</kbd> ${esc(t("เปิด", "Open"))}</span>
      </div>

      <div class="tv-hero-body">
        <h1 class="tv-hero-title">${esc(snap.heroTitle)}</h1>
        <p class="tv-hero-meta">${esc(snap.heroMeta)}</p>
        ${
          snap.showProgressBar
            ? `<div class="tv-hero-live-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${snap.progressPct}" aria-label="${esc(t("ความคืบหน้าเวลาคาบเรียนปัจจุบัน", "Current session time progress"))}"><span class="tv-hero-live-progress-fill" style="width:${snap.progressPct}%"></span></div>`
            : ""
        }
        ${
          snap.upNextItems.length
            ? `<div class="tv-hero-upnext-strip">
                <span class="tv-hero-upnext-lbl">${esc(t("ถัดไป:", "Next:"))}</span>
                ${snap.upNextItems
                  .map(
                    (u) =>
                      `<button type="button" class="tv-hero-upnext-chip" data-hero-jump-idx="${u.index}" title="${esc(u.fullTitle)}"><span class="tv-huc-when">${esc(u.whenLabel)}</span><span class="tv-huc-name">${esc(u.shortTitle)}</span></button>`
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>

      <div class="tv-hero-actions">
        ${primaryIsGlass ? `${zoomBtnHtml}${primaryBtnHtml}` : `${primaryBtnHtml}${zoomBtnHtml}`}
        ${companionBtnHtml}
        <button type="button" class="tv-hero-btn is-glass" id="tvHeroScheduleBtn" data-tv-focus data-tv-row="1">${ICONS.calendar} <span>${esc(
          ROLE === "faculty" ? t("เปิดดูตารางสอน", "Open Schedule") : t("เปิดดูตารางเรียน", "Open Schedule")
        )}</span></button>
        ${
          ROLE === "faculty"
            ? `<button type="button" class="tv-hero-btn is-glass" id="tvHeroUploadBtn" data-tv-focus data-tv-row="1">${ICONS.upload} <span>${esc(
                t("อัปโหลด Slide / ไฟล์สอน (GitHub)", "Upload Slides / Files")
              )}</span></button>`
            : ""
        }
        ${
          snap.hasProfile
            ? `<button type="button" class="tv-hero-btn is-glass" id="tvHeroProfileBtn" data-tv-focus data-tv-row="1">${ICONS.edit} <span>${esc(t("เปลี่ยนโปรไฟล์", "Switch Profile"))}</span></button>`
            : `<button type="button" class="tv-hero-btn is-glass" id="tvHeroProfileBtn" data-tv-focus data-tv-row="1">${ICONS.user} <span>${esc(
                ROLE === "faculty"
                  ? t("เลือกชื่ออาจารย์ผู้สอน", "Select Faculty Profile")
                  : t("เลือกชื่อ / กลุ่มของฉัน", "Select My Name or Group")
              )}</span></button>`
        }
      </div>
    `;

    const heroPrimary = $("tvHeroPrimaryBtn");
    const panel = snap.nextSess && matchCustomPanel(snap.nextSess.id);
    heroEl.style.cursor = panel ? "pointer" : "";
    heroEl.onclick = panel ? (ev) => {
      if (!ev.target.closest("a,button") && !window.getSelection()?.toString()) panel.open();
    } : null;
    if (heroPrimary && snap.primaryAction && typeof snap.primaryAction.run === "function") {
      heroPrimary.addEventListener("click", () => snap.primaryAction.run());
    }

    const heroCompanion = $("tvHeroCompanionBtn");
    if (heroCompanion && snap.companionAction && typeof snap.companionAction.run === "function") {
      if (panel) heroCompanion.style.textWrap = "balance";
      heroCompanion.addEventListener("click", () => snap.companionAction.run());
    }

    const heroSchedBtn = $("tvHeroScheduleBtn");
    if (heroSchedBtn) {
      heroSchedBtn.addEventListener("click", () => {
        hideCourseDriveBrowser();
        if (snap.nextSess && api && typeof api.jumpToScheduleSession === "function") {
          api.jumpToScheduleSession(snap.nextSess);
        } else {
          navigateTvTab("schedule");
        }
      });
    }

    const heroUpBtn = $("tvHeroUploadBtn");
    if (heroUpBtn) {
      heroUpBtn.addEventListener("click", () => {
        openGlobalUploadModal((snap.nextSess && snap.nextSess.id) || "w1-d1-st");
      });
    }

    const heroProfBtn = $("tvHeroProfileBtn");
    if (heroProfBtn) {
      heroProfBtn.addEventListener("click", () => openProfileModal());
    }

    const inlineProfChip = $("tvHeroInlineProfileChip");
    if (inlineProfChip) {
      inlineProfChip.addEventListener("click", () => openProfileModal());
    }

    const prevSessBtn = $("tvHeroPrevSessBtn");
    if (prevSessBtn) {
      prevSessBtn.addEventListener("click", () => {
        heroSessionOffset -= 1;
        renderHeroStageOnly({ force: true });
      });
    }

    const nextSessBtn = $("tvHeroNextSessBtn");
    if (nextSessBtn) {
      nextSessBtn.addEventListener("click", () => {
        heroSessionOffset += 1;
        renderHeroStageOnly({ force: true });
      });
    }

    const resetSyncBtn = $("tvHeroResetSyncBtn");
    if (resetSyncBtn) {
      resetSyncBtn.addEventListener("click", () => {
        heroSessionOffset = 0;
        renderHeroStageOnly({ force: true });
      });
    }

    heroEl.querySelectorAll("[data-hero-jump-idx]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const targetIdx = Number(chip.dataset.heroJumpIdx);
        if (Number.isFinite(targetIdx)) {
          heroSessionOffset = targetIdx - snap.autoAnchorIndex;
          renderHeroStageOnly({ force: true });
        }
      });
    });

    if (prevFocusedId) {
      const restoredEl = $(prevFocusedId);
      if (restoredEl && typeof restoredEl.focus === "function") {
        if (wasTvFocused) restoredEl.classList.add("is-tv-focused");
        restoredEl.focus({ preventScroll: true });
      }
    }
  }

  function renderHomeLauncher() {
    const panel = ensureHomePanelExists();
    if (!panel) return;

    const api = getApi();

    const appTiles =
      ROLE === "faculty"
        ? [
            {
              id: "app-sched",
              tone: "tone-blue",
              icon: ICONS.calendar,
              title: t("ตารางสอน & ปฏิทินภาระงาน", "Teaching Schedule & Calendar"),
              sub: t("ดูภาระงานสอนรายอาจารย์ ซิงค์ปฏิทิน (.ics) และอัปโหลด Slide ประจำคาบ", "Personal teaching calendar, .ics sync & slide studio"),
              badge: t("6 สัปดาห์ · อัปโหลด Slide", "6 Weeks · Slide Studio"),
              action: () => navigateFromTile("app-sched", () => navigateTvTab("schedule"))
            },
            {
              id: "app-sites",
              tone: "tone-emerald",
              icon: ICONS.map,
              title: t("กลุ่ม & 9 พื้นที่ภาคสนาม", "Groups & 9 Fieldwork Sites"),
              sub: t("โรงพยาบาลชุมชน 9 แห่ง ผังห้อง Discussion 1–6 และใบรูปถ่าย A4", "9 community hospitals, 6 discussion rooms & photo sheets"),
              badge: t("9 แห่ง · 6 กลุ่ม", "9 Sites · 6 Groups"),
              action: () => navigateFromTile("app-sites", () => navigateTvTab("fieldwork"))
            },
            {
              id: "app-hsd",
              tone: "tone-crimson",
              icon: ICONS.slides,
              title: t("ระบบสุขภาพ · 6 ขั้นตอน (HS1–HS6)", "Health Systems · 6-Step Flow (HS1–6)"),
              sub: t("①\u00a0ฉบับเต็ม → ②\u00a0ฉบับย่อ → ③\u00a0Self-Quiz → ④\u00a0Upload Slide อาจารย์ → ⑤\u00a0Case Discussion → ⑥\u00a0VDO Lecture", "6-step flow across HS1–HS6: Full → Abridged → Self-Quiz → Lecture Slides → Discussion → VDO Lecture"),
              badge: "HS1 – HS6",
              action: () => navigateFromTile("app-hsd", () => {
                const a = getApi();
                if (a && a.openTextbookDriveFolder) a.openTextbookDriveFolder("FOLDERS");
                else navigateTvTab("textbooks");
              })
            },
            {
              id: "app-guides",
              tone: "tone-amber",
              icon: ICONS.book,
              title: t("เฉลยรวม Discussion & ต้นฉบับ", "Discussion Key & Originals"),
              sub: t("เฉลยรวม Discussion HS1–HS6 (12 กรณีศึกษา) โครงสร้างหลักสูตร และลิงก์เอกสารต้นฉบับ", "Discussion Teacher Key (12 cases), curriculum structure & original links"),
              badge: "HS1 – HS6 · Key",
              action: () => navigateFromTile("app-guides", () => navigateTvTab("faculty-docs"))
            },
            {
              id: "app-epi",
              tone: "tone-teal",
              icon: ICONS.chart,
              title: t("ระบาดวิทยา · 5 ขั้นตอน (EP1–EP9 & Stat)", "Epidemiology · 5-Step Flow (EP1–9 & Stat)"),
              sub: t("①\u00a0ฉบับเต็ม (Full) → ②\u00a0ฉบับย่อ (Abridged) → ③\u00a0Self-Quiz & Rapid Review → ④\u00a0Slide อาจารย์ → ⑤\u00a0VDO Lecture", "5-step flow across EP1–EP9 & RAGE 301: Full → Abridged → Self-Quiz → Slides → VDO Lecture"),
              badge: "EP1–EP9 + RAGE 301",
              action: () => navigateFromTile("app-epi", () => {
                const a = getApi();
                if (a && a.openEpidemiology) a.openEpidemiology("all");
                else navigateTvTab("epidemiology");
              })
            },
            {
              id: "app-admin",
              tone: "tone-slate",
              icon: ICONS.upload,
              title: t("ตรวจงาน · ใบลา · ตาราง", "Grading, Leave & Audit"),
              sub: t("ตรวจ SRN อนุมัติใบลานักศึกษา และตรวจซิงค์ตาราง", "Grade SRN, sign leave forms & audit schedule"),
              badge: "E-learning",
              action: () => navigateFromTile("app-admin", () => navigateTvTab("submissions"))
            },
            {
              id: "app-survey-design",
              wide: true,
              tone: "tone-teal",
              icon: ICONS.chart,
              title: t("🧭 การออกแบบ Study Design for Health Survey (Decision Tree & คำนวณ Sample Size สด)", "🧭 Study Design for Health Survey (Decision Tree & Live Sample Size Studio)"),
              sub: t("สังเคราะห์เส้นทางเลือก Study Design 10 เส้นทาง → คำนวณ Sample Size สด (FPC · DEFF · Non-response) → การสุ่มตัวอย่าง 5 วิธี → ตัวแปร Dummy Tables & แผน SPSS สู่ฟอร์ม 4A", "10-Path Study Design Decision Tree → Live Sample Size Calculator (FPC · DEFF · Non-response) → 5 Probability Sampling Methods → Dummy Tables & SPSS to Form 4A"),
              badge: t("NEW SECTION · Decision Tree + Sample Size + ฟอร์ม 4A", "NEW SECTION · Decision Tree + Sample Size + Form 4A"),
              action: () => navigateFromTile("app-survey-design", () => {
                const a = getApi();
                if (a && a.openSurveyDesign) a.openSurveyDesign("all");
                else navigateTvTab("survey-design");
              })
            }
          ]
        : [
            {
              id: "app-sched",
              tone: "tone-blue",
              icon: ICONS.calendar,
              title: t("ตารางเรียน & ปฏิทิน", "Class Schedule & Calendar"),
              sub: t("เช็กวัน-เวลาเรียน ห้องเรียน และซิงค์ลงมือถือ", "Weekly timetable & 1-tap iCal / Google sync"),
              badge: t("6 สัปดาห์", "6 Weeks"),
              action: () => navigateFromTile("app-sched", () => navigateTvTab("schedule"))
            },
            {
              id: "app-sites",
              tone: "tone-emerald",
              icon: ICONS.map,
              title: t("กลุ่ม & 9 พื้นที่ภาคสนาม", "Groups & 9 Fieldwork Sites"),
              sub: t("แผนที่โรงพยาบาลชุมชน วันเดินทาง กลุ่ม Discussion และเพื่อนในกลุ่ม", "Hospital sites, travel dates & group roster"),
              badge: t("9 แห่ง · 6 กลุ่ม", "9 Sites · 6 Groups"),
              action: () => navigateFromTile("app-sites", () => navigateTvTab("fieldwork"))
            },
            {
              id: "app-hsd",
              tone: "tone-teal",
              icon: ICONS.slides,
              title: t("ระบบสุขภาพ · 6 ขั้นตอน (HS1–HS6)", "Health Systems · 6-Step Flow (HS1–6)"),
              sub: t("①\u00a0ฉบับเต็ม (Full) → ②\u00a0ฉบับย่อ (Abridged) → ③\u00a0Self-Quiz → ④\u00a0Slide อาจารย์ → ⑤\u00a0Case Discussion → ⑥\u00a0VDO Lecture", "Coherent 6-step flow across HS1–HS6: Full → Abridged → Self-Quiz → Lecture Slides → Discussion → VDO Lecture"),
              badge: t("HS1 – HS6", "HS1 – HS6"),
              action: () => navigateFromTile("app-hsd", () => {
                const a = getApi();
                if (a && a.openTextbookDriveFolder) a.openTextbookDriveFolder("FOLDERS");
                else navigateTvTab("textbooks");
              })
            },
            {
              id: "app-books",
              tone: "tone-amber",
              icon: ICONS.quiz,
              title: t("Self-Quiz & คำศัพท์ครบ 17 บท (ระบบสุขภาพ & ระบาดวิทยา)", "Self-Quiz & Flashcards Across All 17 Modules"),
              sub: t("ฝึกทำโจทย์ Active Recall พร้อมเฉลยและพิกัดอ่านต่อ บัตรคำศัพท์ และตาราง Rapid Review ครบ ST1, HS1–HS6, EP1–EP9 & RAGE 301", "Active recall Self-Quiz with reading links, flashcards & Rapid Review across ST1, HS1–HS6, EP1–EP9 & RAGE 301"),
              badge: t("STEP 03 · ครบ 17 บท", "STEP 03 · All 17 Modules"),
              action: () => navigateFromTile("app-books", () => {
                const a = getApi();
                if (a && a.openPractice) a.openPractice("", "qa");
                else navigateTvTab("practice");
              })
            },
            {
              id: "app-epi",
              tone: "tone-slate",
              icon: ICONS.chart,
              title: t("ระบาดวิทยา · 5 ขั้นตอน (EP1–EP9 & Stat)", "Epidemiology · 5-Step Flow (EP1–9 & Stat)"),
              sub: t("①\u00a0ฉบับเต็ม (Full) → ②\u00a0ฉบับย่อ (Abridged) → ③\u00a0Self-Quiz & Rapid Review → ④\u00a0Slide อาจารย์ → ⑤\u00a0VDO Lecture", "Coherent 5-step flow across EP1–EP9 & RAGE 301: Full → Abridged → Self-Quiz → Slides → VDO Lecture"),
              badge: t("EP1–EP9 + RAGE 301", "EP1–EP9 + RAGE 301"),
              action: () => navigateFromTile("app-epi", () => {
                const a = getApi();
                if (a && a.openEpidemiology) a.openEpidemiology("all");
                else navigateTvTab("epidemiology");
              })
            },
            {
              id: "app-submit",
              tone: "tone-crimson",
              icon: ICONS.upload,
              title: t("ส่งงาน & ยื่นใบลา", "Submissions & Leave Form"),
              sub: t("ส่ง SRN 1–2 เช็กหน้า PDF และเขียนใบลาออนไลน์", "Submit SRN, check PDF pages & e-sign leave"),
              badge: t("4 ชิ้นงาน", "4 Tasks"),
              action: () => navigateFromTile("app-submit", () => navigateTvTab("submissions"))
            },
            {
              id: "app-survey-design",
              wide: true,
              tone: "tone-teal",
              icon: ICONS.chart,
              title: t("🧭 การออกแบบ Study Design for Health Survey (Decision Tree & คำนวณ Sample Size สด)", "🧭 Study Design for Health Survey (Decision Tree & Live Sample Size Studio)"),
              sub: t("สังเคราะห์เส้นทางเลือก Study Design 10 เส้นทาง → คำนวณ Sample Size สด (FPC · DEFF · Non-response) → การสุ่มตัวอย่าง 5 วิธี → ตัวแปร Dummy Tables & แผน SPSS สู่ฟอร์ม 4A", "10-Path Study Design Decision Tree → Live Sample Size Calculator (FPC · DEFF · Non-response) → 5 Probability Sampling Methods → Dummy Tables & SPSS to Form 4A"),
              badge: t("NEW SECTION · Decision Tree + Sample Size + ฟอร์ม 4A", "NEW SECTION · Decision Tree + Sample Size + Form 4A"),
              action: () => navigateFromTile("app-survey-design", () => {
                const a = getApi();
                if (a && a.openSurveyDesign) a.openSurveyDesign("all");
                else navigateTvTab("survey-design");
              })
            }
          ];

    const surveyShelfItems = [
      {
        id: "HSD-1",
        code: "STEP 01–02",
        num: "01",
        tone: "epi-4",
        sec: "decision-tree",
        tag: t("🌳 Decision Tree 10 เส้นทาง", "🌳 10-Path Decision Tree"),
        title: t("เลือก Study Design ➔ สูตรคำนวณ Sample Size ที่ถูกต้อง", "Study Design Selection → Correct Sample Size Formula"),
        date: t("แยก Estimation (d) vs Hypothesis Testing (Power 1−β) + คำนวณ n สด", "Estimation vs Hypothesis Testing + Live Calculator")
      },
      {
        id: "HSD-2",
        code: "GATE 05",
        num: "02",
        tone: "epi-7",
        sec: "decision-tree",
        tag: t("🧮 FPC · DEFF · Non-response", "🧮 FPC · DEFF · Non-response"),
        title: t("ปรับแก้ขนาดตัวอย่างภาคสนาม & คัดลอกย่อหน้าลงสไลด์ฟอร์ม 4A", "Fieldwork Sample Size Adjustments & Copyable Methods Text"),
        date: t("คำนวณ n₀ → FPC(N) → คูณ DEFF → หารด้วย (1 − Non-response)", "n₀ → FPC(N) → ×DEFF → ÷(1 − Non-response)")
      },
      {
        id: "HSD-3",
        code: "STEP 03",
        num: "03",
        tone: "epi-5",
        sec: "sampling",
        tag: t("🎯 Sampling 5+1 วิธี", "🎯 5+1 Sampling Designs"),
        title: t("ประชากร 4 ระดับ · Inclusion/Exclusion & การสุ่มตัวอย่างชุมชน", "4-Tier Population & Community Probability Sampling"),
        date: t("SRS · Systematic · Stratified · Cluster · Multi-stage & ข้อระวัง Bias", "SRS · Systematic · Stratified · Cluster · Multi-stage")
      },
      {
        id: "HSD-4",
        code: "STEP 04",
        num: "04",
        tone: "epi-9",
        sec: "blueprint",
        tag: t("📋 Dummy Tables & SPSS", "📋 Dummy Tables & SPSS"),
        title: t("นิยามปฏิบัติการ · IOC / Cronbach's α · แม่แบบ 3 ตารางสู่ฟอร์ม 4A", "Operational Definitions · Tool Quality · 3 Dummy Tables & Form 4A"),
        date: t("จับคู่ตัวแปรกับเมนูคำสั่ง SPSS + เช็กลิสต์เตรียมนำเสนอ 8 ข้อ", "Variable-to-SPSS Command Map + 8-Item Readiness Checklist")
      }
    ];

    const modules = HSD.modules || [];
    const beyondSessions = (api && api.getSystemsForumSessions ? api.getSystemsForumSessions() : []) || [];
    const equity = equityPanel();
    const policy = policyPanel();
    const hasEp123Slide = Boolean(api && api.getSessionSlideRecord && api.getSessionSlideRecord("w1-d3-ep123"));
    const hasSpssSlide = Boolean(api && api.getSessionSlideRecord && api.getSessionSlideRecord("w3-d2-spss"));
    const epiShelfItems = [
      {
        id: "EP1",
        code: "EP1",
        num: "01",
        tone: "epi-1",
        sec: "ep1",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · ปูพื้นฐาน", "📘 Full/Abridged + 🎬 VDO · Intro"),
        title: t("Introduction to Epidemiology (แนวคิดพื้นฐานทางระบาดวิทยา)", "Introduction to Epidemiology"),
        date: t("ศ. 27 พ.ย. 69 (08.30 – 11.00 น.) · อ. นพ.จักรกฤษณ์", "Fri 27 Nov 26 (08:30–11:00) · Dr. Jakris")
      },
      {
        id: "EP2",
        code: "EP2",
        num: "02",
        tone: "epi-2",
        sec: "ep2",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 15%", "📘 Full/Abridged + 🎬 VDO · Exam 15%"),
        title: t("Diagnostic Test (การประเมินการตรวจวินิจฉัยทางคลินิก)", "Diagnostic Test (Sens, Spec, PPV, NPV & LR)"),
        date: t("ศ. 27 พ.ย. 69 (08.30 – 11.00 น.) · อ. นพ.จักรกฤษณ์", "Fri 27 Nov 26 (08:30–11:00) · Dr. Jakris")
      },
      {
        id: "EP3",
        code: "EP3",
        num: "03",
        tone: "epi-3",
        sec: "ep3",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 15%", "📘 Full/Abridged + 🎬 VDO · Exam 15%"),
        title: t("Observational Study 2 & Errors in Epidemiology (Case-Control, Cross-sectional, Ecological, Bias)", "Observational Study 2 & Errors in Epidemiology"),
        date: t("ศ. 27 พ.ย. 69 (08.30 – 11.00 น.) · อ. นพ.จักรกฤษณ์", "Fri 27 Nov 26 (08:30–11:00) · Dr. Jakris")
      },
      {
        id: "EP4",
        code: "EP4",
        num: "04",
        tone: "epi-4",
        sec: "ep4",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 10%", "📘 Full/Abridged + 🎬 VDO · Exam 10%"),
        title: t("Observational Study 1 & Measurement of Impact (Cohort, RR, AR, AR%, PAR, PAR%)", "Observational Study 1 & Measurement of Impact"),
        date: t("พ. 2 ธ.ค. 69 (08.30 – 12.00 น.) · อ. พญ.สวนีย์", "Wed 2 Dec 26 (08:30–12:00) · Dr. Sawanee")
      },
      {
        id: "EP5",
        code: "EP5",
        num: "05",
        tone: "epi-5",
        sec: "ep5",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 15%", "📘 Full/Abridged + 🎬 VDO · Exam 15%"),
        title: t("Disease Surveillance & Outbreak Investigation (การเฝ้าระวังและสอบสวนโรค)", "Disease Surveillance & Outbreak Investigation"),
        date: t("พ. 2 ธ.ค. 69 (08.30 – 12.00 น.) · อ. พญ.สวนีย์", "Wed 2 Dec 26 (08:30–12:00) · Dr. Sawanee")
      },
      {
        id: "EP6",
        code: "EP6",
        num: "06",
        tone: "epi-6",
        sec: "ep6",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 15%", "📘 Full/Abridged + 🎬 VDO · Exam 15%"),
        title: t("Measures of Morbidity & Mortality (Measure of Burden of Disease)", "Measures of Morbidity & Mortality (Burden of Disease)"),
        date: t("พฤ. 3 ธ.ค. 69 (08.30 – 12.00 น.) · อ. นพ.ปวินท์", "Thu 3 Dec 26 (08:30–12:00) · Dr. Pawin")
      },
      {
        id: "EP7",
        code: "EP7",
        num: "07",
        tone: "epi-7",
        sec: "ep7",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 7.5%", "📘 Full/Abridged + 🎬 VDO · Exam 7.5%"),
        title: t("Health Survey (การสำรวจสุขภาพชุมชนและการสุ่มตัวอย่าง)", "Health Survey & Community Sampling"),
        date: t("พฤ. 3 ธ.ค. 69 (08.30 – 12.00 น.) · ศ. นพ.วิชัย", "Thu 3 Dec 26 (08:30–12:00) · Prof. Wichai")
      },
      {
        id: "EP8",
        code: "EP8",
        num: "08",
        tone: "epi-8",
        sec: "ep8",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 15%", "📘 Full/Abridged + 🎬 VDO · Exam 15%"),
        title: t("Experimental Study (การศึกษาระบาดวิทยาเชิงทดลอง & RCT)", "Experimental Study & Randomized Controlled Trials"),
        date: t("พฤ. 3 ธ.ค. 69 (08.30 – 12.00 น.) · ผศ. พญ.ฉัฐญาณ์", "Thu 3 Dec 26 (08:30–12:00) · Asst. Prof. Chataya")
      },
      {
        id: "EP9",
        code: "EP9",
        num: "09",
        tone: "epi-9",
        sec: "ep9",
        tag: t("📘 คำสอน (เต็ม/ย่อ) + 🎬 VDO · สอบ 7.5%", "📘 Full/Abridged + 🎬 VDO · Exam 7.5%"),
        title: t("Evidence-Based Medicine (EBM · PICO, 5S & Critical Appraisal)", "Evidence-Based Medicine (EBM · PICO, 5S & Appraisal)"),
        date: t("พฤ. 3 ธ.ค. 69 (13.30 – 14.30 น.) · ผศ. พญ.ฉัฐญาณ์", "Thu 3 Dec 26 (13:30–14:30) · Asst. Prof. Chataya")
      },
      {
        id: "RAGE",
        code: "RAGE 301",
        num: "10",
        tone: "epi-1",
        sec: "rage301",
        tag: t("📘 คำสอนชีวสถิติ (เต็ม/ย่อ) + 🎬 VDO 5 ตอน", "📘 Biostat Docs + 🎬 5-Part VDO"),
        title: t("Medical Statistics & RAGE 201/301 Foundation Review (สถิติเชิงพรรณนา · สถิติเชิงอนุมาน · เลือกใช้สถิติ)", "Medical Statistics & RAGE 201/301 Foundation Review"),
        date: t("เอกสารคำสอนฉบับเต็ม & ย่อ + Self-Quiz 16 ข้อ + วิดีโอ RAGE 301 ครบ 5 ตอน (66:40 นาที)", "Full & Abridged Textbooks + 16-Q Self-Quiz + 5-Part RAGE 301 Video Studio")
      },
      {
        id: "DSS",
        code: "DESIGN → n",
        num: "11",
        tone: "epi-7",
        sec: "design-samplesize",
        tag: t("🧭 Synthesis Tree + เครื่องคำนวณ n", "🧭 Synthesis Tree + n Calculator"),
        title: t("ผังตัดสินใจเลือก Study Design ➔ สูตรคำนวณ Sample Size ที่ถูกต้อง (ครบ 9 เส้นทาง + FPC/DEFF/Dropout)", "Decision Tree: Choosing Study Design → Sample Size Formula & Calculator"),
        date: t("บูรณาการ RAGE 201/301 · EP4 · EP7 · EP8 สำหรับวางแผน Health Survey & ฟอร์ม 4A", "Integrates RAGE 201/301, EP4, EP7 & EP8 for Health Survey & Form 4A")
      },
      {
        id: "SPSS",
        code: "SPSS",
        num: "12",
        tone: "epi-10",
        sec: "spss",
        tag: hasSpssSlide ? t("✓ มี Slide · ปฏิบัติการสถิติ", "✓ Slides · Stats Lab") : t("ปฏิบัติการสถิติ · Hybrid + Zoom", "Stats Lab · Hybrid + Zoom"),
        title: t("โปรแกรมวิเคราะห์ข้อมูลสถิติ SPSS สำหรับงานวิจัยและสำรวจชุมชน", "SPSS Statistical Data Analysis Workshop"),
        date: t("อ. 8 ธ.ค. 69 (13.30 – 15.00 น.) · อ. พญ.สวนีย์", "Tue 8 Dec 26 (13:30–15:00) · Dr. Sawanee")
      },
      {
        id: "FORM4A",
        code: "FORM 4A",
        num: "13",
        tone: "epi-11",
        sec: "exam-field",
        tag: t("สัดส่วนสอบ & ภาคสนาม", "Exam Spec & Form 4A"),
        title: t("โครงสร้างข้อสอบ EP (8 ธ.ค.) & นำเสนอระบาดวิทยาภาคสนาม 9 โรงพยาบาล (ฟอร์ม 4A)", "EP Exam Blueprint (8 Dec) & Fieldwork Presentation (Form 4A)"),
        date: t("อ. 8 ธ.ค. & พ. 30 ธ.ค. 69 · ห้อง 2C2-03", "Tue 8 Dec & Wed 30 Dec 26 · Room 2C2-03")
      }
    ];
    const sites = SCHED.fieldworkSites || [];

    panel.innerHTML = `
      <div class="tv-home-launcher">
        <!-- HERO STAGE (LIVE / UP-NEXT AUTO-SYNCED TIMETABLE) -->
        <div class="tv-hero-stage" id="tvHeroStage"></div>

        ${
          ROLE === "faculty"
            ? (() => {
                const quickMods = [
                  { code: "ST1", sid: "w1-d1-st", label: "ST1 · Systems Thinking" },
                  { code: "HS1", sid: "w1-d2-hs1-lec", label: "HS1" },
                  { code: "HS2", sid: "w2-d1-hs2-lec", label: "HS2" },
                  { code: "HS3", sid: "w2-d1-hs3-lec", label: "HS3" },
                  { code: "HS4", sid: "w2-d2-hs4-lec", label: "HS4" },
                  { code: "HS5", sid: "w2-d2-hs5-lec", label: "HS5" },
                  { code: "HS6", sid: "w2-d5-hs6-lec", label: "HS6" },
                  { code: "EP", sid: "w1-d3-ep123", label: "EP1–EP9" },
                  { code: "PANEL", sid: "w1-d1-global", label: "เวทีเสวนา (6 คาบ)" }
                ];
                const chipsHtml = quickMods
                  .map((qm) => {
                    const sInf =
                      qm.code !== "EP" && qm.code !== "PANEL" && api && api.getHsSlideInfo
                        ? api.getHsSlideInfo(qm.code)
                        : { uploaded: Boolean(api && api.getSessionSlideRecord && api.getSessionSlideRecord(qm.sid)) };
                    return `<button type="button" class="tv-huc-chip ${sInf.uploaded ? "is-uploaded" : ""}" data-quick-upload-sid="${esc(qm.sid)}">${sInf.uploaded ? "✓" : "📤"} ${esc(qm.label)}</button>`;
                  })
                  .join("");
                return `
        <section class="tv-home-upload-corner-bar" id="tvHomeUploadCornerBar" aria-label="มุมอัปโหลด Slide และเอกสารประกอบการสอนขึ้น GitHub">
          <div class="tv-huc-left">
            <span class="tv-huc-kicker">📤 GITHUB &amp; PORTAL UPLOAD CORNER · มุมอัปโหลดสื่อการสอนประจำคาบ</span>
            <h2 class="tv-huc-title">${esc(t("อัปโหลด Slide / ไฟล์ประกอบการสอน (.pptx, .pdf, .docx, ลิงก์) และซิงค์ขึ้น GitHub", "Upload Lecture Slides & Teaching Files (.pptx, .pdf, .docx, Link) + GitHub Sync"))}</h2>
            <p class="tv-huc-sub">${esc(t("เลือกคาบเรียนด้านล่างเพื่อลากไฟล์วางได้ทันที หรือกดอัปโหลดเข้าคลัง GitHub ของรายวิชาให้นักศึกษาทุกคนเปิดดูได้ทุกเครื่อง", "Pick any session chip below to drag-and-drop files instantly or push directly to both GitHub repositories."))}</p>
            <div class="tv-huc-pills">${chipsHtml}</div>
          </div>
          <div class="tv-huc-actions">
            <button type="button" class="tv-huc-primary-btn" id="tvHomeOpenUploadCenterBtn">${ICONS.upload} <span>${esc(t("เปิดศูนย์ Upload สื่อสอน →", "Open Upload Center →"))}</span></button>
            <a class="tv-huc-gh-link" href="https://github.com/smartwoo/racm303-2569-student/upload/main/exports/slides" target="_blank" rel="noopener" title="อัปโหลดไฟล์เข้าโฟลเดอร์ exports/slides บนเว็บ GitHub.com โดยตรง">🐙 GitHub Web Upload ↗</a>
          </div>
        </section>`;
              })()
            : ""
        }

        <!-- SHELF 1: MAIN APPS -->
        <div class="tv-shelf" aria-label="เมนูหลัก">
          <div class="tv-shelf-head">
            <div>
              <h2 class="tv-shelf-title">${esc(t("เลือกเมนูหลัก", "Main Menu"))}</h2>
            </div>
            <span class="tv-shelf-sub">${esc(t("คลิกหรือกด Enter เพื่อเข้าใช้งาน", "Click or press Enter"))}</span>
          </div>
          <div class="tv-apps-grid" id="tvAppsGrid">
            ${appTiles
              .map(
                (tile) => `
              <button type="button" class="tv-app-tile${tile.wide ? " is-featured-wide" : ""}" id="${tile.id}" data-tv-focus data-tv-row="2">
                <span class="tv-app-icon ${tile.tone}">${tile.icon}</span>
                <span class="tv-app-copy">
                  <span class="tv-app-title">${esc(tile.title)}</span>
                  <span class="tv-app-sub">${esc(tile.sub)}</span>
                  <span class="tv-app-badge">${esc(tile.badge)}</span>
                </span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <!-- SHELF 2: EPISODES HS1 - HS6 -->
        <div class="tv-shelf" aria-label="บทเรียนระบบสุขภาพ HS1 ถึง HS6">
          <div class="tv-shelf-head">
            <div>
              <h2 class="tv-shelf-title">${esc(t("ระบบสุขภาพ HS1 – HS6 (เอกสารคำสอน · Self-Quiz · Slide อาจารย์ · Case Discussion · VDO Lecture)", "Health Systems HS1–HS6 (6-Step Learning Hub & Case Discussion)"))}</h2>
              <span class="tv-shelf-sub">${esc(t("คลิก HS1–HS6 เพื่อเปิดอ่านฉบับเต็ม ฉบับย่อ ทำ Self-Quiz ดูสไลด์อาจารย์ Case Discussion และรับชม VDO Lecture (ส่วนคาบ ST1 อยู่ในเวทีคิดเชิงระบบ & เสวนาด้านล่าง)", "Click HS1–HS6 for Full/Abridged docs, Self-Quiz, Slide Upload/Download, Case Discussion & VDO Lecture (ST1 is in Systems Thinking & Panels below)"))}</span>
            </div>
            <div class="tv-shelf-controls">
              <button type="button" class="tv-pill-action-btn" id="tvOpenAllCaseDiscussionBtn">${ICONS.discussion} <span>${esc(t("ไปยัง Case Discussion →", "Case Discussion →"))}</span></button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvEpisodesTrack" data-scroll-dir="-1" aria-label="เลื่อนซ้าย">‹</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvEpisodesTrack" data-scroll-dir="1" aria-label="เลื่อนขวา">›</button>
            </div>
          </div>
          <div class="tv-shelf-track is-episodes" id="tvEpisodesTrack">
            ${modules
              .map(
                (m, idx) => `
              <button type="button" class="tv-episode-card ep-${idx + 1}" id="tvEpCard-${m.code}" data-ep-code="${esc(m.code)}" data-ep-num="0${idx + 1}" data-tv-focus data-tv-row="3">
                <span class="tv-ep-top">
                  <span class="tv-ep-code">${esc(m.code)}</span>
                  <span class="tv-ep-weight">${esc(t(`น้ำหนักสอบ ${m.examWeight}`, `Exam ${m.examWeight}`))}</span>
                </span>
                <span class="tv-ep-bottom">
                  <span class="tv-ep-title">${esc(getLang() === "en" && m.enTitle ? m.enTitle : m.title)}</span>
                  <span class="tv-ep-date">${esc(m.scheduleDate.replace(/^วัน/, ""))} · ${esc(m.discTime)}</span>
                </span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <!-- SHELF 2B: BEYOND THE EXAM — WORKSHOP & PANEL DISCUSSION (CROSS-CUTTING & LINKING DOMAINS) -->
        ${
          beyondSessions.length
            ? `
        <div class="tv-shelf" aria-label="Workshop & Panel Discussion: Cross-Cutting & Linking Domains (6 คาบสำคัญ)">
          <div class="tv-shelf-head" style="flex-wrap:wrap">
            <div style="flex:1 1 26rem">
              <h2 class="tv-shelf-title">${esc(t("🧭 Workshop & Panel Discussion · Cross-Cutting & Linking Domains (6 คาบ)", "🧭 Workshops & Panel Discussions · Cross-Cutting & Linking Domains (6 Sessions)"))}</h2>
              <span class="tv-shelf-sub">${esc(t("ไม่ออกสอบข้อเขียน · บูรณาการ Linking Domain (Systems Thinking: ST1 & ST2 CLD Workshop) และ Cross-Cutting Domains รวม 17.5 ชม. เชื่อมสู่ภาคสนามและ Final Presentation (ฟอร์ม 3A · SRN 1–2)", "Non-Exam · Integrates Linking Domain (Systems Thinking: ST1 & ST2 CLD) & Cross-Cutting Domains (17.5 hrs) powering Fieldwork & Final Presentation"))}</span>
            </div>
            <div class="tv-shelf-controls" style="flex-wrap:wrap">
              <button type="button" class="tv-pill-action-btn" id="tvOpenGlobalPanelScreensaverBtn">${esc(t("🎬 เปิด Slide เสวนา GLOBAL", "🎬 Launch GLOBAL Panel Slides"))}</button>
              ${equity ? `<button type="button" class="tv-pill-action-btn" id="tvOpenEquityPanelBtn">🎬 ${esc(t(equity.forum.caseLabel, "Beyond Health System Silos"))}</button>` : ""}
              ${policy ? `<button type="button" class="tv-pill-action-btn" id="tvOpenPolicyPanelBtn">🎬 ${esc(t(policy.forum.caseLabel, "PHC & Health Promotion"))}</button>` : ""}
              <button type="button" class="tv-pill-action-btn" id="tvOpenAllSystemsForumBtn">${esc(t("ดูครบ 6 คาบ →", "View All 6 →"))}</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvBeyondTrack" data-scroll-dir="-1" aria-label="เลื่อนซ้าย">‹</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvBeyondTrack" data-scroll-dir="1" aria-label="เลื่อนขวา">›</button>
            </div>
          </div>
          <div class="tv-shelf-track is-episodes" id="tvBeyondTrack">
            ${beyondSessions
              .map(
                (s) => `
              <button type="button" class="tv-episode-card ${esc(s.tone)}" id="tvSfCard-${esc(s.id)}" data-sf-id="${esc(s.id)}" data-ep-num="0${s.order}" data-tv-focus data-tv-row="4">
                <span class="tv-ep-top">
                  <span class="tv-ep-code">${esc(s.code)}</span>
                  <span class="tv-ep-weight">${esc(s.id === equity?.forum.id ? "🎬 " + (equity.rec.slideCountBadge || "Panel") : s.id === policy?.forum.id ? "🎬 " + (policy.rec.slideCountBadge || "Panel") : s.id === "w1-d1-global" ? "🎬 21 Slides · Screensaver" : s.kind === "panel" ? "🎬 Screensaver · Panel" : s.code === "ST1" ? "🖥️ 16 Slides · Systems" : s.id === "w5-d2-cld-ws" ? "🖥️ 48 Slides · Archetypes" : "Systems Workshop")}</span>
                </span>
                <span class="tv-ep-bottom">
                  <span class="tv-ep-title">${esc(s.title)}</span>
                  <span class="tv-ep-date">${esc(s.shortDate)} (${esc(s.timeLabel)}) · ${esc(s.hours)}</span>
                </span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
        `
            : ""
        }

        <!-- SHELF 2C: CLINICAL & COMMUNITY EPIDEMIOLOGY (EP1 – EP9 · RAGE 301 · 5-STEP FLOW) -->
        <div class="tv-shelf" aria-label="ระบาดวิทยาและชีวสถิติ 5 ขั้นตอน EP1 ถึง EP9 และ RAGE 301">
          <div class="tv-shelf-head">
            <div>
              <h2 class="tv-shelf-title">${esc(t("📘 ระบาดวิทยา & ชีวสถิติ · 5 ขั้นตอน (EP1 – EP9 & RAGE 301 · เอกสารคำสอน · Self-Quiz · Slide · VDO)", "📘 Epidemiology & Biostatistics · 5-Step Flow (EP1–EP9 & RAGE 301)"))}</h2>
              <span class="tv-shelf-sub">${esc(t("คลิก EP1–EP9 หรือ RAGE 301 เพื่อเปิดทางลัด 5 ขั้นตอน: ① เอกสารคำสอนฉบับเต็ม (Full) → ② ฉบับย่อ (Abridged) → ③ Self-Quiz & Rapid Review → ④ Slide อาจารย์ → ⑤ VDO Lecture", "Click EP1–EP9 or RAGE 301 for the 5-step flow: ① Full Textbook → ② Abridged Summary → ③ Self-Quiz → ④ Slides → ⑤ VDO Lecture"))}</span>
            </div>
            <div class="tv-shelf-controls">
              <button type="button" class="tv-pill-action-btn is-primary" id="tvOpenAllEpidemiologyBtn">${esc(t("เปิดครบ EP1–EP9 →", "Open All EP1–EP9 →"))}</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvEpidemiologyTrack" data-scroll-dir="-1" aria-label="เลื่อนซ้าย">‹</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvEpidemiologyTrack" data-scroll-dir="1" aria-label="เลื่อนขวา">›</button>
            </div>
          </div>
          <div class="tv-shelf-track is-episodes" id="tvEpidemiologyTrack">
            ${epiShelfItems
              .map(
                (item) => `
              <button type="button" class="tv-episode-card ${esc(item.tone)}" id="tvEpiCard-${esc(item.id)}" data-epi-sec="${esc(item.sec)}" data-ep-num="${esc(item.num)}" data-tv-focus data-tv-row="5">
                <span class="tv-ep-top">
                  <span class="tv-ep-code">${esc(item.code)}</span>
                  <span class="tv-ep-weight">${esc(item.tag)}</span>
                </span>
                <span class="tv-ep-bottom">
                  <span class="tv-ep-title">${esc(item.title)}</span>
                  <span class="tv-ep-date">${esc(item.date)}</span>
                </span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <!-- SHELF 2D: STUDY DESIGN FOR HEALTH SURVEY (DECISION TREE · LIVE SAMPLE SIZE · SAMPLING · FORM 4A) -->
        <div class="tv-shelf" aria-label="การออกแบบ Study Design for Health Survey">
          <div class="tv-shelf-head">
            <div>
              <h2 class="tv-shelf-title">${esc(t("🧭 การออกแบบ Study Design for Health Survey (Decision Tree 10 เส้นทาง · คำนวณ Sample Size · Sampling 5 วิธี · ฟอร์ม 4A)", "🧭 Study Design for Health Survey (10-Path Decision Tree · Live Sample Size · 5 Sampling Methods · Form 4A)"))}</h2>
              <span class="tv-shelf-sub">${esc(t("หมวดใหม่สำหรับวางแผนสำรวจสุขภาพชุมชน 9 โรงพยาบาลภาคสนาม — เลือก Study Design ให้ตรงคำถามวิจัย คำนวณ Sample Size สดพร้อม FPC/DEFF/Non-response และออกแบบ Dummy Tables สู่ฟอร์ม 4A", "Dedicated studio for fieldwork health surveys across 9 hospitals: choose the right Study Design, compute live Sample Size with FPC/DEFF/Non-response, and prepare Dummy Tables & SPSS for Form 4A"))}</span>
            </div>
            <div class="tv-shelf-controls">
              <button type="button" class="tv-pill-action-btn is-primary" id="tvOpenAllSurveyDesignBtn">${esc(t("เปิด Studio เต็มรูปแบบ →", "Open Full Studio →"))}</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvSurveyDesignTrack" data-scroll-dir="-1" aria-label="เลื่อนซ้าย">‹</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvSurveyDesignTrack" data-scroll-dir="1" aria-label="เลื่อนขวา">›</button>
            </div>
          </div>
          <div class="tv-shelf-track is-episodes" id="tvSurveyDesignTrack">
            ${surveyShelfItems
              .map(
                (item) => `
              <button type="button" class="tv-episode-card ${esc(item.tone)}" id="tvSurveyCard-${esc(item.id)}" data-survey-sec="${esc(item.sec)}" data-ep-num="${esc(item.num)}" data-tv-focus data-tv-row="5">
                <span class="tv-ep-top">
                  <span class="tv-ep-code">${esc(item.code)}</span>
                  <span class="tv-ep-weight">${esc(item.tag)}</span>
                </span>
                <span class="tv-ep-bottom">
                  <span class="tv-ep-title">${esc(item.title)}</span>
                  <span class="tv-ep-date">${esc(item.date)}</span>
                </span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <!-- SHELF 3: 9 FIELDWORK HOSPITALS -->
        <div class="tv-shelf" aria-label="พื้นที่ฝึกภาคสนาม 9 โรงพยาบาล">
          <div class="tv-shelf-head">
            <div>
              <h2 class="tv-shelf-title">${esc(t("พื้นที่ภาคสนาม 9 โรงพยาบาล", "9 Fieldwork Hospitals"))}</h2>
            </div>
            <div class="tv-shelf-controls">
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvSitesTrack" data-scroll-dir="-1" aria-label="เลื่อนซ้าย">‹</button>
              <button type="button" class="tv-paddle-btn" data-scroll-target="tvSitesTrack" data-scroll-dir="1" aria-label="เลื่อนขวา">›</button>
            </div>
          </div>
          <div class="tv-shelf-track is-sites" id="tvSitesTrack">
            ${sites
              .map((s) => {
                const cleanStaff = String(s.staffRef || "")
                  .replace(/\s*\[[^\]]*\]/g, "")
                  .trim();
                const advPairsHtml = Array.isArray(s.advisorList) && s.advisorList.length
                  ? s.advisorList
                      .map((a) => {
                        const frame = a.localPhoto
                          ? `<span class="tv-adv-frame is-adv"><img class="tv-adv-av" src="${esc(a.localPhoto)}" alt="" loading="lazy"></span>`
                          : "";
                        return `<span class="tv-person-unit is-adv">${frame}<span>${esc(a.name)}</span></span>`;
                      })
                      .join("")
                  : `<span>${esc(s.advisors || "-")}</span>`;
                const staffThumbHtml = s.staffHasLocalPhoto
                  ? `<span class="tv-adv-frame is-staff"><img class="tv-adv-av" src="assets/photos/staff_${s.id}.jpg" alt="" loading="lazy"></span>`
                  : `<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:36px;border-radius:6px;background:rgba(15,23,42,0.12);font-size:11px;font-weight:800;flex-shrink:0">${esc(s.staffInitials || "จนท")}</span>`;
                return `
              <button type="button" class="tv-site-card" id="tvSiteCard-${s.id}" data-site-short="${esc(s.shortName)}" data-tv-focus data-tv-row="6">
                <span class="tv-site-top">
                  <span class="tv-site-num">0${s.id}</span>
                  <span class="tv-site-count">${s.count} ${esc(t("คน", "students"))}</span>
                </span>
                <span>
                  <span class="tv-site-name">${esc(s.hospital)}</span>
                  <span class="tv-site-prov">${esc(s.province)}</span>
                </span>
                <span class="tv-site-mentor">
                  <span class="tv-mentor-group is-adv-group"><span class="tv-mentor-role-lbl">${esc(t("อาจารย์ที่ปรึกษา", "Advisor"))}</span><span class="tv-mentor-units">${advPairsHtml}</span></span>${
                  cleanStaff
                    ? `<span class="tv-mentor-group is-staff-group"><span class="tv-mentor-role-lbl is-staff">${esc(t("ผู้ประสานงาน", "Coordinator"))}</span><span class="tv-person-unit is-staff">${staffThumbHtml}<span>${esc(cleanStaff)}</span></span></span>`
                    : ""
                }
                </span>
                <span class="tv-site-dates">${esc(s.badgeDates || s.datesTH)}</span>
              </button>
            `;
              })
              .join("")}
          </div>
        </div>

        <!-- SHELF 4: QUICK LINKS (ZOOM & LEAVE) -->
        <div class="tv-shelf" aria-label="ห้องเรียนออนไลน์และทางลัดด่วน">
          <div class="tv-shelf-head">
            <h2 class="tv-shelf-title">${esc(t("ห้องเรียน Zoom & ทางลัดด่วน", "Zoom Rooms & Quick Links"))}</h2>
          </div>
          <div class="tv-quick-grid">
            <a class="tv-quick-card" href="https://zoom.us/j/91022561292?pwd=et9CaKS1UfrmfbU3euz5UKpDqKHrrV.1" target="_blank" rel="noopener" data-tv-focus data-tv-row="7">
              <span class="tv-quick-tag">ZOOM · ศ. 27 พ.ย. 69 (08.30–11.00 น.)</span>
              <span class="tv-quick-title">EP1 – EP3 (Hybrid · Auditorium)</span>
              <span class="tv-quick-meta">ID: 910 2256 1292 · Pass: 346256 · หลัง 11.00 SDL ใน E-learning</span>
            </a>
            <a class="tv-quick-card" href="https://zoom.us/j/94317626613?pwd=0M6tElkd5gdbRjjdMQ1wYUmThR7Bla.1" target="_blank" rel="noopener" data-tv-focus data-tv-row="7">
              <span class="tv-quick-tag">ZOOM · พ. 2 ธ.ค. 69 (08.30–16.30 น.)</span>
              <span class="tv-quick-title">EP4 – EP5 &amp; Exercise 3–4</span>
              <span class="tv-quick-meta">ID: 943 1762 6613 · Pass: 547989</span>
            </a>
            <a class="tv-quick-card" href="https://zoom.us/j/92940953542?pwd=95C9xFpBvOFg8gtuaXkDBkc4ivtFGU.1" target="_blank" rel="noopener" data-tv-focus data-tv-row="7">
              <span class="tv-quick-tag">ZOOM · พฤ. 3 ธ.ค. 69 (08.30–16.30 น.)</span>
              <span class="tv-quick-title">EP6 – EP9 &amp; Exercise 5–6</span>
              <span class="tv-quick-meta">ID: 929 4095 3542 · Pass: 165796</span>
            </a>
            <a class="tv-quick-card" href="https://zoom.us/j/95270544175?pwd=B7iFJGrjOcvFM4uzwtBfgic83Hse2q.1" target="_blank" rel="noopener" data-tv-focus data-tv-row="7">
              <span class="tv-quick-tag">ZOOM · อ. 8 ธ.ค. 69 (13.30–14.30 น.)</span>
              <span class="tv-quick-title">โปรแกรมวิเคราะห์ข้อมูล SPSS</span>
              <span class="tv-quick-meta">ID: 952 7054 4175 · Pass: 756928 · Hybrid 2C2-03</span>
            </a>
            ${
              ROLE === "faculty"
                ? `<button type="button" class="tv-quick-card" id="tvQuickPrintBinderCardBtn" data-tv-focus data-tv-row="7">
                     <span class="tv-quick-tag">🖨️ PRINT-OUT PDF · ครบ 6 หมวด</span>
                     <span class="tv-quick-title">${esc(t("เอกสารสำหรับอาจารย์ & แฟ้ม 9 พื้นที่", "Faculty Print-out PDFs & 9 Binders"))}</span>
                     <span class="tv-quick-meta">${esc(t("ใบรูปถ่าย (มีเบอร์โทร) · ฟอร์ม 1A (GRS) · 2A · 3A · 4A", "Photo rosters + Forms 1A, 2A, 3A, 4A"))}</span>
                   </button>`
                : ""
            }
            <button type="button" class="tv-quick-card" id="tvQuickLeaveCardBtn" data-tv-focus data-tv-row="7">
              <span class="tv-quick-tag">${ROLE === "faculty" ? "ธุรการรายวิชา" : "ใบลาออนไลน์"}</span>
              <span class="tv-quick-title">${esc(ROLE === "faculty" ? t("ดูคำขอใบลานักศึกษา", "Student Leave Inbox") : t("ยื่นใบลากิจ / ลาป่วย", "Submit Leave Request"))}</span>
              <span class="tv-quick-meta">${esc(t("ลงลายมือชื่อดิจิทัล & ส่งออก PDF", "Digital signature & PDF export"))}</span>
            </button>
          </div>
        </div>
      </div>
    `;

    renderHeroStageOnly({ force: true });

    const homeOpenUpBtn = $("tvHomeOpenUploadCenterBtn");
    if (homeOpenUpBtn) {
      homeOpenUpBtn.addEventListener("click", () => openGlobalUploadModal("w1-d1-st"));
    }

    panel.querySelectorAll("[data-quick-upload-sid]").forEach((chip) => {
      chip.addEventListener("click", () => {
        openGlobalUploadModal(chip.dataset.quickUploadSid || "w1-d1-st");
      });
    });

    appTiles.forEach((tile) => {
      const el = $(tile.id);
      if (el) el.addEventListener("click", tile.action);
    });

    panel.querySelectorAll("[data-ep-code]").forEach((card) => {
      card.addEventListener("click", () => {
        lastHomeTileFocusSelector = `#${card.id}`;
        openEpisodeModal(card.dataset.epCode);
      });
    });

    const openAllCaseDiscBtn = $("tvOpenAllCaseDiscussionBtn");
    if (openAllCaseDiscBtn) {
      openAllCaseDiscBtn.addEventListener("click", () => {
        lastHomeTileFocusSelector = "#tvOpenAllCaseDiscussionBtn";
        hideCourseDriveBrowser();
        if (api && api.openHsDiscussion) api.openHsDiscussion("DRIVE");
        else navigateTvTab("hs-discussion");
      });
    }

    const openGlobalPsvBtn = $("tvOpenGlobalPanelScreensaverBtn");
    if (equity) $("tvOpenEquityPanelBtn")?.addEventListener("click", equity.open);
    if (policy) $("tvOpenPolicyPanelBtn")?.addEventListener("click", policy.open);
    if (openGlobalPsvBtn) {
      openGlobalPsvBtn.addEventListener("click", () => {
        if (window.RACM_PANEL_DECK) window.RACM_PANEL_DECK.open("w1-d1-global", 0);
        else if (api && api.openSystemsForum) api.openSystemsForum("w1-d1-global");
      });
    }

    const openAllSfBtn = $("tvOpenAllSystemsForumBtn");
    if (openAllSfBtn) {
      openAllSfBtn.addEventListener("click", () => {
        lastHomeTileFocusSelector = "#tvOpenAllSystemsForumBtn";
        if (api && api.openSystemsForum) api.openSystemsForum("");
        else navigateTvTab("systems-forum");
      });
    }

    panel.querySelectorAll("[data-sf-id]").forEach((card) => {
      card.addEventListener("click", () => {
        lastHomeTileFocusSelector = `#${card.id}`;
        if (equity && card.dataset.sfId === equity.forum.id) return equity.open();
        if (policy && card.dataset.sfId === policy.forum.id) return policy.open();
        if (api && api.openSystemsForum) api.openSystemsForum(card.dataset.sfId);
        else navigateTvTab("systems-forum");
      });
    });

    const openAllEpiBtn = $("tvOpenAllEpidemiologyBtn");
    if (openAllEpiBtn) {
      openAllEpiBtn.addEventListener("click", () => {
        lastHomeTileFocusSelector = "#tvOpenAllEpidemiologyBtn";
        hideCourseDriveBrowser();
        if (api && api.openEpidemiology) api.openEpidemiology("all");
        else navigateTvTab("epidemiology");
      });
    }

    panel.querySelectorAll("[data-epi-sec]").forEach((card) => {
      card.addEventListener("click", () => {
        lastHomeTileFocusSelector = `#${card.id}`;
        const targetSec = card.dataset.epiSec || "all";
        if (/^(ep[1-9]|rage301)$/i.test(targetSec)) {
          openEpiEpisodeModal(targetSec.toUpperCase());
          return;
        }
        hideCourseDriveBrowser();
        if (api && api.openEpidemiology) api.openEpidemiology(targetSec);
        else navigateTvTab("epidemiology");
      });
    });

    const openAllSurveyBtn = $("tvOpenAllSurveyDesignBtn");
    if (openAllSurveyBtn) {
      openAllSurveyBtn.addEventListener("click", () => {
        lastHomeTileFocusSelector = "#tvOpenAllSurveyDesignBtn";
        hideCourseDriveBrowser();
        if (api && api.openSurveyDesign) api.openSurveyDesign("all");
        else navigateTvTab("survey-design");
      });
    }

    panel.querySelectorAll("[data-survey-sec]").forEach((card) => {
      card.addEventListener("click", () => {
        lastHomeTileFocusSelector = `#${card.id}`;
        hideCourseDriveBrowser();
        const targetSec = card.dataset.surveySec || "all";
        if (api && api.openSurveyDesign) api.openSurveyDesign(targetSec);
        else navigateTvTab("survey-design");
      });
    });

    panel.querySelectorAll("[data-site-short]").forEach((card) => {
      card.addEventListener("click", () => {
        lastHomeTileFocusSelector = `#${card.id}`;
        if (api && api.openFieldworkSite) api.openFieldworkSite(card.dataset.siteShort);
      });
    });

    const printBinderCard = $("tvQuickPrintBinderCardBtn");
    if (printBinderCard) {
      printBinderCard.addEventListener("click", () => {
        lastHomeTileFocusSelector = "#tvQuickPrintBinderCardBtn";
        if (api && api.openFacultyPrintoutHub) api.openFacultyPrintoutHub();
        else navigateTvTab("manual");
      });
    }

    const leaveCard = $("tvQuickLeaveCardBtn");
    if (leaveCard) {
      leaveCard.addEventListener("click", () => {
        lastHomeTileFocusSelector = "#tvQuickLeaveCardBtn";
        navigateTvTab("leave");
      });
    }

    panel.querySelectorAll("[data-scroll-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const track = $(btn.dataset.scrollTarget);
        if (!track) return;
        const dir = Number(btn.dataset.scrollDir) || 1;
        track.scrollBy({ left: dir * 560, behavior: "smooth" });
      });
    });
  }

  function navigateFromTile(tileId, fn) {
    lastHomeTileFocusSelector = `#${tileId}`;
    fn();
  }

  /* ---------- 3A. Epidemiology & Biostatistics 5-Step Quick-Action Sheet Modal ---------- */
  function openEpiEpisodeModal(rawCode) {
    const api = getApi();
    const HS_DATA = window.RACM_HS_DATA || { docs: [], glossary: [], selfCheck: [] };
    const code = String(rawCode || "EP1").trim().toUpperCase() === "RAGE" ? "RAGE301" : String(rawCode || "EP1").trim().toUpperCase();
    const fullDoc = (HS_DATA.docs || []).find((d) => d.id === code);
    if (!fullDoc) {
      hideCourseDriveBrowser();
      if (api && api.openEpidemiology) api.openEpidemiology(code === "RAGE301" ? "rage301" : code.toLowerCase());
      return;
    }
    const conciseDoc = (HS_DATA.docs || []).find((d) => d.id === `${code}-CONCISE`) || null;
    const isRage = code === "RAGE301";
    const dispCode = isRage ? "RAGE 301" : code;
    const epTargetSec = isRage ? "rage301" : code.toLowerCase();
    const qaCnt = (HS_DATA.selfCheck || []).filter((q) => q.module === code).length;
    const glCnt = (HS_DATA.glossary || []).filter((g) => g.module === code).length;
    const slideHref = fullDoc.pdfSlide || (isRage ? "downloads/RAGE301_Biostatistics_Complete_Slides.pdf" : "");

    closeAllTvModals();
    const backdrop = document.createElement("div");
    backdrop.className = "tv-modal-backdrop";
    backdrop.id = "tvEpisodeModal";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const badgeTxt = isRage
      ? `${dispCode} · ปูรากฐานชีวสถิติเพื่อการทำ Health Survey (ไม่ออกสอบทฤษฎี)`
      : `${dispCode} · ${fullDoc.scheduleDate || ""} · ${fullDoc.examWeight ? `สอบ ${fullDoc.examWeight}` : "ปูพื้นฐาน"}`;

    backdrop.innerHTML = `
      <div class="tv-modal-sheet is-compact">
        <div class="tv-modal-head">
          <div>
            <span class="tv-app-badge" style="margin-top:0;margin-bottom:8px">${esc(badgeTxt)}</span>
            <h3 class="tv-modal-title">${esc(fullDoc.title || dispCode)}</h3>
            <p class="tv-modal-sub">${esc(fullDoc.compiledBy ? `${fullDoc.compiledBy} · ${fullDoc.subtitle || ""}` : (fullDoc.subtitle || ""))}</p>
          </div>
          <div class="tv-modal-head-right">
            ${renderUniversalNavPairHtml({ compact: true, modalFocus: true })}
            <button type="button" class="tv-modal-close" id="tvCloseEpModalBtn" aria-label="ปิด">✕</button>
          </div>
        </div>

        <div class="tv-ep-action-list">
          <button type="button" class="tv-ep-action-btn is-primary" id="tvEpActFull" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-1">01</span> <span>${esc(t(`เอกสารคำสอนฉบับเต็ม · Full (${dispCode})`, `Full Teaching Document (${dispCode})`))}</span></span>
              <span class="tv-ep-action-sub">${esc(t("ปูพื้นฐานแนวคิด สูตรคำนวณ ตารางเปรียบเทียบ ตัวอย่างโจทย์ และลิงก์เชื่อมหัวข้อครบ 100% ตามวัตถุประสงค์การเรียนรู้", "Complete guided-learning textbook aligned 100% with session learning objectives"))}</span>
            </span>
            <span>→</span>
          </button>

          ${
            conciseDoc
              ? `<button type="button" class="tv-ep-action-btn" id="tvEpActAbridged" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-2">02</span> <span>${esc(t(`เอกสารคำสอนฉบับย่อ · Abridged (${dispCode})`, `Abridged High-Yield Summary (${dispCode})`))}</span></span>
              <span class="tv-ep-action-sub">${esc(t("สรุปแก่นสำคัญกระชับ 2–3 หน้า รวมสูตรจำเข้าห้องสอบ ตารางเปรียบเทียบ และกับดักข้อสอบที่พบบ่อย", "Concise 2–3 page high-yield summary of formulas, comparisons & exam traps"))}</span>
            </span>
            <span>→</span>
          </button>`
              : ""
          }

          <button type="button" class="tv-ep-action-btn" id="tvEpActQuiz" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-3">03</span> <span>${esc(t(`Self-Quiz & Rapid Review (${dispCode} · ${qaCnt} ข้อ)`, `${dispCode} Self-Quiz (${qaCnt} Qs) & Rapid Review`))}</span></span>
              <span class="tv-ep-action-sub">${esc(t(`${qaCnt} โจทย์ทบทวนพร้อมแนวเฉลยสังเคราะห์เชื่อมพิกัดอ่านต่อ · ${glCnt} คำศัพท์สำคัญ · ตาราง Rapid Review`, `${qaCnt} practice questions with section links · ${glCnt} flashcards · Rapid Review`))}</span>
            </span>
            <span>→</span>
          </button>

          ${
            slideHref
              ? `<button type="button" class="tv-ep-action-btn is-slide-ready-action" id="tvEpActLecSlides" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-4 is-slide-uploaded">04</span> <span>${esc(t(`Slide อาจารย์ประจำคาบ (${dispCode} · ✓ PDF)`, `${dispCode} Instructor Slides (✓ PDF)`))}</span></span>
              <span class="tv-ep-action-sub">${esc(t(`✓ ดาวน์โหลดหรือเปิดดูไฟล์สไลด์ต้นฉบับประจำคาบ (${slideHref.split("/").pop()})`, `Open or download official lecture slides (${slideHref.split("/").pop()})`))}</span>
            </span>
            <span>→</span>
          </button>`
              : ""
          }

          <button type="button" class="tv-ep-action-btn is-slide-ready-action" id="tvEpActVdoLec" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-5 is-slide-uploaded">05</span> <span>${esc(t(`VDO Lecture Studio (${dispCode} · ✓ พร้อมรับชม)`, `${dispCode} Interactive VDO Studio`))}</span></span>
              <span class="tv-ep-action-sub">${esc(
                isRage
                  ? t("วิดีโอทบทวนชีวสถิติ RAGE 301 ครบ 5 ตอน (66:40 นาที · 47 สไลด์ซิงก์เวลา + คำบรรยาย CC)", "5-Episode RAGE 301 Interactive Video Studio (66:40 · 47 synced slides)")
                  : t(`รับชมวิดีโอบรรยายควบคู่สไลด์ซิงก์เวลา (${fullDoc.slideCount || ""} สไลด์ · ${fullDoc.durationLabel || ""}) พร้อมสรุปแก่นรายสไลด์`, "Watch lecture video with time-synced slides and conceptualized slide notes")
              )}</span>
            </span>
            <span>→</span>
          </button>
        </div>

        <div class="tv-ep-secondary-row" style="flex-wrap:wrap;gap:8px">
          <button type="button" class="tv-hosp-chip" id="tvEpActHub" data-tv-modal-focus>🧭 ${esc(t(`เปิดหน้าภาพรวม 5 ขั้นตอน (${dispCode})`, `Open 5-Step Hub (${dispCode})`))}</button>
          <a class="tv-hosp-chip" href="exports/pdf/${encodeURIComponent(code)}.pdf?v=20261205auth1" download="RACM303_2569_${esc(code)}_Full.pdf" style="text-decoration:none">⬇ PDF ฉบับเต็ม</a>
          ${conciseDoc ? `<a class="tv-hosp-chip" href="exports/pdf/${encodeURIComponent(code)}-CONCISE.pdf?v=20261205auth1" download="RACM303_2569_${esc(code)}_Concise.pdf" style="text-decoration:none">⬇ PDF ฉบับย่อ</a>` : ""}
          <a class="tv-hosp-chip" href="exports/docx/${encodeURIComponent(code)}.docx?v=20261205auth1" download="RACM303_2569_${esc(code)}_Full.docx" style="text-decoration:none">⬇ Word ฉบับเต็ม</a>
          ${fullDoc.docUrl ? `<a class="tv-hosp-chip" href="${esc(fullDoc.docUrl)}" target="_blank" rel="noopener" style="text-decoration:none">📝 Google Docs (เต็ม) ↗</a>` : ""}
          ${conciseDoc && conciseDoc.docUrl ? `<a class="tv-hosp-chip" href="${esc(conciseDoc.docUrl)}" target="_blank" rel="noopener" style="text-decoration:none">📝 Google Docs (ย่อ) ↗</a>` : ""}
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => {
      backdrop.remove();
      restoreHomeFocus();
    };
    $("tvCloseEpModalBtn").addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    $("tvEpActFull").addEventListener("click", () => {
      backdrop.remove();
      hideCourseDriveBrowser();
      if (api && api.openTextbookDoc) api.openTextbookDoc(code);
      syncSubpageBar();
    });

    if ($("tvEpActAbridged")) {
      $("tvEpActAbridged").addEventListener("click", () => {
        backdrop.remove();
        hideCourseDriveBrowser();
        if (api && api.openTextbookDoc) api.openTextbookDoc(`${code}-CONCISE`);
        syncSubpageBar();
      });
    }

    $("tvEpActQuiz").addEventListener("click", () => {
      backdrop.remove();
      hideCourseDriveBrowser();
      if (api && api.openPractice) api.openPractice(code, "qa");
      syncSubpageBar();
    });

    if ($("tvEpActLecSlides") && slideHref) {
      $("tvEpActLecSlides").addEventListener("click", () => {
        window.open(slideHref, "_blank", "noopener");
      });
    }

    $("tvEpActVdoLec").addEventListener("click", () => {
      backdrop.remove();
      hideCourseDriveBrowser();
      if (api && api.openEpidemiology) api.openEpidemiology(epTargetSec);
      syncSubpageBar();
    });

    $("tvEpActHub").addEventListener("click", () => {
      backdrop.remove();
      hideCourseDriveBrowser();
      if (api && api.openEpidemiology) api.openEpidemiology(epTargetSec);
      syncSubpageBar();
    });

    const firstBtn = $("tvEpActFull");
    if (firstBtn) setTimeout(() => firstBtn.focus({ preventScroll: true }), 30);
  }

  /* ---------- 3. Episode Quick-Action Sheet Modal (5-Step Logical Flow) ---------- */
  function openEpisodeModal(epCode) {
    const api = getApi();
    const mod =
      (HSD.modules || []).find((m) => m.code === epCode) ||
      (epCode === "ST1" && api && api.getHsModuleMeta ? api.getHsModuleMeta("ST1") : null);
    if (!mod) return;
    closeAllTvModals();

    const isStEp = mod.code === "ST1";
    const HS_DATA_MODAL = window.RACM_HS_DATA || { docs: [] };
    const hsFullDocModal = (HS_DATA_MODAL.docs || []).find((d) => d.id === mod.code) || null;
    const flow = api && api.getHsLogicalFlowModel ? api.getHsLogicalFlowModel(mod.code) : null;
    const backdrop = document.createElement("div");
    backdrop.className = "tv-modal-backdrop";
    backdrop.id = "tvEpisodeModal";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    const epSlideInf =
      (flow && flow.slideInfo) ||
      (api && api.getHsSlideInfo ? api.getHsSlideInfo(mod.code) : { uploaded: false, extBadge: "", record: null });

    const step1Sub = flow
      ? flow.steps[0].bridge
      : t("ปูพื้นฐานทฤษฎี กรอบแนวคิด กรณีตัวอย่าง และเอกสารอ้างอิงฉบับสมบูรณ์", "Full conceptual foundation & references");
    const step2Sub = flow
      ? flow.steps[1].bridge
      : t("สกัดแก่นสำคัญ แผนภาพสรุป และตารางเปรียบเทียบเตรียมสอบ Open Note", "Abridged high-yield summary & diagrams");
    const step3Sub = flow
      ? `${flow.qaCount} ข้อ Self-Quiz พร้อมตรวจความเข้าใจและชี้พิกัดอ่านต่อ · ${flow.glossaryCount} คำศัพท์ · ตาราง Rapid Review`
      : t("ทดสอบความเข้าใจ Active Recall พร้อมคำศัพท์และตารางทบทวนเร็ว", "Active recall Self-Quiz & flashcards");
    const step4Sub = epSlideInf.uploaded
      ? `✓ อัปโหลดแล้ว (${epSlideInf.extBadge})${
          epSlideInf.record && epSlideInf.record.fileName ? ` · ${epSlideInf.record.fileName}` : ""
        }`
      : ROLE === "faculty"
      ? t(
          `⏳ ยังไม่อัปโหลด (สีเทา) — คลิกเพื่อ Upload ไฟล์ .PPTX / .PDF ประจำคาบ (${mod.lectureTime || "ต้นคาบ"})`,
          "Pending upload — click to upload .PPTX / .PDF lecture slides"
        )
      : t(
          `⏳ รออาจารย์ Upload สไลด์บรรยายต้นคาบ (${mod.lectureTime || "1 ชม. แรก"})`,
          "Waiting for instructor slide upload (.PPTX / .PDF)"
        );
    const step5Sub = isStEp
      ? t(
          "กรอบคาบเรียน คำถามชวนคิด มุมอัปโหลด Slide/ไฟล์สอน และความเชื่อมโยงสู่ HS1–HS6 · CLD Workshop · ภาคสนาม",
          "Session framework, guiding questions, slide upload & fieldwork links"
        )
      : flow
      ? ROLE === "faculty"
        ? `สไลด์เปิดคาบเช็คชื่อกลุ่มย่อย + ${flow.modCases.length} กรณีศึกษา (${flow.subQCnt} ข้อ) & เฉลย 4 ขั้น · ${mod.discTime || ""}`
        : `สไลด์เปิดคาบเช็คชื่อกลุ่มย่อย + ${flow.modCases.length} กรณีศึกษา (${flow.subQCnt} ข้อ) · คาบ ${mod.discTime || ""}`
      : t(`สไลด์เปิดคาบเช็คชื่อกลุ่มย่อย + โจทย์ 16:9 ในห้องกลุ่มย่อย · คาบ ${mod.discTime || ""}`, "Opening Check-in + 16:9 in-class case slides");

    const epVdoInf = api && api.getHsVdoLectureInfo
      ? api.getHsVdoLectureInfo(mod.code)
      : { uploaded: false, extBadge: "รอแขวน VDO" };
    const step6Sub = epVdoInf.uploaded
      ? t(`วิดีโอบรรยายประจำคาบ ${mod.code} พร้อมรับชม`, `${mod.code} VDO Lecture ready to watch`)
      : t(`สถานะปัจจุบัน: รอแขวน VDO บรรยายประจำคาบ ${mod.code} (พร้อมเชื่อม Interactive Studio)`, `Status: Awaiting VDO Lecture upload for ${mod.code}`);

    const badgeHeaderTxt = isStEp
      ? `${mod.code} · ${mod.scheduleDate.replace(/^วัน/, "")} (${mod.lectureTime || "09.30–12.00 น."}) · ปูรากฐานก่อน HS1–HS6`
      : `${mod.code} · ${mod.scheduleDate.replace(/^วัน/, "")} · สอบ ${mod.examWeight || ""}`;

    backdrop.innerHTML = `
      <div class="tv-modal-sheet is-compact">
        <div class="tv-modal-head">
          <div>
            <span class="tv-app-badge" style="margin-top:0;margin-bottom:8px">${esc(badgeHeaderTxt)}</span>
            <h3 class="tv-modal-title">${esc(getLang() === "en" && mod.enTitle ? mod.enTitle : mod.title)}</h3>
            <p class="tv-modal-sub">${esc(
              hsFullDocModal && hsFullDocModal.compiledBy
                ? `เอกสารคำสอน${hsFullDocModal.compiledBy} · ${(flow && flow.profile && flow.profile.thread) || mod.summaryFocus || ""}`
                : ((flow && flow.profile && flow.profile.thread) || mod.summaryFocus || "")
            )}</p>
          </div>
          <div class="tv-modal-head-right">
            ${renderUniversalNavPairHtml({ compact: true, modalFocus: true })}
            <button type="button" class="tv-modal-close" id="tvCloseEpModalBtn" aria-label="ปิด">✕</button>
          </div>
        </div>

        <div class="tv-ep-action-list">
          <button type="button" class="tv-ep-action-btn is-primary" id="tvEpActFull" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-1">01</span> <span>${esc(t(`เอกสารคำสอนฉบับเต็ม · Full (${mod.code})`, `Full Teaching Document (${mod.code})`))}</span></span>
              <span class="tv-ep-action-sub">${esc(step1Sub)}</span>
            </span>
            <span>→</span>
          </button>

          <button type="button" class="tv-ep-action-btn" id="tvEpActAbridged" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-2">02</span> <span>${esc(t(`เอกสารคำสอนฉบับย่อ · Abridged (${mod.code})`, `Abridged Summary & Diagrams (${mod.code})`))}</span></span>
              <span class="tv-ep-action-sub">${esc(step2Sub)}</span>
            </span>
            <span>→</span>
          </button>

          <button type="button" class="tv-ep-action-btn" id="tvEpActQuiz" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-3">03</span> <span>${esc(t(`Self-Quiz ประเมินตนเอง (${mod.code})`, `${mod.code} Self-Quiz & Active Recall`))}</span></span>
              <span class="tv-ep-action-sub">${esc(step3Sub)}</span>
            </span>
            <span>→</span>
          </button>

          <button type="button" class="tv-ep-action-btn ${epSlideInf.uploaded ? "is-slide-ready-action" : "is-slide-pending-action"}" id="tvEpActLecSlides" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-4 ${epSlideInf.uploaded ? "is-slide-uploaded" : "is-slide-pending"}">04</span> <span>${esc(
                epSlideInf.uploaded
                  ? t(`Slide อาจารย์ประจำคาบ (${mod.code} · ✓ ${epSlideInf.extBadge})`, `${mod.code} Instructor Slides (✓ ${epSlideInf.extBadge})`)
                  : t(`Slide อาจารย์ประจำคาบ (${mod.code} · รอ Upload)`, `${mod.code} Instructor Slides (Pending)`)
              )}</span></span>
              <span class="tv-ep-action-sub">${esc(step4Sub)}</span>
            </span>
            <span>→</span>
          </button>

          <button type="button" class="tv-ep-action-btn" id="tvEpActSlides" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-5">05</span> <span>${esc(
                isStEp
                  ? t(`กรอบคาบเรียน & เชื่อมโยงภาคสนาม (${mod.code})`, `${mod.code} Session Frame & Fieldwork Bridge`)
                  : ROLE === "faculty"
                  ? t(`Case Discussion in Class & เฉลย (${mod.code})`, `${mod.code} Case Discussion & Teacher Key`)
                  : t(`Case Discussion in Class (${mod.code})`, `${mod.code} Case Discussion in Class`)
              )}</span></span>
              <span class="tv-ep-action-sub">${esc(step5Sub)}</span>
            </span>
            <span>→</span>
          </button>

          ${!isStEp ? `<div id="tvEpStep5PinLockMount"></div>` : ""}

          <button type="button" class="tv-ep-action-btn ${epVdoInf.uploaded ? "is-slide-ready-action" : "is-slide-pending-action"}" id="tvEpActVdoLec" data-tv-modal-focus>
            <span>
              <span class="tv-ep-action-title-row"><span class="tv-ep-step-pill is-step-6 ${epVdoInf.uploaded ? "is-slide-uploaded" : "is-slide-pending"}">06</span> <span>${esc(
                epVdoInf.uploaded
                  ? t(`VDO Lecture ประจำคาบ (${mod.code} · ✓ ${epVdoInf.extBadge})`, `${mod.code} VDO Lecture (✓ ${epVdoInf.extBadge})`)
                  : t(`VDO Lecture ประจำคาบ (${mod.code} · รอแขวน VDO)`, `${mod.code} VDO Lecture (Awaiting VDO)`)
              )}</span></span>
              <span class="tv-ep-action-sub">${esc(step6Sub)}</span>
            </span>
            <span>→</span>
          </button>
        </div>

        <div class="tv-ep-secondary-row" style="flex-wrap:wrap;gap:8px">
          <button type="button" class="tv-hosp-chip" id="tvEpActHub" data-tv-modal-focus>🧭 ${esc(t(`เปิดหน้าภาพรวม 6 ขั้นตอน (${mod.code})`, `Open 6-Step Hub (${mod.code})`))}</button>
          ${
            epSlideInf.uploaded && epSlideInf.record && epSlideInf.record.isBuiltInHs2Deck
              ? `<button type="button" class="tv-hosp-chip" id="tvEpActHs2Deck" data-tv-modal-focus>🖥️ ${esc(t("เปิด Slide HS2 Interactive (94 สไลด์ · 16:9)", "Open HS2 Interactive Slides (94 Slides)"))}</button>
                 <a class="tv-hosp-chip" href="exports/pptx/RACM303_2569_HS2_Slides.pptx" download="RACM303_2569_HS2_Slides.pptx" style="text-decoration:none">⬇ Slide HS2 (.pptx)</a>`
              : ""
          }
          ${
            epSlideInf.uploaded && epSlideInf.record && (epSlideInf.record.repoPath || epSlideInf.record.pdfHref)
              ? `<a class="tv-hosp-chip" href="${esc(epSlideInf.record.pdfHref || epSlideInf.record.repoPath)}" download="${esc(epSlideInf.record.isBuiltInHs2Deck ? "RACM303_2569_HS2_Slides.pdf" : (epSlideInf.record.fileName || `${mod.code}_Slide.pdf`))}" style="text-decoration:none">📊 ${esc(t(`เปิดดู / ดาวน์โหลด Slide ${mod.code} (.${epSlideInf.record.isBuiltInHs2Deck ? "PDF" : (epSlideInf.extBadge || "PDF")})`, `Open / Download ${mod.code} Slides`))}</a>`
              : ""
          }
          ${
            epSlideInf.uploaded && epSlideInf.record && epSlideInf.record.driveUrl
              ? `<a class="tv-hosp-chip" href="${esc(epSlideInf.record.driveUrl)}" target="_blank" rel="noopener" style="text-decoration:none">🔗 Google Drive Slide ↗</a>`
              : ""
          }
          <a class="tv-hosp-chip" href="exports/pdf/${encodeURIComponent(mod.docId || mod.code)}.pdf?v=20261128ths16" download="RACM303_${esc(mod.docId || mod.code)}_Full.pdf" style="text-decoration:none">⬇ PDF ฉบับเต็ม</a>
          <a class="tv-hosp-chip" href="exports/docx/${encodeURIComponent(mod.docId || mod.code)}.docx?v=20261128ths16" download="RACM303_${esc(mod.docId || mod.code)}_Full.docx" style="text-decoration:none">⬇ Word ฉบับเต็ม</a>
          ${
            ROLE === "faculty"
              ? `<button type="button" class="tv-hosp-chip" id="tvEpActQuickUpload" data-tv-modal-focus>📤 ${esc(t(`มุม Upload Slide / ไฟล์สอน (${mod.code})`, `Upload Slides (${mod.code})`))}</button>`
              : ""
          }
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => {
      backdrop.remove();
      restoreHomeFocus();
    };

    $("tvCloseEpModalBtn").addEventListener("click", close);
    const step5PinMount = $("tvEpStep5PinLockMount");
    if (
      step5PinMount &&
      !isStEp &&
      window.RACM_HSD_ROOM_QR &&
      typeof window.RACM_HSD_ROOM_QR.buildCompactStepPinLockDOM === "function"
    ) {
      step5PinMount.appendChild(
        window.RACM_HSD_ROOM_QR.buildCompactStepPinLockDOM(mod.code, {
          onNavigate: (mCode, rId, stuObj, rMeta) => {
            backdrop.remove();
            if (ROLE === "faculty") {
              if (rMeta && (rMeta.hasDedicatedHtml || rMeta.isHs1)) {
                window.location.href = rMeta.facultyRoomHref;
              } else if (api && api.openHsDiscussionRoom) {
                api.openHsDiscussionRoom(mCode, rId, stuObj);
              } else if (api && api.openHsDiscussion) {
                api.openHsDiscussion(mCode);
              }
              return;
            }
            if (rMeta && (rMeta.hasDedicatedHtml || rMeta.isHs1)) {
              window.location.href = window.RACM_HSD_ROOM_QR.buildStudentCheckinHrefWithSid(mCode, rId, stuObj);
            } else if (api && api.openHsDiscussionRoom) {
              api.openHsDiscussionRoom(mCode, rId, stuObj);
            } else {
              window.location.href = window.RACM_HSD_ROOM_QR.buildStudentCheckinHrefWithSid(mCode, rId, stuObj);
            }
          }
        })
      );
    }
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    $("tvEpActFull").addEventListener("click", () => {
      backdrop.remove();
      if (api && api.openTextbookDoc) api.openTextbookDoc(mod.docId || mod.code);
    });

    $("tvEpActAbridged").addEventListener("click", () => {
      backdrop.remove();
      if (api && api.openTextbookDoc) api.openTextbookDoc(mod.conciseDocId || `${mod.code}-CONCISE`);
    });

    $("tvEpActQuiz").addEventListener("click", () => {
      backdrop.remove();
      if (api && api.openPractice) api.openPractice(mod.code, "qa");
    });

    $("tvEpActLecSlides").addEventListener("click", () => {
      backdrop.remove();
      if (api && api.openHsLectureSlides) api.openHsLectureSlides(mod.code);
    });

    $("tvEpActSlides").addEventListener("click", () => {
      backdrop.remove();
      if (isStEp) {
        if (api && api.openSystemsForum) api.openSystemsForum("w1-d1-st");
        return;
      }
      if (api && api.openHsDiscussion) {
        api.openHsDiscussion(mod.code);
      }
    });

    $("tvEpActVdoLec").addEventListener("click", () => {
      backdrop.remove();
      if (api && api.openHsVdoLecture) api.openHsVdoLecture(mod.code);
    });

    $("tvEpActHub").addEventListener("click", () => {
      backdrop.remove();
      if (api && api.openTextbookDriveFolder) api.openTextbookDriveFolder(mod.code);
    });

    const hs2DeckChipBtn = $("tvEpActHs2Deck");
    if (hs2DeckChipBtn) {
      hs2DeckChipBtn.addEventListener("click", () => {
        backdrop.remove();
        if (window.RACM_HS2_DECK && typeof window.RACM_HS2_DECK.open === "function") {
          window.RACM_HS2_DECK.open(0);
        } else if (api && api.openHsLectureSlides) {
          api.openHsLectureSlides(mod.code);
        }
      });
    }

    const quickUpBtn = $("tvEpActQuickUpload");
    if (quickUpBtn) {
      quickUpBtn.addEventListener("click", () => {
        backdrop.remove();
        if (api && api.openHsLectureSlides) api.openHsLectureSlides(mod.code);
      });
    }

    requestAnimationFrame(() => {
      const firstBtn = $("tvEpActFull");
      if (firstBtn) firstBtn.focus();
    });
  }

  /* ---------- 4. Apple TV Profile Picker Modal ---------- */
  function openProfileModal() {
    closeAllTvModals();
    const api = getApi();
    const st = api && api.getState ? api.getState() : {};

    const backdrop = document.createElement("div");
    backdrop.className = "tv-modal-backdrop";
    backdrop.id = "tvProfileModal";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    if (ROLE === "faculty") {
      const teachers = ROSTER.courseTeachers || [];
      backdrop.innerHTML = `
        <div class="tv-modal-sheet">
          <div class="tv-modal-head">
            <div>
              <h3 class="tv-modal-title">${esc(t("เลือกชื่ออาจารย์ผู้สอน", "Select Faculty Profile"))}</h3>
              <p class="tv-modal-sub">${esc(t("ระบบจะกรองตารางสอน ห้องคุมกลุ่ม และลิงก์ปฏิทิน (.ics) เฉพาะของท่านให้อัตโนมัติ", "Automatically tailors your teaching schedule & room assignments"))}</p>
            </div>
            <div class="tv-modal-head-right">
              ${renderUniversalNavPairHtml({ compact: true, modalFocus: true })}
              <button type="button" class="tv-modal-close" id="tvCloseProfModalBtn" aria-label="ปิด">✕</button>
            </div>
          </div>

          <div style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="tv-hosp-chip ${!st.myTeacherKey ? "is-active" : ""}" id="tvClearTeacherBtn" data-tv-modal-focus>
              แสดงรวมทุกอาจารย์ (ทั้งหมด)
            </button>
          </div>

          <div class="tv-profiles-grid" id="tvTeacherCardsGrid">
            ${teachers
              .map(
                (tc) => `
              <button type="button" class="tv-person-card ${st.myTeacherKey === tc.key ? "is-selected" : ""}" data-teacher-key="${esc(tc.key)}" data-tv-modal-focus>
                <span class="tv-person-avatar">${esc(getCleanMonogram(tc.key))}</span>
                <span class="tv-person-info">
                  <span class="tv-person-name">${esc(tc.label.replace(/\s*\(.*?\)\s*/g, ""))}</span>
                  <span class="tv-person-meta">${esc((tc.label.match(/\((.*?)\)/) || ["", "คณาจารย์ผู้สอน"])[1])}</span>
                </span>
              </button>
            `
              )
              .join("")}
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);

      const close = () => {
        backdrop.remove();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
      $("tvCloseProfModalBtn").addEventListener("click", close);
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) close();
      });

      $("tvClearTeacherBtn").addEventListener("click", () => {
        if (api && api.clearAllPersonalization) api.clearAllPersonalization();
        syncProfilePill();
        renderHomeLauncher();
        close();
      });

      backdrop.querySelectorAll("[data-teacher-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (api && api.selectActiveTeacher) api.selectActiveTeacher(btn.dataset.teacherKey, true);
          syncProfilePill();
          renderHomeLauncher();
          close();
        });
      });

      requestAnimationFrame(() => {
        const sel = backdrop.querySelector(".tv-person-card.is-selected") || backdrop.querySelector(".tv-person-card");
        if (sel) sel.focus({ preventScroll: true });
      });
      return;
    }

    // STUDENT PROFILE PICKER
    const sites = SCHED.fieldworkSites || [];
    if (!selectedProfileAreaFilter && st.myStudent) {
      selectedProfileAreaFilter = st.myStudent.area || "";
    }

    backdrop.innerHTML = `
      <div class="tv-modal-sheet">
        <div class="tv-modal-head">
          <div>
            <h3 class="tv-modal-title">${esc(t("เลือกโปรไฟล์นักศึกษาของคุณ", "Choose Your Student Profile"))}</h3>
            <p class="tv-modal-sub">${esc(t("เลือกโรงพยาบาลภาคสนามด้านล่าง หรือพิมพ์ชื่อ/รหัส 7 หลัก เพื่อผูกตารางเรียนและห้องกลุ่มอัตโนมัติ", "Pick your hospital group or search your name / 7-digit ID"))}</p>
          </div>
          <div class="tv-modal-head-right">
            ${renderUniversalNavPairHtml({ compact: true, modalFocus: true })}
            <button type="button" class="tv-modal-close" id="tvCloseProfModalBtn" aria-label="ปิด">✕</button>
          </div>
        </div>

        ${
          st.myStudent
            ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 14px;margin-bottom:10px;border-radius:12px;background:rgba(220,38,38,0.08);border:1px solid rgba(220,38,38,0.28)">
                 <span style="font-size:13.5px;font-weight:600">กำลังเลือกโปรไฟล์: <strong>${esc(st.myStudent.id)} · ${esc(st.myStudent.nickname || st.myStudent.name)}</strong> (${esc(st.myStudent.area)} · กลุ่มอภิปราย ${esc(String(st.myStudent.disc))})</span>
                 <button type="button" class="btn sm" id="tvResetStudentProfileTopBtn" style="background:#dc2626;color:#fff;border-color:#dc2626;font-weight:700">✕ ล้างโปรไฟล์ / สลับผู้ใช้ทันที</button>
               </div>`
            : ""
        }

        <input type="search" class="tv-profile-search" id="tvStudentSearchInput" placeholder="${esc(t("พิมพ์ชื่อเล่น ชื่อจริง หรือรหัสนักศึกษา 6702xxx…", "Type nickname, name, or 6702xxx…"))}" autocomplete="off">

        <div class="tv-hospital-chips" id="tvHospitalChipsBar">
          <button type="button" class="tv-hosp-chip ${!selectedProfileAreaFilter ? "is-active" : ""}" data-area-chip="">ทุกกลุ่ม (169)</button>
          ${sites
            .map(
              (s) => `
            <button type="button" class="tv-hosp-chip ${selectedProfileAreaFilter === s.shortName ? "is-active" : ""}" data-area-chip="${esc(s.shortName)}">${s.id}. ${esc(s.shortName)}</button>
          `
            )
            .join("")}
          ${
            st.myStudent
              ? `<button type="button" class="tv-hosp-chip" id="tvResetStudentProfileBtn" style="margin-left:auto;color:#dc2626;border-color:rgba(220,38,38,0.3)">✕ ล้างโปรไฟล์ของฉัน</button>`
              : ""
          }
        </div>

        <div class="tv-profiles-grid" id="tvStudentCardsGrid"></div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const close = () => {
      backdrop.remove();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    $("tvCloseProfModalBtn").addEventListener("click", close);
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    const handleResetProfile = () => {
      selectedProfileAreaFilter = "";
      if (api && api.clearAllPersonalization) api.clearAllPersonalization({ keepCurrentTab: true });
      syncProfilePill();
      renderHomeLauncher();
      close();
    };
    ["tvResetStudentProfileBtn", "tvResetStudentProfileTopBtn"].forEach((id) => {
      const b = $(id);
      if (b) b.addEventListener("click", handleResetProfile);
    });

    const searchInput = $("tvStudentSearchInput");
    const grid = $("tvStudentCardsGrid");

    function renderStudentChoices() {
      const q = (searchInput.value || "").trim().toLocaleLowerCase("th");
      const matched = (ROSTER.students || []).filter((s) => {
        if (selectedProfileAreaFilter && s.area !== selectedProfileAreaFilter) return false;
        if (!q) return true;
        const hay = `${s.id} ${s.fullName} ${s.nickname || ""} ${s.area} กลุ่ม ${s.disc}`.toLocaleLowerCase("th");
        return hay.includes(q);
      });

      const shown = matched.slice(0, 48);
      grid.innerHTML = shown
        .map((s) => {
          const isMe = st.myStudent && st.myStudent.id === s.id;
          const labelName = s.nickname ? `${s.nickname} · ${s.name}` : s.fullName;
          const mono = getCleanMonogram(s.nickname || s.name || "น");
          return `
            <button type="button" class="tv-person-card ${isMe ? "is-selected" : ""}" data-sid="${esc(s.id)}" data-tv-modal-focus>
              <span class="tv-person-avatar">${esc(mono)}</span>
              <span class="tv-person-info">
                <span class="tv-person-name">${esc(labelName)}</span>
                <span class="tv-person-meta">${esc(s.id)} · ${esc(s.area)} · G${s.disc}</span>
              </span>
            </button>
          `;
        })
        .join("");

      grid.querySelectorAll("[data-sid]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const student = (ROSTER.students || []).find((x) => x.id === btn.dataset.sid);
          if (student && api && api.applyMyStudent) {
            api.applyMyStudent(student, true);
            syncProfilePill();
            renderHomeLauncher();
          }
          close();
        });
      });
    }

    backdrop.querySelectorAll("[data-area-chip]").forEach((chip) => {
      chip.addEventListener("click", () => {
        selectedProfileAreaFilter = chip.dataset.areaChip || "";
        backdrop.querySelectorAll("[data-area-chip]").forEach((c) =>
          c.classList.toggle("is-active", (c.dataset.areaChip || "") === selectedProfileAreaFilter)
        );
        renderStudentChoices();
      });
    });

    searchInput.addEventListener("input", renderStudentChoices);
    renderStudentChoices();
  }

  function closeAllTvModals() {
    ["tvEpisodeModal", "tvProfileModal", "tvGlobalUploadModal"].forEach((id) => {
      if ($(id)) $(id).remove();
    });
  }

  function restoreHomeFocus() {
    if (!lastHomeTileFocusSelector) return;
    const el = document.querySelector(lastHomeTileFocusSelector);
    if (el && typeof el.focus === "function") {
      requestAnimationFrame(() => el.focus({ preventScroll: true }));
    }
  }

  /* ---------- 5. Sub-Page Bar & Progressive Disclosure on Inner Screens ---------- */
  function mountSubpageEnhancements() {
    const main = document.querySelector(".portal-main");
    if (!main || $("tvSubpageBar")) return;

    const bar = document.createElement("div");
    bar.className = "tv-subpage-bar";
    bar.id = "tvSubpageBar";
    bar.hidden = true;
    main.insertBefore(bar, main.firstChild);

    // Schedule Progressive Disclosure Toggles
    const schedHeader = document.querySelector("#panel-schedule > .section-header");
    const schedHub = $("schedUnifiedHub");
    if (schedHeader && schedHub && !$("tvSchedQuickBar")) {
      const exportGroup = schedHeader.querySelector(".cal-export-group") || schedHeader;
      const quickWrap = document.createElement("div");
      quickWrap.className = "tv-sched-quickbar";
      quickWrap.id = "tvSchedQuickBar";

      const syncBtn = document.createElement("button");
      syncBtn.type = "button";
      syncBtn.className = "tv-pill-action-btn is-primary";
      syncBtn.id = "tvQuickIcsBtn";
      syncBtn.innerHTML = `${ICONS.calendar} <span>${esc(t("เพิ่มเข้าปฏิทิน (.ics)", "Add to Calendar (.ics)"))}</span>`;
      syncBtn.addEventListener("click", () => {
        const api = getApi();
        if (api && api.downloadScheduleIcs) api.downloadScheduleIcs();
      });

      const pdfSchedBtn = document.createElement("a");
      pdfSchedBtn.className = "tv-pill-action-btn is-pdf-pill";
      pdfSchedBtn.id = "tvQuickSchedulePdfBtn";
      const origPdfBtn = document.getElementById("exportSchedulePdfBtn");
      pdfSchedBtn.href = (origPdfBtn && origPdfBtn.getAttribute("href")) || "exports/pdf/RACM303_2569_Schedule.pdf?v=20261221phc7";
      pdfSchedBtn.setAttribute("download", "ตารางการเรียนการสอน_RACM303_2569.pdf");
      pdfSchedBtn.setAttribute("data-pdf-preview-title", "ตารางการเรียนการสอน รายวิชา RACM 303 ปีการศึกษา 2569 (19 หน้า).pdf");
      pdfSchedBtn.title = t("ดูตัวอย่างและดาวน์โหลดตารางเรียน PDF ต้นฉบับ (19 หน้า)", "Preview & Download Official 19-Page Schedule PDF");
      pdfSchedBtn.innerHTML = `${ICONS.download} <span>${esc(t("ดาวน์โหลดตารางเรียน (PDF)", "Download Schedule (PDF)"))}</span>`;

      const filterToggleBtn = document.createElement("button");
      filterToggleBtn.type = "button";
      filterToggleBtn.className = "tv-pill-action-btn";
      filterToggleBtn.id = "tvToggleSchedHubBtn";
      filterToggleBtn.setAttribute("aria-expanded", "false");
      filterToggleBtn.innerHTML = `${ICONS.sliders} <span>${esc(t("ตัวกรอง & ส่งออกไฟล์", "Filters & Export"))}</span>`;
      filterToggleBtn.addEventListener("click", () => {
        const open = !schedHub.classList.contains("is-tv-open");
        schedHub.classList.toggle("is-tv-open", open);
        filterToggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });

      exportGroup.insertBefore(filterToggleBtn, exportGroup.firstChild);
      const pdf2230Btn = document.createElement("a");
      pdf2230Btn.className = "tv-pill-action-btn is-pdf-pill";
      pdf2230Btn.id = "tvQuickSchedule2230PdfBtn";
      pdf2230Btn.href = "exports/pdf/RACM303_2569_Schedule_22-30_Dec.pdf?v=20261221phc7";
      pdf2230Btn.setAttribute("download", "ตารางสอน_RACM303_2569_22-30_ธค.pdf");
      pdf2230Btn.setAttribute("data-pdf-preview-title", "ตารางการเรียนการสอน RACM 303 (22 – 30 ธ.ค. 2569 · 8 หน้า).pdf");
      pdf2230Btn.title = t("ดูตัวอย่างและพิมพ์ตารางสอนช่วง 22 – 30 ธ.ค. 2569 (8 หน้า)", "Preview & Print 22–30 Dec Schedule PDF (8 Pages)");
      pdf2230Btn.innerHTML = `${ICONS.download} <span>${esc(t("ตาราง 22–30 ธ.ค. (PDF)", "22–30 Dec (PDF)"))}</span>`;
      exportGroup.insertBefore(pdf2230Btn, exportGroup.firstChild);
      exportGroup.insertBefore(pdfSchedBtn, exportGroup.firstChild);
      exportGroup.insertBefore(syncBtn, exportGroup.firstChild);
    }

    // Ensure Calendar Right Sidebar starts collapsed for clean full-width view
    const calSplit = $("calWorkspaceSplit");
    const calInspector = $("calSideInspector");
    const calToggleBtn = $("toggleCalSidebarBtn");
    if (calSplit && calInspector) {
      calInspector.hidden = true;
      calSplit.classList.add("is-sidebar-collapsed");
      if (calToggleBtn) calToggleBtn.setAttribute("aria-expanded", "false");
    }

    // Tuck multi-button export rows inside .section-header into a clean "ดาวน์โหลด / พิมพ์" menu
    document.querySelectorAll(".tab-panel > .section-header > .header-actions").forEach((actionsEl) => {
      if (actionsEl.dataset.tvSimplified) return;
      const children = [...actionsEl.children];
      if (children.length < 3) return;
      actionsEl.dataset.tvSimplified = "1";

      const exportBtns = children.filter((el) => {
        const txt = (el.textContent || "").toLowerCase();
        return (
          el.classList.contains("pdf-red") ||
          el.classList.contains("docx-blue") ||
          el.classList.contains("xlsx-green") ||
          el.classList.contains("print-ink") ||
          txt.includes("export") ||
          txt.includes("print") ||
          txt.includes("ใบงาน") ||
          txt.includes("ต้นฉบับ")
        );
      });

      if (exportBtns.length < 2) return;

      const wrap = document.createElement("div");
      wrap.className = "tv-export-menu-wrap";

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "tv-pill-action-btn";
      trigger.setAttribute("aria-expanded", "false");
      trigger.innerHTML = `${ICONS.download} <span>ดาวน์โหลด / พิมพ์ ▾</span>`;

      const menu = document.createElement("div");
      menu.className = "tv-export-dropdown";
      menu.hidden = true;

      exportBtns.forEach((b) => menu.appendChild(b));
      wrap.append(trigger, menu);
      actionsEl.appendChild(wrap);

      trigger.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const willOpen = menu.hidden;
        document.querySelectorAll(".tv-export-dropdown").forEach((d) => (d.hidden = true));
        menu.hidden = !willOpen;
        trigger.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });

      document.addEventListener("click", (ev) => {
        if (!menu.hidden && !wrap.contains(ev.target)) {
          menu.hidden = true;
          trigger.setAttribute("aria-expanded", "false");
        }
      });
    });
  }

  function syncSubpageBar() {
    const bar = $("tvSubpageBar");
    const api = getApi();
    if (!bar || !api) return;
    bar.classList.remove("has-centered-pills", "is-live-only");
    const st = api.getState ? api.getState() : {};
    const activeTab = st.activeTab || "home";
    const pracModVal = ($("practiceModuleFilter") && $("practiceModuleFilter").value) || "";
    const isEpInSharedTab =
      (activeTab === "textbooks" &&
        st.textbookSubMode === "doc-reader" &&
        /^(EP[1-9]|RAGE301)/i.test(String(st.activeHsModule || st.activeDocId || ""))) ||
      (activeTab === "practice" && /^(EP[1-9]|RAGE301)$/i.test(pracModVal));
    const groupKey = isEpInSharedTab ? "epidemiology" : NAV_GROUP_MAP[activeTab] || "home";

    if ((!isEpInSharedTab && groupKey === "health-systems") || groupKey === "groups" || groupKey === "admin") {
      rememberedSubTab[groupKey] = activeTab;
    }

    document.querySelectorAll("[data-tv-nav]").forEach((btn) => {
      if (btn.dataset.tvNav === groupKey) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    if ($("panel-home")) {
      $("panel-home").hidden = activeTab !== "home";
    }

    if (activeTab === "home") {
      bar.hidden = true;
      renderHomeLauncher();
      return;
    }

    if (groupKey === "health-systems") {
      const isLiveJoined = Boolean(ROLE === "student" && st.hsdSessionJoined && st.myStudent);
      const isStOrBeyondActive =
        activeTab === "systems-forum" ||
        (activeTab === "textbooks" &&
          st.textbookSubMode === "doc-reader" &&
          /^ST1/i.test(String(st.activeHsModule || st.activeDocId || ""))) ||
        (activeTab === "practice" && /^ST1$/i.test(pracModVal));

      bar.hidden = false;
      bar.classList.add("has-centered-pills");
      bar.innerHTML = `
        <div class="tv-sibling-pills is-hs-track-pills" role="tablist" aria-label="${esc(
          t("สลับหมวด Core Domains (HS1–HS6) และ Cross-Cutting & Linking Domains (Workshop & Panel Discussion)", "Switch Core Domains (HS1–HS6) and Cross-Cutting & Linking Domains (Workshops & Panels)")
        )}">
          <button type="button" class="tv-sibling-pill is-hs-track-pill ${!isStOrBeyondActive ? "is-active" : ""}" role="tab" aria-selected="${!isStOrBeyondActive ? "true" : "false"}" data-tv-hs-track="exam" data-tv-focus>
            <span class="tv-sib-main">${esc(t("บทเรียนหลัก HS1–HS6 · Core Domains", "Core Domains · HS1–HS6"))}</span>
            <span class="tv-sib-tag is-exam">${esc(t("ออกสอบ", "Exam-Tested"))}</span>
          </button>
          <button type="button" class="tv-sibling-pill is-hs-track-pill ${isStOrBeyondActive ? "is-active" : ""}" role="tab" aria-selected="${isStOrBeyondActive ? "true" : "false"}" data-tv-hs-track="beyond" data-tv-focus>
            <span class="tv-sib-main">${esc(
              t(
                "Workshop & Panel Discussion · Cross-Cutting & Linking Domains",
                "Workshops & Panel Discussions · Cross-Cutting & Linking Domains"
              )
            )}</span>
            <span class="tv-sib-tag is-beyond">${esc(
              t("ไม่ออกสอบ · สำคัญต่อการเรียนรู้ & Final Presentation", "Non-Exam · Key for Learning & Final Presentation")
            )}</span>
          </button>
        </div>
        ${
          isLiveJoined
            ? `<div class="tv-hsd-bar-right">
                <span class="tv-live-active-pill">
                  <span>🟢 ${esc(t(`กลุ่ม ${st.myStudent.disc} · ${st.myStudent.nickname || st.myStudent.id}`, `G${st.myStudent.disc} · ${st.myStudent.nickname || st.myStudent.id}`))}</span>
                  <button type="button" class="tv-live-exit-btn" id="tvHsdExitLiveBtn">${esc(t("ออกกลุ่ม", "Leave"))}</button>
                </span>
              </div>`
            : ""
        }
      `;

      bar.querySelectorAll("[data-tv-hs-track]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const track = btn.dataset.tvHsTrack;
          if (typeof recordNavStateTransition === "function") {
            recordNavStateTransition();
          }
          if (track === "beyond") {
            if (api && typeof api.openSystemsForum === "function") {
              api.openSystemsForum("");
            } else {
              navigateTvTab("systems-forum");
            }
          } else {
            if (activeTab === "practice" && $("practiceModuleFilter") && $("practiceModuleFilter").value === "ST1") {
              $("practiceModuleFilter").value = "";
              if (st) st.activeHsModule = "HS1";
              if (api && typeof api.switchTab === "function") api.switchTab("practice", true);
            } else if (api && typeof api.openTextbookDriveFolder === "function") {
              api.openTextbookDriveFolder("FOLDERS");
            } else {
              navigateTvTab("textbooks");
            }
          }
          syncSubpageBar();
        });
      });

      const exitLiveBtn = $("tvHsdExitLiveBtn");
      if (exitLiveBtn) {
        exitLiveBtn.addEventListener("click", () => {
          if (api && api.exitHsLiveMode) api.exitHsLiveMode();
          syncSubpageBar();
        });
      }
      return;
    }

    // Epidemiology 2-Track Switcher (#panel-epidemiology & EP1–EP9 / RAGE 301 Textbook Reader & Self-Quiz)
    if (groupKey === "epidemiology") {
      const curEpSec = st.epSection === "morbidity-mortality" ? "ep6" : (st.epSection || "all");
      const isRageShared =
        (activeTab === "textbooks" && /^RAGE301/i.test(String(st.activeHsModule || st.activeDocId || ""))) ||
        (activeTab === "practice" && /^RAGE301$/i.test(pracModVal));
      const isEpBeyondActive =
        isRageShared ||
        (!isEpInSharedTab &&
          [
            "beyond-all",
            "rage-review",
            "rage201",
            "rage301",
            "rage301-1",
            "rage301-2",
            "rage301-3",
            "rage301-4",
            "rage301-5",
            "design-samplesize",
            "spss",
            "zoom-spss",
            "form-4a"
          ].includes(curEpSec));

      bar.hidden = false;
      bar.classList.add("has-centered-pills");
      bar.innerHTML = `
        <div class="tv-sibling-pills is-hs-track-pills" role="tablist" aria-label="${esc(
          t(
            "สลับหมวดระบาดวิทยาที่ออกสอบ (EP1–EP9) และหมวดไม่ออกสอบ (RAGE 201/301 · SPSS Workshop & Health Survey)",
            "Switch Exam-Tested Epidemiology (EP1–EP9) and Non-Exam Practical Modules (RAGE · SPSS · Form 4A)"
          )
        )}">
          <button type="button" class="tv-sibling-pill is-hs-track-pill ${!isEpBeyondActive ? "is-active" : ""}" role="tab" aria-selected="${!isEpBeyondActive ? "true" : "false"}" data-tv-ep-track="exam" data-tv-focus>
            <span class="tv-sib-main">${esc(t("บทเรียนหลัก EP1–EP9 · เอกสารคำสอน & VDO", "Core Domains EP1–EP9 · Textbooks & VDO"))}</span>
            <span class="tv-sib-tag is-exam">${esc(t("ออกสอบ", "Exam-Tested"))}</span>
          </button>
          <button type="button" class="tv-sibling-pill is-hs-track-pill ${isEpBeyondActive ? "is-active" : ""}" role="tab" aria-selected="${isEpBeyondActive ? "true" : "false"}" data-tv-ep-track="beyond" data-tv-focus>
            <span class="tv-sib-main">${esc(
              t(
                "ทบทวน RAGE 201/301 · SPSS Workshop & Health Survey",
                "RAGE 201/301 Review · SPSS Workshop & Health Survey"
              )
            )}</span>
            <span class="tv-sib-tag is-beyond">${esc(
              t(
                "ไม่ออกสอบ · สำคัญต่อการสำรวจชุมชน & Final Presentation",
                "Non-Exam · Key for Health Survey & Final Presentation"
              )
            )}</span>
          </button>
        </div>
      `;
      bar.querySelectorAll("[data-tv-ep-track]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const track = btn.dataset.tvEpTrack;
          if (typeof recordNavStateTransition === "function") {
            recordNavStateTransition();
          }
          if (api && typeof api.openEpidemiology === "function") {
            api.openEpidemiology(track === "beyond" ? "beyond-all" : "all");
          } else if (api && typeof api.setEpidemiologySection === "function") {
            api.setEpidemiologySection(track === "beyond" ? "beyond-all" : "all");
          }
          syncSubpageBar();
        });
      });
      return;
    }

    // Study Design for Health Survey 4-Stage Subpage Switcher (#panel-survey-design)
    if (groupKey === "survey-design") {
      const curHsdSec = st.surveyDesignSection || "all";
      const hsdPills = [
        { id: "all", label: t("📚 รวมครบ 5 ขั้นตอน", "📚 5-Stage Pathway") },
        { id: "problem-question", label: t("💡 1–2. ปัญหา & คำถามวิจัย", "💡 1–2. Problem & PICO") },
        { id: "decision-tree", label: t("🧭 3–4A. Decision Tree & Sample Size (15 กิ่ง)", "🧭 3–4A. Decision Tree & Sample Size") },
        { id: "sampling", label: t("🎯 4B. การสุ่ม 8 วิธี & การวัด", "🎯 4B. 8 Sampling Methods & Bias") },
        { id: "analysis", label: t("📊 5. ผังเลือกสถิติ (Stata/SPSS) & ตัวกวน", "📊 5. Statistical Tree & Confounding") },
        { id: "blueprint", label: t("📋 กับดัก 18 ข้อ · แบบฝึกหัด & ฟอร์ม 4A", "📋 18 Pitfalls, Exercises & Form 4A") }
      ];
      bar.hidden = false;
      bar.classList.add("has-centered-pills");
      bar.innerHTML = `
        <div class="tv-sibling-pills" role="tablist" aria-label="${esc(t("สลับหมวดย่อยการออกแบบ Study Design for Health Survey", "Switch Health Survey Design sub-sections"))}">
          ${hsdPills
            .map(
              (p) =>
                `<button type="button" class="tv-sibling-pill ${p.id === curHsdSec ? "is-active" : ""}" data-tv-hsd-sec="${esc(p.id)}" data-tv-focus>${esc(p.label)}</button>`
            )
            .join("")}
        </div>
      `;
      bar.querySelectorAll("[data-tv-hsd-sec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const targetSec = btn.dataset.tvHsdSec || "all";
          if (typeof recordNavStateTransition === "function") {
            recordNavStateTransition();
          }
          if (api && typeof api.setSurveyDesignSection === "function") {
            api.setSurveyDesignSection(targetSec);
          }
          syncSubpageBar();
        });
      });
      return;
    }

    let siblings = [];
    if (groupKey === "groups") {
      siblings = [
        { id: "fieldwork", label: t("9 พื้นที่ภาคสนาม", "9 Fieldwork Sites") },
        { id: "discussion", label: t("6 กลุ่ม Discussion", "6 Discussion Groups") }
      ];
    } else if (groupKey === "admin") {
      siblings =
        ROLE === "faculty"
          ? [
              { id: "submissions", label: t("รับงาน & ตรวจ SRN", "Submissions & SRN") },
              { id: "leave", label: t("อนุมัติใบลานักศึกษา", "Student Leave") },
              { id: "audit", label: t("ตรวจซิงค์ตารางสอน", "Schedule Audit") }
            ]
          : [
              { id: "submissions", label: t("ส่งงาน E-learning & SRN", "Submit Work & SRN") },
              { id: "leave", label: t("ยื่นใบลากิจ / ลาป่วย", "Leave Request") }
            ];
    }

    if (!siblings.length) {
      bar.hidden = true;
      bar.innerHTML = "";
      return;
    }

    bar.hidden = false;
    bar.classList.add("has-centered-pills");
    bar.innerHTML = `
      <div class="tv-sibling-pills" role="tablist">
        ${siblings
          .map(
            (s) => `
          <button type="button" class="tv-sibling-pill ${s.id === activeTab ? "is-active" : ""}" data-tv-sib="${s.id}" data-tv-focus>${esc(s.label)}</button>
        `
          )
          .join("")}
      </div>
    `;

    bar.querySelectorAll("[data-tv-sib]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTvTab(btn.dataset.tvSib));
    });
  }

  /* ---------- 6. True Apple TV / Google TV 2D Spatial D-Pad Keyboard Controller ---------- */
  function isEditableElement(el) {
    if (!el) return false;
    const tag = (el.tagName || "").toUpperCase();
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
  }

  function isVisible(el) {
    if (!el || el.hidden) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && window.getComputedStyle(el).visibility !== "hidden";
  }

  function findNextSpatialTarget(currentEl, candidates, dir) {
    const curRect = currentEl.getBoundingClientRect();
    const curCx = curRect.left + curRect.width / 2;
    const curCy = curRect.top + curRect.height / 2;
    const curRow = currentEl.dataset.tvRow;

    let best = null;
    let bestScore = Infinity;

    candidates.forEach((cand) => {
      if (cand === currentEl) return;
      const r = cand.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = cx - curCx;
      const dy = cy - curCy;

      if (dir === "ArrowRight") {
        if (dx <= 6) return;
        const sameRowPenalty = curRow && cand.dataset.tvRow === curRow ? 0 : Math.abs(dy) > curRect.height * 0.8 ? 9000 : 0;
        const score = dx + Math.abs(dy) * 3.2 + sameRowPenalty;
        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      } else if (dir === "ArrowLeft") {
        if (dx >= -6) return;
        const sameRowPenalty = curRow && cand.dataset.tvRow === curRow ? 0 : Math.abs(dy) > curRect.height * 0.8 ? 9000 : 0;
        const score = Math.abs(dx) + Math.abs(dy) * 3.2 + sameRowPenalty;
        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      } else if (dir === "ArrowDown") {
        if (dy <= 14) return;
        const score = dy * 1.8 + Math.abs(dx) * 0.55;
        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      } else if (dir === "ArrowUp") {
        if (dy >= -14) return;
        const score = Math.abs(dy) * 1.8 + Math.abs(dx) * 0.55;
        if (score < bestScore) {
          bestScore = score;
          best = cand;
        }
      }
    });

    return best;
  }

  function initTvRemoteNavigation() {
    document.addEventListener("keydown", (ev) => {
      if (ev.isComposing || ev.metaKey || ev.ctrlKey || ev.altKey) return;

      const slideOrPreviewOpen =
        ($("orientationDeckModal") && !$("orientationDeckModal").hidden) ||
        ($("st1DeckModal") && !$("st1DeckModal").hidden) ||
        ($("st2DeckModal") && !$("st2DeckModal").hidden) ||
        ($("hs2DeckModal") && !$("hs2DeckModal").hidden) ||
        ($("gdrivePdfPreviewModal") && !$("gdrivePdfPreviewModal").hidden) ||
        ($("orientParticipantModal") && !$("orientParticipantModal").hidden);
      if (slideOrPreviewOpen) return;

      const openModal = $("tvEpisodeModal") || $("tvProfileModal");
      const editableTarget = isEditableElement(ev.target)
        ? ev.target
        : isEditableElement(document.activeElement)
          ? document.activeElement
          : null;

      if (ev.key === "Escape") {
        if (openModal) {
          ev.preventDefault();
          openModal.remove();
          restoreHomeFocus();
          return;
        }
        const morePop = $("tvMorePopover");
        if (morePop && !morePop.hidden) {
          morePop.hidden = true;
          return;
        }
        if (editableTarget) {
          editableTarget.blur();
          return;
        }
        const drivePickerEl = $("hsdGoogleDrivePickerModal");
        const pptExportEl = $("hsdPptExportStudioModal");
        if (pptExportEl && !pptExportEl.hidden) {
          ev.preventDefault();
          pptExportEl.hidden = true;
          return;
        }
        const otherDialogsOpen =
          (drivePickerEl && !drivePickerEl.hidden) ||
          ($("imageLightbox") && !$("imageLightbox").hidden) ||
          ($("calendarEventModal") && !$("calendarEventModal").hidden) ||
          ($("globalSpotlightModal") && !$("globalSpotlightModal").hidden) ||
          document.fullscreenElement;
        const api = getApi();
        const st = api && api.getState ? api.getState() : null;
        const curTab = st ? st.activeTab : "home";
        if (!otherDialogsOpen && st && st.hsdLobbyOpen) {
          return;
        }
        if (!otherDialogsOpen && curTab !== "home") {
          ev.preventDefault();
          navigateTvTab("home");
          restoreHomeFocus();
        }
        return;
      }

      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) return;
      if (editableTarget) {
        if (openModal && ev.key === "ArrowDown" && editableTarget.id === "tvStudentSearchInput") {
          const firstCard = openModal.querySelector("[data-tv-modal-focus]");
          if (firstCard) {
            ev.preventDefault();
            firstCard.focus({ preventScroll: true });
          }
        }
        return;
      }

      if (openModal) {
        const modalTargets = [...openModal.querySelectorAll("[data-tv-modal-focus]")].filter(isVisible);
        if (!modalTargets.length) return;
        ev.preventDefault();
        const cur = openModal.contains(document.activeElement) ? document.activeElement : null;
        if (!cur) {
          modalTargets[0].focus({ preventScroll: true });
          return;
        }
        const next = findNextSpatialTarget(cur, modalTargets, ev.key);
        if (next) {
          next.focus({ preventScroll: true });
          next.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
        }
        return;
      }

      const api = getApi();
      const st = api && api.getState ? api.getState() : null;
      const activeTab = st ? st.activeTab : "home";
      const inTopBar = $("tvHeaderDock") && $("tvHeaderDock").contains(document.activeElement);
      const inDriveFolder = Boolean(activeTab === "hs-discussion" && st && st.hsdDriveFolderOpen && st.hsdViewMode === "slide");
      if (activeTab !== "home" && !inDriveFolder && !inTopBar) return;

      const candidates = [...document.querySelectorAll("[data-tv-focus]")].filter(isVisible);
      if (!candidates.length) return;

      ev.preventDefault();
      const cur = candidates.includes(document.activeElement) ? document.activeElement : null;
      if (!cur) {
        const defaultTarget = $("tvHeroPrimaryBtn") || candidates[0];
        if (defaultTarget) defaultTarget.focus({ preventScroll: true });
        return;
      }

      const next = findNextSpatialTarget(cur, candidates, ev.key);
      if (next) {
        next.focus({ preventScroll: true });
        next.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    });
  }

  /* ---------- 7. Full-Course Google Drive File Explorer View Mode (Dual View: TV vs Drive) ---------- */
  function ensureDrivePanelExists() {
    let panel = $("portalDriveExplorerPanel");
    if (!panel) {
      const main = document.querySelector("main.portal-main");
      if (!main) return null;
      panel = document.createElement("section");
      panel.className = "portal-drive-view-panel hsd-no-print";
      panel.id = "portalDriveExplorerPanel";
      panel.setAttribute("aria-label", "Google Drive File Explorer รายวิชา RACM 303");
      panel.hidden = true;
      main.prepend(panel);
    }
    return panel;
  }

  function syncViewModeSwitchUI() {
    document.body.dataset.portalViewMode = "study";
  }

  function hideCourseDriveBrowser() {
    const wasActive = driveBrowserActive;
    driveBrowserActive = false;
    const panel = $("portalDriveExplorerPanel");
    if (panel) panel.hidden = true;
    const api = getApi();
    const activeTab = (api && api.getState && api.getState().activeTab) || "home";
    document.querySelectorAll("main.portal-main > .tab-panel").forEach((tp) => {
      tp.hidden = tp.id !== `panel-${activeTab}`;
    });
    if (wasActive && typeof recordNavStateTransition === "function") {
      recordNavStateTransition();
    }
  }

  function syncTopNavForDrivePath(pathArr) {
    const first = pathArr && pathArr[0] ? pathArr[0] : "home";
    const navMap = {
      home: "home",
      schedule: "schedule",
      "health-systems": "health-systems",
      epidemiology: "epidemiology",
      "survey-design": "survey-design",
      fieldwork: "groups",
      manuals: "manual",
      admin: "admin"
    };
    const activeNav = navMap[first] || "home";
    document.querySelectorAll("#tvPillNavList [data-tv-nav]").forEach((btn) => {
      if (btn.dataset.tvNav === activeNav) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });
  }

  function openCourseDriveAtPath(pathArr) {
    drivePath = Array.isArray(pathArr) ? [...pathArr] : [];
    driveBrowserActive = true;
    if (typeof recordNavStateTransition === "function") {
      recordNavStateTransition();
    }
    const panel = ensureDrivePanelExists();
    if (!panel) return;
    document.querySelectorAll("main.portal-main > .tab-panel").forEach((tp) => {
      tp.hidden = true;
    });
    const subBar = $("tvSubpageBar");
    if (subBar) subBar.hidden = true;
    panel.hidden = false;
    syncViewModeSwitchUI();
    syncTopNavForDrivePath(drivePath);
    renderFullCourseDriveExplorer();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setPortalViewMode() {
    const api = getApi();
    const st = api && api.getState ? api.getState() : {};
    const curTab = st.activeTab || "home";
    const inHs = NAV_GROUP_MAP[curTab] === "health-systems";

    portalViewMode = "tv";
    try {
      localStorage.removeItem("racm303_portal_view_mode");
      localStorage.removeItem("racm303_hs_ui_mode_v1");
    } catch (_) {}
    if (driveBrowserActive) {
      hideCourseDriveBrowser();
    }

    if (inHs && api && api.setHsUiMode) {
      api.setHsUiMode("apple-tv");
    }

    syncViewModeSwitchUI();
    syncSubpageBar();
  }

  function getFullCourseDriveCatalog() {
    const api = getApi();
    const HS_DATA = window.RACM_HS_DATA || { docs: [], glossary: [], selfCheck: [] };
    const modules = (HSD.modules && HSD.modules.length)
      ? HSD.modules
      : ["HS1", "HS2", "HS3", "HS4", "HS5", "HS6"].map((c) => ({ id: c, code: c, title: c }));
    const sites = SCHED.fieldworkSites || [];

    const openFileAction = (fn) => () => {
      hideCourseDriveBrowser();
      fn();
      syncSubpageBar();
    };
    const equity = equityPanel();
    const policy = policyPanel();
    const customPanelFile = (panelObj, id, folderPath) => ({
      id,
      folderPath,
      name: panelObj.rec.pptxHref?.split("/").pop().split("?")[0] || panelObj.rec.fileName,
      title: panelObj.forum.title,
      sub: `${panelObj.sess.room} · ${panelObj.forum.speakers}`,
      meta: `${panelObj.forum.shortDate} · ${panelObj.sess.timeLabel}`,
      badge:
        ROLE === "student"
          ? t("💬 ส่งคำถามสดถึงวิทยากร", "💬 Submit Live Q&A")
          : t("🎬 เปิดสไลด์เสวนา", "🎬 Open panel slides"),
      icoCls: "is-pptx",
      icoTxt: "🎬",
      pptxHref: panelObj.rec.pptxHref,
      pdfHref: panelObj.rec.pdfHref,
      onOpen: openFileAction(panelObj.open)
    });
    const equityFile = (id, folderPath) => customPanelFile(equity, id, folderPath);
    const policyFile = (id, folderPath) => customPanelFile(policy, id, folderPath);

    const buildHsModuleFiles = (m) => {
      const files = [];
      const docs = HS_DATA.docs || [];
      const flow = api && api.getHsLogicalFlowModel ? api.getHsLogicalFlowModel(m.code) : null;
      const addDoc = (docId, fileName, kicker, icoCls, icoTxt, chip) => {
        if (!docId) return;
        const docObj = docs.find((d) => d.id === docId);
        if (!docObj) return;
        files.push({
          id: `hsdoc:${docId}`,
          folderPath: ["health-systems", m.id],
          name: fileName,
          title: `${m.code}: ${docObj.title || m.title}`,
          sub: docObj.compiledBy ? `${docObj.compiledBy} · ${kicker}` : kicker,
          meta: `${m.scheduleDate ? m.scheduleDate.replace(/^วัน/, "") : ""} · น้ำหนักสอบ ${m.examWeight || ""}`,
          badge: chip,
          icoCls,
          icoTxt,
          pdfHref: `exports/pdf/${encodeURIComponent(docId)}.pdf?v=20261205auth1`,
          docxHref: `exports/docx/${encodeURIComponent(docId)}.docx?v=20261205auth1`,
          onOpen: openFileAction(() => {
            if (api && api.openTextbookDoc) api.openTextbookDoc(docId);
          })
        });
      };

      // Step 01: Full
      addDoc(
        m.docId,
        `01_${m.code}_เอกสารคำสอนฉบับเต็ม_(Full).gdoc`,
        (flow && flow.steps[0].desc) || "① STEP 01 · เอกสารคำสอนฉบับเต็ม ปูพื้นฐานทฤษฎีและอ้างอิงครบถ้วน",
        "is-gdoc",
        "①",
        "① Full"
      );
      // Step 02: Abridged
      addDoc(
        m.conciseDocId,
        `02_${m.code}_เอกสารคำสอนฉบับย่อ_(Abridged).gdoc`,
        (flow && flow.steps[1].desc) || "② STEP 02 · เอกสารคำสอนฉบับย่อ สกัดแก่นสำคัญและแผนภาพเตรียมสอบ",
        "is-gdoc",
        "②",
        "② Abridged"
      );

      // Step 03: Self-Quiz
      const gCnt = (HS_DATA.glossary || []).filter((g) => g.module === m.code).length;
      const qCnt = (HS_DATA.selfCheck || []).filter((q) => q.module === m.code).length;
      files.push({
        id: `hsquiz:${m.id}`,
        folderPath: ["health-systems", m.id],
        name: `03_${m.code}_Self-Quiz_และคำศัพท์ทบทวน_(Active_Recall).app`,
        title: `Self-Quiz (${qCnt} ข้อ) · บัตรคำศัพท์ ${gCnt} คำ · Rapid Review (${m.code})`,
        sub: (flow && flow.steps[2].desc) || "③ STEP 03 · ฝึกดึงความรู้ Active Recall พร้อมตรวจความเข้าใจและชี้พิกัดอ่านต่อก่อนเข้าห้องอภิปราย",
        meta: `${qCnt} ข้อ · ${gCnt} คำศัพท์`,
        badge: "③ Self-Quiz",
        icoCls: "is-quiz",
        icoTxt: "③",
        onOpen: openFileAction(() => {
          if (api && api.openPractice) api.openPractice(m.code, "qa");
        })
      });

      // Step 03b: Optional Supplemental Workbook (HS1 & HS2)
      addDoc(
        m.wbDocId,
        `03b_${m.code}_แบบฝึกหัดเสริม_(Workbook).gdoc`,
        `📝 เสริมขั้นที่ 3 · แบบฝึกหัดและเฉลยละเอียดประจำบท ${m.code}`,
        "is-gdoc",
        "📝",
        "Workbook เสริม"
      );

      // Step 04: Instructor Lecture Slides (Grey when pending, Colored when uploaded)
      const mSlideInf = api && api.getHsSlideInfo ? api.getHsSlideInfo(m.code) : { uploaded: false, extBadge: "", icoCls: "is-pptx is-muted-pptx", icoTxt: "P", record: null };
      files.push({
        id: `hslec:${m.id}`,
        folderPath: ["health-systems", m.id],
        name:
          (mSlideInf.uploaded && mSlideInf.record && mSlideInf.record.fileName) ||
          `04_${m.code}_Slide_อาจารย์บรรยาย.pptx`,
        title: `Slide อาจารย์ประจำคาบ ${m.code}`,
        sub: mSlideInf.uploaded
          ? `④ STEP 04 · อัปโหลดแล้ว (${mSlideInf.extBadge}) — คลิกเพื่อเปิดดูหรือดาวน์โหลดไฟล์สไลด์`
          : `④ STEP 04 · ช่วงบรรยาย ${m.lectureTime || "1 ชม. แรก"} — สถานะรออาจารย์อัปโหลดไฟล์ (.pptx / .pdf)`,
        meta: m.scheduleDate ? m.scheduleDate.replace(/^วัน/, "") : "",
        badge: mSlideInf.uploaded ? `④ ✓ ${mSlideInf.extBadge}` : "④ ⏳ รอ Upload",
        isPending: !mSlideInf.uploaded,
        icoCls: mSlideInf.icoCls || "is-pptx is-muted-pptx",
        icoTxt: mSlideInf.uploaded ? (mSlideInf.icoTxt || "④") : "④",
        ...(m.code === "ST1"
          ? { pdfHref: "exports/pdf/RACM303_2569_ST1_Slides.pdf" }
          : m.code === "HS2"
          ? { pdfHref: "exports/pdf/RACM303_2569_HS2_Slides.pdf" }
          : mSlideInf.uploaded && mSlideInf.record && (mSlideInf.record.pdfHref || mSlideInf.record.repoPath)
          ? {
              downloadHref: mSlideInf.record.pdfHref || mSlideInf.record.repoPath,
              downloadName: mSlideInf.record.fileName || `${m.code}_Slide.pdf`
            }
          : {}),
        onOpen: openFileAction(() => {
          if (api && api.openHsLectureSlides) api.openHsLectureSlides(m.code);
        })
      });

      // Step 05: Case Discussion in Class (or Systems Forum Frame for ST1)
      if (m.code === "ST1") {
        files.push({
          id: `hssf:${m.id}`,
          folderPath: ["health-systems", m.id],
          name: `05_ST1_กรอบคาบเรียนและเชื่อมโยงภาคสนาม.app`,
          title: `กรอบคาบเรียน & คำถามชวนคิดประจำคาบ ST1: ${m.title}`,
          sub: "เชื่อมโยงกรอบคิดเชิงระบบจากคาบ ST1 สู่บทเรียน HS1–HS6 เวิร์กชอป CLD และภาคสนาม พร้อมมุมอัปโหลด Slide/ไฟล์สอน",
          meta: `${m.lectureTime || "09.30–12.00 น."} · ปูรากฐาน`,
          badge: `⑤ กรอบคาบเรียน`,
          icoCls: "is-quiz",
          icoTxt: "⑤",
          onOpen: openFileAction(() => {
            if (api && api.openSystemsForum) api.openSystemsForum("w1-d1-st");
          })
        });
      } else {
        const modCases = (HSD.cases || []).filter((c) => c.module === m.id);
        const qCount = modCases.reduce((acc, c) => acc + ((c.questions && c.questions.length) || 0), 0);
        files.push({
          id: `hsppt:${m.id}`,
          folderPath: ["health-systems", m.id],
          name: `05_${m.code}_Case_Discussion_in_Class_16x9.pdf`,
          title: `Case Discussion: ${m.code} (สไลด์ 16:9 + QR Check-in รหัส 3 ตัว & ใบงานเปล่า .PDF)`,
          sub:
            (flow && flow.steps[4] && flow.steps[4].desc) ||
            (ROLE === "faculty"
              ? `สไลด์เปิดคาบ QR เช็คชื่อแยก 6 ห้อง + ใบงานเปล่า .PDF (16:9 Optimal Font) + ${modCases.length} กรณีศึกษา (${qCount} ข้อ) พร้อมเฉลย Teacher Key`
              : `ใส่รหัส 3 ตัวล็อกห้อง + ใบงานเปล่า .PDF (16:9 Optimal Font) + ${modCases.length} กรณีศึกษา (${qCount} ข้อ)`),
          meta: `${m.discTime || ""} · สอบ ${m.examWeight || ""}`,
          badge: ROLE === "faculty" ? `⑤ Case + เฉลย` : `⑤ Case 16:9`,
          icoCls: "is-pdf",
          icoTxt: "⑤",
          downloadHref: `exports/pdf/RACM303_2569_${m.code}_Blank_Worksheet_16x9.pdf`,
          downloadName: `RACM303_2569_${m.code}_Blank_Worksheet_16x9.pdf`,
          onOpen: openFileAction(() => {
            if (api && api.openHsDiscussion) api.openHsDiscussion(m.code);
          })
        });
        files.push({
          id: `hspdf16x9:${m.id}`,
          folderPath: ["health-systems", m.id],
          name: `05_${m.code}_Blank_Worksheet_16x9.pdf`,
          title: `ใบงานเปล่า 16:9 (.PDF) — Case Discussion: ${m.code} (Optimal Font)`,
          sub: `ไฟล์ .PDF สไลด์ 16:9 ใบงานเปล่าประจำคาบ ${m.code} (${modCases.length} กรณีศึกษา · ${qCount} ข้อคำถาม) อ่านชัดเต็มจอและเขียนบน iPad ได้ทันที`,
          meta: `16:9 Blank Worksheet · ${m.code}`,
          badge: `⬇ PDF ใบงานเปล่า ${m.code}`,
          icoCls: "is-pdf",
          icoTxt: "PDF",
          downloadHref: `exports/pdf/RACM303_2569_${m.code}_Blank_Worksheet_16x9.pdf`,
          downloadName: `RACM303_2569_${m.code}_Blank_Worksheet_16x9.pdf`,
          onOpen: openFileAction(() => {
            const a = document.createElement("a");
            a.href = `exports/pdf/RACM303_2569_${m.code}_Blank_Worksheet_16x9.pdf`;
            a.download = `RACM303_2569_${m.code}_Blank_Worksheet_16x9.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
          })
        });
        const isFacRole = Boolean(window.PORTAL_ROLE === "faculty");
        const relModsList =
          window.RACM_HS_DISCUSSION_KEY && Array.isArray(window.RACM_HS_DISCUSSION_KEY.releasedModules)
            ? window.RACM_HS_DISCUSSION_KEY.releasedModules
            : [];
        const unlockAtMs = m.unlockAfterIso ? Date.parse(m.unlockAfterIso) : 0;
        const timeUnlocked = unlockAtMs > 0 ? Date.now() >= unlockAtMs : false;
        const qrUnlocked = Boolean(
          window.RACM_HSD_ROOM_QR &&
            typeof window.RACM_HSD_ROOM_QR.getCentralPdfMeta === "function" &&
            window.RACM_HSD_ROOM_QR.getCentralPdfMeta(m.code).answerKeyUnlocked
        );
        const modAkUnlocked = isFacRole || timeUnlocked || qrUnlocked || relModsList.includes(m.code);
        const modKeyPdfName = `RACM303_2569_${m.code}_Answer_Key_16x9.pdf`;
        const modKeyPdfHref = `exports/pdf/${modKeyPdfName}`;
        const modKeyPdfItem = modAkUnlocked
          ? {
              name: `05_${m.code}_Answer_Key_KeyTakeaways_16x9.pdf`,
              title: `PDF พร้อม Answer Key & Key Takeaways — คาบ ${m.code} (16:9)`,
              sub: `ไฟล์ .PDF สไลด์ 16:9 รวมเฉลยแนวคำตอบมาตรฐาน ไฮไลต์หลักฐาน เกณฑ์คะแนน และ Key Takeaways ประจำคาบ ${m.code} ครบในไฟล์เดียว`,
              meta: `16:9 Answer Key & Key Takeaways · ${m.code}`,
              badge: `⬇ PDF พร้อม Answer Key ${m.code}`,
              icoCls: "is-pdf",
              icoTxt: "KEY",
              downloadHref: modKeyPdfHref,
              downloadName: modKeyPdfName,
              onOpen: openFileAction(() => {
                const a = document.createElement("a");
                a.href = modKeyPdfHref;
                a.download = modKeyPdfName;
                document.body.appendChild(a);
                a.click();
                a.remove();
              })
            }
          : {
              name: `05_${m.code}_Answer_Key_KeyTakeaways_16x9.pdf`,
              title: `🔒 PDF พร้อม Answer Key & Key Takeaways — คาบ ${m.code} (เปิดหลังจบคาบ)`,
              sub: `เฉลยแนวคำตอบมาตรฐานและ Key Takeaways ประจำคาบ ${m.code} จะเปิดให้ดาวน์โหลดหลังจบคาบอภิปราย (${m.unlockAfterLabel || m.scheduleDate || "หลังจบคาบ"})`,
              meta: `🔒 เปิด ${m.unlockShortLabel || "หลังจบคาบ"} · ${m.code}`,
              badge: `🔒 Answer Key ${m.code}`,
              icoCls: "is-pdf",
              icoTxt: "🔒",
              onOpen: openFileAction(() => {
                window.alert(
                  `🔒 เฉลย Answer Key คาบ ${m.code} (${modKeyPdfName}) จะเปิดให้ดาวน์โหลดหลังจบคาบอภิปราย (${m.unlockAfterLabel || m.scheduleDate || "หลังจบคาบเรียน"})`
                );
              })
            };
        files.push({
          ...modKeyPdfItem,
          id: `hspdf16x9:${m.code}-KEY`,
          folderPath: ["health-systems", m.id]
        });
        if (modAkUnlocked) {
          files.push({
            ...modKeyPdfItem,
            id: m.code === "HS1" ? `hspdf16x9:ALL` : `hspdf16x9:ROOT-${m.code}-KEY`,
            folderPath: ["health-systems"]
          });
        }
      }

      // Step 06: VDO Lecture (รอแขวน VDO)
      const mVdoInf = api && api.getHsVdoLectureInfo ? api.getHsVdoLectureInfo(m.code) : { uploaded: false, extBadge: "รอแขวน VDO", icoCls: "is-pptx is-muted-pptx" };
      files.push({
        id: `hsvdo:${m.id}`,
        folderPath: ["health-systems", m.id],
        name: mVdoInf.uploaded ? `06_${m.code}_VDO_Lecture.mp4` : `06_${m.code}_VDO_Lecture_(รอแขวน_VDO).mp4`,
        title: `VDO Lecture ประจำคาบ ${m.code}`,
        sub: mVdoInf.uploaded
          ? `⑥ STEP 06 · พร้อมรับชมวิดีโอบรรยายประจำคาบ`
          : `⑥ STEP 06 · สถานะรอแขวน VDO บรรยายประจำคาบ (พร้อมรองรับ Interactive VDO Lecture Studio)`,
        meta: m.scheduleDate ? m.scheduleDate.replace(/^วัน/, "") : "",
        badge: mVdoInf.uploaded ? `⑥ ✓ ${mVdoInf.extBadge}` : "⑥ ⏳ รอแขวน VDO",
        isPending: !mVdoInf.uploaded,
        icoCls: mVdoInf.icoCls || "is-pptx is-muted-pptx",
        icoTxt: "⑥",
        onOpen: openFileAction(() => {
          if (api && api.openHsVdoLecture) api.openHsVdoLecture(m.code);
        })
      });

      return files;
    };

    const folders = {
      schedule: {
        id: "schedule",
        code: "01_ตารางเรียนและปฏิทิน",
        title: ROLE === "faculty" ? "ปฏิทินภาระงานสอน · ซิงค์ iCal / Google Calendar · Zoom · อัปโหลด Slide" : "ตารางเรียน 6 สัปดาห์ · ซิงค์ปฏิทินมือถือ (.ics) · ลิงก์ห้อง Zoom",
        meta: "6 สัปดาห์ (23 พ.ย. 2569 – 3 ม.ค. 2570)",
        tags: ["📅 ปฏิทิน 6 สัปดาห์", "📲 ซิงค์ .ics", "🎥 Zoom 3 ห้อง"],
        files: [
          {
            id: "sched:orient-slides",
            folderPath: ["schedule"],
            name: "00_RACM303_2569_Orientation_Slides_(ปฐมนิเทศรายวิชา_16x9).pptx",
            title: "Slide ปฐมนิเทศรายวิชา RACM 303 (Objectives, Learning Experience & 5-Competency Evaluation)",
            sub: "วันพุธที่ 25 พ.ย. 2569 (08.30–09.30 น. · ห้อง 2C2-03) — 15 สไลด์ 16:9 พร้อมดาวน์โหลด .pptx / PDF",
            meta: "15 สไลด์ · 16:9",
            badge: "▶ เปิดสไลด์ปฐมนิเทศ",
            icoCls: "is-pptx",
            icoTxt: "P",
            pdfHref: "exports/pdf/RACM303_2569_Orientation_Slides.pdf?v=20261221phc7",
            onOpen: () => {
              if (window.RACM_ORIENTATION_DECK) window.RACM_ORIENTATION_DECK.open(0);
            }
          },
          {
            id: "sched:st1-slides",
            folderPath: ["schedule"],
            name: "01_RACM303_2569_ST1_Slides_(คิดเชิงระบบ_16x9).pptx",
            title: "Slide คาบ ST1: Systems & Systems Thinking (54 สไลด์ Interactive · 16:9 + Concept Check 6 ข้อ)",
            sub: "วันพุธที่ 25 พ.ย. 2569 (09.30–12.00 น. · ห้อง 2C2-03) — 54 สไลด์ Interactive 16:9 (Warped Juggle Arena · CLD Lab · En-ROADS Live · VDO) พร้อมดาวน์โหลด .pptx / PDF",
            meta: "54 สไลด์ · 16:9",
            badge: "▶ เปิดสไลด์ ST1",
            icoCls: "is-pptx",
            icoTxt: "P",
            pdfHref: "exports/pdf/RACM303_2569_ST1_Slides.pdf",
            onOpen: () => {
              if (window.RACM_ST1_DECK) window.RACM_ST1_DECK.open(0);
            }
          },
          {
            id: "sched:global-panel-slides",
            folderPath: ["schedule"],
            name: "02_RACM303_2569_GLOBAL_Panel_Screensaver_Slides_(บทบาทแพทย์และเส้นทางอาชีพ_16x9).pptx",
            title: "Slide เวทีเสวนา GLOBAL: บทบาทแพทย์และเส้นทางอาชีพ (21 สไลด์ · Apple TV / Netflix Screensaver)",
            sub: "วันพุธที่ 25 พ.ย. 2569 (13.30–17.00 น. · ห้อง 2C2-03) — นพ.ทักษพล, นพ.วิรุฬ, ศ.เกียรติคุณ พญ.สุวรรณา",
            meta: "21 สไลด์ · Screensaver",
            badge: "🎬 เปิดสไลด์เสวนา",
            icoCls: "is-pptx",
            icoTxt: "🎬",
            onOpen: () => {
              if (window.RACM_PANEL_DECK) window.RACM_PANEL_DECK.open("w1-d1-global", 0);
            }
          },
          {
            id: "sched:hs2-slides",
            folderPath: ["schedule"],
            name: "03_RACM303_2569_HS2_Slides_(โครงสร้างระบบสุขภาพและรูปแบบการดูแล_16x9).pptx",
            title: "Slide คาบ HS2: Structure of Health Systems & Models of Care (94 สไลด์ · 16:9 + Concept Check 7 ข้อ)",
            sub: "วันจันทร์ที่ 30 พ.ย. 2569 (08.30–09.30 น. · ห้อง 2C2-03) — 94 สไลด์คู่ ภาพรวม + ประเด็นสำคัญ 16:9 (RACM Map · CIPO · WHR 2000 · Control Knobs · 6BB/CAS · Kruk 2018 · VBHC · IPCHS · Care Cycle & 7 Models of Care) พร้อมดาวน์โหลด .pptx / PDF",
            meta: "94 สไลด์ · 16:9",
            badge: "▶ เปิดสไลด์ HS2",
            icoCls: "is-pptx",
            icoTxt: "P",
            pdfHref: "exports/pdf/RACM303_2569_HS2_Slides.pdf",
            onOpen: () => {
              if (window.RACM_HS2_DECK) window.RACM_HS2_DECK.open(0);
            }
          },
          ...(equity ? [equityFile("sched:equity-panel-slides", ["schedule"])] : []),
          ...(policy ? [policyFile("sched:policy-panel-slides", ["schedule"])] : []),
          {
            id: "sched:cal",
            folderPath: ["schedule"],
            name: ROLE === "faculty" ? "RACM303_ปฏิทินภาระงานสอน_6_สัปดาห์.app" : "RACM303_ตารางเรียนรวม_6_สัปดาห์.app",
            title: "ปฏิทินรายเดือน / รายสัปดาห์ / ตารางเรียนครบทั้ง 6 สัปดาห์",
            sub: "กรองตามอาจารย์ กลุ่มพื้นที่ หรือสัปดาห์ พร้อมส่งออก Excel / PDF / Word",
            meta: "23 พ.ย. 69 – 3 ม.ค. 70",
            badge: "เปิดปฏิทิน →",
            icoCls: "is-manual",
            icoTxt: "📅",
            onOpen: openFileAction(() => navigateTvTab("schedule"))
          },
          {
            id: "sched:ics",
            folderPath: ["schedule"],
            name: "RACM303_2569_Sync_Google_Calendar_&_Apple_iCal.ics",
            title: "ดาวน์โหลดไฟล์ปฏิทิน (.ics) สำหรับบันทึกเข้ามือถือทันที",
            sub: "รองรับ Google Calendar, Apple Calendar (iPhone/iPad/Mac) และ Outlook",
            meta: "ไฟล์มาตรฐาน .ics",
            badge: "⬇ ดาวน์โหลด .ics",
            icoCls: "is-quiz",
            icoTxt: "📲",
            onOpen: () => {
              if (api && api.downloadScheduleIcs) api.downloadScheduleIcs();
            }
          },
          {
            id: "sched:zoom",
            folderPath: ["schedule"],
            name: "RACM303_รวมลิงก์ห้องเรียนออนไลน์_Zoom_(3_ห้อง).link",
            title: "ศูนย์รวมลิงก์ Zoom ห้องเรียนออนไลน์ประจำรายวิชา",
            sub: "เปิดแผงรวมลิงก์ Zoom สำหรับคาบบรรยายและระบาดวิทยา",
            meta: "3 ห้องเรียนออนไลน์",
            badge: "🎥 เปิดลิงก์ Zoom",
            icoCls: "is-gdoc",
            icoTxt: "🎥",
            onOpen: openFileAction(() => {
              navigateTvTab("schedule");
              setTimeout(() => {
                const zBtn = $("toggleZoomDrawerBtn");
                if (zBtn && zBtn.getAttribute("aria-expanded") !== "true") zBtn.click();
              }, 80);
            })
          },
          ...(ROLE === "faculty"
            ? [
                {
                  id: "sched:upload",
                  folderPath: ["schedule"],
                  name: "Faculty_Slide_Upload_Studio_(อัปโหลดสไลด์สอน).app",
                  title: "ระบบอัปโหลด Slide ประกอบการสอนสำหรับอาจารย์ประจำคาบ",
                  sub: "อัปโหลดไฟล์ .pptx / .pdf ประจำคาบ HS1–HS6 และ EP1–EP9",
                  meta: "เฉพาะคณาจารย์",
                  badge: "📊 เปิดหน้าอัปโหลด",
                  icoCls: "is-faculty",
                  icoTxt: "📊",
                  onOpen: openFileAction(() => {
                    navigateTvTab("schedule");
                    setTimeout(() => {
                      const sBtn = $("toggleSlideStudioBtn");
                      if (sBtn && sBtn.getAttribute("aria-expanded") !== "true") sBtn.click();
                    }, 80);
                  })
                }
              ]
            : [])
        ]
      },
      "health-systems": {
        id: "health-systems",
        code: "02_ระบบสุขภาพ (Core Domains HS1–HS6 & Cross-Cutting / Linking Domains)",
        title: "โฟลเดอร์บทเรียนหลัก Core Domains (HS1–HS6) ตาม Logical Flow 6 ขั้นตอน พร้อมโฟลเดอร์ Workshop & Panel Discussion (Cross-Cutting & Linking Domains 6 คาบ)",
        meta: "6 โฟลเดอร์ Core Domains (HS1–HS6 · ออกสอบ) + 1 โฟลเดอร์ Cross-Cutting & Linking Domains (6 คาบ · ไม่ออกสอบ)",
        tags: ["① Full", "② Abridged", "③ Self-Quiz", "④ Slide อาจารย์", "⑤ Case Discussion", "⑥ VDO Lecture", "🧭 Cross-Cutting & Linking"],
        subfolders: [
          ...modules.map((m) => ({
            id: m.id,
            code: m.code,
            title: m.title,
            examWeight: m.examWeight || "",
            meta: `${m.scheduleDate ? m.scheduleDate.replace(/^วัน/, "") : ""} · สอบ ${m.examWeight || ""}`,
            files: buildHsModuleFiles(m)
          })),
          {
            id: "systems-forum",
            code: "07_Cross-Cutting & Linking Domains (Workshop & Panel Discussion · 6 คาบ)",
            title: "Linking Domain (Systems Thinking: ST1 & ST2 CLD Workshop) & Cross-Cutting Domains (Learning How to Learn & Panel Discussions)",
            examWeight: "",
            customPill: "Workshop & Panel (6 คาบ)",
            customTags: ["🔗 Linking: ST1 & ST2 CLD", "🌐 Cross-Cutting Domains", "🛠️ Workshops", "🎙️ Panel Discussions"],
            meta: "สัปดาห์ที่ 1, 3, 5 · 17.5 ชม. (รวมคาบ ST1 Systems Thinking · เช็คชื่อ Onsite)",
            files: [
              ...(api && api.getHsModuleMeta ? buildHsModuleFiles(api.getHsModuleMeta("ST1")) : []),
              ...((api && api.getSystemsForumSessions ? api.getSystemsForumSessions() : []) || []).map((s) =>
                s.id === equity?.forum.id ? equityFile(`sf:${s.id}`, ["health-systems", "systems-forum"]) :
                s.id === policy?.forum.id ? policyFile(`sf:${s.id}`, ["health-systems", "systems-forum"]) : ({
                id: `sf:${s.id}`,
                folderPath: ["health-systems", "systems-forum"],
                name: s.driveFileName || `0${s.order}_${s.code}.md`,
                title: `[${s.code}] ${s.title}`,
                sub: `${s.titleThSub} · ${s.speakers}`,
                meta: `${s.shortDate} (${s.timeLabel}) · ${s.hours}`,
                badge: "🧭 เปิดกรอบแนวคิด",
                icoCls: s.kind === "systems" ? "is-quiz" : "is-manual",
                icoTxt: s.kind === "systems" ? "🧠" : "🎙️",
                onOpen: openFileAction(() => {
                  if (api && api.openSystemsForum) api.openSystemsForum(s.id);
                  else navigateTvTab("systems-forum");
                })
              }))
            ]
          }
        ],
        files: [
          {
            id: "hs:all-scroll",
            folderPath: ["health-systems"],
            name: "RACM303_ใบงาน_Discussion_รวมทุกบท_HS1-HS6_(เลื่อนอ่านยาว).web",
            title: "ใบงานกรณีศึกษา HS1–HS6 รวมทุกบทในหน้าเดียว (Scroll View)",
            sub: "ครบ 11 กรณีศึกษา · 21 ข้อย่อย สำหรับอ่านทบทวนหรือพิมพ์เตรียมสอบ Open Note",
            meta: "HS1–HS6 รวมทุกบท",
            badge: "📜 เปิดอ่านรวม",
            icoCls: "is-gdoc",
            icoTxt: "≡",
            onOpen: openFileAction(() => {
              const st = api && api.getState ? api.getState() : null;
              if (st) {
                st.hsdViewMode = "scroll";
                st.hsdModule = "ALL";
                st.hsdDriveFolderOpen = false;
              }
              navigateTvTab("hs-discussion");
            })
          },
          {
            id: "hs:practice-all",
            folderPath: ["health-systems"],
            name: "RACM303_คลัง_Self-Quiz_TableSpec_42ข้อ_และคำศัพท์_125คำ_ST1_HS1-HS6.app",
            title: "Self-Quiz ตรงกรอบ Table Spec 42 ข้อ (ตรวจความเข้าใจ & พิกัดอ่านต่อ) · บัตรคำศัพท์ 125 คำ · ตาราง Rapid Review (ST1 & HS1–HS6)",
            sub: "ทบทวนและทดสอบความเข้าใจครบทุกบทเรียนระบบสุขภาพตั้งแต่ ST1 ถึง HS6",
            meta: "42 ข้อ · 125 คำศัพท์",
            badge: "🧠 เปิด Self-Quiz",
            icoCls: "is-quiz",
            icoTxt: "🧠",
            onOpen: openFileAction(() => {
              if (api && api.openPractice) api.openPractice("", "qa");
            })
          }
        ]
      },
      epidemiology: {
        id: "epidemiology",
        code: "03_ระบาดวิทยา & ชีวสถิติ (EP1–EP9 & RAGE 301)",
        title: "โฟลเดอร์บทเรียนหลักระบาดวิทยา (EP1–EP9 · ออกสอบ) และชีวสถิติ RAGE 301 ตาม Logical Flow 5 ขั้นตอน (ฉบับเต็ม · ฉบับย่อ · Self-Quiz · Slide · VDO)",
        meta: "9 โฟลเดอร์ Core Domains (EP1–EP9 · ออกสอบ 100%) + 1 โฟลเดอร์ RAGE 301 ชีวสถิติ (ไม่ออกสอบ)",
        tags: ["① Full", "② Abridged", "③ Self-Quiz", "④ Slide อาจารย์", "⑤ VDO Lecture", "💻 SPSS & ฟอร์ม 4A"],
        subfolders: ["EP1", "EP2", "EP3", "EP4", "EP5", "EP6", "EP7", "EP8", "EP9", "RAGE301"]
          .map((epCode) => {
            const epDoc = (HS_DATA.docs || []).find((d) => d.id === epCode);
            if (!epDoc) return null;
            const epConcise = (HS_DATA.docs || []).find((d) => d.id === `${epCode}-CONCISE`);
            const isRage = epCode === "RAGE301";
            const disp = isRage ? "RAGE 301" : epCode;
            const epSec = isRage ? "rage301" : epCode.toLowerCase();
            const qCnt = (HS_DATA.selfCheck || []).filter((q) => q.module === epCode).length;
            const gCnt = (HS_DATA.glossary || []).filter((g) => g.module === epCode).length;
            const slidePdf = epDoc.pdfSlide || (isRage ? "downloads/RAGE301_Biostatistics_Complete_Slides.pdf" : "");
            const subFiles = [
              {
                id: `epdoc:${epCode}`,
                folderPath: ["epidemiology", epCode],
                name: `01_${epCode}_เอกสารคำสอนฉบับเต็ม_(Full).gdoc`,
                title: `${disp}: ${epDoc.title}`,
                sub: `${epDoc.compiledBy ? epDoc.compiledBy + " · " : ""}① STEP 01 · เอกสารคำสอนฉบับเต็ม (Guided Learning) ครบทุกวัตถุประสงค์ สูตร ตารางเปรียบเทียบ และโจทย์ท้ายบท`,
                meta: `${epDoc.scheduleDate || ""} · ${epDoc.examWeight ? `สอบ ${epDoc.examWeight}` : "ปูรากฐาน"}`,
                badge: "① Full",
                icoCls: "is-gdoc",
                icoTxt: "①",
                pdfHref: `exports/pdf/${epCode}.pdf?v=20261205auth1`,
                docxHref: `exports/docx/${epCode}.docx?v=20261205auth1`,
                onOpen: openFileAction(() => {
                  if (api && api.openTextbookDoc) api.openTextbookDoc(epCode);
                })
              }
            ];
            if (epConcise) {
              subFiles.push({
                id: `epdoc:${epCode}-CONCISE`,
                folderPath: ["epidemiology", epCode],
                name: `02_${epCode}_เอกสารคำสอนฉบับย่อ_(Abridged).gdoc`,
                title: `${disp} (ฉบับย่อ): ${epConcise.title}`,
                sub: `${(epConcise.compiledBy || epDoc.compiledBy) ? (epConcise.compiledBy || epDoc.compiledBy) + " · " : ""}② STEP 02 · เอกสารคำสอนฉบับย่อ 2–3 หน้า สรุปแก่นสำคัญ สูตรจำเข้าห้องสอบ และกับดักข้อสอบที่พบบ่อย`,
                meta: `${epDoc.examWeight ? `สอบ ${epDoc.examWeight}` : "สรุปแก่นสำคัญ"}`,
                badge: "② Abridged",
                icoCls: "is-gdoc",
                icoTxt: "②",
                pdfHref: `exports/pdf/${epCode}-CONCISE.pdf?v=20261205auth1`,
                docxHref: `exports/docx/${epCode}-CONCISE.docx?v=20261205auth1`,
                onOpen: openFileAction(() => {
                  if (api && api.openTextbookDoc) api.openTextbookDoc(`${epCode}-CONCISE`);
                })
              });
            }
            subFiles.push({
              id: `epquiz:${epCode}`,
              folderPath: ["epidemiology", epCode],
              name: `03_${epCode}_Self-Quiz_และตาราง_Rapid_Review.app`,
              title: `Self-Quiz (${qCnt} ข้อ) · บัตรคำศัพท์ ${gCnt} คำ · Rapid Review (${disp})`,
              sub: "③ STEP 03 · ฝึกตอบโจทย์คำนวณและแปลผลด้วยตนเอง พร้อมเฉลยสังเคราะห์เชื่อมหัวข้ออ่านต่อในเอกสารคำสอน",
              meta: `${qCnt} ข้อ · ${gCnt} คำศัพท์`,
              badge: "③ Self-Quiz",
              icoCls: "is-quiz",
              icoTxt: "③",
              onOpen: openFileAction(() => {
                if (api && api.openPractice) api.openPractice(epCode, "qa");
              })
            });
            if (slidePdf) {
              subFiles.push({
                id: `epslide:${epCode}`,
                folderPath: ["epidemiology", epCode],
                name: `04_${epCode}_Slide_อาจารย์ประจำคาบ.pdf`,
                title: `Slide อาจารย์ประจำคาบ ${disp} (.PDF)`,
                sub: `④ STEP 04 · ไฟล์สไลด์ต้นฉบับประกอบการบรรยาย (${slidePdf.split("/").pop()})`,
                meta: `${epDoc.slideCount ? `${epDoc.slideCount} สไลด์` : "PDF"}`,
                badge: "④ ✓ PDF",
                icoCls: "is-pdf",
                icoTxt: "④",
                downloadHref: slidePdf,
                downloadName: slidePdf.split("/").pop(),
                onOpen: openFileAction(() => {
                  window.open(slidePdf, "_blank", "noopener");
                })
              });
            }
            subFiles.push({
              id: `epvdo:${epCode}`,
              folderPath: ["epidemiology", epCode],
              name: `05_${epCode}_VDO_Lecture_Studio.mp4`,
              title: `VDO Lecture Studio ประจำคาบ ${disp}`,
              sub: `⑤ STEP 05 · รับชมวิดีโอบรรยายควบคู่สไลด์ซิงก์เวลา (${epDoc.durationLabel || "66:40 นาที"}) พร้อมคำบรรยาย CC และสรุปแก่นรายสไลด์`,
              meta: `${epDoc.durationLabel || "5 ตอน (66:40)"}`,
              badge: "⑤ ✓ VDO",
              icoCls: "is-slide",
              icoTxt: "⑤",
              pdfHref: slidePdf || undefined,
              onOpen: openFileAction(() => {
                if (api && api.openEpidemiology) api.openEpidemiology(epSec);
                else navigateTvTab("epidemiology");
              })
            });
            return {
              id: epCode,
              code: isRage ? "10_RAGE 301 · ชีวสถิติพื้นฐาน (Medical Statistics)" : epCode,
              title: epDoc.title,
              examWeight: epDoc.examWeight || "",
              customPill: isRage ? "ไม่ออกสอบ · พื้นฐาน Survey" : "",
              meta: isRage
                ? "เอกสารคำสอน Full & ย่อ · Self-Quiz 16 ข้อ · VDO 5 ตอน"
                : `${epDoc.scheduleDate || ""} · ${epDoc.examWeight ? `สอบ ${epDoc.examWeight}` : "ปูพื้นฐาน"}`,
              files: subFiles
            };
          })
          .filter(Boolean),
        files: [
          {
            id: "ep:practice-all",
            folderPath: ["epidemiology"],
            name: "RACM303_คลัง_Self-Quiz_&_Rapid_Review_ระบาดวิทยาและชีวสถิติ_EP1-EP9_RAGE301.app",
            title: "Self-Quiz · บัตรคำศัพท์ · ตาราง Rapid Review ครบ EP1–EP9 และ RAGE 301",
            sub: "ฝึกทำโจทย์คำนวณและแปลผลพร้อมลิงก์ชี้พิกัดหัวข้อในเอกสารคำสอนครบทั้ง 10 บท",
            meta: "EP1–EP9 + RAGE 301",
            badge: "③ เปิด Self-Quiz",
            icoCls: "is-quiz",
            icoTxt: "🧠",
            onOpen: openFileAction(() => {
              if (api && api.openPractice) api.openPractice("EP8", "qa");
            })
          },
          {
            id: "ep:all",
            folderPath: ["epidemiology"],
            name: "RACM303_ระบาดวิทยา_ตารางคาบเรียน_EP1-EP9_&_Ex1-6.app",
            title: "ตารางเรียนและรายละเอียดคาบ EP1–EP9 และแบบฝึกหัด Exercise 1–6",
            sub: "เช็กหัวข้อเรียน อาจารย์ผู้สอน วันเวลา และลิงก์เอกสารประกอบทุกคาบ",
            meta: "EP1–EP9 · Ex 1–6",
            badge: "📊 เปิดตาราง EP",
            icoCls: "is-manual",
            icoTxt: "📊",
            onOpen: openFileAction(() => {
              if (api && api.openEpidemiology) api.openEpidemiology("sessions");
              else navigateTvTab("epidemiology");
            })
          },
          {
            id: "ep:zoom-spss",
            folderPath: ["epidemiology"],
            name: "RACM303_ห้องเรียนออนไลน์_Zoom_&_คู่มือโปรแกรม_SPSS.link",
            title: "ลิงก์ห้องเรียน Zoom ระบาดวิทยาและชุดข้อมูลฝึกปฏิบัติ SPSS",
            sub: "ทางลัดเข้าห้องเรียนออนไลน์และไฟล์เตรียมฝึกวิเคราะห์ข้อมูล",
            meta: "Zoom · SPSS",
            badge: "🎥 เปิด Zoom & SPSS",
            icoCls: "is-gdoc",
            icoTxt: "💻",
            onOpen: openFileAction(() => {
              if (api && api.openEpidemiology) api.openEpidemiology("spss");
              else navigateTvTab("epidemiology");
            })
          },
          {
            id: "ep:exam-4a",
            folderPath: ["epidemiology"],
            name: "RACM303_สัดส่วนข้อสอบ_EP_&_แบบฟอร์มนำเสนอภาคสนาม_4A.app",
            title: "ผังสัดส่วนการออกข้อสอบระบาดวิทยา (100%) และแบบฟอร์ม 4A",
            sub: "รายละเอียดโครงสร้างข้อสอบ EP1–EP9 และแนวทางจัดทำรายงาน/นำเสนอฟอร์ม 4A",
            meta: "สอบ EP · ฟอร์ม 4A",
            badge: "📋 เปิดดูเกณฑ์",
            icoCls: "is-quiz",
            icoTxt: "📋",
            onOpen: openFileAction(() => {
              if (api && api.openEpidemiology) api.openEpidemiology("exam-spec");
              else navigateTvTab("epidemiology");
            })
          }
        ]
      },
      "survey-design": {
        id: "survey-design",
        code: "03B_การออกแบบ_Study_Design_for_Health_Survey",
        title: "เส้นทางการวิจัย 5 ขั้น · Decision Tree 15 เส้นทาง (สูตร 1–13 + Pilot + คุณภาพ) · การสุ่ม 8 วิธี · แผนผังสถิติ Stata/SPSS & ตัวกวน · กับดัก 18 ข้อ & ฟอร์ม 4A",
        meta: "5 ขั้นตอน · 15 กิ่งสูตร · สุ่ม 8 วิธี · สถิติ Stata/SPSS",
        tags: ["🧭 เส้นทางวิจัย 5 ขั้น", "🧮 Decision Tree 15 กิ่ง", "🎯 การสุ่ม 8 วิธี & DE", "📊 ผังสถิติ Stata/SPSS", "📋 กับดัก 18 ข้อ & ฟอร์ม 4A"],
        files: [
          {
            id: "hsd:all",
            folderPath: ["survey-design"],
            name: "00_RACM303_Five_Stage_Research_Pathway_&_Survey_Design_Studio.app",
            title: "ภาพรวมเส้นทางการวิจัย 5 ขั้น และการตรวจความสอดคล้องย้อนกลับ (Alignment Check)",
            sub: "ระบุปัญหา (เกณฑ์ 7 ข้อ) → คำถาม PICO/FINER/DAG → Decision Tree 15 กิ่ง → สุ่ม 8 วิธี & การวัด → ผังสถิติ Stata/SPSS & ตัวกวน",
            meta: "ครบทั้ง 5 ขั้นตอน + 3 แผนผัง",
            badge: "🧭 เปิด Studio เต็มรูปแบบ",
            icoCls: "is-quiz",
            icoTxt: "🧭",
            onOpen: openFileAction(() => {
              if (api && api.openSurveyDesign) api.openSurveyDesign("all");
              else navigateTvTab("survey-design");
            })
          },
          {
            id: "hsd:prob",
            folderPath: ["survey-design"],
            name: "01_Stage_1-2_Problem_Identification_(7_Criteria)_&_PICO_FINER_DAG.app",
            title: "ขั้นที่ 1–2: ระบุปัญหาวิจัย (เกณฑ์ประเมิน 7 ข้อ) · ตั้งคำถาม PICO/PECO · FINER · สมมติฐาน H₀ & แผนภาพเหตุผล (DAG)",
            sub: "แยกหัวข้อออกจากปัญหา · กรวยช่องว่างความรู้ 3 ช่วง · เครื่องมือให้คะแนนหัวข้อวิจัย 1–3 คะแนน",
            meta: "ขั้นที่ 1–2",
            badge: "💡 เปิดขั้นที่ 1–2",
            icoCls: "is-gdoc",
            icoTxt: "💡",
            onOpen: openFileAction(() => {
              if (api && api.openSurveyDesign) api.openSurveyDesign("problem-question");
              else navigateTvTab("survey-design");
            })
          },
          {
            id: "hsd:tree",
            folderPath: ["survey-design"],
            name: "02_Stage_3-4A_Decision_Tree_&_Live_Sample_Size_Calculator_(15_Pathways).app",
            title: "ขั้นที่ 3–4A: 6 คำถามเลือก Study Design · ตัวชี้วัด PR/RR/IRR/HR/OR · เครื่องคำนวณสดครบ 15 กิ่ง (สูตร 1–13 + Pilot + เชิงคุณภาพ)",
            sub: "ครอบคลุม RCT ไม่ด้อยกว่า, Cluster RCT, Time-to-Event, Diagnostic (Buderer), Prediction (Riley), Pilot กฎ 12 คน และ Saturation",
            meta: "15 เส้นทาง · 6 คำถาม",
            badge: "🧮 เปิดเครื่องคำนวณ n",
            icoCls: "is-pptx",
            icoTxt: "🧮",
            onOpen: openFileAction(() => {
              if (api && api.openSurveyDesign) api.openSurveyDesign("decision-tree");
              else navigateTvTab("survey-design");
            })
          },
          {
            id: "hsd:sampling",
            folderPath: ["survey-design"],
            name: "03_Stage_4B_8_Sampling_Techniques_&_Measurement_COSMIN_Bias.app",
            title: "ขั้นที่ 4B: เกณฑ์คัดเข้า–คัดออก · วิธีสุ่มตัวอย่างครบ 8 วิธี (รวม Snowball/RDS & กฎ PSU) · คุณภาพเครื่องมือ (COSMIN/ICC) & อคติ 3 ชนิด",
            sub: "เปรียบเทียบ Probability 5 วิธี & Non-probability 3 วิธี พร้อมความต่าง Random sampling vs Randomisation",
            meta: "สุ่ม 8 วิธี · การวัด & อคติ",
            badge: "🎯 เปิดผังการสุ่ม & การวัด",
            icoCls: "is-gdoc",
            icoTxt: "🎯",
            onOpen: openFileAction(() => {
              if (api && api.openSurveyDesign) api.openSurveyDesign("sampling");
              else navigateTvTab("survey-design");
            })
          },
          {
            id: "hsd:analysis",
            folderPath: ["survey-design"],
            name: "04_Stage_5_Statistical_Decision_Tree_(Stata_&_SPSS)_Confounding_&_EQUATOR.app",
            title: "ขั้นที่ 5: แผนผังเลือกสถิติ (Stata & SPSS) · 7 กรณีศึกษาชุดข้อมูลจริง · ตัวแปรกวน OC–MI · ถดถอย & แนวทางรายงานสากล (EQUATOR)",
            sub: "ตรวจการกระจาย · p-value vs 95% CI · Modified Poisson สำหรับ PR · GEE/Mixed · CONSORT 2025 / STROBE / STARD / TRIPOD+AI / COREQ",
            meta: "Stata & SPSS · 7 ชุดข้อมูล",
            badge: "📊 เปิดผังเลือกสถิติ",
            icoCls: "is-pptx",
            icoTxt: "📊",
            onOpen: openFileAction(() => {
              if (api && api.openSurveyDesign) api.openSurveyDesign("analysis");
              else navigateTvTab("survey-design");
            })
          },
          {
            id: "hsd:blueprint",
            folderPath: ["survey-design"],
            name: "05_Common_Pitfalls_(18)_Interactive_Exercises_Templates_&_Form_4A.app",
            title: "แม่แบบ Dummy Tables · ข้อผิดพลาดที่พบบ่อย 18 ข้อ · แบบฝึกหัดครบ 5 ขั้น · ประโยคต้นแบบโครงร่าง & เช็กลิสต์ฟอร์ม 4A",
            sub: "ฝึกเดินครบ 5 ขั้นพร้อมเฉลยรายข้อ คัดลอกย่อหน้าต้นแบบขนาดตัวอย่าง/การวิเคราะห์ และคลังเอกสารอ้างอิง DOI",
            meta: "กับดัก 18 ข้อ · แบบฝึกหัด 1–2",
            badge: "📋 เปิดแบบฝึกหัด & แม่แบบ",
            icoCls: "is-manual",
            icoTxt: "📋",
            onOpen: openFileAction(() => {
              if (api && api.openSurveyDesign) api.openSurveyDesign("blueprint");
              else navigateTvTab("survey-design");
            })
          }
        ]
      },
      fieldwork: {
        id: "fieldwork",
        code: "04_กลุ่มเรียนและพื้นที่ภาคสนาม (9 แห่ง)",
        title: "9 โรงพยาบาลชุมชนภาคสนาม · อาจารย์ที่ปรึกษา · แผนที่ · ผังกลุ่ม Discussion 6 กลุ่ม (169 คน)",
        meta: "9 พื้นที่ภาคสนาม · 6 กลุ่มอภิปราย",
        tags: ["🏥 9 โรงพยาบาลภาคสนาม", "👥 6 กลุ่ม (169 คน)", "🗺️ แผนที่ 3D"],
        files: [
          {
            id: "fw:map",
            folderPath: ["fieldwork"],
            name: "RACM303_แผนที่และข้อมูล_9_พื้นที่ภาคสนาม_(โรงพยาบาลชุมชน).app",
            title: "แผนที่ 3D และข้อมูลโรงพยาบาลภาคสนามครบทั้ง 9 แห่ง",
            sub: "วันเดินทาง ที่พัก อาจารย์ที่ปรึกษา ผู้ประสานงาน และรายชื่อนักศึกษาประจำพื้นที่",
            meta: "9 พื้นที่ภาคสนาม",
            badge: "🗺️ เปิดแผนที่ภาคสนาม",
            icoCls: "is-quiz",
            icoTxt: "🏥",
            onOpen: openFileAction(() => navigateTvTab("fieldwork"))
          },
          {
            id: "fw:disc",
            folderPath: ["fieldwork"],
            name: "RACM303_ผังกลุ่ม_Discussion_6_กลุ่ม_&_รายชื่อนักศึกษา_169_คน.app",
            title: "ผังกลุ่มอภิปราย 6 กลุ่ม · ห้องเรียน · อาจารย์ประจำกลุ่มแต่ละคาบ",
            sub: "ตรวจสอบรายชื่อสมาชิกและตารางหมุนเวียนห้องเรียนกลุ่ม 1–6",
            meta: "6 กลุ่ม · 169 คน",
            badge: "👥 เปิดผังกลุ่ม",
            icoCls: "is-gdoc",
            icoTxt: "👥",
            onOpen: openFileAction(() => navigateTvTab("discussion"))
          },
          ...sites.map((s) => ({
            id: `fw:site:${s.id}`,
            folderPath: ["fieldwork"],
            name: `พื้นที่_${s.id}_${s.shortName}_(${s.province}).site`,
            title: `โรงพยาบาลภาคสนามพื้นที่ ${s.id}: ${s.shortName} (${s.province})`,
            sub: `อาจารย์ที่ปรึกษา: ${s.advisor || "-"} · นักศึกษา ${s.count || ""} คน`,
            meta: s.travelDate || s.province,
            badge: "🏥 เปิดข้อมูลพื้นที่",
            icoCls: "is-manual",
            icoTxt: String(s.id),
            onOpen: openFileAction(() => {
              if (api && api.openFieldworkSite) api.openFieldworkSite(s.shortName);
              else navigateTvTab("fieldwork");
            })
          }))
        ]
      },
      manuals: {
        id: "manuals",
        code: "05_คู่มือรายวิชาและเอกสารอ้างอิง",
        title: ROLE === "faculty" ? "คู่มือรายวิชา 2569 (17 บท) · เฉลยรวม Discussion Teacher Answer Key" : "คู่มือการจัดการเรียนการสอน RACM 303 ปีการศึกษา 2569 (17 บท)",
        meta: ROLE === "faculty" ? "คู่มือวิชา 17 บท + เฉลยรวม Discussion" : "คู่มือรายวิชา 17 บท",
        tags: ["📘 คู่มือ 17 บท", "⬇ PDF / Word", ...(ROLE === "faculty" ? ["📕 เฉลย Discussion รวม"] : [])],
        files: [
          {
            id: "man:orient-slides",
            folderPath: ["manuals"],
            name: "00_RACM303_2569_Orientation_Slides_(ปฐมนิเทศรายวิชา_16x9).pptx",
            title: "Slide ปฐมนิเทศรายวิชา RACM 303 (Objectives, Learning Experience & 5-Competency Evaluation)",
            sub: "สไลด์ปฐมนิเทศ 14 หน้า (16:9) พร้อมตารางการวัดผลสัมฤทธิ์ 5 สมรรถนะ (Formative & Summative)",
            meta: "15 สไลด์ · 16:9",
            badge: "▶ เปิดสไลด์ปฐมนิเทศ",
            icoCls: "is-pptx",
            icoTxt: "P",
            pdfHref: "exports/pdf/RACM303_2569_Orientation_Slides.pdf?v=20261221phc7",
            onOpen: () => {
              if (window.RACM_ORIENTATION_DECK) window.RACM_ORIENTATION_DECK.open(0);
            }
          },
          {
            id: "man:st1-slides",
            folderPath: ["manuals"],
            name: "01_RACM303_2569_ST1_Slides_(คิดเชิงระบบ_16x9).pptx",
            title: "Slide คาบ ST1: Systems & Systems Thinking (Warped Juggle, CLD, Archetypes, Iceberg, CAS & En-ROADS)",
            sub: "สไลด์คาบ ST1 54 หน้า Interactive (16:9) พร้อม Live Concept Check 6 ข้อ และดาวน์โหลด .pptx / PDF",
            meta: "54 สไลด์ · 16:9",
            badge: "▶ เปิดสไลด์ ST1",
            icoCls: "is-pptx",
            icoTxt: "P",
            pdfHref: "exports/pdf/RACM303_2569_ST1_Slides.pdf",
            onOpen: () => {
              if (window.RACM_ST1_DECK) window.RACM_ST1_DECK.open(0);
            }
          },
          {
            id: "man:global-panel-slides",
            folderPath: ["manuals"],
            name: "02_RACM303_2569_GLOBAL_Panel_Screensaver_Slides_(บทบาทแพทย์และเส้นทางอาชีพ_16x9).pptx",
            title: "Slide เวทีเสวนา GLOBAL: บทบาทแพทย์และเส้นทางอาชีพ (21 สไลด์ · Apple TV / Netflix Screensaver)",
            sub: "วันพุธที่ 25 พ.ย. 2569 (13.30–17.00 น. · ห้อง 2C2-03) — นพ.ทักษพล, นพ.วิรุฬ, ศ.เกียรติคุณ พญ.สุวรรณา",
            meta: "21 สไลด์ · Screensaver",
            badge: "🎬 เปิดสไลด์เสวนา",
            icoCls: "is-pptx",
            icoTxt: "🎬",
            onOpen: () => {
              if (window.RACM_PANEL_DECK) window.RACM_PANEL_DECK.open("w1-d1-global", 0);
            }
          },
          {
            id: "man:hs2-slides",
            folderPath: ["manuals"],
            name: "03_RACM303_2569_HS2_Slides_(โครงสร้างระบบสุขภาพและรูปแบบการดูแล_16x9).pptx",
            title: "Slide คาบ HS2: Structure of Health Systems & Models of Care (WHR 2000, 6 Building Blocks, SAP 2568 & 7 Models of Care)",
            sub: "สไลด์คาบ HS2 28 หน้า Interactive (16:9) พร้อม Live Concept Check 6 ข้อ และดาวน์โหลด .pptx / PDF",
            meta: "94 สไลด์ · 16:9",
            badge: "▶ เปิดสไลด์ HS2",
            icoCls: "is-pptx",
            icoTxt: "P",
            pdfHref: "exports/pdf/RACM303_2569_HS2_Slides.pdf",
            onOpen: () => {
              if (window.RACM_HS2_DECK) window.RACM_HS2_DECK.open(0);
            }
          },
          ...(equity ? [equityFile("man:equity-panel-slides", ["manuals"])] : []),
          ...(policy ? [policyFile("man:policy-panel-slides", ["manuals"])] : []),
          {
            id: "man:course",
            folderPath: ["manuals"],
            name: "คู่มือการจัดการเรียนการสอน_RACM303_2569_(17_บท).gdoc",
            title: "คู่มือรายวิชา RACM 303 ปีการศึกษา 2569 ฉบับสมบูรณ์ (17 บท)",
            sub: "อ่านบนเว็บพร้อมสารบัญ ค้นหาคำสำคัญ และดาวน์โหลด PDF / Word",
            meta: "17 บทครบถ้วน",
            badge: "📘 เปิดอ่านคู่มือ",
            icoCls: "is-manual",
            icoTxt: "📘",
            onOpen: openFileAction(() => navigateTvTab("manual"))
          },
          ...(ROLE === "faculty"
            ? [
                {
                  id: "man:fac-print-master",
                  folderPath: ["manuals"],
                  name: "01_เอกสารสำหรับอาจารย์_RACM303_2569_Print-out_(ครบ_6_หมวด_&_9_แฟ้มพื้นที่).pdf",
                  title: "เอกสารสำหรับอาจารย์ — รายวิชา RACM 303 ปีการศึกษา 2569 (Print-out PDF · ครบ 6 หมวด & 9 แฟ้ม อ.ที่ปรึกษา)",
                  sub: "1.\u00a0รูป นศพ. 9 พื้นที่ · 2.\u00a0รูป Discussion 6 กลุ่ม · 3.\u00a0ฟอร์ม 1A (GRS) · 4.\u00a0ฟอร์ม 2A · 5.\u00a0ฟอร์ม 3A · 6.\u00a0ฟอร์ม 4A",
                  meta: "24 หน้า / 58 หน้า · A4",
                  badge: "🖨️ เปิดชุด Print-out",
                  icoCls: "is-faculty",
                  icoTxt: "🖨️",
                  pdfHref: "exports/pdf/RACM303_2569_Faculty_Documents_Master.pdf?v=20261221phc7",
                  onOpen: openFileAction(() => {
                    if (api && api.openFacultyPrintoutHub) api.openFacultyPrintoutHub();
                    else navigateTvTab("manual");
                  })
                },
                {
                  id: "man:faculty",
                  folderPath: ["manuals"],
                  name: "RACM303_เฉลยรวม_Discussion_Teacher_Key_HS1-HS6.gdoc",
                  title: "เฉลยและคู่มือนำอภิปราย Discussion ระบบสุขภาพ HS1–HS6 (เฉพาะคณาจารย์)",
                  sub: "แผนนำอภิปรายกลุ่มย่อย เฉลยครบ 12 กรณีศึกษา และเอกสารอ้างอิงสำหรับคณาจารย์",
                  meta: "Faculty Member Portal",
                  badge: "📕 เปิดเฉลยรวม",
                  icoCls: "is-faculty",
                  icoTxt: "📕",
                  onOpen: openFileAction(() => navigateTvTab("faculty-docs"))
                }
              ]
            : [])
        ]
      },
      admin: {
        id: "admin",
        code: ROLE === "faculty" ? "06_รับงาน_อนุมัติใบลา_และตรวจตาราง" : "06_ส่งงาน_ยื่นใบลา_และ E-learning",
        title: ROLE === "faculty" ? "ระบบรับงาน SRN · อนุมัติใบลานักศึกษา · ตรวจซิงค์ตารางสอน 6 จุด" : "ส่งงาน SRN 1–2 · เช็กหน้า PDF · ยื่นใบลากิจ/ลาป่วยออนไลน์",
        meta: "RAMED E-learning · ระบบใบลาออนไลน์",
        tags: ["📤 ส่งงาน SRN", "📝 ใบลาออนไลน์", ...(ROLE === "faculty" ? ["✅ ตรวจตาราง 6 จุด"] : ["🔗 E-learning"])],
        files: [
          {
            id: "adm:sub",
            folderPath: ["admin"],
            name: ROLE === "faculty" ? "RACM303_ระบบรับงาน_SRN_และ_E-learning.app" : "RACM303_ระบบส่งงาน_SRN_1-2_&_ตรวจหน้า_PDF.app",
            title: ROLE === "faculty" ? "ระบบรับงานและตรวจเช็กการส่งงาน SRN 1–2 (RAMED)" : "เช็กลิสต์ส่งงาน SRN 1–2 ตรวจจำนวนหน้า PDF และลิงก์ RAMED",
            sub: "ตรวจสอบกำหนดส่งชิ้นงานทั้งหมดในรายวิชา RACM 303",
            meta: "4 ชิ้นงานหลัก",
            badge: "📤 เปิดระบบส่งงาน",
            icoCls: "is-gdoc",
            icoTxt: "📤",
            onOpen: openFileAction(() => navigateTvTab("submissions"))
          },
          {
            id: "adm:leave",
            folderPath: ["admin"],
            name: ROLE === "faculty" ? "RACM303_ระบบอนุมัติใบลานักศึกษาออนไลน์.app" : "RACM303_ระบบยื่นใบลากิจ_ลาป่วยออนไลน์.app",
            title: ROLE === "faculty" ? "ตรวจสอบและลงนามอนุมัติใบลานักศึกษาออนไลน์" : "กรอกและลงนามใบลากิจ / ลาป่วยออนไลน์ พร้อมส่ง PDF",
            sub: "บันทึกและติดตามสถานะใบลาออนไลน์ได้ทันที",
            meta: "e-Sign Leave Form",
            badge: "📝 เปิดระบบใบลา",
            icoCls: "is-pptx",
            icoTxt: "📝",
            onOpen: openFileAction(() => navigateTvTab("leave"))
          },
          ...(ROLE === "faculty"
            ? [
                {
                  id: "adm:audit",
                  folderPath: ["admin"],
                  name: "RACM303_ตรวจตารางและซิงค์ข้อมูล_(6_จุด).app",
                  title: "เครื่องมือตรวจสอบความถูกต้องของตารางสอนและการซิงค์ข้อมูล",
                  sub: "เช็กความสอดคล้อง 6 จุดระหว่างปฏิทิน กลุ่มอภิปราย และภาคสนาม",
                  meta: "Audit 6 จุด",
                  badge: "✅ เปิดหน้าตรวจ",
                  icoCls: "is-quiz",
                  icoTxt: "✅",
                  onOpen: openFileAction(() => navigateTvTab("audit"))
                }
              ]
            : [])
        ]
      }
    };

    return { folders, order: ["schedule", "health-systems", "epidemiology", "survey-design", "fieldwork", "manuals", "admin"] };
  }

  function renderFullCourseDriveExplorer() {
    const panel = $("portalDriveExplorerPanel");
    if (!panel || !driveBrowserActive) return;

    const catalog = getFullCourseDriveCatalog();
    const { folders, order } = catalog;
    const isGrid = driveLayout !== "list";
    const q = (driveSearchQuery || "").trim().toLocaleLowerCase("th");
    const rootKey = drivePath[0] || "";
    const subKey = drivePath[1] || "";

    panel.replaceChildren();

    // Top Dual-View Mode Banner
    const modeBanner = document.createElement("div");
    modeBanner.className = "portal-drive-mode-banner";
    modeBanner.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;min-width:0">
        <div class="portal-drive-mode-copy">
          <strong>📁 ${esc(t("มุมมอง Google Drive (File Explorer) — รายวิชา RACM 303 ปีการศึกษา 2569", "Google Drive File Explorer View — RACM 303 (2569)"))}</strong>
          <span>${esc(t("เปิดดูทุกโฟลเดอร์ของทั้งรายวิชาแบบ File Explorer จริง (ตารางเรียน · ระบบสุขภาพ HS1–HS6 · ระบาดวิทยา · การออกแบบ Health Survey · ภาคสนาม · คู่มือ · ส่งงาน) และสลับกลับโหมดเรียนได้ตลอดเวลา", "Browse every course folder like a real Google Drive File Explorer, or switch back to Study View anytime."))}</span>
        </div>
      </div>
      <button type="button" class="portal-drive-switch-tv-btn" id="portalDriveBackToTvBtn">📚 <span>${esc(t("สลับเป็นโหมดเรียน", "Switch to Study View"))}</span></button>
    `;
    panel.appendChild(modeBanner);
    $("portalDriveBackToTvBtn").addEventListener("click", () => setPortalViewMode("tv"));

    // Main Google Drive Shell
    const shell = document.createElement("div");
    shell.className = "gdrive-explorer-shell";

    // Topbar
    const topBar = document.createElement("div");
    topBar.className = "gdrive-topbar";
    topBar.innerHTML = `
      <div style="display:contents"></div>
      <div class="gdrive-brand">
        ${COURSE_DRIVE_TRIANGLE_SVG}
        <span class="gdrive-brand-title">${esc(t("Google Drive · RACM 303 (2569)", "Google Drive · RACM 303 (2569)"))}</span>
      </div>
      <div class="gdrive-search-pill">
        <svg class="gdrive-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        <input type="search" class="gdrive-search-input" id="courseDriveSearchInput" placeholder="${esc(t("ค้นหาไฟล์และโฟลเดอร์ทั้งรายวิชา RACM 303 — HS1–HS6, EP1–EP9, Sample Size, Health Survey, ภาคสนาม…", "Search all RACM 303 folders & files…"))}" value="${esc(driveSearchQuery)}">
        <button type="button" class="gdrive-search-clear" id="courseDriveSearchClear" ${driveSearchQuery ? "" : "hidden"}>✕</button>
      </div>
      <div class="gdrive-top-actions">
        <button type="button" class="gdrive-top-action-btn" id="courseDriveGoHsBtn">📁 โฟลเดอร์ HS1–HS6</button>
      </div>
    `;
    shell.appendChild(topBar);

    const body = document.createElement("div");
    body.className = "gdrive-body";

    // Left Sidebar Tree (Real File Explorer!)
    const sidebar = document.createElement("aside");
    sidebar.className = "gdrive-sidebar";
    sidebar.setAttribute("aria-label", "โครงสร้างโฟลเดอร์ Google Drive ทั้งรายวิชา");

    const fab = document.createElement("button");
    fab.type = "button";
    fab.className = "gdrive-fab-btn";
    fab.innerHTML =
      `<span class="gdrive-fab-plus"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v8" stroke="#ea4335" stroke-width="2.8" stroke-linecap="round"/><path d="M12 12h8" stroke="#4285f4" stroke-width="2.8" stroke-linecap="round"/><path d="M12 12v8" stroke="#34a853" stroke-width="2.8" stroke-linecap="round"/><path d="M4 12h8" stroke="#fbbc05" stroke-width="2.8" stroke-linecap="round"/></svg></span>` +
      `<span>${drivePath.length ? "↑ หน้าหลักไดรฟ์ (RACM 303)" : "📁 เปิดโฟลเดอร์ HS1–HS6"}</span>`;
    fab.addEventListener("click", () => {
      if (drivePath.length) openCourseDriveAtPath([]);
      else openCourseDriveAtPath(["health-systems"]);
    });
    sidebar.appendChild(fab);

    const navList = document.createElement("div");
    navList.className = "gdrive-nav-list";

    const addSideItem = (label, count, isAct, onClick, isTree, iconStr) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `gdrive-nav-item${isTree ? " is-tree-folder" : ""}${isAct ? " is-active" : ""}`;
      b.innerHTML = `<span class="gdrive-nav-left"><span>${iconStr}</span><span class="gdrive-tree-sub">${esc(label)}</span></span>${count !== "" ? `<span class="gdrive-nav-count">${esc(count)}</span>` : ""}`;
      b.addEventListener("click", onClick);
      navList.appendChild(b);
    };

    addSideItem("ไดรฟ์รายวิชา RACM 303", order.length, !rootKey, () => openCourseDriveAtPath([]), false, "🏠");

    const treeLbl = document.createElement("div");
    treeLbl.className = "gdrive-sidebar-section-label";
    treeLbl.textContent = `โฟลเดอร์หลัก (${order.length} หมวด)`;
    navList.appendChild(treeLbl);

    order.forEach((fKey) => {
      const f = folders[fKey];
      const isActFolder = rootKey === fKey && !subKey;
      const cnt = f.subfolders ? f.subfolders.length + f.files.length : f.files.length;
      addSideItem(f.code, cnt, isActFolder, () => openCourseDriveAtPath([fKey]), false, isActFolder ? "📂" : "📁");

      if (fKey === "health-systems" && f.subfolders) {
        f.subfolders.forEach((sf) => {
          const isSubAct = rootKey === "health-systems" && subKey === sf.id;
          addSideItem(`${sf.code} · ${sf.title}`, sf.files.length, isSubAct, () => openCourseDriveAtPath(["health-systems", sf.id]), true, isSubAct ? "📂" : "📁");
        });
      }
    });

    sidebar.appendChild(navList);

    const storageBox = document.createElement("div");
    storageBox.className = "gdrive-storage-box";
    storageBox.innerHTML =
      `<div class="gdrive-storage-head">☁️ <span>Google Drive · RACM 303</span></div>` +
      `<div class="gdrive-storage-track"><div class="gdrive-storage-fill" style="width:100%"></div></div>` +
      `<div class="gdrive-storage-caption">จัดเก็บไฟล์ครบทั้ง <strong>${order.length} หมวดรายวิชา</strong> (รวมโฟลเดอร์ <strong>HS1–HS6</strong>) สลับกลับ <strong>📚 โหมดเรียน</strong> ได้ทุกเมื่อ</div>`;
    sidebar.appendChild(storageBox);

    // Right Canvas
    const canvas = document.createElement("div");
    canvas.className = "gdrive-canvas";

    // Breadcrumb & View Switcher Bar
    const crumbBar = document.createElement("div");
    crumbBar.className = "gdrive-breadcrumb-bar";
    const crumbs = document.createElement("div");
    crumbs.className = "gdrive-breadcrumbs";

    const mkCrumbBtn = (label, path) => {
      const cb = document.createElement("button");
      cb.type = "button";
      cb.className = "gdrive-crumb";
      cb.textContent = label;
      cb.addEventListener("click", () => openCourseDriveAtPath(path));
      return cb;
    };
    const mkSep = () => {
      const sp = document.createElement("span");
      sp.className = "gdrive-crumb-sep";
      sp.textContent = "›";
      return sp;
    };
    const mkCur = (label) => {
      const sp = document.createElement("span");
      sp.className = "gdrive-crumb-current";
      sp.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="#f59e0b" aria-hidden="true"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg><span>${esc(label)}</span>`;
      return sp;
    };

    crumbs.appendChild(mkCrumbBtn("ไดรฟ์ที่แชร์", []));
    crumbs.appendChild(mkSep());
    if (!rootKey) {
      crumbs.appendChild(mkCur("RACM 303 (ปีการศึกษา 2569)"));
    } else {
      crumbs.appendChild(mkCrumbBtn("RACM 303 (2569)", []));
      crumbs.appendChild(mkSep());
      const curRoot = folders[rootKey];
      if (!subKey) {
        crumbs.appendChild(mkCur(curRoot ? curRoot.code : rootKey));
      } else {
        crumbs.appendChild(mkCrumbBtn(curRoot ? curRoot.code : rootKey, [rootKey]));
        crumbs.appendChild(mkSep());
        const sf = curRoot && curRoot.subfolders ? curRoot.subfolders.find((x) => x.id === subKey) : null;
        crumbs.appendChild(mkCur(sf ? `${sf.code}: ${sf.title}` : subKey));
      }
    }

    const tbRight = document.createElement("div");
    tbRight.className = "gdrive-toolbar-right";
    const viewToggle = document.createElement("div");
    viewToggle.className = "gdrive-view-toggle";
    const listBtn = document.createElement("button");
    listBtn.type = "button";
    listBtn.className = `gdrive-vmode-btn${!isGrid ? " is-active" : ""}`;
    listBtn.textContent = `${!isGrid ? "✓ " : ""}☰ รายการ`;
    listBtn.addEventListener("click", () => {
      driveLayout = "list";
      try { localStorage.setItem("racm303_course_drive_layout", "list"); } catch (_) {}
      renderFullCourseDriveExplorer();
    });
    const gridBtn = document.createElement("button");
    gridBtn.type = "button";
    gridBtn.className = `gdrive-vmode-btn${isGrid ? " is-active" : ""}`;
    gridBtn.textContent = `${isGrid ? "✓ " : ""}⊞ ตารางการ์ด`;
    gridBtn.addEventListener("click", () => {
      driveLayout = "grid";
      try { localStorage.setItem("racm303_course_drive_layout", "grid"); } catch (_) {}
      renderFullCourseDriveExplorer();
    });
    viewToggle.append(listBtn, gridBtn);
    tbRight.appendChild(viewToggle);
    crumbBar.append(crumbs, tbRight);
    canvas.appendChild(crumbBar);

    const renderFilesSection = (fileList, headingText) => {
      if (!fileList.length) return;
      const sh = document.createElement("div");
      sh.className = "gdrive-section-head";
      sh.innerHTML = `<span class="gdrive-section-label">${esc(headingText)}</span>`;
      canvas.appendChild(sh);

      if (isGrid) {
        const grid = document.createElement("div");
        grid.className = "gdrive-files-grid";
        fileList.forEach((f) => {
          const card = document.createElement("div");
          card.className = `gdrive-file-card${f.isPending ? " is-pending-upload" : ""}`;
          card.tabIndex = 0;
          card.setAttribute("role", "button");
          card.setAttribute("aria-label", `เปิด ${f.name}`);

          const dlHtml =
            f.pptxHref
              ? `<div class="gdrive-card-quick-acts">${f.pdfHref ? `<a class="gdrive-icon-act-btn is-mini-badge" href="${esc(f.pdfHref)}" data-bypass-pdf-preview="1" download>PDF</a>` : ""}<a class="gdrive-icon-act-btn is-mini-badge" href="${esc(f.pptxHref)}" download>PPTX</a></div>`
              : f.pdfHref && f.docxHref
              ? `<div class="gdrive-card-quick-acts"><a class="gdrive-icon-act-btn is-mini-badge" href="${esc(f.pdfHref)}" download>PDF</a><a class="gdrive-icon-act-btn is-mini-badge" href="${esc(f.docxHref)}" download>W</a></div>`
              : f.pdfHref || f.downloadHref
              ? `<div class="gdrive-card-quick-acts"><a class="gdrive-icon-act-btn is-mini-badge" href="${esc(f.pdfHref || f.downloadHref)}" data-bypass-pdf-preview="1" download="${esc(f.downloadName || "")}">PDF</a></div>`
              : "";

          card.innerHTML =
            `<div class="gdrive-card-head">` +
            `<span class="gdrive-filetype-ico ${esc(f.icoCls || "is-gdoc")}">${esc(f.icoTxt || "≡")}</span>` +
            `<span class="gdrive-card-filename">${esc(f.name)}</span>` +
            dlHtml +
            `</div>` +
            `<div class="gd-mini-pane" style="min-height:86px;justify-content:center;gap:4px">` +
            `<div class="gd-doc-title" style="font-size:12.6px">${esc(f.title)}</div>` +
            `<div class="gd-doc-sub">${esc(f.sub)}</div>` +
            `</div>` +
            `<div class="gdrive-card-foot">` +
            `<span class="gdrive-card-date">${esc(f.meta || "")}</span>` +
            `<span class="gdrive-status-chip ${f.isPending ? "is-pending" : "is-open-now"}">${esc(f.badge || "เปิดไฟล์ →")}</span>` +
            `</div>`;

          card.querySelectorAll("a[download]").forEach((a) => a.addEventListener("click", (ev) => ev.stopPropagation()));
          card.addEventListener("click", f.onOpen);
          card.addEventListener("keydown", (ev) => {
            if (ev.target.closest("a[download]")) return;
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              f.onOpen();
            }
          });
          grid.appendChild(card);
        });
        canvas.appendChild(grid);
      } else {
        const listWrap = document.createElement("div");
        listWrap.className = "gdrive-list-wrap";
        const tbl = document.createElement("table");
        tbl.className = "gdrive-list-table";
        tbl.innerHTML = `<thead><tr><th>ชื่อไฟล์ (Name)</th><th>รายละเอียด / สถานะ</th><th>ข้อมูลเพิ่มเติม</th><th>การดำเนินการ</th></tr></thead>`;
        const tb = document.createElement("tbody");
        fileList.forEach((f) => {
          const trEl = document.createElement("tr");
          trEl.className = "gdrive-list-row";
          trEl.tabIndex = 0;
          trEl.innerHTML =
            `<td><div class="gdrive-list-name-cell"><span class="gdrive-filetype-ico ${esc(f.icoCls || "is-gdoc")}">${esc(f.icoTxt || "≡")}</span><div class="gdrive-list-name-copy"><span class="gdrive-list-fname">${esc(f.name)}</span><span class="gdrive-list-fsub">${esc(f.title)}</span></div></div></td>` +
            `<td><span class="gdrive-status-chip ${f.isPending ? "is-pending" : "is-open-now"}">${esc(f.badge || "เปิดไฟล์")}</span></td>` +
            `<td>${esc(f.meta || "")}</td>` +
            `<td><div class="gdrive-list-actions"><button type="button" class="gdrive-row-open-btn">เปิดไฟล์ →</button>${
              f.pdfHref || f.downloadHref
                ? `<a class="gdrive-row-sec-btn" href="${esc(f.pdfHref || f.downloadHref)}" ${f.downloadHref || f.pptxHref ? 'data-bypass-pdf-preview="1"' : ""} download="${esc(f.downloadName || "")}" style="text-decoration:none">⬇ PDF</a>`
                : ""
            }${
              f.pptxHref ? `<a class="gdrive-row-sec-btn" href="${esc(f.pptxHref)}" download>⬇ PPTX</a>` : ""
            }${
              f.docxHref ? `<a class="gdrive-row-sec-btn" href="${esc(f.docxHref)}" download style="text-decoration:none">⬇ .docx</a>` : ""
            }</div></td>`;
          trEl.querySelectorAll("a[download]").forEach((a) => a.addEventListener("click", (ev) => ev.stopPropagation()));
          trEl.querySelector(".gdrive-row-open-btn").addEventListener("click", (ev) => {
            ev.stopPropagation();
            f.onOpen();
          });
          trEl.addEventListener("click", f.onOpen);
          tb.appendChild(trEl);
        });
        tbl.appendChild(tb);
        listWrap.appendChild(tbl);
        canvas.appendChild(listWrap);
      }
    };

    const renderFolderCards = (folderObjs, headingText) => {
      if (!folderObjs.length) return;
      const sh = document.createElement("div");
      sh.className = "gdrive-section-head";
      sh.innerHTML = `<span class="gdrive-section-label">${esc(headingText)}</span>`;
      canvas.appendChild(sh);

      if (isGrid) {
        const grid = document.createElement("div");
        grid.className = "gdrive-folders-grid";
        folderObjs.forEach((fo) => {
          const fc = document.createElement("div");
          fc.className = "gdrive-folder-card";
          fc.tabIndex = 0;
          fc.setAttribute("role", "button");
          fc.dataset.courseDriveFolder = fo.path.join("/");
          fc.innerHTML =
            `<div class="gdrive-folder-head">` +
            `<div class="gdrive-folder-head-left">${COURSE_DRIVE_FOLDER_SVG}<span class="gdrive-folder-code">${esc(fo.code)}</span></div>` +
            (fo.pill ? `<span class="gdrive-folder-weight">${esc(fo.pill)}</span>` : "") +
            `</div>` +
            `<div class="gdrive-folder-title">${esc(fo.title)}</div>` +
            `<div class="gdrive-folder-meta">${esc(fo.meta)}</div>` +
            (fo.tags && fo.tags.length
              ? `<div class="gdrive-folder-tags">${fo.tags.map((tg) => `<span class="gdrive-folder-tag">${esc(tg)}</span>`).join("")}</div>`
              : "") +
            `<div class="gdrive-folder-foot"><span>${esc(fo.countLabel)}</span><span class="gdrive-folder-open-cta">📂 เปิดโฟลเดอร์ →</span></div>`;
          fc.addEventListener("click", () => openCourseDriveAtPath(fo.path));
          fc.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              openCourseDriveAtPath(fo.path);
            }
          });
          grid.appendChild(fc);
        });
        canvas.appendChild(grid);
      } else {
        const listWrap = document.createElement("div");
        listWrap.className = "gdrive-list-wrap";
        const tbl = document.createElement("table");
        tbl.className = "gdrive-list-table";
        tbl.innerHTML = `<thead><tr><th>ชื่อโฟลเดอร์ (Folder Name)</th><th>เนื้อหาภายใน</th><th>ข้อมูล</th><th>การดำเนินการ</th></tr></thead>`;
        const tb = document.createElement("tbody");
        folderObjs.forEach((fo) => {
          const trEl = document.createElement("tr");
          trEl.className = "gdrive-list-row";
          trEl.tabIndex = 0;
          trEl.innerHTML =
            `<td><div class="gdrive-list-name-cell"><span style="display:inline-flex;align-items:center;flex-shrink:0">${COURSE_DRIVE_FOLDER_SVG}</span><div class="gdrive-list-name-copy"><span class="gdrive-list-fname">${esc(fo.code)}</span><span class="gdrive-list-fsub">${esc(fo.title)}</span></div></div></td>` +
            `<td>${esc(fo.countLabel)}</td>` +
            `<td>${esc(fo.meta)}</td>` +
            `<td><button type="button" class="gdrive-row-open-btn">📂 เปิดโฟลเดอร์ →</button></td>`;
          trEl.querySelector(".gdrive-row-open-btn").addEventListener("click", (ev) => {
            ev.stopPropagation();
            openCourseDriveAtPath(fo.path);
          });
          trEl.addEventListener("click", () => openCourseDriveAtPath(fo.path));
          tb.appendChild(trEl);
        });
        tbl.appendChild(tb);
        listWrap.appendChild(tbl);
        canvas.appendChild(listWrap);
      }
    };

    // Global Drive Search across entire course
    if (q) {
      const matchedFiles = [];
      order.forEach((fKey) => {
        const f = folders[fKey];
        (f.files || []).forEach((item) => {
          if (`${item.name} ${item.title} ${item.sub} ${item.meta}`.toLocaleLowerCase("th").includes(q)) {
            matchedFiles.push(item);
          }
        });
        (f.subfolders || []).forEach((sf) => {
          (sf.files || []).forEach((item) => {
            if (`${sf.code} ${sf.title} ${item.name} ${item.title} ${item.sub} ${item.meta}`.toLocaleLowerCase("th").includes(q)) {
              matchedFiles.push(item);
            }
          });
        });
      });

      if (!matchedFiles.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = "ไม่พบโฟลเดอร์หรือไฟล์ที่ตรงกับคำค้นหาในไดรฟ์รายวิชา RACM 303";
        canvas.appendChild(empty);
      } else {
        renderFilesSection(matchedFiles, `ผลการค้นหาใน Google Drive ทั้งรายวิชา (${matchedFiles.length} ไฟล์)`);
      }
    } else if (!rootKey) {
      // ROOT VIEW: All top-level RACM 303 Course Folders
      const rootFolderObjs = order.map((fKey) => {
        const f = folders[fKey];
        const totalCnt = f.subfolders
          ? `${f.subfolders.length} โฟลเดอร์ (HS1–HS6) · ${f.subfolders.reduce((a, s) => a + s.files.length, 0) + f.files.length} ไฟล์`
          : `${f.files.length} ไฟล์ในโฟลเดอร์`;
        return {
          code: f.code,
          title: f.title,
          meta: f.meta,
          tags: f.tags,
          pill: fKey === "health-systems" ? "HS1–HS6" : fKey === "epidemiology" ? "EP1–EP9" : fKey === "survey-design" ? "Decision Tree + Sample Size" : "",
          countLabel: totalCnt,
          path: [fKey]
        };
      });
      renderFolderCards(rootFolderObjs, `โฟลเดอร์ทั้งหมดในไดรฟ์รายวิชา RACM 303 ปีการศึกษา 2569 (${order.length} โฟลเดอร์หลัก)`);
    } else if (rootKey === "health-systems" && !subKey) {
      // HEALTH SYSTEMS ROOT: HS1–HS6 Subfolders First!
      const backBar = document.createElement("div");
      backBar.className = "gdrive-section-head";
      backBar.innerHTML = `<div class="gdrive-section-head-left"><button type="button" class="gdrive-back-folders-btn" id="cdUpBtn">← กลับหน้าหลักไดรฟ์ RACM 303</button></div>`;
      canvas.appendChild(backBar);
      backBar.querySelector("#cdUpBtn").addEventListener("click", () => openCourseDriveAtPath([]));

      const hsF = folders["health-systems"];
      const api = getApi();
      const hsFolderObjs = hsF.subfolders.map((sf) => {
        const sInf = api && api.getHsSlideInfo ? api.getHsSlideInfo(sf.code) : { uploaded: false };
        return {
          code: sf.code,
          title: sf.title,
          meta: sf.meta,
          pill: sf.customPill || (sf.examWeight ? `สอบ ${sf.examWeight}` : ""),
          tags: sf.customTags || [
            "📄 คำสอน",
            sf.code === "ST1" ? "🧭 กรอบคาบเรียน" : "🟠 Discussion .pptx",
            sInf.uploaded ? `✓ Slide อ. (${sInf.extBadge})` : "⏳ Slide อ.",
            "🧠 โจทย์"
          ],
          countLabel: `${sf.files.length} ไฟล์ในโฟลเดอร์`,
          path: ["health-systems", sf.id]
        };
      });
      renderFolderCards(hsFolderObjs, "โฟลเดอร์บทเรียนระบบสุขภาพ HS1–HS6 และเวทีคิดเชิงระบบ (รวม ST1)");
      renderFilesSection(hsF.files, "ไฟล์รวมทั้งหมวดระบบสุขภาพ (HS1–HS6)");
    } else if (rootKey === "health-systems" && subKey) {
      // INSIDE SPECIFIC HS FOLDER (HS1..HS6)
      const hsF = folders["health-systems"];
      const sf = hsF.subfolders.find((x) => x.id === subKey);
      const backBar = document.createElement("div");
      backBar.className = "gdrive-section-head";
      backBar.innerHTML = `<div class="gdrive-section-head-left"><button type="button" class="gdrive-back-folders-btn" id="cdUpBtn">← กลับหน้ารวมโฟลเดอร์ HS1–HS6</button></div>`;
      canvas.appendChild(backBar);
      backBar.querySelector("#cdUpBtn").addEventListener("click", () => openCourseDriveAtPath(["health-systems"]));

      if (sf) {
        renderFilesSection(sf.files, `ไฟล์ทั้งหมดในโฟลเดอร์ ${sf.code}: ${sf.title} (${sf.files.length} ไฟล์)`);
      }

      // Sibling HS1–HS6 quick switcher at bottom
      const strip = document.createElement("div");
      strip.className = "gdrive-companion-strip";
      strip.innerHTML = `<span class="gdrive-folder-hint">สลับไปยังโฟลเดอร์บทอื่น:</span><div class="gdrive-companion-pills"></div>`;
      const pills = strip.querySelector(".gdrive-companion-pills");
      hsF.subfolders.forEach((other) => {
        const pb = document.createElement("button");
        pb.type = "button";
        pb.className = `gdrive-doc-pill${other.id === subKey ? " is-active-folder-pill" : ""}`;
        pb.innerHTML = `<span>📁</span> <span>${esc(other.code)}</span>`;
        pb.addEventListener("click", () => openCourseDriveAtPath(["health-systems", other.id]));
        pills.appendChild(pb);
      });
      canvas.appendChild(strip);
    } else {
      // OTHER TOP-LEVEL COURSE FOLDERS (schedule, epidemiology, fieldwork, manuals, admin)
      const curF = folders[rootKey];
      const backBar = document.createElement("div");
      backBar.className = "gdrive-section-head";
      backBar.innerHTML = `<div class="gdrive-section-head-left"><button type="button" class="gdrive-back-folders-btn" id="cdUpBtn">← กลับหน้าหลักไดรฟ์ RACM 303</button></div>`;
      canvas.appendChild(backBar);
      backBar.querySelector("#cdUpBtn").addEventListener("click", () => openCourseDriveAtPath([]));

      if (curF) {
        renderFilesSection(curF.files, `ไฟล์ในโฟลเดอร์ ${curF.code} (${curF.files.length} รายการ)`);
      }
    }

    body.append(sidebar, canvas);
    shell.appendChild(body);
    panel.appendChild(shell);

    // Wire Search & Quick Button
    const sIn = $("courseDriveSearchInput");
    const sClr = $("courseDriveSearchClear");
    if (sIn) {
      sIn.addEventListener("input", () => {
        driveSearchQuery = sIn.value;
        const caret = sIn.selectionStart;
        renderFullCourseDriveExplorer();
        const nextIn = $("courseDriveSearchInput");
        if (nextIn) {
          nextIn.focus();
          try { nextIn.setSelectionRange(caret, caret); } catch (_) {}
        }
      });
    }
    if (sClr) {
      sClr.addEventListener("click", () => {
        driveSearchQuery = "";
        renderFullCourseDriveExplorer();
        const nextIn = $("courseDriveSearchInput");
        if (nextIn) nextIn.focus();
      });
    }
    const goHs = $("courseDriveGoHsBtn");
    if (goHs) {
      goHs.addEventListener("click", () => openCourseDriveAtPath(["health-systems"]));
    }
  }

  /* ---------- Boot Sequence ---------- */

  /* ---------- Global GitHub & Instant Slide/File Upload Corner Modal ---------- */
  const GH_PAT_STORAGE_KEY = "racm303_gh_pat_local_v1";
  const GH_TARGET_REPOS = [
    "smartwoo/racm303-2569-faculty-member",
    "smartwoo/racm303-2569-student"
  ];

  function utf8ToBase64(str) {
    return btoa(unescape(encodeURIComponent(str)));
  }

  function base64ToUtf8(b64) {
    return decodeURIComponent(escape(atob(String(b64 || "").replace(/\s+/g, ""))));
  }

  async function arrayBufferToB64(buf) {
    const bytes = new Uint8Array(buf);
    const chunk = 0x8000;
    let bin = "";
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function sanitizeRepoSlideFilename(sessionCode, sessionId, rawName) {
    const cleanBase = String(rawName || "Slide.pdf")
      .trim()
      .replace(/[^A-Za-z0-9ก-๙._-]+/g, "_")
      .replace(/_+/g, "_");
    const prefix = String(sessionCode || sessionId || "RACM303")
      .trim()
      .replace(/[^A-Za-z0-9_-]+/g, "");
    return cleanBase.toUpperCase().startsWith(prefix.toUpperCase())
      ? cleanBase
      : `${prefix}_${cleanBase}`;
  }

  async function ghGetFileShaAndContent(repo, path, token) {
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json"
      }
    });
    if (res.status === 404) return { sha: null, content: null };
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`GitHub GET ${repo}/${path} failed (${res.status}): ${txt.slice(0, 140)}`);
    }
    const data = await res.json();
    return { sha: data.sha || null, content: data.content || null };
  }

  async function ghPutFile(repo, path, b64Content, message, token, sha) {
    const body = { message, content: b64Content };
    if (sha) body.sha = sha;
    const res = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`GitHub PUT ${repo}/${path} failed (${res.status}): ${txt.slice(0, 160)}`);
    }
    return res.json();
  }

  async function pushSlideToGitHubRepos(opts) {
    const { sessionObj, fileObj, externalUrl, uploadedBy, token, onStatus } = opts;
    const sid = sessionObj.id;
    const sCode = sessionObj.code || sid;
    let repoPath = "";
    let fileB64 = "";
    let sizeLabel = "ลิงก์ออนไลน์";
    let fileName = "Slide / เอกสารออนไลน์";

    if (fileObj) {
      const safeName = sanitizeRepoSlideFilename(sCode, sid, fileObj.name);
      repoPath = `exports/slides/${safeName}`;
      fileName = fileObj.name;
      sizeLabel = `${(fileObj.size / (1024 * 1024)).toFixed(2)} MB`;
      if (onStatus) onStatus(`กำลังอ่านไฟล์ ${fileObj.name}…`);
      fileB64 = await arrayBufferToB64(await fileObj.arrayBuffer());
    }

    const entryMeta = {
      sessionId: sid,
      fileName,
      repoPath,
      externalUrl: fileObj ? "" : String(externalUrl || "").trim(),
      mime: fileObj ? fileObj.type || "" : "",
      sizeLabel,
      uploadedBy: uploadedBy || "คณาจารย์ผู้สอน",
      uploadedAt: new Date().toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })
    };

    for (const repo of GH_TARGET_REPOS) {
      if (fileObj && repoPath) {
        if (onStatus) onStatus(`กำลังอัปโหลดไฟล์เข้า ${repo}/${repoPath}…`);
        const existing = await ghGetFileShaAndContent(repo, repoPath, token);
        await ghPutFile(
          repo,
          repoPath,
          fileB64,
          `feat(slides): upload ${sCode} teaching file (${fileObj.name})`,
          token,
          existing.sha
        );
      }

      if (onStatus) onStatus(`กำลังอัปเดตสารบัญสไลด์ใน ${repo}…`);
      const manPath = "assets/data_slides_manifest.js";
      const curMan = await ghGetFileShaAndContent(repo, manPath, token);
      let parsed = {};
      if (curMan.content) {
        try {
          const rawJs = base64ToUtf8(curMan.content);
          const m = rawJs.match(/window\.RACM_REPO_SLIDES_MANIFEST\s*=\s*(\{[\s\S]*\})\s*;?\s*$/);
          if (m) parsed = JSON.parse(m[1]);
        } catch (_) {}
      }
      parsed[sid] = entryMeta;
      const nextJs =
        "/* Auto-synced manifest of instructor slides & teaching files committed to GitHub */\n" +
        "window.RACM_REPO_SLIDES_MANIFEST = " +
        JSON.stringify(parsed, null, 2) +
        ";\n";
      await ghPutFile(
        repo,
        manPath,
        utf8ToBase64(nextJs),
        `chore(slides): register ${sCode} slide in manifest`,
        token,
        curMan.sha
      );
    }

    window.RACM_REPO_SLIDES_MANIFEST = window.RACM_REPO_SLIDES_MANIFEST || {};
    window.RACM_REPO_SLIDES_MANIFEST[sid] = entryMeta;
    return entryMeta;
  }

  function syncUploadCountBadge() {
    const badge = $("tvCornerUploadCount");
    if (!badge) return;
    const api = getApi();
    if (!api || !api.getTeachableSlideSessions || !api.getSessionSlideRecord) return;
    const sessions = api.getTeachableSlideSessions();
    const cnt = sessions.filter((s) => Boolean(api.getSessionSlideRecord(s.id))).length;
    badge.textContent = String(cnt);
  }

  function classifySessionTrack(s) {
    const id = String(s.id || "");
    const code = String(s.code || "").toUpperCase();
    if (
      code === "ST1" ||
      id.includes("panel") ||
      id.includes("dhs") ||
      id.includes("cld") ||
      id.includes("policy") ||
      s.category === "PANEL"
    ) {
      return "st-panel";
    }
    if (/^HS[1-6]$/i.test(code) || /^HS[1-6]$/i.test(s.hsModule || "") || s.category === "HS") {
      return "hs";
    }
    if (s.category === "EP" || id.includes("spss")) {
      return "ep";
    }
    return "other";
  }

  function openGlobalUploadModal(preselectSessionId) {
    closeAllTvModals();
    const api = getApi();
    if (!api) return;

    const allSessions = (api.getTeachableSlideSessions ? api.getTeachableSlideSessions() : SCHED.sessions || []).slice();
    // Put ST1 & HS1-HS6 right near the top when sorting default if preselect is ST1
    let activeTrack = "all";
    let selectedSid = preselectSessionId || "w1-d1-st";
    if (!allSessions.some((x) => x.id === selectedSid) && allSessions[0]) {
      selectedSid = allSessions[0].id;
    }
    let stagedFile = null;

    const backdrop = document.createElement("div");
    backdrop.className = "tv-modal-backdrop";
    backdrop.id = "tvGlobalUploadModal";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");

    if (ROLE !== "faculty") {
      // Student Slide & Handout Download Center
      const uploadedRows = allSessions
        .map((s) => ({ s, rec: api.getSessionSlideRecord ? api.getSessionSlideRecord(s.id) : null }))
        .filter((x) => Boolean(x.rec));
      backdrop.innerHTML = `
        <div class="tv-modal-sheet tv-upload-modal-sheet">
          <div class="tv-modal-head">
            <div>
              <span class="tv-app-badge" style="margin-top:0;margin-bottom:6px">📥 SLIDES &amp; TEXTBOOKS HUB</span>
              <h3 class="tv-modal-title">คลังดาวน์โหลด Slide อาจารย์ &amp; เอกสารคำสอนประจำคาบ</h3>
              <p class="tv-modal-sub">รวมเอกสารคำสอน ST1 &amp; HS1–HS6 (PDF / Word) และไฟล์สไลด์ที่คณาจารย์อัปโหลดแล้ว (${uploadedRows.length} คาบ)</p>
            </div>
            <div class="tv-modal-head-right">
              ${renderUniversalNavPairHtml({ compact: true, modalFocus: true })}
              <button type="button" class="tv-modal-close" id="tvCloseGlobalUpBtn" aria-label="ปิด">✕</button>
            </div>
          </div>
          <div class="tv-up-tracks">
            <button type="button" class="tv-hosp-chip" id="stuOpenSt1DeckQuickBtn">🖥️ เปิด Slide ST1 (54 สไลด์ Interactive · 16:9)</button>
            <button type="button" class="tv-hosp-chip" id="stuOpenHs2DeckQuickBtn">🖥️ เปิด Slide HS2 (94 สไลด์ · 16:9)</button>
            <button type="button" class="tv-hosp-chip" id="stuOpenSpssDeckQuickBtn">💻 เปิด Slide SPSS Workshop (10 สไลด์ · 16:9)</button>
            <a class="tv-hosp-chip" href="exports/pdf/RACM303_2569_ST1_Slides.pdf" download="RACM303_2569_ST1_Slides.pdf" style="text-decoration:none">⬇ Slide ST1 (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/slides/HS1_Health_and_determinants_of_health_-_2026.pdf" data-bypass-pdf-preview="1" download="HS1_Health_and_determinants_of_health_-_2026.pdf" style="text-decoration:none">⬇ Slide HS1 (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/pptx/RACM303_2569_HS2_Slides.pptx" download="RACM303_2569_HS2_Slides.pptx" style="text-decoration:none">⬇ Slide HS2 (.pptx)</a>
            <a class="tv-hosp-chip" href="exports/pdf/RACM303_2569_HS2_Slides.pdf" download="RACM303_2569_HS2_Slides.pdf" style="text-decoration:none">⬇ Slide HS2 (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/slides/HS3_Desirable_Characteristics_of_HSS_20251119.pdf" data-bypass-pdf-preview="1" download="HS 3 Desirable Characteristics of HSS 20251119.pdf" style="text-decoration:none">⬇ Slide HS3 (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/slides/HS4_Health_Promotion_1_Dec_2026.pdf" data-bypass-pdf-preview="1" download="Health Promotion_1 Dec 2026.pdf" style="text-decoration:none">⬇ Slide HS4 (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/slides/HS6_Health_Insurance_Systems_2569.pdf" data-bypass-pdf-preview="1" download="HS6_ระบบประกันสุขภาพ 2569.pdf" style="text-decoration:none">⬇ Slide HS6 (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/pdf/RACM303_2569_SPSS_Workshop_Slides.pdf" download="RACM303_2569_SPSS_Workshop_Slides.pdf" style="text-decoration:none">⬇ Slide SPSS (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/pdf/ST1.pdf?v=20261205auth1" download="RACM303_ST1_Full.pdf" style="text-decoration:none">⬇ ST1 ฉบับเต็ม (.pdf)</a>
            <a class="tv-hosp-chip" href="exports/pdf/ST1-CONCISE.pdf?v=20261205auth1" download="RACM303_ST1_Abridged.pdf" style="text-decoration:none">⬇ ST1 ฉบับย่อ (.pdf)</a>
            <button type="button" class="tv-hosp-chip" id="stuOpenHsSlidesHubBtn">🖥️ ดูหน้ารวม Slide อาจารย์ (ST1 &amp; HS1–HS6) →</button>
          </div>
          <div class="tv-up-list" id="stuUploadedSlidesList"></div>
        </div>
      `;
      document.body.appendChild(backdrop);
      const st1QuickBtn = backdrop.querySelector("#stuOpenSt1DeckQuickBtn");
      if (st1QuickBtn) {
        st1QuickBtn.addEventListener("click", () => {
          backdrop.remove();
          if (window.RACM_ST1_DECK && typeof window.RACM_ST1_DECK.open === "function") {
            window.RACM_ST1_DECK.open(0);
          }
        });
      }
      const hs2QuickBtn = backdrop.querySelector("#stuOpenHs2DeckQuickBtn");
      if (hs2QuickBtn) {
        hs2QuickBtn.addEventListener("click", () => {
          backdrop.remove();
          if (window.RACM_HS2_DECK && typeof window.RACM_HS2_DECK.open === "function") {
            window.RACM_HS2_DECK.open(0);
          } else if (api.openSessionSlide) {
            api.openSessionSlide("w2-d1-hs2-lec", false);
          }
        });
      }
      const spssQuickBtn = backdrop.querySelector("#stuOpenSpssDeckQuickBtn");
      if (spssQuickBtn) {
        spssQuickBtn.addEventListener("click", () => {
          backdrop.remove();
          if (window.RACM_SPSS_DECK && typeof window.RACM_SPSS_DECK.open === "function") {
            window.RACM_SPSS_DECK.open(0);
          } else if (api.openSessionSlide) {
            api.openSessionSlide("w3-d2-spss", false);
          }
        });
      }
      const listEl = backdrop.querySelector("#stuUploadedSlidesList");
      uploadedRows.forEach(({ s, rec }) => {
        const extMeta = api.detectSlideExtMeta ? api.detectSlideExtMeta(rec) : { extBadge: "SLIDE" };
        const canDirectDl = Boolean(rec && (rec.repoPath || rec.pdfHref || rec.pptxHref || rec.dataUrl));
        const row = document.createElement("div");
        row.className = "tv-up-row is-uploaded";
        row.innerHTML = `
          <div class="tv-up-row-info">
            <strong>[${esc(s.code)}] ${esc(s.title)}</strong>
            <small>${esc(s.dateTH || "")} · ✓ ${esc(rec.fileName || extMeta.extBadge)}</small>
          </div>
          <div class="tv-up-row-acts" style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn sm primary" data-row-act="open">📊 เปิดดู</button>
            ${canDirectDl ? `<button type="button" class="btn sm teal" data-row-act="dl">⬇ ดาวน์โหลด</button>` : ""}
            ${rec && rec.driveUrl ? `<a class="btn sm" href="${esc(rec.driveUrl)}" target="_blank" rel="noopener" style="text-decoration:none">🔗 Drive ↗</a>` : ""}
          </div>
        `;
        row.querySelector('[data-row-act="open"]').addEventListener("click", () => {
          backdrop.remove();
          api.openSessionSlide(s.id, false);
        });
        const dlBtn = row.querySelector('[data-row-act="dl"]');
        if (dlBtn) {
          dlBtn.addEventListener("click", () => {
            api.openSessionSlide(s.id, true);
          });
        }
        listEl.appendChild(row);
      });
      backdrop.querySelector("#tvCloseGlobalUpBtn").addEventListener("click", () => backdrop.remove());
      backdrop.querySelector("#stuOpenHsSlidesHubBtn").addEventListener("click", () => {
        backdrop.remove();
        if (api.openHsLectureSlides) api.openHsLectureSlides("FOLDERS");
      });
      backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) backdrop.remove();
      });
      return;
    }

    // Faculty Upload & GitHub Sync Center
    const savedPat = (() => {
      try {
        return localStorage.getItem(GH_PAT_STORAGE_KEY) || "";
      } catch (_) {
        return "";
      }
    })();

    backdrop.innerHTML = `
      <div class="tv-modal-sheet tv-upload-modal-sheet">
        <div class="tv-modal-head">
          <div>
            <span class="tv-app-badge" style="margin-top:0;margin-bottom:6px">📤 FACULTY UPLOAD &amp; GITHUB SYNC CORNER</span>
            <h3 class="tv-modal-title">มุมอัปโหลด Slide &amp; ไฟล์ประกอบการสอนประจำคาบ (ST1 · HS1–HS6 · EP1–EP9 · เวทีเสวนา)</h3>
            <p class="tv-modal-sub">ลากไฟล์ <code>.pptx</code>, <code>.pdf</code>, <code>.docx</code> หรือวางลิงก์ออนไลน์ — เลือกบันทึกแสดงผลทันที หรืออัปโหลดเข้าคลัง GitHub ทั้ง 2 ฝั่ง (อาจารย์ + นักศึกษา)</p>
          </div>
          <div class="tv-modal-head-right">
            ${renderUniversalNavPairHtml({ compact: true, modalFocus: true })}
            <button type="button" class="tv-modal-close" id="tvCloseGlobalUpBtn" aria-label="ปิด">✕</button>
          </div>
        </div>

        <div class="tv-up-tracks" id="tvUpTrackBar">
          <button type="button" class="tv-up-track-pill is-active" data-up-track="all">🌟 ทุกคาบสอน</button>
          <button type="button" class="tv-up-track-pill" data-up-track="st-panel">🧭 ST1 &amp; เวทีคิดเชิงระบบ (6 คาบ)</button>
          <button type="button" class="tv-up-track-pill" data-up-track="hs">🏥 ระบบสุขภาพ (HS1–HS6)</button>
          <button type="button" class="tv-up-track-pill" data-up-track="ep">📊 ระบาดวิทยา (EP1–EP9)</button>
          <button type="button" class="tv-up-track-pill" data-up-track="other">🗣️ กลุ่มย่อย &amp; ปฐมนิเทศ</button>
        </div>

        <div class="tv-up-grid">
          <div class="tv-up-pane">
            <div class="tv-up-field">
              <label for="tvUpSessionSelect">1. เลือกคาบเรียนที่ต้องการอัปโหลด Slide / เอกสารสอน</label>
              <select id="tvUpSessionSelect"></select>
            </div>

            <div class="tv-up-dropzone" id="tvUpDropzone" style="padding:14px 14px">
              <input type="file" id="tvUpFileInput" accept=".pdf,.ppt,.pptx,.doc,.docx,.key" hidden>
              <div style="font-family:var(--font-display);font-weight:700;font-size:14px" id="tvUpDropTitle">📂 ลากไฟล์ .PPTX, .PDF หรือ .DOCX มาวางในช่องนี้</div>
              <div style="font-size:12.2px;color:var(--tv-ink-muted)" id="tvUpDropSub">หรือคลิกปุ่มด้านล่างเพื่อเลือกไฟล์จากเครื่องคอมพิวเตอร์ / iPad</div>
              <button type="button" class="btn sm primary" id="tvUpPickFileBtn">📤 เลือกไฟล์จากเครื่อง…</button>
            </div>

            <div class="tv-up-field">
              <label for="tvUpExtUrlInput">หรือวางลิงก์ออนไลน์ (Google Slides / Google Docs / Google Drive / Canva)</label>
              <input type="url" id="tvUpExtUrlInput" placeholder="https://docs.google.com/presentation/d/... หรือลิงก์ Google Drive">
            </div>

            <div class="tv-up-field">
              <label for="tvUpTeacherSelect">ชื่ออาจารย์ / วิทยากรผู้อัปโหลด</label>
              <select id="tvUpTeacherSelect"></select>
              <input type="text" id="tvUpTeacherCustom" placeholder="ระบุชื่ออาจารย์ / วิทยากร…" style="margin-top:6px" hidden>
            </div>

            <div class="tv-up-btn-row">
              <button type="button" class="btn primary" id="tvUpSaveLocalBtn">💾 บันทึก &amp; เปิดใช้งานทันทีบนเว็บนี้</button>
              <button type="button" class="btn sm" id="tvUpJumpHsStep4Btn">🖥️ เปิดหน้า Slide ประจำบท</button>
            </div>

            <div class="tv-up-gh-box">
              <div class="tv-up-gh-title">
                <span>🐙 อัปโหลดขึ้นคลัง GitHub ถาวร (ให้นักศึกษาทุกคนเห็นทุกเครื่อง)</span>
              </div>
              <div style="font-size:12.3px;color:var(--tv-ink-muted);line-height:1.45">
                เลือกได้ 2 วิธี: <strong>(1)</strong> กดเปิดหน้า GitHub Web Upload เพื่อลากไฟล์เข้าโฟลเดอร์ <code>exports/slides/</code> โดยตรง หรือ <strong>(2)</strong> ใส่ GitHub Token ครั้งเดียวเพื่อกด Push ขึ้นทั้งคลัง Faculty + Student อัตโนมัติ
              </div>
              <div class="tv-up-btn-row">
                <a class="btn sm teal" id="tvUpGhWebStudentLink" href="https://github.com/smartwoo/racm303-2569-student/upload/main/exports/slides" target="_blank" rel="noopener" style="text-decoration:none">🐙 เปิด GitHub Upload (Student) ↗</a>
                <a class="btn sm" id="tvUpGhWebFacultyLink" href="https://github.com/smartwoo/racm303-2569-faculty-member/upload/main/exports/slides" target="_blank" rel="noopener" style="text-decoration:none">🐙 เปิด GitHub Upload (Faculty) ↗</a>
                <button type="button" class="btn sm" id="tvUpTogglePatBtn">⚡ ตั้งค่า Auto-Push ด้วย Token ▾</button>
              </div>
              <div id="tvUpPatDrawer" style="margin-top:10px" ${savedPat ? "" : "hidden"}>
                <div class="tv-up-field" style="margin-bottom:8px">
                  <label for="tvUpGhPatInput">GitHub Personal Access Token (เก็บเฉพาะในเบราว์เซอร์เครื่องนี้เท่านั้น · สิทธิ์ Contents: Read &amp; Write)</label>
                  <input type="password" id="tvUpGhPatInput" placeholder="ghp_... หรือ github_pat_..." value="${esc(savedPat)}">
                </div>
                <button type="button" class="btn sm primary" id="tvUpPushBothGhBtn">⚡ Push ไฟล์/ลิงก์ขึ้น GitHub ทั้ง 2 คลังอัตโนมัติ (Faculty + Student)</button>
              </div>
            </div>

            <div id="tvUpFeedback" class="slide-studio-feedback" style="margin-top:10px" hidden></div>
          </div>

          <div class="tv-up-pane">
            <div class="tv-up-field" style="margin-bottom:10px">
              <label for="tvUpMatrixSearch">ค้นหาและเช็กสถานะสื่อการสอนประจำคาบ</label>
              <input type="search" id="tvUpMatrixSearch" placeholder="พิมพ์รหัสคาบ เช่น ST1, HS1, EP6, CLD, ชื่ออาจารย์…">
            </div>
            <div class="tv-up-list" id="tvUpMatrixList"></div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const selEl = $("tvUpSessionSelect");
    const fileIn = $("tvUpFileInput");
    const dropEl = $("tvUpDropzone");
    const dropTitle = $("tvUpDropTitle");
    const dropSub = $("tvUpDropSub");
    const extUrlIn = $("tvUpExtUrlInput");
    const teacherSel = $("tvUpTeacherSelect");
    const teacherCustom = $("tvUpTeacherCustom");
    const fbEl = $("tvUpFeedback");
    const searchIn = $("tvUpMatrixSearch");
    const listEl = $("tvUpMatrixList");

    const teachers = api.getAllCourseTeachers ? api.getAllCourseTeachers() : [];
    const st = api.getState ? api.getState() : {};
    const activeTeacher = teachers.find((tObj) => tObj.key === st.myTeacherKey);
    teacherSel.add(new Option("— เลือกชื่ออาจารย์ / วิทยากรผู้อัปโหลด —", ""));
    teachers.forEach((tObj) => teacherSel.add(new Option(tObj.label, tObj.label)));
    teacherSel.add(new Option("ทีมผู้ประสานงานรายวิชา RACM 303", "ทีมผู้ประสานงานรายวิชา RACM 303"));
    teacherSel.add(new Option("อาจารย์ / วิทยากรท่านอื่น (ระบุชื่อเอง…)", "__CUSTOM__"));
    teacherSel.addEventListener("change", () => {
      teacherCustom.hidden = teacherSel.value !== "__CUSTOM__";
      if (!teacherCustom.hidden) teacherCustom.focus();
    });

    const showFeedback = (msg, isErr) => {
      fbEl.hidden = false;
      fbEl.className = `slide-studio-feedback ${isErr ? "is-error" : "is-ok"}`;
      fbEl.textContent = msg;
    };

    const getFilteredSessions = () => {
      const base =
        activeTrack === "all"
          ? allSessions
          : allSessions.filter((s) => classifySessionTrack(s) === activeTrack);
      // Float ST1 to top when in 'all' or 'st-panel'
      return base.slice().sort((a, b) => {
        if (a.id === "w1-d1-st") return -1;
        if (b.id === "w1-d1-st") return 1;
        return 0;
      });
    };

    const syncFormForSelectedSession = () => {
      const sessObj = allSessions.find((x) => x.id === selectedSid) || allSessions[0];
      if (!sessObj) return;
      const rec = api.getSessionSlideRecord ? api.getSessionSlideRecord(sessObj.id) : null;
      extUrlIn.value = (rec && rec.externalUrl) || "";
      stagedFile = null;
      if (rec && rec.fileName && !rec.externalUrl) {
        dropTitle.textContent = `✓ มีไฟล์เปิดใช้งานอยู่: ${rec.fileName}`;
        dropSub.textContent = "ลากไฟล์ใหม่มาวางหรือกดเลือกไฟล์หากต้องการอัปเดตแทนที่";
      } else {
        dropTitle.textContent = `ลากไฟล์ .PPTX, .PDF หรือ .DOCX ของคาบ ${sessObj.code} มาวางที่นี่`;
        dropSub.textContent = "รองรับ PowerPoint (.pptx), PDF (.pdf), Word (.docx) และ Keynote (.key)";
      }

      const hasOpt = (val) =>
        Boolean(val) && val !== "__CUSTOM__" && Array.from(teacherSel.options).some((o) => o.value === val);
      const preferred =
        (rec && rec.uploadedBy) ||
        (activeTeacher && activeTeacher.label) ||
        teachers.find((tObj) => String(sessObj.lecturers || "").includes(tObj.key))?.label ||
        "";
      if (preferred) {
        if (hasOpt(preferred)) {
          teacherSel.value = preferred;
          teacherCustom.hidden = true;
        } else {
          teacherSel.value = "__CUSTOM__";
          teacherCustom.value = preferred;
          teacherCustom.hidden = false;
        }
      }
    };

    const rebuildSelectAndList = () => {
      const filtered = getFilteredSessions();
      selEl.replaceChildren();
      filtered.forEach((s) => {
        const rec = api.getSessionSlideRecord ? api.getSessionSlideRecord(s.id) : null;
        selEl.add(new Option(`${rec ? "✓ " : "○ "}[${s.code}] ${s.title.slice(0, 62)} (${s.dateTH || ""})`, s.id));
      });
      if (filtered.some((x) => x.id === selectedSid)) {
        selEl.value = selectedSid;
      } else if (filtered[0]) {
        selectedSid = filtered[0].id;
        selEl.value = selectedSid;
      }
      syncFormForSelectedSession();
      renderRightMatrix();
    };

    const renderRightMatrix = () => {
      const q = String(searchIn.value || "").trim().toLocaleLowerCase("th");
      const filtered = getFilteredSessions().filter(
        (s) => !q || `${s.code} ${s.title} ${s.dateTH} ${s.lecturers || ""}`.toLocaleLowerCase("th").includes(q)
      );
      listEl.replaceChildren();
      filtered.forEach((s) => {
        const rec = api.getSessionSlideRecord ? api.getSessionSlideRecord(s.id) : null;
        const extMeta = api.detectSlideExtMeta ? api.detectSlideExtMeta(rec) : { extBadge: "SLIDE" };
        const row = document.createElement("div");
        row.className = `tv-up-row ${rec ? "is-uploaded" : ""}`;
        row.innerHTML = `
          <div class="tv-up-row-info">
            <strong>[${esc(s.code)}] ${esc(s.title)}</strong>
            <small>${esc(s.dateTH || "")} (${esc(s.timeLabel || "")})${
          rec ? ` · ✓ ${esc(rec.fileName || extMeta.extBadge)}` : " · ⏳ รอ Upload"
        }</small>
          </div>
          <div class="tv-up-row-acts"></div>
        `;
        const acts = row.querySelector(".tv-up-row-acts");
        const pickRowBtn = document.createElement("button");
        pickRowBtn.type = "button";
        pickRowBtn.className = selectedSid === s.id ? "btn sm primary" : "btn sm";
        pickRowBtn.textContent = selectedSid === s.id ? "✓ เลือกอยู่" : "📤 เลือก";
        pickRowBtn.addEventListener("click", () => {
          selectedSid = s.id;
          selEl.value = s.id;
          syncFormForSelectedSession();
          renderRightMatrix();
        });
        acts.appendChild(pickRowBtn);

        if (rec) {
          const openBtn = document.createElement("button");
          openBtn.type = "button";
          openBtn.className = "btn sm teal";
          openBtn.textContent = "เปิดดู";
          openBtn.addEventListener("click", () => api.openSessionSlide(s.id, false));
          acts.appendChild(openBtn);

          if (
            !rec.isBuiltInOrientation &&
            !rec.isBuiltInSt1Deck &&
            !rec.isBuiltInHs2Deck &&
            !rec.isBuiltInSpssDeck &&
            !rec.isBuiltInPanelDeck &&
            !rec.isRepoCommitted
          ) {
            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn sm";
            delBtn.textContent = "ลบ";
            delBtn.addEventListener("click", async () => {
              await api.removeSessionSlideDirect(s.id);
              syncUploadCountBadge();
              rebuildSelectAndList();
            });
            acts.appendChild(delBtn);
          }
        }
        listEl.appendChild(row);
      });
    };

    backdrop.querySelectorAll("[data-up-track]").forEach((b) => {
      b.addEventListener("click", () => {
        activeTrack = b.dataset.upTrack || "all";
        backdrop.querySelectorAll("[data-up-track]").forEach((x) => x.classList.toggle("is-active", x === b));
        rebuildSelectAndList();
      });
    });

    selEl.addEventListener("change", () => {
      selectedSid = selEl.value;
      syncFormForSelectedSession();
      renderRightMatrix();
    });

    searchIn.addEventListener("input", renderRightMatrix);

    const handleFilePicked = (f) => {
      if (!f) return;
      stagedFile = f;
      dropTitle.textContent = `✓ เลือกไฟล์พร้อมอัปโหลด: ${f.name} (${(f.size / (1024 * 1024)).toFixed(2)} MB)`;
      dropSub.textContent = "กดปุ่ม '💾 บันทึกทันที' หรือ '⚡ Push ขึ้น GitHub ทั้ง 2 คลัง' ด้านล่าง";
    };

    $("tvUpPickFileBtn").addEventListener("click", (ev) => {
      ev.stopPropagation();
      fileIn.click();
    });
    dropEl.addEventListener("click", (ev) => {
      if (ev.target && ev.target.closest && ev.target.closest("button, input, select, a")) return;
      fileIn.click();
    });
    fileIn.addEventListener("change", () => {
      if (fileIn.files && fileIn.files[0]) handleFilePicked(fileIn.files[0]);
    });
    dropEl.addEventListener("dragover", (ev) => {
      ev.preventDefault();
      dropEl.classList.add("is-dragover");
    });
    dropEl.addEventListener("dragleave", () => dropEl.classList.remove("is-dragover"));
    dropEl.addEventListener("drop", (ev) => {
      ev.preventDefault();
      dropEl.classList.remove("is-dragover");
      if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]) {
        handleFilePicked(ev.dataTransfer.files[0]);
      }
    });

    const resolveUploaderName = () => {
      const raw = teacherSel.value === "__CUSTOM__" ? teacherCustom.value || "" : teacherSel.value || "";
      return raw.trim() || "คณาจารย์ผู้สอน";
    };

    $("tvUpSaveLocalBtn").addEventListener("click", async () => {
      const extUrl = String(extUrlIn.value || "").trim();
      if (!stagedFile && !extUrl) {
        showFeedback("กรุณาเลือกไฟล์ (.pptx, .pdf, .docx) หรือวางลิงก์ออนไลน์อย่างน้อย 1 อย่าง", true);
        return;
      }
      await api.saveSessionSlideDirect({
        sessionId: selectedSid,
        fileObj: stagedFile,
        externalUrl: extUrl,
        uploadedBy: resolveUploaderName()
      });
      syncUploadCountBadge();
      if ($("panel-home") && !$("panel-home").hidden) renderHomeLauncher();
      rebuildSelectAndList();
      showFeedback("✓ บันทึกและเปิดใช้งานสื่อการสอนเรียบร้อยแล้ว! (การ์ดและปุ่มเปลี่ยนเป็นสีเปิดใช้งานทันที)", false);
    });

    $("tvUpJumpHsStep4Btn").addEventListener("click", () => {
      const sessObj = allSessions.find((x) => x.id === selectedSid);
      backdrop.remove();
      const code = String((sessObj && (sessObj.hsModule || sessObj.code)) || "").toUpperCase();
      if (/^(HS[1-6]|ST1)$/.test(code) && api.openHsLectureSlides) {
        api.openHsLectureSlides(code);
      } else if (sessObj && classifySessionTrack(sessObj) === "st-panel" && api.openSystemsForum) {
        api.openSystemsForum(sessObj.id);
      } else if (api.openFacultySlideStudioForSession) {
        api.openFacultySlideStudioForSession(selectedSid);
      }
    });

    $("tvUpTogglePatBtn").addEventListener("click", () => {
      const dr = $("tvUpPatDrawer");
      dr.hidden = !dr.hidden;
    });

    $("tvUpPushBothGhBtn").addEventListener("click", async () => {
      const pat = String(($("tvUpGhPatInput") && $("tvUpGhPatInput").value) || "").trim();
      const extUrl = String(extUrlIn.value || "").trim();
      if (!pat) {
        showFeedback("กรุณาวาง GitHub Personal Access Token ก่อนกด Auto-Push หรือใช้ปุ่ม '🐙 เปิด GitHub Upload' ด้านบน", true);
        return;
      }
      if (!stagedFile && !extUrl) {
        showFeedback("กรุณาเลือกไฟล์ (.pptx, .pdf, .docx) หรือวางลิงก์ออนไลน์ที่จะ Push ขึ้น GitHub", true);
        return;
      }
      try {
        localStorage.setItem(GH_PAT_STORAGE_KEY, pat);
      } catch (_) {}

      const sessObj = allSessions.find((x) => x.id === selectedSid);
      const pushBtn = $("tvUpPushBothGhBtn");
      pushBtn.disabled = true;
      try {
        await api.saveSessionSlideDirect({
          sessionId: selectedSid,
          fileObj: stagedFile,
          externalUrl: extUrl,
          uploadedBy: resolveUploaderName()
        });
        await pushSlideToGitHubRepos({
          sessionObj: sessObj,
          fileObj: stagedFile,
          externalUrl: extUrl,
          uploadedBy: resolveUploaderName(),
          token: pat,
          onStatus: (msg) => showFeedback(`⏳ ${msg}`, false)
        });
        if (api.refreshPortalAfterSlidesChange) api.refreshPortalAfterSlidesChange();
        syncUploadCountBadge();
        if ($("panel-home") && !$("panel-home").hidden) renderHomeLauncher();
        rebuildSelectAndList();
        showFeedback(
          "✓ Push ขึ้น GitHub ทั้ง 2 คลัง (racm303-2569-faculty-member & racm303-2569-student) สำเร็จแล้ว! นักศึกษาทุกคนจะเห็นไฟล์อัตโนมัติภายใน ~30 วินาที",
          false
        );
      } catch (err) {
        showFeedback(`ไม่สามารถ Push ขึ้น GitHub ได้: ${err && err.message ? err.message : err}`, true);
      } finally {
        pushBtn.disabled = false;
      }
    });

    $("tvCloseGlobalUpBtn").addEventListener("click", () => backdrop.remove());
    backdrop.addEventListener("click", (ev) => {
      if (ev.target === backdrop) backdrop.remove();
    });

    rebuildSelectAndList();
  }

  window.addEventListener("racm:slideschange", () => {
    syncUploadCountBadge();
    if ($("panel-home") && !$("panel-home").hidden) {
      renderHomeLauncher();
    }
  });

  /* ---------- 8. Universal Back (1 Step) & Main Home Navigation Engine ---------- */
  const navHistoryStack = [];
  let lastCapturedNavSnap = null;
  let isRestoringNavSnap = false;
  let universalNavDelegationBound = false;

  function captureCurrentNavSnap() {
    const api = getApi();
    const st = (api && api.getState && api.getState()) || {};
    const pracModEl = $("practiceModuleFilter");
    const discSelEl = $("discGroupSelect");
    const fieldSelEl = $("fieldAreaSelect");
    return {
      kind: driveBrowserActive ? "drive" : "portal",
      drivePath: Array.isArray(drivePath) ? [...drivePath] : [],
      activeTab: st.activeTab || "home",
      textbookSubMode: st.textbookSubMode || "docs-drive",
      tbDriveScope: st.tbDriveScope || "folders",
      lsDriveScope: st.lsDriveScope || "folders",
      vdoDriveScope: st.vdoDriveScope || "folders",
      activeDocId: st.activeDocId || "HS1",
      activeHsModule: st.activeHsModule || "HS1",
      hsdModule: st.hsdModule || "HS1",
      hsdSlideDeckMod: st.hsdSlideDeckMod || "HS1",
      hsdViewMode: st.hsdViewMode || "slide",
      hsdDriveFolderOpen: Boolean(st.hsdDriveFolderOpen),
      hsdLockedRoomId: Number(st.hsdLockedRoomId) || 0,
      sfSelectedId: st.sfSelectedId || "",
      sfSubMode: st.sfSubMode || "",
      epSection: st.epSection || "all",
      surveyDesignSection: st.surveyDesignSection || "all",
      manualChapterId: st.manualChapterId || "ALL",
      practiceSub: st.practiceSub || "qa",
      practiceMod: (pracModEl && pracModEl.value) || "",
      facultySub: st.facultySub || "guides",
      activeFacultyDocId: st.activeFacultyDocId || "",
      discGroup: (discSelEl && discSelEl.value) || "",
      fieldArea: (fieldSelEl && fieldSelEl.value) || ""
    };
  }

  function isSameNavSnap(a, b) {
    if (!a || !b) return false;
    if (a.kind !== b.kind) return false;
    if (a.kind === "drive") {
      return a.drivePath.join("/") === b.drivePath.join("/");
    }
    if (a.activeTab !== b.activeTab) return false;
    if (a.activeTab === "textbooks") {
      return (
        a.textbookSubMode === b.textbookSubMode &&
        a.tbDriveScope === b.tbDriveScope &&
        a.lsDriveScope === b.lsDriveScope &&
        a.vdoDriveScope === b.vdoDriveScope &&
        a.activeDocId === b.activeDocId &&
        a.activeHsModule === b.activeHsModule
      );
    }
    if (a.activeTab === "hs-discussion") {
      return (
        a.hsdModule === b.hsdModule &&
        a.hsdSlideDeckMod === b.hsdSlideDeckMod &&
        a.hsdViewMode === b.hsdViewMode &&
        a.hsdDriveFolderOpen === b.hsdDriveFolderOpen &&
        a.hsdLockedRoomId === b.hsdLockedRoomId
      );
    }
    if (a.activeTab === "systems-forum") {
      return a.sfSelectedId === b.sfSelectedId && a.sfSubMode === b.sfSubMode;
    }
    if (a.activeTab === "epidemiology") {
      return a.epSection === b.epSection;
    }
    if (a.activeTab === "survey-design") {
      return a.surveyDesignSection === b.surveyDesignSection;
    }
    if (a.activeTab === "manual") {
      return a.manualChapterId === b.manualChapterId;
    }
    if (a.activeTab === "practice") {
      return a.practiceSub === b.practiceSub && a.practiceMod === b.practiceMod;
    }
    if (a.activeTab === "faculty-docs") {
      return a.facultySub === b.facultySub && a.activeFacultyDocId === b.activeFacultyDocId;
    }
    return true;
  }

  function pushNavSnapToStack(snap) {
    if (!snap) return;
    const top = navHistoryStack.length ? navHistoryStack[navHistoryStack.length - 1] : null;
    if (top && isSameNavSnap(top, snap)) return;
    navHistoryStack.push(snap);
    if (navHistoryStack.length > 80) navHistoryStack.shift();
  }

  function recordNavStateTransition() {
    if (isRestoringNavSnap) return;
    const nextSnap = captureCurrentNavSnap();
    if (!lastCapturedNavSnap) {
      lastCapturedNavSnap = nextSnap;
      syncUniversalNavLabels();
      return;
    }
    if (!isSameNavSnap(lastCapturedNavSnap, nextSnap)) {
      pushNavSnapToStack(lastCapturedNavSnap);
      lastCapturedNavSnap = nextSnap;
    }
    syncUniversalNavLabels();
  }

  function canStepBackFromCurrentRoot() {
    if (navHistoryStack.length > 0) return true;
    if (window.RACM_HSD_ROOM_PAGE || document.body.classList.contains("is-ppt-slideshare-window")) return true;
    if (driveBrowserActive) return true;
    const api = getApi();
    const st = (api && api.getState && api.getState()) || {};
    if ((st.activeTab || "home") !== "home") return true;
    return Boolean(window.history.length > 1 && document.referrer);
  }

  function syncUniversalNavLabels() {
    const backLbl = t("ย้อนกลับ", "Back");
    const homeLbl = t("หน้าหลักใหญ่", "Main Home");
    const backTitle = t("ย้อนกลับ 1 หน้าก่อนหน้านี้", "Go back 1 previous screen");
    const homeTitle = t("กลับหน้าหลักใหญ่พอร์ทัล RACM 303", "Return to Main RACM 303 Home Page");
    const atRoot = !canStepBackFromCurrentRoot();

    document.querySelectorAll('[data-racm-nav="back"]').forEach((btn) => {
      const sp = btn.querySelector(".racm-unav-lbl");
      if (sp) sp.textContent = backLbl;
      btn.title = backTitle;
      if (btn.closest("#tvHeaderDock")) {
        if (atRoot) btn.setAttribute("data-at-root", "1");
        else btn.removeAttribute("data-at-root");
      }
    });
    document.querySelectorAll('[data-racm-nav="home"]').forEach((btn) => {
      const sp = btn.querySelector(".racm-unav-lbl");
      if (sp) sp.textContent = homeLbl;
      btn.title = homeTitle;
    });
  }

  function restoreNavSnap(snap) {
    if (!snap) return false;
    const api = getApi();
    isRestoringNavSnap = true;
    try {
      if (snap.kind === "drive") {
        openCourseDriveAtPath(snap.drivePath || []);
      } else {
        if (driveBrowserActive) hideCourseDriveBrowser();
        if (api && api.getState) {
          const st = api.getState();
          st.textbookSubMode = snap.textbookSubMode || "docs-drive";
          st.tbDriveScope = snap.tbDriveScope || "folders";
          st.lsDriveScope = snap.lsDriveScope || "folders";
          st.vdoDriveScope = snap.vdoDriveScope || "folders";
          st.activeDocId = snap.activeDocId || "HS1";
          st.activeHsModule = snap.activeHsModule || "HS1";
          st.hsdModule = snap.hsdModule || "HS1";
          st.hsdSlideDeckMod = snap.hsdSlideDeckMod || "HS1";
          st.hsdViewMode = snap.hsdViewMode || "slide";
          st.hsdDriveFolderOpen = Boolean(snap.hsdDriveFolderOpen);
          if (!window.RACM_HSD_ROOM_PAGE) {
            st.hsdLockedRoomId = Number(snap.hsdLockedRoomId) || 0;
          }
          st.sfSelectedId = snap.sfSelectedId || "";
          st.sfSubMode = snap.sfSubMode || "";
          st.epSection = snap.epSection || "all";
          st.surveyDesignSection = snap.surveyDesignSection || "all";
          st.manualChapterId = snap.manualChapterId || "ALL";
          st.practiceSub = snap.practiceSub || "qa";
          st.facultySub = snap.facultySub || "guides";
          if (snap.activeFacultyDocId) st.activeFacultyDocId = snap.activeFacultyDocId;

          const pracModEl = $("practiceModuleFilter");
          if (pracModEl && snap.practiceMod !== undefined) pracModEl.value = snap.practiceMod;
          document.querySelectorAll("[data-practice-sub]").forEach((b) =>
            b.setAttribute("aria-pressed", b.dataset.practiceSub === st.practiceSub ? "true" : "false")
          );
          document.querySelectorAll("[data-fac-sub]").forEach((b) =>
            b.setAttribute("aria-pressed", b.dataset.facSub === st.facultySub ? "true" : "false")
          );
          api.switchTab(snap.activeTab || "home", true);
        }
      }
      lastCapturedNavSnap = captureCurrentNavSnap();
      syncSubpageBar();
      syncUniversalNavLabels();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return true;
    } finally {
      isRestoringNavSnap = false;
    }
  }

  function isElementOpen(el) {
    return Boolean(el && !el.hidden && el.isConnected);
  }

  function closeAllOverlaysForMainHome() {
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      document.exitFullscreen().catch(() => {});
    }

    closeAllTvModals();

    if (window.RACM_PDF_PREVIEW && typeof window.RACM_PDF_PREVIEW.close === "function") {
      try { window.RACM_PDF_PREVIEW.close(); } catch (_) {}
    }
    if (window.RACM_ORIENTATION_LIVE) {
      try {
        if (typeof window.RACM_ORIENTATION_LIVE.closeTopOverlay === "function") window.RACM_ORIENTATION_LIVE.closeTopOverlay();
        if (typeof window.RACM_ORIENTATION_LIVE.closeParticipantModal === "function") window.RACM_ORIENTATION_LIVE.closeParticipantModal();
      } catch (_) {}
    }
    if (window.RACM_ORIENTATION_DECK && typeof window.RACM_ORIENTATION_DECK.close === "function") {
      try { window.RACM_ORIENTATION_DECK.close(); } catch (_) {}
    }
    if (window.RACM_ST1_DECK && typeof window.RACM_ST1_DECK.close === "function") {
      try { window.RACM_ST1_DECK.close(); } catch (_) {}
    }
    if (window.RACM_ST2_DECK && typeof window.RACM_ST2_DECK.close === "function") {
      try { window.RACM_ST2_DECK.close(); } catch (_) {}
    }
    if (window.RACM_HS2_DECK && typeof window.RACM_HS2_DECK.close === "function") {
      try { window.RACM_HS2_DECK.close(); } catch (_) {}
    }
    if (window.RACM_SPSS_DECK && typeof window.RACM_SPSS_DECK.close === "function") {
      try { window.RACM_SPSS_DECK.close(); } catch (_) {}
    }
    if (window.RACM_PANEL_DECK && typeof window.RACM_PANEL_DECK.close === "function") {
      try { window.RACM_PANEL_DECK.close(); } catch (_) {}
    }
    const qacEl = $("panelQaComposerModal");
    if (isElementOpen(qacEl)) {
      const cBtn = qacEl.querySelector('[data-qac-act="close"]');
      if (cBtn) cBtn.click();
      qacEl.hidden = true;
      document.body.classList.remove("psv-deck-open");
    }
    if (window.RACM_HSD_ROOM_QR && typeof window.RACM_HSD_ROOM_QR.closeRoomQrZoomModal === "function") {
      try { window.RACM_HSD_ROOM_QR.closeRoomQrZoomModal(); } catch (_) {}
    } else if ($("hsdRoomQrZoomModal")) {
      $("hsdRoomQrZoomModal").remove();
    }
    if (window.RACM_SECTION_TAKEAWAYS && typeof window.RACM_SECTION_TAKEAWAYS.closeTakeawayModal === "function") {
      try { window.RACM_SECTION_TAKEAWAYS.closeTakeawayModal(); } catch (_) {}
    }
    if (window.RACM_HE_VIDEO_BRIDGE && typeof window.RACM_HE_VIDEO_BRIDGE.closePlayer === "function") {
      try { window.RACM_HE_VIDEO_BRIDGE.closePlayer(); } catch (_) {}
    }

    document.querySelectorAll(".iq-modal-backdrop").forEach((el) => {
      el.hidden = true;
    });

    [
      "imageLightbox",
      "calendarEventModal",
      "studentQuickModal",
      "hsdSpotlightModal",
      "hsdKahootLobbyModal",
      "hsdGoogleDrivePickerModal",
      "hsdPptExportStudioModal",
      "globalSpotlightModal"
    ].forEach((id) => {
      const el = $(id);
      if (el) el.hidden = true;
    });

    document.querySelectorAll(".reader-paper.is-deck-theater").forEach((el) => {
      el.classList.remove("is-deck-theater");
    });

    const api = getApi();
    const st = (api && api.getState && api.getState()) || null;
    if (st) {
      st.hsdTheater = false;
      st.hsdFsGridOpen = false;
      st.hsdPptWindowMax = false;
      st.hsdLobbyOpen = false;
    }
    document.body.classList.remove("is-ppt-fullscreen-open", "is-ppt-window-max-open");
    const pptOv = $("pptPresentationOverlay");
    if (pptOv) pptOv.hidden = true;
  }

  function universalGoHome() {
    if (window.RACM_HSD_ROOM_PAGE || document.body.classList.contains("is-ppt-slideshare-window")) {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        document.exitFullscreen().catch(() => {});
      }
      window.location.href = "./";
      return;
    }

    const preSnap = captureCurrentNavSnap();
    if (preSnap.kind === "drive" || preSnap.activeTab !== "home") {
      pushNavSnapToStack(preSnap);
    }

    closeAllOverlaysForMainHome();
    if (driveBrowserActive) {
      isRestoringNavSnap = true;
      try {
        hideCourseDriveBrowser();
      } finally {
        isRestoringNavSnap = false;
      }
    }

    heroSessionOffset = 0;
    const api = getApi();
    isRestoringNavSnap = true;
    try {
      if (api && api.switchTab) {
        api.switchTab("home", true);
      }
    } finally {
      isRestoringNavSnap = false;
    }
    lastCapturedNavSnap = captureCurrentNavSnap();
    renderHomeLauncher();
    syncSubpageBar();
    syncUniversalNavLabels();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function universalGoBack(triggerEl) {
    // 1. Topmost Lightboxes, Popups & Modals (peel 1 layer at a time)
    const lb = $("imageLightbox");
    if (isElementOpen(lb)) {
      lb.hidden = true;
      return;
    }

    const roomQrModal = $("hsdRoomQrZoomModal");
    if (roomQrModal && roomQrModal.isConnected) {
      if (window.RACM_HSD_ROOM_QR && typeof window.RACM_HSD_ROOM_QR.closeRoomQrZoomModal === "function") {
        window.RACM_HSD_ROOM_QR.closeRoomQrZoomModal();
      } else {
        roomQrModal.remove();
      }
      return;
    }

    const orAux = $("orientLiveAuxOverlay");
    if (isElementOpen(orAux)) {
      if (window.RACM_ORIENTATION_LIVE && typeof window.RACM_ORIENTATION_LIVE.closeTopOverlay === "function") {
        window.RACM_ORIENTATION_LIVE.closeTopOverlay();
      } else {
        orAux.hidden = true;
      }
      return;
    }

    const orPart = $("orientParticipantModal");
    if (isElementOpen(orPart)) {
      if (window.RACM_ORIENTATION_LIVE && typeof window.RACM_ORIENTATION_LIVE.closeParticipantModal === "function") {
        window.RACM_ORIENTATION_LIVE.closeParticipantModal();
      } else {
        orPart.hidden = true;
      }
      return;
    }

    const pdfPv = $("gdrivePdfPreviewModal");
    if (isElementOpen(pdfPv)) {
      if (window.RACM_PDF_PREVIEW && typeof window.RACM_PDF_PREVIEW.close === "function") {
        window.RACM_PDF_PREVIEW.close();
      } else {
        pdfPv.hidden = true;
      }
      return;
    }

    const globSpot = $("globalSpotlightModal");
    if (isElementOpen(globSpot)) {
      globSpot.hidden = true;
      return;
    }

    const ktModal = $("ktModalBackdrop");
    if (isElementOpen(ktModal)) {
      const popCrumb = ktModal.querySelector('[data-kt-pop-history="1"]');
      if (popCrumb) {
        popCrumb.click();
      } else if (window.RACM_SECTION_TAKEAWAYS && typeof window.RACM_SECTION_TAKEAWAYS.closeTakeawayModal === "function") {
        window.RACM_SECTION_TAKEAWAYS.closeTakeawayModal();
      } else {
        ktModal.hidden = true;
      }
      return;
    }

    const iqOpen = document.querySelector(".iq-modal-backdrop:not([hidden])");
    if (iqOpen) {
      iqOpen.hidden = true;
      return;
    }

    const hsdSpot = $("hsdSpotlightModal");
    if (isElementOpen(hsdSpot)) {
      if (typeof hsdSpot._backToCellFn === "function") {
        const fn = hsdSpot._backToCellFn;
        hsdSpot._backToCellFn = null;
        fn();
      } else {
        hsdSpot.hidden = true;
      }
      return;
    }

    const pptExp = $("hsdPptExportStudioModal");
    if (isElementOpen(pptExp)) {
      pptExp.hidden = true;
      return;
    }

    const gdPicker = $("hsdGoogleDrivePickerModal");
    if (isElementOpen(gdPicker)) {
      const cBtn = gdPicker.querySelector(".gdrive-modal-close-btn");
      if (cBtn) cBtn.click();
      else gdPicker.hidden = true;
      return;
    }

    const hsdKahoot = $("hsdKahootLobbyModal");
    if (isElementOpen(hsdKahoot)) {
      hsdKahoot.hidden = true;
      const api = getApi();
      if (api && api.getState) api.getState().hsdLobbyOpen = false;
      return;
    }

    const stuQuick = $("studentQuickModal");
    if (isElementOpen(stuQuick)) {
      stuQuick.hidden = true;
      return;
    }

    const calEv = $("calendarEventModal");
    if (isElementOpen(calEv)) {
      calEv.hidden = true;
      return;
    }

    for (const tvMid of ["tvGlobalUploadModal", "tvEpisodeModal", "tvProfileModal"]) {
      const mEl = $(tvMid);
      if (mEl && mEl.isConnected) {
        mEl.remove();
        restoreHomeFocus();
        return;
      }
    }

    // Companion Video Dock if triggered inside it or when docked full-width
    const heDock = $("heVdoCompanionDock");
    if (isElementOpen(heDock) && ((triggerEl && heDock.contains(triggerEl)) || !heDock.classList.contains("is-pip"))) {
      if (window.RACM_HE_VIDEO_BRIDGE && typeof window.RACM_HE_VIDEO_BRIDGE.closePlayer === "function") {
        window.RACM_HE_VIDEO_BRIDGE.closePlayer();
      } else {
        heDock.hidden = true;
      }
      return;
    }

    // 2. Fullscreen Slide Decks & Presentation Overlays (peel sub-states first)
    const qacModal = $("panelQaComposerModal");
    if (isElementOpen(qacModal)) {
      const closeQac = qacModal.querySelector('[data-qac-act="close"]');
      if (closeQac) closeQac.click();
      else qacModal.hidden = true;
      return;
    }

    const psvModal = $("panelDeckModal");
    if (isElementOpen(psvModal)) {
      const pinZ = $("psvPinZoomModal");
      if (isElementOpen(pinZ)) {
        const cb = pinZ.querySelector('[data-psv-act="close-pin-zoom"]');
        if (cb) cb.click();
        else pinZ.hidden = true;
        return;
      }
      const qrM = $("psvQrModal");
      if (isElementOpen(qrM)) {
        const cb = qrM.querySelector('[data-psv-act="close-qr-modal"]');
        if (cb) cb.click();
        else qrM.hidden = true;
        return;
      }
      const modDr = $("psvModDrawer");
      if (isElementOpen(modDr)) {
        const cb = modDr.querySelector('[data-psv-act="toggle-mod-drawer"]');
        if (cb) cb.click();
        else modDr.hidden = true;
        return;
      }
      const stuDr = $("psvStuDrawer");
      if (isElementOpen(stuDr)) {
        const cb = stuDr.querySelector('[data-psv-act="toggle-stu-drawer"]');
        if (cb) cb.click();
        else stuDr.hidden = true;
        return;
      }
      if (window.RACM_PANEL_DECK && typeof window.RACM_PANEL_DECK.close === "function") {
        window.RACM_PANEL_DECK.close();
      } else {
        psvModal.hidden = true;
      }
      return;
    }

    const hs2Modal = $("hs2DeckModal");
    if (isElementOpen(hs2Modal)) {
      const hs2Qr = $("hs2QrZoomBackdrop");
      if (hs2Qr) {
        const b = $("hs2CloseQrZoomBtn");
        if (b) b.click();
        return;
      }
      const hs2Cg = $("hs2ClickerGuideBackdrop");
      if (hs2Cg) {
        const b = $("hs2CloseClickerGuideBtn");
        if (b) b.click();
        return;
      }
      const activeModeBtn = hs2Modal.querySelector("[data-hs2-vmode].is-active");
      const curMode = activeModeBtn ? activeModeBtn.getAttribute("data-hs2-vmode") : "deck";
      if (curMode !== "deck") {
        const deckBtn = hs2Modal.querySelector('[data-hs2-vmode="deck"]');
        if (deckBtn) {
          deckBtn.click();
          return;
        }
      }
      if (window.RACM_HS2_DECK && typeof window.RACM_HS2_DECK.close === "function") {
        window.RACM_HS2_DECK.close();
      } else {
        hs2Modal.hidden = true;
      }
      return;
    }

    const st1Modal = $("st1DeckModal");
    if (isElementOpen(st1Modal)) {
      const st1Qr = $("st1QrZoomBackdrop");
      if (st1Qr) {
        const b = $("st1CloseQrZoomBtn");
        if (b) b.click();
        return;
      }
      const st1Cg = $("st1ClickerGuideBackdrop");
      if (st1Cg) {
        const b = $("st1CloseClickerGuideBtn");
        if (b) b.click();
        return;
      }
      const exitFsBtn = st1Modal.querySelector('[data-st1-vdo-act="exit-fs"]');
      if (exitFsBtn) {
        exitFsBtn.click();
        return;
      }
      const activeModeBtn = st1Modal.querySelector("[data-st1-vmode].is-active");
      const curMode = activeModeBtn ? activeModeBtn.getAttribute("data-st1-vmode") : "deck";
      if (curMode !== "deck") {
        const deckBtn = st1Modal.querySelector('[data-st1-vmode="deck"]');
        if (deckBtn) {
          deckBtn.click();
          return;
        }
      }
      if (window.RACM_ST1_DECK && typeof window.RACM_ST1_DECK.close === "function") {
        window.RACM_ST1_DECK.close();
      } else {
        st1Modal.hidden = true;
      }
      return;
    }

    const orModal = $("orientationDeckModal");
    if (isElementOpen(orModal)) {
      const orCg = $("orCloseClickerGuideBtn");
      if (orCg) {
        orCg.click();
        return;
      }
      if (orModal.classList.contains("is-vdo-fullscreen-cinema")) {
        const exBtn = orModal.querySelector('[data-vdo-action="exit-fs-cinema"]');
        if (exBtn) exBtn.click();
        return;
      }
      const activeModeBtn = orModal.querySelector("[data-or-vmode].is-active");
      const curMode = activeModeBtn ? activeModeBtn.getAttribute("data-or-vmode") : "deck";
      if (curMode !== "deck") {
        const deckBtn = orModal.querySelector('[data-or-vmode="deck"]');
        if (deckBtn) {
          deckBtn.click();
          return;
        }
      }
      if (window.RACM_ORIENTATION_DECK && typeof window.RACM_ORIENTATION_DECK.close === "function") {
        window.RACM_ORIENTATION_DECK.close();
      } else {
        orModal.hidden = true;
      }
      return;
    }

    const spssModal = $("spssDeckModal");
    if (isElementOpen(spssModal)) {
      const activeModeBtn = spssModal.querySelector("[data-spss-vmode].is-active");
      const curMode = activeModeBtn ? activeModeBtn.getAttribute("data-spss-vmode") : "deck";
      if (curMode !== "deck") {
        const deckBtn = spssModal.querySelector('[data-spss-vmode="deck"]');
        if (deckBtn) {
          deckBtn.click();
          return;
        }
      }
      if (window.RACM_SPSS_DECK && typeof window.RACM_SPSS_DECK.close === "function") {
        window.RACM_SPSS_DECK.close();
      } else {
        spssModal.hidden = true;
      }
      return;
    }

    const pptOv = $("pptPresentationOverlay");
    if (isElementOpen(pptOv)) {
      const fsGridClose = pptOv.querySelector(".ppt-fs-grid-head .ppt-fs-tool-btn");
      if (fsGridClose) {
        fsGridClose.click();
        return;
      }
      if (document.body.classList.contains("is-ppt-slideshare-window")) {
        if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
          document.exitFullscreen().catch(() => {});
          return;
        }
        const closeRead = pptOv.querySelector(".ppt-reading-top-right .ppt-reading-top-btn:last-child");
        if (closeRead) closeRead.click();
        else if (window.history.length > 1) window.history.back();
        else window.location.href = "./";
        return;
      }
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      return;
    }

    if (document.body.classList.contains("is-ppt-window-max-open")) {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      return;
    }

    const proseTheater = document.querySelector(".reader-paper.is-deck-theater");
    if (proseTheater) {
      if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
        document.exitFullscreen().catch(() => {});
      }
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      proseTheater.classList.remove("is-deck-theater");
      return;
    }

    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      document.exitFullscreen().catch(() => {});
      return;
    }

    // 3. Pop 1 Step from In-App Navigation History Stack
    const curSnap = captureCurrentNavSnap();
    while (navHistoryStack.length > 0) {
      const prevSnap = navHistoryStack.pop();
      if (isSameNavSnap(prevSnap, curSnap)) continue;
      if (restoreNavSnap(prevSnap)) return;
    }

    // 4. Smart Hierarchical 1-Step Fallback (when opened via deep link or fresh load)
    if (driveBrowserActive) {
      if (drivePath.length > 0) {
        openCourseDriveAtPath(drivePath.slice(0, -1));
      } else {
        hideCourseDriveBrowser();
        syncSubpageBar();
        syncUniversalNavLabels();
      }
      return;
    }

    const api = getApi();
    const st = (api && api.getState && api.getState()) || {};
    const curTab = st.activeTab || "home";

    if (window.RACM_HSD_ROOM_PAGE) {
      if (window.RACM_LIVE_CLASSROOM && typeof window.RACM_LIVE_CLASSROOM.leaveCurrentRoom === "function") {
        window.RACM_LIVE_CLASSROOM.leaveCurrentRoom();
      }
      if (window.history.length > 1 && document.referrer) {
        window.history.back();
      } else {
        window.location.href = "./#hs-discussion";
      }
      return;
    }

    if (curTab === "textbooks") {
      const subMode = st.textbookSubMode || "docs-drive";
      if (subMode === "doc-reader") {
        if (st.activeHsModule === "ST1" && api && api.openSystemsForum) {
          api.openSystemsForum("w1-d1-st");
        } else if (api && api.openTextbookDriveFolder) {
          api.openTextbookDriveFolder(st.activeHsModule || "HS1");
        }
        return;
      }
      if (
        (subMode === "docs-drive" && st.tbDriveScope === "module") ||
        (subMode === "lecture-slides" && st.lsDriveScope === "module") ||
        (subMode === "vdo-lecture" && st.vdoDriveScope === "module")
      ) {
        if (subMode === "lecture-slides" && api && api.openHsLectureSlides) api.openHsLectureSlides("FOLDERS");
        else if (subMode === "vdo-lecture" && api && api.openHsVdoLecture) api.openHsVdoLecture("FOLDERS");
        else if (api && api.openTextbookDriveFolder) api.openTextbookDriveFolder("FOLDERS");
        return;
      }
    } else if (curTab === "systems-forum" && st.sfSelectedId) {
      if (api && api.openSystemsForum) {
        api.openSystemsForum("");
        return;
      }
    } else if (curTab === "hs-discussion" && !st.hsdDriveFolderOpen) {
      st.hsdLockedRoomId = 0;
      if (window.RACM_LIVE_CLASSROOM && typeof window.RACM_LIVE_CLASSROOM.leaveCurrentRoom === "function") {
        window.RACM_LIVE_CLASSROOM.leaveCurrentRoom();
      }
      if (api && api.switchTab) api.switchTab("hs-discussion", true);
      return;
    } else if (curTab === "epidemiology" && st.epSection && st.epSection !== "all") {
      if (api && api.setEpidemiologySection) {
        api.setEpidemiologySection("all");
        syncSubpageBar();
        return;
      }
    } else if (curTab === "survey-design" && st.surveyDesignSection && st.surveyDesignSection !== "all") {
      if (api && api.setSurveyDesignSection) {
        api.setSurveyDesignSection("all");
        syncSubpageBar();
        return;
      }
    } else if (curTab === "manual" && st.manualChapterId && st.manualChapterId !== "ALL") {
      st.manualChapterId = "ALL";
      if (api && api.switchTab) api.switchTab("manual", true);
      return;
    }

    if (curTab !== "home") {
      navigateTvTab("home");
      restoreHomeFocus();
      return;
    }

    if (window.history.length > 1 && document.referrer) {
      window.history.back();
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function bindUniversalNavDelegation() {
    if (universalNavDelegationBound) return;
    universalNavDelegationBound = true;
    document.addEventListener(
      "click",
      (ev) => {
        const btn = ev.target && ev.target.closest ? ev.target.closest("[data-racm-nav]") : null;
        if (!btn) return;
        ev.preventDefault();
        ev.stopPropagation();
        const act = btn.getAttribute("data-racm-nav");
        if (act === "home") {
          universalGoHome();
        } else if (act === "back") {
          universalGoBack(btn);
        }
      },
      true
    );
  }

  window.RACM_UNIVERSAL_NAV = {
    goBack: universalGoBack,
    goHome: universalGoHome,
    renderPairHtml: renderUniversalNavPairHtml,
    createPairDOM: createUniversalNavPairDOM,
    recordTransition: recordNavStateTransition,
    syncLabels: syncUniversalNavLabels
  };

  window.RACM_TV_LAUNCHER = {
    openCourseDriveAtPath,
    openEpisodeModal,
    openGlobalUploadModal,
    syncUploadCountBadge,
    refreshHeroTimetable: (force) => renderHeroStageOnly({ force: Boolean(force), preserveFocus: true }),
    getHeroTimetableSnapshot
  };

  function tickHeroAutoSync() {
    const homePanel = $("panel-home");
    if (!homePanel || homePanel.hidden || document.hidden) return;
    renderHeroStageOnly({ preserveFocus: true });
  }

  function bootTvInterface() {
    bindUniversalNavDelegation();
    if (document.body.classList.contains("is-ppt-slideshare-window")) {
      syncUniversalNavLabels();
      return;
    }
    ensureHomePanelExists();
    ensureDrivePanelExists();
    mountTvTopCapsule();
    syncTopBarLabels();
    mountSubpageEnhancements();
    renderHomeLauncher();
    syncViewModeSwitchUI();
    syncSubpageBar();
    syncProfilePill();
    initTvRemoteNavigation();
    lastCapturedNavSnap = captureCurrentNavSnap();
    syncUniversalNavLabels();

    if (heroAutoSyncTimer) clearInterval(heroAutoSyncTimer);
    heroAutoSyncTimer = setInterval(tickHeroAutoSync, 30000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) tickHeroAutoSync();
    });
    window.addEventListener("focus", tickHeroAutoSync);

    try {
      const urlP = new URLSearchParams(window.location.search);
      const upParam = urlP.get("upload");
      const driveParam = urlP.get("drive");
      if (driveParam) {
        if (driveParam.toUpperCase() === "ST1" || /^HS[1-6]$/i.test(driveParam)) {
          openCourseDriveAtPath(["health-systems", driveParam.toUpperCase()]);
        } else {
          openCourseDriveAtPath(["health-systems"]);
        }
      } else if (upParam) {
        const upMap = {
          ST1: "w1-d1-st",
          HS1: "w1-d2-hs1",
          HS2: "w2-d1-hs2",
          HS3: "w2-d1-hs3",
          HS4: "w2-d2-hs4",
          HS5: "w2-d2-hs5",
          HS6: "w3-d1-hs6"
        };
        const targetSid = upMap[String(upParam).toUpperCase()] || (upParam === "1" ? "w1-d1-st" : upParam);
        setTimeout(() => openGlobalUploadModal(targetSid), 80);
      }
    } catch (_) {}

    window.addEventListener("racm:tabchange", () => {
      recordNavStateTransition();
      syncViewModeSwitchUI();
      syncSubpageBar();
      syncProfilePill();
      const api = getApi();
      if (api && api.getState && api.getState().activeTab === "home") {
        renderHeroStageOnly({ force: true, preserveFocus: true });
      }
    });

    window.addEventListener("racm:hsdstatechange", () => {
      recordNavStateTransition();
      syncViewModeSwitchUI();
      syncSubpageBar();
      syncProfilePill();
    });

    window.addEventListener("racm:epstatechange", () => {
      recordNavStateTransition();
      syncSubpageBar();
    });

    window.addEventListener("racm:surveydesignstatechange", () => {
      recordNavStateTransition();
      syncSubpageBar();
    });

    window.addEventListener("racm:subviewchange", () => {
      recordNavStateTransition();
      syncSubpageBar();
    });

    window.addEventListener("racm:profilechange", () => {
      heroSessionOffset = 0;
      syncProfilePill();
      const api = getApi();
      if (!api || !api.getState || api.getState().activeTab === "home") {
        renderHomeLauncher();
      } else {
        renderHeroStageOnly({ force: true });
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootTvInterface);
  } else {
    bootTvInterface();
  }
})();
