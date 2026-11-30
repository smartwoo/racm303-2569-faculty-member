/* ==========================================================================
   RACM 303 (2569) — HS2: Structure of Health Systems & Models of Care
   94-Slide 5-Stage Interactive 16:9 Widescreen Master Deck (Paired Frameworks + Trimmed Clinical VDO Triggers)
   Author & Lecturer: อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์
   Session: วันจันทร์ที่ 30 พฤศจิกายน 2569 · 08.30 – 09.30 น. · ห้อง 2C2-03
   ========================================================================== */
(function () {
  "use strict";

  const ROLE = window.PORTAL_ROLE === "faculty" ? "faculty" : "student";
  const ASSET_VER = "20261129hs2finalv4";
  const PPTX_HREF = `exports/pptx/RACM303_2569_HS2_Slides.pptx?v=${ASSET_VER}`;
  const PDF_HREF = `exports/pdf/RACM303_2569_HS2_Slides.pdf?v=${ASSET_VER}`;
  const IMG_BASE = "assets/images";
  const AUTOPLAY_MS = 9500;
  const SESSION_LIMIT_SEC = 60 * 60; // 60-minute lecture (08.30 - 09.30)

  const PROD_STUDENT_SITE_BASE = "https://smartwoo.github.io/racm303-2569-student/";
  const PROD_STUDENT_DECK_URL = "https://smartwoo.github.io/racm303-2569-student/#hs2";
  const PROD_STUDENT_PDF_URL = "https://smartwoo.github.io/racm303-2569-student/exports/pdf/RACM303_2569_HS2_Slides.pdf";
  const PROD_STUDENT_CLIP_BASE = "https://smartwoo.github.io/racm303-2569-student/clip.html";
  const SYNC_BC_NAME = "racm303_hs2_deck_sync_v1";
  const MQTT_TOPIC = "racm303/2569/hs2_deck_sync/v1";
  const MQTT_BROKERS = [
    "wss://mqtt.eclipseprojects.io:443/mqtt",
    "wss://broker.emqx.io:8084/mqtt"
  ];

  function loadIoStageTheme() {
    try {
      const saved = localStorage.getItem("racm303_io_clean_theme");
      if (saved === "light" || saved === "dark") return saved;
      if (document.documentElement.getAttribute("data-theme") === "dark") return "dark";
    } catch (_) {}
    return "light";
  }

  function loadSavedQuizAnswers() {
    try {
      return JSON.parse(localStorage.getItem("racm303_hs2_deck_quiz_v1") || "{}") || {};
    } catch (_) {
      return {};
    }
  }

  const CLIENT_ID = "hs2_" + Math.random().toString(36).slice(2, 10);

  const state = {
    isOpen: false,
    slideIdx: 0,
    subStep: 0,
    transitionDir: "next",
    viewMode: "deck", // "deck" | "quiz" | "sorter" | "handout"
    ioStageTheme: loadIoStageTheme(),
    hasManualIoTheme: false,
    coverPaneMode: "hero", // Default "hero" matches reference Orientation Slide 01 cleanly
    qrZoomOpen: false,
    qrZoomKind: "pdf",
    zoomScale: 1,
    sorterFilter: "all",
    presentationMode: false,
    clickerStage: false,
    hudIdle: false,
    hudIdleTimer: 0,
    blackoutActive: false,
    clickerGuideOpen: false,
    jumpDigits: "",
    jumpTimer: 0,
    showNotes: false,
    toolsMenuOpen: false,
    laserActive: false,
    autoPlay: false,
    autoPlayTimeout: null,
    timerRunning: false,
    timerSeconds: SESSION_LIMIT_SEC,
    timerInterval: null,
    followHost: false,
    quizIdx: 0,
    quizAnswers: loadSavedQuizAnswers(),
    facultyRevealMap: {},
    liveVoteMap: {}, // { [qId]: { [clientId]: choiceIdx } } — strictly choice index only, never answer keys
    mqttConnected: false,
    vdoClipMap: {},
    vdoPlayingSlideId: null,
    vdoAutoPaused: false,
    vdoPingTimer: 0,
    resizeRaf: 0
  };

  /* ---------- Pure-JS QR Code SVG Generator ---------- */
  const QR_ECC_M = [
    null,
    [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]
  ];
  const QR_ALIGN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function initGf() {
    let x = 1;
    for (let i = 0; i < 255; i += 1) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255];
  })();
  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }
  function rsRemainder(data, degree) {
    let poly = [1];
    for (let i = 0; i < degree; i += 1) {
      const nxt = new Array(poly.length + 1).fill(0);
      const root = GF_EXP[i];
      for (let j = 0; j < poly.length; j += 1) {
        nxt[j] ^= poly[j];
        nxt[j + 1] ^= gfMul(poly[j], root);
      }
      poly = nxt;
    }
    const rem = new Array(degree).fill(0);
    for (let i = 0; i < data.length; i += 1) {
      const factor = data[i] ^ rem[0];
      rem.shift();
      rem.push(0);
      for (let j = 0; j < degree; j += 1) rem[j] ^= gfMul(poly[j + 1], factor);
    }
    return rem;
  }
  function buildQrSvg(textStr, extraCls) {
    try {
      const utf8 = Array.from(new TextEncoder().encode(String(textStr || PROD_STUDENT_DECK_URL)));
      let ver = 1;
      while (ver <= 10) {
        const inf = QR_ECC_M[ver];
        const totalData = inf[1] * inf[2] + inf[3] * inf[4];
        const lenBits = ver <= 9 ? 8 : 16;
        if (Math.ceil((4 + lenBits + utf8.length * 8) / 8) <= totalData) break;
        ver += 1;
      }
      if (ver > 10) ver = 10;
      const inf = QR_ECC_M[ver];
      const totalData = inf[1] * inf[2] + inf[3] * inf[4];
      const bits = [];
      const pushBits = (val, n) => {
        for (let i = n - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
      };
      pushBits(0b0100, 4);
      pushBits(utf8.length, ver <= 9 ? 8 : 16);
      utf8.forEach((b) => pushBits(b, 8));
      const maxBits = totalData * 8;
      for (let i = 0; i < 4 && bits.length < maxBits; i += 1) bits.push(0);
      while (bits.length % 8 !== 0) bits.push(0);
      const codewords = [];
      for (let i = 0; i < bits.length; i += 8) {
        let byte = 0;
        for (let b = 0; b < 8; b += 1) byte = (byte << 1) | bits[i + b];
        codewords.push(byte);
      }
      let padIdx = 0;
      while (codewords.length < totalData) {
        codewords.push(padIdx % 2 === 0 ? 0xec : 0x11);
        padIdx += 1;
      }
      const ecPerBlock = inf[0];
      const blocks = [];
      const ecs = [];
      let offset = 0;
      for (let g = 0; g < 2; g += 1) {
        const cnt = g === 0 ? inf[1] : inf[3];
        const dLen = g === 0 ? inf[2] : inf[4];
        for (let b = 0; b < cnt; b += 1) {
          const blk = codewords.slice(offset, offset + dLen);
          offset += dLen;
          blocks.push(blk);
          ecs.push(rsRemainder(blk, ecPerBlock));
        }
      }
      const interleaved = [];
      const maxDLen = Math.max(inf[2], inf[4]);
      for (let i = 0; i < maxDLen; i += 1) {
        blocks.forEach((blk) => { if (i < blk.length) interleaved.push(blk[i]); });
      }
      for (let i = 0; i < ecPerBlock; i += 1) {
        ecs.forEach((ec) => interleaved.push(ec[i]));
      }
      const size = ver * 4 + 17;
      const mat = Array.from({ length: size }, () => new Uint8Array(size));
      const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
      const setMod = (r, c, val) => {
        if (r < 0 || c < 0 || r >= size || c >= size) return;
        mat[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      };
      const placeFinder = (tr, tc) => {
        for (let dy = -1; dy <= 7; dy += 1) {
          for (let dx = -1; dx <= 7; dx += 1) {
            const r = tr + dy, c = tc + dx;
            const inOuter = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6;
            const onBorder = dy === 0 || dy === 6 || dx === 0 || dx === 6;
            const inInner = dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4;
            setMod(r, c, inOuter && (onBorder || inInner));
          }
        }
      };
      placeFinder(0, 0);
      placeFinder(0, size - 7);
      placeFinder(size - 7, 0);
      for (let i = 8; i < size - 8; i += 1) {
        setMod(6, i, i % 2 === 0);
        setMod(i, 6, i % 2 === 0);
      }
      const aligns = QR_ALIGN[ver];
      for (let i = 0; i < aligns.length; i += 1) {
        for (let j = 0; j < aligns.length; j += 1) {
          const ar = aligns[i], ac = aligns[j];
          if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
          for (let dy = -2; dy <= 2; dy += 1) {
            for (let dx = -2; dx <= 2; dx += 1) setMod(ar + dy, ac + dx, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
          }
        }
      }
      for (let i = 0; i < 9; i += 1) {
        if (i !== 6) { isFunc[8][i] = 1; isFunc[i][8] = 1; }
      }
      for (let i = 0; i < 8; i += 1) {
        isFunc[8][size - 1 - i] = 1;
        isFunc[size - 1 - i][8] = 1;
      }
      setMod(size - 8, 8, true);
      const streamBits = [];
      interleaved.forEach((byte) => { for (let b = 7; b >= 0; b -= 1) streamBits.push((byte >>> b) & 1); });
      let bIdx = 0, upward = true;
      for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let v = 0; v < size; v += 1) {
          const r = upward ? size - 1 - v : v;
          for (let j = 0; j < 2; j += 1) {
            const c = right - j;
            if (!isFunc[r][c]) {
              const bit = bIdx < streamBits.length ? streamBits[bIdx] : 0;
              bIdx += 1;
              mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
            }
          }
        }
        upward = !upward;
      }
      const fmt = 0b101010000010010;
      const fmtBits = [];
      for (let i = 0; i < 15; i += 1) fmtBits.push((fmt >>> i) & 1);
      for (let i = 0; i <= 5; i += 1) mat[8][i] = fmtBits[14 - i];
      mat[8][7] = fmtBits[8]; mat[8][8] = fmtBits[7]; mat[7][8] = fmtBits[6];
      for (let i = 9; i < 15; i += 1) mat[14 - i][8] = fmtBits[14 - i];
      for (let i = 0; i < 7; i += 1) mat[size - 1 - i][8] = fmtBits[14 - i];
      for (let i = 7; i < 15; i += 1) mat[8][size - 15 + i] = fmtBits[14 - i];
      mat[size - 8][8] = 1;
      const margin = 2, vb = size + margin * 2;
      let d = "";
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) if (mat[r][c]) d += `M${c + margin},${r + margin}h1v1h-1z`;
      }
      return `<svg class="orl-qr-svg${extraCls ? " " + extraCls : ""}" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges" role="img" aria-label="QR Code HS2"><rect width="${vb}" height="${vb}" fill="#ffffff" rx="2"/><path d="${d}" fill="#0f172a"/></svg>`;
    } catch (_) {
      return "";
    }
  }

  /* ---------- Independent Self-Paced Mode (No Cross-Device Sync) ---------- */
  function ensureMqttConnected() {}
  function broadcastHostSlide() {}
  function broadcastStudentVote(qId, choiceIdx) {
    if (!state.liveVoteMap[qId]) state.liveVoteMap[qId] = {};
    state.liveVoteMap[qId][CLIENT_ID] = choiceIdx;
  }

  /* ---------- YouTube IFrame Auto-Pause Controller (Stops Cleanly at Clip End Second) ---------- */
  function fmtMmSs(sec) {
    const n = Math.max(0, Math.floor(Number(sec) || 0));
    return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
  }

  function sendYtCommand(iframe, func, args) {
    if (!iframe || !iframe.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: args || [] }), "*");
    } catch (_) {}
  }

  function clearVdoPingTimer() {
    if (state.vdoPingTimer) {
      clearInterval(state.vdoPingTimer);
      state.vdoPingTimer = 0;
    }
  }

  function wireActiveVdoAutoPause(rootEl) {
    clearVdoPingTimer();
    if (!rootEl) return;
    const ifr = rootEl.querySelector("iframe.hs2-vdo-iframe[data-end-sec]");
    if (!ifr) return;
    const ping = () => {
      if (!ifr.isConnected || !ifr.contentWindow) {
        clearVdoPingTimer();
        return;
      }
      try {
        ifr.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "hs2_vdo_yt", channel: "widget" }), "*");
      } catch (_) {}
    };
    ifr.addEventListener("load", ping);
    ping();
    let tries = 0;
    state.vdoPingTimer = setInterval(() => {
      tries += 1;
      if (tries > 40 || !ifr.isConnected) {
        clearVdoPingTimer();
        return;
      }
      ping();
    }, 350);
  }

  window.addEventListener("message", (ev) => {
    if (!state.isOpen || !state.vdoPlayingSlideId || !ev.data || typeof ev.data !== "string") return;
    if (ev.origin && ev.origin.indexOf("youtube") === -1) return;
    try {
      const msg = JSON.parse(ev.data);
      if (!msg || msg.event !== "infoDelivery" || !msg.info) return;
      const ifr = document.querySelector("#hs2DeckModal iframe.hs2-vdo-iframe[data-end-sec]");
      if (!ifr) return;
      const endSec = Number(ifr.getAttribute("data-end-sec")) || 0;
      const ct = msg.info.currentTime;
      const ps = msg.info.playerState;
      if (endSec > 0 && typeof ct === "number" && ct >= endSec - 0.15 && ps === 1 && !state.vdoAutoPaused) {
        state.vdoAutoPaused = true;
        sendYtCommand(ifr, "pauseVideo", []);
        const badge = document.querySelector("#hs2DeckModal [data-hs2-vdo-status]");
        if (badge) {
          badge.innerHTML = `<strong>⏸ หยุดพักอัตโนมัติที่ ${fmtMmSs(endSec)}</strong> (ครบช่วงสำคัญ · กด ↺ เล่นซ้ำได้)`;
        }
      } else if (ps === 1 && typeof ct === "number" && ct < endSec - 0.5 && state.vdoAutoPaused) {
        state.vdoAutoPaused = false;
      }
    } catch (_) {}
  });

  function getEffectiveIoTheme() {
    if (
      Boolean(window.__RACM_EXPORTING_DECK) ||
      document.body.classList.contains("is-printing-hs2-deck") ||
      state.viewMode === "handout"
    ) {
      return "light";
    }
    return state.ioStageTheme === "dark" ? "dark" : "light";
  }

  function isExportOrHandout() {
    return (
      Boolean(window.__RACM_EXPORTING_DECK) ||
      document.body.classList.contains("is-printing-hs2-deck") ||
      state.viewMode === "handout"
    );
  }

  function toggleIoStageTheme() {
    state.ioStageTheme = state.ioStageTheme === "dark" ? "light" : "dark";
    state.hasManualIoTheme = true;
    try {
      localStorage.setItem("racm303_io_clean_theme", state.ioStageTheme);
    } catch (_) {}
    state.toolsMenuOpen = false;
    renderModal();
  }

  function getApi() {
    return window.RACM_PORTAL_API || null;
  }
  function getLang() {
    const api = getApi();
    if (api && api.getState) return api.getState().lang || "th";
    return document.documentElement.getAttribute("data-lang") === "en" ? "en" : "th";
  }
  function t(th, en) {
    return getLang() === "en" && en ? en : th;
  }
  function fmtExecBody(str) {
    return esc(str || "").replace(/\[\[([^\]]+)\]\]/g, '<em class="hs2-kp-hl">$1</em>');
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const preloadedSet = new Set();
  function preloadAllHs2Images() {
    const files = ["hs2/hs2_s01_hero.jpg"];
    SLIDES.forEach((s) => {
      if (s.fwImg) files.push(s.fwImg);
      if (s.vdoPoster) files.push(s.vdoPoster);
    });
    files.forEach((f) => {
      const url = `${IMG_BASE}/${f}?v=${ASSET_VER}`;
      if (preloadedSet.has(url)) return;
      preloadedSet.add(url);
      const im = new Image();
      im.src = url;
    });
  }

  function figPlate(relPath, altText, captionHtml, badgeText, extraCls) {
    return `
      <figure class="or-fig-plate is-hs2-plate${extraCls ? " " + extraCls : ""}">
        ${badgeText ? `<div class="or-fig-top-badge">${esc(badgeText)}</div>` : ""}
        <div class="or-fig-img-wrap">
          <img class="or-fig-img" data-base-img="${esc(relPath)}" src="${IMG_BASE}/${esc(relPath)}?v=${ASSET_VER}" alt="${esc(altText)}" loading="eager" decoding="sync" />
        </div>
        ${captionHtml ? `<figcaption class="or-fig-cap">${captionHtml}</figcaption>` : ""}
      </figure>
    `;
  }

  const SVG = {
    grid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
    handout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    slides: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    play: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
    pause: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    print: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
    notes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></svg>`,
    fullscreen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    clicker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="5"/><circle cx="12" cy="8" r="2"/><line x1="12" y1="14" x2="12" y2="17"/></svg>`,
    more: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`
  };

  /* ---------- 7 High-Yield Concept Check MCQs (Aligned with HS2 Table Spec & Framework Evolution) ---------- */
  const QUIZ_ITEMS = [
    {
        "id": "hs2_q1",
        "kicker": "ข้อ 1 / 7 · ขอบเขตระบบสุขภาพ (WHO Primary Intent vs. พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550)",
        "stem": "ร้านอาหารเอกชนปรับสูตรลดโซเดียมเพื่อเพิ่มยอดขายในกลุ่มคนรักสุขภาพ โดยมีเป้าหมายหลักคือกำไรทางธุรกิจ ข้อใดจำแนกกิจกรรมนี้ได้ถูกต้องที่สุด?",
        "choices": [
            "อยู่ในระบบบริการสุขภาพโดยตรงทั้งตามนิยามของ WHO และกฎหมายไทย",
            "อยู่บริเวณขอบก้ำกึ่ง/นอกระบบสุขภาพตามเกณฑ์เจตนาหลัก (Primary Intent) ของ WHO แต่อยู่ในระบบสุขภาพอย่างชัดเจนตามมาตรา 3 แห่ง พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550",
            "อยู่ในระบบสุขภาพตามเกณฑ์ WHO แต่อยู่นอกขอบเขตของ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550",
            "ไม่เกี่ยวข้องกับระบบสุขภาพและไม่จัดเป็นปัจจัยกำหนดสุขภาพในทุกกรอบแนวคิด"
        ],
        "correctIdx": 1,
        "explain": "WHO ใช้เกณฑ์ ‘เจตนาหลักเพื่อสุขภาพ (Primary Intent)’ กิจกรรมเพื่อการค้าจึงอยู่ขอบก้ำกึ่งและต้องอาศัยความร่วมมือข้ามภาคส่วน (Intersectoral Action) ขณะที่ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3 นิยามว่า ‘ระบบความสัมพันธ์ทั้งมวลที่เกี่ยวข้องกับสุขภาพ’ จึงนับรวมอย่างชัดเจน"
    },
    {
        "id": "hs2_q2",
        "kicker": "ข้อ 2 / 7 · พัฒนาการกรอบระบบสุขภาพ & Five Control Knobs (Roberts, Hsiao et al., 2004)",
        "stem": "ตามกรอบ ‘ปุ่มปรับนโยบาย 5 ด้าน (Five Control Knobs)’ ของ Roberts, Hsiao และคณะ (2004) เมื่อรัฐปรับวิธีจ่ายเงินให้หน่วยบริการ (Payment) เช่น เหมาจ่ายรายหัว (Capitation) และ DRG การเปลี่ยนแปลงดังกล่าวต้องส่งผลผ่าน ‘ตัวชี้วัดสมรรถนะขั้นกลาง (Intermediate Performance Measures)’ ข้อใดก่อน จึงจะบรรลุเป้าหมายสูงสุดของระบบสุขภาพ?",
        "choices": [
            "จำนวนอาคารโรงพยาบาล จำนวนเตียง และจำนวนเครื่องมือแพทย์ราคาแพง",
            "ประสิทธิภาพ (Efficiency) คุณภาพบริการ (Quality) และการเข้าถึงบริการอย่างเป็นธรรม (Access)",
            "อัตราตายของทารกแรกเกิดและอายุคาดเฉลี่ยของประชากรโดยตรงทันทีโดยไม่ผ่านกลไกบริการ",
            "การโฆษณาประชาสัมพันธ์ของสถานพยาบาลเอกชนเพียงด้านเดียว"
        ],
        "correctIdx": 1,
        "explain": "กรอบ Control Knobs ชี้ว่าปุ่มนโยบายทั้ง 5 ด้าน (Financing, Payment, Organization, Regulation, Behavior) ไม่สามารถเปลี่ยนผลลัพธ์ปลายทาง (สถานะสุขภาพ ความพึงพอใจ การคุ้มครองทางการเงิน) ได้โดยตรง แต่ต้องยกระดับตัวชี้วัดขั้นกลาง 3 ด้าน คือ Efficiency, Quality และ Access ให้ได้ก่อน"
    },
    {
        "id": "hs2_q3",
        "kicker": "ข้อ 3 / 7 · เป้าหมาย Quintuple Aim & การคุ้มครองความเสี่ยงทางการเงินของครัวเรือน",
        "stem": "โรงพยาบาลแห่งหนึ่งประหยัดงบประมาณของตนเองได้ร้อยละ 15 โดยตัดรายการยาโรคเรื้อรังบางตัวออกแล้วให้ผู้ป่วยไปซื้อเองที่ร้านยาข้างนอก ข้อใดวิเคราะห์ผลกระทบเชิงระบบได้แม่นยำที่สุด?",
        "choices": [
            "บรรลุทั้งการประหยัดงบของโรงพยาบาลและการคุ้มครองความเสี่ยงทางการเงินของประชาชนไปพร้อมกัน",
            "งบของโรงพยาบาลลดลงจริง แต่ทำลายการคุ้มครองความเสี่ยงทางการเงินของครัวเรือน เพิ่มรายจ่ายควักกระเป๋า (OOP) และเสี่ยงเกิดรายจ่ายสุขภาพวิกฤต (CHE ≥ 40%) ในกลุ่มเปราะบาง",
            "เพิ่มความพึงพอใจและความเป็นธรรมทางสุขภาพตามกรอบ Quintuple Aim โดยไม่มีผลข้างเคียง",
            "เป็นตัวอย่างของการประเมินเทคโนโลยีด้านสุขภาพ (HTA) ตามมาตรฐานสากล"
        ],
        "correctIdx": 1,
        "explain": "ผู้บริหารต้องแยก ‘งบประมาณของโรงพยาบาล’ ออกจาก ‘ภาระค่าใช้จ่ายของครัวเรือน’ — การผลักค่ายาให้ผู้ป่วยจ่ายเอง (OOP) เสี่ยงทำให้ครัวเรือนเกิดรายจ่ายสุขภาพวิกฤต (CHE ≥ 40% ของความสามารถในการจ่ายหลังหักค่าอาหาร) และบั่นทอนความเป็นธรรมทางสุขภาพ (Health Equity)"
    },
    {
        "id": "hs2_q4",
        "kicker": "ข้อ 4 / 7 · การวินิจฉัยคอขวดด้วย 6 Building Blocks ภายใต้ระบบซับซ้อน (CAS) & M&E",
        "stem": "เมื่อเกิดปัญหายาเบาหวานที่ รพ.สต. ขาดสต็อกจนผู้ป่วยต้องไปซื้อยาเองข้างนอก ส่งผลให้ตัวเลขยอดจ่ายยาในระบบดูต่ำกว่าความต้องการจริง ข้อใดคือแนวทางแก้ปัญหาและติดตามผลที่ถูกต้องตามกรอบ 6BB + CAS + Results Chain?",
        "choices": [
            "ตำหนิเจ้าหน้าที่จ่ายยาหน้างานเพียงจุดเดียว แล้วรอวัดผลจากอัตราตายด้วยโรคหัวใจและหลอดเลือดในอีก 1 เดือนข้างหน้า",
            "ยกเลิกการเก็บค่าบริการทุกชนิดทันทีโดยไม่ต้องปรับระบบคลังยาหรือการจัดสรรงบประมาณ",
            "เชื่อมทะเบียนผู้ป่วยจริง (HIS) เข้ากับคลังยาและงบแม่ข่ายเพื่อตัดวงจรข้อมูลคลาดเคลื่อน พร้อมวัดผลระยะสั้น (ความพร้อมสำรองยา 1 เดือน) คู่กับผลลัพธ์ระยะกลาง (การรับยาต่อเนื่องและคุม HbA1c ใน 1 ปี)",
            "ให้ผู้ป่วยเบาหวานที่อาการคงที่ทุกรายย้ายไปรับยาที่ห้องฉุกเฉินของโรงพยาบาลศูนย์แทน"
        ],
        "correctIdx": 2,
        "explain": "ปัญหาที่หน้างานมักเกิดจากความเชื่อมโยงต้นน้ำที่ขาดตอนและวงจรซ้ำเติมในระบบซับซ้อน (ยาขาดสต็อก → ผู้ป่วยซื้อเอง → ยอดใช้ยาในระบบดูต่ำลง → แม่ข่ายยิ่งลดโควตายา) จึงต้องแก้ประสาน HIS–คลังยา–การคลัง และวางตัวชี้วัดให้ตรงกรอบเวลาของ Results Chain ทั้ง 4 ขั้น"
    },
    {
        "id": "hs2_q5",
        "kicker": "ข้อ 5 / 7 · ระดับบริการ รหัส SAP พ.ศ. 2568 และคลินิกผู้ป่วยนอก vs. การดูแลปฐมภูมิ",
        "stem": "ข้อใดกล่าวถูกต้องเกี่ยวกับการจำแนกระดับหน่วยบริการและบทบาทของการดูแลปฐมภูมิในประเทศไทย?",
        "choices": [
            "คลินิกผู้ป่วยนอกเฉพาะทางโรคหัวใจในโรงพยาบาลศูนย์ จัดเป็นทั้งบริการผู้ป่วยนอก (Ambulatory Care) และการดูแลปฐมภูมิ (Primary Care)",
            "คลินิกเฉพาะทางใน รพ.ศูนย์ จัดเป็น Ambulatory Care (เพราะไม่รับค้างคืน) แต่ไม่ใช่ Primary Care (ซึ่งนิยามด้วยหน้าที่ 4Cs) และในระบบ SAP พ.ศ. 2568 รหัส S หมายถึง รพ.ชุมชน ส่วน A หมายถึง รพ.ทั่วไป",
            "รพ.สต. ที่ถ่ายโอนไปสังกัด อบจ. เปลี่ยนสภาพเป็นหน่วยบริการเอกชนที่แสวงหากำไรทั้งหมด",
            "หน่วยบริการจำแนกประเภทตามแหล่งเงินกองทุนที่จ่ายค่ารักษา ไม่ใช่ตามความเป็นเจ้าของ"
        ],
        "correctIdx": 1,
        "explain": "Ambulatory Care ดูที่รูปแบบ ‘ไม่รับผู้ป่วยค้างคืน’ ส่วน Primary Care ดูที่ ‘หน้าที่หลัก 4 ประการ (4Cs: ด่านแรก ต่อเนื่อง องค์รวม ประสานงาน)’ และต้องระวังรหัส SAP พ.ศ. 2568 ของ สธ. ที่เปลี่ยนให้ S = รพ.ชุมชน, A = รพ.ทั่วไป และ P = รพ.ศูนย์"
    },
    {
        "id": "hs2_q6",
        "kicker": "ข้อ 6 / 7 · เกณฑ์ตัดสินเลือกรูปแบบการดูแล (กับดักสัญญาณชีพแรกรับปกติ)",
        "stem": "ผู้ป่วยโรคจิตเวชมีอาการกำเริบเฉียบพลัน ละเลยการดูแลตนเองอย่างรุนแรง (ไม่ดื่มน้ำและไม่รับประทานอาหารติดต่อกันหลายวัน) ญาติดูแลที่บ้านไม่ไหว แต่ตรวจสัญญาณชีพแรกรับยังอยู่ในเกณฑ์ปกติ ควรจัดบริการรูปแบบใดเป็นอันดับแรก?",
        "choices": [
            "การดูแลผู้ป่วยนอก (Ambulatory Care) นัดติดตามอีก 2 สัปดาห์ เพราะสัญญาณชีพแรกรับยังปกติ",
            "การดูแลระยะยาว (Long-Term Care) ที่บ้านทันทีโดยไม่ต้องรับไว้รักษาในโรงพยาบาล",
            "รับไว้รักษาเป็นผู้ป่วยในระยะเฉียบพลัน (Inpatient Acute Care) เพื่อเฝ้าระวังใกล้ชิด 24 ชั่วโมงและทำให้อาการสงบคงที่ เพราะมีความเสี่ยงอันตรายเกินขีดความสามารถของครอบครัว",
            "หน่วยศัลยกรรมวันเดียวกลับ (One Day Surgery: ODS)"
        ],
        "correctIdx": 2,
        "explain": "ระวังกับดัก ‘สัญญาณชีพปกติ’! เกณฑ์รับไว้รักษาเป็นผู้ป่วยในระยะเฉียบพลัน (Inpatient Acute Care) ไม่ได้ดูแค่ค่าความดันหรือชีพจรแรกรับ แต่ดูความรุนแรงของโรคที่กำเริบ ภาวะละเลยตนเองรุนแรง (Severe Self-Neglect) และความปลอดภัยเมื่อเทียบกับขีดความสามารถในการดูแลที่บ้าน"
    },
    {
        "id": "hs2_q7",
        "kicker": "ข้อ 7 / 7 · ความสอดคล้องของกรอบ 6W ตลอดความต่อเนื่องของการดูแล (IMC · CCM · LTC · Palliative)",
        "stem": "ข้อใดจับคู่หลักการสำคัญของรูปแบบการดูแลตามกรอบ 6W ได้สอดคล้องถูกต้องที่สุด?",
        "choices": [
            "Reablement ในระยะกลาง (IMC) เน้นให้บุคลากรทำกิจวัตรแทนผู้ป่วยทุกอย่างเพื่อความรวดเร็วใน 6 เดือนแรก",
            "การดูแลโรคเรื้อรังตามต้นแบบ CCM เปลี่ยนระบบตั้งรับเป็นเชิงรุกให้ทีมสุขภาพทำงานร่วมกับผู้ป่วยในการจัดการตนเอง ส่วนการดูแลประคับประคองเริ่มบรรเทาความทุกข์ทรมาน 4 มิติ (SHS) ตั้งแต่วันวินิจฉัยควบคู่กับการทำ ACP ตามมาตรา 12",
            "การดูแลแบบประคับประคองควรเริ่มเฉพาะเมื่อแพทย์พยากรณ์ได้ว่าผู้ป่วยจะเสียชีวิตภายใน 6 เดือนเท่านั้น",
            "การดูแลระยะยาว (LTC) มุ่งรักษาโรคเฉียบพลันใน ICU ให้หายขาดภายในไม่กี่วัน"
        ],
        "correctIdx": 1,
        "explain": "ตามกรอบ 6W: Reablement ยึดหลัก ‘ชี้แนะและฝึกให้ผู้ป่วยลงมือทำเอง’ ไม่ทำให้แทนทั้งหมด; CCM เปลี่ยนทีมบริการให้ทำงานเชิงรุกร่วมกับผู้ป่วย; และ Palliative Care ใช้ความทุกข์ทรมานรุนแรง (SHS 4 มิติ) เป็นเกณฑ์เริ่มดูแลได้ตั้งแต่ระยะแรกควบคู่กับการรักษาโรคหลัก (Temel, 2010)"
    }
];

  function renderQuizStageHtml(isEmbedded) {
    const q = QUIZ_ITEMS[state.quizIdx] || QUIZ_ITEMS[0];
    const picked = Object.prototype.hasOwnProperty.call(state.quizAnswers, q.id) ? Number(state.quizAnswers[q.id]) : null;
    const revealed = picked !== null || Boolean(state.facultyRevealMap[q.id]);
    const shapes = ["▲", "◆", "●", "■"];

    let answeredCnt = 0, correctCnt = 0;
    QUIZ_ITEMS.forEach((it) => {
      if (Object.prototype.hasOwnProperty.call(state.quizAnswers, it.id)) {
        answeredCnt += 1;
        if (Number(state.quizAnswers[it.id]) === it.correctIdx) correctCnt += 1;
      }
    });

    const qVotes = state.liveVoteMap[q.id] || {};
    const totalLiveVotes = Object.keys(qVotes).length;
    const choiceCounts = [0, 0, 0, 0];
    Object.values(qVotes).forEach((v) => {
      if (v >= 0 && v < 4) choiceCounts[v] += 1;
    });

    return `
      <div class="st1-quiz-stage" data-hs2-quiz-root="1">
        <div class="st1-qz-top">
          <div class="st1-qz-pills" role="tablist" aria-label="เลือกข้อคำถามทบทวน HS2">
            ${QUIZ_ITEMS.map((item, idx) => {
              const hasAns = Object.prototype.hasOwnProperty.call(state.quizAnswers, item.id);
              const ok = hasAns && Number(state.quizAnswers[item.id]) === item.correctIdx;
              const cls = idx === state.quizIdx ? " is-current" : hasAns ? (ok ? " is-answered-ok" : " is-answered-err") : "";
              return `<button type="button" class="st1-qz-step-dot${cls}" data-hs2-qjump="${idx}">ข้อ ${idx + 1}${hasAns ? (ok ? " ✓" : " ✕") : ""}</button>`;
            }).join("")}
          </div>
          <div class="st1-qz-pills">
            <span class="or-mini-chip">คะแนน: <strong>${correctCnt}/${QUIZ_ITEMS.length}</strong>${totalLiveVotes > 0 ? ` · 📡 ตอบสด ${totalLiveVotes} คน` : ""}</span>
            ${
              ROLE === "faculty"
                ? `<button type="button" class="st1-qz-step-dot" data-hs2-qact="toggle-reveal">${state.facultyRevealMap[q.id] ? "🙈 ซ่อนเฉลย" : "👁️ เฉลยหน้าชั้นเรียน"}</button>`
                : ""
            }
            ${
              answeredCnt > 0 || Object.keys(state.facultyRevealMap).length > 0
                ? `<button type="button" class="st1-qz-step-dot" data-hs2-qact="reset-quiz">↺ เริ่มใหม่</button>`
                : ""
            }
          </div>
        </div>

        <div class="st1-qz-stem-box">
          <span class="st1-qz-kicker">${esc(q.kicker)}</span>
          <h3 class="st1-qz-stem">${esc(q.stem)}</h3>
        </div>

        <div class="st1-qz-grid">
          ${q.choices
            .map((cText, cIdx) => {
              let stateCls = "";
              if (revealed) {
                if (cIdx === q.correctIdx) stateCls = " is-correct-reveal";
                else if (picked === cIdx) stateCls = " is-wrong-picked";
                else stateCls = " is-dimmed";
              }
              return `
                <button type="button" class="st1-qz-choice c-${cIdx}${stateCls}" data-hs2-qpick="${cIdx}">
                  <span class="st1-qz-choice-left">
                    <span class="st1-qz-shape">${shapes[cIdx]}</span>
                    <span>${esc(cText)}</span>
                  </span>
                  ${revealed && totalLiveVotes > 0 ? `<span class="st1-qz-live-cnt">${choiceCounts[cIdx]} คน</span>` : ""}
                </button>
              `;
            })
            .join("")}
        </div>

        ${
          revealed
            ? `
          <div class="st1-qz-explain${picked !== null && picked !== q.correctIdx ? " is-wrong" : ""}">
            <div>
              <strong>${
                picked === null
                  ? "★ เฉลยผู้สอน:"
                  : picked === q.correctIdx
                  ? "✓ ถูกต้อง!"
                  : `✕ คำตอบที่ถูกคือตัวเลือก ${shapes[q.correctIdx]}:`
              }</strong>
              ${esc(q.explain)}
            </div>
            ${
              state.quizIdx < QUIZ_ITEMS.length - 1
                ? `<button type="button" class="or-tool-btn is-primary" data-hs2-qjump="${state.quizIdx + 1}" style="flex-shrink:0">ข้อถัดไป &rarr;</button>`
                : isEmbedded
                ? `<button type="button" class="or-tool-btn is-primary" data-hs2-qact="goto-final-slide" style="flex-shrink:0">ไปสไลด์สรุป &amp; Discussion &rarr;</button>`
                : ""
            }
          </div>
        `
            : ""
        }
      </div>
    `;
  }


  /* ---------- 5-Stage Master Sequence (49 Items -> 94 Widescreen Slides) ---------- */
  const DECK_ITEMS = [
    {
        "id": "racm-master-map",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "",
        "actLabel": "STAGE 1 · RACM 303 MASTER MAP (HS1–HS6)",
        "timeA": "08.31 – 08.31 น.",
        "timeB": "08.31 – 08.32 น.",
        "title": "แผนภูมิแม่บทระบบสุขภาพรามาธิบดี และความเชื่อมโยงชุดวิชา HS1–HS6",
        "fwImg": "hs2/hs2_nb_racm_hs1_hs6_map.jpg",
        "overallSummaryHtml": "แผนภูมิแม่บทระบบสุขภาพรามาธิบดีชี้ให้เห็นว่า <strong>ระบบสุขภาพ (Health System)</strong> อยู่ภายใต้บริบทมหภาคของ <strong>ปัจจัยกำหนดสุขภาพเชิงโครงสร้าง (Structural Determinants of Health [HS1])</strong> โดยกลยุทธ์การสร้างเสริมสุขภาพ (<code>HP: Ottawa Strategies [HS4]</code>) แตกออกเป็น <strong>3 ลูกศรสีฟ้าที่มุ่งจัดการคนละระดับ</strong> ได้แก่ <code>(1) สร้างนโยบายสาธารณะเพื่อสุขภาพ</code> จัดการระดับโครงสร้างมหภาค, <code>(2)–(3)</code> จัดการสิ่งแวดล้อมและชุมชน (<code>SDH &amp; CDoH</code>) และ <code>(4)</code> พัฒนาทักษะส่วนบุคคล เชื่อมกับกลไกสาธารณสุขมูลฐาน 3 องค์ประกอบ (<code>PHC [HS5]</code>) และบริการที่ยึดประชาชนเป็นศูนย์กลาง (<code>IPCHS</code>)",
        "anchorHtml": "<strong>เข็มทิศชุดวิชา RACM 303:</strong> <code>Structural Determinants [HS1]</code> โอบล้อม <code>Health System [★ HS2]</code> &middot; <code>HP [HS4]</code> แตก 3 ลูกศรมุ่งจัดการระดับ <code>โครงสร้างมหภาค</code> · <code>สิ่งแวดล้อม</code> · <code>บุคคล</code>",
        "keyPoints": [
            {
                "lead": "กรอบนอกสุด — ปัจจัยเชิงโครงสร้างระดับมหภาค (Structural Determinants [HS1]):",
                "body": "การเมือง เศรษฐกิจ กฎหมาย ภาษี ค่านิยมสังคม และ [[อิทธิพลเชิงพาณิชย์ (CDoH)]] เป็นตัวกำหนดต้นน้ำของสุขภาพทั้งระบบ จึงต้องใช้กลยุทธ์ [[(1) Build Healthy Public Policy]] เข้าไปแก้ที่ระดับนโยบายและโครงสร้างโดยตรง"
            },
            {
                "lead": "วงกลม HP แตกแขนงจัดการครบทุกระดับ (Ottawa Charter 5 Strategies — HS4):",
                "body": "แยกเป้าประสงค์ชัดเจน ได้แก่ ลูกศรที่ 1 [[(1) นโยบายสาธารณะ]] จัดการระดับโครงสร้างมหภาค, ลูกศรที่ 2 [[(2)–(3) สิ่งแวดล้อมและพลังชุมชน]] จัดการชั้น SDH/CDoH, ลูกศรที่ 3 [[(4) ทักษะส่วนบุคคล]] จัดการระดับบุคคล และ [[(5) ปรับระบบบริการ]] มุ่งยกระดับ HSS"
            },
            {
                "lead": "กลไกสาธารณสุขมูลฐานเชื่อมระบบกับสังคม (WHO PHC 3 Components — HS5):",
                "body": "ขับเคลื่อนพร้อมกันทั้ง [[PHC 1 เสริมพลังประชาชนและชุมชน]] (สีส้ม) [[PHC 2 นโยบายและการทำงานข้ามภาคส่วน]] (สีฟ้า) และ [[PHC 3 บริการปฐมภูมิและสาธารณสุขจำเป็น]] (สีเหลือง)"
            },
            {
                "lead": "แกนกลางของคาบ HS2 วันนี้ — โครงสร้างระบบและรูปแบบการดูแล (HSS & IPCHS):",
                "body": "เชื่อมโยง [[Six Building Blocks]] (และการคลังสุขภาพ [HS6]) เข้ากับ [[7 รูปแบบการดูแล (Models of Care)]] และ [[หน่วยบริการปฐมภูมิ (5S–5M–5C)]] เพื่อมุ่งสู่คุณลักษณะพึงประสงค์ [[EQESaRR [HS3]]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 1 (S02–S03): ปักหมุดแผนที่ใหญ่ของชุดวิชา HS1–HS6 ใน RACM 303 ชี้ให้นักศึกษาเห็นว่า HS2 คือแกนโครงสร้างและรูปแบบการดูแลที่เชื่อมทุกบทเข้าด้วยกัน"
    },
    {
        "id": "hss-systems-thinking",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "",
        "actLabel": "STAGE 1 · HEALTH SYSTEMS SCIENCE & SYSTEMS THINKING",
        "timeA": "08.32 – 08.33 น.",
        "timeB": "08.33 – 08.33 น.",
        "title": "Health Systems Science เสาหลักที่ 3 ของแพทยศาสตร์ และการคิดเชิงระบบ (คิดครบ · คิดลึก · คิดยาว)",
        "fwImg": "hs2/hs2_nb_hss_systems_thinking.jpg",
        "overallSummaryHtml": "การดูแลผู้ป่วยให้เกิดผลลัพธ์ที่ดีอย่างยั่งยืนไม่อาจอาศัยเพียงความรู้วิทยาศาสตร์พื้นฐานและทักษะคลินิกข้างเตียง แต่ต้องมี <strong>ศาสตร์ระบบสุขภาพ (Health Systems Science)</strong> เป็นเสาหลักที่สาม เพื่อให้แพทย์มองเห็นความเชื่อมโยงของระบบมากกว่าการมองแยกส่วนเป็นชิ้น ๆ (<em>Heap</em>) และวิเคราะห์ปัญหาผ่าน <strong>การคิดเชิงระบบ 3 มิติ คือ คิดครบ คิดลึก และคิดยาว</strong>",
        "anchorHtml": "<strong>รากฐานความคิดแพทย์ยุคใหม่:</strong> <code>Basic + Clinical + Health Systems Science</code> (Skochelak, 2017; Ackoff; Meadows, 2008)",
        "keyPoints": [
            {
                "lead": "เสาหลักที่ 3 ของแพทยศาสตร์ยุคใหม่ (Health Systems Science — Skochelak, 2017):",
                "body": "ผสานความรู้พรีคลินิกและคลินิกเข้ากับความเข้าใจระบบบริการ เพื่อให้แพทย์ทำหน้าที่ได้ครบทั้ง [[ผู้รักษาผู้ป่วย]] [[ผู้ประสานการดูแล]] และ [[ผู้ร่วมพัฒนาระบบ]]"
            },
            {
                "lead": "‘กองชิ้นส่วน’ ไม่เท่ากับ ‘ระบบ’ (A Heap vs. A System — Russell Ackoff):",
                "body": "อะไหล่รถยนต์ที่กองรวมกันไม่สามารถวิ่งได้ฉันใด คุณภาพของระบบสุขภาพก็ไม่ได้วัดจากจำนวนคนหรือเครื่องมือที่แยกกันอยู่ แต่วัดจาก [[การทำงานสอดประสานกันของทุกองค์ประกอบ]]"
            },
            {
                "lead": "ลำดับขั้นในการอ่านระบบให้ออก (Meadows, 2008):",
                "body": "สำรวจ [[องค์ประกอบย่อย (Elements)]] ➔ วิเคราะห์ [[ความเชื่อมโยง (Interconnections)]] ➔ ตรวจสอบ [[เป้าหมายจริงของระบบ (Purpose)]] ➔ สังเกต [[ผลลัพธ์รวมที่เกิดขึ้นจริง (Emergent Behavior)]]"
            },
            {
                "lead": "กรอบคิดผู้บริหารใต้ภูเขาน้ำแข็ง (คิดครบ · คิดลึก · คิดยาว):",
                "body": "[[คิดครบ]] ทั้งภาพใหญ่ที่เชื่อมโยงกัน [[คิดลึก]] ถึงโครงสร้างแรงจูงใจและวิธีคิดเบื้องหลังเหตุการณ์ และ [[คิดยาว]] ถึงผลสะท้อนกลับระยะยาวแทนการแก้ปัญหาเฉพาะหน้าทีละจุด"
            }
        ],
        "notes": "สไลด์คู่ที่ 2 (S04–S05): เชื่อม Skochelak (2017), อุปมารถยนต์ของ Ackoff และกรอบภูเขาน้ำแข็งการคิดเชิงระบบ คิดครบ–คิดลึก–คิดยาว"
    },
    {
        "id": "boundaries-who-vs-thai",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept, Definition & Goals of Health Systems",
        "actClass": "is-act-1",
        "actLabel": "STAGE 1 · LO 1 · WHAT IS A HEALTH SYSTEM? (DEFINITION & BOUNDARY)",
        "timeA": "08.33 – 08.34 น.",
        "timeB": "08.34 – 08.35 น.",
        "title": "ระบบสุขภาพคืออะไร? (What is a Health System?): นิยามและเกณฑ์ขีดเส้นขอบเขตของ WHO เทียบกับกฎหมายไทย",
        "fwImg": "hs2/hd_boundaries.jpg",
        "overallSummaryHtml": "การตอบคำถามว่า <strong>‘ระบบสุขภาพคืออะไร (What is a Health System?)’</strong> ต้องเริ่มจากนิยามและเกณฑ์เส้นแบ่งขอบเขต โดย <strong>องค์การอนามัยโลก (WHO, 2000/2007)</strong> ใช้เกณฑ์ <strong>เจตนาหลักเพื่อสุขภาพ (Primary Intent)</strong> ขณะที่ <strong>พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3</strong> ใช้เกณฑ์ <strong>ความสัมพันธ์ที่เกี่ยวข้องกับสุขภาพครบ 4 มิติ</strong> ซึ่งทั้งสองนิยามยืนยันตรงกันว่า <strong>ระบบสุขภาพกว้างกว่าโรงพยาบาลและระบบบริการสุขภาพ</strong>",
        "anchorHtml": "<strong>ตอบ LO 1 (Spec 1):</strong> <code>ระบบบริการสุขภาพ (HSS)</code> &subset; <code>นิยาม WHO (Primary Intent)</code> &subset; <code>พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 ม.3</code>",
        "keyPoints": [
            {
                "lead": "นิยามขององค์การอนามัยโลก — ยึดเกณฑ์ ‘เจตนาหลักเพื่อสุขภาพ’ (WHO Primary Intent):",
                "body": "หมายถึง [[องค์กร บุคคล และกิจกรรมทั้งหมดที่มีเป้าหมายหลักเพื่อส่งเสริม ฟื้นฟู หรือธำรงรักษาสุขภาพ]] จึงครอบคลุม [[มารดาดูแลลูกป่วยที่บ้าน]] และ [[กฎหมายหมวกนิรภัย]] ส่วนการศึกษาหรือการค้าทั่วไปอยู่นอกวงแต่เชื่อมผ่านการทำงานข้ามภาคส่วน"
            },
            {
                "lead": "นิยามตามกฎหมายไทย — ยึดเกณฑ์ ‘ความสัมพันธ์ที่เกี่ยวกับสุขภาพ 4 มิติ’ (พ.ร.บ. สุขภาพแห่งชาติ 2550 ม.3):",
                "body": "หมายถึง [[‘ระบบความสัมพันธ์ทั้งมวลที่เกี่ยวข้องกับสุขภาพ’]] ทั้งกาย จิต ปัญญา และสังคม จึงมีขอบเขตกว้างที่สุด นับรวมกิจกรรมเชิงพาณิชย์ที่กระทบสุขภาพด้วย เช่น [[ร้านอาหารปรับสูตรลดโซเดียมเพื่อเพิ่มยอดขาย]]"
            },
            {
                "lead": "ข้อสรุปสำคัญสำหรับผู้บริหาร — ‘ระบบสุขภาพ’ ไม่เท่ากับ ‘ระบบบริการสุขภาพ’:",
                "body": "คลินิกและโรงพยาบาล ([[Health Services System]]) เป็นเพียงแกนกลางด้านการรักษาดูแล แต่สุขภาพของประชากรต้องอาศัยความร่วมมือของครอบครัว ชุมชน และนโยบายจากภาคส่วนอื่นร่วมรับผิดชอบด้วย"
            }
        ],
        "notes": "สไลด์คู่ที่ 5 (S10–S11): ตอบโจทย์ Spec 1 และตัวอย่างเปรียบเทียบขอบเขตระบบสุขภาพตามเกณฑ์ WHO เทียบกับกฎหมายไทย"
    },
    {
        "id": "quintuple-aim",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept, Definition & Goals of Health Systems",
        "actClass": "is-act-1",
        "actLabel": "STAGE 1 · LO 2 · GOALS OF HEALTH SYSTEMS (TRIPLE → QUADRUPLE → QUINTUPLE AIM)",
        "timeA": "08.35 – 08.36 น.",
        "timeB": "08.36 – 08.37 น.",
        "title": "เป้าหมายของระบบสุขภาพ (Goals of Health Systems): พัฒนาการจาก Triple Aim ➔ Quadruple Aim ➔ Quintuple Aim",
        "fwImg": "hs2/hd_concise_fig02.jpg",
        "overallSummaryHtml": "เมื่อทราบว่าระบบสุขภาพคืออะไร คำถามถัดมาคือ <strong>‘ระบบสุขภาพมุ่งไปสู่เป้าหมายใด?’</strong> เข็มทิศเป้าหมายระดับสากลได้ขยายตัวเป็นลำดับขั้นจากรูปสามเหลี่ยม <strong>Triple Aim (2008)</strong> สู่วงกลม 4 มิติ <strong>Quadruple Aim (2014)</strong> ที่เพิ่มการดูแลคนทำงาน และรูปห้าเหลี่ยม <strong>Quintuple Aim (2022)</strong> ที่บรรจุ <strong>ความเป็นธรรมทางสุขภาพ (Health Equity)</strong> เป็นหัวใจสำคัญ",
        "anchorHtml": "<strong>พัฒนาการเป้าหมายระบบสุขภาพ (Spec 2):</strong> <code>สามเหลี่ยม Triple Aim (3)</code> &rarr; <code>วงกลม Quadruple Aim (+คนทำงาน = 4)</code> &rarr; <code>ห้าเหลี่ยม Quintuple Aim (+ความเป็นธรรม = 5)</code>",
        "keyPoints": [
            {
                "lead": "ขั้นที่ 1 · Triple Aim (ค.ศ. 2008) — สามเหลี่ยมสมดุลพื้นฐาน 3 ด้าน (Berwick et al., IHI):",
                "body": "ตั้งเป้าหมายร่วมกัน 3 ด้าน คือ [[ยกระดับผลลัพธ์สุขภาพของประชากร]] [[พัฒนาประสบการณ์การรับบริการของผู้ป่วย]] และ [[ลดต้นทุนค่าใช้จ่ายด้านสุขภาพต่อหัว]]"
            },
            {
                "lead": "ขั้นที่ 2 · Quadruple Aim (ค.ศ. 2014) — เพิ่มมิติที่ 4 ‘สุขภาวะของคนทำงาน’ (Bodenheimer & Sinsky):",
                "body": "ขยายเป็นวงกลม 4 ส่วน เพราะหากแพทย์ พยาบาล และทีมสุขภาพเผชิญ [[ภาระงานล้นเกินและภาวะหมดไฟ (Burnout)]] ระบบย่อมไม่อาจส่งมอบการดูแลที่ปลอดภัยและมีคุณภาพได้อย่างยั่งยืน"
            },
            {
                "lead": "ขั้นที่ 3 · Quintuple Aim (ค.ศ. 2022) — เพิ่มมิติที่ 5 ‘ความเป็นธรรมทางสุขภาพ’ (Nundy et al., JAMA):",
                "body": "เติมเต็มเป็นรูปห้าเหลี่ยมสมบูรณ์ โดยชี้ว่าคุณภาพค่าเฉลี่ยที่ดีขึ้นยังไม่เพียงพอ หาก [[กลุ่มเปราะบางยังเข้าไม่ถึงบริการและเกิดช่องว่างความเหลื่อมล้ำทางสุขภาพกว้างขึ้น]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 16 (S32–S33): ไล่วิวัฒนาการเป้าหมายระบบบริการสุขภาพ 2008 → 2014 → 2022"
    },
    {
        "id": "what-is-system-cipo",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "",
        "actLabel": "STAGE 1 · ANATOMY (WHAT) × PHYSIOLOGY (HOW) · CIPO",
        "timeA": "08.37 – 08.37 น.",
        "timeB": "08.37 – 08.38 น.",
        "title": "กายวิภาค × สรีรวิทยาของระบบสุขภาพ และตัวแบบการวิเคราะห์เชิงระบบ CIPO (Context · Input · Process · Output)",
        "fwImg": "hs2/hd_what_is_system_cipo.jpg",
        "overallSummaryHtml": "ตามกรอบวิเคราะห์ <code>CIPO</code> (Scheerens &amp; Bosker, 1997) การเข้าใจระบบสุขภาพต้องแยกให้ชัดระหว่าง <strong>โครงสร้าง (Structure = What?)</strong> ซึ่งเปรียบเสมือนกายวิภาคศาสตร์ กับ <strong>หน้าที่และรูปแบบการจัดบริการ (Functions &amp; Care Models = How?)</strong> ซึ่งเปรียบเสมือนสรีรวิทยา ที่นำทรัพยากรมาจัดกระบวนการดูแลภายใต้บริบทแวดล้อม เพื่อมุ่งสู่ <strong>เป้าหมายทางสุขภาพ (Goals = Why?)</strong>",
        "anchorHtml": "<strong>หัวใจการวิเคราะห์ระบบ:</strong> <code>Structure = What?</code> &times; <code>Functions / Care Model = How?</code> &rarr; <code>Goals = Why?</code>",
        "keyPoints": [
            {
                "lead": "แยก ‘โครงสร้าง’ ออกจาก ‘กลไกการทำงาน’ (Anatomy vs. Physiology):",
                "body": "[[โครงสร้าง (What?)]] คือทรัพยากรและหน่วยบริการ เช่น บุคลากร คลินิกปฐมภูมิ โรงพยาบาล และกองทุน ส่วน [[หน้าที่ (How?)]] คือกลไกที่ขับเคลื่อนทรัพยากรเหล่านั้นให้เกิดผลลัพธ์ตามเป้าหมาย (Why?)"
            },
            {
                "lead": "กรอบวิเคราะห์ CIPO และเส้นแบ่งขอบเขตระบบ (System Boundary):",
                "body": "[[บริบทแวดล้อม (Context & SDH)]] ล้อมรอบการนำ [[ปัจจัยนำเข้า (Input)]] มาผ่าน [[กระบวนการจัดบริการ (Process)]] จนเกิด [[ผลผลิตและผลลัพธ์ (Output)]] โดยมีเกณฑ์ขอบเขตเป็นตัวกำหนดความรับผิดชอบ"
            },
            {
                "lead": "ทรัพยากรชุดเดียวกัน แต่จัดกระบวนการต่างกัน ย่อมได้ผลลัพธ์ต่างกัน:",
                "body": "เหมือนวัตถุดิบชุดเดียวกันที่ปรุงได้คนละเมนู แม้มีแพทย์ พยาบาล และยาเหมือนกัน แต่เมื่อปัญหาของผู้ป่วยต่างกัน ระบบต้องออกแบบ [[รูปแบบการดูแล (Model of Care = Process)]] ให้เหมาะกับผู้ป่วยแต่ละกลุ่ม"
            }
        ],
        "notes": "สไลด์คู่ที่ 3 (S06–S07): เชื่อมแนวคิด Anatomy (What) × Physiology (How) → Goals (Why) และอุปมาการปรุงอาหารเข้ากับกรอบ CIPO"
    },
    {
        "id": "sdh-bidirectional",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "is-act-1",
        "actLabel": "STAGE 1 · LO 2 · 2-WAY INTERACTION WITH SDH & CDoH",
        "timeA": "08.38 – 08.38 น.",
        "timeB": "08.38 – 08.39 น.",
        "title": "ปฏิสัมพันธ์สองทิศทางระหว่างระบบบริการสุขภาพกับปัจจัยกำหนดสุขภาพทางสังคมและพาณิชย์ (SDH & CDoH)",
        "fwImg": "hs2/hd_concise_fig01.jpg",
        "overallSummaryHtml": "ตามกรอบของ WHO (Solar &amp; Irwin, 2010) ระบบบริการสุขภาพไม่ได้เป็นเพียงปลายทางที่ตั้งรับความเจ็บป่วยจาก <code>SDH</code> เท่านั้น แต่การจัดระบบบริการเองยังส่งผลย้อนกลับได้ทั้งสองทาง คือ <strong>ช่วยลดความเหลื่อมล้ำ</strong> เมื่อประชาชนเข้าถึงบริการได้อย่างเป็นธรรม หรือ <strong>กลับซ้ำเติมความยากจน</strong> เมื่อผลักภาระค่ารักษาและค่าเดินทางให้ครัวเรือนต้องรับผิดชอบเอง",
        "anchorHtml": "<strong>ตอบ LO 2 (Spec 2):</strong> วิเคราะห์ <code>ปฏิสัมพันธ์สองทาง (2-Way Interaction)</code> ระหว่างปัจจัยทางสังคม–เศรษฐกิจ กับระบบบริการสุขภาพ",
        "keyPoints": [
            {
                "lead": "ขาไป — ปัจจัยทางสังคมและพาณิชย์กำหนดความเสี่ยงโรคและการเข้าถึงบริการ (SDH ➔ Health):",
                "body": "รายได้ อาชีพ การศึกษา สภาพที่อยู่อาศัย และ [[การตลาดสินค้าทำลายสุขภาพ (CDoH)]] เป็นตัวกำหนดโอกาสเจ็บป่วยและอุปสรรคในการมารับบริการของผู้ป่วยแต่ละกลุ่ม"
            },
            {
                "lead": "ขากลับเชิงบวก — ระบบบริการที่เข้มแข็งช่วยพยุงกลุ่มเปราะบาง (Buffer Effect):",
                "body": "บริการปฐมภูมิเชิงรุกและ [[หลักประกันสุขภาพถ้วนหน้า]] ช่วยให้ผู้มีรายได้น้อยได้รับการรักษาทันท่วงที ลดความพิการ และลดช่องว่างทางสุขภาพในสังคม"
            },
            {
                "lead": "ขากลับเชิงลบ — ระบบบริการที่ผลักภาระค่าใช้จ่ายจะซ้ำเติมความยากจน (Medical Impoverishment):",
                "body": "หากผู้ป่วยต้อง [[ควักเงินจ่ายค่ายาหรือค่าเดินทางสูง (OOP)]] จนขาดรายได้ ความเจ็บป่วยจะฉุดให้ครัวเรือนล้มละลายและย้อนกลับไปทำให้เศรษฐานะแย่ลงกว่าเดิม"
            }
        ],
        "notes": "สไลด์คู่ที่ 6 (S12–S13): ชี้ให้เห็นความสัมพันธ์สองทางระหว่างระบบบริการสุขภาพกับ SDH ตาม Solar & Irwin (2010)"
    },
    {
        "id": "fw-evolution-timeline",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · 6-ERA FRAMEWORK EVOLUTION (1966–2024)",
        "timeA": "08.38 – 08.39 น.",
        "timeB": "08.39 – 08.39 น.",
        "title": "วิวัฒนาการกรอบแนวคิดระบบสุขภาพ 6 ยุค (ค.ศ. 1966 – 2022): จากคุณภาพคลินิกสู่ระบบซับซ้อนและคุณค่า",
        "fwImg": "hs2/hd_fw_evolution_timeline.jpg",
        "overallSummaryHtml": "กรอบแนวคิดระบบสุขภาพพัฒนาต่อเนื่องถึง 6 ยุคเพื่อปิดจุดอ่อนของยุคก่อนหน้า เริ่มจากการประเมินคุณภาพสถานพยาบาลของ Donabedian สู่การกำหนดหน้าที่และเป้าหมายระดับประเทศ (WHR 2000) กลไกปุ่มปรับนโยบาย (Control Knobs) องค์ประกอบพื้นฐาน 6 ด้าน (WHO 6BB) พลวัตระบบซับซ้อน (CAS) จนถึงระบบสุขภาพคุณภาพสูงที่มุ่งเน้นคุณค่าและความเป็นธรรม (Quintuple Aim)",
        "anchorHtml": "<strong>พัฒนาการทางความคิด (Spec 2–4):</strong> <code>SPO (1966)</code> &rarr; <code>WHR 2000</code> &rarr; <code>Control Knobs (2004)</code> &rarr; <code>6BB (2007)</code> &rarr; <code>CAS</code> &rarr; <code>HQSS / Quintuple Aim</code>",
        "keyPoints": [
            {
                "lead": "ค.ศ. 1966 ➔ 2000 · จากคุณภาพระดับโรงพยาบาลสู่เป้าหมายระดับประเทศ:",
                "body": "Donabedian (1966) วางรากฐาน [[Structure–Process–Outcome]] ในคลินิก ก่อนที่ [[WHO (2000)]] จะขยายสู่ 4 หน้าที่หลักและ 3 เป้าหมายสูงสุดของระบบสุขภาพระดับชาติ"
            },
            {
                "lead": "ค.ศ. 2004 ➔ 2007 · จากคานงัดเชิงนโยบายสู่โครงสร้างหลัก 6 ด้าน:",
                "body": "Roberts และคณะ (2004) เสนอ [[5 Control Knobs]] เพื่อชี้กลไกขับเคลื่อนการปฏิรูป ขณะที่ [[WHO (2007)]] จัดหมวดหมู่โครงสร้างพื้นฐานเป็น [[6 Building Blocks]] เพื่อให้สำรวจความพร้อมได้ชัดเจน"
            },
            {
                "lead": "ค.ศ. 2009 ➔ 2022 · จากระบบปรับตัวซับซ้อนสู่คุณภาพและคุณค่าที่เป็นธรรม:",
                "body": "de Savigny & Adam (2009) และ Atun (2012) ชี้ว่าทั้ง 6 บล็อกเชื่อมโยงกันแบบ [[ระบบปรับตัวซับซ้อน (CAS)]] ก่อนต่อยอดสู่ [[ระบบคุณภาพสูง (Kruk, 2018)]] และ [[Quintuple Aim (2022)]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 7 (S14–S15): แผนที่ความคิด 6 ยุค ช่วยให้ผู้เรียนเข้าใจว่าแต่ละกรอบคิดเกิดขึ้นมาแก้โจทย์ใดของระบบสุขภาพ"
    },
    {
        "id": "whr2000-functions-objectives",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · ERA 2000 · WHO WORLD HEALTH REPORT 2000",
        "timeA": "08.39 – 08.40 น.",
        "timeB": "08.40 – 08.41 น.",
        "title": "ยุค ค.ศ. 2000 · WHO World Health Report 2000: 4 หน้าที่หลัก (Functions = How) สู่ 3 เป้าหมายสูงสุด (Goals = Why)",
        "fwImg": "hs2/hs2_nb_whr2000_hd.jpg",
        "overallSummaryHtml": "รายงานสุขภาพโลก ค.ศ. 2000 เปลี่ยนวิธีประเมินระบบสุขภาพจากการนับจำนวนตึกหรือจำนวนบุคลากร มาดูว่า <strong>ระบบทำหน้าที่หลัก 4 ประการได้ดีเพียงใด (Functions / How)</strong> เพื่อนำไปสู่ <strong>เป้าหมายสูงสุด 3 ประการ (Intrinsic Goals / Why)</strong> โดยผู้บริหารต้องวัดผลควบคู่กันเสมอทั้ง <strong>ค่าเฉลี่ยภาพรวม</strong> และ <strong>ความเป็นธรรมในการกระจายตัว</strong>",
        "anchorHtml": "<strong>รากฐาน Functions &amp; Goals (Spec 2):</strong> 4 หน้าที่หลักขับเคลื่อนสู่ <code>สุขภาพดี</code> · <code>ตอบสนองความคาดหวัง</code> · <code>คุ้มครองทางการเงินอย่างเป็นธรรม</code>",
        "keyPoints": [
            {
                "lead": "หน้าที่หลัก 4 ประการที่ทุกระบบสุขภาพต้องทำ (4 Core Functions = How):",
                "body": "ได้แก่ (1) [[การอภิบาลและกำกับทิศทาง (Stewardship)]] (2) [[การสร้างทรัพยากรบุคคลและเทคโนโลยี]] (3) [[การคลังสุขภาพ]] (ระดมทุน รวมความเสี่ยง จัดซื้อบริการ) และ (4) [[การจัดบริการสุขภาพ]]"
            },
            {
                "lead": "เป้าหมายสูงสุด 3 ประการของระบบสุขภาพ (3 Intrinsic Goals = Why):",
                "body": "ได้แก่ (1) [[ประชาชนมีสุขภาพดี (Good Health)]] (2) [[บริการที่ตอบสนองความคาดหวังและเคารพศักดิ์ศรี (Responsiveness)]] และ (3) [[ความเป็นธรรมในการร่วมจ่ายและไม่ล้มละลายจากค่ารักษา]]"
            },
            {
                "lead": "เกณฑ์ตัดสินความสำเร็จต้องดูทั้ง ‘ค่าเฉลี่ย’ และ ‘ความเหลื่อมล้ำ’ (Level & Equity):",
                "body": "แม้อายุคาดเฉลี่ยรวมของประเทศจะสูงขึ้น แต่หาก [[กลุ่มเปราะบางยังถูกทิ้งไว้ข้างหลัง]] ย่อมถือว่าระบบสุขภาพยังไม่บรรลุเป้าหมายตามกรอบ WHR 2000"
            }
        ],
        "notes": "สไลด์คู่ที่ 8 (S16–S17): ภาพกรอบแนวคิด WHR 2000 แยกแยะชัดเจนระหว่างกลไกการทำงาน (Functions) กับเป้าหมายปลายทาง (Intrinsic Goals)"
    },
    {
        "id": "control-knobs-2004",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · ERA 2004 · FIVE CONTROL KNOBS (ROBERTS ET AL.)",
        "timeA": "08.41 – 08.41 น.",
        "timeB": "08.41 – 08.42 น.",
        "title": "ยุค ค.ศ. 2004 · Five Control Knobs (Roberts, Hsiao et al.): 5 ปุ่มปรับนโยบายและตัวชี้วัดสมรรถนะขั้นกลาง",
        "fwImg": "hs2/hs2_nb_control_knobs_2004.jpg",
        "overallSummaryHtml": "กรอบแนวคิดปุ่มปรับนโยบาย 5 ด้านของมหาวิทยาลัยฮาร์วาร์ดและธนาคารโลก (Roberts, Hsiao et al., 2004) ชี้คานงัดที่ผู้บริหารและรัฐสามารถปรับเปลี่ยนได้จริง 5 ด้าน โดยเน้นว่านโยบายไม่สามารถเปลี่ยนผลลัพธ์ระดับประชากรได้โดยตรงในทันที แต่ต้องยกระดับ <strong>ตัวชี้วัดสมรรถนะขั้นกลาง 3 ด้าน (Efficiency · Quality · Access)</strong> ให้เกิดขึ้นก่อน",
        "anchorHtml": "<strong>กลไกการปฏิรูประบบ (Spec 2 · Quiz ข้อ 2):</strong> <code>5 ปุ่มนโยบาย</code> &rarr; <code>ประสิทธิภาพ · คุณภาพ · การเข้าถึง</code> &rarr; <code>3 เป้าหมายประชากร</code>",
        "keyPoints": [
            {
                "lead": "คานงัดเชิงนโยบาย 5 ด้านที่ผู้บริหารหมุนปรับได้จริง (5 Control Knobs):",
                "body": "",
                "subBullets": [
                    "<em>1. Financing (การคลัง):</em> วิธีระดมทุน รวมกองทุนความเสี่ยง และจัดสรรงบประมาณ",
                    "<em>2. Payment (วิธีจ่ายเงินผู้ให้บริการ):</em> แรงจูงใจการจ่ายเงิน เช่น เหมาจ่ายรายหัว (Capitation), DRG หรือจ่ายตามรายบริการ",
                    "<em>3. Organization (การจัดองค์กร):</em> สัดส่วนภาครัฐ–เอกชน การกระจายอำนาจ และการบริหารภายในสถานพยาบาล",
                    "<em>4. Regulation (การกำกับดูแล):</em> กฎหมาย มาตรฐานวิชาชีพ การขึ้นทะเบียน และการรับรองคุณภาพ",
                    "<em>5. Behavior (การปรับพฤติกรรม):</em> การสื่อสารและจูงใจการตัดสินใจของทั้งบุคลากรและประชาชน"
                ]
            },
            {
                "lead": "ต้องยกระดับสมรรถนะขั้นกลาง 3 ด้านก่อนเสมอ (Intermediate Performance Measures):",
                "body": "การปรับปุ่มนโยบายใด ๆ จะเกิดผลลัพธ์ปลายทางได้ ก็ต่อเมื่อสามารถเพิ่ม [[ประสิทธิภาพ (Efficiency)]] ยกระดับ [[คุณภาพและความปลอดภัย (Quality)]] และขยาย [[การเข้าถึงบริการที่เป็นธรรม (Access)]] ได้จริง"
            }
        ],
        "notes": "สไลด์คู่ที่ 9 (S18–S19): แผนภาพลูกบิดนโยบาย 5 ปุ่มและมาตรวัดขั้นกลางตามต้นฉบับ Roberts, Hsiao et al. (2004)"
    },
    {
        "id": "who-6bb-p4p-systems-pathway",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · ERA 2007–2009 · 6BB & P4P SYSTEMS PATHWAY",
        "timeA": "08.42 – 08.42 น.",
        "timeB": "08.42 – 08.43 น.",
        "title": "ยุค ค.ศ. 2007 → 2009 · WHO Six Building Blocks และผลกระทบเชิงระบบของมาตรการ P4P (de Savigny & Adam, 2009)",
        "fwImg": "hs2/hs2_nb_p4p_systems_pathway.jpg",
        "overallSummaryHtml": "กรอบ <strong>WHO Six Building Blocks (2007)</strong> จัดองค์ประกอบพื้นฐานของระบบสุขภาพเป็น 6 ด้าน แต่ <strong>de Savigny &amp; Adam (2009)</strong> เตือนว่า เมื่อนำนโยบายอย่างการจ่ายเงินตามผลงาน (<code>Pay-for-Performance: P4P</code>) มาใช้จริง ผลลัพธ์จะไม่วิ่งเป็นเส้นตรงจากการคลังไปสู่การจัดบริการเพียงจุดเดียว (<code>Figure 3.1</code>) แต่จะส่งผลกระทบทั้งด้านบวกและด้านลบกระจายข้ามทั้ง 6 บล็อกพร้อมกัน (<code>Figure 3.2</code>)",
        "anchorHtml": "<strong>บทพิสูจน์การคิดเชิงระบบ (WHO, 2009):</strong> เทียบสมมติฐานเส้นตรง <code>Fig 3.1</code> กับผลสะท้อนจริงข้ามทั้ง 6 บล็อก <code>Fig 3.2</code>",
        "keyPoints": [
            {
                "lead": "องค์ประกอบหลัก 6 ด้านสู่เป้าหมายระบบ 4 ประการ (WHO 6 Building Blocks, 2007):",
                "body": "เชื่อมระบบบริการ กำลังคน สารสนเทศ ยา/เทคโนโลยี การคลัง และการอภิบาล เพื่อสร้าง [[สุขภาพที่ดี]] [[การตอบสนองความคาดหวังของผู้รับบริการ]] [[การคุ้มครองทางการเงิน]] และ [[ประสิทธิภาพ]]"
            },
            {
                "lead": "กับดักการประเมินนโยบายแบบเส้นตรงแยกส่วน (Linear Thinking — Figure 3.1):",
                "body": "ผู้กำหนดนโยบายมักคาดหวังง่าย ๆ ว่าการใช้แรงจูงใจทางการเงิน [[P4P]] จะไปเพิ่มปริมาณและคุณภาพบริการโดยตรง แล้วทำให้สุขภาพประชาชนดีขึ้นทันทีโดยไม่มีผลกระทบข้างเคียง"
            },
            {
                "lead": "ผลสะท้อนจริงของ P4P ที่กระจายข้ามทั้ง 6 บล็อก (Systems Reality — Figure 3.2):",
                "body": "แม้ช่วยเพิ่มแรงจูงใจและการคงอยู่ของบุคลากรได้ แต่หากขาดการกำกับที่ดีอาจเกิดผลข้างเคียง เช่น [[การรายงานตัวเลขเกินจริงในระบบข้อมูล]] [[การเลือกดูแลเฉพาะโรคที่ได้คะแนน]] และกระทบความไว้วางใจในองค์กร"
            }
        ],
        "notes": "สไลด์คู่ที่ 10 (S20–S21): เปรียบเทียบ Figure 3.1 และ Figure 3.2 จาก de Savigny & Adam (2009) Systems Thinking for Health Systems Strengthening"
    },
    {
        "id": "who-6bb-to-cas",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · APPLYING IPO & CAS TO 6BB + 8 CONTEXTS",
        "timeA": "08.43 – 08.43 น.",
        "timeB": "08.43 – 08.44 น.",
        "title": "ยุค ค.ศ. 2007 → 2012 · จาก WHO Six Building Blocks สู่พลวัตระบบปรับตัวซับซ้อน (CAS) และบริบทแวดล้อม 8 ด้าน",
        "fwImg": "hs2-concise-fig03.jpg",
        "overallSummaryHtml": "กรอบ <strong>WHO Six Building Blocks</strong> ช่วยจำแนกองค์ประกอบระบบออกเป็นฝั่งบริหารจัดการทรัพยากร ('คน–เงิน–ของ–ข้อมูล–การอภิบาล') กับฝั่งการส่งมอบบริการ แต่ในทางปฏิบัติต้องวิเคราะห์ผ่านมุมมอง <strong>ระบบปรับตัวซับซ้อน (Complex Adaptive System: CAS)</strong> ที่มีประชาชนอยู่ตรงกลาง และมีการปรับตัวตอบสนองต่อกันตลอดเวลาภายใต้บริบทแวดล้อม 8 ด้าน",
        "anchorHtml": "<strong>ตอบ LO 3–4 (Spec 3–4 · Case 1):</strong> จำแนก <code>6 Building Blocks</code> และอ่านพลวัต <code>CAS</code> ภายใต้บริบทแวดล้อมจริง",
        "keyPoints": [
            {
                "lead": "จำแนก 5 กลไกหนุนเสริมที่หล่อเลี้ยงจุดส่งมอบบริการ (6 Building Blocks):",
                "body": "ประกอบด้วย [[การอภิบาลระบบ]] [[การคลังสุขภาพ (เงิน)]] [[กำลังคน (คน)]] [[ยาและเทคโนโลยี (ของ)]] และ [[สารสนเทศสุขภาพ (ข้อมูล)]] ที่ทำงานร่วมกันเพื่อขับเคลื่อน [[การจัดบริการสุขภาพ]]"
            },
            {
                "lead": "ประชาชนคือผู้ร่วมขับเคลื่อนระบบ ไม่ใช่ผู้รอรับบริการฝ่ายเดียว (People at the Center):",
                "body": "ความเชื่อ พฤติกรรมดูแลตนเอง และการตัดสินใจเลือกหน่วยบริการของประชาชน [[ส่งผลสะท้อนกลับไปกำหนดภาระงานและทิศทางของทุกบล็อก]]"
            },
            {
                "lead": "ธรรมชาติของระบบปรับตัวซับซ้อนภายใต้บริบท 8 ด้าน (CAS — Atun, 2012):",
                "body": "การเปลี่ยนแปลงจุดหนึ่งย่อมเกิด [[วงจรป้อนกลับ (Feedback Loops)]] [[ความล่าช้าของผลลัพธ์ (Time Delays)]] และ [[ข้อจำกัดจากโครงสร้างกติกาเดิมในอดีต]] ภายใต้บริบทประชากร เศรษฐกิจ การเมือง และเทคโนโลยี"
            }
        ],
        "notes": "สไลด์คู่ที่ 11 (S22–S23): เชื่อมกรอบคน–เงิน–ของ–ข้อมูล–การอภิบาล–การจัดบริการ เข้ากับพลวัต CAS และบริบท 8 ด้านของ Atun (2012)"
    },
    {
        "id": "cas-stockout-loop-hss",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · LO 3–4 · CAS STOCKOUT LOOP R & MULTI-BLOCK HSS",
        "timeA": "08.44 – 08.45 น.",
        "timeB": "08.45 – 08.45 น.",
        "title": "การวินิจฉัยคอขวดข้ามบล็อก วงจรซ้ำเติม (Loop R) และการยกระดับความเข้มแข็งระบบสุขภาพ (HSS · Case 1)",
        "fwImg": "hs2/hd_cas_6bb.jpg",
        "overallSummaryHtml": "ในระบบที่ซับซ้อน ปัญหาที่เห็นหน้างานมักเป็นปลายเหตุของความเชื่อมโยงที่บกพร่องระหว่างองค์ประกอบต้นน้ำ เช่น กรณียาโรคเรื้อรังที่ รพ.สต. ขาดสต็อกจนเกิด <strong>วงจรป้อนกลับที่ซ้ำเติมปัญหาให้รุนแรงขึ้น (Reinforcing Loop R)</strong> การพัฒนาระบบสุขภาพให้เข้มแข็ง (<code>HSS</code>) จึงต้องปรับแก้ประสานข้ามหลายบล็อกไปพร้อมกัน ไม่ใช่แก้แยกทีละส่วน",
        "anchorHtml": "<strong>ฐานวิเคราะห์ Case Discussion ที่ 1:</strong> วินิจฉัยคอขวด รพช./รพ.สต. ด้วย <code>6BB</code> + ตัดวงจรซ้ำเติม <code>Loop R</code> ข้ามองค์ประกอบ",
        "keyPoints": [
            {
                "lead": "ปัญหาที่จุดบริการมักมีต้นตอมาจากบล็อกอื่น (Cross-Block Root Cause):",
                "body": "กรณียาที่ รพ.สต. ไม่พอจ่าย อาจไม่ได้เกิดจากเจ้าหน้าที่ห้องยาทำงานช้า แต่เกิดจาก [[ข้อมูลคาดการณ์ผู้ป่วยคลาดเคลื่อน (HIS)]] กระบวนการจัดซื้อล่าช้า หรือ [[เพดานงบประมาณจากแม่ข่าย (Financing)]]"
            },
            {
                "lead": "ระวังวงจรซ้ำเติมเมื่อตัวเลขในระบบหลอกตาผู้บริหาร (Reinforcing Stockout Loop R):",
                "body": "เมื่อยาที่ รพ.สต. ขาดสต็อก ➔ ผู้ป่วยต้องไปซื้อยาเองข้างนอก ➔ [[ยอดจ่ายยาในระบบ HIS ดูต่ำกว่าความต้องการจริง]] ➔ โรงพยาบาลแม่ข่ายเข้าใจผิดว่าใช้ยาน้อยลงจึง [[ปรับลดโควตายารอบถัดไป]] ทำให้ยายิ่งขาดแคลนหนักขึ้น"
            },
            {
                "lead": "การแก้ปัญหาเชิงระบบต้องประสานหลายบล็อกพร้อมกัน (Multi-Block HSS Leverage):",
                "body": "เชื่อม [[ทะเบียนผู้ป่วยโรคเรื้อรังตามจำนวนจริง (HIS)]] เข้ากับ [[เกณฑ์สำรองยาขั้นต่ำ (Medical Products)]] ปรับกติกาจัดสรรงบเครือข่าย (Financing) และตั้งกลไกกำกับติดตามร่วมกัน (Governance)"
            }
        ],
        "notes": "สไลด์คู่ที่ 12 (S24–S25): ตัวอย่างคลาสสิกของวงจรป้อนกลับเสริมแรง (Reinforcing Loop R) สำหรับใช้ผ่าโจทย์ Case Discussion ที่ 1"
    },
    {
        "id": "who-me-results-chain",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · LO 4 · RESULTS CHAIN (INPUT → PROCESS → OUTPUT → OUTCOME → IMPACT)",
        "timeA": "08.45 – 08.46 น.",
        "timeB": "08.46 – 08.46 น.",
        "title": "ห่วงโซ่การติดตามและประเมินผลระบบสุขภาพ 4 ขั้น (WHO M&E Results Chain & Theory of Change · Case 1)",
        "fwImg": "hs2/hd_concise_fig04.jpg",
        "overallSummaryHtml": "การติดตามว่าการพัฒนาระบบสุขภาพได้ผลจริงหรือไม่ ต้องใช้ <strong>ห่วงโซ่ผลลัพธ์ 4 ขั้นของ WHO (2010)</strong> ที่ผูกตัวชี้วัดเข้ากับลำดับเหตุผลและกรอบเวลา ตั้งแต่ปัจจัยนำเข้า/กระบวนการ ผลผลิต ผลลัพธ์ ไปจนถึงผลกระทบระยะยาว เพื่อป้องกันกับดักทางบริหารที่ <strong>เลือกตัวชี้วัดผิดช่วงเวลา</strong> เช่น คาดหวังให้อัตราตายลดลงภายในไม่กี่สัปดาห์หลังเริ่มโครงการ",
        "anchorHtml": "<strong>ตอบ LO 4 (Spec 4 · Case 1):</strong> เลือกตัวชี้วัดให้ตรงกรอบเวลา <code>Inputs/Processes</code> &rarr; <code>Outputs</code> &rarr; <code>Outcomes</code> &rarr; <code>Impact</code>",
        "keyPoints": [
            {
                "lead": "ระยะสั้น (สัปดาห์–เดือน) — ปัจจัยนำเข้าและผลผลิตหน้างาน (Inputs/Processes ➔ Outputs):",
                "body": "วัดทรัพยากรและกิจกรรมที่ดำเนินการสำเร็จทันที เช่น งบประมาณ การปรับระบบคลังยา [[อัตราความพร้อมสำรองยาจำเป็นไม่ให้ขาดสต็อก]] และสัดส่วนหน่วยบริการที่เชื่อมข้อมูลสำเร็จ"
            },
            {
                "lead": "ระยะกลาง (หลายเดือนถึง 1–3 ปี) — ผลลัพธ์ด้านพฤติกรรมและคลินิก (Outcomes):",
                "body": "วัดเมื่อประชาชนเข้าถึงและใช้บริการอย่างต่อเนื่อง เช่น [[อัตราการรับยาสม่ำเสมอ (Effective Coverage)]] ความร่วมมือในการรักษา และ [[สัดส่วนผู้ป่วยที่คุม HbA1c หรือความดันโลหิตได้ตามเกณฑ์]]"
            },
            {
                "lead": "ระยะยาว (หลายปี) — ผลกระทบระดับประชากรและความเป็นธรรม (Impact):",
                "body": "วัดการเปลี่ยนแปลงปลายทางของสังคม เช่น [[การลดอุบัติการณ์อัมพาตและไตวาย]] การลดอัตราตายก่อนวัยอันควร ความเป็นธรรมทางสุขภาพ และ [[การลดรายจ่ายสุขภาพวิกฤตของครัวเรือน]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 4 (S08–S09): เชื่อมแผนภาพ Theory of Change / Results Chain (WHO 2010) เพื่อใช้ตอบโจทย์การออกแบบ M&E ใน Case 1"
    },
    {
        "id": "who-hspa-resilience",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · WHO/UHC2030 GLOBAL HSPA & SYSTEM RESILIENCE",
        "timeA": "08.45 – 08.46 น.",
        "timeB": "08.46 – 08.47 น.",
        "title": "กรอบประเมินสมรรถนะระบบสุขภาพสากล WHO/UHC2030 (HSPA, 2022–2026) และความยืดหยุ่นต่อวิกฤต (Resilience)",
        "fwImg": "hs2/hs2_nb_who_hspa_resilience.jpg",
        "overallSummaryHtml": "กรอบประเมินสมรรถนะระบบสุขภาพของ <strong>WHO และ UHC2030 (Papanicolas et al., 2022)</strong> วาง <strong>การอภิบาล (Governance) เป็นฐานรากที่โอบอุ้มทุกหน้าที่ย่อยของระบบ</strong> เพื่อเชื่อมไปสู่เป้าหมายสูงสุด 5 มิติ ควบคู่กับกรอบความยืดหยุ่นของระบบสุขภาพ (<strong>Blanchet et al., 2017</strong>) ที่วัดความสามารถของระบบในการรับมือ ปรับตัว และปฏิรูปโครงสร้างเมื่อเผชิญภาวะวิกฤต",
        "anchorHtml": "<strong>กรอบสากลยุคหลังโรคระบาด:</strong> <code>WHO/UHC2030 HSPA (2022/2026)</code> &times; <code>Blanchet Resilience (Absorb · Adapt · Transform)</code>",
        "keyPoints": [
            {
                "lead": "การอภิบาลเป็นฐานรากเชื่อมหน้าที่หลักทั้ง 4 ด้าน (Governance-Anchored Functions):",
                "body": "[[ธรรมาภิบาลและการอภิบาล]] กำกับดูแลการสร้างทรัพยากร การคลังสุขภาพ และการจัดบริการ (แยกชัดระหว่างสาธารณสุข ปฐมภูมิ และเฉพาะทาง) เพื่อให้เกิดคุณภาพ ประสิทธิภาพ และการเข้าถึงที่เป็นธรรม"
            },
            {
                "lead": "เชื่อมเป้าหมายสุขภาพเข้ากับความมั่นคงทางเศรษฐกิจและสังคม (5 Final Goals):",
                "body": "นอกจากสุขภาพดี บริการที่ยึดประชาชนเป็นศูนย์กลาง และการคุ้มครองทางการเงินแล้ว ยังวัดผลไปถึง [[ความเสมอภาคของระบบ]] และ [[ความมั่นคงทางสุขภาพและเศรษฐกิจของประเทศ]]"
            },
            {
                "lead": "ขีดความสามารถในการยืนหยัดและฟื้นตัวจากวิกฤต 3 ระดับ (System Resilience — Blanchet, 2017):",
                "body": "ใช้ข้อมูลที่แม่นยำ การประสานข้ามภาคส่วน และ [[ความไว้วางใจจากสังคม (Legitimacy)]] เพื่อ [[รับแรงกระแทกเบื้องต้น (Absorptive)]] [[ปรับวิธีจัดบริการให้ยืดหยุ่น (Adaptive)]] และ [[ปฏิรูปโครงสร้างใหม่เมื่อจำเป็น (Transformative)]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 13 (S26–S27): สังเคราะห์จาก WHO HSPA Framework for UHC (Papanicolas et al., 2022) และ Blanchet Resilience Framework"
    },
    {
        "id": "oecd-2024-hspa",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · OECD (2024) RENEWED PEOPLE-CENTRED HSPA",
        "timeA": "08.47 – 08.47 น.",
        "timeB": "08.47 – 08.48 น.",
        "title": "กรอบการประเมินสมรรถนะระบบสุขภาพฉบับปรับปรุงใหม่ของ OECD (Renewed People-Centred HSPA, 2024)",
        "fwImg": "hs2/hs2_nb_oecd_2024_hspa.jpg",
        "overallSummaryHtml": "กรอบประเมินระบบสุขภาพฉบับใหม่ของ <strong>OECD (2024)</strong> ยกให้ <strong>การยึดประชาชนเป็นศูนย์กลาง (People-Centredness)</strong> และสุขภาวะประชากรเป็นเป้าหมายสูงสุดร่วมกัน ขับเคลื่อนด้วย 2 เสาหลักคือ <strong>การเข้าถึงโดยไม่ล้มละลายทางการเงิน</strong> และ <strong>คุณภาพบริการแบบไร้รอยต่อ</strong> บนฐานทรัพยากรยุคใหม่ที่คำนึงถึงความยั่งยืนทางการคลัง สุขภาวะบุคลากร และสิ่งแวดล้อม",
        "anchorHtml": "<strong>OECD Renewed HSPA (2024):</strong> ยึด <code>People-Centredness</code> + วัดผลด้วย <code>PROMs / PREMs</code> + ระบบสุขภาพที่เป็นมิตรต่อสิ่งแวดล้อม",
        "keyPoints": [
            {
                "lead": "วัดความสำเร็จจากมุมมองและคุณภาพชีวิตจริงของผู้ป่วย (PROMs & PREMs):",
                "body": "ไม่วัดเพียงอัตราการรอดชีวิตทางคลินิก แต่วัด [[ผลลัพธ์ด้านการใช้งานและคุณภาพชีวิตที่ผู้ป่วยรายงานเอง (PROMs)]] ควบคู่กับ [[ประสบการณ์การมีส่วนร่วมตัดสินใจในการรักษา (PREMs)]]"
            },
            {
                "lead": "สองเสาหลักสมรรถนะบริการที่ต้องเดินคู่กัน (Access × Integrated Quality):",
                "body": "ประชาชนต้อง [[เข้าถึงบริการได้ทันเวลาโดยไม่มีอุปสรรคทางการเงิน]] และได้รับบริการที่มีคุณภาพปลอดภัย เคารพผู้ป่วย และ [[เชื่อมโยงข้ามหน่วยบริการอย่างไร้รอยต่อ]]"
            },
            {
                "lead": "โจทย์ความยั่งยืนของฐานทรัพยากรในศตวรรษที่ 21 (Future-Ready Foundations):",
                "body": "ลงทุนด้าน [[ระบบสุขภาพดิจิทัล]] การดูแล [[สุขภาวะของบุคลากรทางการแพทย์]] ความยั่งยืนทางการคลังในสังคมสูงวัย และ [[การลดผลกระทบต่อสิ่งแวดล้อมและคาร์บอน]] ของสถานพยาบาล"
            }
        ],
        "notes": "สไลด์คู่ที่ 14 (S28–S29): สังเคราะห์จาก OECD (2024) Rethinking Health System Performance Assessment: A Renewed Framework"
    },
    {
        "id": "kruk-hqss-2018",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-3",
        "actLabel": "STAGE 2 · KRUK ET AL. (2018) HIGH-QUALITY HEALTH SYSTEM",
        "timeA": "08.48 – 08.48 น.",
        "timeB": "08.48 – 08.49 น.",
        "title": "ยุค ค.ศ. 2018 · กรอบแนวคิดระบบสุขภาพคุณภาพสูง (High-Quality Health System — Kruk et al.)",
        "fwImg": "hs2/hs2_nb_kruk_hqss_2018.jpg",
        "overallSummaryHtml": "คณะกรรมาธิการ Lancet Global Health (Kruk et al., 2018) ชี้ชัดว่า <strong>การเข้าถึงบริการเพียงอย่างเดียวโดยขาดคุณภาพไม่อาจลดอัตราตายได้จริง</strong> ระบบสุขภาพคุณภาพสูงจึงต้องเปลี่ยนจุดเน้นจากการนับทรัพยากรพื้นฐาน ไปสู่การวัด <strong>คุณภาพของกระบวนการดูแลรักษาและประสบการณ์ของผู้รับบริการ</strong> เพื่อสร้างสุขภาพที่ดี ความเชื่อมั่นของประชาชน และความคุ้มค่าทางเศรษฐกิจ",
        "anchorHtml": "<strong>จุดเปลี่ยนกระบวนทัศน์คุณภาพ:</strong> ขยับจากการนับ <code>Foundations (ปัจจัยตั้งต้น)</code> สู่การวัด <code>Processes of Care</code> &amp; <code>Quality Impacts</code>",
        "keyPoints": [
            {
                "lead": "การมีตึก คน และยาครบ เป็นเพียงจุดเริ่มต้น ไม่ใช่หลักประกันคุณภาพ (Foundations):",
                "body": "ฐานทรัพยากรทั้ง 5 ด้าน (ประชากร การอภิบาล รูปแบบหน่วยบริการ กำลังคน และเครื่องมือ/ข้อมูล) เป็นเงื่อนไขจำเป็นเบื้องต้น แต่ [[ยังไม่ได้รับประกันว่าผู้ป่วยจะได้รับการรักษาที่ถูกต้องปลอดภัย]]"
            },
            {
                "lead": "หัวใจสำคัญอยู่ที่คุณภาพกระบวนการดูแล 2 มิติ (Processes of Care):",
                "body": "ต้องมีทั้ง [[การวินิจฉัยและรักษาที่แม่นยำทันเวลา เชื่อมต่อไม่ขาดตอน (Competent Care & Systems)]] คู่กับ [[การปฏิบัติต่อผู้ป่วยด้วยความเคารพและสื่อสารชัดเจน (Positive User Experience)]]"
            },
            {
                "lead": "ผลลัพธ์ของระบบคุณภาพสูงและวงจรการเรียนรู้พัฒนาต่อเนื่อง (Quality Impacts):",
                "body": "ก่อให้เกิดสุขภาพที่ดีขึ้น [[ความเชื่อมั่นของประชาชนต่อระบบบริการ]] และผลประโยชน์ทางเศรษฐกิจ บนหลักความเป็นธรรม ความยืดหยุ่น และการใช้ทรัพยากรอย่างคุ้มค่า"
            }
        ],
        "notes": "สไลด์คู่ที่ 15 (S30–S31): กรอบ Kruk et al. (2018) Lancet Global Health Commission ย้ำว่าการขยายความครอบคลุมต้องมาพร้อมคุณภาพเสมอ"
    },
    {
        "id": "value-based-healthcare",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-3",
        "actLabel": "STAGE 2 · VALUE-BASED HEALTHCARE & GOVERNANCE ALIGNMENT",
        "timeA": "08.50 – 08.51 น.",
        "timeB": "08.51 – 08.51 น.",
        "title": "การจัดบริการสุขภาพแบบเน้นคุณค่า (Value-Based Healthcare): สมการคุณค่าและกลไกอภิบาลเชิงระบบ",
        "fwImg": "hs2/hs2_nb_vbhc_alignment.jpg",
        "overallSummaryHtml": "การจัดบริการสุขภาพแบบเน้นคุณค่า (Porter &amp; Teisberg) วัดความสำเร็จจาก <strong>ผลลัพธ์ทางสุขภาพและประสบการณ์ที่มีความหมายต่อผู้ป่วย เทียบกับต้นทุนรวมตลอดทั้งวงจรการรักษา</strong> การบรรลุ <code>Quintuple Aim</code> จึงไม่สามารถทำแยกตามแผนก แต่ต้องใช้อภิบาลระบบเชื่อม <strong>การจัดทีมดูแลครบวงจร การวัดผลลัพธ์ร่วม และการจ่ายเงินที่จูงใจคุณภาพ</strong> เข้าด้วยกัน",
        "anchorHtml": "<strong>หัวใจ VBHC:</strong> <code>Value = (ผลลัพธ์ที่ผู้ป่วยให้ความสำคัญ + ประสบการณ์) / ต้นทุนรวมตลอดวงจร</code> ขับเคลื่อนด้วย <code>Redesign · Measure · Pay</code>",
        "keyPoints": [
            {
                "lead": "‘ความคุ้มค่า’ ไม่ใช่การหั่นงบระยะสั้นแบบเหมารวม (Value vs. Blind Cost-Cutting):",
                "body": "การตัดงบที่ทำให้คุณภาพการรักษาลดลง จนผู้ป่วยเกิดภาวะแทรกซ้อน [[ต้องกลับมานอนโรงพยาบาลซ้ำ หรือผลักภาระค่าใช้จ่ายให้ครอบครัว]] จะทำให้ต้นทุนรวมสูงขึ้นและบั่นทอนคุณค่าของระบบ"
            },
            {
                "lead": "วัดผลลัพธ์ที่ผู้ป่วยให้ความสำคัญตลอดทั้งวงจรโรค (Full-Cycle Outcomes):",
                "body": "เปลี่ยนจากการนับปริมาณกิจกรรมรายแผนก มาวัดผลลัพธ์ครบ 3 มิติ คือ [[อัตราการรอดชีวิต]] [[การฟื้นตัวกลับไปใช้ชีวิตประจำวันได้จริง (ADL/PROMs)]] และ [[การไม่เกิดภาวะแทรกซ้อนซ้ำระยะยาว]]"
            },
            {
                "lead": "กลไกอภิบาลเชื่อม 3 คานงัดให้ไปในทิศทางเดียวกัน (Governance Alignment):",
                "body": "(1) [[Redesign]] จัดทีมสหวิชาชีพดูแลครบวงจรตามกลุ่มโรค (2) [[Measure]] วัดผลลัพธ์และต้นทุนตลอดเส้นทางการรักษา และ (3) [[Pay]] ปรับการจ่ายเงินให้หนุนคุณภาพและความต่อเนื่องแทนการจ่ายตามปริมาณ"
            }
        ],
        "notes": "สไลด์คู่ที่ 17 (S34–S35): เชื่อมสมการ Value-Based Healthcare เข้ากับการวัด PROMs/PREMs และการออกแบบระบบจ่ายเงิน"
    },
    {
        "id": "che-and-eqesarr",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-3",
        "actLabel": "STAGE 2 · CHE ≥ 40% & EQESaRR (BRIDGE TO HS3)",
        "timeA": "08.51 – 08.52 น.",
        "timeB": "08.52 – 08.53 น.",
        "title": "การคุ้มครองความเสี่ยงทางการเงินของครัวเรือน (CHE ≥ 40%) และคุณลักษณะพึงประสงค์ 6 ประการ (EQESaRR)",
        "fwImg": "hs2/hd_che_eqesarr.jpg",
        "overallSummaryHtml": "การประเมินความคุ้มค่าในมุมมองระบบสุขภาพต้องแยก <strong>‘งบประมาณของโรงพยาบาล’</strong> ออกจาก <strong>‘รายจ่ายควักกระเป๋าของครัวเรือน (<code>OOP</code>)’</strong> อย่างชัดเจน เพื่อไม่ให้การประหยัดงบของสถานพยาบาลผลักประชาชนเข้าสู่ภาวะรายจ่ายสุขภาพวิกฤต (<code>CHE ≥ 40%</code>) พร้อมทั้งรักษาสมดุลคุณลักษณะพึงประสงค์ของระบบบริการทั้ง 6 ประการ (<code>EQESaRR</code>)",
        "anchorHtml": "<strong>ตอบ LO 2 &amp; เชื่อมคาบ HS3:</strong> ระวังกับดัก <code>ผลักภาระต้นทุนสู่ประชาชน</code> &rarr; <code>CHE &ge; 40%</code> และถ่วงดุลเกณฑ์ <code>EQESaRR</code>",
        "keyPoints": [
            {
                "lead": "ระวังกับดัก ‘โรงพยาบาลประหยัดงบ แต่ครัวเรือนล้มละลาย’ (Cost-Shifting Trap):",
                "body": "การตัดรายการยาจำเป็นหรือนัดมาโรงพยาบาลถี่เกินความจำเป็น ทำให้ผู้ป่วยต้องเสียค่ายา ค่าเดินทาง และขาดรายได้ จนเสี่ยงเกิด [[รายจ่ายสุขภาพวิกฤต (CHE ≥ 40% ของความสามารถในการจ่ายหลังหักค่าอาหาร)]]"
            },
            {
                "lead": "เกณฑ์ตัดสินระบบบริการสุขภาพที่พึงประสงค์ 6 มิติ (EQESaRR):",
                "body": "ประกอบด้วย [[ความเป็นธรรม (Equity)]] [[คุณภาพ (Quality)]] [[ประสิทธิภาพ (Efficiency)]] [[ความรับผิดชอบต่อสังคม (Social Accountability)]] [[ความสอดคล้องกับปัญหาและความต้องการของพื้นที่ (Relevance)]] และ [[ความยืดหยุ่นต่อวิกฤต (Resilience)]]"
            },
            {
                "lead": "บทบาทผู้บริหารคือการถ่วงดุลเป้าหมายที่ขัดแย้งกัน (Managing Trade-Offs):",
                "body": "การมุ่งเน้น [[ประสิทธิภาพ (Efficiency)]] เพียงด้านเดียวด้วยการยุบรวมบริการไว้ในเมือง อาจทำลาย [[ความเป็นธรรม (Equity)]] ของคนในพื้นที่ห่างไกล จึงต้องชั่งน้ำหนักอย่างรอบด้าน (เรียนเจาะลึกในคาบ HS3)"
            }
        ],
        "notes": "สไลด์คู่ที่ 18 (S36–S37): เชื่อมโจทย์ Quiz ข้อ 3 เรื่องการผลักภาระค่ายาสู่ครัวเรือน (CHE ≥ 40%) และปูสะพานเข้าสู่คาบ HS3 (EQESaRR)"
    },
    {
        "id": "bb-1-2-gov-workforce",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · BLOCKS 1 & 2: GOVERNANCE & HEALTH WORKFORCE",
        "timeA": "08.53 – 08.53 น.",
        "timeB": "08.53 – 08.54 น.",
        "title": "เจาะลึกรายองค์ประกอบ (Blocks 1 & 2): ภาวะผู้นำและการอภิบาลระบบ (Governance) และกำลังคนด้านสุขภาพ (Workforce)",
        "fwImg": "hs2/hs2_nb_bb_1_2_gov_workforce.jpg",
        "overallSummaryHtml": "การเจาะลึก <code>WHO Six Building Blocks</code> เริ่มจาก 2 กลไกหลักด้านกติกาและคนทำงาน ได้แก่ <strong>องค์ประกอบที่ 1 ภาวะผู้นำและการอภิบาล</strong> ซึ่งกำหนดทิศทางนโยบาย กฎหมาย และความโปร่งใสรับผิดชอบ และ <strong>องค์ประกอบที่ 2 กำลังคนด้านสุขภาพ</strong> ซึ่งต้องบริหารครบวงจรตั้งแต่การผลิต การกระจายตัวสู่ชนบท สัดส่วนทีมสหวิชาชีพ (<code>Skill-Mix</code>) ไปจนถึงการรักษาคนให้อยู่ในระบบ",
        "anchorHtml": "<strong>Stage 3 · เจาะลึกบล็อก 1–2:</strong> <code>Governance</code> (เข็มทิศและกติกา) &times; <code>Health Workforce</code> (จำนวน · การกระจายตัว · Skill-Mix · ขวัญกำลังใจ)",
        "keyPoints": [
            {
                "lead": "Block 1 — ภาวะผู้นำและการอภิบาลระบบสุขภาพ (Leadership & Governance):",
                "body": "วางยุทธศาสตร์ชาติ กฎหมายคุ้มครองผู้รับบริการ มาตรฐานสถานพยาบาล การกระจายอำนาจสู่ท้องถิ่น [[การมีส่วนร่วมของประชาชน (เช่น สมัชชาสุขภาพ)]] และกลไกตรวจสอบความโปร่งใส"
            },
            {
                "lead": "Block 2 — กำลังคนด้านสุขภาพต้องพอดีทั้งจำนวน การกระจาย และทักษะ (Health Workforce):",
                "body": "ไม่ดูแค่จำนวนแพทย์หรือพยาบาลรวมทั้งประเทศ แต่ต้องแก้ [[การกระจุกตัวในเมืองใหญ่]] และจัดสัดส่วน [[ทีมสหวิชาชีพและผู้ดูแลในชุมชน (Skill-Mix & Task-Sharing)]] ให้สอดคล้องกับปัญหาสุขภาพในพื้นที่"
            },
            {
                "lead": "การรักษาคนทำงานให้อยู่ในระบบอย่างมีคุณภาพ (Retention & Well-Being):",
                "body": "ภาระงานหนักเกินกำลัง ค่าตอบแทนไม่สอดคล้อง และสภาพแวดล้อมที่ไม่ปลอดภัย นำไปสู่ [[ปัญหาการลาออกและสมองไหลจากภาครัฐ]] ซึ่งกระทบต่อความปลอดภัยของผู้ป่วยโดยตรง"
            }
        ],
        "notes": "สไลด์คู่ที่ 19 (S38–S39): เปิด Stage 3 เจาะลึกบล็อกที่ 1 และ 2 เชื่อมโจทย์กำลังคนและธรรมาภิบาลใน Case Discussion ที่ 1"
    },
    {
        "id": "bb-3-4-5-fin-med-his",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · BLOCKS 3, 4 & 5: FINANCING [HS6] · MEDS/HTA · HIS",
        "timeA": "08.54 – 08.54 น.",
        "timeB": "08.54 – 08.55 น.",
        "title": "เจาะลึกรายองค์ประกอบ (Blocks 3, 4 & 5): วงจรการคลังเพื่อความยั่งยืน (Kutzin Loop · HS6) · ยา/HTA · สารสนเทศ (HIS)",
        "fwImg": "hs2/hs2_nb_bb_3_4_5_fin_med_his.jpg",
        "overallSummaryHtml": "กลไกด้านเงิน ของ และข้อมูลต้องเชื่อมโยงกันอย่างเป็นระบบ โดยเฉพาะ <strong>องค์ประกอบที่ 3 การคลังสุขภาพ (กรอบ Kutzin · เรียนเจาะลึกใน HS6)</strong> ที่ไม่ได้เดินเป็นเส้นตรงทางเดียว แต่เป็น <strong>วงจรป้อนกลับเพื่อความยั่งยืน (Feedback Loop for Sustainability)</strong> ตั้งแต่การระดมทุน การรวมความเสี่ยง และการจัดซื้อบริการเชิงยุทธศาสตร์ไปสู่การจัดบริการให้ประชาชน ซึ่งย้อนกลับมาสร้างสุขภาพ เศรษฐกิจ และความเชื่อมั่นที่หล่อเลี้ยงฐานกองทุนระยะยาว",
        "anchorHtml": "<strong>Stage 3 · เจาะลึกบล็อก 3–5:</strong> <code>Kutzin Financing Loop [HS6]</code> &middot; <code>Essential Meds &amp; HTA</code> &middot; <code>ระบบข้อมูลเชื่อมโยง (HIS/HIE)</code>",
        "keyPoints": [
            {
                "lead": "Block 3 — วงจรการคลังสุขภาพเพื่อความยั่งยืน (Kutzin Sustainability Loop — เชื่อมคาบ HS6):",
                "body": "ภายใต้การกำกับของรัฐ ประชาชนจ่ายภาษี/เงินสมทบเข้าสู่ [[(1) การระดมทุน]] ➔ [[(2) การรวมกองทุนเฉลี่ยความเสี่ยง]] (บัตรทอง/ประกันสังคม/ข้าราชการ) ➔ [[(3) การจัดซื้อบริการเชิงยุทธศาสตร์]] ➔ ส่งมอบบริการสุขภาพโดยควบคุมส่วนร่วมจ่ายไม่ให้เกิด [[รายจ่ายวิกฤต (Zero CHE)]] เมื่อประชาชนแข็งแรงและเศรษฐกิจเดินหน้าได้ จึงเกิด [[วงจรป้อนกลับที่สร้างฐานรายได้และความยั่งยืนให้กองทุน]]"
            },
            {
                "lead": "Block 4 — ยา วัคซีน และเทคโนโลยีทางการแพทย์ (Medical Products & HTA):",
                "body": "ใช้ [[การประเมินความคุ้มค่าทางเทคโนโลยีสุขภาพ (HTA)]] จัดทำบัญชียาหลักแห่งชาติ ควบคู่กับการบริหารคลังเวชภัณฑ์และห่วงโซ่ความเย็น [[ไม่ให้ยาขาดสต็อก (Stockout)]] และส่งเสริมการใช้ยาอย่างสมเหตุผล (RDU)"
            },
            {
                "lead": "Block 5 — ระบบสารสนเทศสุขภาพที่แลกเปลี่ยนข้อมูลกันได้จริง (Interoperable HIS & HIE):",
                "body": "เชื่อมโยงเวชระเบียนและทะเบียนโรคเรื้อรังระหว่างโรงพยาบาลกับหน่วยปฐมภูมิ เพื่อให้เกิด [[การดูแลต่อเนื่องไร้รอยต่อ]] และช่วยให้ผู้บริหารตัดสินใจจัดสรรทรัพยากรจากข้อมูลจริง"
            }
        ],
        "notes": "สไลด์คู่ที่ 20 (S40–S41): เจาะลึกบล็อก 3, 4 และ 5 พร้อมเชื่อมโยงคาบ HS6 และกรณีศึกษาระบบคลังยา–ข้อมูลใน Case 1"
    },
    {
        "id": "bb-6-service-delivery-bridge",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · BLOCK 6: SERVICE DELIVERY (↔ 5 BLOCKS) & 4 DIMENSIONS",
        "timeA": "08.55 – 08.55 น.",
        "timeB": "08.55 – 08.56 น.",
        "title": "เจาะลึกองค์ประกอบที่ 6: การจัดบริการสุขภาพ (Service Delivery) ที่เชื่อมสองทาง (↔) กับทั้ง 5 บล็อก สู่การจัดระบบ 4 มิติ",
        "fwImg": "hs2/hs2_nb_bb_6_service_delivery.jpg",
        "overallSummaryHtml": "<strong>การจัดบริการสุขภาพ (Block 6: Service Delivery)</strong> ไม่ใช่ปลายทางที่รอรับทรัพยากรทางเดียว แต่ <strong>เชื่อมโยงและส่งสัญญาณย้อนกลับสองทิศทาง (↔)</strong> กับทั้งการอภิบาล การคลัง กำลังคน ยา/เทคโนโลยี และสารสนเทศตลอดเวลา เพื่อส่งมอบบริการที่ปลอดภัย เข้าถึงง่าย และต่อเนื่อง โดยจำแนกโครงสร้างการจัดระบบบริการออกเป็น <strong>4 มิติหลัก</strong> เพื่อเข้าสู่ครึ่งหลังของบทเรียน",
        "anchorHtml": "<strong>จุดเชื่อมต่อสำคัญของบทเรียน:</strong> <code>5 บล็อกหนุนเสริม &harr; Block 6 การจัดบริการ</code> &rarr; จำแนกการจัดระบบบริการ <code>4 มิติ</code>",
        "keyPoints": [
            {
                "lead": "ความเชื่อมโยงสองทิศทางระหว่างหน้างานบริการกับ 5 บล็อกต้นน้ำ (Two-Way Link ↔):",
                "body": "จุดบริการต้องพึ่งพาคน งบ ยา และข้อมูลที่พร้อม ขณะเดียวกัน [[ข้อมูลภาระงานและปัญหาคอขวดจากหน้างาน]] ก็ต้องส่งกลับไปปรับนโยบาย งบประมาณ การกระจายคน และการจัดซื้อยาให้ตรงจุด"
            },
            {
                "lead": "เกณฑ์ของการจัดบริการสุขภาพที่ดี (Effective · Safe · Accessible · Continuous):",
                "body": "ดูแลครอบคลุมทั้งระดับบุคคลและประชากรอย่างได้มาตรฐาน ปลอดภัย [[ไม่มีอุปสรรคด้านระยะทางหรือค่าใช้จ่าย]] และประสานส่งต่อข้ามระดับบริการอย่างไม่ขาดตอน"
            },
            {
                "lead": "กรอบจำแนกการจัดระบบบริการสุขภาพ 4 มิติหลัก (4 Dimensions of Service Delivery):",
                "body": "จำแนกตาม (#1) [[ความเป็นเจ้าของรัฐ–เอกชนและรหัส SAP 2568]] (#2) [[หน้าที่บริการตลอดช่วงชีวิต 5 ด้าน]] (#3) [[ระดับความซับซ้อนของทรัพยากร 4 ระดับ]] และ (#4) [[รูปแบบการดูแลสุขภาพทั้ง 7 รูปแบบ (Models of Care)]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 21 (S42–S43): สะพานเชื่อมจาก Six Building Blocks เข้าสู่การจัดระบบบริการสุขภาพ 4 มิติ"
    },
    {
        "id": "complex-6bb-paired-ipchs",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · COMPLEX 6BB (PEOPLE) PAIRED WITH WHO IPCHS (2016)",
        "timeA": "08.56 – 08.57 น.",
        "timeB": "08.57 – 08.57 น.",
        "title": "สะพานเชื่อมแนวคิด: จาก \"Health Systems = Complex Systems\" (6BB) สู่บริการที่ยึดคน–ครอบครัว–ชุมชนเป็นศูนย์กลาง (WHO IPCHS)",
        "fwImg": "hs2/hs2_nb_complex_6bb_ipchs.jpg",
        "overallSummaryHtml": "เมื่อวางแผนภาพ <strong>องค์ประกอบระบบซับซ้อนทั้ง 6 ด้านที่มีประชาชน (<code>PEOPLE</code>) อยู่ตรงกลางและขับเคลื่อนด้วยวงล้อการอภิบาล</strong> ประกบคู่กับกรอบ <strong>บริการสุขภาพบูรณาการที่ยึดประชาชนเป็นศูนย์กลาง (<code>WHO IPCHS, 2016</code>)</strong> จะเห็นจุดเปลี่ยนสำคัญของระบบสุขภาพยุคใหม่ ที่ย้ายจุดตั้งต้นจากการยึดโรงพยาบาลหรือตัวโรค มาเป็นการวาง <strong>บุคคล ครอบครัว และชุมชนไว้ที่ใจกลาง</strong> โดยมีระบบสุขภาพและภาคส่วนอื่นร่วมกันหนุนเสริม",
        "anchorHtml": "<strong>ภาพคู่เปรียบเทียบแก่นความคิด:</strong> <code>Panel A: 6BB เชื่อมโยงรอบตัวประชาชน</code> &harr; <code>Panel B: WHO IPCHS (บุคคล · ครอบครัว · ชุมชน)</code>",
        "keyPoints": [
            {
                "lead": "ภาพซ้าย (Panel A) — ทั้ง 6 บล็อกต้องประสานกันรอบตัวประชาชนโดยมีธรรมาภิบาลกำกับ:",
                "body": "กลีบทั้ง 6 ของ Building Blocks ซ้อนทับกันรอบ [[ประชาชน (PEOPLE)]] โดยมี [[ภาวะผู้นำและการอภิบาล]] เป็นวงล้อเชื่อมข้อมูล ยา การคลัง กำลังคน และการจัดบริการให้ทำงานสอดรับกัน"
            },
            {
                "lead": "ภาพขวา (Panel B) — ขยายวงการดูแลรอบตัวบุคคล ครอบครัว และชุมชน (WHO IPCHS, 2016):",
                "body": "วาง [[ตัวบุคคล ครอบครัว และชุมชน]] ไว้ตรงกลาง โอบล้อมด้วยระบบจัดบริการสุขภาพที่ทำงานเชื่อมกับ [[ภาคส่วนอื่นในสังคม]] เช่น สวัสดิการท้องถิ่น การศึกษา ที่อยู่อาศัย และสิ่งแวดล้อม"
            },
            {
                "lead": "หลักคิดสำคัญก่อนเข้าสู่ทั้ง 7 รูปแบบการดูแล (Models of Care):",
                "body": "การเลือกรูปแบบการดูแลไม่ได้ยึดตามชื่อแผนกของโรงพยาบาล แต่ต้องเริ่มจาก [[ความต้องการทางสุขภาพ เป้าหมายชีวิต และความพร้อมของครอบครัว–ชุมชน]] เป็นตัวตั้งเสมอ"
            }
        ],
        "notes": "สไลด์คู่ที่ 22 (S44–S45): ประกบคู่ภาพ Complex 6BB รอบ PEOPLE กับกรอบวงกลมซ้อน WHO IPCHS (2016)"
    },
    {
        "id": "who-ipchs-2016",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · WHO IPCHS (2016) & 5 INTERDEPENDENT STRATEGIES",
        "timeA": "08.57 – 08.58 น.",
        "timeB": "08.58 – 08.59 น.",
        "title": "กรอบบริการสุขภาพแบบบูรณาการที่ยึดประชาชนเป็นศูนย์กลาง (WHO Integrated People-Centred Health Services: IPCHS)",
        "fwImg": "hs2/hs2_nb_ipchs_who2016.jpg",
        "overallSummaryHtml": "กรอบ <strong>WHO IPCHS (2016)</strong> วาง <strong>‘ตัวบุคคล ครอบครัว และชุมชน’</strong> ไว้ที่แกนกลางสูงสุด และชี้ว่าการจัดส่งมอบบริการสุขภาพ (รูปแบบการดูแล การจัดเครือข่ายผู้ให้บริการ และการพัฒนาคุณภาพ) จะเกิดผลดีที่สุดเมื่อทำหน้าที่เชื่อมร้อยองค์ประกอบระบบสุขภาพอีก 5 ด้านเข้ากับภาคส่วนอื่น ๆ ของสังคม ภายใต้บริบทจริงของแต่ละพื้นที่",
        "anchorHtml": "<strong>สะพานเชื่อมสู่ Models of Care:</strong> <code>บุคคล</code> &rarr; <code>ครอบครัว / ชุมชน</code> &rarr; <code>การจัดระบบและรูปแบบบริการสุขภาพ</code>",
        "keyPoints": [
            {
                "lead": "เปลี่ยนจุดตั้งต้นจาก ‘ความสะดวกของแผนก’ สู่ ‘ชีวิตจริงของผู้ป่วย’:",
                "body": "แทนที่จะแยกผู้ป่วยไปตามคลินิกของโรคเดี่ยว ๆ ระบบต้องออกแบบการดูแลให้สอดคล้องกับ [[วิถีชีวิต เป้าหมาย และบริบทครอบครัวของผู้ป่วยแต่ละคน]]"
            },
            {
                "lead": "วงการจัดบริการสุขภาพประกอบด้วย 4 กลไกที่ต้องปรับไปพร้อมกัน (Service Delivery Ring):",
                "body": "ได้แก่ [[การเลือกรูปแบบการดูแล (Model of Care)]] การจัดเครือข่ายหน่วยบริการ (Organization of Providers) การบริหารจัดการบริการ และการพัฒนาคุณภาพอย่างต่อเนื่อง"
            },
            {
                "lead": "เชื่อมระบบสุขภาพเข้ากับสวัสดิการและภาคส่วนอื่นในพื้นที่ (Intersectoral Integration):",
                "body": "ผู้ป่วยโรคเรื้อรัง ผู้สูงอายุ หรือผู้ป่วยติดเตียงจะกลับมาใช้ชีวิตในชุมชนได้ดี ต้องเชื่อม [[ระบบบริการสุขภาพ]] เข้ากับ [[องค์กรปกครองส่วนท้องถิ่น สวัสดิการสังคม ที่อยู่อาศัย และสิ่งแวดล้อม]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 23 (S46–S47): กรอบ WHO IPCHS (2016) เชื่อมโครงสร้างระบบสุขภาพเข้าสู่การจัดองค์กรหน่วยบริการและ Models of Care"
    },
    {
        "id": "ownership-and-sap2568",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · #1 BY OWNERSHIP (PUBLIC–PRIVATE) & SAP 2568",
        "timeA": "08.59 – 08.59 น.",
        "timeB": "08.59 – 09.00 น.",
        "title": "การจำแนกหน่วยบริการตามความเป็นเจ้าของ 3 ภาคส่วน และการปรับรหัสศักยภาพโรงพยาบาล สธ. (SAP พ.ศ. 2568)",
        "fwImg": "hs2/hd_ownership_sap2568.jpg",
        "overallSummaryHtml": "หน่วยบริการสุขภาพในไทยจำแนกตาม <strong>ความเป็นเจ้าของและเป้าหมายผลกำไร</strong> ออกเป็น 3 ภาคส่วน (ไม่จำแนกตามกองทุนผู้จ่ายเงิน) รวมถึงการถ่ายโอน รพ.สต. ไปสังกัด อบจ. ขณะเดียวกัน โรงพยาบาลในสังกัดสำนักงานปลัดกระทรวงสาธารณสุขได้เปลี่ยนระบบรหัสศักยภาพใหม่เป็น <strong>SAP พ.ศ. 2568 (<code>S+ · S · M+ · A · P</code>)</strong> ซึ่งสลับความหมายจากรหัสเดิมจนต้องระวังในการส่งต่อผู้ป่วย",
        "anchorHtml": "<strong>ข้อควรระวังในการทำงานจริง (Spec 5 · Quiz ข้อ 5):</strong> แยกตาม <code>ความเป็นเจ้าของ</code> และจำรหัสใหม่ <code>SAP 2568</code> (<code>S</code> = รพช. · <code>A</code> = รพท. · <code>P</code> = รพศ.)",
        "keyPoints": [
            {
                "lead": "จำแนกหน่วยบริการตาม ‘ความเป็นเจ้าของ’ ไม่ใช่ ‘กองทุนผู้จ่ายเงิน’ (3 Ownership Types):",
                "body": "แบ่งเป็น (1) [[ภาครัฐ]] (สธ., มหาวิทยาลัย, กลาโหม, กทม. รวมถึง [[รพ.สต. สังกัด อบจ.]] ซึ่งยังเป็นหน่วยงานรัฐส่วนท้องถิ่น) (2) [[เอกชนไม่แสวงหากำไร]] (มูลนิธิ/สภากาชาด) และ (3) [[เอกชนแสวงหากำไร]] (แม้ขึ้นทะเบียนรับบัตรทองก็ยังนับเป็นเอกชนที่รัฐจัดซื้อบริการ)"
            },
            {
                "lead": "ระวังสับสน! รหัสศักยภาพโรงพยาบาล สธ. ระบบใหม่ SAP พ.ศ. 2568 สลับตัวอักษรเดิม:",
                "body": "",
                "subBullets": [
                    "<em>S และ S+ (Standard):</em> หมายถึง <strong>โรงพยาบาลชุมชนระดับอำเภอ</strong> (สลับจากรหัส S เดิมที่เคยหมายถึง รพ.ทั่วไป!)",
                    "<em>M+ (Master+):</em> หมายถึง <strong>โรงพยาบาลชุมชนแม่ข่ายขนาดใหญ่</strong> ที่รับส่งต่อผู้ป่วยในพื้นที่",
                    "<em>A (Advanced) และ P (Premier):</em> หมายถึง <strong>โรงพยาบาลทั่วไป (A)</strong> และ <strong>โรงพยาบาลศูนย์เชี่ยวชาญขั้นสูง (P)</strong> (สลับจาก P เดิมที่เคยหมายถึงปฐมภูมิ!)"
                ]
            }
        ],
        "notes": "สไลด์คู่ที่ 24 (S48–S49): จำแนกหน่วยบริการตามความเป็นเจ้าของ 3 ประเภท การถ่ายโอน รพ.สต. สู่ อบจ. และรหัส SAP พ.ศ. 2568"
    },
    {
        "id": "lifelong-services-physician-roles",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · #2 BY 5 LIFELONG FUNCTIONS & 3 PHYSICIAN ROLES",
        "timeA": "09.00 – 09.00 น.",
        "timeB": "09.00 – 09.01 น.",
        "title": "บริการสุขภาพตลอดช่วงชีวิต 5 ประเภท และบทบาทของแพทย์ 3 มิติในระบบสุขภาพ",
        "fwImg": "hs2/hd_physician_roles.jpg",
        "overallSummaryHtml": "หากจำแนกบริการสุขภาพตามหน้าที่ทางคลินิก จะครอบคลุมการดูแลต่อเนื่องตลอดช่วงชีวิต 5 ประเภท ตั้งแต่การสร้างเสริมสุขภาพไปจนถึงการดูแลประคับประคอง แพทย์ยุคใหม่จึงไม่อาจทำหน้าที่เพียงตรวจรักษาโรคในห้องตรวจ แต่ต้องเป็นทั้ง <strong>ผู้ดูแลผู้ป่วยแบบองค์รวม ผู้ประสานระบบส่งต่อ และผู้ร่วมพัฒนาระบบบริการให้เป็นธรรม</strong>",
        "anchorHtml": "<strong>พันธกิจวิชาชีพแพทย์:</strong> บริการสุขภาพ 5 ด้านตลอดช่วงชีวิต &times; บทบาทแพทย์ 3 ระดับ (ระดับผู้ป่วย · หน่วยบริการ · ระบบและชุมชน)",
        "keyPoints": [
            {
                "lead": "ขอบเขตบริการสุขภาพ 5 ด้านตลอดช่วงชีวิต (#2 By Functions of Services):",
                "body": "ครอบคลุม [[(1) การสร้างเสริมสุขภาพ]] [[(2) การป้องกันโรค 4 ระดับ (1°–4°)]] [[(3) การตรวจวินิจฉัยและรักษา]] [[(4) การฟื้นฟูสมรรถภาพ]] และ [[(5) การดูแลแบบประคับประคอง]]"
            },
            {
                "lead": "บทบาทที่ 1 — ผู้ให้การรักษาดูแลผู้ป่วยแบบองค์รวม (Holistic Clinician):",
                "body": "รักษาตามมาตรฐานวิชาชีพอย่างปลอดภัย เข้าใจบริบทครอบครัวและสังคมของผู้ป่วย รวมถึงใช้หลัก [[การป้องกันระดับที่ 4 (Quaternary Prevention)]] เพื่อหลีกเลี่ยงการตรวจหรือรักษาที่เกินความจำเป็น"
            },
            {
                "lead": "บทบาทที่ 2 และ 3 — ผู้ประสานการดูแลและผู้ร่วมพัฒนาระบบ (Navigator & Change Agent):",
                "body": "ช่วยประสานสิทธิการรักษา การส่งต่อสองทาง และทีมสหวิชาชีพ [[ไม่ให้ผู้ป่วยตกหล่นระหว่างทาง]] พร้อมนำข้อมูลปัญหาหน้างานไปร่วมปรับปรุงระบบของโรงพยาบาลและชุมชน"
            }
        ],
        "notes": "สไลด์คู่ที่ 25 (S50–S51): เชื่อมบริการสุขภาพ 5 ประเภทตลอดช่วงชีวิตเข้ากับบทบาทแพทย์ทั้ง 3 มิติ"
    },
    {
        "id": "levels-of-care-4cs",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-4",
        "actLabel": "STAGE 3 · #3 BY 4 RESOURCE LEVELS & PRIMARY CARE HUB",
        "timeA": "09.01 – 09.01 น.",
        "timeB": "09.01 – 09.02 น.",
        "title": "ระดับทรัพยากรบริการสุขภาพ 4 ระดับ ระบบส่งต่อสองทาง และบริการปฐมภูมิในฐานะศูนย์กลางประสานงาน",
        "fwImg": "hs2-concise-fig05.jpg",
        "overallSummaryHtml": "การแบ่งระดับหน่วยบริการตามความซับซ้อนของทรัพยากรออกเป็น 4 ระดับ (ปฐมภูมิ ทุติยภูมิ ตติยภูมิ และจตุตถภูมิ/ตติยภูมิขั้นสูง) บนฐานการดูแลตนเองในชุมชน จะทำงานได้อย่างมีประสิทธิภาพเมื่อมี <strong>ระบบส่งต่อสองทิศทาง (Bidirectional Referral)</strong> โดยมี <strong>บริการปฐมภูมิเป็นศูนย์กลางประสานการดูแล (Coordination Hub)</strong> ตามหลัก <code>4Cs</code> ของ Starfield",
        "anchorHtml": "<strong>ตอบ LO 5 (Spec 5):</strong> พีระมิดบริการ 4 ระดับ + <code>ส่งต่อขึ้นและส่งกลับพร้อมข้อมูล</code> + ปฐมภูมิเป็นศูนย์กลาง (<code>4Cs / 5S–5M–5C</code>)",
        "keyPoints": [
            {
                "lead": "พีระมิดบริการสุขภาพ 4 ระดับบนฐานการดูแลตนเอง (#3 By Resource Complexity):",
                "body": "ฐานล่างสุดคือการดูแลตนเองและครอบครัว เชื่อมสู่ [[(1) ปฐมภูมิใกล้บ้าน]] [[(2) ทุติยภูมิ]] (แพทย์เฉพาะทางสาขาหลักและผู้ป่วยใน) [[(3) ตติยภูมิซับซ้อนสูง]] และ [[(4) ตติยภูมิขั้นสูง/จตุตถภูมิ]] เช่น ศูนย์ปลูกถ่ายอวัยวะและโรคหายาก"
            },
            {
                "lead": "หัวใจของเครือข่ายคือ ‘ส่งต่อขึ้นเมื่อเกินกำลัง และส่งกลับเมื่ออาการคงที่’ (2-Way Referral):",
                "body": "ส่งต่อผู้ป่วยขึ้น (Up-referral) เมื่อต้องการเครื่องมือหรือผู้เชี่ยวชาญ และต้อง [[ส่งกลับพื้นที่พร้อมแผนการดูแลชัดเจน (Down-referral)]] เมื่อพ้นระยะวิกฤตเพื่อให้ทีมใกล้บ้านดูแลต่อเนื่อง"
            },
            {
                "lead": "บริการปฐมภูมินิยามด้วย ‘หน้าที่หลัก 4 ประการ’ ไม่ใช่ขนาดอาคาร (Starfield's 4Cs):",
                "body": "ต้องทำหน้าที่เป็น [[ด่านแรกที่เข้าถึงง่าย (First-contact)]] [[ดูแลต่อเนื่องระยะยาว (Continuity)]] [[ครอบคลุมองค์รวมทั้งกาย–ใจ–สังคม (Comprehensiveness)]] และ [[ประสานการดูแลข้ามระดับ (Coordination)]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 26 (S52–S53): พีระมิดบริการสุขภาพ 4 ระดับ ระบบส่งต่อสองทาง และหน้าที่ 4Cs ของบริการปฐมภูมิ (Starfield, 2005; WHO, 2008)"
    },
    {
        "id": "ecology-of-medical-care",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-4",
        "actLabel": "STAGE 3 · ECOLOGY OF MEDICAL CARE (1,000 PEOPLE / MONTH)",
        "timeA": "09.02 – 09.03 น.",
        "timeB": "09.03 – 09.03 น.",
        "title": "ภาพรวมการใช้บริการสุขภาพจริงของประชากร 1,000 คนใน 1 เดือน (Ecology of Medical Care)",
        "fwImg": "hs2/hd_concise_fig09.jpg",
        "overallSummaryHtml": "งานศึกษาคลาสสิกเรื่อง <em>Ecology of Medical Care</em> (White et al., 1961; Green et al., 2001) ชี้ให้เห็นว่า ในประชากรทั่วไป 1,000 คนต่อเดือน ผู้ที่มีอาการเจ็บป่วยส่วนใหญ่ดูแลตนเองหรือรับบริการใกล้บ้าน โดยมีผู้รับบริการผู้ป่วยนอกมากกว่าผู้ป่วยในถึงราว <strong>30 เท่า</strong> และมีไม่ถึง 1 คนที่ต้องนอนรักษาในโรงพยาบาลโรงเรียนแพทย์ ยืนยันว่า <strong>บริการปฐมภูมิและผู้ป่วยนอกคือฐานรากหลักของระบบสุขภาพ</strong>",
        "anchorHtml": "<strong>มุมมองระดับประชากร:</strong> ผู้ป่วยนอกมากกว่าผู้ป่วยใน <code>~30 : 1</code> — หอผู้ป่วยในโรงเรียนแพทย์เป็นเพียงยอดภูเขาน้ำแข็ง",
        "keyPoints": [
            {
                "lead": "ระวังอคติจากการเห็นเฉพาะเคสหนักในโรงเรียนแพทย์ (Hospital-Centric Bias):",
                "body": "จากประชากร 1,000 คนในแต่ละเดือน มีผู้มีอาการป่วยราว 800 คน ไปตรวจแบบผู้ป่วยนอก 217 คน [[รับไว้เป็นผู้ป่วยในโรงพยาบาลทั่วไปเพียง 8 คน]] และ [[นอนโรงพยาบาลโรงเรียนแพทย์เพียง 0.7 คน]]"
            },
            {
                "lead": "ทำไมความเข้มแข็งของหน่วยปฐมภูมิและ OPD จึงชี้ชะตาโรงพยาบาลใหญ่:",
                "body": "หากประชาชนไม่มั่นใจหน่วยบริการใกล้บ้าน เพียงผู้ป่วยสัดส่วนเล็กน้อยที่ [[ข้ามระดับมารวมตัวกันที่โรงพยาบาลศูนย์]] ก็จะทำให้ห้องฉุกเฉินและหอผู้ป่วยในแออัดเกินขีดความสามารถทันที"
            },
            {
                "lead": "จัดสรรทรัพยากรให้สอดคล้องกับความต้องการจริงของประชากรส่วนใหญ่:",
                "body": "ผู้บริหารต้องลงทุนยกระดับ [[ความรอบรู้ด้านการดูแลตนเอง]] เสริมความพร้อมของยาและการตรวจทางห้องปฏิบัติการในหน่วยปฐมภูมิ และวางระบบคัดกรองส่งต่อที่แม่นยำ"
            }
        ],
        "notes": "สไลด์คู่ที่ 27 (S54–S55): ตัวเลขคลาสสิก Ecology of Medical Care (White 1961; Green 2001) ชี้ให้เห็นความสำคัญของบริการผู้ป่วยนอกและปฐมภูมิ"
    },
    {
        "id": "ambulatory-ods-newnormal",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-4",
        "actLabel": "STAGE 3 · AMBULATORY CARE, SELF-CONTAINED ODS & NEW OPD",
        "timeA": "09.03 – 09.04 น.",
        "timeB": "09.04 – 09.04 น.",
        "title": "การจัดระบบบริการผู้ป่วยนอก (Ambulatory Care), ศัลยกรรมวันเดียวกลับ (ODS) และบริการผู้ป่วยนอกวิถีใหม่",
        "fwImg": "hs2/hd_concise_fig10.jpg",
        "overallSummaryHtml": "บริการผู้ป่วยนอก (<em>Ambulatory Care</em>) หมายถึงบริการทุกชนิดที่ผู้ป่วยมารับแล้วกลับบ้านได้โดยไม่ต้องนอนค้างคืน ซึ่งกว้างกว่าบริการปฐมภูมิ การจัดระบบยุคใหม่มุ่งย้ายหัตถการที่ปลอดภัยมาทำใน <strong>หน่วยผ่าตัดวันเดียวกลับที่แยกพื้นที่เฉพาะ (Self-Contained ODS)</strong> และกระจายการติดตามโรคเรื้อรังอาการคงที่ออกสู่ใกล้บ้านและการแพทย์ทางไกล เพื่อลดความแออัดและลดค่าใช้จ่ายแฝงของครอบครัว",
        "anchorHtml": "<strong>แยกคำสำคัญ (Quiz ข้อ 5):</strong> <code>Ambulatory Care</code> (ไม่ค้างคืน — รวมคลินิกเฉพาะทาง รพศ.) &ne; <code>Primary Care</code> (หน้าที่ 4Cs) + เกณฑ์คัดกรอง <code>ODS 3 มิติ</code>",
        "keyPoints": [
            {
                "lead": "แยก ‘บริการผู้ป่วยนอก’ ออกจาก ‘บริการปฐมภูมิ’ ให้ชัดเจน:",
                "body": "คลินิกเฉพาะทางโรคหัวใจในโรงพยาบาลศูนย์ [[จัดเป็น Ambulatory Care]] เพราะผู้ป่วยไม่นอนค้างคืน แต่ [[ไม่ใช่ Primary Care]] เพราะไม่ได้ทำหน้าที่ด่านแรกที่ดูแลองค์รวมต่อเนื่อง"
            },
            {
                "lead": "หน่วยผ่าตัดวันเดียวกลับแบบแยกสัดส่วนเฉพาะ (Self-Contained ODS) และเกณฑ์ 3 มิติ:",
                "body": "แยกห้องผ่าตัดและจุดพักฟื้นออกจากผู้ป่วยใน [[เพื่อไม่ให้ถูกเคสฉุกเฉินเบียดเลื่อนคิว]] โดยคัดกรองครบ 3 มิติ คือ (1) โรคประจำตัวคงที่ (2) หัตถการเสี่ยงเสียเลือดต่ำ–คุมปวดด้วยยากินได้ และ (3) [[มีผู้ดูแลที่บ้าน 24 ชม. แรก และเดินทางกลับ รพ. ได้ใน 1 ชม.]]"
            },
            {
                "lead": "บริการผู้ป่วยนอกวิถีใหม่ช่วยลดความแออัดและต้นทุนครัวเรือน (New Normal OPD):",
                "body": "ผู้ป่วยโรคเรื้อรังที่อาการคงที่สามารถ [[เจาะเลือดใกล้บ้าน]] พบแพทย์ผ่าน [[ระบบการแพทย์ทางไกล (Telemedicine)]] และรับยาที่ร้านยาชุมชนอบอุ่นหรือทางไปรษณีย์"
            }
        ],
        "notes": "สไลด์คู่ที่ 28 (S56–S57): ครอบคลุมความต่าง Ambulatory vs Primary Care, หน่วย Self-Contained ODS เกณฑ์ 3 มิติ และ New Normal OPD"
    },
    {
        "id": "care-cycle-trajectories-7models",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CARE CYCLE, TRAJECTORIES & 7 MODELS OF CARE",
        "timeA": "09.04 – 09.05 น.",
        "timeB": "09.05 – 09.06 น.",
        "title": "ธรรมชาติการดำเนินโรค วงจรการดูแล (Care Cycle) และการจำแนก 7 รูปแบบการดูแลตามความต้องการของประชากร",
        "fwImg": "hs2/hs2_nb_care_cycle_7models.jpg",
        "overallSummaryHtml": "เมื่อโครงสร้างประชากรเปลี่ยนจากยุคโรคติดเชื้อที่เสียชีวิตฉับพลัน (<em>Sudden Death</em>) มาสู่ยุคโรคเรื้อรังที่มีอาการกำเริบสลับฟื้นตัว (<em>The Hilly Road</em>) และสังคมสูงวัยที่เสื่อมถอยยาวนาน (<em>Delayed Death</em>) <strong>การตั้งรับรักษาเฉพาะระยะเฉียบพลันในโรงพยาบาลเพียงรูปแบบเดียวจึงไม่ตอบโจทย์อีกต่อไป</strong> ระบบสุขภาพต้องจัดบริการให้ครบทั้ง <strong>7 รูปแบบการดูแล</strong> ครอบคลุมทั้งสายคุมโรคต่อเนื่องในชุมชนและสายวิกฤต–ฟื้นฟู–พึ่งพิง–ระยะท้าย",
        "anchorHtml": "<strong>แกนหลัก Models of Care:</strong> แยกเส้นทาง <code>ผู้ป่วยนอกทั่วไป vs. (4) Chronic Care</code> ออกจากเส้นทาง <code>(1) Emergency &rarr; (2) Acute &rarr; (3) IMC / (5) LTC / (6) Palliative &rarr; (7) EoLC</code>",
        "keyPoints": [
            {
                "lead": "วงจรการดูแลครบตั้งแต่ก่อนป่วยจนถึงระยะฟื้นฟู (Generic Care Cycle — Verbeek & Lord, 2007):",
                "body": "เชื่อมตั้งแต่การส่งเสริมสุขภาพและป้องกันโรคในประชากร การคัดกรองกลุ่มเสี่ยง ไปจนถึงการวินิจฉัย รักษา ติดตามควบคุมโรค และฟื้นฟูสมรรถภาพรายบุคคล"
            },
            {
                "lead": "เส้นทางผู้ป่วยนอกและโรคเรื้อรังไม่ต้องรอให้ทรุดหนักก่อนจึงเริ่มดูแล (Outpatient & Chronic):",
                "body": "ความเจ็บป่วยเล็กน้อยใช้บริการผู้ป่วยนอกครั้งคราว (Episodic OPD) แล้วหายกลับสู่ปกติ ส่วนผู้ป่วยเบาหวานหรือความดันโลหิตสูงต้องเข้าสู่ [[(4) Chronic Care เชิงรุกต่อเนื่อง]] เพื่อคุมโรคและป้องกันไม่ให้เกิดภาวะวิกฤตเฉียบพลัน"
            },
            {
                "lead": "เส้นทางวิกฤต หลังพ้นวิกฤต และระยะท้ายของชีวิต (Acute, Post-Acute & End-of-Life):",
                "body": "เมื่อเกิดภาวะคุกคามชีวิตใช้ [[(1) Emergency]] และ [[(2) Acute Care]] เพื่อกู้ชีพและทำให้อาการสงบ จากนั้นส่งต่อสู่สะพานฟื้นฟู [[(3) IMC]] (≤ 6 เดือน) หรือ [[(5) LTC]] (ดูแลภาวะพึ่งพิงระยะยาว) พร้อมผสาน [[(6) Palliative]] และ [[(7) EoLC]] (≤ 12 เดือนสุดท้าย)"
            }
        ],
        "notes": "สไลด์คู่ที่ 29 (S58–S59): ภาพรวมธรรมชาติการดำเนินโรคและเหตุผลเชิงระบบที่ต้องมีครบทั้ง 7 Models of Care"
    },
    {
        "id": "6w-service-design-engine",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · LO 6 · TWO-STEP 6W SERVICE DESIGN ENGINE",
        "timeA": "09.06 – 09.06 น.",
        "timeB": "09.06 – 09.07 น.",
        "title": "หลักการออกแบบบริการสุขภาพ 2 ขั้นตอนตามกรอบ 6W (Function Drives Structure)",
        "fwImg": "hs2/hd_6w_engine.jpg",
        "overallSummaryHtml": "หลักคิดสำคัญของการเลือกรูปแบบการดูแลคือ <strong>‘เป้าหมายการดูแลเป็นตัวกำหนดโครงสร้างบริการ’ (Function Drives Structure)</strong> โดยใช้คำถาม <code>6W</code> แบ่งเป็น 2 ขั้นตอน คือประเมินสภาวะผู้ป่วยและเป้าหมายหลัก (<code>WHO &amp; WHY</code>) ให้ชัดก่อน แล้วจึงออกแบบกรอบเวลา กิจกรรม ทีมผู้ดูแล และสถานที่จัดบริการ (<code>WHEN · WHAT · WHICH · WHERE</code>) ให้สอดคล้องกัน",
        "anchorHtml": "<strong>เครื่องมือวิเคราะห์ Case 2 &amp; Case 3 (Spec 6):</strong> ขั้นที่ 1 <code>WHO &amp; WHY</code> เป็นตัวกำหนด ขั้นที่ 2 <code>WHEN · WHAT · WHICH · WHERE</code>",
        "keyPoints": [
            {
                "lead": "ขั้นตอนที่ 1 — ตั้งต้นจากสภาวะผู้ป่วยและเป้าหมายหลักในระยะนั้น (Step 1: WHO & WHY):",
                "body": "ประเมินว่าผู้ป่วยมีสัญญาณชีพคงที่หรือยัง และช่วยเหลือตนเองได้เพียงใด ([[WHO]]) เพื่อกำหนดเป้าหมายหลัก ([[WHY]]) ว่าต้องการกู้ชีพ ทำให้อาการสงบ ฟื้นฟูสมรรถภาพ คุมโรคเรื้อรัง พยุงกิจวัตร หรือบรรเทาความทุกข์ทรมาน"
            },
            {
                "lead": "ขั้นตอนที่ 2 — ออกแบบระบบรองรับทั้ง 4 ด้านให้สอดรับกัน (Step 2: WHEN · WHAT · WHICH · WHERE):",
                "body": "กำหนดความเร่งด่วนและกรอบเวลา ([[WHEN]]) กิจกรรมการรักษาดูแล ([[WHAT]]) บทบาททีมสหวิชาชีพและครอบครัว ([[WHICH]]) ตลอดจนสถานที่รับบริการและทิศทางส่งต่อ ([[WHERE]])"
            },
            {
                "lead": "ผู้ป่วยหนึ่งคนเคลื่อนผ่านหลายรูปแบบการดูแลตามระยะของโรค (Dynamic Patient Journey):",
                "body": "เช่น ผู้ป่วยโรคหลอดเลือดสมองตีบต้องเปลี่ยนผ่านจาก [[Emergency]] (นาทีทอง) ➔ [[Acute Stroke Unit]] (วัน–สัปดาห์) ➔ [[IMC ฟื้นฟูเข้มข้น]] (≤ 6 เดือน) ➔ [[Chronic Care]] คุมปัจจัยเสี่ยงที่หน่วยปฐมภูมิระยะยาว"
            }
        ],
        "notes": "สไลด์คู่ที่ 30 (S60–S61): กรอบ 6W เป็นเครื่องมือหลักสำหรับวิเคราะห์กรณีศึกษาที่ 2 และ 3 ในห้องย่อย"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-01-emergency",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (1) Emergency Care: จุดเกิดเหตุ ➔ EMS 1669 ➔ ER รพช. ส่งต่อด่วน",
        "vdoPoster": "hs2/vdo_01_emergency.jpg",
        "clips": [
            {
                "ytId": "PLLubuaAJgQ",
                "start": 2,
                "end": 28,
                "tabLabel": "คลิป A: รามาฯ ICU กู้ชีพ (00:02–00:28)",
                "caption": "โฆษณามูลนิธิรามาธิบดี — นาทีวิกฤตคุกคามชีวิตในห้องฉุกเฉินและหอผู้ป่วยวิกฤต (หยุดอัตโนมัติที่ 00:28)"
            },
            {
                "ytId": "Lufoqu8CCRQ",
                "start": 15,
                "end": 183,
                "tabLabel": "คลิป B: หกล้ม ➔ EMS ➔ ER รพช. ส่งต่อ (00:15–03:03)",
                "caption": "รพ.สูงเม่น–รพ.แพร่ — หกล้มสะโพกหัก ➔ EMS ดามสะโพก ➔ ER รพ.สูงเม่น เอกซเรย์ ระงับปวด และส่งต่อ Fast Track (หยุดอัตโนมัติที่ 03:03)"
            }
        ],
        "prompts": [
            {
                "lead": "WHO & WHEN (ภาวะคุกคามชีวิตที่ต้องแข่งกับเวลาเป็นนาที–ชั่วโมง):",
                "body": "สังเกตความเร่งด่วนตั้งแต่ [[ภาวะวิกฤตใน ICU]] ไปจนถึงอุบัติเหตุผู้สูงอายุหกล้มสะโพกหักที่บ้านซึ่งต้องการการช่วยเหลือฉุกเฉินโดยไม่นัดหมาย"
            },
            {
                "lead": "WHAT & WHERE (ห่วงโซ่ฉุกเฉินตั้งแต่จุดเกิดเหตุถึงห้องฉุกเฉิน รพช. — นาที 00:15–02:25):",
                "body": "เริ่มตั้งแต่ [[ทีมกู้ชีพ EMS 1669 ดามสะโพกเคลื่อนย้ายปลอดภัย]] นำส่งห้องฉุกเฉิน รพ.สูงเม่น เอกซเรย์พบคอกระดูกต้นขาหัก และ [[โทรประสานช่องทางด่วนศัลยแพทย์ รพ.แพร่ ทันที]]"
            },
            {
                "lead": "WHY (ประคองอาการ ระงับปวด และส่งต่อไร้รอยต่อ — นาที 02:26–03:03):",
                "body": "แพทย์ห้องฉุกเฉิน [[เปิดเส้นน้ำเกลือ ให้มอร์ฟีนระงับปวด งดน้ำ–อาหาร และส่งต่อเข้า ER Fast Track]] เพื่อเข้าสู่ระยะ Acute Care โดยไม่เสียเวลาทอง"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (1) Emergency Care และห่วงโซ่บริการฉุกเฉินของ WHO &rarr;",
        "notes": "เล่นคลิปตัดกระชับ 26–47 วินาที เพื่อชี้ให้เห็นห่วงโซ่ Emergency Care ตั้งแต่จุดเกิดเหตุถึงห้องฉุกเฉินและ ICU",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 1 → EMERGENCY CARE",
        "timeWindow": "09.07 – 09.08 น."
    },
    {
        "id": "model1-emergency-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (1) EMERGENCY CARE",
        "timeA": "09.08 – 09.08 น.",
        "timeB": "09.08 – 09.09 น.",
        "title": "รูปแบบที่ (1) Emergency Care: การดูแลภาวะฉุกเฉินคุกคามชีวิตเร่งด่วนและห่วงโซ่กู้ชีพ 1669",
        "fwImg": "hs2-concise-fig06.png",
        "overallSummaryHtml": "การดูแลผู้ป่วยฉุกเฉิน (<em>Emergency Care</em>) นิยามด้วย <strong>ภาวะคุกคามชีวิตเฉพาะหน้าที่ต้องกู้ชีพและคัดแยกความเร่งด่วนทันทีโดยไม่นัดหมาย</strong> ในกรอบเวลาเป็นนาทีถึงชั่วโมง ไม่ได้นิยามตามชื่อห้องฉุกเฉินเพียงอย่างเดียว ความสำเร็จจึงขึ้นอยู่กับความต่อเนื่องของห่วงโซ่กู้ชีพตั้งแต่จุดเกิดเหตุ (<code>สายด่วน 1669</code>) ห้องฉุกเฉิน (<code>ED</code>) ไปจนถึงการส่งต่อเข้าหอผู้ป่วยรักษาจำเพาะ",
        "anchorHtml": "<strong>Model (1) Anatomy:</strong> <code>สัญญาณชีพไม่คงที่ / แข่งกับเวลา</code> &middot; เป้าหมายกู้ชีพ (นาที–ชั่วโมง) &middot; <code>จุดเกิดเหตุ 1669 &rarr; ห้องฉุกเฉิน</code>",
        "keyPoints": [
            {
                "lead": "ผู้ป่วยเป้าหมายและหัวใจของการดูแล (WHO Emergency Care System, 2018):",
                "body": "ผู้ป่วยมี [[สัญญาณชีพไม่คงที่หรือเสี่ยงเสียชีวิตและพิการรุนแรงเฉียบพลัน]] เช่น หัวใจหยุดเต้น ช็อก หายใจล้มเหลว บาดเจ็บรุนแรง หรือโรคหลอดเลือดสมองและหัวใจตีบเฉียบพลัน ที่ต้องกู้ชีพทันที"
            },
            {
                "lead": "ห่วงโซ่กู้ชีพ 3 ช่วงที่ต้องเชื่อมต่อไม่สะดุด (Scene ➔ Transport 1669 ➔ ED):",
                "body": "เริ่มตั้งแต่การปฐมพยาบาลและแจ้งเหตุของคนใกล้ตัว [[ศูนย์สั่งการและชุดปฏิบัติการฉุกเฉิน 1669]] การคัดแยกระดับความเร่งด่วน (Triage) และการกู้ชีพในห้องฉุกเฉิน"
            },
            {
                "lead": "แยกจากชื่อสถานที่ให้ชัด — ดูที่ ‘ความเร่งด่วนของอาการ’ เป็นหลัก:",
                "body": "ผู้ป่วยอาการเล็กน้อยที่มาตรวจห้องฉุกเฉินนอกเวลาราชการ [[ไม่นับเป็นบริการฉุกเฉินตามเกณฑ์ทางการแพทย์]] ในทางกลับกัน ผู้ป่วยในหอผู้ป่วยสามัญที่หัวใจหยุดเต้นกะทันหันต้องได้รับ [[การกู้ชีพฉุกเฉิน (Emergency Care)]] ทันที"
            }
        ],
        "notes": "สไลด์คู่ที่ 31 (S63–S64): กรอบ WHO Emergency Care System Framework (2018) และจุดตัดของการดูแลฉุกเฉิน"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-02-acute",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (2) Acute Care: สหวิชาชีพประเมินความพร้อมและผ่าตัดเร็วใน 48–72 ชม.",
        "vdoPoster": "hs2/vdo_02_acute.jpg",
        "clips": [
            {
                "ytId": "Lufoqu8CCRQ",
                "start": 273,
                "end": 318,
                "tabLabel": "คลิปช่วงสำคัญ: ประเมินสหวิชาชีพ & ผ่าตัดเร็วใน รพ. (04:33–05:18 · 45s)",
                "caption": "รพ.แพร่ Fast Track — รับผู้ป่วยใน ประเมินโรคร่วมหัวใจ (EKG/AF) โดยทีมสหวิชาชีพ และผ่าตัดเร็วภายใน 48–72 ชั่วโมง"
            }
        ],
        "prompts": [
            {
                "lead": "WHO (อาการยังไม่คงที่และมีโรคร่วมที่เสี่ยงทรุดลงได้):",
                "body": "แม้พ้นห้องฉุกเฉินมาแล้ว ผู้สูงอายุกระดูกสะโพกหักมักมีโรคร่วมสำคัญ เช่น [[ภาวะหัวใจเต้นผิดจังหวะ (AF)]] ที่ต้องรับไว้เฝ้าระวังใกล้ชิดในหอผู้ป่วยใน"
            },
            {
                "lead": "WHICH & WHAT (ทีมสหวิชาชีพผู้ป่วยในทำงานประสานกันอย่างเร่งรัด):",
                "body": "ศัลยแพทย์กระดูกและข้อ อายุรแพทย์ และวิสัญญีแพทย์ร่วมประเมินความพร้อมก่อนผ่าตัดอย่างรวดเร็ว เพื่อ [[ผ่าตัดให้ได้ภายใน 48–72 ชั่วโมง]] ลดโรคแทรกซ้อนจากการนอนติดเตียง"
            },
            {
                "lead": "WHY (เป้าหมายชัดเจนและมีจุดสิ้นสุดของรอบการรักษา):",
                "body": "มุ่งแก้ไขพยาธิสภาพเฉียบพลันและ [[ทำให้อาการทางคลินิกคงที่ (Medical Stabilization)]] เพื่อเตรียมส่งต่อผู้ป่วยเข้าสู่ระยะฟื้นฟูสมรรถภาพ (IMC)"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (2) Acute Care และข้อควรระวังกับดัก ‘สัญญาณชีพแรกรับปกติ’ &rarr;",
        "notes": "คลิปผู้ป่วยสะโพกหัก รพ.แพร่ ช่วง 04:33–05:18 (45 วินาที) แสดงบทบาทการรักษาผู้ป่วยในระยะเฉียบพลัน (Inpatient Acute Care)",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 2 → ACUTE CARE",
        "timeWindow": "09.09 – 09.10 น."
    },
    {
        "id": "model2-acute-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (2) ACUTE CARE (CASE 2)",
        "timeA": "09.10 – 09.11 น.",
        "timeB": "09.11 – 09.11 น.",
        "title": "รูปแบบที่ (2) Acute Care: การดูแลผู้ป่วยระยะเฉียบพลันในโรงพยาบาล และกับดัก ‘สัญญาณชีพแรกรับปกติ’",
        "fwImg": "hs2/hd_acute_care_framework.jpg",
        "overallSummaryHtml": "การดูแลผู้ป่วยระยะเฉียบพลัน (<em>Acute Care</em>) มุ่งวินิจฉัยและรักษาภาวะเจ็บป่วยรุนแรงหรือโรคที่กำเริบเฉียบพลัน ซึ่ง <strong>อาการยังไม่คงที่และเสี่ยงทรุดลงได้</strong> จึงต้องใช้บุคลากรและเครื่องมือระดับโรงพยาบาลเฝ้าระวังต่อเนื่องเป็นวันถึงสัปดาห์ ทั้งนี้ แพทย์ต้องระวังว่า <strong>เกณฑ์รับไว้เป็นผู้ป่วยในไม่ได้ดูแค่สัญญาณชีพผิดปกติ</strong> แต่รวมถึงภาวะละเลยการดูแลตนเองรุนแรงที่บ้านดูแลต่อไม่ได้อย่างปลอดภัย",
        "anchorHtml": "<strong>Model (2) &amp; กับดัก Case 2 (Quiz ข้อ 6):</strong> อาการยังไม่คงที่ (วัน–สัปดาห์) + เกณฑ์ <code>ละเลยตนเองรุนแรง (Severe Self-Neglect)</code> แม้สัญญาณชีพปกติ!",
        "keyPoints": [
            {
                "lead": "สภาวะผู้ป่วยและเป้าหมายของการรักษาระยะเฉียบพลัน (Acute Stabilization):",
                "body": "อาการของโรคยังเปลี่ยนแปลงได้เร็ว จึงต้องเฝ้าระวังตลอด 24 ชั่วโมง ให้ยาทางหลอดเลือด ผ่าตัด หรือดูแลในหอผู้ป่วยใน (IPD/ICU) เพื่อ [[รักษาโรคเฉียบพลันและทำให้อาการคงที่พ้นขีดอันตราย]]"
            },
            {
                "lead": "ข้อควรระวังสำคัญ: อย่าหลงกับดัก ‘สัญญาณชีพแรกรับปกติ’ (Severe Self-Neglect Rule):",
                "body": "ผู้ป่วยโรคเรื้อรังหรือจิตเวชที่อาการกำเริบหนัก [[ไม่ดื่มน้ำและไม่รับประทานอาหารหลายวัน หรือเสี่ยงเป็นอันตรายเกินกว่าครอบครัวจะดูแลไหว]] ต้องรับไว้รักษาเป็นผู้ป่วยในระยะเฉียบพลันทันที แม้ความดันและชีพจรแรกรับยังปกติ"
            },
            {
                "lead": "เมื่ออาการคงที่แล้ว ต้องวางแผนส่งไม้ต่อทันที ไม่ปล่อยกลับบ้านแบบขาดช่วง:",
                "body": "เมื่อพ้นระยะวิกฤตและอาการสงบคงที่ ต้อง [[วางแผนจำหน่ายส่งต่อเข้าสู่การดูแลระยะกลาง (IMC) การดูแลระยะยาว (LTC) หรือคลินิกโรคเรื้อรังปฐมภูมิ]] ทันทีโดยไม่ปล่อยให้ขาดช่วง"
            }
        ],
        "notes": "สไลด์คู่ที่ 32 (S66–S67): กรอบแนวคิด Acute Care และกฎคัดกรองภาวะละเลยตนเองรุนแรงสำหรับ Case Discussion ที่ 2"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-04-imc",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (3) Intermediate Care: ฝึกลุกเดินหลังผ่าตัด & โปรแกรม PIMC เชื่อมบ้าน",
        "vdoPoster": "hs2/vdo_04_imc.jpg",
        "clips": [
            {
                "ytId": "Lufoqu8CCRQ",
                "start": 472,
                "end": 518,
                "tabLabel": "คลิปช่วงสำคัญ: กายภาพฝึกลุกเดิน & โปรแกรม PIMC (07:52–08:38 · 46s)",
                "caption": "รพ.แพร่ — นักกายภาพบำบัดสอนผู้ป่วยและญาติฝึกเดิน Walker 3 จังหวะหลังผ่าตัด พร้อมโปรแกรม PIMC ส่งต่อฟื้นฟูต่อเนื่องสู่ชุมชน"
            }
        ],
        "prompts": [
            {
                "lead": "WHO (พ้นระยะวิกฤตแล้ว แต่ยังช่วยเหลือตนเองได้ไม่เต็มที่):",
                "body": "หลังผ่าตัดข้อสะโพก สัญญาณชีพของผู้ป่วยคงที่แล้ว แต่ [[ยังเดินและทำกิจวัตรประจำวันเองไม่ได้ (Barthel Index < 15)]] หากปล่อยกลับบ้านทันทีเสี่ยงติดเตียงถาวร"
            },
            {
                "lead": "WHAT (หลัก Reablement — ฝึกให้ลงมือทำเอง ไม่ใช่ทำให้แทนทั้งหมด):",
                "body": "นักกายภาพบำบัดและพยาบาลเริ่ม [[ฝึกยืนและก้าวเดินด้วย Walker 3 จังหวะ พร้อมสอนญาติข้างเตียง]] ตั้งแต่วันที่ 2–3 หลังผ่าตัด"
            },
            {
                "lead": "WHEN & WHERE (สะพานฟื้นฟูในช่วงเวลาทองไม่เกิน 6 เดือน):",
                "body": "โปรแกรม PIMC ส่งต่อแผนฟื้นฟูจากโรงพยาบาลสู่ รพช. และบ้านอย่างต่อเนื่อง เพื่อ [[คืนสมรรถภาพและป้องกันภาวะติดเตียงถาวร]]"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (3) Intermediate Care (IMC) และพีระมิดบริการฟื้นฟู 5 ระดับ &rarr;",
        "notes": "คลิปต่อเนื่องของผู้ป่วยสะโพกหัก รพ.แพร่ (07:52–08:38 · 46 วินาที) เชื่อมรอยต่อทันทีหลังพ้นระยะ Acute Care สู่ (3) Intermediate Care (IMC)",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 3 → INTERMEDIATE CARE (IMC)",
        "timeWindow": "09.11 – 09.12 น."
    },
    {
        "id": "model4-intermediate-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (3) INTERMEDIATE CARE (IMC · ≤ 6 MONTHS)",
        "timeA": "09.12 – 09.13 น.",
        "timeB": "09.13 – 09.14 น.",
        "title": "รูปแบบที่ (3) Intermediate Care (IMC): สะพานฟื้นฟูสมรรถภาพและ Reablement ในช่วงเวลาทอง (≤ 6 เดือน)",
        "fwImg": "hs2/hd_concise_fig07.jpg",
        "overallSummaryHtml": "การดูแลระยะกลาง (<em>Intermediate Care: IMC</em>) เป็นบริการฟื้นฟูสมรรถภาพและฝึกทักษะการพึ่งตนเอง (<em>Reablement</em>) ที่มีกรอบเวลาจำกัด (ไม่เกิน 6 เดือนหลังพ้นวิกฤต) ทำหน้าที่เป็นสะพานเชื่อมทั้ง <strong>ขาลงหลังพ้นการรักษาระยะเฉียบพลันในโรงพยาบาล (<em>Step-Down</em>)</strong> และ <strong>ขาขึ้นจากชุมชนเพื่อลดการนอนโรงพยาบาลโดยไม่จำเป็น (<em>Step-Up</em>)</strong> เพื่อสกัดกั้นไม่ให้ผู้ป่วยกลายเป็นผู้ป่วยติดเตียงถาวร",
        "anchorHtml": "<strong>Model (3) Anatomy:</strong> <code>สัญญาณชีพคงที่ + บกพร่องกิจวัตร (BI &lt; 15)</code> &middot; เร่งฟื้นฟูใน <code>&le; 6 เดือน</code> &middot; <code>Reablement</code>",
        "keyPoints": [
            {
                "lead": "เกณฑ์คัดเข้าและเป้าหมายในช่วงเวลาทอง 6 เดือน (NICE NG74 & Service Plan สธ.):",
                "body": "ผู้ป่วยพ้นวิกฤตและสัญญาณชีพคงที่แล้ว แต่ยังทำกิจวัตรเองได้ลดลง (ไทยเน้น 4 โรคหลัก: [[Stroke, บาดเจ็บสมอง, บาดเจ็บไขสันหลัง และสะโพกหักอายุ ≥ 50 ปี ที่มี Barthel Index < 15]]) และมีศักยภาพฟื้นตัวได้ใน 6 เดือน"
            },
            {
                "lead": "หัวใจของ Reablement คือ ‘ชี้แนะและฝึกให้ทำเอง’ ไม่ใช่ ‘ทำให้แทนทุกอย่าง’:",
                "body": "ทีมสหวิชาชีพเวชศาสตร์ฟื้นฟูประเมินผู้ป่วยแบบองค์รวม ปรับสภาพบ้าน และ [[เสริมความมั่นใจให้ผู้ป่วยกลับมาพึ่งพาตนเองได้มากที่สุด]]"
            },
            {
                "lead": "จุดตัดที่แยก IMC ออกจาก Acute Care และ LTC อย่างชัดเจน:",
                "body": "ต่างจาก Acute Care ตรงที่ [[อาการทางคลินิกสงบคงที่แล้ว]] และต่างจาก LTC ตรงที่ IMC [[มุ่งหวังให้สมรรถภาพกลับคืนและมีกำหนดเวลาสิ้นสุดโปรแกรมชัดเจน (≤ 6 เดือน)]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 34 (S72–S73): กรอบแนวคิดสากล NICE NG74 และเกณฑ์ Service Plan IMC 4 โรคหลักของกระทรวงสาธารณสุขไทย"
    },
    {
        "id": "who-rehab-pyramid",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · WHO 5-TIER REHABILITATION PYRAMID",
        "timeA": "09.14 – 09.14 น.",
        "timeB": "09.14 – 09.15 น.",
        "title": "พีระมิดบริการฟื้นฟูสมรรถภาพ 5 ระดับของ WHO และการคืนความสามารถในการใช้ชีวิตจริง (ICF Functioning)",
        "fwImg": "hs2/hd_concise_fig08.jpg",
        "overallSummaryHtml": "องค์การอนามัยโลกกำหนดให้การฟื้นฟูสมรรถภาพเป็นบริการหลักสำหรับทุกคนที่สูญเสียความสามารถในการทำงานของร่างกายตามกรอบ <code>ICF</code> โดยจัดระบบเป็นพีระมิด 5 ระดับ ตั้งแต่ศูนย์ฟื้นฟูเฉพาะทางในโรงพยาบาลตติยภูมิ เชื่อมลงสู่โรงพยาบาลทั่วไป คลินิกกายภาพบำบัดใกล้บ้าน หน่วยปฐมภูมิ และชุมชน เพื่อให้ผู้ป่วยรับการฟื้นฟูต่อเนื่องหลังกลับบ้านได้จริง",
        "anchorHtml": "<strong>โครงสร้างรองรับ IMC &amp; LTC:</strong> พีระมิดบริการฟื้นฟู 5 ระดับ + การจัดหากายอุปกรณ์และเทคโนโลยีช่วยเหลือใกล้บ้าน",
        "keyPoints": [
            {
                "lead": "เป้าหมายของการฟื้นฟูคือ ‘การใช้ชีวิตและทำกิจกรรมได้จริง’ (ICF Functioning):",
                "body": "ไม่ประเมินเฉพาะรอยโรคที่อวัยวะ แต่มองครบทั้ง [[ความสามารถในการทำกิจวัตร การกลับไปมีส่วนร่วมในครอบครัว–สังคม และสภาพแวดล้อมรอบตัวผู้ป่วย]]"
            },
            {
                "lead": "เครือข่ายบริการฟื้นฟู 5 ระดับตั้งแต่ศูนย์เชี่ยวชาญถึงบ้านผู้ป่วย:",
                "body": "เริ่มจากศูนย์ฟื้นฟูซับซ้อนสูง (เช่น บาดเจ็บไขสันหลังรุนแรง) ลดหลั่นสู่แผนกฟื้นฟูในโรงพยาบาลทั่วไป [[คลินิกกายภาพบำบัดอบอุ่น/หน่วยปฐมภูมิ]] และ [[การฟื้นฟูโดยชุมชน (CBR)]] ถึงบ้าน"
            },
            {
                "lead": "กายอุปกรณ์และการดัดแปลงสภาพบ้านคือคานงัดลดภาวะพึ่งพิง:",
                "body": "การจัดหา [[อุปกรณ์ช่วยเดิน รถเข็น และราวจับในบ้าน]] อย่างทันเวลา ช่วยลดอุบัติเหตุหกล้มซ้ำและลดการกลับเข้าโรงพยาบาลได้อย่างเป็นรูปธรรม"
            }
        ],
        "notes": "สไลด์คู่ที่ 35 (S74–S75): พีระมิดบริการฟื้นฟูสมรรถภาพ 5 ระดับของ WHO ที่หนุนเสริมทั้งระบบ IMC และ LTC"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-03-chronic",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (4) Chronic Care: ร.ร.อ่อนหวาน (โรคสงบ) & หมู่บ้านลดหวาน–มัน–เค็ม",
        "vdoPoster": "hs2/vdo_03_chronic.jpg",
        "clips": [
            {
                "ytId": "B8Haq2Mn0g8",
                "start": 197,
                "end": 242,
                "tabLabel": "คลิป A: ร.ร.อ่อนหวาน ท่าทราย & กปท. สู่โรคสงบ (03:17–04:02 · 45s)",
                "caption": "ร.ร.อ่อนหวานวิทยาเขตท่าทราย จ.นครนายก — พลังชุมชนและกองทุน กปท. หนุนผู้ป่วยจัดการตนเองสู่ระยะเบาหวานสงบ (Remission)"
            },
            {
                "ytId": "hLuqdu88Hrw",
                "start": 655,
                "end": 698,
                "tabLabel": "คลิป B: หมู่บ้านลดหวานมันเค็ม วัดโซเดียมในชุมชน (10:55–11:38 · 43s)",
                "caption": "หมู่บ้านลดหวาน มัน เค็ม และไม่ปรุงเพิ่ม — ใช้เครื่องวัดความเค็มในชามอาหารจริงและปรับสิ่งแวดล้อมอาหารระดับชุมชน"
            }
        ],
        "prompts": [
            {
                "lead": "WHO & WHERE (ผู้ป่วยอาการคงที่ แต่ต้องคุมโรคในชีวิตจริง 365 วัน):",
                "body": "โรคไม่ติดต่อเรื้อรัง (NCDs) ไม่สามารถคุมได้ด้วยคำสั่งสั้น ๆ ในห้องตรวจเพียงเดือนละไม่กี่นาที แต่ขึ้นอยู่กับ [[พฤติกรรมการกินและการดูแลตนเองทุกวันที่บ้านและชุมชน]]"
            },
            {
                "lead": "หนุนผู้ป่วยให้จัดการตนเองได้จริงคู่กับทีมเชิงรุก (คลิป A — Wagner's CCM):",
                "body": "ร.ร.อ่อนหวานใช้สื่อจานอาหาร การตรวจน้ำตาลด้วยตนเอง และงบกองทุนสุขภาพตำบล (กปท.) ร่วมกับ รพ.สต. จนช่วยให้ผู้ป่วยก้าวสู่ [[ระยะเบาหวานสงบ (Diabetes Remission)]]"
            },
            {
                "lead": "ปรับสิ่งแวดล้อมอาหารระดับชุมชนให้เอื้อต่อสุขภาพ (คลิป B — Expanded CCM):",
                "body": "การใช้เครื่องวัดความเค็มในอาหารและรณรงค์ไม่ปรุงเพิ่มทั้งหมู่บ้าน ช่วยเชื่อมการดูแลรายบุคคลเข้ากับ [[การสร้างสิ่งแวดล้อมชุมชนที่ลดความเสี่ยงโรคเรื้อรัง]]"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (4) Chronic Care (Wagner's CCM &rarr; Expanded CCM &rarr; WHO ICCC) &rarr;",
        "notes": "คลิปกรณีศึกษาไทย 2 มิติของการดูแลโรคเรื้อรัง: การเสริมทักษะจัดการตนเอง (ท่าทราย) และการปรับสิ่งแวดล้อมอาหารในชุมชน",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 4 → CHRONIC CARE",
        "timeWindow": "09.15 – 09.16 น."
    },
    {
        "id": "model3-chronic-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (4) CHRONIC CARE (CCM & EXPANDED CCM)",
        "timeA": "09.16 – 09.17 น.",
        "timeB": "09.17 – 09.17 น.",
        "title": "รูปแบบที่ (4) Chronic Care: การจัดการโรคเรื้อรังเชิงรุกระยะยาว (Wagner's CCM → Expanded CCM → WHO ICCC)",
        "fwImg": "hs2/hd_concise_fig11.jpg",
        "overallSummaryHtml": "การดูแลโรคเรื้อรัง (<em>Chronic Care</em>) มุ่งดูแลภาวะเจ็บป่วยระยะยาวที่ไม่หายขาดในผู้ป่วยที่สัญญาณชีพคงที่และใช้ชีวิตอยู่ในชุมชน หัวใจสำคัญคือการเปลี่ยนจากระบบตั้งรับที่รอรักษาเมื่อเกิดโรคแทรกซ้อน มาเป็นระบบเชิงรุกตามกรอบ <strong>Chronic Care Model (Wagner, 1998)</strong> ที่เชื่อมการทำงานระหว่าง <strong>ผู้ป่วยที่เข้าใจโรคและดูแลตนเองเป็น</strong> กับ <strong>ทีมสุขภาพที่วางแผนติดตามเชิงรุก</strong>",
        "anchorHtml": "<strong>Model (4) Anatomy (Case 2):</strong> <code>อาการคงที่ · โรคเรื้อรังระยะยาว</code> &middot; <code>ผู้ป่วยดูแลตนเองเป็น &times; ทีมสุขภาพติดตามเชิงรุก</code>",
        "keyPoints": [
            {
                "lead": "เปลี่ยนผู้ป่วยจาก ‘ผู้รอรับคำสั่ง’ เป็น ‘ผู้ร่วมจัดการสุขภาพตนเอง’ (Wagner's CCM):",
                "body": "เชื่อมพลังชุมชนเข้ากับระบบบริการ 4 ด้าน ได้แก่ [[การเสริมทักษะจัดการตนเอง (Self-Management Support)]] การจัดระบบบริการเชิงรุก แนวทางเวชปฏิบัติอิงหลักฐาน และ [[ระบบทะเบียนติดตามผู้ป่วยโรคเรื้อรัง]]"
            },
            {
                "lead": "วงจรวางแผนการดูแลร่วมกันอย่างต่อเนื่อง (Collaborative Care Cycle):",
                "body": "เตรียมข้อมูลสุขภาพก่อนพบแพทย์ [[ร่วมกันตั้งเป้าหมายที่ทำได้จริงระหว่างพบแพทย์ (Shared Care Plan)]] และมีทีมปฐมภูมิติดตามเชื่อมแหล่งสนับสนุนในชุมชนหลังกลับบ้าน"
            },
            {
                "lead": "ขยายผลสู่นโยบายสาธารณะและสิ่งแวดล้อมชุมชน (Expanded CCM & WHO ICCC):",
                "body": "การคุมโรคเรื้อรังระดับประชากรต้องทำควบคู่กับมาตรการมหภาค เช่น [[ภาษีความหวาน กฎหมายควบคุมยาสูบ และการจัดสภาพแวดล้อมชุมชนให้เอื้อต่อการมีสุขภาพดี]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 33 (S69–S70): สังเคราะห์ Wagner's CCM, การสนับสนุนการจัดการตนเอง, Expanded CCM และ WHO ICCC"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-05-ltc",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (5) Long-Term Care: ลำสนธิโมเดล นักบริบาลชุมชนและการปรับสภาพบ้าน",
        "vdoPoster": "hs2/vdo_05_ltc.jpg",
        "clips": [
            {
                "ytId": "N4T9CWBXaoU",
                "start": 86,
                "end": 130,
                "tabLabel": "คลิป A: นักบริบาลชุมชน (CG) & อบต. ลำสนธิ (01:26–02:10 · 44s)",
                "caption": "ลำสนธิโมเดล — การบูรณาการทีมสุขภาพ รพ.สต. กับนักบริบาลชุมชน (Caregiver) และ อบต. ดูแลผู้สูงอายุติดบ้านติดเตียงระยะยาว"
            },
            {
                "ytId": "LYR21XjakCU",
                "start": 103,
                "end": 148,
                "tabLabel": "คลิป B: หมอสันติ ลำสนธิ ปรับสภาพแวดล้อมบ้าน (01:43–02:28 · 45s)",
                "caption": "คนค้นฅน หมอสันติ ลำสนธิ — นักกายภาพบำบัดและชุมชนร่วมเทปูนปรับทางลาดและจุดอาบน้ำ คืนความสามารถในการใช้ชีวิตให้ผู้ป่วยติดเตียง"
            }
        ],
        "prompts": [
            {
                "lead": "WHO & WHY (ภาวะพึ่งพิงถาวร · มุ่งพยุงกิจวัตรและศักดิ์ศรีความเป็นมนุษย์):",
                "body": "เมื่อผู้สูงอายุสูญเสียความสามารถในการช่วยเหลือตนเองอย่างถาวร เป้าหมายจึงเปลี่ยนมาเป็น [[การช่วยเหลือกิจวัตรประจำวัน (ADL) ป้องกันแผลกดทับ และแบ่งเบาภาระผู้ดูแลในครอบครัว]]"
            },
            {
                "lead": "เชื่อมระบบสุขภาพเข้ากับสวัสดิการท้องถิ่น (คลิป A — ลำสนธิโมเดล):",
                "body": "พยาบาลผู้จัดการระบบดูแล (Care Manager) จาก รพ.สต. ทำงานร่วมกับ [[นักบริบาลชุมชน (CG) และงบกองทุน LTC ของ อบต.]] ลงเยี่ยมดูแลผู้ป่วยติดบ้านติดเตียงสม่ำเสมอ"
            },
            {
                "lead": "ปรับสภาพแวดล้อมเพื่อชดเชยสมรรถภาพร่างกายที่ลดลง (คลิป B — IC × Environment):",
                "body": "แม้สมรรถภาพทางกายของผู้ป่วยลดลงถาวร แต่ [[การเทปูนทำทางลาดและดัดแปลงพื้นที่อาบน้ำ]] ช่วยให้ผู้ป่วยพึ่งตนเองได้มากขึ้นและใช้ชีวิตอย่างมีศักดิ์ศรี"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (5) Long-Term Care (LTC) และสมการความสามารถในการใช้ชีวิตจริงของ WHO &rarr;",
        "notes": "คลิปต้นแบบ LTC ของไทย ณ อ.ลำสนธิ จ.ลพบุรี ทั้งมิตินักบริบาลชุมชนร่วมกับท้องถิ่น และการปรับสภาพบ้านผู้ป่วย",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 5 → LONG-TERM CARE",
        "timeWindow": "09.17 – 09.18 น."
    },
    {
        "id": "model5-long-term-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (5) LONG-TERM CARE (IC × ENVIRONMENT)",
        "timeA": "09.18 – 09.19 น.",
        "timeB": "09.19 – 09.20 น.",
        "title": "รูปแบบที่ (5) Long-Term Care (LTC): การพยุงความสามารถในการใช้ชีวิตจริง (IC × Environment) เมื่อมีภาวะพึ่งพิงถาวร",
        "fwImg": "hs2-concise-fig12.png",
        "overallSummaryHtml": "การดูแลระยะยาว (<em>Long-Term Care: LTC</em>) คือการดูแลสนับสนุนทั้งด้านสุขภาพ กิจวัตรประจำวัน และสังคมอย่างต่อเนื่องไม่จำกัดระยะเวลา สำหรับผู้ที่สัญญาณชีพคงที่แต่สูญเสียสมรรถภาพทางกายหรือสมองอย่างถาวร (เช่น ติดบ้านติดเตียง หรือสมองเสื่อมหลังพ้นระยะฟื้นฟู 6 เดือน) โดยใช้ <strong>สภาพแวดล้อมและผู้ดูแลเข้าชดเชย (Intrinsic Capacity × Environment)</strong> เพื่อให้ดำรงชีวิตได้อย่างมีคุณภาพและสมศักดิ์ศรี",
        "anchorHtml": "<strong>Model (5) Anatomy (Case 3):</strong> <code>พึ่งพิงกิจวัตรถาวร (&ge;1 Basic ADL)</code> &middot; ดูแลต่อเนื่องระยะยาว &middot; <code>CM + CG + อปท. + พักภาระผู้ดูแล</code>",
        "keyPoints": [
            {
                "lead": "สมการสูงวัยอย่างมีสุขภาวะของ WHO (Functional Ability = IC × Environment):",
                "body": "แม้สมรรถภาพทางกายและสมองของตัวผู้ป่วย ([[Intrinsic Capacity: IC]]) จะถดถอยถาวร แต่หากจัด [[สภาพแวดล้อม กายอุปกรณ์ และผู้ดูแลหนุนเสริม (Environment)]] ให้ดี ผู้สูงอายุยังใช้ชีวิตอย่างมีคุณค่าได้"
            },
            {
                "lead": "จุดตัดสำคัญที่แยก LTC ออกจาก IMC และ Chronic Care:",
                "body": "LTC ใช้เมื่อผู้ป่วย [[ต้องพึ่งพิงผู้อื่นในการทำกิจวัตรพื้นฐาน (≥ 1 Basic ADL) หรือมีภาวะสมองเสื่อมอย่างถาวร]] โดยไม่ได้คาดหวังว่าจะฟื้นกลับเป็นปกติใน 6 เดือนเหมือน IMC และไม่ใช่แค่การปรับยาคุมโรคเหมือน Chronic Care"
            },
            {
                "lead": "หัวใจของระบบ LTC ไทยคือการบูรณาการชุมชนและป้องกัน ‘ผู้ดูแลหมดไฟ’:",
                "body": "เชื่อม [[Care Manager (CM)]] วิชาชีพสุขภาพ เข้ากับ [[Caregiver (CG)]] และงบท้องถิ่น (สปสช. + อปท.) พร้อมจัดบริการศูนย์ดูแลกลางวันและ [[บริการพักภาระผู้ดูแลในครอบครัว (Respite Care)]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 36 (S77–S78): กรอบ WHO Integrated Continuum of Long-Term Care (2021) และระบบ CM–CG–อปท. ของไทย"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-06-palliative-eolc",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Models (6) Palliative & (7) End-of-Life Care: อยู่สบาย ตายสงบ ที่บ้าน",
        "vdoPoster": "hs2/vdo_06_palliative_eolc.jpg",
        "clips": [
            {
                "ytId": "fj5aoOr_igE",
                "start": 130,
                "end": 178,
                "tabLabel": "คลิปช่วงสำคัญ: BBC ไทย วางแผน ACP อยู่สบายตายสงบที่บ้าน (02:10–02:58 · 48s)",
                "caption": "BBC News ไทย: อยู่สบาย ตายสงบ ที่บ้าน — ผู้ป่วยวางแผนล่วงหน้าเลือกความสุขสบายที่บ้านแทนการใส่ท่อยื้อชีวิตวาระสุดท้ายในโรงพยาบาล"
            }
        ],
        "prompts": [
            {
                "lead": "WHY (เปลี่ยนเป้าหมายจากการยื้อความตาย สู่การบรรเทาความทุกข์ทรมาน):",
                "body": "ในโรคร้ายแรงระยะลุกลามที่ไม่อาจรักษาให้หายขาด [[การใส่ท่อหรือใช้เครื่องพยุงชีพยื้อชีวิตในวาระสุดท้าย]] มักเพิ่มความทรมานให้ทั้งผู้ป่วยและครอบครัวโดยไม่เกิดประโยชน์"
            },
            {
                "lead": "WHAT (วางแผนการดูแลล่วงหน้าและใช้สิทธิตามมาตรา 12):",
                "body": "การพูดคุยเป้าหมายการรักษาล่วงหน้า ([[Advance Care Planning: ACP]]) และทำหนังสือแสดงเจตนาขณะยังมีสติสัมปชัญญะดี ช่วยให้ทีมแพทย์และครอบครัวเคารพความต้องการของผู้ป่วยได้อย่างมั่นใจ"
            },
            {
                "lead": "WHERE & WHICH (เครือข่ายประคับประคองเชื่อมโรงพยาบาลสู่บ้าน):",
                "body": "การคุมอาการปวดและหอบเหนื่อยอย่างมีมาตรฐานร่วมกับทีมเยี่ยมบ้านปฐมภูมิ ช่วยให้ผู้ป่วย [[ใช้เวลาช่วงท้ายของชีวิตอย่างสงบและสมศักดิ์ศรีที่บ้าน]]"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด (6) Palliative Care · SHS 4 มิติ · เปรียบเทียบ LTC vs. Palliative · และ (7) End-of-Life Care &rarr;",
        "notes": "คลิป BBC News ไทย ช่วง 02:10–02:58 (48 วินาที) เชื่อมปรัชญา Palliative Care การทำ ACP มาตรา 12 และการดูแลระยะท้ายที่บ้าน",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 6 → PALLIATIVE & EoLC",
        "timeWindow": "09.20 – 09.21 น."
    },
    {
        "id": "model6-palliative-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (6) PALLIATIVE CARE",
        "timeA": "09.21 – 09.21 น.",
        "timeB": "09.21 – 09.22 น.",
        "title": "รูปแบบที่ (6) Palliative Care: การดูแลประคับประคองตั้งแต่ระยะแรกควบคู่กับการรักษาโรคหลัก และเส้นทางโรค 3 รูปแบบ",
        "fwImg": "hs2-concise-fig13.png",
        "overallSummaryHtml": "การดูแลแบบประคับประคองยุคใหม่ไม่ได้รอเริ่มเมื่อหมดหนทางรักษา แต่เริ่ม <strong>ควบคู่ไปกับการรักษาโรคหลักตั้งแต่วันแรกที่ผู้ป่วยและครอบครัวเผชิญความทุกข์ทรมานจากโรคร้ายแรง</strong> ซึ่งมีหลักฐานระดับการทดลองทางคลินิกชัดเจนว่า <strong>ช่วยเพิ่มคุณภาพชีวิต ลดภาวะซึมเศร้า ลดการยื้อชีวิตที่ไม่เกิดประโยชน์ และมีอายุรอดชีวิตยาวนานขึ้น</strong> (Temel et al., 2010)",
        "anchorHtml": "<strong>Model (6) Anatomy (Case 3 · Quiz ข้อ 7):</strong> เริ่มทันทีที่มี <code>ความทุกข์ทรมานรุนแรง (SHS)</code> ควบคู่การรักษาโรคหลัก &middot; ไม่ต้องรอระยะใกล้เสียชีวิต",
        "keyPoints": [
            {
                "lead": "ดูแลควบคู่การรักษาตัวโรคตั้งแต่วันวินิจฉัย (Concurrent Care Model — WHO, 2002):",
                "body": "จัดการอาการปวดและดูแลจิตใจ [[ควบคู่ไปกับการให้เคมีบำบัดหรือการรักษาภาวะหัวใจ/ไตล้มเหลวตั้งแต่ระยะแรก]] แล้วค่อยเพิ่มบทบาทขึ้นเมื่อโรคลุกลาม ต่อเนื่องไปจนถึงการดูแลครอบครัวหลังการสูญเสีย"
            },
            {
                "lead": "หลักฐานเชิงประจักษ์ที่เปลี่ยนเวชปฏิบัติโลก (Temel et al., 2010 NEJM):",
                "body": "ผู้ป่วยมะเร็งปอดระยะแพร่กระจายที่ได้รับ Early Palliative Care คู่กับการรักษามาตรฐาน [[มีคุณภาพชีวิตดีกว่า ซึมเศร้าน้อยกว่า ได้รับเคมีบำบัดรุนแรงช่วงท้ายลดลง และรอดชีวิตนานกว่ากลุ่มควบคุม]]"
            },
            {
                "lead": "วางแผนประคับประคองให้เหมาะกับเส้นทางความเสื่อมถอยทั้ง 3 รูปแบบ (Murray et al., 2005):",
                "body": "(1) [[ทรุดลงชัดเจนในช่วงสั้น]] เช่น มะเร็งระยะลุกลาม (2) [[เสื่อมลงเป็นขั้นบันไดพร้อมวิกฤตกำเริบซ้ำ]] เช่น หัวใจหรือปอดล้มเหลวเรื้อรัง และ (3) [[เสื่อมถอยช้าและยาวนาน]] เช่น ภาวะเปราะบางและสมองเสื่อม"
            }
        ],
        "notes": "สไลด์คู่ที่ 37 (S80–S81): หลักการ Early Integrated Palliative Care, งานวิจัย Temel (2010) และเส้นทางโรค 3 รูปแบบของ Murray (2005)"
    },
    {
        "id": "shs-phc-palliative-network",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · 4D SHS & PHC-ANCHORED PALLIATIVE NETWORK",
        "timeA": "09.22 – 09.22 น.",
        "timeB": "09.22 – 09.23 น.",
        "title": "เกณฑ์ความทุกข์ทรมานด้านสุขภาพ 4 มิติ (SHS) และเครือข่ายบริการประคับประคองสองระดับที่มีปฐมภูมิเป็นฐาน",
        "fwImg": "hs2/hd_concise_fig14.jpg",
        "overallSummaryHtml": "เกณฑ์เริ่มให้การดูแลแบบประคับประคองไม่ได้ขึ้นอยู่กับการทายเวลาเสียชีวิต แต่ยึด <strong>ความทุกข์ทรมานด้านสุขภาพอย่างรุนแรงครบ 4 มิติ (Serious Health-Related Suffering: SHS)</strong> ของผู้ป่วยและครอบครัว โดยจัดบริการเป็นเครือข่าย 2 ระดับที่เชื่อม <strong>ทีมเฉพาะทางในโรงพยาบาล</strong> เข้ากับ <strong>ทีมปฐมภูมิใกล้บ้าน</strong> เพื่อให้ผู้ป่วยได้รับการดูแลที่บ้านอย่างอุ่นใจ",
        "anchorHtml": "<strong>กลไกจัดบริการ (Case 3):</strong> ประเมิน <code>SHS 4 มิติ</code> (กาย · จิตใจ · สังคม · จิตวิญญาณ) + เครือข่าย <code>ทีมเฉพาะทาง รพ. &harr; ทีมเยี่ยมบ้านปฐมภูมิ</code>",
        "keyPoints": [
            {
                "lead": "ประเมินความทุกข์ทรมานด้านสุขภาพอย่างรุนแรงครบ 4 มิติ (4D SHS — Knaul et al., 2018):",
                "body": "ดูแลครอบคลุม (1) [[ทางกาย]] เช่น ปวด หอบเหนื่อย คลื่นไส้ (2) [[ทางจิตใจ]] เช่น กลัว กังวล ซึมเศร้า (3) [[ทางสังคม]] เช่น ภาระผู้ดูแลและปัญหาการเงินครัวเรือน และ (4) [[ทางจิตวิญญาณ]] เช่น ความหมายของชีวิตและการจากไปอย่างสงบ"
            },
            {
                "lead": "เครือข่ายบริการประคับประคอง 2 ระดับไร้รอยต่อ (Specialist ↔ Primary Care):",
                "body": "[[ทีมเฉพาะทางในโรงพยาบาล]] ช่วยตั้งสูตรยาควบคุมอาการซับซ้อน (เช่น มอร์ฟีน) และวางแผนการดูแลร่วม ก่อนส่งไม้ต่อให้ [[ทีมบริการปฐมภูมิและศูนย์ดูแลต่อเนื่อง (COC)]] เยี่ยมติดตามอาการและพยุงครอบครัวถึงบ้าน"
            }
        ],
        "notes": "สไลด์คู่ที่ 38 (S82–S83): กรอบการประเมิน SHS 4 มิติ และการเชื่อมเครือข่าย Palliative Care สู่ระบบปฐมภูมิ (WHO, 2018)"
    },
    {
        "id": "contrast-ltc-vs-palliative",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · ANALYTIC CONTRAST: LTC vs. PALLIATIVE CARE",
        "timeA": "09.23 – 09.24 น.",
        "timeB": "09.24 – 09.24 น.",
        "title": "การเปรียบเทียบเชิงวิเคราะห์ 5 มิติ: การดูแลระยะยาว (LTC) เทียบกับการดูแลประคับประคอง (Palliative Care)",
        "fwImg": "hs2/hd_ltc_vs_palliative.jpg",
        "overallSummaryHtml": "ในผู้สูงอายุที่มีโรคร่วมซับซ้อน ทั้ง <code>LTC</code> และ <code>Palliative Care</code> มักต้องทำควบคู่กัน แต่ทั้งสองระบบมี <strong>เกณฑ์เริ่มต้น เป้าหมายหลัก และชุดทักษะบริการที่ต่างกันชัดเจน</strong> การแยกความต่างให้ออกจะช่วยให้ผู้ป่วยติดเตียงไม่ถูกปล่อยให้ทนปวดโดยขาดการประคับประคอง และผู้ป่วยโรคร้ายแรงไม่ขาดคนช่วยพยุงกิจวัตรที่บ้าน",
        "anchorHtml": "<strong>ตารางวิเคราะห์คู่เหมือน Case 3:</strong> <code>LTC</code> (เริ่มเมื่อพึ่งพิง ADL ถาวร) &ne; <code>Palliative</code> (เริ่มเมื่อมี SHS จากโรคร้ายแรง) — แต่ผสานร่วมกันได้!",
        "keyPoints": [
            {
                "lead": "ต่างกันที่ ‘เกณฑ์เริ่มต้น’ (Entry Trigger):",
                "body": "[[LTC]] เริ่มเมื่อผู้ป่วยสูญเสียความสามารถในการทำกิจวัตรประจำวันอย่างถาวร แม้ไม่ได้เป็นโรคร้ายแรงระยะสั้น ส่วน [[Palliative Care]] เริ่มเมื่อเผชิญโรคร้ายแรงที่ก่อความทุกข์ทรมาน (SHS) แม้ผู้ป่วยยังช่วยเหลือตนเองได้ดี"
            },
            {
                "lead": "ต่างกันที่ ‘เป้าหมายหลักและกิจกรรมบริการ’ (Core Focus):",
                "body": "[[LTC]] เน้นชดเชยสมรรถภาพที่ลดลง ปรับบ้าน ป้องกันแผลกดทับ และแบ่งเบาภาระผู้ดูแล ส่วน [[Palliative Care]] เน้นบำบัดอาการรบกวนรุนแรง วางแผนเป้าหมายการรักษา (ACP) และดูแลจิตใจ–จิตวิญญาณ"
            },
            {
                "lead": "ผสานทั้งสองระบบเข้าด้วยกันเมื่อผู้ป่วยติดเตียงเข้าสู่ระยะท้ายของโรค:",
                "body": "ในผู้ป่วยสมองเสื่อมขั้นรุนแรงหรือติดเตียงที่มีโรคแทรกซ้อนซ้ำซ้อน ต้องใช้ [[ระบบ LTC ช่วยพยุงกิจวัตรและครอบครัว]] ควบคู่กับ [[หลัก Palliative Care เพื่อบรรเทาอาการทุกข์ทรมานให้ผู้ป่วยสุขสบายขึ้น]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 39 (S84–S85): ตารางเปรียบเทียบ LTC กับ Palliative Care สำหรับใช้ตอบโจทย์วิเคราะห์ใน Case Discussion ที่ 3"
    },
    {
        "id": "model7-end-of-life-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (7) END-OF-LIFE CARE (EoLC) & SEC. 12 ACP",
        "timeA": "09.24 – 09.25 น.",
        "timeB": "09.25 – 09.25 น.",
        "title": "รูปแบบที่ (7) End-of-Life Care (EoLC) & Hospice: การดูแลระยะท้ายของชีวิต (≤ 12 เดือนสุดท้าย) และมาตรา 12",
        "fwImg": "hs2/hs2_nb_eolc_model7.jpg",
        "overallSummaryHtml": "การดูแลระยะท้ายของชีวิต (<em>End-of-Life Care: EoLC</em>) เป็นส่วนหนึ่งที่เข้มข้นของการดูแลประคับประคองสำหรับผู้ป่วยที่แพทย์ประเมินแล้วว่า <strong>มีแนวโน้มเสียชีวิตภายใน 12 เดือนข้างหน้า</strong> (รวมถึงช่วง 48–72 ชั่วโมงสุดท้ายของชีวิต) โดยมุ่งเปลี่ยนเป้าหมายจากการยื้อความตายใน ICU มาเป็นการ <strong>ดูแลให้ผู้ป่วยสุขสบายที่สุดและจากไปอย่างสมศักดิ์ศรีตามเจตจำนงล่วงหน้า (<code>ACP</code>)</strong>",
        "anchorHtml": "<strong>Model (7) Anatomy:</strong> <code>Palliative &supset; EoLC (&le;12 เดือน) &supset; Hospice / 48–72 ชม. สุดท้าย</code> + สิทธิตาม <code>พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 12</code>",
        "keyPoints": [
            {
                "lead": "ความสัมพันธ์ของคำสำคัญ 3 วงซ้อน (Palliative ⊃ End-of-Life ⊃ Hospice):",
                "body": "[[Palliative Care]] เริ่มได้ตั้งแต่ต้นโรคเมื่อมีความทุกข์ทรมาน ส่วน [[EoLC]] เริ่มเมื่อประเมินว่าเข้าสู่ระยะท้ายของชีวิต ([[คาดว่าเสียชีวิตภายใน 12 เดือน]] และรวมระยะวันสุดท้าย 48–72 ชั่วโมง) ขณะที่ [[Hospice Care]] คือรูปแบบหน่วยหรือโปรแกรมบริการที่จัดขึ้นรองรับระยะท้ายโดยเฉพาะ"
            },
            {
                "lead": "ยุติการยื้อความตายที่ไม่เกิดประโยชน์ (Avoiding Futile Intensive Care):",
                "body": "เมื่อโรคเข้าสู่ระยะสุดท้ายที่ไม่อาจย้อนกลับได้ การใส่ท่อช่วยหายใจหรือปั๊มหัวใจไม่ช่วยให้ฟื้นคืน แต่กลับ [[ยืดเวลาแห่งความทรมานและพรากโอกาสการจากไปอย่างสงบท่ามกลางครอบครัว]]"
            },
            {
                "lead": "วางแผนการดูแลล่วงหน้าและเคารพสิทธิตามกฎหมายไทย (ACP & มาตรา 12):",
                "body": "พูดคุยเป้าหมายการรักษาและสถานที่เสียชีวิตที่ผู้ป่วยต้องการ เตรียมยาล่วงหน้าสำหรับคุมอาการฉุกเฉินที่บ้าน และเคารพ [[หนังสือแสดงเจตนาไม่รับบริการที่เป็นไปเพียงเพื่อยืดการตายในวาระสุดท้าย (ไม่เร่งและไม่ยื้อความตาย)]]"
            }
        ],
        "notes": "สไลด์คู่ที่ 40 (S86–S87): กรอบแนวคิด End-of-Life Care (NICE NG142 & NG31), Hospice Care และมาตรา 12 พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550"
    },
    {
        "id": "master-7models-summary-matrix",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MASTER 7-MODEL SUMMARY MATRIX",
        "timeA": "09.25 – 09.26 น.",
        "timeB": "09.26 – 09.27 น.",
        "title": "ตารางสังเคราะห์เปรียบเทียบทั้ง 7 รูปแบบการดูแล และจุดตัดสำคัญที่ผู้บริหารและแพทย์ห้ามสับสน",
        "fwImg": "hs2/hs2_nb_master_7models_summary.jpg",
        "overallSummaryHtml": "ตารางสังเคราะห์ทั้ง 7 รูปแบบการดูแลสรุปชัดว่า การจัดระบบบริการสุขภาพไม่ได้แบ่งตามชื่อตึกหรือแผนก แต่แบ่งตาม <strong>ความคงที่ของสัญญาณชีพ ความสามารถในการช่วยเหลือตนเอง และพยากรณ์โรคของผู้ป่วย</strong> เพื่อกำหนดเป้าหมาย สถานที่ และกรอบเวลาการดูแลให้ตรงจุดและส่งต่อกันได้โดยไม่ติดขัด",
        "anchorHtml": "<strong>สรุปจุดตัดแม่นยำทั้ง 7 รูปแบบ (Spec 5–6):</strong> ทบทวน 3 คู่เปรียบเทียบสำคัญก่อนเข้าห้องย่อย Case 2 และ Case 3",
        "keyPoints": [
            {
                "lead": "คู่ที่ 1 — (1) Emergency Care เทียบกับ (2) Acute Care:",
                "body": "[[Emergency]] มุ่งกู้ชีพภาวะวิกฤตคุกคามชีวิตเฉพาะหน้าในระดับนาที–ชั่วโมง (1669/ห้องฉุกเฉิน) ส่วน [[Acute Care]] มุ่งรักษาภาวะเจ็บป่วยรุนแรงที่อาการยังไม่คงที่ในหอผู้ป่วยในเป็นวัน–สัปดาห์จนโรคสงบ"
            },
            {
                "lead": "คู่ที่ 2 — (3) Intermediate Care (IMC) เทียบกับ (4) Chronic Care และ (5) LTC (เมื่อสัญญาณชีพคงที่แล้ว):",
                "body": "[[IMC]] มุ่งเร่งฟื้นฟูสมรรถภาพในกรอบเวลาจำกัด (≤ 6 เดือน) โดยคาดหวังให้กลับมาพึ่งตนเองได้; [[Chronic Care]] มุ่งคุมโรคเรื้อรังระยะยาวไม่ให้กำเริบ; ส่วน [[LTC]] มุ่งพยุงกิจวัตรระยะยาวเมื่อสูญเสียสมรรถภาพถาวร"
            },
            {
                "lead": "คู่ที่ 3 — (6) Palliative Care เทียบกับ (7) End-of-Life Care (EoLC):",
                "body": "[[Palliative Care]] เริ่มบรรเทาความทุกข์ทรมาน 4 มิติได้ตั้งแต่ระยะแรกควบคู่กับการรักษาโรคหลัก ส่วน [[EoLC]] มุ่งเน้นความสุขสบาย ศักดิ์ศรี และ ACP อย่างเข้มข้นเมื่อเข้าสู่ช่วง ≤ 12 เดือนสุดท้ายของชีวิต"
            }
        ],
        "notes": "สไลด์คู่ที่ 41 (S88–S89): ตารางสรุปเปรียบเทียบครบทั้ง 7 Models of Care และจุดตัดทางคลินิก"
    },
    {
        "id": "hasegawa-cyclic-continuum",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · GRAND SYNTHESIS: T. HASEGAWA (2014)",
        "timeA": "09.27 – 09.27 น.",
        "timeB": "09.27 – 09.28 น.",
        "title": "วงจรการดูแลที่หมุนเวียนต่อเนื่องในสังคมสูงวัยและโรคร่วมเรื้อรัง (Cyclic Continuum of Care — T. Hasegawa, 2014)",
        "fwImg": "hs2-concise-fig15.png",
        "overallSummaryHtml": "กรอบแนวคิดของ T. Hasegawa (2014) ชี้ว่าผู้สูงอายุที่มีหลายโรคร่วมกันไม่ได้เดินผ่านระบบบริการเป็นเส้นตรง (ป่วย–รักษา–หาย) แต่หมุนเวียนไป–กลับตามจังหวะโรคที่คงที่ กำเริบ ฟื้นตัว และเสื่อมถอย ความยั่งยืนของระบบสุขภาพจึง <strong>ไม่ได้ขึ้นอยู่กับการขยายเตียงรับผู้ป่วยระยะเฉียบพลันในโรงพยาบาลเพียงอย่างเดียว</strong> แต่อยู่ที่การทำให้ <strong>บริการปฐมภูมิเป็นศูนย์กลางประสานงาน</strong> ควบคู่กับการสร้างระบบรองรับหลังพ้นวิกฤตให้ครบทุกข้อต่อ",
        "anchorHtml": "<strong>บทสังเคราะห์สูงสุดของ HS2:</strong> เชื่อมร้อย <code>ปฐมภูมิเป็นศูนย์กลาง</code> + <code>การรักษาระยะเฉียบพลัน</code> + <code>ระบบรองรับหลังพ้นวิกฤต (IMC · LTC · Palliative/EoLC)</code>",
        "keyPoints": [
            {
                "lead": "การจำหน่ายออกจากโรงพยาบาลไม่ใช่จุดสิ้นสุดของการดูแล (Cyclic Transitions):",
                "body": "ผู้ป่วยโรคร่วมเรื้อรังต้องหมุนเวียนรับบริการระหว่าง [[คลินิกผู้ป่วยนอก หอผู้ป่วยใน หน่วยฟื้นฟู และบ้าน]] ซ้ำไปมาตามระลอกความเจ็บป่วย ระบบจึงต้องเชื่อมข้อมูลและการส่งต่อสองทางไม่ให้ขาดตอน"
            },
            {
                "lead": "หน่วยบริการปฐมภูมิทำหน้าที่เป็น ‘เข็มทิศกลาง’ ตลอดวงจรชีวิต (Primary Care Hub):",
                "body": "ดูแลผู้ป่วยอย่างต่อเนื่องในฐานะเจ้าภาพหลักที่รู้จักผู้ป่วยและครอบครัวดีที่สุด ช่วย [[ประสานแผนการรักษาข้ามสถานพยาบาล]] ไม่ให้ยาซ้ำซ้อนหรือผู้ป่วยตกหล่น"
            },
            {
                "lead": "ปรับเป้าหมายและรูปแบบการดูแลให้ตรงกับสภาวะผู้ป่วยแต่ละระยะ (Shift in Care Models):",
                "body": "ไม่นำกรอบคิดการรักษาผู้ป่วยระยะเฉียบพลันไปใช้กับทุกจุดบริการ แต่ปรับบทบาทให้เหมาะกับแต่ละช่วง",
                "subBullets": [
                    "<em>คลินิกโรคเรื้อรัง (Chronic Care):</em> เดินเคียงข้างผู้ป่วยเพื่อคุมโรคต่อเนื่องและป้องกันภาวะแทรกซ้อน (Travelling Together Model)",
                    "<em>การดูแลระยะเฉียบพลันในโรงพยาบาล (Acute Care):</em> มุ่งกู้วิกฤต รักษาโรคกำเริบ และทำให้อาการคงที่ (Invasive Stabilization Model)",
                    "<em>หน่วยฟื้นฟูระยะกลาง (IMC):</em> เร่งฟื้นคืนสมรรถภาพหลังพ้นวิกฤตเป็นสะพานเชื่อมก่อนกลับบ้าน (Step-Down Functional Restoration)",
                    "<em>การดูแลระยะยาวที่บ้านและชุมชน (LTC):</em> ปรับสภาพแวดล้อมและพยุงกิจวัตรประจำวันร่วมกับครอบครัว (Balance Adjustment Model)",
                    "<em>การดูแลประคับประคองและระยะท้าย (Palliative &amp; EoLC):</em> มุ่งเน้นความสุขสบาย ศักดิ์ศรี และการจากไปอย่างสงบ (Dignified, Comfort-Focused Model)"
                ]
            },
            {
                "lead": "ลงทุนสร้าง ‘ระบบรองรับหลังพ้นวิกฤต’ เพื่อลดการกลับมานอนโรงพยาบาลซ้ำ:",
                "body": "การมีช่องทางรองรับหลังพ้นการรักษาระยะเฉียบพลันในโรงพยาบาลที่ชัดเจนทั้ง 3 ทิศทาง ได้แก่ [[IMC, LTC และ Palliative/EoLC]] คือกุญแจสำคัญที่ช่วยให้ผู้ป่วยกลับไปใช้ชีวิตที่บ้านได้อย่างปลอดภัย"
            }
        ],
        "notes": "สไลด์คู่ที่ 42 (S90–S91): ภาพสังเคราะห์ปิดท้าย Stage 4 ตามกรอบ T. Hasegawa (2014) เชื่อมทุกรูปแบบการดูแลรอบศูนย์กลางปฐมภูมิ"
    },
    {
        "id": "master-key-takeaways",
        "section": "stage5",
        "sectionLabel": "Stage 5 · Key Takeaways & Handoff",
        "actClass": "is-act-3",
        "actLabel": "STAGE 5 · MASTER KEY TAKEAWAYS (#1–#3)",
        "timeA": "09.28 – 09.28 น.",
        "timeB": "09.28 – 09.29 น.",
        "title": "บทสรุปแก่นความรู้รวบยอด 3 ประการ (Master Key Takeaways #1–#3): จากการคิดเชิงระบบสู่วงจรการดูแลไร้รอยต่อ",
        "fwImg": "hs2/hs2_nb_key_takeaways.jpg",
        "overallSummaryHtml": "สาระสำคัญตลอดทั้งคาบสรุปเป็นกรอบคิดหลัก 3 ข้อสำหรับแพทย์และผู้บริหารระบบสุขภาพ ได้แก่ <strong>(1) มองเห็นทั้งโครงสร้าง หน้าที่ และขอบเขตของระบบสุขภาพ (<code>CIPO &amp; System Boundary</code>)</strong> <strong>(2) แก้ปัญหาคอขวด <code>6 Building Blocks</code> แบบเชื่อมโยงหลายบล็อกในฐานะระบบซับซ้อน (<code>CAS</code>)</strong> และ <strong>(3) เลือกและเชื่อมต่อ <code>7 รูปแบบการดูแล</code> ตามกรอบ <code>6W</code></strong> โดยมีบริการปฐมภูมิเป็นศูนย์กลาง",
        "anchorHtml": "<strong>สรุปรวบยอดก่อนเข้าห้องย่อย:</strong> <code>#1 CIPO &amp; ขอบเขตระบบ</code> &middot; <code>#2 6BB &amp; CAS สู่คุณค่า/EQESaRR</code> &middot; <code>#3 6W &amp; 7 รูปแบบการดูแลรอบปฐมภูมิ</code>",
        "keyPoints": [
            {
                "lead": "Key Takeaway #1 — เข้าใจทั้งโครงสร้าง กลไกการทำงาน และขอบเขตความรับผิดชอบของระบบ:",
                "body": "แยก [[โครงสร้าง (What)]] ออกจาก [[หน้าที่ (How)]] และ [[เป้าหมาย (Why)]] จำแนกขอบเขตตามเกณฑ์ WHO Primary Intent และ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3 พร้อมเข้าใจผลกระทบสองทางกับปัจจัยทางสังคมและพาณิชย์ (SDH/CDoH)"
            },
            {
                "lead": "Key Takeaway #2 — ไม่แก้ปัญหาแยกทีละส่วนในระบบที่เชื่อมโยงซับซ้อน (6BB & CAS):",
                "body": "ทุกนโยบายส่งผลสะท้อนข้ามทั้ง 6 องค์ประกอบ จึงต้อง [[ออกแบบมาตรการประสานหลายบล็อกพร้อมกัน]] และเลือกตัวชี้วัดให้ตรงกรอบเวลาของ [[Results Chain 4 ขั้น]] เพื่อมุ่งสู่ Quintuple Aim และ EQESaRR โดยไม่ผลักภาระค่ารักษาให้ครัวเรือน (CHE)"
            },
            {
                "lead": "Key Takeaway #3 — ปรับรูปแบบการดูแลตามสภาวะผู้ป่วยและเชื่อมรอยต่อหลังพ้นวิกฤต (6W & 7 Models):",
                "body": "ใช้กรอบ [[6W]] จับคู่สภาวะผู้ป่วยเข้ากับ [[Emergency, Acute, Chronic, IMC, LTC, Palliative และ EoLC]] อย่างแม่นยำ โดยมี [[หน่วยบริการปฐมภูมิเป็นศูนย์กลางประสานงาน]] ตลอดวงจรชีวิต"
            }
        ],
        "notes": "สไลด์คู่ที่ 43 (S92–S93): บทสรุปรวบยอด 3 ประเด็นสำคัญของคาบ HS2 ก่อนส่งเข้าสู่ห้องย่อย Case Discussion 1–3"
    }
];

  function expandDeckItems(items) {
    const out = [];
    let pairCounter = 0;
    items.forEach((p) => {
      if (p.vdoTrigger) {
        out.push({
          id: p.id,
          section: p.section,
          sectionLabel: p.sectionLabel,
          actClass: p.actClass || "",
          actLabel: p.actLabel,
          timeWindow: p.timeWindow,
          title: p.title,
          fwMode: "vdo_trigger",
          vdoPoster: p.vdoPoster,
          clips: p.clips || [],
          prompts: p.prompts || [],
          bridgeText: p.bridgeText || "",
          notes: p.notes || ""
        });
        return;
      }
      pairCounter += 1;
      const pairNo = String(pairCounter).padStart(2, "0");
      out.push({
        id: `hs2-p${pairNo}-overview-${p.id}`,
        section: p.section,
        sectionLabel: p.sectionLabel,
        actClass: p.actClass || "",
        actLabel: p.actLabel,
        timeWindow: p.timeA,
        title: p.title,
        fwMode: "overview",
        fwImg: p.fwImg,
        overallSummaryHtml: p.overallSummaryHtml,
        notes: p.notes
      });
      out.push({
        id: `hs2-p${pairNo}-keypoints-${p.id}`,
        section: p.section,
        sectionLabel: p.sectionLabel,
        actClass: p.actClass || "",
        actLabel: p.actLabel,
        timeWindow: p.timeB,
        title: p.title,
        fwMode: "keypoints",
        fwImg: p.fwImg,
        anchorHtml: p.anchorHtml || "",
        keyPoints: p.keyPoints || [],
        notes: p.notes
      });
    });
    return out;
  }

  const COVER_SLIDE = {
    id: "hs2-s01-cover",
    num: "01",
    section: "stage1",
    sectionLabel: "Stage 1 · Concept, Definition & Goals of Health Systems",
    actClass: "",
    actLabel: "OPENING · 5-STAGE LECTURE (60 MINS)",
    timeWindow: "08.30 – 08.31 น.",
    kicker: "RACM 303 · LECTURE HS2 · ACADEMIC YEAR 2569",
    title: "Structure of Health Systems & Models of Care",
    keyMessageHtml:
      "โครงสร้างบทเรียน 5 ขั้นตอนใน 60 นาที: <strong>(1) นิยามและเป้าหมายระบบสุขภาพ (What &amp; Why: Triple &rarr; Quintuple Aim) &middot; (2) พลวัต 6 Building Blocks และกรอบประเมินสากล &middot; (3) เจาะลึกรายองค์ประกอบ (Kutzin Loop) สู่ IPCHS &middot; (4) คลิปกรณีศึกษาและ 7 รูปแบบการดูแล &middot; (5) บทสรุปส่งต่อห้องย่อย</strong>",
    notes:
      "สไลด์เปิดคาบบรรยาย HS2 วันจันทร์ที่ 30 พฤศจิกายน 2569 เวลา 08.30–09.30 น. ณ ห้อง 2C2-03 อาคารพรีคลินิก (CNMI) พร้อม QR Code สแกนดาวน์โหลดไฟล์สไลด์ PDF 16:9 บนหน้าปก",
    isCover: true
  };

  const CLOSING_SLIDE = {
    id: "hs2-closing-handoff",
    section: "stage5",
    sectionLabel: "Stage 5 · Key Takeaways & Handoff",
    actClass: "is-act-3",
    actLabel: "STAGE 5 · SMALL GROUP CASE DISCUSSION HANDOFF",
    timeWindow: "09.29 – 09.30 น. · ส่งต่อ 09.40–12.00 น.",
    kicker: "HS2 LECTURE COMPLETE · BRIDGE TO HS3 & SMALL GROUP DISCUSSION (CASES 1–3)",
    title: "เชื่อมแก่นความรู้สู่ห้องย่อย (Cases 1–3 · 09.40–12.00 น.) และต่อยอดสู่คาบ HS3 (EQESaRR)",
    keyMessageHtml:
      "<strong>ภารกิจต่อจากนี้ (09.40 – 12.00 น.):</strong> ใช้กรอบ <code>CIPO &amp; 6BB/CAS</code> วินิจฉัยปัญหาเชิงระบบของโรงพยาบาลชุมชนใน <strong>Case 1</strong> และใช้กรอบ <code>6W &amp; 7 Models of Care</code> ออกแบบการดูแลผู้ป่วยต่อเนื่องใน <strong>Case 2–3</strong>",
    notes:
      "สไลด์ปิดคาบบรรยายเวลา 09.30 น. ส่งนักศึกษาเข้าสู่ห้องย่อย 1–6 เวลา 09.40–12.00 น. เพื่ออภิปรายกรณีศึกษาที่ 1–3",
    render: () => `
      <div style="display:flex;flex-direction:column;gap:0.65cqw;height:100%;min-height:0">
        <div class="st1-full-grid-3" data-fit-group="1" style="flex:1;min-height:0">
          <div class="or-card is-accent-blue">
            <span class="or-card-kicker">CASE DISCUSSION 1 · รพช. &amp; รพ.สต.</span>
            <h3 class="or-card-title">วินิจฉัยคอขวด 6BB ในฐานะระบบซับซ้อน &amp; วางตัวชี้วัด 4 ขั้น</h3>
            <p class="or-card-body">แยกต้นตอปัญหาหน้างานตามกรอบ <code>WHO 6 Building Blocks</code> ชี้จุดเกิดวงจรซ้ำเติม (<code>Loop R</code>) ออกแบบแนวทางแก้ประสานหลายบล็อก และตั้งตัวชี้วัดให้ตรงกรอบเวลาของ <code>Results Chain</code></p>
          </div>
          <div class="or-card is-accent-teal">
            <span class="or-card-kicker">CASE DISCUSSION 2 · ACUTE vs. CHRONIC CARE</span>
            <h3 class="or-card-title">คัดกรองข้อบ่งชี้ผู้ป่วยใน &amp; เชื่อมสู่การดูแลโรคเรื้อรังเชิงรุก</h3>
            <p class="or-card-body">ระวังกับดักสัญญาณชีพแรกรับปกติในผู้ป่วยละเลยตนเองรุนแรง (<code>Inpatient Acute Care</code>) และเมื่ออาการสงบคงที่แล้ว ร่วมกันออกแบบระบบ <code>Chronic Care (CCM / Expanded CCM)</code> เชื่อมสู่ชุมชน</p>
          </div>
          <div class="or-card is-accent-amber">
            <span class="or-card-kicker">CASE DISCUSSION 3 &amp; BRIDGE TO HS3</span>
            <h3 class="or-card-title">ออกแบบระบบรองรับหลังพ้นวิกฤต (IMC · LTC · Palliative · EoLC)</h3>
            <p class="or-card-body">เชื่อมรอยต่อหลังออกจากโรงพยาบาลทั้งสะพานฟื้นฟู <code>IMC (&le;6 เดือน)</code> การพยุงกิจวัตรถาวร <code>LTC (IC &times; Env)</code> การบรรเทาความทุกข์ทรมาน <code>Palliative (SHS)</code> และ <code>EoLC (มาตรา 12 ACP)</code> มุ่งสู่เกณฑ์ <code>EQESaRR</code> ในคาบ <code>HS3</code></p>
          </div>
        </div>
        <div class="or-card" style="flex:0 0 auto;padding:0.58cqw 0.90cqw">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
            <div style="min-width:240px;flex:1">
              <span class="or-card-kicker">NEXT SESSION · วันจันทร์ที่ 30 พฤศจิกายน 2569 · เวลา 09.40 – 12.00 น.</span>
              <h3 class="or-card-title" style="margin-top:2px">เข้าสู่คาบ Small Group Discussion HS2 (กรณีศึกษาที่ 1–3 · ห้องย่อย 1–6) &amp; ต่อยอดสู่ HS3: EQESaRR</h3>
            </div>
            ${
              !isExportOrHandout()
                ? `
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <button type="button" class="or-spss-cta-btn is-primary" data-hs2-act="open-discussion">💬 เปิดใบงาน Case Discussion HS2 &rarr;</button>
                <button type="button" class="or-spss-cta-btn" data-hs2-act="open-concise">📘 อ่านฉบับย่อ (HS2)</button>
                <button type="button" class="or-spss-cta-btn" data-hs2-act="jump-quiz">🧠 ทำแบบทดสอบทบทวน (7 ข้อ)</button>
              </div>
            `
                : ""
            }
          </div>
        </div>
      </div>
    `
  };

  const SLIDES = [COVER_SLIDE, ...expandDeckItems(DECK_ITEMS), CLOSING_SLIDE];

  SLIDES.forEach((s, i) => {
    s.num = String(i + 1).padStart(2, "0");
  });

  function countSec(secId) {
    return SLIDES.filter((s) => s.section === secId).length;
  }

  const SECTION_FILTERS = [
    { id: "all", labelTh: `ทั้งหมด (${SLIDES.length})`, labelEn: `All Slides (${SLIDES.length})` },
    { id: "stage1", labelTh: `Stage 1 · นิยาม เป้าหมาย (Quintuple Aim) & แนวคิดระบบ (${countSec("stage1")})`, labelEn: `Stage 1 · Concept of Systems (${countSec("stage1")})` },
    { id: "stage2", labelTh: `Stage 2 · 6BB, CAS & Global Frameworks (${countSec("stage2")})`, labelEn: `Stage 2 · 6BB, CAS & HSPA (${countSec("stage2")})` },
    { id: "stage3", labelTh: `Stage 3 · รายบล็อก 1–6 → IPCHS & ระดับบริการ (${countSec("stage3")})`, labelEn: `Stage 3 · Blocks 1–6 & IPCHS (${countSec("stage3")})` },
    { id: "stage4", labelTh: `Stage 4 · คลิปกรณีศึกษา & 7 Models of Care (${countSec("stage4")})`, labelEn: `Stage 4 · VDO & 7 Care Models (${countSec("stage4")})` },
    { id: "stage5", labelTh: `Stage 5 · สรุป Key Takeaways & ส่งต่อห้องย่อย (${countSec("stage5")})`, labelEn: `Stage 5 · Key Takeaways & Handoff (${countSec("stage5")})` }
  ];

  /* ---------- Case-Discussion Per-Frame Bidirectional Binary-Search Auto-Fit Typography (--fit-scale) ---------- */
  function isPhoneReflowMode() {
    const w = window.innerWidth || 1024, h = window.innerHeight || 768;
    return w <= 700 && w <= h;
  }
  function isAutoHeightBox(el) {
    if (!el || el.clientHeight <= 0) return true;
    el.style.setProperty("--fit-scale", "0.70");
    const h1 = el.clientHeight;
    el.style.setProperty("--fit-scale", "1.45");
    const h2 = el.clientHeight;
    el.style.removeProperty("--fit-scale");
    return h2 - h1 > Math.max(16, h1 * 0.24);
  }
  function filterBoundedGroup(els) {
    if (!els.length) return [];
    els.forEach((el) => el.style.setProperty("--fit-scale", "0.70"));
    const h1 = els.map((el) => el.clientHeight);
    els.forEach((el) => el.style.setProperty("--fit-scale", "1.45"));
    const h2 = els.map((el) => el.clientHeight);
    els.forEach((el) => el.style.removeProperty("--fit-scale"));
    const bounded = [];
    for (let i = 0; i < els.length; i += 1) {
      if (els[i].clientHeight > 0 && h2[i] - h1[i] <= Math.max(16, h1[i] * 0.24)) bounded.push(els[i]);
    }
    return bounded;
  }
  function singleBoxFitsCleanly(el) {
    if (!el || el.clientHeight <= 0 || el.clientWidth <= 0) return true;
    if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return false;
    const cs = window.getComputedStyle(el);
    const padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0, padR = parseFloat(cs.paddingRight) || 0;
    const bT = parseFloat(cs.borderTopWidth) || 0, bB = parseFloat(cs.borderBottomWidth) || 0, bR = parseFloat(cs.borderRightWidth) || 0;
    const r = el.getBoundingClientRect();
    const innerTop = r.top + bT + padT - 1.0, innerBot = r.bottom - bB - padB + 1.0, innerRight = r.right - bR - padR + 1.5;
    for (let k = 0; k < el.children.length; k += 1) {
      const kid = el.children[k];
      const kcs = window.getComputedStyle(kid);
      if (kcs.display === "none" || kcs.position === "absolute") continue;
      if (kid.scrollHeight > kid.clientHeight + 2 || kid.scrollWidth > kid.clientWidth + 2) return false;
      const kr = kid.getBoundingClientRect();
      if (kr.height <= 0 && kr.width <= 0) continue;
      if (kr.top < innerTop || kr.bottom > innerBot || kr.right > innerRight) return false;
    }
    return true;
  }
  function boxesFitCleanly(els) {
    for (let i = 0; i < els.length; i += 1) if (!singleBoxFitsCleanly(els[i])) return false;
    return true;
  }
  function tablesFitCleanly(wraps) {
    for (let i = 0; i < wraps.length; i += 1) {
      const w = wraps[i], tbl = w.querySelector(".or-table");
      if (!tbl || w.clientHeight <= 0 || w.clientWidth <= 0) continue;
      if (tbl.offsetHeight > w.clientHeight - 1 || w.scrollHeight > w.clientHeight + 1 || tbl.scrollWidth > w.clientWidth + 1) return false;
    }
    return true;
  }
  function findMaxScaleForBox(el, checkFn, minS, maxS, safetyFactor) {
    let lo = minS, hi = maxS;
    const prevOv = el.style.overflow;
    el.style.overflow = "hidden";
    try {
      for (let step = 0; step < 14; step += 1) {
        const mid = (lo + hi) * 0.5;
        el.style.setProperty("--fit-scale", mid.toFixed(4));
        if (checkFn([el])) lo = mid;
        else hi = mid;
      }
    } finally {
      el.style.overflow = prevOv;
    }
    return Math.max(minS, lo * safetyFactor);
  }
  function fitHarmonizedCardGroup(els, minS, maxS, safetyFactor, maxSiblingSpread) {
    if (!els.length) return;
    const bounded = filterBoundedGroup(els);
    els.forEach((el) => { if (bounded.indexOf(el) === -1) el.style.removeProperty("--fit-scale"); });
    if (!bounded.length) return;
    const rawScales = bounded.map((el) => findMaxScaleForBox(el, boxesFitCleanly, minS, maxS, safetyFactor));
    const minGroupScale = Math.min.apply(null, rawScales);
    const cap = minGroupScale * (maxSiblingSpread || 1.24);
    for (let i = 0; i < bounded.length; i += 1) bounded[i].style.setProperty("--fit-scale", Math.min(rawScales[i], cap).toFixed(4));
  }
  function verifyPostMeasureFit(els, checkFn, minS) {
    for (let i = 0; i < els.length; i += 1) {
      const el = els[i];
      if (!el.style.getPropertyValue("--fit-scale")) continue;
      let s = parseFloat(el.style.getPropertyValue("--fit-scale")) || 1;
      let guard = 0;
      while (!checkFn(el) && s > minS && guard < 14) {
        s = Math.max(minS, s * 0.965);
        el.style.setProperty("--fit-scale", s.toFixed(4));
        guard += 1;
      }
    }
  }
  function fitSingleSlideCanvas(canvas) {
    if (!canvas || canvas.offsetWidth <= 0 || canvas.offsetHeight <= 0) return;
    if (
      canvas.classList.contains("is-fw-overview-canvas") ||
      canvas.classList.contains("is-quiz-slide-canvas") ||
      (isPhoneReflowMode() && !isExportOrHandout())
    ) {
      canvas.querySelectorAll("[style*='--fit-scale']").forEach((el) => el.style.removeProperty("--fit-scale"));
      return;
    }
    canvas.setAttribute("data-measuring", "1");
    const allScaled = Array.from(canvas.querySelectorAll(".or-card, .or-table-wrap, [data-fit-solo]"));
    allScaled.forEach((el) => el.style.removeProperty("--fit-scale"));
    canvas.querySelectorAll("[data-fit-group]").forEach((grp) => {
      const targets = Array.from(grp.querySelectorAll(":scope > .or-card"));
      if (targets.length) fitHarmonizedCardGroup(targets, 0.46, 2.35, 0.96, 1.24);
    });
    canvas.querySelectorAll("[data-fit-solo]").forEach((box) => {
      if (isAutoHeightBox(box)) return;
      const maxAttr = parseFloat(box.getAttribute("data-fit-max")) || 2.25;
      box.style.setProperty("--fit-scale", findMaxScaleForBox(box, boxesFitCleanly, 0.46, maxAttr, 0.962).toFixed(4));
    });
    const tableWraps = Array.from(canvas.querySelectorAll("[data-fit-table]"));
    tableWraps.forEach((tw) => {
      if (isAutoHeightBox(tw)) return;
      tw.style.setProperty("--fit-scale", findMaxScaleForBox(tw, tablesFitCleanly, 0.46, 2.15, 0.965).toFixed(4));
    });
    canvas.removeAttribute("data-measuring");
    verifyPostMeasureFit(allScaled.filter((el) => !el.hasAttribute("data-fit-table")), singleBoxFitsCleanly, 0.44);
    verifyPostMeasureFit(tableWraps, (tw) => tablesFitCleanly([tw]), 0.44);
  }
  function fitAllVisibleCanvases() {
    const modal = document.getElementById("hs2DeckModal");
    if (!modal || modal.hidden) return;
    modal.querySelectorAll(".or-slide-canvas").forEach(fitSingleSlideCanvas);
  }
  function scheduleFitOnResize() {
    if (state.resizeRaf) cancelAnimationFrame(state.resizeRaf);
    state.resizeRaf = requestAnimationFrame(() => {
      state.resizeRaf = 0;
      fitAllVisibleCanvases();
    });
  }
  function wireImageLoadRefit(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll("img").forEach((img) => {
      if (!img.complete) img.addEventListener("load", scheduleFitOnResize, { once: true });
    });
    const vp = rootEl.querySelector("#hs2DeckViewport");
    if (vp && !vp._hs2RoWired && typeof ResizeObserver === "function") {
      vp._hs2RoWired = true;
      const ro = new ResizeObserver(() => scheduleFitOnResize());
      ro.observe(vp);
    }
  }

  function formatTimer(remSec) {
    const isOver = remSec < 0;
    const absSec = Math.abs(Math.floor(remSec));
    const mins = Math.floor(absSec / 60), rem = absSec % 60;
    const icon = state.timerRunning ? "⏳" : "⏱";
    return `${icon} ${isOver ? "-" : ""}${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  function clearAutoPlayTimer() {
    if (state.autoPlayTimeout) { clearTimeout(state.autoPlayTimeout); state.autoPlayTimeout = null; }
  }
  function scheduleAutoPlayTick() {
    clearAutoPlayTimer();
    if (!state.isOpen || !state.autoPlay || state.viewMode !== "deck") return;
    state.autoPlayTimeout = setTimeout(() => {
      if (!state.isOpen || !state.autoPlay || state.viewMode !== "deck") return;
      if (!stepSlide(1, true)) { state.autoPlay = false; renderModal(); }
    }, AUTOPLAY_MS);
  }
  function toggleAutoPlay() {
    if (state.viewMode !== "deck") state.viewMode = "deck";
    state.autoPlay = !state.autoPlay;
    state.toolsMenuOpen = false;
    if (state.autoPlay && state.slideIdx >= SLIDES.length - 1) { state.slideIdx = 0; state.subStep = 0; }
    renderModal();
  }
  function toggleTimer() {
    if (state.timerRunning) {
      state.timerRunning = false;
      if (state.timerInterval) { clearInterval(state.timerInterval); state.timerInterval = null; }
    } else {
      state.timerRunning = true;
      state.timerInterval = setInterval(() => {
        state.timerSeconds -= 1;
        document.querySelectorAll("[data-hs2-timer-display]").forEach((btn) => {
          btn.textContent = formatTimer(state.timerSeconds);
          btn.classList.toggle("is-running", state.timerRunning && state.timerSeconds > 0);
          btn.classList.toggle("is-overtime", state.timerSeconds <= 0);
        });
      }, 1000);
    }
    renderModal();
  }
  function resetTimer() {
    state.timerRunning = false;
    state.timerSeconds = SESSION_LIMIT_SEC;
    if (state.timerInterval) { clearInterval(state.timerInterval); state.timerInterval = null; }
    renderModal();
  }
  function animateCoverKpis() {
    /* Intentionally static — prioritize clean Essential Frameworks without motion gimmicks */
  }

  /* ---------- Cover Slide Renderer (Numbered Learning Objectives Aligned with Table Spec & Case Discussion) ---------- */
  function renderCoverRightStageHtml(isHandout) {
    const isStaticMode = Boolean(isHandout || window.__RACM_EXPORTING_DECK);
    const pdfQrSvg = buildQrSvg(PROD_STUDENT_PDF_URL);
    return `
      <div class="hs2-cover-right-stack">
        <figure class="or-fig-plate is-cover-hero is-stacked-hero">
          <div class="or-fig-img-wrap">
            <img class="or-fig-img" data-base-img="hs2/hs2_s01_hero.jpg" src="${IMG_BASE}/hs2/hs2_s01_hero.jpg?v=${ASSET_VER}" alt="Structure & SDH connected to 6 Building Blocks & CAS and Primary Care & 7 Care Models" loading="eager" decoding="async" />
          </div>
        </figure>
        <div class="hs2-cover-pdf-qr-dock">
          ${
            isStaticMode
              ? `<a class="hs2-cover-pdf-qr-box" href="${PROD_STUDENT_PDF_URL}" target="_blank" rel="noopener noreferrer" title="สแกนหรือคลิกเพื่อดาวน์โหลดไฟล์สไลด์ PDF">${pdfQrSvg}</a>`
              : `<button type="button" class="hs2-cover-pdf-qr-box" data-hs2-act="zoom-pdf-qr" title="คลิกเพื่อขยาย QR ดาวน์โหลดสไลด์ PDF เต็มจอ">${pdfQrSvg}</button>`
          }
          <div class="hs2-cover-pdf-qr-info">
            <span class="hs2-cover-pdf-qr-kicker">📥 SCAN QR · ดาวน์โหลดสไลด์เรียน (PDF 16:9)</span>
            <h3 class="hs2-cover-pdf-qr-title">สแกนดาวน์โหลดไฟล์สไลด์ HS2 ฉบับเต็ม (94 หน้า)</h3>
            <p class="hs2-cover-pdf-qr-sub">เปิดอ่านแยกอิสระรายบุคคล จดบน iPad / GoodNotes และกดลิงก์เปิดดูคลิปในไฟล์ได้ทันที</p>
            <div class="hs2-cover-pdf-qr-actions">
              <a class="hs2-cover-pdf-dl-btn" href="${PROD_STUDENT_PDF_URL}" target="_blank" rel="noopener noreferrer" download="RACM303_2569_HS2_Slides.pdf">⬇ ดาวน์โหลด PDF</a>
              ${
                !isStaticMode
                  ? `<button type="button" class="hs2-cover-pdf-zoom-btn" data-hs2-act="zoom-pdf-qr">🔍 ขยาย QR ใหญ่</button>
                     <button type="button" class="hs2-cover-pdf-zoom-btn" data-hs2-act="zoom-web-qr">🌐 QR เปิดเว็บสไลด์</button>`
                  : `<a class="hs2-cover-pdf-zoom-btn" href="${PROD_STUDENT_DECK_URL}" target="_blank" rel="noopener noreferrer" style="text-decoration:none">🌐 เปิดเว็บสไลด์ Interactive (#hs2) ↗</a>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCoverSlideHtml(slide, isHandout) {
    return `
      <div class="or-cover-stage">
        <div class="or-cover-top">
          <span class="or-cover-dept">ภาควิชาเวชศาสตร์ชุมชน · คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี มหาวิทยาลัยมหิดล</span>
          <span class="or-cover-code-chip">RACM 303 · ปีการศึกษา 2569</span>
        </div>

        <div class="or-cover-split">
          <div class="or-cover-left-col">
            <div class="or-cover-head-stack">
              <span class="or-cover-kicker">Lecture HS2 · จันทร์ 30 พฤศจิกายน 2569 · 08.30 – 09.30 น.</span>
              <h2 class="or-cover-h1">${esc(slide.title)}</h2>
              <div class="or-top-key-banner is-cover-key">
                <span class="or-top-key-text">${slide.keyMessageHtml}</span>
              </div>
            </div>

            <div class="hs2-cover-lo-box" data-fit-solo="1" data-fit-max="1.85">
              <div class="hs2-cover-lo-head">
                <span class="hs2-cover-lo-kicker">LEARNING OBJECTIVES · ALIGNED WITH TABLE SPEC &amp; CASE DISCUSSION</span>
              </div>
              <ol class="hs2-cover-lo-list">
                <li>
                  <span class="hs2-lo-num">1</span>
                  <div class="hs2-lo-body">
                    <strong>นิยามและขอบเขตของระบบสุขภาพ <span class="hs2-lo-tag">Spec 1</span></strong>
                    <span>จำแนกกิจกรรมในและนอกระบบตามเกณฑ์เจตนาหลัก (<em>WHO Primary Intent</em>) การทำงานข้ามภาคส่วน และ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3</span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">2</span>
                  <div class="hs2-lo-body">
                    <strong>เป้าหมาย (Triple &rarr; Quintuple Aim) และหน้าที่ของระบบ <span class="hs2-lo-tag">Spec 2</span></strong>
                    <span>เชื่อมพัฒนาการเป้าหมาย <em>Triple &rarr; Quadruple &rarr; Quintuple Aim</em>, ความสัมพันธ์สองทางกับ SDH, <em>5 Control Knobs</em>, <code>CHE</code> และ <code>EQESaRR</code></span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">3</span>
                  <div class="hs2-lo-body">
                    <strong>การวินิจฉัยปัญหาเชิงระบบด้วย WHO 6 Building Blocks <span class="hs2-lo-tag is-case">Spec 3 · Case 1</span></strong>
                    <span>แยกบทบาทของทั้ง 6 องค์ประกอบ (รวมวงจรการคลังเพื่อความยั่งยืน <em>Kutzin Loop</em>) เพื่อสืบค้นต้นตอปัญหาของ รพช. และ รพ.สต.</span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">4</span>
                  <div class="hs2-lo-body">
                    <strong>พลวัตระบบซับซ้อน (CAS) และการวัดผลตามกรอบเวลา <span class="hs2-lo-tag is-case">Spec 4 · Case 1</span></strong>
                    <span>วิเคราะห์วงจรผลสะท้อนกลับข้ามบล็อก (ไม่แก้แยกส่วน) และเลือกตัวชี้วัดให้ตรงกรอบเวลาของ <em>Results Chain 4 ขั้น</em></span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">5</span>
                  <div class="hs2-lo-body">
                    <strong>การเลือกรูปแบบการดูแลตามสภาวะผู้ป่วย <span class="hs2-lo-tag is-case">Spec 5 · Case 2–3</span></strong>
                    <span>จับคู่ผู้ป่วยเข้ากับ <em>7 รูปแบบการดูแล</em> (รวมเกณฑ์รับผู้ป่วยในระยะเฉียบพลันแม้สัญญาณชีพปกติ) บนฐานรหัส <em>SAP 2568</em> และปฐมภูมิเป็นศูนย์กลาง</span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">6</span>
                  <div class="hs2-lo-body">
                    <strong>การออกแบบบริการต่อเนื่องตามกรอบ 6W <span class="hs2-lo-tag is-case">Spec 6 · Case 2–3</span></strong>
                    <span>ออกแบบเป้าหมาย กระบวนการ สถานที่ การส่งต่อสองทาง การฟื้นฟูระยะกลาง (<em>IMC</em>) โรคเรื้อรังเชิงรุก (<em>CCM</em>) และการวางแผนล่วงหน้า (<em>ACP มาตรา 12</em>)</span>
                  </div>
                </li>
              </ol>
            </div>
          </div>

          <div class="or-cover-right-col is-aura-stage">
            ${renderCoverRightStageHtml(isHandout)}
          </div>
        </div>

        <div class="or-cover-bottom">
          <div class="or-cover-meta-grid">
            <div class="or-cover-meta-item">
              <span class="or-cover-meta-lbl">สถานที่เรียน</span>
              <span class="or-cover-meta-val">ห้อง 2C2-03 ชั้น 2 อาคารพรีคลินิก (CNMI)</span>
            </div>
            <div class="or-cover-meta-item">
              <span class="or-cover-meta-lbl">กำหนดการต่อเนื่อง</span>
              <span class="or-cover-meta-val">จันทร์ 30 พ.ย. 2569 · Lecture 08.30–09.30 น. &rarr; Discussion 09.40–12.00 น.</span>
            </div>
            <div class="or-cover-meta-item">
              <span class="or-cover-meta-lbl">ผู้สอนและผู้ประพันธ์บทเรียน</span>
              <span class="or-cover-meta-val">อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์</span>
            </div>
          </div>
          <span class="or-cover-code-chip">${SLIDES.length} Slides · 16:9</span>
        </div>
      </div>
    `;
  }

  function renderSingleSlideCanvasHtml(slide, idx, animateDeck, isHandout) {
    const ioTheme = getEffectiveIoTheme();
    if (slide.isCover) {
      return `<article class="or-slide-canvas is-io-pitch is-cover-canvas" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)}">${renderCoverSlideHtml(slide, isHandout)}</article>`;
    }
    if (slide.fwMode === "vdo_trigger" && slide.vdoPoster) {
      const clips = slide.clips || [];
      const isStaticLinkMode = Boolean(isHandout || window.__RACM_EXPORTING_DECK);
      const activeIdx = Math.max(0, Math.min(clips.length - 1, Number(state.vdoClipMap[slide.id]) || 0));
      const curClip = clips[activeIdx] || clips[0] || { ytId: "", start: 0, end: 30, tabLabel: "", caption: "" };
      const startSec = Math.max(0, Number(curClip.start) || 0);
      const endSec = Math.max(startSec + 3, Number(curClip.end) || 45);
      const isPlayingLive = !isStaticLinkMode && state.vdoPlayingSlideId === slide.id && curClip.ytId;
      const originParam = window.location && /^https?:/.test(window.location.origin) ? `&origin=${encodeURIComponent(window.location.origin)}` : "";
      const ytWatchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(curClip.ytId)}&t=${startSec}s`;
      const curClipAutoPauseUrl = `${PROD_STUDENT_CLIP_BASE}?v=${encodeURIComponent(curClip.ytId)}&s=${startSec}&e=${endSec}`;
      const ytEmbedUrl = `https://www.youtube.com/embed/${encodeURIComponent(curClip.ytId)}?enablejsapi=1&start=${startSec}&end=${endSec + 1}&autoplay=1&rel=0&modestbranding=1&playsinline=1${originParam}`;
      const tabsHtml = clips
        .map((c, cIdx) => {
          const cs = Math.max(0, Number(c.start) || 0);
          const ce = Math.max(cs + 3, Number(c.end) || 45);
          const clipAutoUrl = `${PROD_STUDENT_CLIP_BASE}?v=${encodeURIComponent(c.ytId)}&s=${cs}&e=${ce}`;
          if (isStaticLinkMode) {
            return `<a class="hs2-vdo-tab-link${cIdx === activeIdx ? " is-active" : ""}" href="${clipAutoUrl}" target="_blank" rel="noopener noreferrer">🔗 ${esc(c.tabLabel)}</a>`;
          }
          return `<button type="button" class="hs2-vdo-tab-btn${cIdx === activeIdx ? " is-active" : ""}" data-hs2-vdo-tab="${cIdx}" data-hs2-vdo-sid="${esc(slide.id)}">🎬 ${esc(c.tabLabel)}</button>`;
        })
        .join("");
      const pdfStudyLinksHtml = clips
        .map((c, cIdx) => {
          const cs = Math.max(0, Number(c.start) || 0);
          const ce = Math.max(cs + 3, Number(c.end) || 45);
          const shortTag = clips.length > 1 ? `คลิป ${String.fromCharCode(65 + cIdx)}` : "เปิดดูคลิป";
          const clipAutoUrl = `${PROD_STUDENT_CLIP_BASE}?v=${encodeURIComponent(c.ytId)}&s=${cs}&e=${ce}`;
          const ytDirectUrl = `https://youtu.be/${encodeURIComponent(c.ytId)}?t=${cs}`;
          return `<a href="${clipAutoUrl}" target="_blank" rel="noopener noreferrer">▶ ${shortTag} (${fmtMmSs(cs)}–${fmtMmSs(ce)} Auto-Pause)</a> <a href="${ytDirectUrl}" target="_blank" rel="noopener noreferrer" style="color:#475569;font-weight:600">[YouTube]</a>`;
        })
        .join(" &nbsp;&middot;&nbsp; ");
      const promptItemsHtml = (slide.prompts || [])
        .map((p) => `<li><strong>${esc(p.lead)}</strong> ${fmtExecBody(p.body)}</li>`)
        .join("");
      return `
        <article class="or-slide-canvas is-io-pitch is-vdo-trigger-canvas" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)}">
          <header class="hs2-pair-head">
            <div class="hs2-pair-head-left">
              <h2 class="hs2-pair-title">${esc(slide.title)}</h2>
              <span class="hs2-pair-mode-pill is-vdo">🎬 คลิปตัดกระชับ · หยุดพักอัตโนมัติ</span>
            </div>
            ${(isHandout || window.__RACM_EXPORTING_DECK) ? `<a class="hs2-pair-num" href="${PROD_STUDENT_SITE_BASE}#hs2-${String(idx + 1).padStart(2, "0")}" target="_blank" rel="noopener noreferrer" style="text-decoration:none" title="เปิดสไลด์หน้านี้บนเว็บ GitHub Interactive">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</a>` : `<span class="hs2-pair-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>`}
          </header>
          <div class="hs2-vdo-split">
            <div class="hs2-vdo-left">
              <div class="hs2-vdo-tabs">
                <div class="hs2-vdo-tab-group">${tabsHtml}</div>
                <a class="hs2-vdo-ext-link" href="${isStaticLinkMode ? curClipAutoPauseUrl : ytWatchUrl}" target="_blank" rel="noopener noreferrer">↗ YouTube</a>
              </div>
              <div class="hs2-vdo-player-frame">
                ${
                  isPlayingLive
                    ? `<iframe class="hs2-vdo-iframe" data-start-sec="${startSec}" data-end-sec="${endSec}" src="${ytEmbedUrl}" title="${esc(curClip.caption || slide.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
                    : isStaticLinkMode
                    ? `<a class="hs2-vdo-poster-link" href="${curClipAutoPauseUrl}" target="_blank" rel="noopener noreferrer" title="คลิกเพื่อเปิดดูคลิปช่วงสำคัญ (เริ่ม ${fmtMmSs(startSec)} และหยุดอัตโนมัติที่ ${fmtMmSs(endSec)})">
                         <img class="hs2-fw-fitted-img" data-base-img="${esc(slide.vdoPoster)}" src="${IMG_BASE}/${esc(slide.vdoPoster)}?v=${ASSET_VER}" alt="${esc(slide.title)}" loading="eager" decoding="sync" />
                       </a>`
                    : `<button type="button" class="hs2-vdo-poster-btn" data-hs2-vdo-play="${esc(slide.id)}" title="คลิกเพื่อเล่นคลิปช่วง ${fmtMmSs(startSec)}–${fmtMmSs(endSec)} (หยุดพักอัตโนมัติ)">
                         <img class="hs2-fw-fitted-img" data-base-img="${esc(slide.vdoPoster)}" src="${IMG_BASE}/${esc(slide.vdoPoster)}?v=${ASSET_VER}" alt="${esc(slide.title)}" loading="eager" decoding="sync" />
                       </button>`
                }
              </div>
              ${
                isStaticLinkMode
                  ? `<div class="hs2-vdo-pdf-links-row">
                       <span><strong>🔗 คลิกศึกษาคลิปเพิ่มเติม:</strong></span>
                       <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pdfStudyLinksHtml}</span>
                     </div>`
                  : `<div class="hs2-vdo-foot-bar">
                       <span data-hs2-vdo-status style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong>ช่วง ${fmtMmSs(startSec)}–${fmtMmSs(endSec)} (Auto-Pause ที่ ${fmtMmSs(endSec)}):</strong> ${esc(curClip.caption)}</span>
                       <span style="display:inline-flex;gap:6px;flex-shrink:0">
                         ${isPlayingLive ? `<button type="button" class="hs2-vdo-play-cta" style="background:#0f766e" data-hs2-vdo-replay="${esc(slide.id)}">↺ เล่นซ้ำ</button>` : ""}
                         <button type="button" class="hs2-vdo-play-cta" data-hs2-vdo-play="${esc(slide.id)}">${isPlayingLive ? "⏹ ปิดตัวเล่น" : "▶ เล่นคลิปช่วงนี้"}</button>
                       </span>
                     </div>`
              }
            </div>
            <div class="hs2-vdo-right or-card" data-fit-solo="1" data-fit-max="2.10">
              <h3 class="hs2-vdo-heading">จุดสังเกตก่อนเข้าเนื้อหา (Clinical Observation Prompts)</h3>
              <ul class="hs2-kp-list">${promptItemsHtml}</ul>
              ${slide.bridgeText ? `<div class="hs2-vdo-bridge-note">${slide.bridgeText}</div>` : ""}
            </div>
          </div>
        </article>
      `;
    }
    if (slide.fwMode === "overview" && slide.fwImg) {
      return `
        <article class="or-slide-canvas is-io-pitch is-fw-overview-canvas" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)} (ภาพรวม)">
          <header class="hs2-pair-head">
            <div class="hs2-pair-head-left">
              <h2 class="hs2-pair-title">${esc(slide.title)}</h2>
            </div>
            ${(isHandout || window.__RACM_EXPORTING_DECK) ? `<a class="hs2-pair-num" href="${PROD_STUDENT_SITE_BASE}#hs2-${String(idx + 1).padStart(2, "0")}" target="_blank" rel="noopener noreferrer" style="text-decoration:none" title="เปิดสไลด์หน้านี้บนเว็บ GitHub Interactive">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</a>` : `<span class="hs2-pair-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>`}
          </header>
          <div class="hs2-overall-summary-box">
            <strong class="hs2-sum-kicker">ภาพรวม (Overall Summary):</strong><span>${slide.overallSummaryHtml || ""}</span>
          </div>
          <div class="hs2-fw-overview-stage">
            <img class="hs2-fw-fitted-img" data-base-img="${esc(slide.fwImg)}" src="${IMG_BASE}/${esc(slide.fwImg)}?v=${ASSET_VER}" alt="${esc(slide.title)}" loading="eager" decoding="sync" />
          </div>
        </article>
      `;
    }
    if (slide.fwMode === "keypoints" && slide.fwImg) {
      const kpItemsHtml = (slide.keyPoints || [])
        .map((kp) => {
          const subs = kp.subBullets && kp.subBullets.length
            ? `<ul class="hs2-kp-sublist">${kp.subBullets.map((sb) => `<li>${sb}</li>`).join("")}</ul>`
            : "";
          return `<li><strong>${esc(kp.lead)}</strong>${kp.body ? " " + fmtExecBody(kp.body) : ""}${subs}</li>`;
        })
        .join("");
      return `
        <article class="or-slide-canvas is-io-pitch is-fw-keypoints-canvas" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)} (ประเด็นสำคัญ)">
          <header class="hs2-pair-head">
            <div class="hs2-pair-head-left">
              <h2 class="hs2-pair-title">${esc(slide.title)}</h2>
              <span class="hs2-pair-mode-pill is-kp">ประเด็นสำคัญ (Key Points)</span>
            </div>
            ${(isHandout || window.__RACM_EXPORTING_DECK) ? `<a class="hs2-pair-num" href="${PROD_STUDENT_SITE_BASE}#hs2-${String(idx + 1).padStart(2, "0")}" target="_blank" rel="noopener noreferrer" style="text-decoration:none" title="เปิดสไลด์หน้านี้บนเว็บ GitHub Interactive">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</a>` : `<span class="hs2-pair-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>`}
          </header>
          <div class="hs2-fw-kp-split">
            <div class="hs2-fw-kp-left">
              <div class="hs2-fw-kp-img-card">
                <img class="hs2-fw-fitted-img" data-base-img="${esc(slide.fwImg)}" src="${IMG_BASE}/${esc(slide.fwImg)}?v=${ASSET_VER}" alt="${esc(slide.title)}" loading="eager" decoding="sync" />
              </div>
              ${slide.anchorHtml ? `<div class="hs2-fw-kp-anchor">${slide.anchorHtml}</div>` : ""}
            </div>
            <div class="hs2-fw-kp-right or-card" data-fit-solo="1" data-fit-max="2.20">
              <h3 class="hs2-kp-heading">ประเด็นสำคัญ (Key Points)</h3>
              <ul class="hs2-kp-list">${kpItemsHtml}</ul>
            </div>
          </div>
        </article>
      `;
    }
    return `
      <article class="or-slide-canvas is-io-pitch${slide.isLiveQuizSlide ? " is-quiz-slide-canvas" : ""}" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)}">
        <div class="or-sld-inner">
          <header class="or-sld-head">
            <div class="or-sld-eyebrow-row">
              <span class="or-sld-kicker">
                <span class="or-act-badge ${esc(slide.actClass || "")}">${esc(slide.actLabel || slide.sectionLabel)}</span>
                <span>${esc(slide.kicker)}</span>
              </span>
              <span class="or-sld-time-tag">${esc(slide.timeWindow)}</span>
            </div>
            <h2 class="or-sld-title">${esc(slide.title)}</h2>
            ${slide.keyMessageHtml ? `<div class="or-top-key-banner"><span class="or-top-key-text">${slide.keyMessageHtml}</span></div>` : ""}
          </header>
          <div class="or-sld-body">${slide.render()}</div>
        </div>
        <footer class="or-sld-foot">
          <span class="or-sld-foot-course">RACM 303 · HS2: Structure of Health Systems &amp; Models of Care (อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์)</span>
          ${(isHandout || window.__RACM_EXPORTING_DECK) ? `<a class="or-sld-foot-num" href="${PROD_STUDENT_SITE_BASE}#hs2-${String(idx + 1).padStart(2, "0")}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;color:inherit">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</a>` : `<span class="or-sld-foot-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>`}
        </footer>
      </article>
    `;
  }

  /* ---------- Navigation, Clicker Sub-Steps, Zoom & Fullscreen Stage ---------- */
  function applyZoomToCurrentSlide(prevZoom, focalX, focalY) {
    const vp = document.getElementById("hs2DeckViewport");
    if (!vp) return;
    const z = state.zoomScale || 1;
    vp.classList.toggle("is-zoomed", z > 1.02 || z < 0.98);
    document.querySelectorAll("[data-hs2-zoom-label]").forEach((el) => { el.textContent = `${Math.round(z * 100)}%`; });
    const sizer = vp.querySelector(".or-slide-zoom-sizer"), canvas = vp.querySelector(".or-slide-canvas");
    if (!sizer || !canvas) return;
    if (Math.abs(z - 1) < 0.025) {
      sizer.style.width = ""; sizer.style.height = ""; canvas.style.transform = ""; canvas.style.transformOrigin = "";
      return;
    }
    canvas.style.transform = "none";
    const baseW = Math.max(240, canvas.offsetWidth), baseH = Math.max(180, canvas.offsetHeight);
    const vpRect = vp.getBoundingClientRect();
    const cx = typeof focalX === "number" ? focalX - vpRect.left : vp.clientWidth * 0.5;
    const cy = typeof focalY === "number" ? focalY - vpRect.top : vp.clientHeight * 0.5;
    const oldZ = prevZoom || 1;
    const contentX = (vp.scrollLeft + cx) / oldZ, contentY = (vp.scrollTop + cy) / oldZ;
    sizer.style.width = `${Math.round(baseW * z)}px`;
    sizer.style.height = `${Math.round(baseH * z)}px`;
    canvas.style.transformOrigin = "0 0";
    canvas.style.transform = `scale(${z.toFixed(3)})`;
    vp.scrollLeft = Math.max(0, Math.round(contentX * z - cx));
    vp.scrollTop = Math.max(0, Math.round(contentY * z - cy));
  }

  function setZoomScale(nextZoom, focalX, focalY) {
    const oldZ = state.zoomScale || 1;
    let clamped = Math.max(0.75, Math.min(3.0, Number(nextZoom) || 1));
    if (Math.abs(clamped - 1) < 0.04) clamped = 1;
    state.zoomScale = clamped;
    applyZoomToCurrentSlide(oldZ, focalX, focalY);
  }

  function syncDeckUrlHash() {
    if (window.__RACM_EXPORTING_DECK || !state.isOpen) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("hs2_print") === "1") return;
    let nextHash = "#hs2";
    if (state.viewMode === "quiz") {
      nextHash = "#hs2-quiz";
    } else if (state.viewMode === "handout") {
      nextHash = "#hs2-handout";
    } else if (state.viewMode === "sorter") {
      nextHash = "#hs2-sorter";
    } else {
      const numStr = String((state.slideIdx || 0) + 1).padStart(2, "0");
      nextHash = state.slideIdx === 0 ? "#hs2" : `#hs2-${numStr}`;
    }
    if (window.location.hash !== nextHash) {
      try {
        history.replaceState(null, "", window.location.pathname + window.location.search + nextHash);
      } catch (_) {}
    }
  }

  function resolveHs2HashRoute(rawHash) {
    const h = String(rawHash || "").replace(/^#/, "").trim();
    const low = h.toLowerCase();
    if (!low) return null;
    if (low === "hs2" || low === "hs2-slides") return { idx: 0, viewMode: "deck" };
    if (low === "hs2-quiz") return { idx: state.slideIdx || 0, viewMode: "quiz" };
    if (low === "hs2-handout") return { idx: state.slideIdx || 0, viewMode: "handout" };
    if (low === "hs2-sorter") return { idx: state.slideIdx || 0, viewMode: "sorter" };
    const mNum = low.match(/^hs2-(?:s|slide-?)?(\d{1,2})$/);
    if (mNum) {
      const n = Math.max(1, Math.min(SLIDES.length, parseInt(mNum[1], 10)));
      return { idx: n - 1, viewMode: "deck" };
    }
    const mStage = low.match(/^hs2-(stage[1-5])$/);
    if (mStage) {
      const stIdx = SLIDES.findIndex((s) => s.section === mStage[1]);
      return { idx: stIdx >= 0 ? stIdx : 0, viewMode: "deck" };
    }
    if (low.startsWith("hs2-")) {
      const rest = low.slice(4);
      const byId = SLIDES.findIndex((s) => s.id.toLowerCase() === low || s.id.toLowerCase() === rest);
      if (byId >= 0) return { idx: byId, viewMode: "deck" };
    }
    return null;
  }

  function goToSlide(idx, initialSubStep) {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, idx));
    state.transitionDir = clamped < state.slideIdx ? "prev" : "next";
    state.slideIdx = clamped;
    state.subStep = typeof initialSubStep === "number" ? Math.max(0, initialSubStep) : 0;
    state.vdoPlayingSlideId = null;
    state.vdoAutoPaused = false;
    clearVdoPingTimer();
    state.zoomScale = 1;
    state.toolsMenuOpen = false;
    broadcastHostSlide();
    syncDeckUrlHash();
    renderModal();
    const vp = document.getElementById("hs2DeckViewport");
    if (vp) { vp.scrollTop = 0; vp.scrollLeft = 0; }
  }

  function stepSlide(delta, fromAutoPlay) {
    const d = Number(delta) || 0;
    if (!d) return false;
    const cur = SLIDES[state.slideIdx];
    const maxS = (cur && cur.maxSubSteps) || 1;
    if (d > 0) {
      if (state.subStep < maxS - 1) {
        state.subStep += 1;
        state.transitionDir = "next";
        broadcastHostSlide();
        renderModal();
        return true;
      }
      if (state.slideIdx < SLIDES.length - 1) {
        goToSlide(state.slideIdx + 1, 0);
        return true;
      }
      return false;
    } else {
      if (state.subStep > 0) {
        state.subStep -= 1;
        state.transitionDir = "prev";
        broadcastHostSlide();
        renderModal();
        return true;
      }
      if (state.slideIdx > 0) {
        const prevSld = SLIDES[state.slideIdx - 1];
        const prevMax = !fromAutoPlay && prevSld && prevSld.maxSubSteps ? prevSld.maxSubSteps - 1 : 0;
        goToSlide(state.slideIdx - 1, prevMax);
        return true;
      }
      return false;
    }
  }

  function goToSlideById(slideId) {
    const idx = SLIDES.findIndex((s) => s.id === slideId);
    state.isOpen = true;
    state.viewMode = "deck";
    state.autoPlay = false;
    if (idx >= 0) goToSlide(idx, 0);
    else renderModal();
  }

  function resetHudIdleTimer() {
    const modal = document.getElementById("hs2DeckModal");
    if (state.hudIdleTimer) clearTimeout(state.hudIdleTimer);
    if (state.hudIdle) {
      state.hudIdle = false;
      if (modal) modal.classList.remove("is-hud-idle");
    }
    if (!state.isOpen || !state.clickerStage || state.viewMode !== "deck" || state.toolsMenuOpen || state.clickerGuideOpen) return;
    state.hudIdleTimer = setTimeout(() => {
      if (!state.isOpen || !state.clickerStage || state.viewMode !== "deck") return;
      state.hudIdle = true;
      const m = document.getElementById("hs2DeckModal");
      if (m) m.classList.add("is-hud-idle");
    }, 2600);
  }

  function toggleClickerStage() {
    const modal = ensureModalElement();
    state.toolsMenuOpen = false;
    state.clickerStage = !state.clickerStage;
    if (state.clickerStage) {
      state.viewMode = "deck";
      state.presentationMode = true;
      modal.classList.add("is-presentation-mode", "is-clicker-stage");
      if (modal.requestFullscreen) modal.requestFullscreen().catch(() => {});
      resetHudIdleTimer();
    } else {
      state.presentationMode = false;
      state.hudIdle = false;
      modal.classList.remove("is-presentation-mode", "is-clicker-stage", "is-hud-idle");
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }
    renderModal();
  }

  function togglePresentationMode() {
    const modal = ensureModalElement();
    state.toolsMenuOpen = false;
    if (!state.presentationMode) {
      if (state.viewMode !== "quiz") state.viewMode = "deck";
      state.presentationMode = true;
      modal.classList.add("is-presentation-mode");
      if (modal.requestFullscreen) modal.requestFullscreen().catch(() => {});
    } else {
      state.presentationMode = false;
      state.clickerStage = false;
      modal.classList.remove("is-presentation-mode", "is-clicker-stage", "is-hud-idle");
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }
    renderModal();
  }

  function wireLaserIfActive(rootEl) {
    if (!state.laserActive) return;
    const canvas = rootEl.querySelector(".or-slide-canvas");
    if (!canvas) return;
    let dot = canvas.querySelector(".or-laser-dot");
    if (!dot) {
      dot = document.createElement("div");
      dot.className = "or-laser-dot";
      dot.hidden = true;
      canvas.appendChild(dot);
    }
    canvas.style.cursor = "crosshair";
    canvas.addEventListener("mousemove", (ev) => {
      const rect = canvas.getBoundingClientRect();
      dot.hidden = false;
      dot.style.left = `${ev.clientX - rect.left}px`;
      dot.style.top = `${ev.clientY - rect.top}px`;
    });
    canvas.addEventListener("mouseleave", () => { dot.hidden = true; });
  }

  function mountWidescreenPdfPrintDOM() {
    state.autoPlay = false;
    state.toolsMenuOpen = false;
    state.vdoPlayingSlideId = null;
    state.vdoAutoPaused = false;
    clearVdoPingTimer();
    clearAutoPlayTimer();
    const prevMode = state.viewMode;
    const prevTheme = state.ioStageTheme;
    const prevManual = state.hasManualIoTheme;
    const prevDocTitle = document.title;
    document.title = "RACM 303 (ปีการศึกษา 2569) — HS2: Structure of Health Systems & Models of Care (94 Slides · 16:9)";
    state.viewMode = "handout";
    state.ioStageTheme = "light";
    state.hasManualIoTheme = true;
    document.body.classList.add("is-printing-hs2-deck");
    let pageRule = document.getElementById("hs2WidescreenPrintRule");
    if (!pageRule) {
      pageRule = document.createElement("style");
      pageRule.id = "hs2WidescreenPrintRule";
      document.head.appendChild(pageRule);
    }
    pageRule.textContent = `
      @page { size: 1280px 720px; margin: 0; }
      html, body { width: 1280px !important; min-height: 0 !important; height: auto !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; }
      body.is-printing-hs2-deck > *:not(#hs2DeckModal) { display: none !important; }
      @media print {
        html, body { width: 1280px !important; min-height: 0 !important; height: auto !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.is-printing-hs2-deck > *:not(#hs2DeckModal) { display: none !important; }
        body.is-printing-hs2-deck #hs2DeckModal { position: static !important; width: 1280px !important; background: #ffffff !important; }
      }
    `;
    renderModal();
    fitAllVisibleCanvases();
    return function restoreFromWidescreenPrint() {
      document.body.classList.remove("is-printing-hs2-deck");
      if (pageRule && pageRule.parentNode) pageRule.parentNode.removeChild(pageRule);
      document.title = prevDocTitle;
      state.viewMode = prevMode;
      state.ioStageTheme = prevTheme;
      state.hasManualIoTheme = prevManual;
      renderModal();
    };
  }

  function printHandout() {
    const restore = mountWidescreenPdfPrintDOM();
    const waitFonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    waitFonts.then(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          fitAllVisibleCanvases();
          setTimeout(() => {
            fitAllVisibleCanvases();
            window.print();
            setTimeout(restore, 300);
          }, 120);
        });
      });
    });
  }

  function ensureModalElement() {
    let modal = document.getElementById("hs2DeckModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "hs2DeckModal";
    modal.className = "or-deck-backdrop";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "HS2: Structure of Health Systems & Models of Care Interactive Slide Deck");
    modal.hidden = true;
    document.body.appendChild(modal);

    window.addEventListener("resize", scheduleFitOnResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFitOnResize).catch(() => {});
    modal.addEventListener("mousemove", () => { if (state.clickerStage) resetHudIdleTimer(); }, { passive: true });

    modal.addEventListener("click", (ev) => {
      if (state.blackoutActive) { state.blackoutActive = false; renderModal(); return; }
      if (ev.target === modal && !state.presentationMode && !state.clickerStage) { closeDeck(); return; }
      if (state.toolsMenuOpen && !ev.target.closest(".or-tools-menu-wrap")) {
        state.toolsMenuOpen = false;
        const pop = modal.querySelector(".or-tools-popover");
        if (pop) pop.hidden = true;
      }
      if ((state.clickerStage || state.presentationMode) && state.viewMode === "deck" && Math.abs((state.zoomScale || 1) - 1) < 0.04) {
        const curSlide = SLIDES[state.slideIdx];
        const inInteractive = ev.target && ev.target.closest && ev.target.closest(
          "button, a, input, select, textarea, label, .or-deck-topbar, .or-deck-bottombar, .or-notes-dock, .or-tools-popover, .orl-cover-card, .st1-quiz-stage, .st1-step-bar"
        );
        if (!inInteractive && !(curSlide && curSlide.isLiveQuizSlide)) {
          if (ev.clientX / Math.max(1, window.innerWidth) < 0.22) stepSlide(-1);
          else stepSlide(1);
        }
      }
    });

    let touchStartX = 0, touchStartY = 0, ignoreSwipe = false, hadMultiTouch = false, pinchStartDist = 0, pinchStartZoom = 1;
    let lastTapTime = 0, lastTapX = 0, lastTapY = 0;

    modal.addEventListener("touchstart", (ev) => {
      if (!state.isOpen || (state.viewMode !== "deck" && state.viewMode !== "quiz") || !ev.touches) return;
      if (ev.touches.length >= 2) {
        hadMultiTouch = true; ignoreSwipe = true;
        pinchStartDist = Math.max(20, Math.hypot(ev.touches[1].clientX - ev.touches[0].clientX, ev.touches[1].clientY - ev.touches[0].clientY));
        pinchStartZoom = state.zoomScale || 1;
        return;
      }
      if (ev.touches.length === 1) {
        hadMultiTouch = false;
        touchStartX = ev.touches[0].clientX; touchStartY = ev.touches[0].clientY;
        const inZone = ev.target && ev.target.closest && ev.target.closest(".or-table-wrap, .or-filmstrip, .or-tools-popover, .st1-quiz-stage, input, textarea, select, button");
        ignoreSwipe = Boolean(inZone) || (state.zoomScale || 1) > 1.03;
      }
    }, { passive: true });

    modal.addEventListener("touchmove", (ev) => {
      if (!state.isOpen || (state.viewMode !== "deck" && state.viewMode !== "quiz") || !ev.touches) return;
      if (ev.touches.length >= 2 && pinchStartDist > 0) {
        hadMultiTouch = true; ignoreSwipe = true;
        ev.preventDefault();
        const curDist = Math.hypot(ev.touches[1].clientX - ev.touches[0].clientX, ev.touches[1].clientY - ev.touches[0].clientY);
        setZoomScale(pinchStartZoom * (curDist / pinchStartDist), (ev.touches[0].clientX + ev.touches[1].clientX) * 0.5, (ev.touches[0].clientY + ev.touches[1].clientY) * 0.5);
      }
    }, { passive: false });

    modal.addEventListener("touchend", (ev) => {
      if (!state.isOpen || !ev.changedTouches || !ev.changedTouches.length) return;
      if (ev.touches && ev.touches.length > 0) return;
      if (hadMultiTouch) { hadMultiTouch = false; pinchStartDist = 0; return; }
      const t1 = ev.changedTouches[0], dx = t1.clientX - touchStartX, dy = t1.clientY - touchStartY;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) {
        const isCtrl = ev.target && ev.target.closest && ev.target.closest("button, a, input, textarea, select, .st1-quiz-stage, .or-deck-topbar, .or-deck-bottombar");
        if (!isCtrl && state.viewMode === "deck") {
          const now = Date.now();
          if (now - lastTapTime < 310 && Math.hypot(t1.clientX - lastTapX, t1.clientY - lastTapY) < 36) {
            setZoomScale((state.zoomScale || 1) > 1.08 ? 1 : 1.75, t1.clientX, t1.clientY);
            lastTapTime = 0;
            return;
          }
          lastTapTime = now; lastTapX = t1.clientX; lastTapY = t1.clientY;
        }
      }
      if (state.viewMode !== "deck" || ignoreSwipe || (state.zoomScale || 1) > 1.03) return;
      if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.55) {
        state.autoPlay = false;
        if (dx < 0) stepSlide(1);
        else stepSlide(-1);
      }
    }, { passive: true });

    modal.addEventListener("wheel", (ev) => {
      if (!state.isOpen || (state.viewMode !== "deck" && state.viewMode !== "quiz")) return;
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        setZoomScale((state.zoomScale || 1) * (ev.deltaY < 0 ? 1.12 : 0.89), ev.clientX, ev.clientY);
      }
    }, { passive: false });

    document.addEventListener("keydown", (ev) => {
      if (!state.isOpen || modal.hidden) return;
      const gdpv = document.getElementById("gdrivePdfPreviewModal");
      if (gdpv && !gdpv.hidden) return;
      const tag = (ev.target && ev.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (state.blackoutActive) { ev.preventDefault(); state.blackoutActive = false; renderModal(); return; }

      if (/^[0-9]$/.test(ev.key) && !ev.ctrlKey && !ev.metaKey && !ev.altKey && state.viewMode === "deck") {
        if (ev.key === "0" && !state.jumpDigits && Math.abs((state.zoomScale || 1) - 1) > 0.04) {
          ev.preventDefault(); setZoomScale(1); return;
        }
        ev.preventDefault();
        state.jumpDigits = (state.jumpDigits + ev.key).slice(-2);
        if (state.jumpTimer) clearTimeout(state.jumpTimer);
        state.jumpTimer = setTimeout(() => { state.jumpDigits = ""; renderModal(); }, 1800);
        renderModal();
        return;
      }
      if (ev.key === "Enter" && state.jumpDigits) {
        ev.preventDefault();
        const targetNum = parseInt(state.jumpDigits, 10);
        state.jumpDigits = "";
        if (state.jumpTimer) clearTimeout(state.jumpTimer);
        if (targetNum >= 1 && targetNum <= SLIDES.length) goToSlide(targetNum - 1, 0);
        else renderModal();
        return;
      }

      if (ev.key === "Escape") {
        ev.preventDefault();
        if (state.clickerGuideOpen) { state.clickerGuideOpen = false; renderModal(); }
        else if (state.qrZoomOpen) { state.qrZoomOpen = false; renderModal(); }
        else if (state.toolsMenuOpen) { state.toolsMenuOpen = false; renderModal(); }
        else if (state.clickerStage || state.presentationMode) togglePresentationMode();
        else closeDeck();
      } else if (ev.key === "F5" || ev.key === "c" || ev.key === "C") {
        ev.preventDefault(); toggleClickerStage();
      } else if (ev.key === "." || ev.key === "b" || ev.key === "B") {
        ev.preventDefault(); state.blackoutActive = !state.blackoutActive; renderModal();
      } else if (ev.key === "?") {
        ev.preventDefault(); state.clickerGuideOpen = !state.clickerGuideOpen; renderModal();
      } else if (ev.key === "ArrowRight" || ev.key === "PageDown" || ev.key === " ") {
        if (tag === "BUTTON" && ev.key === " ") ev.target.blur();
        if (state.viewMode === "deck") { ev.preventDefault(); state.autoPlay = false; stepSlide(1); }
      } else if (ev.key === "ArrowLeft" || ev.key === "PageUp") {
        if (state.viewMode === "deck") { ev.preventDefault(); state.autoPlay = false; stepSlide(-1); }
      } else if (ev.key === "Home" && state.viewMode === "deck") {
        ev.preventDefault(); state.autoPlay = false; goToSlide(0, 0);
      } else if (ev.key === "End" && state.viewMode === "deck") {
        ev.preventDefault(); state.autoPlay = false; goToSlide(SLIDES.length - 1, 0);
      } else if (ev.key === "p" || ev.key === "P") {
        ev.preventDefault(); toggleAutoPlay();
      } else if (ev.key === "f" || ev.key === "F") {
        ev.preventDefault(); togglePresentationMode();
      } else if (ev.key === "g" || ev.key === "G") {
        ev.preventDefault(); state.autoPlay = false; state.viewMode = state.viewMode === "sorter" ? "deck" : "sorter"; renderModal();
      } else if (ev.key === "n" || ev.key === "N") {
        ev.preventDefault(); state.showNotes = !state.showNotes; renderModal();
      } else if (ev.key === "l" || ev.key === "L") {
        ev.preventDefault(); state.laserActive = !state.laserActive; renderModal();
      } else if (ev.key === "k" || ev.key === "K") {
        ev.preventDefault(); state.autoPlay = false; state.viewMode = state.viewMode === "quiz" ? "deck" : "quiz"; state.zoomScale = 1; renderModal();
      } else if (ev.key === "t" || ev.key === "T") {
        ev.preventDefault(); toggleIoStageTheme();
      } else if (ev.key === "+" || ev.key === "=") {
        ev.preventDefault(); setZoomScale((state.zoomScale || 1) + 0.25);
      } else if (ev.key === "-" || ev.key === "_") {
        ev.preventDefault(); setZoomScale((state.zoomScale || 1) - 0.25);
      }
    });

    document.addEventListener("fullscreenchange", () => {
      if (!document.fullscreenElement && (state.presentationMode || state.clickerStage)) {
        state.presentationMode = false; state.clickerStage = false;
        modal.classList.remove("is-presentation-mode", "is-clicker-stage", "is-hud-idle");
        renderModal();
      }
    });

    return modal;
  }

  function renderModal() {
    const modal = ensureModalElement();
    if (!state.isOpen) {
      clearAutoPlayTimer();
      document.body.classList.remove("hs2-deck-open");
      modal.hidden = true; modal.innerHTML = "";
      return;
    }
    document.body.classList.add("hs2-deck-open");
    modal.hidden = false;
    modal.classList.toggle("is-presentation-mode", state.presentationMode);
    modal.classList.toggle("is-clicker-stage", state.clickerStage);

    const cur = SLIDES[state.slideIdx] || SLIDES[0];
    const showNotesNow = state.viewMode === "deck" && state.showNotes && !state.clickerStage && !isExportOrHandout();
    const notesLabel = ROLE === "faculty" ? t("โน้ตผู้สอน", "Presenter Notes") : t("คำอธิบายสไลด์", "Slide Notes");
    const zoomPct = Math.round((state.zoomScale || 1) * 100);
    const effectiveIoTheme = getEffectiveIoTheme();
    const isIoDark = effectiveIoTheme === "dark";

    let answeredCnt = 0;
    QUIZ_ITEMS.forEach((q) => { if (Object.prototype.hasOwnProperty.call(state.quizAnswers, q.id)) answeredCnt += 1; });

    let viewportHtml = "";
    if (state.viewMode === "deck") {
      viewportHtml = `
        ${state.autoPlay ? `<div class="or-autoplay-progress" aria-hidden="true"></div>` : ""}
        <div class="or-slide-frame-wrap"><div class="or-slide-zoom-sizer">${renderSingleSlideCanvasHtml(cur, state.slideIdx, true, false)}</div></div>
      `;
    } else if (state.viewMode === "quiz") {
      viewportHtml = `
        <div class="or-slide-frame-wrap">
          <div class="or-slide-zoom-sizer">
            <article class="or-slide-canvas is-io-pitch is-live-canvas" data-io-theme="${effectiveIoTheme}" aria-label="HS2 Live Interactive Concept Check">
              <div class="or-sld-inner">
                <header class="or-sld-head">
                  <div class="or-sld-eyebrow-row">
                    <span class="or-sld-kicker"><span class="or-act-badge is-act-2">HS2 · LIVE INTERACTIVE CONCEPT CHECK</span><span>7 TABLE-SPEC &amp; CONTROL-KNOBS QUESTIONS · KAHOOT &amp; MQTT SYNC</span></span>
                    <span class="or-sld-time-tag">09.27 – 09.29 น.</span>
                  </div>
                  <h2 class="or-sld-title">ทดสอบความเข้าใจแก่นสำคัญ HS2: ขอบเขต · Control Knobs · Quintuple Aim · 6BB/CAS · SAP 2568 · 6W &amp; 7 Care Models</h2>
                </header>
                <div class="or-sld-body">${renderQuizStageHtml(false)}</div>
              </div>
            </article>
          </div>
        </div>
      `;
    } else if (state.viewMode === "sorter") {
      const visible = SLIDES.map((s, i) => ({ s, i })).filter((x) => state.sorterFilter === "all" || x.s.section === state.sorterFilter);
      viewportHtml = `
        <div class="or-sorter-wrap">
          <div class="or-sorter-filters" role="group">
            ${SECTION_FILTERS.map((f) => `<button type="button" class="or-tool-btn${state.sorterFilter === f.id ? " is-active-toggle" : ""}" data-hs2-sfilter="${f.id}">${esc(t(f.labelTh, f.labelEn))}</button>`).join("")}
          </div>
          <div class="or-sorter-grid">
            ${visible.map(({ s, i }) => `
              <button type="button" class="or-sorter-card is-sec-${esc(s.section)}${i === state.slideIdx ? " is-current" : ""}" data-hs2-jump="${i}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%">
                  <span class="or-code-pill">Slide ${s.num}</span><span class="or-sorter-time">${esc(s.timeWindow)}</span>
                </div>
                <div class="or-sorter-title">${esc(s.title)}</div>
                <div class="or-sorter-act"><span>${esc(s.actLabel || s.sectionLabel)}${s.maxSubSteps ? ` · ${s.maxSubSteps} Clicker Steps` : ""}</span></div>
              </button>
            `).join("")}
          </div>
        </div>
      `;
    } else {
      viewportHtml = `<div class="or-handout-stack">${SLIDES.map((s, i) => renderSingleSlideCanvasHtml(s, i, false, true)).join("")}</div>`;
    }

    const hs2UnavDarkHtml = `<div class="racm-unav-pair is-compact is-dark-hud" role="navigation" aria-label="ปุ่มย้อนกลับและหน้าหลักใหญ่"><button type="button" class="racm-unav-btn is-back" data-racm-nav="back" title="ย้อนกลับ 1 หน้าก่อนหน้านี้"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span class="racm-unav-lbl">ย้อนกลับ</span></button><button type="button" class="racm-unav-btn is-home" data-racm-nav="home" title="กลับหน้าหลักใหญ่พอร์ทัล RACM 303"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><span class="racm-unav-lbl">หน้าหลักใหญ่</span></button></div>`;
    const hs2UnavLightHtml = `<div class="racm-unav-pair is-compact" role="navigation" aria-label="ปุ่มย้อนกลับและหน้าหลักใหญ่"><button type="button" class="racm-unav-btn is-back" data-racm-nav="back" title="ย้อนกลับ 1 หน้าก่อนหน้านี้"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span class="racm-unav-lbl">ย้อนกลับ</span></button><button type="button" class="racm-unav-btn is-home" data-racm-nav="home" title="กลับหน้าหลักใหญ่พอร์ทัล RACM 303"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><span class="racm-unav-lbl">หน้าหลักใหญ่</span></button></div>`;

    const isPdfQrZoom = state.qrZoomKind !== "web";
    const qrOverlayHtml = state.qrZoomOpen
      ? `<div class="orl-aux-backdrop" id="hs2QrZoomBackdrop" style="position:fixed;inset:0;z-index:1900;background:rgba(10,15,28,0.84);display:flex;align-items:center;justify-content:center;padding:20px"><div style="background:#ffffff;color:#0f172a;border-radius:24px;padding:24px 30px;max-width:490px;width:100%;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,0.45);display:flex;flex-direction:column;gap:14px;align-items:center"><div style="width:100%;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div style="display:flex;gap:6px"><button type="button" class="or-tool-btn${isPdfQrZoom ? " is-primary" : ""}" data-hs2-act="zoom-pdf-qr" style="height:34px;padding:0 12px">📥 QR ดาวน์โหลด PDF</button><button type="button" class="or-tool-btn${!isPdfQrZoom ? " is-primary" : ""}" data-hs2-act="zoom-web-qr" style="height:34px;padding:0 12px">🌐 QR เปิดเว็บสไลด์</button></div>${hs2UnavLightHtml}</div><div style="font-weight:800;font-size:18px;color:${isPdfQrZoom ? "#0f766e" : "#1d4ed8"}">${isPdfQrZoom ? "📥 สแกนดาวน์โหลดสไลด์บรรยาย HS2 (PDF · 16:9 · 94 หน้า)" : "🌐 สแกนเปิดเว็บสไลด์ HS2 แบบอิสระรายบุคคล (ไม่ล็อกซิงค์หน้าจอ)"}</div><div style="width:290px;max-width:100%">${buildQrSvg(isPdfQrZoom ? PROD_STUDENT_PDF_URL : (state.slideIdx > 0 ? `${PROD_STUDENT_SITE_BASE}#hs2-${cur.num}` : PROD_STUDENT_DECK_URL))}</div><code style="background:#f1f5f9;color:#0f172a;padding:6px 12px;border-radius:999px;font-weight:700;font-size:12.5px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${isPdfQrZoom ? "racm303-2569-student/exports/pdf/RACM303_2569_HS2_Slides.pdf" : `smartwoo.github.io/racm303-2569-student/#hs2${state.slideIdx > 0 ? "-" + cur.num : ""}`}</code><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">${isPdfQrZoom ? `<a class="or-tool-btn is-primary" href="${PROD_STUDENT_PDF_URL}" target="_blank" rel="noopener noreferrer" download="RACM303_2569_HS2_Slides.pdf" style="padding:0 18px;height:38px;text-decoration:none">⬇ ดาวน์โหลดไฟล์ PDF ทันที</a>` : ""}<button type="button" class="or-tool-btn" id="hs2CloseQrZoomBtn" style="padding:0 20px;height:38px">ปิดหน้าต่าง (Esc)</button></div></div></div>`
      : "";

    const clickerGuideHtml = state.clickerGuideOpen
      ? `<div class="orl-aux-backdrop" id="hs2ClickerGuideBackdrop" style="position:fixed;inset:0;z-index:1950;background:rgba(10,15,28,0.82);display:flex;align-items:center;justify-content:center;padding:20px"><div style="background:#ffffff;color:#0f172a;border-radius:24px;padding:24px 28px;max-width:540px;width:100%;box-shadow:0 24px 64px rgba(0,0,0,0.45);display:flex;flex-direction:column;gap:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div style="font-weight:800;font-size:18px;color:#1d4ed8">🎛️ คู่มือปุ่มลัด &amp; Wireless Clicker (HS2)</div>${hs2UnavLightHtml}</div><div style="font-size:14px;line-height:1.6;color:#334155">• <strong>Space / &rarr; / PageDown / คลิกขวาของจอ:</strong> เลื่อน Sub-step (Boundary Lab / CLD / ภาพสลับ) หรือไปสไลด์ถัดไป<br>• <strong>&larr; / PageUp / คลิกซ้ายของจอ:</strong> ย้อนกลับ Sub-step หรือสไลด์ก่อนหน้า<br>• <strong>C หรือ F5:</strong> เปิด/ปิด <strong>Keynote Clicker Stage</strong> (เต็มจอ + ซ่อนแถบเครื่องมืออัตโนมัติ)<br>• <strong>B หรือ . (จุด):</strong> จอดำพักสายตาห้องเรียน (Blackout Curtain)<br>• <strong>พิมพ์เลข 01–${SLIDES.length} แล้วกด Enter:</strong> กระโดดไปสไลด์หน้านั้นทันที · <strong>K:</strong> Live Quiz · <strong>L:</strong> เลเซอร์ · <strong>T:</strong> Light/Dark</div><div style="text-align:right"><button type="button" class="or-tool-btn is-primary" id="hs2CloseClickerGuideBtn">เข้าใจแล้ว</button></div></div></div>`
      : "";

    modal.setAttribute("data-io-theme", effectiveIoTheme);
    modal.innerHTML = `
      <div class="or-deck-shell is-io-deck${showNotesNow ? " has-notes-open" : ""}" data-io-theme="${effectiveIoTheme}">
        <div class="or-deck-topbar">
          <div class="or-top-left">
            ${hs2UnavDarkHtml}
            <span class="or-code-pill is-io-brand-pill">HS2</span>
            <div class="or-top-title-wrap">
              <span class="or-top-title">${esc(t("HS2: Structure of Health Systems & Models of Care", "HS2: Structure of Health Systems & Models of Care"))}</span>
              <span class="or-top-sub">จันทร์ 30 พ.ย. 2569 · 08.30 – 09.30 น. · ห้อง 2C2-03 · อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์</span>
            </div>
          </div>

          <div class="or-top-center" role="tablist">
            <button type="button" class="or-mode-btn${state.viewMode === "deck" ? " is-active" : ""}" data-hs2-vmode="deck">${SVG.slides} <span>Slide</span></button>
            <button type="button" class="or-mode-btn is-live-tab${state.viewMode === "quiz" ? " is-active" : ""}" data-hs2-vmode="quiz"><span class="or-live-tab-dot"></span><span>Live Quiz (${answeredCnt}/${QUIZ_ITEMS.length})</span></button>
            <button type="button" class="or-mode-btn${state.viewMode === "sorter" ? " is-active" : ""}" data-hs2-vmode="sorter">${SVG.grid} <span>Sorter</span></button>
            <button type="button" class="or-mode-btn${state.viewMode === "handout" ? " is-active" : ""}" data-hs2-vmode="handout">${SVG.handout} <span>Handout</span></button>
          </div>

          <div class="or-top-right">
            <div class="or-desktop-tools">
              <button type="button" class="or-tool-btn" id="hs2QrOpenBtn" title="แสดง QR ดาวน์โหลดไฟล์สไลด์ PDF"><span>📥 QR PDF</span></button>
              <button type="button" class="or-tool-btn${state.clickerStage ? " is-active-toggle" : ""}" id="hs2ClickerStageBtn" title="Keynote Clicker Stage (C/F5)">${SVG.clicker} <span>Clicker</span></button>
              <button type="button" class="or-tool-btn is-io-theme-toggle" id="hs2IoThemeBtn"><span>${isIoDark ? "🌙 Dark" : "☀️ Light"}</span></button>
              <button type="button" class="or-timer-pill${state.timerRunning && state.timerSeconds > 0 ? " is-running" : ""}${state.timerSeconds <= 0 ? " is-overtime" : ""}" id="hs2TimerBtn" data-hs2-timer-display title="คลิกเพื่อเริ่ม/หยุดนับถอยหลัง 1 ชั่วโมง (ดับเบิลคลิกเพื่อรีเซ็ต 60:00)">${formatTimer(state.timerSeconds)}</button>${state.timerSeconds !== SESSION_LIMIT_SEC ? `<button type="button" class="or-tool-btn" id="hs2TimerResetBtn" title="รีเซ็ตนาฬิกานับถอยหลังกลับเป็น 60:00" style="padding:0 7px">↺</button>` : ""}
              <button type="button" class="or-tool-btn${state.showNotes ? " is-active-toggle" : ""}" id="hs2ToggleNotesBtn">${SVG.notes} <span>${esc(notesLabel)}</span></button>
              <a class="or-tool-btn" href="${PPTX_HREF}" download="RACM303_2569_HS2_Slides.pptx">${SVG.download} <span>.pptx</span></a>
              <a class="or-tool-btn" href="${PDF_HREF}" download="RACM303_2569_HS2_Slides.pdf">${SVG.download} <span>PDF</span></a>
              <button type="button" class="or-tool-btn" id="hs2PrintBtn">${SVG.print}</button>
              <button type="button" class="or-tool-btn" id="hs2HelpBtn" title="คู่มือปุ่มลัด Clicker (?)">?</button>
            </div>

            <div class="or-tools-menu-wrap">
              <button type="button" class="or-tool-btn or-compact-more-btn${state.toolsMenuOpen ? " is-active-toggle" : ""}" id="hs2MoreToolsBtn">${SVG.more}</button>
              <div class="or-tools-popover" ${state.toolsMenuOpen ? "" : "hidden"}>
                <button type="button" class="or-pop-item" id="hs2PopQrBtn"><span>📥 แสดง QR ดาวน์โหลดสไลด์ PDF</span></button>
                <button type="button" class="or-pop-item" id="hs2PopTimerBtn"><span data-hs2-timer-display>${formatTimer(state.timerSeconds)}</span> <span>นับถอยหลัง 1 ชม. (เริ่ม/หยุด)</span></button>
                <button type="button" class="or-pop-item" id="hs2PopTimerResetBtn"><span>↺ รีเซ็ตเวลานับถอยหลัง (60:00)</span></button>
                <button type="button" class="or-pop-item" id="hs2PopClickerBtn">${SVG.clicker} <span>Keynote Clicker Stage (C/F5)</span></button>
                <button type="button" class="or-pop-item" id="hs2PopIoThemeBtn"><span>${isIoDark ? "☀️ โหมด Clean Light" : "🌙 โหมด Cinema Dark"}</span></button>
                <button type="button" class="or-pop-item${state.autoPlay ? " is-active" : ""}" id="hs2PopAutoPlayBtn">${state.autoPlay ? SVG.pause : SVG.play} <span>Auto-Play (P)</span></button>
                <button type="button" class="or-pop-item${state.showNotes ? " is-active" : ""}" id="hs2PopNotesBtn">${SVG.notes} <span>${esc(notesLabel)}</span></button>
                <a class="or-pop-item" href="${PPTX_HREF}" download="RACM303_2569_HS2_Slides.pptx">${SVG.download} <span>ดาวน์โหลด PowerPoint (.pptx)</span></a>
                <a class="or-pop-item" href="${PDF_HREF}" download="RACM303_2569_HS2_Slides.pdf">${SVG.download} <span>ดาวน์โหลดสไลด์ PDF</span></a>
                <button type="button" class="or-pop-item" id="hs2PopPrintBtn">${SVG.print} <span>สั่งพิมพ์ (Print)</span></button>
              </div>
            </div>

            <button type="button" class="or-tool-btn is-primary or-present-btn" id="hs2PresentBtn">${SVG.fullscreen} <span class="or-present-lbl">${esc(state.presentationMode ? t("ออกเต็มจอ", "Exit") : t("เต็มจอ", "Present"))}</span></button>
            <button type="button" class="or-tool-btn is-close" id="hs2CloseBtn" aria-label="ปิด">&times;</button>
          </div>
        </div>

        <div class="or-deck-viewport${state.viewMode !== "deck" && state.viewMode !== "quiz" ? " is-scrollable-mode" : ""}" id="hs2DeckViewport">${viewportHtml}</div>

        ${
          showNotesNow
            ? `<div class="or-notes-dock"><div style="min-width:0;flex:1"><div class="or-notes-kicker">${esc(cur.timeWindow)} · HS2 PRESENTER &amp; TEACHING GUIDE</div><p class="or-notes-text">${esc(cur.notes)}</p></div><button type="button" class="or-tool-btn or-laser-toggle${state.laserActive ? " is-active-toggle" : ""}" id="hs2LaserBtn">Laser (L)</button></div>`
            : ""
        }

        ${
          state.viewMode === "deck" || state.viewMode === "quiz"
            ? `
          <div class="or-deck-bottombar">
            <div class="or-nav-cluster">
              ${
                state.viewMode === "deck"
                  ? `<button type="button" class="or-tool-btn or-prevnext-btn" id="hs2PrevBtn" ${state.slideIdx === 0 && state.subStep === 0 ? "disabled" : ""}>&larr; <span class="or-nav-word">${esc(t("ก่อนหน้า", "Prev"))}</span></button><select class="or-slide-select" id="hs2SlideSelect">${SLIDES.map((s, i) => `<option value="${i}" ${i === state.slideIdx ? "selected" : ""}>${s.num}/${SLIDES.length} · ${esc(s.title)}</option>`).join("")}</select><button type="button" class="or-tool-btn is-primary or-prevnext-btn" id="hs2NextBtn" ${state.slideIdx === SLIDES.length - 1 && state.subStep >= ((cur.maxSubSteps || 1) - 1) ? "disabled" : ""}><span class="or-nav-word">${esc(t("ถัดไป", "Next"))}</span> &rarr;</button>`
                  : `<button type="button" class="or-tool-btn is-primary" id="hs2BackToSlidesBtn">&larr; กลับไปยังสไลด์ (${cur.num}/${SLIDES.length})</button>`
              }
            </div>
            <div class="or-zoom-sync-cluster">
              <span class="or-mini-chip">📖 เปิดอ่านอิสระ${cur.maxSubSteps ? ` · Step ${state.subStep + 1}/${cur.maxSubSteps}` : ""}</span>
              <div class="or-zoom-pill"><button type="button" class="or-zoom-btn" id="hs2ZoomOutBtn">&minus;</button><button type="button" class="or-zoom-lbl" id="hs2ZoomResetBtn" data-hs2-zoom-label>${zoomPct}%</button><button type="button" class="or-zoom-btn" id="hs2ZoomInBtn">&#43;</button></div>
            </div>
            ${state.viewMode === "deck" ? `<div class="or-filmstrip">${SLIDES.map((s, i) => `<button type="button" class="or-film-dot${i === state.slideIdx ? " is-active" : ""}${s.isLiveQuizSlide ? " is-quiz-dot" : ""}" data-hs2-jump="${i}" title="${s.num}. ${esc(s.title)}">${s.num}</button>`).join("")}</div>` : ""}
          </div>
        `
            : ""
        }
      </div>
      ${qrOverlayHtml}
      ${clickerGuideHtml}
      ${state.blackoutActive ? `<div class="st1-blackout-curtain">จอดำพักการบรรยาย HS2 (แตะหน้าจอหรือกดปุ่มใดก็ได้บน Clicker เพื่อกลับมาแสดงสไลด์ต่อ)</div>` : ""}
      ${state.jumpDigits ? `<div class="st1-jump-pill">ไปที่สไลด์: ${esc(state.jumpDigits)} (กด Enter)</div>` : ""}
    `;

    modal.querySelectorAll("[data-hs2-vmode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.viewMode = btn.dataset.hs2Vmode;
        state.toolsMenuOpen = false;
        state.zoomScale = 1;
        if (state.viewMode !== "deck") state.autoPlay = false;
        syncDeckUrlHash();
        renderModal();
      });
    });
    modal.querySelectorAll("[data-hs2-sfilter]").forEach((btn) => {
      btn.addEventListener("click", () => { state.sorterFilter = btn.dataset.hs2Sfilter; renderModal(); });
    });
    modal.querySelectorAll("[data-hs2-jump]").forEach((btn) => {
      btn.addEventListener("click", () => { state.autoPlay = false; state.toolsMenuOpen = false; state.viewMode = "deck"; goToSlide(Number(btn.dataset.hs2Jump) || 0, 0); });
    });
    modal.querySelectorAll("[data-hs2-vdo-tab]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const sid = btn.dataset.hs2VdoSid;
        const idx = Number(btn.dataset.hs2VdoTab) || 0;
        if (sid) state.vdoClipMap[sid] = idx;
        state.vdoAutoPaused = false;
        renderModal();
      });
    });
    modal.querySelectorAll("[data-hs2-vdo-play]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const sid = btn.dataset.hs2VdoPlay;
        if (!sid) return;
        state.vdoPlayingSlideId = state.vdoPlayingSlideId === sid ? null : sid;
        state.vdoAutoPaused = false;
        renderModal();
      });
    });
    modal.querySelectorAll("[data-hs2-vdo-replay]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.vdoAutoPaused = false;
        const ifr = modal.querySelector("iframe.hs2-vdo-iframe[data-start-sec]");
        if (ifr && ifr.contentWindow) {
          const st = Number(ifr.getAttribute("data-start-sec")) || 0;
          const en = Number(ifr.getAttribute("data-end-sec")) || 45;
          sendYtCommand(ifr, "seekTo", [st, true]);
          sendYtCommand(ifr, "playVideo", []);
          const badge = modal.querySelector("[data-hs2-vdo-status]");
          if (badge) badge.innerHTML = `<strong>▶ กำลังเล่นช่วง ${fmtMmSs(st)}–${fmtMmSs(en)}</strong> (จะหยุดพักอัตโนมัติที่ ${fmtMmSs(en)})`;
        } else {
          renderModal();
        }
      });
    });
    modal.querySelectorAll(".hs2-vdo-ext-link").forEach((lnk) => {
      lnk.addEventListener("click", (ev) => ev.stopPropagation());
    });
    modal.querySelectorAll("[data-hs2-substep]").forEach((btn) => {
      btn.addEventListener("click", (ev) => { ev.stopPropagation(); state.subStep = Math.max(0, Number(btn.dataset.hs2Substep) || 0); broadcastHostSlide(); renderModal(); });
    });
    modal.querySelectorAll("[data-hs2-act]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const act = btn.dataset.hs2Act;
        const api = getApi();
        if (act === "show-cover-hero") { state.coverPaneMode = "hero"; renderModal(); }
        else if (act === "show-cover-lobby") { state.coverPaneMode = "lobby"; renderModal(); }
        else if (act === "zoom-qr" || act === "zoom-pdf-qr") { state.qrZoomKind = "pdf"; state.qrZoomOpen = true; renderModal(); }
        else if (act === "zoom-web-qr") { state.qrZoomKind = "web"; state.qrZoomOpen = true; renderModal(); }
        else if (act === "start-slide-2") goToSlide(1, 0);
        else if (act === "jump-quiz") { state.viewMode = "quiz"; state.zoomScale = 1; renderModal(); }
        else if (act === "open-discussion") {
          closeDeck();
          if (api && api.openHsDiscussion) api.openHsDiscussion("HS2");
        } else if (act === "open-concise") {
          closeDeck();
          if (api && api.openTextbookDoc) api.openTextbookDoc("HS2-CONCISE");
          else if (api && api.switchTab) api.switchTab("textbooks");
        } else if (act === "open-selfquiz") {
          closeDeck();
          if (api && api.openSelfQuizForModule) api.openSelfQuizForModule("HS2", "qa");
          else if (api && api.switchTab) api.switchTab("practice");
        }
      });
    });

    modal.querySelectorAll("[data-hs2-qjump]").forEach((btn) => {
      btn.addEventListener("click", (ev) => { ev.stopPropagation(); state.quizIdx = Math.max(0, Math.min(QUIZ_ITEMS.length - 1, Number(btn.dataset.hs2Qjump) || 0)); broadcastHostSlide(); renderModal(); });
    });
    modal.querySelectorAll("[data-hs2-qpick]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const curQ = QUIZ_ITEMS[state.quizIdx];
        if (!curQ) return;
        const cIdx = Number(btn.dataset.hs2Qpick);
        state.quizAnswers[curQ.id] = cIdx;
        try { localStorage.setItem("racm303_hs2_deck_quiz_v1", JSON.stringify(state.quizAnswers)); } catch (_) {}
        broadcastStudentVote(curQ.id, cIdx);
        renderModal();
      });
    });
    modal.querySelectorAll("[data-hs2-qact]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const act = btn.dataset.hs2Qact, curQ = QUIZ_ITEMS[state.quizIdx];
        if (act === "toggle-reveal" && curQ) { state.facultyRevealMap[curQ.id] = !state.facultyRevealMap[curQ.id]; renderModal(); }
        else if (act === "reset-quiz") { state.quizAnswers = {}; state.facultyRevealMap = {}; state.quizIdx = 0; try { localStorage.removeItem("racm303_hs2_deck_quiz_v1"); } catch (_) {} renderModal(); }
        else if (act === "goto-final-slide") { state.viewMode = "deck"; goToSlide(SLIDES.length - 1, 0); }
      });
    });

    const qrBackdrop = document.getElementById("hs2QrZoomBackdrop");
    if (qrBackdrop) qrBackdrop.addEventListener("click", (ev) => { if (ev.target === qrBackdrop) { state.qrZoomOpen = false; renderModal(); } });
    const closeQrBtn = document.getElementById("hs2CloseQrZoomBtn");
    if (closeQrBtn) closeQrBtn.addEventListener("click", () => { state.qrZoomOpen = false; renderModal(); });
    ["hs2QrOpenBtn", "hs2PopQrBtn"].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener("click", () => { state.toolsMenuOpen = false; state.qrZoomOpen = true; renderModal(); }); });
    const cgBackdrop = document.getElementById("hs2ClickerGuideBackdrop");
    if (cgBackdrop) cgBackdrop.addEventListener("click", (ev) => { if (ev.target === cgBackdrop) { state.clickerGuideOpen = false; renderModal(); } });
    const closeCgBtn = document.getElementById("hs2CloseClickerGuideBtn");
    if (closeCgBtn) closeCgBtn.addEventListener("click", () => { state.clickerGuideOpen = false; renderModal(); });

    ["hs2ClickerStageBtn", "hs2PopClickerBtn"].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener("click", toggleClickerStage); });
    ["hs2IoThemeBtn", "hs2PopIoThemeBtn"].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener("click", toggleIoStageTheme); });
    const timerResetBtn = document.getElementById("hs2TimerResetBtn");
    if (timerResetBtn) timerResetBtn.addEventListener("click", resetTimer);
    const popTimerBtn = document.getElementById("hs2PopTimerBtn");
    if (popTimerBtn) popTimerBtn.addEventListener("click", () => { state.toolsMenuOpen = false; toggleTimer(); });
    const popTimerResetBtn = document.getElementById("hs2PopTimerResetBtn");
    if (popTimerResetBtn) popTimerResetBtn.addEventListener("click", () => { state.toolsMenuOpen = false; resetTimer(); });
    const tBtn = document.getElementById("hs2TimerBtn");
    if (tBtn) { tBtn.addEventListener("click", toggleTimer); tBtn.addEventListener("dblclick", (ev) => { ev.preventDefault(); resetTimer(); }); }
    const apBtn = document.getElementById("hs2PopAutoPlayBtn");
    if (apBtn) apBtn.addEventListener("click", toggleAutoPlay);
    ["hs2ToggleNotesBtn", "hs2PopNotesBtn"].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener("click", () => { state.showNotes = !state.showNotes; state.toolsMenuOpen = false; renderModal(); }); });
    ["hs2PrintBtn", "hs2PopPrintBtn"].forEach((id) => { const b = document.getElementById(id); if (b) b.addEventListener("click", printHandout); });
    const helpBtn = document.getElementById("hs2HelpBtn");
    if (helpBtn) helpBtn.addEventListener("click", () => { state.clickerGuideOpen = !state.clickerGuideOpen; renderModal(); });
    const moreBtn = document.getElementById("hs2MoreToolsBtn");
    if (moreBtn) moreBtn.addEventListener("click", (ev) => { ev.stopPropagation(); state.toolsMenuOpen = !state.toolsMenuOpen; renderModal(); });
    const laserBtn = document.getElementById("hs2LaserBtn");
    if (laserBtn) laserBtn.addEventListener("click", () => { state.laserActive = !state.laserActive; renderModal(); });
    const presentBtn = document.getElementById("hs2PresentBtn");
    if (presentBtn) presentBtn.addEventListener("click", togglePresentationMode);
    const closeBtn = document.getElementById("hs2CloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeDeck);
    const prevBtn = document.getElementById("hs2PrevBtn");
    if (prevBtn) prevBtn.addEventListener("click", () => { state.autoPlay = false; stepSlide(-1); });
    const nextBtn = document.getElementById("hs2NextBtn");
    if (nextBtn) nextBtn.addEventListener("click", () => { state.autoPlay = false; stepSlide(1); });
    const sel = document.getElementById("hs2SlideSelect");
    if (sel) sel.addEventListener("change", () => { state.autoPlay = false; goToSlide(Number(sel.value) || 0, 0); });
    const backToSlidesBtn = document.getElementById("hs2BackToSlidesBtn");
    if (backToSlidesBtn) backToSlidesBtn.addEventListener("click", () => { state.viewMode = "deck"; state.zoomScale = 1; renderModal(); });
    const zoomOutBtn = document.getElementById("hs2ZoomOutBtn");
    if (zoomOutBtn) zoomOutBtn.addEventListener("click", () => setZoomScale((state.zoomScale || 1) - 0.25));
    const zoomInBtn = document.getElementById("hs2ZoomInBtn");
    if (zoomInBtn) zoomInBtn.addEventListener("click", () => setZoomScale((state.zoomScale || 1) + 0.25));
    const zoomResetBtn = document.getElementById("hs2ZoomResetBtn");
    if (zoomResetBtn) zoomResetBtn.addEventListener("click", () => setZoomScale(1));
    const followBtn = document.getElementById("hs2FollowLiveBtn");
    if (followBtn) followBtn.addEventListener("click", () => { state.followHost = !state.followHost; renderModal(); });

    fitAllVisibleCanvases();
    applyZoomToCurrentSlide(1);
    wireImageLoadRefit(modal);
    wireActiveVdoAutoPause(modal);
    wireLaserIfActive(modal);
    if (cur.isCover) animateCoverKpis(modal);
    scheduleAutoPlayTick();
  }

  function openDeck(initialSlideIdx, opts) {
    preloadAllHs2Images();
    ensureMqttConnected();
    const o = opts || {};
    state.isOpen = true; state.toolsMenuOpen = false; state.qrZoomOpen = false;
    if (typeof initialSlideIdx === "number" && !Number.isNaN(initialSlideIdx)) {
      state.slideIdx = Math.max(0, Math.min(SLIDES.length - 1, initialSlideIdx));
      state.subStep = typeof o.subStep === "number" ? o.subStep : 0;
    }
    state.viewMode = o.viewMode || "deck";
    if (o.coverPaneMode) state.coverPaneMode = o.coverPaneMode;
    if (o.presentationMode) state.presentationMode = true;
    broadcastHostSlide();
    syncDeckUrlHash();
    renderModal();
    if (o.presentationMode) {
      const modal = ensureModalElement();
      if (modal.requestFullscreen) modal.requestFullscreen().catch(() => {});
    }
  }

  function closeDeck() {
    state.isOpen = false; state.autoPlay = false;
    state.toolsMenuOpen = false; state.qrZoomOpen = false; state.clickerStage = false; state.blackoutActive = false;
    clearAutoPlayTimer();
    clearVdoPingTimer();
    document.body.classList.remove("hs2-deck-open");
    if (state.presentationMode) {
      state.presentationMode = false;
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    }
    const modal = document.getElementById("hs2DeckModal");
    if (modal) {
      modal.hidden = true;
      modal.classList.remove("is-presentation-mode", "is-clicker-stage", "is-hud-idle");
      modal.innerHTML = "";
    }
    const h = (window.location.hash || "").replace(/^#/, "").toLowerCase();
    if (h === "hs2" || h.startsWith("hs2-")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  window.RACM_HS2_DECK = {
    open: openDeck,
    close: closeDeck,
    goToSlide,
    goToSlideById,
    stepSlide,
    fitAllVisibleCanvases,
    mountWidescreenPdfPrintDOM,
    getSlides: () => SLIDES,
    getQuizItems: () => QUIZ_ITEMS,
    pptxHref: PPTX_HREF,
    pdfHref: PDF_HREF
  };

  function checkUrlAutoOpen() {
    const params = new URLSearchParams(window.location.search);
    const route = resolveHs2HashRoute(window.location.hash);
    const slideParam = params.get("slide") ? Math.max(0, Math.min(SLIDES.length - 1, (parseInt(params.get("slide"), 10) || 1) - 1)) : null;
    if (params.get("page") === "hs2-slides" || params.get("hs2_print") === "1" || route) {
      const targetIdx = slideParam !== null ? slideParam : route ? route.idx : 0;
      const targetMode = params.get("hs2_print") === "1" ? "handout" : route ? route.viewMode : "deck";
      if (state.isOpen) {
        state.viewMode = targetMode;
        if (state.slideIdx !== targetIdx) goToSlide(targetIdx, 0);
        else renderModal();
        return;
      }
      setTimeout(() => {
        openDeck(targetIdx, { viewMode: targetMode });
      }, 40);
    }
  }

  window.addEventListener("hashchange", checkUrlAutoOpen);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", checkUrlAutoOpen);
  } else {
    checkUrlAutoOpen();
  }
})();
