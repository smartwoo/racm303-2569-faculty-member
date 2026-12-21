/* ==========================================================================
   RACM 303 (2569) — ST2: System Archetypes Interactive Keynote Deck Engine
   48 Slides · 16:9 Stage · Animated SVG Sub-Steps · Live Capability Trap Sim
   Workshop Timer · 6-Case Diagnostic Quiz · Role-Aware Facilitator Key Drawer
   ========================================================================== */
(function () {
  "use strict";

  const ROLE = window.PORTAL_ROLE === "faculty" ? "faculty" : "student";
  const ASSET_VER = "20261221st2v1";
  const PDF_SLIDES_HREF = `exports/pdf/RACM303_2569_ST2_System_Archetypes_Slides.pdf?v=${ASSET_VER}`;
  const PPTX_SLIDES_HREF = `exports/pptx/RACM303_2569_ST2_System_Archetypes_Slides.pptx?v=${ASSET_VER}`;
  const PDF_SUMMARY_HREF = `exports/pdf/RACM303_2569_ST2_System_Archetypes_Summary.pdf?v=${ASSET_VER}`;
  const PDF_WORKSHEET_HREF = `exports/pdf/RACM303_2569_ST2_System_Archetypes_Worksheet.pdf?v=${ASSET_VER}`;
  const PDF_FACKEY_HREF = `exports/pdf/RACM303_2569_ST2_Facilitator_Key.pdf?v=${ASSET_VER}`;

  const DATA = window.RACM_ST2_DATA;
  const SVG = window.RACM_ST2_SVG;
  if (!DATA || !SVG) {
    console.warn("[ST2] Missing st2_data.js or st2_diagrams.js");
    return;
  }

  const state = {
    isOpen: false,
    exportMode: false,
    slideIdx: 0,
    subStep: 1,
    theme: loadTheme(),
    notesOpen: false,
    overviewOpen: false,
    dlMenuOpen: false,
    laserActive: false,
    blackoutActive: false,
    quizIdx: 0,
    quizAnswers: loadQuiz(),
    // Capability Trap Live Simulator state
    sim: {
      preset: "balanced",
      harderBias: 0.55,    // 0 = max Work Smarter, 1 = max Work Harder
      improveDelay: 6,     // months delay before capability rises
      pressure: 1.0        // demand pressure multiplier
    },
    // Workshop Timer state
    timer: {
      remainingSec: 300,
      presetSec: 300,
      running: false,
      intervalId: null,
      floating: false
    }
  };

  function loadTheme() {
    try {
      const s = localStorage.getItem("racm303_io_clean_theme");
      if (s === "dark" || s === "light") return s;
    } catch (_) {}
    return "light";
  }

  function saveTheme(t) {
    try { localStorage.setItem("racm303_io_clean_theme", t); } catch (_) {}
  }

  function loadQuiz() {
    try { return JSON.parse(localStorage.getItem("racm303_st2_quiz_v1") || "{}") || {}; }
    catch (_) { return {}; }
  }

  function saveQuiz() {
    try { localStorage.setItem("racm303_st2_quiz_v1", JSON.stringify(state.quizAnswers)); } catch (_) {}
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  // Ensure Google Fonts are present for crisp Thai typography
  function ensureFonts() {
    if (document.getElementById("st2GoogleFonts")) return;
    const link = document.createElement("link");
    link.id = "st2GoogleFonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Anuphan:wght@400;500;600;700;800&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=JetBrains+Mono:wght@500;700;800&display=swap";
    document.head.appendChild(link);
  }

  // =========================================================================
  // CAPABILITY TRAP DISCRETE-TIME MODEL (Repenning & Sterman, 2001/2002)
  // Captures the genuine "Worse-Before-Better" valley vs Fire-Fighting Spiral
  // =========================================================================
  function runCapabilitySim(params) {
    const T = 60; // 60 months
    const hBias = Math.max(0.1, Math.min(0.96, Number(params.harderBias)));
    const delay = Math.max(2, Math.min(18, Math.round(Number(params.improveDelay))));
    const demand = 100 * Number(params.pressure || 1.0);

    let cap = 100;         // initial process capability
    const investPipe = new Array(T + delay + 2).fill(0);
    const perfArr = [];
    const capArr = [];
    const baseInvest = 0.08 * demand * (1 - hBias); // steady baseline

    for (let i = 0; i < delay; i += 1) investPipe[i] = 0.04;

    for (let t = 0; t < T; t += 1) {
      // Total staff time = 1.0 split between workTime and improveTime
      const gap = Math.max(-20, demand - (cap * 0.96));
      const urgency = Math.max(0, Math.min(1, gap / 50));

      // Work Harder steals time from improvement when hBias is high
      const workShare = Math.min(0.985, Math.max(0.55, 0.72 + (hBias - 0.5) * 0.42 + urgency * hBias * 0.14));
      const improveShare = 1 - workShare;

      // Short-term throughput boost from working harder (diminishing returns + fatigue)
      const effortBoost = 0.55 + workShare * 0.58;
      // Performance = Capability * effortBoost (immediately drops when staff shifts to improvement!)
      const perf = Math.max(25, Math.min(165, cap * effortBoost * (1 / (0.85 + 0.15 * params.pressure))));

      // Capability dynamics: natural erosion + overwork erosion + delayed improvement gain
      const decay = 0.017 * cap + (workShare > 0.80 ? (workShare - 0.80) * 14.5 : 0);
      const addedInvest = improveShare * 9.8 + baseInvest * 0.012;
      investPipe[t + delay] = addedInvest;
      const maturedGain = investPipe[t];

      cap = Math.max(36, Math.min(150, cap + maturedGain - decay));

      perfArr.push(perf);
      capArr.push(cap);
    }

    return {
      T,
      demand,
      perf: perfArr,
      cap: capArr,
      finalPerf: Math.round(perfArr[T - 1]),
      finalCap: Math.round(capArr[T - 1]),
      minEarlyPerf: Math.round(Math.min(...perfArr.slice(0, Math.min(16, T))))
    };
  }

  function renderSimSvg(res) {
    const W = 780, H = 345, PL = 52, PR = 24, PT = 28, PB = 44;
    const iw = W - PL - PR, ih = H - PT - PB;
    const maxY = 160, minY = 20;
    const xOf = (t) => PL + (t / (res.T - 1)) * iw;
    const yOf = (v) => PT + (1 - (Math.max(minY, Math.min(maxY, v)) - minY) / (maxY - minY)) * ih;

    const gridYs = [40, 60, 80, 100, 120, 140];
    const grid = gridYs
      .map((g) => `<line x1="${PL}" y1="${yOf(g)}" x2="${W - PR}" y2="${yOf(g)}" stroke="var(--st2-border)" stroke-width="1"/>
        <text x="${PL - 8}" y="${yOf(g) + 4}" text-anchor="end" font-family="var(--st2-font-mono)" font-size="10.5" fill="var(--st2-muted)">${g}</text>`)
      .join("");
    const xTicks = [0, 12, 24, 36, 48, 59]
      .map((m) => `<line x1="${xOf(m)}" y1="${PT}" x2="${xOf(m)}" y2="${H - PB}" stroke="var(--st2-border)" stroke-width="0.8" stroke-dasharray="3 4"/>
        <text x="${xOf(m)}" y="${H - PB + 18}" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" fill="var(--st2-muted)">${m === 59 ? 60 : m} ด.</text>`)
      .join("");

    const dPerf = res.perf.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const dCap = res.cap.map((v, i) => `${i === 0 ? "M" : "L"}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(" ");
    const refY = yOf(100);

    // Highlight worse-before-better dip if finalPerf > 102 and minEarlyPerf < 98
    let dipNote = "";
    if (res.finalPerf >= 105 && res.minEarlyPerf < 99) {
      const dipIdx = res.perf.slice(0, 18).indexOf(Math.min(...res.perf.slice(0, 18)));
      dipNote = `<circle cx="${xOf(dipIdx)}" cy="${yOf(res.perf[dipIdx])}" r="6" fill="var(--st2-delay)" stroke="var(--st2-canvas)" stroke-width="2"/>
        <text x="${Math.max(PL + 60, xOf(dipIdx) + 10)}" y="${yOf(res.perf[dipIdx]) + 18}" font-family="var(--st2-font-display)" font-size="11" font-weight="700" fill="var(--st2-delay)">หุบเขา Worse-Before-Better (${Math.round(res.perf[dipIdx])})</text>`;
    }

    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;">
      ${grid}${xTicks}
      <line x1="${PL}" y1="${refY}" x2="${W - PR}" y2="${refY}" stroke="var(--st2-muted)" stroke-width="1.4" stroke-dasharray="6 4"/>
      <text x="${W - PR - 4}" y="${refY - 6}" text-anchor="end" font-family="var(--st2-font-mono)" font-size="10" font-weight="700" fill="var(--st2-muted)">ฐานเริ่มต้น (100)</text>
      <path d="${dCap}" fill="none" stroke="var(--st2-b)" stroke-width="3" stroke-dasharray="7 4"/>
      <path d="${dPerf}" fill="none" stroke="var(--st2-exit)" stroke-width="3.6" stroke-linejoin="round"/>
      ${dipNote}
      <g transform="translate(${PL + 10}, ${PT - 14})">
        <line x1="0" y1="0" x2="22" y2="0" stroke="var(--st2-exit)" stroke-width="3.5"/>
        <text x="28" y="4" font-family="var(--st2-font-display)" font-size="11.5" font-weight="700" fill="var(--st2-ink)">ผลงานจริง (Performance)</text>
        <line x1="205" y1="0" x2="227" y2="0" stroke="var(--st2-b)" stroke-width="3" stroke-dasharray="6 3"/>
        <text x="233" y="4" font-family="var(--st2-font-display)" font-size="11.5" font-weight="700" fill="var(--st2-ink)">ขีดความสามารถระบบ (Capability)</text>
      </g>
      <text x="${W / 2}" y="${H - 8}" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" fill="var(--st2-muted)">เวลาจำลอง (เดือนที่ 0 – 60) · Delay = ${state.sim.improveDelay} เดือน</text>
    </svg>`;
  }

  // =========================================================================
  // SLIDE RENDERERS
  // =========================================================================
  function renderCard(c) {
    const body = c.items
      ? `<ul>${c.items.map((it) => `<li>${it}</li>`).join("")}</ul>`
      : `<p>${c.p || ""}</p>`;
    return `<div class="st2-card ${c.tone || ""}">
      ${c.k ? `<div class="st2-card-k">${c.k}</div>` : ""}
      <h3>${c.h || ""}</h3>
      ${body}
      ${c.foot ? `<div style="margin-top:auto;padding-top:6px;font-family:var(--st2-font-mono);font-size:10.5px;color:var(--st2-muted);">${c.foot}</div>` : ""}
    </div>`;
  }

  function renderTimerWidget(presetSec, label) {
    const rem = state.timer.presetSec === presetSec ? state.timer.remainingSec : presetSec;
    return `<div class="st2-stage-timer">
      <div style="font-family:var(--st2-font-mono);font-size:11px;font-weight:700;letter-spacing:0.06em;color:var(--st2-muted);text-transform:uppercase;">${esc(label || "WORKSHOP TIMER")}</div>
      <div class="st2-timer-digits ${rem <= 30 && rem > 0 ? "is-low" : ""}" id="st2TimerDigits">${formatTime(rem)}</div>
      <div class="st2-timer-btns">
        <button type="button" class="st2-btn is-active" id="st2TimerStartBtn">${state.timer.running ? "⏸ หยุดชั่วคราว" : "▶ เริ่มจับเวลา"}</button>
        <button type="button" class="st2-btn" id="st2TimerResetBtn">↺ รีเซ็ต (${formatTime(presetSec)})</button>
        <button type="button" class="st2-btn" data-st2-tadd="60">+1 น.</button>
        <button type="button" class="st2-btn" data-st2-tadd="-60">−1 น.</button>
      </div>
    </div>`;
  }

  function renderSlideBody(slide, idx) {
    const step = state.exportMode ? 99 : state.subStep;
    const isCover = slide.layout === "cover";
    const isDiv = slide.layout === "divider";

    if (isCover) {
      return `<div class="st2-cover">
        <div>
          <div class="st2-cover-badge">${esc(slide.kicker)}</div>
          <h1 class="st2-cover-h1"><span>ST2 ·</span> ${esc(slide.title)}</h1>
          <div class="st2-cover-th">${esc(slide.titleTh).replace(/\n/g, "<br>")}</div>
          <p class="st2-cover-desc">${esc(slide.desc)}</p>
          <div class="st2-cover-meta">
            ${slide.meta.map((m) => `<div class="st2-meta-item"><strong>${esc(m.k)}</strong><span>${esc(m.v)}</span></div>`).join("")}
          </div>
        </div>
        <div class="st2-cover-art">${SVG.renderCLD("hero", { uid: `hero-${idx}` })}</div>
      </div>`;
    }

    if (isDiv) {
      return `<div class="st2-divider">
        <div class="st2-div-num">${esc(slide.divNum)}</div>
        <h2 class="st2-div-title">${esc(slide.title)}</h2>
        <p class="st2-div-sub">${esc(slide.sub)}</p>
        <div class="st2-div-chips">${(slide.chips || []).map((c) => `<span class="st2-chip ${c.tone || ""}">${esc(c.txt)}</span>`).join("")}</div>
      </div>`;
    }

    if (slide.layout === "roadmap") {
      return `<div>
        <div class="st2-timeline">
          ${slide.segments.map((s) => `<div class="st2-tl-seg ${s.tone || ""}">
            <span class="st2-tl-min">${esc(s.min)}</span>
            <span class="st2-tl-name">${esc(s.name)}</span>
            <span class="st2-tl-sub">${esc(s.sub)}</span>
          </div>`).join("")}
        </div>
        <div class="st2-grid-3">${slide.cards.map(renderCard).join("")}</div>
      </div>`;
    }

    if (slide.layout === "svgFull") {
      return `<div style="display:flex;flex-direction:column;gap:12px;height:100%;min-height:0;">
        <div class="st2-cld-card" style="flex:1 1 auto;min-height:0;">
          <div class="st2-svg-wrap">${SVG.renderCLD(slide.svgKind, { uid: `${slide.id}` })}</div>
        </div>
        ${slide.callout ? `<div class="st2-callout" style="font-size:14px;padding:11px 16px;">${slide.callout}</div>` : ""}
      </div>`;
    }

    if (slide.layout === "archetype") {
      const hintTxt = slide.stepHints
        ? slide.stepHints[Math.min(slide.stepHints.length - 1, Math.max(0, step - 1))]
        : "";
      return `<div class="st2-arch-grid">
        <div class="st2-cld-card">
          <div class="st2-cld-card-head">
            <span class="st2-cld-card-label">Causal Loop Diagram (CLD)</span>
            <div class="st2-legend-inline">
              <span class="st2-leg-dot is-r">↻ R เสริมแรง</span>
              <span class="st2-leg-dot is-b">⟲ B ต้านกลับ</span>
              <span class="st2-leg-dot is-d">|| ล่าช้า</span>
              <span>+≡s / −≡o</span>
            </div>
          </div>
          <div class="st2-svg-wrap">${SVG.renderCLD(slide.svgKind, { uid: `${slide.id}`, step })}</div>
          ${slide.maxSteps > 1 && !state.exportMode ? `<div class="st2-step-hint-bar">
            <span>${esc(hintTxt)}</span>
            <span class="st2-step-tag">ขั้น ${Math.min(step, slide.maxSteps)} / ${slide.maxSteps} · กด → เพื่อเผยวงจรต่อ</span>
          </div>` : ""}
        </div>
        <div class="st2-arch-rail">
          <div class="st2-bot-box">
            <div class="st2-bot-title"><span>Behavior Over Time (BOT)</span><span>พลวัตตามเวลา</span></div>
            ${SVG.renderBOT(slide.botKind)}
          </div>
          <div class="st2-info-card is-case">
            <strong class="st2-ic-lbl">● กรณีศึกษาสุขภาพ / คลินิก</strong>
            <p>${slide.story}</p>
          </div>
          <div class="st2-info-card is-warn">
            <strong class="st2-ic-lbl">▲ สัญญาณเตือนล่วงหน้า</strong>
            <p>${slide.warning}</p>
          </div>
          <div class="st2-info-card is-exit">
            <strong class="st2-ic-lbl">★ จุดคานงัด / ทางออก</strong>
            <p>${slide.leverage}</p>
          </div>
        </div>
      </div>`;
    }

    if (slide.layout === "archetypeWide") {
      const hintTxt = slide.stepHints
        ? slide.stepHints[Math.min(slide.stepHints.length - 1, Math.max(0, step - 1))]
        : "";
      return `<div class="st2-arch-grid" style="grid-template-columns:1.38fr 1fr;">
        <div class="st2-cld-card">
          <div class="st2-cld-card-head">
            <span class="st2-cld-card-label">Applied Systems Map</span>
            <div class="st2-legend-inline">
              <span class="st2-leg-dot is-r">↻ R</span>
              <span class="st2-leg-dot is-b">⟲ B</span>
              <span class="st2-leg-dot is-d">|| Delay</span>
            </div>
          </div>
          <div class="st2-svg-wrap">${SVG.renderCLD(slide.svgKind, { uid: `${slide.id}`, step })}</div>
          ${slide.maxSteps > 1 && !state.exportMode ? `<div class="st2-step-hint-bar">
            <span>${esc(hintTxt)}</span>
            <span class="st2-step-tag">ขั้น ${Math.min(step, slide.maxSteps)} / ${slide.maxSteps}</span>
          </div>` : ""}
        </div>
        <div class="st2-arch-rail" style="justify-content:center;gap:11px;">
          ${slide.bullets.map((b, bi) => `<div class="st2-info-card ${bi === 3 ? "is-exit" : bi === 1 ? "is-trap" : bi === 2 ? "is-warn" : "is-case"}">
            <strong class="st2-ic-lbl">${esc(b.k)}</strong>
            <p>${b.v}</p>
          </div>`).join("")}
        </div>
      </div>`;
    }

    if (slide.layout === "cards3") {
      return `<div style="display:flex;flex-direction:column;gap:16px;">
        <div class="st2-grid-3">${slide.cards.map(renderCard).join("")}</div>
        ${slide.callout ? `<div class="st2-callout">${slide.callout}</div>` : ""}
      </div>`;
    }

    if (slide.layout === "twoCol") {
      return `<div style="display:flex;flex-direction:column;gap:16px;">
        <div class="st2-grid-2">${renderCard(slide.left)}${renderCard(slide.right)}</div>
        ${slide.callout ? `<div class="st2-callout is-e">${slide.callout}</div>` : ""}
      </div>`;
    }

    if (slide.layout === "table" || slide.layout === "compactTable") {
      const cls = slide.layout === "compactTable" ? "st2-table is-compact" : "st2-table";
      return `<div class="st2-table-wrap"><table class="${cls}">
        <thead><tr>${slide.headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${slide.rows.map((r) => `<tr>${r.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>`;
    }

    if (slide.layout === "prompt") {
      return `<div class="st2-grid-2" style="align-items:center;gap:26px;">
        <div style="display:flex;flex-direction:column;gap:14px;">
          ${slide.questions.map((q) => `<div class="st2-callout" style="font-size:18px;line-height:1.58;padding:18px 22px;">${q}</div>`).join("")}
        </div>
        ${renderTimerWidget(slide.timerPresetSec || 120, "DISCUSSION TIMER")}
      </div>`;
    }

    if (slide.layout === "break") {
      return `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;height:100%;">
        ${renderTimerWidget(slide.timerPresetSec || 900, "พักเบรก 15 นาที · กลับมาเวลา 14.20 น.")}
        <div class="st2-div-chips">
          <span class="st2-chip is-v">Act III ถัดไป: Escalation</span>
          <span class="st2-chip is-d">Success to the Successful</span>
          <span class="st2-chip is-b">Tragedy of the Commons + Ostrom</span>
          <span class="st2-chip is-e">Accidental Adversaries</span>
        </div>
      </div>`;
    }

    if (slide.layout === "simulator") {
      const res = runCapabilitySim(state.sim);
      const isTrap = res.finalPerf < 88;
      const isWin = res.finalPerf >= 106;
      const verdict = isWin
        ? `<strong style="color:var(--st2-exit);">✓ หลุดพ้นกับดัก!</strong> ผลงานช่วงแรกชะลอตัวลงเหลือ <strong>${res.minEarlyPerf}</strong> (Worse-Before-Better) แต่ Capability ไต่ถึง <strong>${res.finalCap}</strong> และผลงานพุ่งแตะ <strong>${res.finalPerf}</strong>!`
        : isTrap
        ? `<strong style="color:var(--st2-r);">⚠ ติด Capability Trap!</strong> การเร่งงานระยะสั้นกัดกิน Capability ดิ่งเหลือ <strong>${res.finalCap}</strong> จนผลงานตกลงถาวรเหลือ <strong>${res.finalPerf}</strong>`
        : `<strong style="color:var(--st2-delay);">◐ ปริ่มขอบเหว:</strong> ระบบประคองตัวได้แต่ยังไม่สร้างขีดความสามารถก้าวกระโดด (Capability = ${res.finalCap}, Performance = ${res.finalPerf}) — ลองลด Work Harder!`;
      return `<div class="st2-sim-grid">
        <div class="st2-sim-controls">
          <div style="font-family:var(--st2-font-mono);font-size:10.5px;font-weight:700;color:var(--st2-muted);text-transform:uppercase;">เลือกสถานการณ์สำเร็จรูป (PRESETS)</div>
          <div class="st2-preset-row">
            <button type="button" class="st2-preset-btn is-r ${state.sim.preset === "harder" ? "is-active" : ""}" data-st2-preset="harder">🔥 Fire-Fighting (Work Harder 90%)</button>
            <button type="button" class="st2-preset-btn ${state.sim.preset === "balanced" ? "is-active" : ""}" data-st2-preset="balanced">⚖️ ครึ่งๆ กลางๆ (Balanced 55%)</button>
            <button type="button" class="st2-preset-btn is-e ${state.sim.preset === "smarter" ? "is-active" : ""}" data-st2-preset="smarter">🛡️ Protected Work Smarter (22%)</button>
          </div>
          <div class="st2-slider-row">
            <label>สัดส่วน Work Harder (เร่งงาน) <span class="val">${Math.round(state.sim.harderBias * 100)}%</span></label>
            <input type="range" min="15" max="92" value="${Math.round(state.sim.harderBias * 100)}" id="st2SimHarder" />
          </div>
          <div class="st2-slider-row">
            <label>ความล่าช้าก่อนเห็นผล (Delay ||) <span class="val">${state.sim.improveDelay} ด.</span></label>
            <input type="range" min="2" max="16" value="${state.sim.improveDelay}" id="st2SimDelay" />
          </div>
          <div class="st2-slider-row">
            <label>แรงกดดันปริมาณผู้ป่วย (Demand) <span class="val">${Math.round(state.sim.pressure * 100)}%</span></label>
            <input type="range" min="80" max="135" value="${Math.round(state.sim.pressure * 100)}" id="st2SimPressure" />
          </div>
          <div class="st2-sim-kpis">
            <div class="st2-sim-kpi"><strong style="color:var(--st2-delay);">${res.minEarlyPerf}</strong><span>จุดต่ำสุดช่วงแรก</span></div>
            <div class="st2-sim-kpi"><strong style="color:var(--st2-b);">${res.finalCap}</strong><span>Capability ด.60</span></div>
            <div class="st2-sim-kpi"><strong style="color:${isWin ? "var(--st2-exit)" : isTrap ? "var(--st2-r)" : "var(--st2-ink)"};">${res.finalPerf}</strong><span>ผลงาน ด.60</span></div>
          </div>
        </div>
        <div class="st2-sim-plot">
          <div style="flex:1 1 auto;min-height:0;">${renderSimSvg(res)}</div>
          <div class="st2-sim-verdict">${verdict}</div>
        </div>
      </div>`;
    }

    if (slide.layout === "quiz") {
      const q = DATA.QUIZ_CASES[state.quizIdx] || DATA.QUIZ_CASES[0];
      const chosen = state.quizAnswers[q.id];
      const isAnswered = chosen !== undefined;
      const rightCount = DATA.QUIZ_CASES.filter((c) => state.quizAnswers[c.id] === c.correct).length;
      const facHint = ROLE === "faculty" && window.RACM_ST2_FACILITATOR_KEY && window.RACM_ST2_FACILITATOR_KEY.quizDebrief
        ? window.RACM_ST2_FACILITATOR_KEY.quizDebrief[q.id]
        : null;
      return `<div class="st2-quiz-shell">
        <div class="st2-quiz-tabs">
          ${DATA.QUIZ_CASES.map((c, ci) => {
            const ans = state.quizAnswers[c.id];
            const cls = ci === state.quizIdx ? "is-active" : ans === c.correct ? "is-right" : ans !== undefined ? "is-wrong" : "";
            return `<button type="button" class="st2-qtab ${cls}" data-st2-qidx="${ci}">เคส ${ci + 1}</button>`;
          }).join("")}
          <span style="margin-left:auto;font-family:var(--st2-font-mono);font-size:12px;font-weight:700;color:var(--st2-muted);">คะแนนสะสม: ${rightCount} / ${DATA.QUIZ_CASES.length}</span>
        </div>
        <div class="st2-quiz-card">
          <div class="st2-quiz-stem">
            <span class="st2-chip is-b" style="align-self:flex-start;font-size:11.5px;padding:4px 11px;">${esc(q.tag)}</span>
            <h3>${esc(q.title)}</h3>
            <p>${esc(q.stem)}</p>
            ${facHint ? `<div class="st2-info-card is-trap" style="margin-top:auto;"><strong class="st2-ic-lbl">🔑 Faculty Debrief Hint (เฉพาะพอร์ทัลอาจารย์)</strong><p>${esc(facHint)}</p></div>` : ""}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;justify-content:space-between;">
            <div class="st2-quiz-opts">
              ${q.options.map((opt, oi) => {
                let cls = "";
                if (isAnswered) {
                  if (oi === q.correct) cls = "is-correct";
                  else if (oi === chosen) cls = "is-wrong";
                }
                return `<button type="button" class="st2-opt-btn ${cls}" data-st2-opt="${oi}">
                  <span class="st2-opt-ltr">${String.fromCharCode(65 + oi)}</span>
                  <span>${esc(opt)}</span>
                </button>`;
              }).join("")}
            </div>
            ${isAnswered ? `<div class="st2-quiz-fb ${chosen === q.correct ? "" : "is-wrong"}">
              <strong>${chosen === q.correct ? "✓ ถูกต้อง!" : "ลองดูโครงสร้างอีกครั้ง:"} ${esc(q.archetype)}</strong><br>${esc(q.explanation)}
            </div>` : `<div class="st2-info-card" style="text-align:center;color:var(--st2-muted);">ให้นักศึกษายกมือโหวต (A / B / C / D) ก่อนกดคลิกเพื่อเปิดเฉลยครับ</div>`}
          </div>
        </div>
      </div>`;
    }

    if (slide.layout === "exerciseA") {
      return `<div class="st2-arch-grid" style="grid-template-columns:1.35fr 0.65fr;align-items:center;">
        <div style="display:flex;flex-direction:column;gap:14px;">
          ${slide.cases.map((c) => `<div class="st2-card is-d" style="padding:15px 18px;">
            <div class="st2-card-k">${esc(c.tag)}</div>
            <p style="font-size:14.2px;color:var(--st2-ink);">${esc(c.body)}</p>
            <div style="margin-top:6px;padding:8px 12px;border-radius:8px;background:var(--st2-canvas);border:1px dashed var(--st2-border-strong);font-family:var(--st2-font-mono);font-size:11.5px;color:var(--st2-muted);">${esc(c.blanks)}</div>
          </div>`).join("")}
          <div class="st2-callout" style="font-size:13px;padding:10px 14px;">เปิด <strong>Worksheet PDF หน้า 2–3</strong> เพื่อเติมคำลงในแม่แบบ CLD เปล่า (Kim &amp; Anderson, 1998 style) ด้วยปากกาได้เลยครับ</div>
        </div>
        ${renderTimerWidget(slide.timerPresetSec || 180, "EX. A QUICK DRILL")}
      </div>`;
    }

    if (slide.layout === "exerciseB") {
      return `<div style="display:flex;flex-direction:column;gap:14px;">
        <div class="st2-grid-3">
          ${slide.cases.map((c) => `<div class="st2-card ${c.tone}">
            <div class="st2-card-k">${esc(c.tag)}</div>
            <h3>${esc(c.h)}</h3>
            <p>${esc(c.p)}</p>
          </div>`).join("")}
        </div>
        <div style="display:grid;grid-template-columns:1.5fr 0.7fr;gap:16px;align-items:center;">
          <div class="st2-callout is-e" style="font-size:14px;">${slide.callout}</div>
          <div style="transform:scale(0.88);transform-origin:center;">${renderTimerWidget(slide.timerPresetSec || 300, "EX. B · 5 MIN")}</div>
        </div>
      </div>`;
    }

    if (slide.layout === "steps7") {
      return `<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px;">
        ${slide.steps.map((s) => `<div class="st2-card ${Number(s.n) === 6 ? "is-v" : Number(s.n) === 7 ? "is-e" : Number(s.n) === 3 ? "is-b" : ""}" style="${Number(s.n) === 7 ? "grid-column:span 2;" : ""}">
          <div class="st2-card-k" style="font-size:12px;">STEP ${s.n} / 7</div>
          <h3>${esc(s.t)}</h3>
          <p>${esc(s.d)}</p>
        </div>`).join("")}
      </div>`;
    }

    if (slide.layout === "sprint") {
      return `<div class="st2-arch-grid" style="grid-template-columns:1.25fr 0.75fr;align-items:center;">
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div class="st2-card is-e">
            <div class="st2-card-k">TIME-BOXED PROTOCOL · 25 MINUTES</div>
            <ul>${slide.tasks.map((t) => `<li style="font-size:15px;">${t}</li>`).join("")}</ul>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${slide.sites.map((s) => `<span class="st2-chip is-b" style="font-size:12.5px;padding:6px 12px;">${esc(s)}</span>`).join("")}
          </div>
        </div>
        ${renderTimerWidget(slide.timerPresetSec || 1500, "STUDIO SPRINT · 25 MIN")}
      </div>`;
    }

    if (slide.layout === "checklistTimer") {
      return `<div class="st2-arch-grid" style="grid-template-columns:1.3fr 0.7fr;align-items:center;">
        <div class="st2-card">
          <div class="st2-card-k">CHECKLIST</div>
          <ul style="gap:10px;padding-left:0;list-style:none;">
            ${slide.checks.map((c) => `<li style="font-size:15px;padding:10px 14px;background:var(--st2-canvas);border:1px solid var(--st2-border);border-radius:10px;">${c}</li>`).join("")}
          </ul>
        </div>
        ${renderTimerWidget(slide.timerPresetSec || 120, slide.id === "s40-gallery-pitch" ? "PITCH TIMER · 2 MIN" : "PEER CRITIQUE · 7 MIN")}
      </div>`;
    }

    if (slide.layout === "downloads") {
      const items = [
        { k: "SLIDES · PDF", h: "สไลด์การสอน ST2 (48 หน้า · 16:9)", p: "ไฟล์เวกเตอร์คมชัดสำหรับเปิดอ่านและพิมพ์จดโน้ต", href: PDF_SLIDES_HREF, tone: "is-b" },
        { k: "SLIDES · PPTX", h: "ไฟล์ PowerPoint พร้อม Speaker Notes", p: "ทุกสไลด์มาพร้อมสคริปต์บรรยายภาษาไทยครบใน Presenter View", href: PPTX_SLIDES_HREF, tone: "is-d" },
        { k: "HANDOUT · PDF", h: "ใบสรุปผู้เรียน (Guided Learning Summary)", p: "สรุป 11 แม่แบบ + ตาราง Rapid Review + Glossary + Self-Quiz", href: PDF_SUMMARY_HREF, tone: "is-e" },
        { k: "WORKSHEET · PDF", h: "ใบงาน Kim & Anderson 7 ขั้น (Blank Templates)", p: "แบบฝึกหัด Ex. A, B, C + แม่แบบ CLD เปล่าสำหรับวาดในห้อง 2C2-03", href: PDF_WORKSHEET_HREF, tone: "is-v" }
      ];
      if (ROLE === "faculty") {
        items.push({ k: "FACULTY ONLY · PDF", h: "คู่มืออาจารย์ & Potential Responses", p: "เฉพาะพอร์ทัลอาจารย์: เฉลยแนวทาง Ex. A/B + Coaching Cues 9 อำเภอ", href: PDF_FACKEY_HREF, tone: "is-r" });
      }
      return `<div class="${ROLE === "faculty" ? "st2-grid-3" : "st2-grid-2"}" style="gap:16px;">
        ${items.map((it) => `<a href="${it.href}" target="_blank" rel="noopener" style="text-decoration:none;" class="st2-card ${it.tone}">
          <div class="st2-card-k">${it.k}</div>
          <h3>${it.h}</h3>
          <p>${it.p}</p>
          <span style="margin-top:auto;font-family:var(--st2-font-mono);font-size:12px;font-weight:700;color:var(--st2-ink);">⬇ เปิด / ดาวน์โหลด</span>
        </a>`).join("")}
      </div>`;
    }

    if (slide.layout === "takeaways") {
      return `<div style="display:flex;flex-direction:column;gap:11px;">
        ${slide.items.map((it, i) => `<div class="st2-card ${i === 2 ? "is-r" : i === 4 ? "is-e" : i === 0 ? "is-b" : ""}" style="flex-direction:row;align-items:center;gap:16px;padding:13px 18px;">
          <div style="flex:0 0 36px;height:36px;border-radius:10px;background:var(--st2-canvas);border:1px solid var(--st2-border-strong);display:flex;align-items:center;justify-content:center;font-family:var(--st2-font-mono);font-weight:800;font-size:16px;">${i + 1}</div>
          <div><h3 style="font-size:17px;margin-bottom:2px;">${esc(it.t.replace(/^\d+\.\s*/, ""))}</h3><p style="font-size:13.6px;">${esc(it.d)}</p></div>
        </div>`).join("")}
      </div>`;
    }

    if (slide.layout === "references") {
      return `<div class="st2-refs-grid">
        ${DATA.REFERENCES.map((r) => `<div class="st2-ref-item">${r.apa} ${r.url ? `<a href="${r.url}" target="_blank" rel="noopener">${esc(r.label)}</a>` : `<span>${esc(r.label)}</span>`}</div>`).join("")}
      </div>`;
    }

    return "";
  }

  // =========================================================================
  // MODAL MOUNT, SCALING & EVENT WIRING
  // =========================================================================
  function ensureModal() {
    let m = document.getElementById("st2DeckModal");
    if (!m) {
      m = document.createElement("div");
      m.id = "st2DeckModal";
      m.hidden = true;
      document.body.appendChild(m);
    }
    return m;
  }

  function scaleCanvas() {
    const wrap = document.getElementById("st2StageWrap");
    const frame = document.getElementById("st2CanvasFrame");
    if (!wrap || !frame) return;
    if (state.exportMode) {
      frame.style.transform = "none";
      return;
    }
    const padX = 28, padY = 24;
    const availW = Math.max(300, wrap.clientWidth - padX);
    const availH = Math.max(200, wrap.clientHeight - padY);
    const sc = Math.min(availW / 1280, availH / 720, 1.45);
    frame.style.transform = `scale(${sc})`;
  }

  function renderNotesContent(slide) {
    const n = slide.notes || {};
    const facKey = ROLE === "faculty" ? window.RACM_ST2_FACILITATOR_KEY : null;
    let facExtra = "";
    if (facKey) {
      if (slide.id === "s38-ex-c-sprint" && Array.isArray(facKey.siteHints)) {
        facExtra = `<div class="st2-note-block is-fac"><div class="st2-note-label">🔒 Coaching Cues · 9 พื้นที่ (Faculty Only)</div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12px;">
            ${facKey.siteHints.map((sh) => `<div><strong>${esc(sh.site)}:</strong> ${esc(sh.cue)}</div>`).join("")}
          </div></div>`;
      } else if (slide.id === "s21-ex-a" && facKey.exerciseA) {
        facExtra = `<div class="st2-note-block is-fac"><div class="st2-note-label">🔒 Potential Responses · Ex. A (Faculty Only)</div><p>${esc(facKey.exerciseA.summary)}</p></div>`;
      } else if (slide.id === "s31-ex-b" && facKey.exerciseB) {
        facExtra = `<div class="st2-note-block is-fac"><div class="st2-note-label">🔒 Potential Responses · Ex. B (Faculty Only)</div>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:12px;">
            ${facKey.exerciseB.map((eb) => `<div><strong>${esc(eb.id)}:</strong> ${esc(eb.arch)} — ${esc(eb.next)}</div>`).join("")}
          </div></div>`;
      }
    }
    return `
      <div class="st2-note-block"><div class="st2-note-label">⏱ เวลา</div><p>${esc(n.timing || "-")}</p></div>
      ${n.keyMessage ? `<div class="st2-note-block"><div class="st2-note-label">🎯 ประเด็นแก่น</div><p><strong>${esc(n.keyMessage)}</strong></p></div>` : ""}
      ${n.script ? `<div class="st2-note-block"><div class="st2-note-label">🗣️ สคริปต์คำบรรยาย</div><p>${esc(n.script)}</p></div>` : ""}
      ${n.prompt ? `<div class="st2-note-block"><div class="st2-note-label">💬 คำถาม/กิจกรรม</div><p>${esc(n.prompt)}</p></div>` : ""}
      ${n.transition ? `<div class="st2-note-block"><div class="st2-note-label">→ สะพานสู่สไลด์ถัดไป</div><p>${esc(n.transition)}</p></div>` : ""}
      ${facExtra}
    `;
  }

  function render() {
    ensureFonts();
    const modal = ensureModal();
    const slides = DATA.SLIDES;
    const idx = Math.max(0, Math.min(slides.length - 1, state.slideIdx));
    const slide = slides[idx];
    const pct = ((idx + 1) / slides.length) * 100;

    modal.hidden = false;
    modal.setAttribute("data-theme", state.theme);
    modal.classList.toggle("is-export-mode", state.exportMode);
    document.body.classList.add("st2-deck-open");

    const accentCls = slide.accent ? `is-accent-${slide.accent}` : "";
    const isFullStage = slide.layout === "cover" || slide.layout === "divider";

    const slideHtml = `<article class="st2-slide ${accentCls}" data-slide-id="${esc(slide.id)}">
      ${isFullStage ? "" : `<header class="st2-hdr">
        <div class="st2-kicker-row">
          <span class="st2-kicker">${esc(slide.kicker)}</span>
          ${slide.durationMin > 0 ? `<span class="st2-time-badge">⏱ ${slide.durationMin} น.</span>` : `<span class="st2-time-badge">REF / BONUS</span>`}
        </div>
        <h2 class="st2-title">${esc(slide.title)}</h2>
        ${slide.subtitle ? `<p class="st2-subtitle">${slide.subtitle}</p>` : ""}
      </header>`}
      <div class="st2-content">${renderSlideBody(slide, idx)}</div>
      <footer class="st2-ftr">
        <div class="st2-ftr-left">
          <span>RACM 303 · ST2 SYSTEM ARCHETYPES</span>
          <span>·</span>
          <span>อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์</span>
        </div>
        <span>${String(idx + 1).padStart(2, "0")} / ${slides.length}</span>
      </footer>
    </article>`;

    const dlItems = `
      <a href="${PDF_SLIDES_HREF}" target="_blank" rel="noopener"><span>สไลด์การสอน (16:9)</span><span class="st2-dd-tag">PDF</span></a>
      <a href="${PPTX_SLIDES_HREF}" target="_blank" rel="noopener"><span>สไลด์พร้อม Notes</span><span class="st2-dd-tag">PPTX</span></a>
      <a href="${PDF_SUMMARY_HREF}" target="_blank" rel="noopener"><span>ใบสรุปผู้เรียน (11 แม่แบบ)</span><span class="st2-dd-tag">PDF</span></a>
      <a href="${PDF_WORKSHEET_HREF}" target="_blank" rel="noopener"><span>ใบงาน Ex. A–C (Kim &amp; Anderson)</span><span class="st2-dd-tag">PDF</span></a>
      ${ROLE === "faculty" ? `<a href="${PDF_FACKEY_HREF}" target="_blank" rel="noopener" style="color:#dc2626;font-weight:700;"><span>🔒 คู่มืออาจารย์ &amp; เฉลย</span><span class="st2-dd-tag">FAC</span></a>` : ""}
    `;

    const actPills = DATA.ACTS.map((a) => `<button type="button" class="st2-act-pill ${slide.act === a.id ? "is-active" : ""}" data-st2-act="${a.id}">${esc(a.short)}</button>`).join("");

    const stepDots = slide.maxSteps > 1
      ? `<div class="st2-step-dots" title="คลิกเพื่อเลือกขั้นตอนย่อย">${Array.from({ length: slide.maxSteps }, (_, i) => {
          const sNum = i + 1;
          const cls = sNum === state.subStep ? "is-current" : sNum < state.subStep ? "is-done" : "";
          return `<span class="st2-step-dot ${cls}" data-st2-step="${sNum}"></span>`;
        }).join("")}</div>`
      : "";

    modal.innerHTML = `
      <div class="st2-topbar">
        <div class="st2-tb-left">
          <span class="st2-brand-pill">ST2 · ARCHETYPES${ROLE === "faculty" ? " · FACULTY" : ""}</span>
          <span class="st2-tb-title">${esc(slide.title)}</span>
        </div>
        <div class="st2-tb-right">
          <button type="button" class="st2-btn ${state.overviewOpen ? "is-active" : ""}" id="st2OvBtn" title="ภาพรวม (O)">⊞ ภาพรวม</button>
          <button type="button" class="st2-btn ${state.notesOpen ? "is-active" : ""}" id="st2NotesBtn" title="บทบรรยาย (N)">📝 บทบรรยาย</button>
          <button type="button" class="st2-btn ${state.laserActive ? "is-active" : ""}" id="st2LaserBtn" title="เลเซอร์ (L)">●</button>
          <button type="button" class="st2-btn" id="st2ThemeBtn" title="สลับธีม (T)">${state.theme === "dark" ? "☀️" : "🌙"}</button>
          <button type="button" class="st2-btn" id="st2FsBtn" title="เต็มจอ (F)">⛶</button>
          <div class="st2-menu-wrap">
            <button type="button" class="st2-btn" id="st2DlBtn">⬇ ดาวน์โหลด ▾</button>
            ${state.dlMenuOpen ? `<div class="st2-dropdown" id="st2DlMenu">${dlItems}</div>` : ""}
          </div>
          <button type="button" class="st2-btn is-danger" id="st2CloseBtn" title="ปิด (Esc)">✕ ปิด</button>
        </div>
      </div>

      <div class="st2-body">
        <div class="st2-stage-wrap" id="st2StageWrap">
          <div class="st2-canvas-frame" id="st2CanvasFrame">${slideHtml}</div>
        </div>
        ${state.notesOpen ? `<aside class="st2-notes-drawer">
          <div class="st2-notes-head">
            <h4>📝 บทบรรยาย (${idx + 1}/${slides.length})</h4>
            <button type="button" class="st2-btn" id="st2NotesClose" style="height:26px;padding:0 8px;">✕</button>
          </div>
          <div class="st2-notes-body">${renderNotesContent(slide)}</div>
        </aside>` : ""}
        ${state.overviewOpen ? `<div class="st2-overview-overlay" id="st2OvOverlay">
          <div class="st2-ov-head">
            <h3>สารบัญสไลด์ทั้งหมด (${slides.length} สไลด์ · 180 นาที)</h3>
            <button type="button" class="st2-btn" id="st2OvClose">✕ ปิดภาพรวม</button>
          </div>
          <div class="st2-ov-grid">
            ${slides.map((s, si) => `<button type="button" class="st2-ov-card ${si === idx ? "is-current" : ""}" data-st2-go="${si}">
              <span class="st2-ov-num"><span>${String(si + 1).padStart(2, "0")}</span><span>${esc(s.act.toUpperCase())}</span></span>
              <span class="st2-ov-title">${esc(s.title)}</span>
            </button>`).join("")}
          </div>
        </div>` : ""}
      </div>

      <div class="st2-bottombar">
        <div class="st2-progress-track"><div class="st2-progress-fill" style="width:${pct.toFixed(1)}%"></div></div>
        <div class="st2-nav-group">
          <button type="button" class="st2-btn" id="st2PrevBtn" ${idx === 0 && state.subStep <= 1 ? "disabled" : ""}>‹ ย้อน</button>
          <span class="st2-counter">${idx + 1} / ${slides.length}</span>
          <button type="button" class="st2-btn is-active" id="st2NextBtn" ${idx === slides.length - 1 ? "disabled" : ""}>ถัดไป ›</button>
          ${stepDots}
        </div>
        <div class="st2-act-pills">${actPills}</div>
        <div class="st2-nav-group" style="font-family:var(--st2-font-mono);font-size:11px;color:var(--st2-muted);">
          <span>←/→ · O · N · T · F</span>
        </div>
      </div>

      ${state.timer.running && !slide.timerPresetSec ? `<div class="st2-timer-float">⏱ ${formatTime(state.timer.remainingSec)}</div>` : ""}
      ${state.blackoutActive ? `<div class="st2-blackout" id="st2Blackout">กด K หรือ Esc เพื่อกลับสู่สไลด์</div>` : ""}
      ${state.laserActive ? `<div class="st2-laser" id="st2LaserDot" style="left:-40px;top:-40px;"></div>` : ""}
    `;

    wireEvents(modal, slide);
    requestAnimationFrame(scaleCanvas);
  }

  function wireEvents(modal, slide) {
    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener("click", fn); };
    bind("st2CloseBtn", close);
    bind("st2PrevBtn", () => step(-1));
    bind("st2NextBtn", () => step(1));
    bind("st2OvBtn", () => { state.overviewOpen = !state.overviewOpen; state.dlMenuOpen = false; render(); });
    bind("st2OvClose", () => { state.overviewOpen = false; render(); });
    bind("st2NotesBtn", () => { state.notesOpen = !state.notesOpen; state.dlMenuOpen = false; render(); });
    bind("st2NotesClose", () => { state.notesOpen = false; render(); });
    bind("st2ThemeBtn", () => { state.theme = state.theme === "dark" ? "light" : "dark"; saveTheme(state.theme); render(); });
    bind("st2LaserBtn", () => { state.laserActive = !state.laserActive; render(); });
    bind("st2FsBtn", () => {
      if (!document.fullscreenElement) modal.requestFullscreen && modal.requestFullscreen().catch(() => {});
      else document.exitFullscreen && document.exitFullscreen().catch(() => {});
    });
    bind("st2DlBtn", (e) => { e.stopPropagation(); state.dlMenuOpen = !state.dlMenuOpen; render(); });
    bind("st2Blackout", () => { state.blackoutActive = false; render(); });

    modal.querySelectorAll("[data-st2-go]").forEach((b) => b.addEventListener("click", () => {
      goTo(Number(b.getAttribute("data-st2-go")));
      state.overviewOpen = false;
      render();
    }));
    modal.querySelectorAll("[data-st2-act]").forEach((b) => b.addEventListener("click", () => {
      const a = b.getAttribute("data-st2-act");
      const targetIdx = DATA.SLIDES.findIndex((s) => s.act === a);
      if (targetIdx >= 0) { goTo(targetIdx); render(); }
    }));
    modal.querySelectorAll("[data-st2-step]").forEach((b) => b.addEventListener("click", () => {
      state.subStep = Number(b.getAttribute("data-st2-step"));
      render();
    }));

    // Quiz handlers
    modal.querySelectorAll("[data-st2-qidx]").forEach((b) => b.addEventListener("click", () => {
      state.quizIdx = Number(b.getAttribute("data-st2-qidx"));
      render();
    }));
    modal.querySelectorAll("[data-st2-opt]").forEach((b) => b.addEventListener("click", () => {
      const q = DATA.QUIZ_CASES[state.quizIdx];
      if (!q) return;
      state.quizAnswers[q.id] = Number(b.getAttribute("data-st2-opt"));
      saveQuiz();
      render();
    }));

    // Simulator handlers
    modal.querySelectorAll("[data-st2-preset]").forEach((b) => b.addEventListener("click", () => {
      const p = b.getAttribute("data-st2-preset");
      state.sim.preset = p;
      if (p === "harder") { state.sim.harderBias = 0.88; state.sim.improveDelay = 8; state.sim.pressure = 1.05; }
      else if (p === "smarter") { state.sim.harderBias = 0.22; state.sim.improveDelay = 6; state.sim.pressure = 1.0; }
      else { state.sim.harderBias = 0.55; state.sim.improveDelay = 6; state.sim.pressure = 1.0; }
      render();
    }));
    const bindRange = (id, key, div) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("input", () => {
        state.sim.preset = "custom";
        state.sim[key] = Number(el.value) / div;
        render();
      });
    };
    bindRange("st2SimHarder", "harderBias", 100);
    bindRange("st2SimDelay", "improveDelay", 1);
    bindRange("st2SimPressure", "pressure", 100);

    // Timer handlers
    if (slide.timerPresetSec && state.timer.presetSec !== slide.timerPresetSec && !state.timer.running) {
      state.timer.presetSec = slide.timerPresetSec;
      state.timer.remainingSec = slide.timerPresetSec;
    }
    bind("st2TimerStartBtn", () => toggleTimer(slide.timerPresetSec || 300));
    bind("st2TimerResetBtn", () => resetTimer(slide.timerPresetSec || 300));
    modal.querySelectorAll("[data-st2-tadd]").forEach((b) => b.addEventListener("click", () => {
      state.timer.remainingSec = Math.max(0, state.timer.remainingSec + Number(b.getAttribute("data-st2-tadd")));
      updateTimerDisplay();
    }));

    // Close dropdown on stage click
    if (state.dlMenuOpen) {
      setTimeout(() => {
        const once = () => { state.dlMenuOpen = false; const m = document.getElementById("st2DlMenu"); if (m) m.remove(); document.removeEventListener("click", once); };
        document.addEventListener("click", once);
      }, 0);
    }

    // Laser pointer tracking
    if (state.laserActive) {
      modal.onmousemove = (e) => {
        const dot = document.getElementById("st2LaserDot");
        if (dot) { dot.style.left = `${e.clientX}px`; dot.style.top = `${e.clientY}px`; }
      };
    } else {
      modal.onmousemove = null;
    }
  }

  function updateTimerDisplay() {
    const el = document.getElementById("st2TimerDigits");
    if (el) {
      el.textContent = formatTime(state.timer.remainingSec);
      el.classList.toggle("is-low", state.timer.remainingSec <= 30 && state.timer.remainingSec > 0);
    }
    const fl = document.querySelector(".st2-timer-float");
    if (fl) fl.textContent = `⏱ ${formatTime(state.timer.remainingSec)}`;
  }

  function toggleTimer(preset) {
    if (state.timer.running) {
      clearInterval(state.timer.intervalId);
      state.timer.running = false;
      state.timer.intervalId = null;
    } else {
      if (state.timer.remainingSec <= 0) state.timer.remainingSec = preset;
      state.timer.presetSec = preset;
      state.timer.running = true;
      state.timer.intervalId = setInterval(() => {
        if (state.timer.remainingSec > 0) {
          state.timer.remainingSec -= 1;
          updateTimerDisplay();
        } else {
          clearInterval(state.timer.intervalId);
          state.timer.running = false;
          state.timer.intervalId = null;
          render();
        }
      }, 1000);
    }
    render();
  }

  function resetTimer(preset) {
    clearInterval(state.timer.intervalId);
    state.timer.running = false;
    state.timer.intervalId = null;
    state.timer.presetSec = preset;
    state.timer.remainingSec = preset;
    render();
  }

  function goTo(i) {
    state.slideIdx = Math.max(0, Math.min(DATA.SLIDES.length - 1, Number(i) || 0));
    state.subStep = state.exportMode ? 99 : 1;
  }

  function step(dir) {
    const cur = DATA.SLIDES[state.slideIdx];
    const maxS = cur.maxSteps || 1;
    if (dir > 0) {
      if (state.subStep < maxS) { state.subStep += 1; render(); return; }
      if (state.slideIdx < DATA.SLIDES.length - 1) { goTo(state.slideIdx + 1); render(); }
    } else {
      if (state.subStep > 1) { state.subStep -= 1; render(); return; }
      if (state.slideIdx > 0) {
        state.slideIdx -= 1;
        state.subStep = DATA.SLIDES[state.slideIdx].maxSteps || 1;
        render();
      }
    }
  }

  function open(initialIdx, opts) {
    const o = opts || {};
    state.isOpen = true;
    state.exportMode = Boolean(o.exportMode);
    if (o.theme) state.theme = o.theme;
    goTo(typeof initialIdx === "number" ? initialIdx : 0);
    if (o.jumpQuiz) {
      const qi = DATA.SLIDES.findIndex((s) => s.id === "s30-quiz-hub");
      if (qi >= 0) goTo(qi);
    }
    render();
  }

  function close() {
    state.isOpen = false;
    state.overviewOpen = false;
    state.dlMenuOpen = false;
    state.laserActive = false;
    state.blackoutActive = false;
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    document.body.classList.remove("st2-deck-open");
    const m = document.getElementById("st2DeckModal");
    if (m) { m.hidden = true; m.innerHTML = ""; }
    const h = (window.location.hash || "").replace(/^#/, "").toLowerCase();
    if (h === "st2" || h === "st2-slides" || h === "st2-quiz") {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  window.addEventListener("keydown", (e) => {
    if (!state.isOpen || state.exportMode) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key;
    if (k === "Escape") {
      if (state.blackoutActive) { state.blackoutActive = false; render(); }
      else if (state.overviewOpen) { state.overviewOpen = false; render(); }
      else close();
    } else if (k === "ArrowRight" || k === "PageDown" || k === " ") {
      e.preventDefault(); step(1);
    } else if (k === "ArrowLeft" || k === "PageUp") {
      e.preventDefault(); step(-1);
    } else if (k === "Home") { goTo(0); render(); }
    else if (k === "End") { goTo(DATA.SLIDES.length - 1); render(); }
    else if (k === "o" || k === "O") { state.overviewOpen = !state.overviewOpen; render(); }
    else if (k === "n" || k === "N" || k === "b" || k === "B") { state.notesOpen = !state.notesOpen; render(); }
    else if (k === "t" || k === "T") { state.theme = state.theme === "dark" ? "light" : "dark"; saveTheme(state.theme); render(); }
    else if (k === "l" || k === "L") { state.laserActive = !state.laserActive; render(); }
    else if (k === "k" || k === "K" || k === ".") { state.blackoutActive = !state.blackoutActive; render(); }
    else if (k === "f" || k === "F") {
      const m = ensureModal();
      if (!document.fullscreenElement) m.requestFullscreen && m.requestFullscreen().catch(() => {});
      else document.exitFullscreen && document.exitFullscreen().catch(() => {});
    }
  });

  window.addEventListener("resize", () => { if (state.isOpen) scaleCanvas(); });

  window.RACM_ST2_DECK = {
    open,
    close,
    goTo: (i) => { goTo(i); render(); },
    step,
    setSubStep: (s) => { state.subStep = s; render(); },
    setSimPreset: (p) => {
      state.sim.preset = p;
      if (p === "harder") { state.sim.harderBias = 0.88; state.sim.improveDelay = 8; state.sim.pressure = 1.05; }
      else if (p === "smarter") { state.sim.harderBias = 0.22; state.sim.improveDelay = 6; state.sim.pressure = 1.0; }
      else { state.sim.harderBias = 0.55; state.sim.improveDelay = 6; state.sim.pressure = 1.0; }
      render();
    },
    getSlides: () => DATA.SLIDES,
    getSlideCount: () => DATA.SLIDES.length,
    pdfHref: PDF_SLIDES_HREF,
    pptxHref: PPTX_SLIDES_HREF,
    summaryHref: PDF_SUMMARY_HREF,
    worksheetHref: PDF_WORKSHEET_HREF
  };

  function checkAutoOpen() {
    const params = new URLSearchParams(window.location.search);
    const h = (window.location.hash || "").replace(/^#/, "").toLowerCase();
    if (params.get("st2_export") === "1") {
      const idx = Number(params.get("slide") || 0);
      open(idx, { exportMode: true, theme: params.get("theme") || "light" });
      return;
    }
    if (params.get("page") === "st2" || h === "st2" || h === "st2-slides" || h === "st2-quiz") {
      setTimeout(() => open(0, { jumpQuiz: h === "st2-quiz" }), 60);
    }
  }

  window.addEventListener("hashchange", checkAutoOpen);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", checkAutoOpen);
  else checkAutoOpen();
})();
