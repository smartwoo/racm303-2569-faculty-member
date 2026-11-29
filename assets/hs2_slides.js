/* ==========================================================================
   RACM 303 (2569) — HS2: Structure of Health Systems & Models of Care
   30-Slide Interactive 16:9 Apple-Keynote / Google I/O Widescreen Master Deck
   Author & Lecturer: อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์
   Session: วันจันทร์ที่ 30 พฤศจิกายน 2569 · 08.30 – 09.30 น. · ห้อง 2C2-03
   ========================================================================== */
(function () {
  "use strict";

  const ROLE = window.PORTAL_ROLE === "faculty" ? "faculty" : "student";
  const ASSET_VER = "20261129hs2knobs1";
  const PPTX_HREF = `exports/pptx/RACM303_2569_HS2_Slides.pptx?v=${ASSET_VER}`;
  const PDF_HREF = `exports/pdf/RACM303_2569_HS2_Slides.pdf?v=${ASSET_VER}`;
  const IMG_BASE = "assets/images";
  const AUTOPLAY_MS = 9500;
  const SESSION_LIMIT_SEC = 60 * 60; // 60-minute lecture (08.30 - 09.30)

  const PROD_STUDENT_DECK_URL = "https://smartwoo.github.io/racm303-2569-student/#hs2";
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
    timerSeconds: 0,
    timerInterval: null,
    followHost: ROLE === "student",
    quizIdx: 0,
    quizAnswers: loadSavedQuizAnswers(),
    facultyRevealMap: {},
    liveVoteMap: {}, // { [qId]: { [clientId]: choiceIdx } } — strictly choice index only, never answer keys
    mqttConnected: false,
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

  /* ---------- Cross-Tab & Live Classroom MQTT WSS Sync (Zero Answer Keys Transmitted) ---------- */
  let bcChannel = null;
  let mqttClient = null;

  function handleIncomingSyncMsg(msg) {
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "hs2_host_state" && ROLE === "student" && state.isOpen && state.followHost) {
      let changed = false;
      if (state.viewMode === "deck") {
        const nextIdx = Math.max(0, Math.min(SLIDES.length - 1, Number(msg.slideIdx) || 0));
        const nextStep = Math.max(0, Number(msg.subStep) || 0);
        if (nextIdx !== state.slideIdx || nextStep !== state.subStep) {
          state.slideIdx = nextIdx;
          state.subStep = nextStep;
          state.zoomScale = 1;
          changed = true;
        }
      }
      if (typeof msg.quizIdx === "number" && msg.quizIdx !== state.quizIdx) {
        state.quizIdx = Math.max(0, Math.min(QUIZ_ITEMS.length - 1, msg.quizIdx));
        changed = true;
      }
      if (changed) renderModal();
    } else if (msg.type === "hs2_student_vote" && msg.qId && typeof msg.choiceIdx === "number" && msg.cid) {
      if (!state.liveVoteMap[msg.qId]) state.liveVoteMap[msg.qId] = {};
      state.liveVoteMap[msg.qId][msg.cid] = msg.choiceIdx;
      if (state.isOpen && (state.viewMode === "quiz" || (SLIDES[state.slideIdx] && SLIDES[state.slideIdx].isLiveQuizSlide))) {
        renderModal();
      }
    }
  }

  try {
    if (typeof BroadcastChannel !== "undefined") {
      bcChannel = new BroadcastChannel(SYNC_BC_NAME);
      bcChannel.onmessage = (ev) => handleIncomingSyncMsg(ev && ev.data);
    }
  } catch (_) {}

  function ensureMqttConnected() {
    if (mqttClient || typeof window.mqtt === "undefined") return;
    try {
      mqttClient = window.mqtt.connect(MQTT_BROKERS[0], {
        clientId: "racm303_" + CLIENT_ID,
        clean: true,
        reconnectPeriod: 4000,
        connectTimeout: 5000
      });
      mqttClient.on("connect", () => {
        state.mqttConnected = true;
        try {
          mqttClient.subscribe(MQTT_TOPIC + "/#", { qos: 0 });
        } catch (_) {}
      });
      mqttClient.on("message", (_topic, payload) => {
        try {
          handleIncomingSyncMsg(JSON.parse(payload.toString()));
        } catch (_) {}
      });
    } catch (_) {}
  }

  function publishSyncPayload(subTopic, payload, retainFlag) {
    try {
      if (bcChannel) bcChannel.postMessage(payload);
    } catch (_) {}
    try {
      if (mqttClient && state.mqttConnected) {
        mqttClient.publish(`${MQTT_TOPIC}/${subTopic}`, JSON.stringify(payload), { qos: 0, retain: Boolean(retainFlag) });
      }
    } catch (_) {}
  }

  function broadcastHostSlide() {
    if (ROLE !== "faculty") return;
    publishSyncPayload(
      "host",
      {
        type: "hs2_host_state",
        slideIdx: state.slideIdx,
        subStep: state.subStep,
        quizIdx: state.quizIdx,
        ts: Date.now()
      },
      true
    );
  }

  function broadcastStudentVote(qId, choiceIdx) {
    if (!state.liveVoteMap[qId]) state.liveVoteMap[qId] = {};
    state.liveVoteMap[qId][CLIENT_ID] = choiceIdx;
    publishSyncPayload("votes", { type: "hs2_student_vote", qId, choiceIdx, cid: CLIENT_ID, ts: Date.now() }, false);
  }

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
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  const preloadedSet = new Set();
  function preloadAllHs2Images() {
    const files = [
      "hs2/hs2_s01_hero.jpg",
      "hs2/hs2_nb_what_is_system_cipo.jpg",
      "hs2/hs2_nb_boundaries.jpg",
      "hs2-concise-fig01.jpg",
      "hs2/hs2_nb_physician_roles.jpg",
      "hs2/hs2_nb_fw_evolution_timeline.jpg",
      "hs2_fw_whr2000_functions_objectives.jpg",
      "hs2/hs2_nb_control_knobs_2004.jpg",
      "hs2-concise-fig03.jpg",
      "hs2/hs2_nb_cas_6bb.jpg",
      "hs2-concise-fig04.jpg",
      "hs2-concise-fig02.jpg",
      "hs2/hs2_nb_che_eqesarr.jpg",
      "hs2/hs2_nb_ownership_sap2568.jpg",
      "hs2-concise-fig05.jpg",
      "hs2/hs2_nb_6w_engine.jpg",
      "hs2-concise-fig06.jpg",
      "hs2_acute_care_framework_nanobanana.png",
      "hs2-concise-fig07.jpg",
      "hs2-concise-fig08.jpg",
      "hs2-concise-fig09.jpg",
      "hs2-concise-fig10.jpg",
      "hs2-concise-fig11.jpg",
      "hs2-concise-fig12.jpg",
      "hs2-concise-fig13.jpg",
      "hs2-concise-fig14.jpg",
      "hs2/hs2_nb_ltc_vs_palliative.jpg",
      "hs2/hs2_nb_master_7models_6w.jpg",
      "hs2-concise-fig15.jpg"
    ];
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
      id: "hs2_q1",
      kicker: "ข้อ 1 / 7 · ขอบเขตระบบสุขภาพ (WHO Primary Intent vs. พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550)",
      stem: "ร้านอาหารเอกชนปรับสูตรลดโซเดียมเพื่อเพิ่มยอดขายในกลุ่มคนรักสุขภาพโดยมีเป้าหมายหลักคือกำไรทางธุรกิจ ข้อใดจำแนกกิจกรรมนี้ได้ถูกต้องที่สุด?",
      choices: [
        "อยู่ในระบบบริการสุขภาพโดยตรงทั้งตามนิยามของ WHO และกฎหมายไทย",
        "อยู่บริเวณขอบก้ำกึ่ง/นอกระบบสุขภาพตามเกณฑ์เจตนาหลัก (Primary Intent) ของ WHO แต่อยู่ในระบบสุขภาพอย่างชัดเจนตามมาตรา 3 แห่ง พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550",
        "อยู่ในระบบสุขภาพตามเกณฑ์ WHO แต่อยู่นอกขอบเขตของ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550",
        "ไม่เกี่ยวข้องกับระบบสุขภาพและไม่จัดเป็นปัจจัยกำหนดสุขภาพในทุกกรอบแนวคิด"
      ],
      correctIdx: 1,
      explain: "WHO ใช้เกณฑ์ ‘เจตนาหลักเพื่อสุขภาพ (Primary Intent)’ กิจกรรมเพื่อการค้าจึงอยู่ขอบก้ำกึ่ง/ต้องใช้ Intersectoral Action ขณะที่ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3 นิยามเป็น ‘ระบบความสัมพันธ์ทั้งมวลที่เกี่ยวข้องกับสุขภาพ’ จึงนับรวมอย่างชัดเจน"
    },
    {
      id: "hs2_q2",
      kicker: "ข้อ 2 / 7 · พัฒนาการกรอบระบบสุขภาพ & Five Control Knobs (Roberts, Hsiao et al., 2004)",
      stem: "ตามกรอบ ‘ปุ่มปรับนโยบาย 5 ด้าน (Five Control Knobs)’ ของ Roberts, Hsiao และคณะ (2004) เมื่อรัฐปรับวิธีจ่ายเงินแก่หน่วยบริการ (Payment) เช่น ใช้เหมาจ่ายรายหัว (Capitation) และ DRG การเปลี่ยนแปลงดังกล่าวต้องส่งผลผ่าน ‘ตัววัดสมรรถนะระยะกลาง (Intermediate Performance Measures)’ ข้อใดก่อนจึงจะบรรลุเป้าหมายสูงสุดของระบบสุขภาพ?",
      choices: [
        "จำนวนอาคารโรงพยาบาล จำนวนเตียง และจำนวนเครื่องมือแพทย์ราคาแพง",
        "ประสิทธิภาพ (Efficiency) คุณภาพบริการ (Quality) และการเข้าถึงบริการอย่างเป็นธรรม (Access)",
        "อัตราตายของทารกแรกเกิดและอายุคาดเฉลี่ยของประชากรโดยตรงทันทีโดยไม่ผ่านกลไกบริการ",
        "การโฆษณาประชาสัมพันธ์ของสถานพยาบาลเอกชนเพียงด้านเดียว"
      ],
      correctIdx: 1,
      explain: "กรอบ Control Knobs (Roberts, Hsiao et al., 2004) ชี้ว่าปุ่มปรับนโยบายทั้ง 5 ด้าน (Financing, Payment, Organization, Regulation, Behavior) ไม่สามารถกระโดดไปเปลี่ยนเป้าหมายสูงสุด (Health Status, Citizen Satisfaction, Financial Risk Protection) ได้โดยตรง แต่ต้องขับเคลื่อนผ่านตัววัดสมรรถนะระยะกลาง 3 ด้าน คือ Efficiency, Quality และ Access เสียก่อน"
    },
    {
      id: "hs2_q3",
      kicker: "ข้อ 3 / 7 · เป้าหมาย Quintuple Aim & การคุ้มครองความเสี่ยงทางการเงินของครัวเรือน",
      stem: "โรงพยาบาลแห่งหนึ่งประหยัดงบประมาณตนเองได้ร้อยละ 15 โดยตัดรายการยาโรคเรื้อรังบางตัวออกแล้วให้ผู้ป่วยไปซื้อเองที่ร้านยาข้างนอก ข้อใดวิเคราะห์ผลเชิงระบบได้แม่นยำที่สุด?",
      choices: [
        "บรรลุทั้งเป้าหมาย ‘ดูคุ้ม’ ของโรงพยาบาลและการคุ้มครองความเสี่ยงทางการเงินของประชาชนไปพร้อมกัน",
        "ต้นทุนของโรงพยาบาลลดลงจริง แต่ทำลายเป้าหมายการคุ้มครองความเสี่ยงทางการเงินของครัวเรือน เพิ่มรายจ่ายควักกระเป๋า (OOP) และเสี่ยงเกิด CHE ≥ 40% ในกลุ่มเปราะบาง",
        "เพิ่มความพึงพอใจและความเป็นธรรมทางสุขภาพตามกรอบ Quintuple Aim โดยไม่มีผลข้างเคียง",
        "เป็นตัวอย่างของการประเมินเทคโนโลยีด้านสุขภาพ (HTA) ตามมาตรฐานสากล"
      ],
      correctIdx: 1,
      explain: "ต้องแยก ‘ต้นทุนของโรงพยาบาล’ ออกจาก ‘การคุ้มครองความเสี่ยงทางการเงินของครัวเรือน’ — การผลักภาระค่ายาเป็น OOP เสี่ยงผลักครัวเรือนเกิด Catastrophic Health Expenditure (CHE ≥ 40% ของความสามารถในการจ่าย) และบั่นทอน Health Equity ใน Quintuple Aim"
    },
    {
      id: "hs2_q4",
      kicker: "ข้อ 4 / 7 · การวินิจฉัยคอขวดด้วย 6 Building Blocks ภายใต้ระบบซับซ้อน (CAS) & M&E",
      stem: "เมื่อเกิดปัญหายาเบาหวานขาดคราวที่ รพ.สต. จนผู้ป่วยไปซื้อยาเองและทำให้ยอดเบิกใช้ยาในระบบดูลดลง ข้อใดสะท้อนการแก้ปัญหาและติดตามผลตามกรอบ 6BB + CAS + Results Chain ได้ถูกต้อง?",
      choices: [
        "ตำหนิเจ้าหน้าที่จ่ายยาหน้างานเพียงจุดเดียว แล้วรอวัดผลจากอัตราตายด้วยโรคหัวใจและหลอดเลือดในอีก 1 เดือนข้างหน้า",
        "ยกเลิกการเก็บค่าบริการทุกชนิดทันทีโดยไม่ต้องปรับระบบคลังยาหรือการชดเชยงบประมาณ",
        "เชื่อมทะเบียนผู้ป่วยจริง (HIS) กับคลังยาและงบแม่ข่ายเพื่อตัดวงจรสะท้อนกลับ พร้อมวัด Input/Output ระยะสั้น (ความพร้อมยา 1 เดือน) คู่กับ Outcome ระยะกลาง (ความครอบคลุม/คุม HbA1c 1 ปี)",
        "ให้ผู้ป่วยเบาหวานอาการคงที่ทุกรายย้ายไปรับยาที่ห้องฉุกเฉินของโรงพยาบาลศูนย์แทน"
      ],
      correctIdx: 2,
      explain: "ปัญหาที่จุดจัดบริการมักเกิดจากองค์ประกอบต้นน้ำและวงจรป้อนกลับใน CAS (ยอดเบิกเทียมลด → คลังจัดสรรยาลดลงอีก) จึงต้องแก้เชื่อม HIS–คลังยา–การคลัง และจับคู่ตัวชี้วัดตามกรอบเวลาใน Results Chain 4 ขั้น"
    },
    {
      id: "hs2_q5",
      kicker: "ข้อ 5 / 7 · ระดับบริการ รหัส SAP พ.ศ. 2568 และคลินิกผู้ป่วยนอก vs. การดูแลปฐมภูมิ",
      stem: "ข้อใดกล่าวถูกต้องเกี่ยวกับการจำแนกระดับหน่วยบริการและบทบาทของการดูแลปฐมภูมิในประเทศไทย?",
      choices: [
        "คลินิกผู้ป่วยนอกเฉพาะทางโรคหัวใจในโรงพยาบาลศูนย์ จัดเป็นทั้งบริการผู้ป่วยนอก (Ambulatory Care) และการดูแลปฐมภูมิ (Primary Care)",
        "คลินิกเฉพาะทางใน รพ.ศูนย์ จัดเป็น Ambulatory Care (เพราะไม่ค้างคืน) แต่ไม่ใช่ Primary Care (ซึ่งนิยามด้วยหน้าที่ 4Cs) และในระบบ SAP พ.ศ. 2568 รหัส S หมายถึง รพ.ชุมชน ส่วน A หมายถึง รพ.ทั่วไป",
        "รพ.สต. ที่ถ่ายโอนไปสังกัด อบจ. เปลี่ยนสภาพเป็นหน่วยบริการเอกชนที่แสวงหากำไรทั้งหมด",
        "หน่วยบริการจำแนกประเภทตามแหล่งเงินกองทุนที่จ่ายค่ารักษา ไม่ใช่ตามความเป็นเจ้าของ"
      ],
      correctIdx: 1,
      explain: "Ambulatory Care นิยามด้วยรูปแบบบริการไม่ค้างคืน ขณะที่ Primary Care นิยามด้วยหน้าที่ 4 ประการของ Starfield (First-contact, Continuity, Comprehensiveness, Coordination) และต้องระวังรหัส SAP 2568 ที่สลับ S = รพ.ชุมชน, A = รพ.ทั่วไป, P = รพ.ศูนย์"
    },
    {
      id: "hs2_q6",
      kicker: "ข้อ 6 / 7 · เกณฑ์ตัดสินเลือกรูปแบบการดูแล (กับดักสัญญาณชีพแรกรับปกติ)",
      stem: "ผู้ป่วยโรคจิตเวชกำเริบเฉียบพลัน มีภาวะละเลยการดูแลตนเองอย่างรุนแรง (ไม่ดื่มน้ำและไม่รับประทานอาหารติดต่อกันหลายวัน) ญาติดูแลที่บ้านไม่ไหว แต่ตรวจสัญญาณชีพแรกรับยังอยู่ในเกณฑ์ปกติ ควรจัดบริการในรูปแบบใดเป็นอันดับแรก?",
      choices: [
        "การดูแลผู้ป่วยนอก (Ambulatory Care) นัดติดตามอีก 2 สัปดาห์ เพราะสัญญาณชีพแรกรับยังปกติ",
        "การดูแลระยะยาว (Long-Term Care) ที่บ้านทันทีโดยไม่ต้องรับไว้รักษาในโรงพยาบาล",
        "การดูแลระยะเฉียบพลันแบบผู้ป่วยใน (Inpatient Acute Care) เพื่อเฝ้าระวังใกล้ชิด 24 ชม. และทำให้ภาวะวิกฤตสงบ เพราะมีความเสี่ยงอันตรายรุนแรงเกินขีดความสามารถของบ้าน",
        "หน่วยศัลยกรรมวันเดียวกลับ (One Day Surgery: ODS)"
      ],
      correctIdx: 2,
      explain: "ระวังกับดัก ‘สัญญาณชีพปกติ’! การคัดเข้า Inpatient Acute Care ไม่ได้ดูเฉพาะค่า Vital Signs ณ จุดคัดกรอง แต่ดูความรุนแรงของรอบโรคที่กำเริบ ภาวะละเลยตนเองรุนแรง (Severe self-neglect) และความเสี่ยงอันตรายที่เกินขีดความสามารถของครอบครัว"
    },
    {
      id: "hs2_q7",
      kicker: "ข้อ 7 / 7 · ความสอดคล้องของกรอบ 6W ตลอดความต่อเนื่องของการดูแล (IMC · CCM · LTC · Palliative)",
      stem: "ข้อใดจับคู่หลักการสำคัญของรูปแบบการดูแลตามกรอบ 6W ได้สอดคล้องถูกต้องที่สุด?",
      choices: [
        "Reablement ในระยะกลาง (IMC) เน้นให้บุคลากรทำกิจวัตรแทนผู้ป่วยทุกอย่างเพื่อความรวดเร็วใน 6 เดือนแรก",
        "การดูแลโรคเรื้อรังตามต้นแบบ CCM เปลี่ยนระบบตั้งรับเป็นเชิงรุก โดยทีมสหวิชาชีพทำงานแบบหุ้นส่วนหนุนผู้ป่วยเป็น ‘นักบิน’ และการดูแลประคับประคองเริ่มบรรเทา SHS 4 มิติตั้งแต่วันวินิจฉัยควบคู่การทำ ACP ตามมาตรา 12",
        "การดูแลแบบประคับประคองควรเริ่มเฉพาะเมื่อแพทย์พยากรณ์แม่นยำว่าผู้ป่วยจะเสียชีวิตภายใน 6 เดือนเท่านั้น",
        "การดูแลระยะยาว (LTC) มุ่งรักษาโรคเฉียบพลันใน ICU ให้หายขาดภายในไม่กี่วัน"
      ],
      correctIdx: 1,
      explain: "ตามกรอบ 6W: Reablement ต้อง ‘สังเกตและชี้แนะให้ผู้ป่วยลงมือทำเอง’ ไม่ทำแทนทั้งหมด; CCM หนุนผู้ป่วยเป็นนักบินร่วมกับทีมเชิงรุก; และ Palliative Care ใช้ความทุกข์ทรมาน (SHS 4 มิติ) เป็นเกณฑ์เริ่มตั้งแต่วันวินิจฉัย ช่วยเพิ่มทั้งคุณภาพชีวิตและอายุรอดชีวิต (Temel, 2010)"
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

  /* ---------- Complete 30-Slide Master Deck (60-Min Lecture · 08.30–09.30 น.) ---------- */
  const SLIDES = [
    {
      id: "hs2-s01-cover",
      num: "01",
      section: "intro",
      sectionLabel: "Opening",
      actClass: "",
      actLabel: "OPENING · 4-ACT LECTURE",
      timeWindow: "08.30 – 08.32 น. (2 นาที)",
      kicker: "RACM 303 · LECTURE HS2 · ACADEMIC YEAR 2569",
      title: "Structure of Health Systems & Models of Care",
      keyMessageHtml:
        "ไล่เรียงตั้งแต่ <strong>ระบบและพัฒนาการของกรอบแนวคิดระบบสุขภาพ (SPO &rarr; WHR 2000 &rarr; Control Knobs &rarr; 6BB &amp; CAS)</strong> สู่ <strong>การออกแบบรูปแบบการดูแลทั้ง 7 รูปแบบตามกรอบ 6W</strong> โดยมีบริการปฐมภูมิเป็นศูนย์กลางประสานงาน",
      notes:
        "สไลด์เปิดคาบบรรยาย HS2 วันจันทร์ที่ 30 พฤศจิกายน 2569 เวลา 08.30–09.30 น. ณ ห้อง 2C2-03 อาคารพรีคลินิก (CNMI) แสดงวัตถุประสงค์การเรียนรู้ทั้ง 6 ข้อที่สอดคล้องแบบ 1 ต่อ 1 กับ Table Specification (Spec 1–6) และคาบอภิปรายกลุ่มย่อย (09.40–12.00 น. ห้องย่อย 1–6 ทั้ง 3 กรณีศึกษา)",
      isCover: true
    },
    {
      id: "hs2-s02-what-is-system-cipo",
      num: "02",
      section: "intro",
      sectionLabel: "Opening & CIPO",
      actClass: "",
      actLabel: "SYSTEMS · WHAT IS A SYSTEM? (CIPO)",
      timeWindow: "08.32 – 08.34 น. (2 นาที)",
      title: "ระบบคืออะไร? (What is a System?) — ตัวแบบ CIPO (Context · Input · Process · Output) และการเชื่อมโยงสู่ระบบสุขภาพ",
      thaiSummaryHtml:
        "<strong>What is a System? &amp; ตัวแบบ CIPO:</strong> <code>Context</code> &rarr; [ <code>Input (What)</code> &rarr; <code>Process / Care Model (How)</code> &rarr; <code>Output (Why)</code> ] ภายใน <code>Boundary</code>",
      fwImg: "hs2/hs2_nb_what_is_system_cipo.jpg",
      notes:
        "เริ่มปูรากฐานความคิดเชิงระบบก่อนเข้าสู่เนื้อหาระบบสุขภาพ (von Bertalanffy, 1968; Scheerens & Bosker, 1997): (1) ระบบคือองค์ประกอบย่อยที่สัมพันธ์และทำหน้าที่ร่วมกันภายใน 'เส้นแบ่งขอบเขตระบบ (System Boundary = เกณฑ์จำแนกใน–นอกระบบ)' เพื่อบรรลุเป้าหมายร่วมและมีวงจรป้อนกลับ (Feedback) — อวัยวะที่วางแยกกันบนโต๊ะผ่าตัดจึงไม่นับเป็นระบบ; (2) ตัวแบบ CIPO ชี้ว่า Context (บริบทแวดล้อมและ SDH) ห่อหุ้มการทำงานของ Input (ปัจจัยนำเข้า = โครงสร้าง/Anatomy = WHAT) -> Process (กระบวนการร้อยเรียง/หน้าที่และ Models of Care/Physiology = HOW) -> Output (เป้าหมายร่วม = WHY); (3) อุปมาการปรุงอาหาร (ยำไข่ดาว vs ข้าวผัด): แม้มีวัตถุดิบ (Input: ไข่ หมูสับ กระทะ หรือทีมแพทย์และยาชุดเดียวกัน) แต่หากโจทย์ความต้องการของผู้ป่วยและบริบทครอบครัวต่างกัน ย่อมต้องออกแบบ 'วิธีการปรุง (Process = 7 Models of Care)' ให้ต่างกัน"
    },
    {
      id: "hs2-s03-boundaries",
      num: "03",
      section: "act1",
      sectionLabel: "Act I · Scope & SDH",
      actClass: "is-act-1",
      actLabel: "ACT I · LO 1 · SPEC 1",
      timeWindow: "08.34 – 08.36 น. (2 นาที)",
      title: "โครงสร้าง × หน้าที่ในระบบ CAS และเกณฑ์ขีดเส้นขอบเขตระบบสุขภาพ (WHO Primary Intent vs Intersectoral Action vs พ.ร.บ. 2550 ม.3)",
      thaiSummaryHtml:
        "<strong>โครงสร้าง × หน้าที่ &amp; ขอบเขตระบบสุขภาพ:</strong> เกณฑ์ <strong>WHO Primary Intent</strong> เทียบ <strong>Intersectoral Action</strong> และ <strong>พ.ร.บ. 2550 ม.3</strong>",
      fwImg: "hs2/hs2_nb_boundaries.jpg",
      notes:
        "ตอบ LO 1 (Spec 1): ต่อยอดจากเส้นแบ่ง System Boundary ใน CIPO มาขีดเส้นของระบบสุขภาพ 3 วงซ้อนทับ: ระบบบริการสุขภาพเป็นวงในสุด < ระบบสุขภาพตามเกณฑ์เจตนาหลักเพื่อสุขภาพของ WHO (Primary Intent — นับรวมมารดาดูแลบุตรป่วยที่บ้านและมาตรการหมวกนิรภัย แต่ไม่นับการศึกษาทั่วไปซึ่งต้องใช้ Intersectoral Action) < ระบบสุขภาพตาม พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3 ที่กว้างที่สุดเพราะนับรวมทุกความสัมพันธ์ที่กระทบสุขภาพ 4 มิติ แม้เจตนาหลักเป็นเชิงพาณิชย์ เช่น ร้านอาหารปรับสูตรลดโซเดียมเพื่อเพิ่มยอดขาย"
    },
    {
      id: "hs2-s04-sdh-bidirectional",
      num: "04",
      section: "act1",
      sectionLabel: "Act I · Scope & SDH",
      actClass: "is-act-1",
      actLabel: "ACT I · LO 2 · SPEC 2",
      timeWindow: "08.36 – 08.38 น. (2 นาที)",
      title: "ระบบบริการสุขภาพภายในระบบสุขภาพ และปฏิสัมพันธ์สองทิศทางกับปัจจัยกำหนดสุขภาพทางสังคม (SDH)",
      thaiSummaryHtml:
        "<strong>ระบบบริการสุขภาพภายในระบบสุขภาพ &amp; SDH:</strong> ปฏิสัมพันธ์สองทิศทาง (ลดความเหลื่อมล้ำผลลัพธ์ <code>+</code> vs ย้อนซ้ำเติมความยากจนด้วย OOP <code>&minus;</code>)",
      fwImg: "hs2-concise-fig01.jpg",
      notes:
        "ตอบ LO 2 (Spec 2): ตามกรอบ CSDH (WHO, 2008; Solar & Irwin, 2010) ปัจจัยกำหนดสุขภาพทางสังคมกำหนดความเสี่ยงและโอกาสเข้าถึงบริการ ขณะเดียวกันระบบบริการสุขภาพเองก็ทำหน้าที่เป็น 'ปัจจัยกำหนดสุขภาพระดับตัวกลาง (Intermediary Determinant)' ที่มีอิทธิพลย้อนกลับ 2 ทาง: ด้านบวกช่วยบรรเทาความเหลื่อมล้ำของผลลัพธ์สุขภาพและคุ้มครองครัวเรือนไม่ให้ล้มละลายจากค่ารักษา แต่ด้านลบหากเรียกเก็บเงินหน้างาน (OOP) สูงหรือจัดบริการเลือกปฏิบัติ จะย้อนกลับไปผลักครัวเรือนให้ยากจนลง"
    },
    {
      id: "hs2-s05-services-physician-roles",
      num: "05",
      section: "act1",
      sectionLabel: "Act I · Scope & SDH",
      actClass: "is-act-1",
      actLabel: "ACT I · LO 2 · SPEC 2",
      timeWindow: "08.38 – 08.40 น. (2 นาที)",
      title: "บริการสุขภาพ 5 ประเภทตลอดช่วงชีวิต และบทบาทแพทย์ 3 มิติในระบบสุขภาพที่กว้างกว่าโรงพยาบาล",
      thaiSummaryHtml:
        "<strong>บริการสุขภาพ 5 ประเภทตลอดช่วงชีวิต &amp; บทบาทแพทย์ 3 มิติ:</strong> ผู้ให้บริการคลินิก · ผู้บริหารจัดการบริการ · ผู้สร้างเสริมสุขภาพและพิทักษ์สิทธิ์",
      fwImg: "hs2/hs2_nb_physician_roles.jpg",
      notes:
        "ชี้ให้เห็นว่าบริการสุขภาพครบวงจรตามเกณฑ์ UHC ของ WHO ไม่ได้หยุดที่การรักษาโรค (Treatment) แต่ครอบคลุม 5 ประเภทต่อเนื่องตลอดช่วงชีวิต ได้แก่ สร้างเสริมสุขภาพ ป้องกันโรค รักษาพยาบาล ฟื้นฟูสมรรถภาพ และดูแลประคับประคอง (Palliative Care) โดยแพทย์ทำหน้าที่ 3 บทบาทคู่ขนาน: (1) Clinician / Care Provider ให้การบริบาลคลินิกที่ปลอดภัยและยึดผู้ป่วยเป็นศูนย์กลาง, (2) Healthcare Manager ออกแบบกระบวนการทำงาน จัดสรรทรัพยากรจำกัด และนำทีมสหวิชาชีพ, และ (3) Health Promoter & Advocate ทำงานร่วมกับครอบครัว อสม. อปท. และภาคส่วนอื่นเพื่อแก้ปัจจัยกำหนดสุขภาพต้นน้ำ (SDH)"
    },
    {
      id: "hs2-s06-framework-evolution",
      num: "06",
      section: "act2",
      sectionLabel: "Act II · Framework Evolution & Knobs",
      actClass: "is-act-2",
      actLabel: "ACT II · EVOLUTION (1966–2022)",
      timeWindow: "08.40 – 08.42 น. (2 นาที)",
      title: "พัฒนาการของกรอบแนวคิดระบบสุขภาพ 6 ยุค (ค.ศ. 1966–2022): จาก Donabedian SPO สู่ WHR 2000 · Control Knobs · 6 Building Blocks และระบบซับซ้อน (CAS)",
      thaiSummaryHtml:
        "<strong>พัฒนาการกรอบแนวคิดระบบสุขภาพ (1966–2022):</strong> <code>SPO</code> &rarr; <code>WHR 2000</code> &rarr; <code>5 Control Knobs</code> &rarr; <code>6 Building Blocks</code> &rarr; <code>CAS</code> &rarr; <code>Quintuple Aim &amp; EQESaRR</code>",
      fwImg: "hs2/hs2_nb_fw_evolution_timeline.jpg",
      notes:
        "สไลด์แผนผังลำดับเวลาชี้ให้เห็นว่าทำไมกรอบแนวคิดระบบสุขภาพจึงพัฒนาอย่างต่อเนื่องเพื่ออุดช่องว่างของยุคก่อนหน้า: (1) 1966/1988 Donabedian SPO เชื่อมโครงสร้าง–กระบวนการ–ผลลัพธ์เชิงความน่าจะเป็นในคลินิก แต่ยังขาดกลไกการคลังและการคุ้มครองความเสี่ยงมหภาค; (2) 2000 WHO WHR 2000 (Murray & Frenk) แยกหน้าที่ 4 ด้านออกจากเป้าหมายคุณค่าในตัวเอง 3 ด้านทั้งค่าเฉลี่ยและความเป็นธรรม; (3) 2004 Five Control Knobs (Roberts, Hsiao et al.) เปลี่ยนจากกรอบพรรณนามาสู่ 'ปุ่มปรับนโยบาย 5 ด้าน' ที่ผู้กำหนดนโยบายหมุนปรับได้จริง; (4) 2007 WHO 6 Building Blocks แตกทรัพยากรออกเป็น 6 เสาหลักที่จับต้องได้สำหรับงาน HSS แต่มักถูกเข้าใจผิดเป็นกล่องแยกส่วน; (5) 2009–2012 Dynamic CAS (de Savigny & Adam; Atun) วางผู้คนไว้ตรงกลางและชี้วงจรป้อนกลับข้ามกล่องภายใต้บริบท 8 ด้าน; และ (6) 2018–2022 ยุคปัจจุบันเน้นปฐมภูมิเป็นศูนย์กลาง สุขภาวะบุคลากร ความเป็นธรรม (Quintuple Aim) และความยืดหยุ่นต่อวิกฤต (Resilience ใน EQESaRR)"
    },
    {
      id: "hs2-s07-whr2000-functions-goals",
      num: "07",
      section: "act2",
      sectionLabel: "Act II · Framework Evolution & Knobs",
      actClass: "is-act-2",
      actLabel: "ACT II · ERA 2 (2000) · WHR 2000",
      timeWindow: "08.42 – 08.44 น. (2 นาที)",
      title: "ยุค ค.ศ. 2000 — กรอบ WHO World Health Report 2000: แยกหน้าที่หลัก 4 ประการ ออกจากเป้าหมายคุณค่าในตัวเอง 3 ประการ",
      thaiSummaryHtml:
        "<strong>ค.ศ. 2000 · WHO WHR 2000:</strong> แยก <strong>หน้าที่หลัก 4 ประการ (กลไก)</strong> ออกจาก <strong>เป้าหมายคุณค่าในตัวเอง 3 ประการ (ผลลัพธ์ปลายทาง)</strong>",
      fwImg: "hs2_fw_whr2000_functions_objectives.jpg",
      bottomStripHtml: `
        <div class="hs2-fw-strip-pill"><strong>1. Good Health (สุขภาพดี):</strong> ยกระดับทั้งค่าเฉลี่ยสุขภาพประชากร (Level) และลดความเหลื่อมล้ำระหว่างกลุ่ม (Equity)</div>
        <div class="hs2-fw-strip-pill"><strong>2. Responsiveness (ตอบสนองความคาดหวังที่ชอบธรรม):</strong> เคารพศักดิ์ศรี ความลับ ความรวดเร็ว และเครือข่ายหนุนทางสังคม</div>
        <div class="hs2-fw-strip-pill"><strong>3. Fair Financial Contribution (ความเป็นธรรมทางการเงิน):</strong> จ่ายตามกำลังทรัพย์ รับบริการตามความจำเป็น ป้องกันวิกฤต <code>CHE</code></div>
      `,
      notes:
        "ตอบ LO 2 (Spec 2): ก้าวสำคัญของ WHR 2000 (Murray & Frenk, 2000) คือการไม่สับสนระหว่าง 'สิ่งที่ระบบทำ (4 Functions: Stewardship, Creating Resources, Financing [Revenue Collection -> Pooling -> Purchasing], Delivering Services)' กับ 'คุณค่าปลายทางที่ประชาชนได้รับ (3 Intrinsic Goals: Good Health, Responsiveness, Fair Financial Contribution)' โดยทุกเป้าหมายต้องวัดทั้งระดับค่าเฉลี่ย (Level) และการกระจายตัวที่เป็นธรรม (Distribution)"
    },
    {
      id: "hs2-s08-control-knobs",
      num: "08",
      section: "act2",
      sectionLabel: "Act II · Framework Evolution & Knobs",
      actClass: "is-act-2",
      actLabel: "ACT II · ERA 3 (2004) · CONTROL KNOBS",
      timeWindow: "08.44 – 08.47 น. (3 นาที)",
      title: "ยุค ค.ศ. 2004 — กรอบปุ่มปรับนโยบาย 5 ด้าน (Five Control Knobs Framework — Roberts, Hsiao, Berman, & Reich, 2004)",
      thaiSummaryHtml:
        "<strong>ค.ศ. 2004 · Five Control Knobs (Roberts &amp; Hsiao):</strong> หมุนปุ่มนโยบาย 5 ด้าน &rarr; ขับเคลื่อนสะพานกลาง <code>Efficiency · Quality · Access</code> &rarr; เป้าหมายสูงสุด 3 ด้าน",
      fwImg: "hs2/hs2_nb_control_knobs_2004.jpg",
      notes:
        "เจาะลึกกรอบ Harvard / World Bank 'Getting Health Reform Right' (Roberts, Hsiao, Berman, & Reich, 2004): ต่อยอดจาก WHR 2000 โดยระบุ 'ปุ่มปรับเชิงโครงสร้าง 5 ปุ่ม (5 Control Knobs)' ที่รัฐบาลและผู้บริหารหมุนปรับเพื่อปฏิรูประบบได้จริง ได้แก่ (1) Financing (การระดมทุน รวมความเสี่ยง และจัดสรรงบ), (2) Payment (วิธีการจ่ายเงินและแรงจูงใจต่อผู้ให้บริการ เช่น Capitation, DRG, Global Budget, FFS), (3) Organization (โครงสร้างตลาด สัดส่วนรัฐ-เอกชน การกระจายอำนาจ และการบริหารจัดการภายใน รพ.), (4) Regulation (กฎหมาย กติกาบังคับ การขึ้นทะเบียน รับรองคุณภาพ และคุมราคา), และ (5) Behavior / Persuasion (การสื่อสาร ให้ข้อมูล และจูงใจปรับพฤติกรรมผู้ป่วยและบุคลากร) — กฎเหล็กคือ การหมุนปุ่มนโยบายไม่อาจกระโดดไปเปลี่ยนเป้าหมายสูงสุด (Health Status, Citizen Satisfaction, Financial Risk Protection) ได้ทันที แต่ต้องส่งผลผ่าน 'ตัววัดสมรรถนะระยะกลาง 3 ด้าน (Efficiency, Quality, Access)' ก่อนเสมอ ดังเช่นระบบหลักประกันสุขภาพแห่งชาติ (UCS) ของไทยที่ใช้ภาษี (Financing) คู่กับเหมาจ่ายรายหัวและ DRG (Payment) และเครือข่าย CUP/รพ.สต. (Organization) เพื่อขยาย Access และคุ้มครองความเสี่ยงทางการเงินโดยไม่ทำให้งบบานปลาย"
    },
    {
      id: "hs2-s09-6bb-cas-context",
      num: "09",
      section: "act2",
      sectionLabel: "Act II · Framework Evolution & Knobs",
      actClass: "is-act-2",
      actLabel: "ACT II · ERA 4–5 (2007–2012) · 6BB & CAS",
      timeWindow: "08.47 – 08.49 น. (2 นาที)",
      title: "ยุค ค.ศ. 2007 สู่ 2009–2012: จาก WHO 6 Building Blocks สู่ระบบซับซ้อนที่ปรับตัวได้ (CAS) ภายใต้บริบท 8 มิติ",
      thaiSummaryHtml:
        "<strong>ค.ศ. 2007 &rarr; 2009–2012 · จาก 6 Building Blocks สู่ CAS:</strong> มี “ผู้คน” เป็นศูนย์กลาง เชื่อมโยงข้ามกล่องภายใต้บริบทแวดล้อม 8 มิติ",
      fwImg: "hs2-concise-fig03.jpg",
      notes:
        "เชื่อมพัฒนาการยุคที่ 4 สู่ยุคที่ 5 (ปูฐาน Case Discussion 1 · LO 3–4): ภาพซ้ายคือ WHO 6 Building Blocks (2007) ที่แตก 'Creating Resources' ของ WHR 2000 ออกเป็นองค์ประกอบปฏิบัติการที่จับต้องได้ (Workforce, HIS, Medical Products) คู่กับ Service Delivery, Financing และ Governance ส่วนภาพขวาคือการก้าวข้ามข้อจำกัดแบบแยกส่วนด้วย Systems Thinking ของ WHO Alliance for HPSR (de Savigny & Adam, 2009) และบริบท 8 ด้านของ Atun (2012) ที่วาง 'People' ไว้ตรงกลางเครือข่ายปฏิสัมพันธ์"
    },
    {
      id: "hs2-s10-cas-6bb-loop",
      num: "10",
      section: "act2",
      sectionLabel: "Act II · Framework Evolution & Knobs",
      actClass: "is-act-2",
      actLabel: "ACT II · LO 3–4 · CASE 1",
      timeWindow: "08.49 – 08.52 น. (3 นาที)",
      title: "ขอบเขตการวินิจฉัย 6 Building Blocks · วงจรสะท้อนกลับเสริมแรงข้ามองค์ประกอบ (Loop R) และหลักการออกแบบ HSS",
      thaiSummaryHtml:
        "<strong>ขอบเขตวินิจฉัย 6 Building Blocks &amp; วงจรเสริมแรง (Loop R):</strong> ยาขาดที่ รพ.สต. สะท้อนกลับข้ามกล่อง — การพัฒนา HSS ต้องแก้เชื่อมหลายกล่องพร้อมกัน",
      fwImg: "hs2/hs2_nb_cas_6bb.jpg",
      notes:
        "สไลด์แกนหลักสำหรับ Case Discussion 1 (LO 3 & LO 4): ซ้ายมือสรุปคำสำคัญจำแนกขอบเขตของแต่ละ Building Block เพื่อไม่ให้วินิจฉัยสลับกล่อง; ตรงกลางแสดงวงจรสะท้อนกลับเสริมแรง (Reinforcing Loop R) จาก de Savigny & Adam (2009): ยาโรคเรื้อรังขาดคราวที่ รพ.สต. (Service Delivery) -> ผู้ป่วยต้องควักเงินซื้อยาเองหรือข้ามไปแออัด รพ. (Financing/People) -> ยอดจ่ายยาในฐานข้อมูล HIS ดูลดลง (HIS) -> คลังยาแม่ข่ายตัดโควตาจัดสรรยารอบถัดไปตามยอดใช้อดีต (Medical Products) -> ยายิ่งขาดหนักขึ้น; ขวามือชี้หลัก Health Systems Strengthening (HSS) ว่าต้องออกแบบมาตรการประสานข้ามกล่อง (เช่น ใช้ Disease Registry คำนวณโควตายา + ปรับกติกาคลังยาเครือข่าย + พี่เลี้ยงเภสัชกร)"
    },
    {
      id: "hs2-s11-me-results-chain",
      num: "11",
      section: "act2",
      sectionLabel: "Act II · Framework Evolution & Knobs",
      actClass: "is-act-2",
      actLabel: "ACT II · ERA 5 (2010) · M&E · CASE 1",
      timeWindow: "08.52 – 08.54 น. (2 นาที)",
      title: "กรอบการติดตามและประเมินผลการเสริมสร้างความเข้มแข็งของระบบสุขภาพ 4 ขั้น (WHO M&E Results Chain, 2009/2010)",
      thaiSummaryHtml:
        "<strong>ค.ศ. 2010 · กรอบติดตามและประเมินผล 4 ขั้น (WHO M&amp;E Results Chain):</strong> เชื่อมแหล่งข้อมูล 5 ประเภทจาก <code>Inputs/Processes</code> &rarr; <code>Outputs</code> &rarr; <code>Outcomes</code> &rarr; <code>Impact</code>",
      fwImg: "hs2-concise-fig04.jpg",
      notes:
        "ตอบ LO 4 (Spec 4 · Case 1): ต่อยอดจากตัวแบบ CIPO สู่ห่วงโซ่ผลลัพธ์มาตรฐานของ WHO (2010) เมื่อผู้บริหาร รพช. ออกแบบมาตรการแก้ปัญหาเชิงระบบแล้ว ห้ามวัดผลหยุดแค่ขั้น Inputs/Processes (เช่น จัดอบรมเสร็จ หรือได้งบซื้อเครื่องมือแล้ว) แต่ต้องวางตัวชี้วัดไล่ครบ 4 ขั้น: Inputs & Processes -> Outputs (ความพร้อมจัดบริการ การเข้าถึง คุณภาพหน้างาน) -> Outcomes (ความครอบคลุมที่ได้ผลจริง การคุ้มครองทางการเงิน) -> Impact (อัตราตาย ภาวะแทรกซ้อน และความเป็นธรรมระยะยาว)"
    },
    {
      id: "hs2-s12-quintuple-aim",
      num: "12",
      section: "act3",
      sectionLabel: "Act III · Contemporary Aims & EQESaRR",
      actClass: "is-act-3",
      actLabel: "ACT III · ERA 6 (2008–2022) · AIMS",
      timeWindow: "08.54 – 08.56 น. (2 นาที)",
      title: "พัฒนาการเป้าหมายระบบบริการยุคปัจจุบัน: จาก Triple Aim (2008) สู่ Quadruple Aim (2014) และ Quintuple Aim (2022)",
      thaiSummaryHtml:
        "<strong>ค.ศ. 2008 &rarr; 2022 · วิวัฒนาการเป้าหมายระบบบริการ:</strong> <code>Triple Aim</code> &rarr; <code>Quadruple Aim</code> (+สุขภาวะบุคลากร) &rarr; <code>Quintuple Aim</code> (+ความเป็นธรรม)",
      fwImg: "hs2-concise-fig02.jpg",
      notes:
        "เข้าสู่กรอบยุคที่ 6 ร่วมสมัย (LO 2 · Spec 2): (1) Triple Aim ของ IHI (Berwick et al., 2008) มุ่งพัฒนาประสบการณ์การดูแล สุขภาพประชากร และลดต้นทุนต่อหัวพร้อมกัน (สอดคล้องวลี 'ดูคน ดูไข้ ดูคุ้ม' ของ สรพ.); (2) Quadruple Aim (Bodenheimer & Sinsky, 2014) เพิ่มสุขภาวะของทีมบุคลากรสุขภาพ เพราะภาวะหมดไฟ (Burnout) ทำลายคุณภาพความปลอดภัยโดยตรง; และ (3) Quintuple Aim (Nundy, Cooper, & Mate, 2022) แยกความเป็นธรรมทางสุขภาพ (Health Equity) ออกมาเป็นเป้าหมายหลักที่ 5 อย่างชัดเจน เพราะค่าเฉลี่ยที่ดีขึ้นอาจซ่อนช่องว่างของกลุ่มเปราะบางไว้ข้างหลัง"
    },
    {
      id: "hs2-s13-che-eqesarr",
      num: "13",
      section: "act3",
      sectionLabel: "Act III · Contemporary Aims & EQESaRR",
      actClass: "is-act-3",
      actLabel: "ACT III · LO 2 · SPEC 2 · EQESaRR",
      timeWindow: "08.56 – 08.58 น. (2 นาที)",
      title: "กับดักการผลักภาระรายจ่ายสู่วิกฤตทางการเงิน (CHE ≥ 40%) และคุณลักษณะที่พึงประสงค์ของระบบบริการ 6 ประการ (EQESaRR)",
      thaiSummaryHtml:
        "<strong>กับดักผลักภาระรายจ่าย (CHE &ge; 40%) &amp; เกณฑ์สมรรถนะ EQESaRR:</strong> สมบัติอุบัติใหม่ (Emergent Properties) ที่ต้องชั่งน้ำหนัก Trade-offs",
      fwImg: "hs2/hs2_nb_che_eqesarr.jpg",
      notes:
        "สังเคราะห์สะพานเชื่อมจาก Control Knobs (Intermediate Measures) และ CAS (Emergent Properties) เข้าสู่บริบทไทย: (1) Cost-Shifting Trap — การลดต้นทุนโรงพยาบาลด้วยการตัดรายการยาจำเป็นหรือผลักค่ายาเป็น OOP ของผู้ป่วย ไม่ใช่ความคุ้มค่าระดับระบบ แต่เสี่ยงก่อรายจ่ายสุขภาพวิบัติ (CHE >= 40% ของ Capacity to Pay ตามเกณฑ์ WHO); และ (2) กรอบ EQESaRR (Equity, Quality, Efficiency, Social Accountability, Relevance, Resilience) ซึ่งเป็นสัญญาณสมรรถนะระยะกลางที่เกิดจากการประสานกันของทั้ง 6 Building Blocks และต้องบริหาร Trade-offs อย่างโปร่งใส"
    },
    {
      id: "hs2-s14-ownership-sap2568",
      num: "14",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5 · SPEC 5",
      timeWindow: "08.58 – 09.00 น. (2 นาที)",
      title: "ความเป็นเจ้าของสถานพยาบาล 3 ประเภท (รวมการถ่ายโอน รพ.สต. สู่ อบจ.) และเกณฑ์ระดับศักยภาพบริการ สธ. (SAP พ.ศ. 2568)",
      thaiSummaryHtml:
        "<strong>ความเป็นเจ้าของ 3 ประเภท (รวมถ่ายโอน รพ.สต. สู่ อบจ.) &amp; เกณฑ์ SAP พ.ศ. 2568:</strong> ระวังรหัสสลับกับระบบเดิม (<code>S</code> = รพช. · <code>A</code> = รพท. · <code>P</code> = รพศ.)",
      fwImg: "hs2/hs2_nb_ownership_sap2568.jpg",
      notes:
        "ตอบ LO 5 (Spec 5): (1) แยกความเป็นเจ้าของสถานพยาบาลตามผู้ถือครองและเป้าหมายกำไรเป็น 3 กลุ่ม (ภาครัฐ [สธ., มหาวิทยาลัย, กลาโหม, กทม./อปท. รวม รพ.สต. ที่ถ่ายโอนสู่ อบจ.], เอกชนไม่แสวงหากำไร/มูลนิธิ และเอกชนแสวงหากำไร — ห้ามจำแนกตามแหล่งกองทุนผู้จ่ายเงินเพราะ สปสช./ประกันสังคมซื้อบริการจากคลินิกและ รพ.เอกชนได้); (2) อัปเดตเกณฑ์ศักยภาพสถานพยาบาล สธ. (SAP พ.ศ. 2568) ที่กำหนดรหัส S, S+ (Standard) = โรงพยาบาลชุมชนระดับทุติยภูมิ, รหัส A, A+ (Academy) = โรงพยาบาลทั่วไประดับตติยภูมิ และรหัส P, P+ (Premium) = โรงพยาบาลศูนย์ระดับตติยภูมิขั้นสูง — ต้องระวังไม่สับสนกับระบบ Service Plan เดิมที่เคยใช้ A = รพ.ศูนย์ และ S = รพ.ทั่วไปขนาดใหญ่!"
    },
    {
      id: "hs2-s15-levels-pc-hub",
      num: "15",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5 · SPEC 5",
      timeWindow: "09.00 – 09.02 น. (2 นาที)",
      title: "ระดับการบริบาลทางการแพทย์ 4 ระดับ · ระบบส่งต่อสองทาง และบริการปฐมภูมิ (Primary Care 4Cs) ในฐานะศูนย์กลางประสานงาน",
      thaiSummaryHtml:
        "<strong>ระดับบริการ 4 ระดับ · ระบบส่งต่อสองทาง &amp; ปฐมภูมิเป็นศูนย์กลาง (4Cs):</strong> ด่านแรก · ต่อเนื่อง · องค์รวม · ประสานงานเชื่อมทุกรูปแบบการดูแล",
      fwImg: "hs2-concise-fig05.jpg",
      notes:
        "ตอบ LO 5 (Spec 5): ระดับบริการทั้ง 4 ระดับ (Primary -> Secondary -> Tertiary -> Quaternary Care) แบ่งตามความพบบ่อยและความซับซ้อนของปัญหาสุขภาพ ไม่ใช่ความสำคัญเหนือกว่ากัน โดยต้องเชื่อมด้วยระบบส่งต่อสองทาง (Two-way Referral: Refer-up พร้อมข้อมูลครบถ้วน และ Refer-back พร้อม Discharge Summary & Care Plan ชัดเจน) โดยมีบริการปฐมภูมิทำหน้าที่เป็น Hub ตรงกลางตามคุณลักษณะหลัก 4Cs ของ Starfield (1998): First-contact access, Continuity, Comprehensiveness และ Coordination"
    },
    {
      id: "hs2-s16-6w-engine",
      num: "16",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · CASE 2–3",
      timeWindow: "09.02 – 09.04 น. (2 นาที)",
      title: "กลไกการออกแบบบริการตามกรอบ 6W (2 ขั้นตอน) และตัวอย่างเส้นทางการดูแลผู้ป่วยโรคหลอดเลือดสมองต่อเนื่องไร้รอยต่อ",
      thaiSummaryHtml:
        "<strong>กลไกออกแบบบริการตามกรอบ 6W (2 ขั้นตอน):</strong> ตั้งต้นจาก <code>WHO &amp; WHY</code> ก่อนกำหนด <code>WHEN · WHAT · WHICH · WHERE</code> ตลอดเส้นทางโรคหลอดเลือดสมอง",
      fwImg: "hs2/hs2_nb_6w_engine.jpg",
      notes:
        "สไลด์เครื่องมือคิดหลักสำหรับ Case Discussion 2 & 3 (LO 5–6): Model of Care คือผังแม่บทการออกแบบจัดบริการให้สอดรับกับความต้องการของผู้ป่วยในแต่ละระยะตามคำถาม 6W โดยต้องคิด 2 ขั้นเสมอ: ขั้นที่ 1 วิเคราะห์ 'WHO (ใครคือกลุ่มเป้าหมาย สภาวะโรค และขีดความสามารถพึ่งตนเอง)' คู่กับ 'WHY (เป้าหมายหลักของการดูแลในระยะนั้นคืออะไร)' เสียก่อน จึงจะนำไปกำหนดขั้นที่ 2 คือ 'WHEN (กรอบเวลา/ความถี่) · WHAT (ชุดบริการหลัก) · WHICH (ทีมสหวิชาชีพและผู้ดูแล) · WHERE (สถานที่และระดับสถานพยาบาล)'"
    },
    {
      id: "hs2-s17-emergency-acute-domains",
      num: "17",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5 · SPEC 5",
      timeWindow: "09.04 – 09.06 น. (2 นาที)",
      title: "รูปแบบที่ 1: การดูแลภาวะฉุกเฉินและเฉียบพลัน — ห่วงโซ่บริการฉุกเฉิน (1669 · ESI 5 ระดับ) และองค์ประกอบ 6 ด้านของ WHO Acute Care",
      thaiSummaryHtml:
        "<strong>ห่วงโซ่การดูแลภาวะฉุกเฉิน (1669 · ESI 5 ระดับ) &amp; 6 ขอบเขตงานของ Acute Care:</strong> แข่งกับเวลาเพื่อรักษาชีวิตและหยุดยั้งความพิการถาวร",
      fwImg: "hs2-concise-fig06.jpg",
      notes:
        "สรุปห่วงโซ่ Emergency Care System ของ WHO ตั้งแต่จุดเกิดเหตุ (Bystander & สายด่วน สพฉ. 1669) -> การบริบาลก่อนถึงโรงพยาบาลและนำส่งเข้า Fast Track (STEMI, Stroke, Sepsis, Trauma) -> การคัดแยกความเร่งด่วนในห้องฉุกเฉินด้วยระบบ ESI 5 ระดับ และการกู้ชีพ/ส่งต่อไปยังหอผู้ป่วยในหรือ ICU ภายใต้กรอบองค์ประกอบ 6 ด้านของ Acute Care (Hirshon et al., 2013)"
    },
    {
      id: "hs2-s18-inpatient-acute-framework",
      num: "18",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · CASE 2",
      timeWindow: "09.06 – 09.08 น. (2 นาที)",
      title: "กรอบวิเคราะห์ Inpatient Acute Care · ข้อบ่งชี้รับไว้ในโรงพยาบาลเมื่อพึ่งตนเองไม่ได้รุนแรง (Severe Self-Neglect) และการเปรียบเทียบกับ Chronic/Rehab Care",
      thaiSummaryHtml:
        "<strong>กรอบ Inpatient Acute Care &amp; จุดตัดสำคัญในคลินิก:</strong> รับไว้รักษาใน รพ. เมื่อพึ่งตนเองไม่ได้รุนแรง (<em>Severe Self-Neglect</em>) แม้สัญญาณชีพยังปกติ",
      fwImg: "hs2_acute_care_framework_nanobanana.png",
      notes:
        "สไลด์ High-Yield ตรงเข้าสู่ Case Discussion 2 (LO 5–6): ชี้จุดพลาดที่พบบ่อยทางคลินิก — การพิจารณา Admit เข้า Inpatient Acute Care ไม่ได้ดูเฉพาะ Vital Signs ผิดปกติเท่านั้น แต่ครอบคลุมภาวะกำเริบเฉียบพลันทางกายหรือจิตเวชที่ทำให้ผู้ป่วยสูญเสียความสามารถในการดูแลสุขอนามัย การกินอาหาร น้ำ ยา หรือความปลอดภัยขั้นพื้นฐานอย่างรุนแรง (Severe Self-Neglect) ซึ่งเกินขีดความสามารถที่ครอบครัวจะดูแลที่บ้านอย่างปลอดภัย"
    },
    {
      id: "hs2-s19-intermediate-care",
      num: "19",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5 · SPEC 5",
      timeWindow: "09.08 – 09.10 น. (2 นาที)",
      title: "รูปแบบที่ 2: การดูแลระยะกลาง (Intermediate Care — IMC) สะพานเชื่อม Step-down / Step-up และเกณฑ์ระบบ IMC ประเทศไทย",
      thaiSummaryHtml:
        "<strong>การดูแลระยะกลาง (Intermediate Care — IMC):</strong> สะพาน <code>Step-down / Step-up</code> แบบจำกัดเวลา เน้น <em>Reablement</em> (ไทย: <code>Stroke/TBI/SCI</code> &amp; <code>Hip Fx</code> 6 เดือน · <code>BI &lt; 15</code>)",
      fwImg: "hs2-concise-fig07.jpg",
      notes:
        "จำแนกเอกลักษณ์ของ Intermediate Care: เป็นบริการช่วงรอยต่อแบบจำกัดระยะเวลาชัดเจน (ภายใน Golden Period 6 เดือนในระบบ IMC ไทย) ทำหน้าที่ทั้ง Step-down จากหอผู้ป่วยเฉียบพลัน และ Step-up จากชุมชน โดยในไทยเน้น 4 กลุ่มโรคหลัก (Stroke, TBI, SCI และ Hip fracture ในผู้สูงอายุ) ที่มี Barthel Index (BI) < 15"
    },
    {
      id: "hs2-s20-rehab-pyramid",
      num: "20",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5 · SPEC 5",
      timeWindow: "09.10 – 09.12 น. (2 นาที)",
      title: "รูปแบบที่ 3: การฟื้นฟูสมรรถภาพ (Rehabilitation) ตามกรอบ ICF และพีระมิดบริการฟื้นฟูสมรรถภาพ 5 ระดับของ WHO",
      thaiSummaryHtml:
        "<strong>พีระมิดบริการฟื้นฟูสมรรถภาพ 5 ระดับของ WHO:</strong> ยกระดับการทำหน้าที่ (<em>Functioning</em>) ด้วยกรอบ <code>ICF</code> ตั้งแต่ตติยภูมิเฉพาะทางจนถึงชุมชน (<code>CBR</code>)",
      fwImg: "hs2-concise-fig08.jpg",
      notes:
        "อธิบายหลักคิดของ WHO Rehabilitation in Health Systems (2017): มุ่งเพิ่มพูนขีดความสามารถในการทำหน้าที่ (Functioning) และการมีส่วนร่วมทางสังคมภายใต้กรอบ ICF โดยจัดระบบเป็นพีระมิด 5 ระดับตั้งแต่ศูนย์ฟื้นฟูเฉพาะทางตติยภูมิ หอผู้ป่วยเฉียบพลัน ผู้ป่วยนอก ปฐมภูมิ จนถึงการฟื้นฟูสมรรถภาพโดยชุมชน (CBR)"
    },
    {
      id: "hs2-s21-ambulatory-ecology",
      num: "21",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5 · SPEC 5",
      timeWindow: "09.12 – 09.14 น. (2 นาที)",
      title: "รูปแบบที่ 4: การบริบาลผู้ป่วยนอก (Ambulatory Care) — กรอบนิเวศวิทยาของการบริบาลทางการแพทย์ (Ecology of Medical Care)",
      thaiSummaryHtml:
        "<strong>นิเวศวิทยาของการบริบาลทางการแพทย์ (Ecology of Medical Care):</strong> ฐานบริการผู้ป่วยนอก (Ambulatory Care) มีขนาดใหญ่กว่าผู้ป่วยในถึง <code>27–30 เท่า</code>",
      fwImg: "hs2-concise-fig09.jpg",
      notes:
        "อ้างอิง White et al. (1961) และ Green et al. (2001): ในประชากร 1,000 คนต่อเดือน มีผู้มีอาการผิดปกติราว 800 คน ไปรับบริการผู้ป่วยนอกราว 217–250 คน แต่ต้องนอนโรงพยาบาลทั่วไปเพียง 8 คน และเข้าโรงพยาบาลมหาวิทยาลัย < 1 คน พิสูจน์ว่า Ambulatory Care คือฐานรากหลักที่รองรับความเจ็บป่วยของประชาชนส่วนใหญ่"
    },
    {
      id: "hs2-s22-ambulatory-ods-newnormal",
      num: "22",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5 · SPEC 5",
      timeWindow: "09.14 – 09.16 น. (2 นาที)",
      title: "การปฏิรูปบริการผู้ป่วยนอก (OPD Reform) · การผ่าตัดวันเดียวกลับครบวงจร (Self-Contained ODS) และ New Normal OPD",
      thaiSummaryHtml:
        "<strong>การปฏิรูปบริการผู้ป่วยนอก · One Day Surgery (ODS) &amp; New Normal OPD:</strong> คัดกรองครบ 3 มิติ (โรค · ผู้ป่วย · ระบบ) พร้อม <em>Telemedicine</em> และรับยาใกล้บ้าน",
      fwImg: "hs2-concise-fig10.jpg",
      notes:
        "ชี้กลยุทธ์ลดความแออัดของ OPD โรงพยาบาลใหญ่ทั้งระดับมหภาคและระดับจุลภาค: One Day Surgery (ODS) ต้องเป็นระบบครบวงจร (Self-Contained System) ที่คัดกรองความปลอดภัยครบ 3 มิติ (หัตถการ ผู้ป่วย และระบบติดตามหลังผ่าตัด 24–48 ชม.) ควบคู่กับ New Normal OPD ที่ใช้ Telemedicine เจาะเลือดใกล้บ้าน และรับยาที่ร้านยาชุมชนอบอุ่น"
    },
    {
      id: "hs2-s23-chronic-care-models",
      num: "23",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · CASE 2",
      timeWindow: "09.16 – 09.18 น. (2 นาที)",
      title: "รูปแบบที่ 5: การดูแลโรคเรื้อรัง — วิวัฒนาการจาก Wagner's Chronic Care Model (CCM) สู่ Expanded CCM และ WHO ICCC",
      thaiSummaryHtml:
        "<strong>วิวัฒนาการการดูแลโรคเรื้อรัง (CCM &rarr; Expanded CCM &rarr; WHO ICCC):</strong> จับคู่ “ผู้ป่วยที่ตื่นตัวและรู้ข้อมูล” กับ “ทีมสุขภาพเชิงรุกที่พร้อมล่วงหน้า”",
      fwImg: "hs2-concise-fig11.jpg",
      notes:
        "สไลด์สำคัญสำหรับ Case Discussion 2 (LO 5–6): Wagner's CCM (1998) จัดองค์ประกอบ 6 ด้านเพื่อสร้าง Productive Interactions ระหว่างผู้ป่วยที่เป็นนักบินของชีวิตตนเองกับทีมสหวิชาชีพเชิงรุก ก่อนขยายเป็น Expanded CCM (Barr et al., 2003 — ผสานกฎบัตรออตตาวา) และ WHO ICCC (2002 — เน้นไตรภาคี ผู้ป่วย/ครอบครัว-ทีมสุขภาพ-ชุมชน ภายใต้นโยบายมหภาค)"
    },
    {
      id: "hs2-s24-long-term-care",
      num: "24",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · CASE 3",
      timeWindow: "09.18 – 09.20 น. (2 นาที)",
      title: "รูปแบบที่ 6: การดูแลระยะยาว (Long-Term Care — LTC) ตามกรอบสูงวัยอย่างมีสุขภาวะของ WHO (Intrinsic Capacity × Environment)",
      thaiSummaryHtml:
        "<strong>การดูแลระยะยาว (WHO Long-Term Care — LTC):</strong> ประสานความสามารถในตัว (<em>Intrinsic Capacity</em>) กับสิ่งแวดล้อม เพื่อคง <em>Functional Ability</em> และหนุนผู้ดูแลในบ้าน",
      fwImg: "hs2-concise-fig12.jpg",
      notes:
        "สไลด์สำคัญสำหรับ Case Discussion 3 (LO 5–6): ตามกรอบ WHO (2015) เมื่อผู้ป่วยสูญเสียความสามารถในตัว (Intrinsic Capacity) อย่างต่อเนื่องยาวนาน เป้าหมายของ LTC คือการคงความสามารถในการทำหน้าที่ (Functional Ability) และศักดิ์ศรีความเป็นมนุษย์ ผ่านสิ่งแวดล้อมที่เอื้ออาทร ระบบ Care Manager (CM) / Caregiver (CG) และการดูแลพักเหนื่อยแก่ผู้ดูแลในครอบครัว (Respite Care)"
    },
    {
      id: "hs2-s25-palliative-trajectories",
      num: "25",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · CASE 3",
      timeWindow: "09.20 – 09.22 น. (2 นาที)",
      title: "รูปแบบที่ 7: การดูแลแบบประคับประคองตั้งแต่ระยะเริ่มต้น (Early Integrated Palliative Care) และเส้นทางความเสื่อมถอยของโรค 3 รูปแบบ",
      thaiSummaryHtml:
        "<strong>Early Integrated Palliative Care (Temel et al., 2010) &amp; เส้นทางความเสื่อมถอย 3 รูปแบบ:</strong> บูรณาการตั้งแต่ต้นควบคู่การรักษามุ่งเป้าโรค เพิ่มทั้งคุณภาพชีวิตและอายุรอดชีพ",
      fwImg: "hs2-concise-fig13.jpg",
      notes:
        "สไลด์หลักฐานเชิงประจักษ์สำหรับ Case Discussion 3 (LO 5–6): RCT ของ Temel et al. (NEJM, 2010) ในผู้ป่วย NSCLC ระยะแพร่กระจาย พิสูจน์ว่าการบูรณาการ Palliative Care ตั้งแต่แรกวินิจฉัยควบคู่กับการรักษามะเร็งมาตรฐาน เพิ่มคุณภาพชีวิต ลดภาวะซึมเศร้า ลดหัตถการก้าวร้าวช่วงท้ายชีวิต และยืดมัธยฐานการรอดชีวิตอย่างมีนัยสำคัญ (11.6 vs 8.9 เดือน) พร้อมแสดง Illness Trajectories ทั้ง 3 รูปแบบ (Murray et al., 2005)"
    },
    {
      id: "hs2-s26-palliative-shs-acp",
      num: "26",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · CASE 3",
      timeWindow: "09.22 – 09.24 น. (2 นาที)",
      title: "การบรรเทาความทุกข์ทรมานรุนแรง 4 มิติ (SHS) · เครือข่ายประคับประคอง 2 ระดับ และการวางแผนการดูแลล่วงหน้า (ACP · พ.ร.บ. 2550 ม.12)",
      thaiSummaryHtml:
        "<strong>ความทุกข์ทรมาน 4 มิติ (SHS) · เครือข่ายประคับประคอง 2 ระดับ &amp; ACP:</strong> เชื่อมทีมเฉพาะทางสู่ปฐมภูมิ/บ้าน และคุ้มครองสิทธิหนังสือแสดงเจตนาตาม <strong>พ.ร.บ. 2550 ม.12</strong>",
      fwImg: "hs2-concise-fig14.jpg",
      notes:
        "ต่อยอดสู่การออกแบบระบบดูแลประคับประคองตามกรอบ 6W (LO 6 · Case 3): บรรเทาความทุกข์ทรมานด้านสุขภาพที่รุนแรง (SHS) ครบ 4 มิติ (กาย จิตใจ สังคม จิตวิญญาณ) เชื่อมทีม Specialist Palliative Care ใน รพ. กับทีมปฐมภูมิ/เยี่ยมบ้าน และทำ Advance Care Planning (ACP) สอดคล้องกับสิทธิหนังสือแสดงเจตนาตามมาตรา 12 แห่ง พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550"
    },
    {
      id: "hs2-s27-ltc-vs-palliative",
      num: "27",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · CASE 3",
      timeWindow: "09.24 – 09.26 น. (2 นาที)",
      title: "กรอบวิเคราะห์เปรียบเทียบ 5 มิติ: การดูแลระยะยาว (LTC) เทียบกับการดูแลประคับประคองตั้งแต่ระยะเริ่มต้น (Early Integrated Palliative Care)",
      thaiSummaryHtml:
        "<strong>ตารางวิเคราะห์เปรียบเทียบ 5 มิติ:</strong> <code>Long-Term Care (LTC)</code> เทียบกับ <code>Early Integrated Palliative Care</code> — และจุดที่ต้องผสานสองระบบร่วมกันในผู้ป่วยรายเดียว",
      fwImg: "hs2/hs2_nb_ltc_vs_palliative.jpg",
      notes:
        "สไลด์สังเคราะห์เปรียบเทียบสำหรับ Case Discussion 3 (LO 5–6): เทียบ 5 มิติให้เห็นความต่างและความสอดรับกันของ LTC (ยึดภาวะพึ่งพิง ADL เพื่อพยุง Functional Ability ระยะยาว) กับ Early Integrated Palliative Care (ยึดโรคร้ายแรงคุกคามชีวิตและ SHS 4 มิติตั้งแต่วันวินิจฉัย) และจุดที่ต้องบูรณาการทั้งสองระบบเข้าด้วยกันเมื่อโรคดำเนินสู่ระยะท้าย"
    },
    {
      id: "hs2-s28-master-7models-6w",
      num: "28",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · SPEC 5–6",
      timeWindow: "09.26 – 09.28 น. (2 นาที)",
      title: "ผังสังเคราะห์แม่บท: บริการปฐมภูมิเป็นศูนย์กลางเชื่อม 7 Models of Care ตามกรอบ 6W และเกณฑ์จำแนกคู่ที่มักสับสน",
      thaiSummaryHtml:
        "<strong>ผังสังเคราะห์แม่บท 7 Models of Care ตามกรอบ 6W:</strong> ปฐมภูมิเป็น Hub ตรงกลาง พร้อมเกณฑ์ตัดสินแยกคู่รูปแบบการดูแลที่มักสับสนในเวชปฏิบัติ",
      fwImg: "hs2/hs2_nb_master_7models_6w.jpg",
      notes:
        "สไลด์สรุปรวบยอด Act IV (LO 5–6): แสดงภาพใหญ่ในเฟรมเดียวว่า Primary Care (4Cs) อยู่ตรงกลางเพื่อประสานงานรูปแบบการดูแลทั้ง 7 รูปแบบตามกรอบ 6W พร้อมแถบสรุปจุดตัดสำคัญ 4 คู่ที่มักสับสนในการสอบและเวชปฏิบัติ"
    },
    {
      id: "hs2-s29-continuum-of-care",
      num: "29",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LO 5–6 · SPEC 5–6",
      timeWindow: "09.28 – 09.29 น. (1 นาที)",
      title: "วงจรความต่อเนื่องของการดูแลรักษา (Cyclic Continuum of Care — Hasegawa, 2014) เชื่อมด้วยปฐมภูมิและระบบแลกเปลี่ยนข้อมูลสุขภาพ (HIE)",
      thaiSummaryHtml:
        "<strong>วงจรความต่อเนื่องของการดูแล (Cyclic Continuum of Care — Hasegawa, 2014):</strong> ผู้ป่วยเคลื่อนย้ายไป–กลับเป็นพลวัตโดยมีปฐมภูมิและ <code>HIE</code> ร้อยเรียงไร้รอยต่อ",
      fwImg: "hs2-concise-fig15.jpg",
      notes:
        "สรุปภาพปิดท้ายของเนื้อหาทั้งหมดตามกรอบ Hasegawa (2014): เส้นทางของผู้ป่วยหมุนเวียนไป–กลับตามพลวัตของโรคและช่วงวัย โดยมีทีมปฐมภูมิ ระบบส่งต่อสองทาง และระบบแลกเปลี่ยนข้อมูลสุขภาพ (HIE) ป้องกันการตกหล่นช่วงรอยต่อ"
    },
    {
      id: "hs2-s30-takeaways-handoff",
      num: "30",
      section: "wrap",
      sectionLabel: "Synthesis & Discussion Handoff",
      actClass: "is-act-4",
      actLabel: "SYNTHESIS OF ESSENTIAL FRAMEWORKS",
      timeWindow: "09.29 – 09.30 น. (ส่งต่อสู่ 09.40–12.00 น.)",
      kicker: "CLOSING SYNTHESIS · ESSENTIAL FRAMEWORKS READY FOR CASE DISCUSSION (ROOMS 1–6)",
      title: "สรุปกรอบแนวคิดหลัก (Essential Frameworks) ครบทุกยุคและส่งต่อสู่คาบอภิปรายกลุ่มย่อย (09.40 – 12.00 น.)",
      keyMessageHtml:
        "เชื่อมครบตั้งแต่ <strong>CIPO &amp; ขอบเขตระบบ (LO 1–2)</strong> &rarr; <strong>พัฒนาการกรอบระบบสุขภาพ: SPO &rarr; WHR 2000 &rarr; 5 Control Knobs &rarr; 6BB/CAS &rarr; Quintuple Aim &amp; EQESaRR (LO 2–4 · Case 1)</strong> &rarr; <strong>SAP 2568 · PC Hub · 6W &amp; 7 Care Models (LO 5–6 · Case 2–3)</strong>",
      notes:
        "สรุปรวบยอด Essential Frameworks ทั้งหมดของ HS2 ที่ตรงกับ Table Specification และส่งไม้ต่อให้นักศึกษาพัก 10 นาที (09.30–09.40 น.) ก่อนแยกเข้าห้องอภิปรายกลุ่มย่อย 6 ห้อง (09.40–12.00 น.) เพื่อฝึกวิเคราะห์กรณีศึกษาจริงทั้ง 3 กรณีของ HS2 ร่วมกับคณาจารย์ประจำกลุ่ม",
      render: () => `
        <div class="st1-split-2col-bottom-banner" style="grid-template-rows:minmax(0,0.70fr) minmax(0,0.30fr)">
          <div class="st1-full-grid-3" data-fit-group="final3">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">LO 1–2 · SPEC 1–2 · CIPO, BOUNDARIES &amp; KNOBS</span>
              <h3 class="or-card-title">CIPO · ขอบเขต · Control Knobs &amp; Aims</h3>
              <p class="or-card-text">ตั้งต้นจาก <strong>CIPO</strong> และเกณฑ์ขอบเขต <strong>WHO vs พ.ร.บ. 2550 ม.3</strong> · ไล่พัฒนาการ <code>SPO &rarr; WHR 2000 &rarr; 5 Control Knobs</code> สู่ <strong>Quintuple Aim</strong> (กันวิกฤต <code>CHE &ge; 40%</code>) และ <code>EQESaRR</code></p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">LO 3–4 · SPEC 3–4 · CASE DISCUSSION 1</span>
              <h3 class="or-card-title">6 Building Blocks + CAS + Results Chain</h3>
              <p class="or-card-text">จับคู่หลักฐานคอขวดของ รพช. เข้ากับขอบเขตทั้ง <strong>6 Building Blocks</strong> วิเคราะห์วงจรสะท้อนกลับข้ามองค์ประกอบในฐานะ <strong>CAS</strong> (ไม่แก้แยกทีละกล่อง) และวัดผลครบ 4 ขั้นของ <strong>Results Chain</strong></p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">LO 5–6 · SPEC 5–6 · CASE DISCUSSION 2 &amp; 3</span>
              <h3 class="or-card-title">SAP 2568 · PC Hub · 6W &amp; 7 Care Models</h3>
              <p class="or-card-text">ยึดปฐมภูมิ (<code>4Cs</code>) เป็นฐานประสานงาน ใช้ <strong>6W (WHAT · WHY · HOW)</strong> เลือกและออกแบบการดูแลแม่นยำทั้งคู่ <code>Acute vs Chronic/Rehab</code> และ <code>LTC vs Early Palliative Care</code></p>
            </div>
          </div>

          <div class="or-card is-navy-tint" data-fit-solo="1" style="justify-content:center">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <div style="min-width:240px;flex:1">
                <span class="or-card-kicker">NEXT SESSION · วันจันทร์ที่ 30 พฤศจิกายน 2569 · เวลา 09.40 – 12.00 น.</span>
                <h3 class="or-card-title" style="margin-top:2px">เข้าสู่คาบ Small Group Discussion HS2 (กรณีศึกษาที่ 1–3 · ห้องย่อย 1–6)</h3>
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
    }
  ];

  SLIDES.forEach((s, i) => {
    s.num = String(i + 1).padStart(2, "0");
  });

  function countSec(secId) {
    return SLIDES.filter((s) => s.section === secId).length;
  }

  const SECTION_FILTERS = [
    { id: "all", labelTh: `ทั้งหมด (${SLIDES.length})`, labelEn: `All Slides (${SLIDES.length})` },
    { id: "intro", labelTh: `เปิดคาบ & CIPO (${countSec("intro")})`, labelEn: `Opening & CIPO (${countSec("intro")})` },
    { id: "act1", labelTh: `Act I · ขอบเขต & SDH (${countSec("act1")})`, labelEn: `Act I · Scope & SDH (${countSec("act1")})` },
    { id: "act2", labelTh: `Act II · วิวัฒนาการกรอบ, Control Knobs & 6BB/CAS (${countSec("act2")})`, labelEn: `Act II · Evolution, Control Knobs & CAS (${countSec("act2")})` },
    { id: "act3", labelTh: `Act III · Quintuple Aim, CHE & EQESaRR (${countSec("act3")})`, labelEn: `Act III · Aims, CHE & EQESaRR (${countSec("act3")})` },
    { id: "act4", labelTh: `Act IV · 6W & 7 Care Models (${countSec("act4")})`, labelEn: `Act IV · 6W & 7 Care Models (${countSec("act4")})` },
    { id: "wrap", labelTh: `สรุปส่งต่อ Discussion (${countSec("wrap")})`, labelEn: `Synthesis & Handoff (${countSec("wrap")})` }
  ];

  /* ---------- Per-Frame Bidirectional Binary-Search Auto-Fit Typography (--fit-scale) ---------- */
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
    if (el.clientHeight <= 0 || el.clientWidth <= 0) return true;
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
    for (let step = 0; step < 12; step += 1) {
      const mid = (lo + hi) * 0.5;
      el.style.setProperty("--fit-scale", mid.toFixed(4));
      if (checkFn([el])) lo = mid;
      else hi = mid;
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
    const cap = minGroupScale * (maxSiblingSpread || 1.26);
    for (let i = 0; i < bounded.length; i += 1) bounded[i].style.setProperty("--fit-scale", Math.min(rawScales[i], cap).toFixed(4));
  }
  function verifyPostMeasureFit(els, checkFn, minS) {
    for (let i = 0; i < els.length; i += 1) {
      const el = els[i];
      if (!el.style.getPropertyValue("--fit-scale")) continue;
      let s = parseFloat(el.style.getPropertyValue("--fit-scale")) || 1;
      let guard = 0;
      while (!checkFn(el) && s > minS && guard < 12) {
        s = Math.max(minS, s * 0.96);
        el.style.setProperty("--fit-scale", s.toFixed(4));
        guard += 1;
      }
    }
  }
  function fitSingleSlideCanvas(canvas) {
    if (!canvas || canvas.offsetWidth <= 0 || canvas.offsetHeight <= 0) return;
    if (
      canvas.classList.contains("is-cover-canvas") ||
      canvas.classList.contains("is-fitted-fw-canvas") ||
      canvas.classList.contains("is-quiz-slide-canvas") ||
      (isPhoneReflowMode() && !isExportOrHandout())
    ) {
      canvas.querySelectorAll("[style*='--fit-scale']").forEach((el) => el.style.removeProperty("--fit-scale"));
      return;
    }
    canvas.setAttribute("data-measuring", "1");
    const allScaled = Array.from(canvas.querySelectorAll(".or-card, .or-table-wrap"));
    allScaled.forEach((el) => el.style.removeProperty("--fit-scale"));
    canvas.querySelectorAll("[data-fit-group]").forEach((grp) => {
      const targets = Array.from(grp.querySelectorAll(":scope > .or-card"));
      if (targets.length) fitHarmonizedCardGroup(targets, 0.46, 2.35, 0.96, 1.26);
    });
    canvas.querySelectorAll("[data-fit-solo]").forEach((box) => {
      if (isAutoHeightBox(box)) return;
      box.style.setProperty("--fit-scale", findMaxScaleForBox(box, boxesFitCleanly, 0.46, 2.30, 0.95).toFixed(4));
    });
    const tableWraps = Array.from(canvas.querySelectorAll("[data-fit-table]"));
    tableWraps.forEach((tw) => {
      if (isAutoHeightBox(tw)) return;
      tw.style.setProperty("--fit-scale", findMaxScaleForBox(tw, tablesFitCleanly, 0.46, 2.10, 0.965).toFixed(4));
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
  }

  function formatTimer(sec) {
    const mins = Math.floor(sec / 60), rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")} / 60:00`;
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
        state.timerSeconds += 1;
        document.querySelectorAll("[data-hs2-timer-display]").forEach((btn) => {
          btn.textContent = formatTimer(state.timerSeconds);
          btn.classList.toggle("is-running", state.timerRunning && state.timerSeconds <= SESSION_LIMIT_SEC);
          btn.classList.toggle("is-overtime", state.timerSeconds > SESSION_LIMIT_SEC);
        });
      }, 1000);
    }
    renderModal();
  }
  function resetTimer() {
    state.timerRunning = false;
    state.timerSeconds = 0;
    if (state.timerInterval) { clearInterval(state.timerInterval); state.timerInterval = null; }
    renderModal();
  }
  function animateCoverKpis() {
    /* Intentionally static — prioritize clean Essential Frameworks without motion gimmicks */
  }

  /* ---------- Cover Slide Renderer (Numbered Learning Objectives Aligned with Table Spec & Case Discussion) ---------- */
  function renderCoverRightStageHtml(isHandout) {
    if (state.coverPaneMode !== "lobby" || isHandout || Boolean(window.__RACM_EXPORTING_DECK)) {
      return `
        <figure class="or-fig-plate is-cover-hero">
          ${
            !isHandout && !window.__RACM_EXPORTING_DECK
              ? `<button type="button" class="hs2-cover-qr-fab" data-hs2-act="show-cover-lobby" title="เปิด QR Code ให้ห้องเรียนสแกนซิงค์สไลด์สด">📱 QR ซิงค์สด</button>`
              : ""
          }
          <div class="or-fig-img-wrap">
            <img class="or-fig-img" data-base-img="hs2/hs2_s01_hero.jpg" src="${IMG_BASE}/hs2/hs2_s01_hero.jpg?v=${ASSET_VER}" alt="Structure & SDH connected to 6 Building Blocks & CAS and Primary Care & 7 Care Models" loading="eager" decoding="async" />
          </div>
        </figure>
      `;
    }

    const qrSvg = buildQrSvg(PROD_STUDENT_DECK_URL);
    let answeredCnt = 0;
    QUIZ_ITEMS.forEach((q) => { if (Object.prototype.hasOwnProperty.call(state.quizAnswers, q.id)) answeredCnt += 1; });
    return `
      <div class="orl-cover-card">
        <div class="orl-cover-head">
          <div class="orl-cover-head-left">
            <span class="orl-live-pill"><span class="orl-dot is-online"></span> SCAN ซิงค์สไลด์สด · HS2</span>
            <span class="orl-sync-sub">รองรับมือถือ · iPad · Clicker</span>
          </div>
          <div class="orl-cover-head-actions">
            <button type="button" class="orl-mini-switch" data-hs2-act="zoom-qr">🔍 ขยาย QR</button>
            <button type="button" class="orl-mini-switch" data-hs2-act="show-cover-hero">🖼️ ภาพปกหลัก</button>
          </div>
        </div>
        <div class="orl-cover-body">
          <div class="orl-cover-qr-col">
            <button type="button" class="orl-qr-frame-btn" data-hs2-act="zoom-qr" title="แตะเพื่อขยาย QR Code">${qrSvg}</button>
            <div class="orl-qr-url-box">
              <span class="orl-qr-scan-kicker">📱 สแกนเปิดสไลด์บนอุปกรณ์</span>
              <code class="orl-qr-url-code">racm303-2569-student/#hs2</code>
            </div>
          </div>
          <div class="orl-cover-info-col">
            <div class="orl-count-hero-box">
              <div class="orl-count-nums">
                <span class="orl-count-big">${SLIDES.length}</span>
                <span class="orl-count-denom">สไลด์ Essential Frameworks · 1 ชม.</span>
              </div>
              <span class="orl-count-caption">สอดคล้อง Table Spec 6 ข้อ &amp; Case Discussion 1–3 · ทบทวน ${answeredCnt}/${QUIZ_ITEMS.length} ข้อ</span>
            </div>
            <div class="orl-topic-tags">
              <span class="orl-tag is-do">🏛️ WHO vs พ.ร.บ. 2550</span>
              <span class="orl-tag is-osmu">⭐ Quintuple Aim &amp; EQESaRR</span>
              <span class="orl-tag is-exam">🧩 6BB, CAS &amp; Results Chain</span>
              <span class="orl-tag is-ai">🧭 6W &amp; 7 Care Models</span>
            </div>
          </div>
        </div>
        <div class="orl-cover-foot">
          <button type="button" class="orl-cta-btn is-launch-quiz" data-hs2-act="start-slide-2">▶ เริ่มเข้าสู่สไลด์ที่ 02 &rarr;</button>
          <button type="button" class="orl-cta-btn is-lobby-expand" data-hs2-act="jump-quiz">🧠 แบบทดสอบทบทวน (6 ข้อ)</button>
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

            <div class="hs2-cover-lo-box">
              <div class="hs2-cover-lo-head">
                <span class="hs2-cover-lo-kicker">LEARNING OBJECTIVES · ALIGNED WITH TABLE SPEC &amp; CASE DISCUSSION</span>
              </div>
              <ol class="hs2-cover-lo-list">
                <li>
                  <span class="hs2-lo-num">1</span>
                  <div class="hs2-lo-body">
                    <strong>ขอบเขตของระบบสุขภาพ <span class="hs2-lo-tag">Spec 1</span></strong>
                    <span>จำแนกกิจกรรมใน/นอกระบบตามเกณฑ์ <em>Primary Intent</em> (WHO) การทำงานข้ามภาคส่วน และ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 ม.3</span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">2</span>
                  <div class="hs2-lo-body">
                    <strong>องค์ประกอบ หน้าที่ และเป้าหมายของระบบ <span class="hs2-lo-tag">Spec 2</span></strong>
                    <span>วิเคราะห์ปฏิสัมพันธ์สองทิศทางกับ SDH และไล่พัฒนาการกรอบคิด (<em>SPO &rarr; WHR 2000 &rarr; 5 Control Knobs</em>) สู่ <em>Quintuple Aim</em>, <code>CHE</code> และ <code>EQESaRR</code></span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">3</span>
                  <div class="hs2-lo-body">
                    <strong>การวินิจฉัยคอขวดด้วย WHO 6 Building Blocks <span class="hs2-lo-tag is-case">Spec 3 · Case 1</span></strong>
                    <span>จำแนกขอบเขตทั้ง 6 องค์ประกอบเพื่อจับคู่หลักฐานปัญหาของโรงพยาบาลชุมชนเข้ากับแนวทางแก้ไขเชิงระบบอย่างตรงจุด</span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">4</span>
                  <div class="hs2-lo-body">
                    <strong>พลวัตระบบซับซ้อน (CAS) และห่วงโซ่ผลลัพธ์ <span class="hs2-lo-tag is-case">Spec 4 · Case 1</span></strong>
                    <span>วิเคราะห์ผลสะท้อนกลับข้ามองค์ประกอบในฐานะ <em>CAS</em> (ไม่แก้แยกทีละกล่อง) และติดตามประเมินผลครบ 4 ขั้นของ <em>Results Chain</em></span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">5</span>
                  <div class="hs2-lo-body">
                    <strong>การเลือกรูปแบบการดูแลตามสภาวะโรคและขีดความสามารถพึ่งตนเอง <span class="hs2-lo-tag is-case">Spec 5 · Case 2–3</span></strong>
                    <span>จับคู่ผู้ป่วยเข้ากับ <em>7 Models of Care</em> (รวมข้อบ่งชี้ <em>Acute Care</em> แม้สัญญาณชีพปกติ) บนฐาน <em>SAP 2568</em> และปฐมภูมิเป็น Hub</span>
                  </div>
                </li>
                <li>
                  <span class="hs2-lo-num">6</span>
                  <div class="hs2-lo-body">
                    <strong>การออกแบบระบบการดูแลให้สอดคล้องกันตามกรอบ 6W <span class="hs2-lo-tag is-case">Spec 6 · Case 2–3</span></strong>
                    <span>เปรียบเทียบแนวทางการดูแล (<em>WHAT · WHY · HOW</em>: หลักการ กระบวนการ สถานที่/ส่งต่อสองทาง หุ้นส่วน <em>CCM</em> และ <em>ACP</em>/ผู้ดูแล)</span>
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
    if (slide.fwImg) {
      return `
        <article class="or-slide-canvas is-io-pitch is-fitted-fw-canvas" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)}">
          <div class="hs2-fw-ribbon">
            <div class="hs2-fw-ribbon-left">
              <span class="or-act-badge ${esc(slide.actClass || "")}">${esc(slide.actLabel || slide.sectionLabel)}</span>
              <span class="hs2-fw-ribbon-title">${slide.thaiSummaryHtml || esc(slide.title)}</span>
            </div>
            <div class="hs2-fw-ribbon-right">
              <span class="hs2-fw-ribbon-time">${esc(slide.timeWindow)}</span>
              <span class="hs2-fw-ribbon-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>
            </div>
          </div>
          <div class="hs2-fw-stage-body">
            <div class="hs2-fw-img-frame">
              <img class="hs2-fw-fitted-img" data-base-img="${esc(slide.fwImg)}" src="${IMG_BASE}/${esc(slide.fwImg)}?v=${ASSET_VER}" alt="${esc(slide.title)}" loading="eager" decoding="sync" />
            </div>
            ${slide.bottomStripHtml ? `<div class="hs2-fw-bottom-strip">${slide.bottomStripHtml}</div>` : ""}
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
          <span class="or-sld-foot-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>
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

  function goToSlide(idx, initialSubStep) {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, idx));
    state.transitionDir = clamped < state.slideIdx ? "prev" : "next";
    state.slideIdx = clamped;
    state.subStep = typeof initialSubStep === "number" ? Math.max(0, initialSubStep) : 0;
    state.zoomScale = 1;
    state.toolsMenuOpen = false;
    broadcastHostSlide();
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

  function printHandout() {
    state.autoPlay = false;
    state.toolsMenuOpen = false;
    clearAutoPlayTimer();
    const prevMode = state.viewMode;
    state.viewMode = "handout";
    document.body.classList.add("is-printing-hs2-deck");
    let pageRule = document.getElementById("hs2WidescreenPrintRule");
    if (!pageRule) {
      pageRule = document.createElement("style");
      pageRule.id = "hs2WidescreenPrintRule";
      document.head.appendChild(pageRule);
    }
    pageRule.textContent = `
      @page { size: 13.333in 7.5in !important; margin: 0 !important; }
      @media print {
        html, body { width: 13.333in !important; height: 7.5in !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.is-printing-hs2-deck > *:not(#hs2DeckModal) { display: none !important; }
        body.is-printing-hs2-deck #hs2DeckModal { position: static !important; background: #ffffff !important; }
        body.is-printing-hs2-deck .or-deck-topbar,
        body.is-printing-hs2-deck .or-deck-bottombar,
        body.is-printing-hs2-deck .or-notes-dock { display: none !important; }
        body.is-printing-hs2-deck .or-slide-canvas { width: 13.333in !important; height: 7.5in !important; max-width: 13.333in !important; max-height: 7.5in !important; margin: 0 !important; border: 0 !important; border-radius: 0 !important; break-after: page; page-break-after: always; }
        body.is-printing-hs2-deck .or-slide-canvas:last-child { break-after: auto; page-break-after: auto; }
      }
    `;
    renderModal();
    setTimeout(() => {
      fitAllVisibleCanvases();
      window.print();
      setTimeout(() => {
        document.body.classList.remove("is-printing-hs2-deck");
        if (pageRule && pageRule.parentNode) pageRule.parentNode.removeChild(pageRule);
        state.viewMode = prevMode;
        renderModal();
      }, 300);
    }, 180);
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

    const qrOverlayHtml = state.qrZoomOpen
      ? `<div class="orl-aux-backdrop" id="hs2QrZoomBackdrop" style="position:fixed;inset:0;z-index:1900;background:rgba(10,15,28,0.82);display:flex;align-items:center;justify-content:center;padding:20px"><div style="background:#ffffff;color:#0f172a;border-radius:24px;padding:26px 32px;max-width:460px;width:100%;text-align:center;box-shadow:0 24px 64px rgba(0,0,0,0.45);display:flex;flex-direction:column;gap:14px;align-items:center"><div style="width:100%;display:flex;justify-content:flex-end">${hs2UnavLightHtml}</div><div style="font-weight:800;font-size:18px;color:#1d4ed8">📱 สแกนซิงค์สไลด์สดคาบ HS2: Structure &amp; Models of Care</div><div style="width:280px;max-width:100%">${buildQrSvg(PROD_STUDENT_DECK_URL)}</div><code style="background:#eff6ff;color:#1e40af;padding:6px 14px;border-radius:999px;font-weight:700;font-size:14px">smartwoo.github.io/racm303-2569-student/#hs2</code><button type="button" class="or-tool-btn is-primary" id="hs2CloseQrZoomBtn" style="padding:0 22px;height:38px">ปิดหน้าต่าง QR (Esc)</button></div></div>`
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
              <button type="button" class="or-tool-btn" id="hs2QrOpenBtn" title="แสดง QR Code ซิงค์สไลด์สด"><span>📱 QR</span></button>
              <button type="button" class="or-tool-btn${state.clickerStage ? " is-active-toggle" : ""}" id="hs2ClickerStageBtn" title="Keynote Clicker Stage (C/F5)">${SVG.clicker} <span>Clicker</span></button>
              <button type="button" class="or-tool-btn is-io-theme-toggle" id="hs2IoThemeBtn"><span>${isIoDark ? "🌙 Dark" : "☀️ Light"}</span></button>
              ${ROLE === "faculty" ? `<button type="button" class="or-timer-pill${state.timerRunning && state.timerSeconds <= SESSION_LIMIT_SEC ? " is-running" : ""}${state.timerSeconds > SESSION_LIMIT_SEC ? " is-overtime" : ""}" id="hs2TimerBtn" data-hs2-timer-display>${formatTimer(state.timerSeconds)}</button>` : ""}
              <button type="button" class="or-tool-btn${state.showNotes ? " is-active-toggle" : ""}" id="hs2ToggleNotesBtn">${SVG.notes} <span>${esc(notesLabel)}</span></button>
              <a class="or-tool-btn" href="${PPTX_HREF}" download="RACM303_2569_HS2_Slides.pptx">${SVG.download} <span>.pptx</span></a>
              <a class="or-tool-btn" href="${PDF_HREF}" download="RACM303_2569_HS2_Slides.pdf">${SVG.download} <span>PDF</span></a>
              <button type="button" class="or-tool-btn" id="hs2PrintBtn">${SVG.print}</button>
              <button type="button" class="or-tool-btn" id="hs2HelpBtn" title="คู่มือปุ่มลัด Clicker (?)">?</button>
            </div>

            <div class="or-tools-menu-wrap">
              <button type="button" class="or-tool-btn or-compact-more-btn${state.toolsMenuOpen ? " is-active-toggle" : ""}" id="hs2MoreToolsBtn">${SVG.more}</button>
              <div class="or-tools-popover" ${state.toolsMenuOpen ? "" : "hidden"}>
                <button type="button" class="or-pop-item" id="hs2PopQrBtn"><span>📱 แสดง QR ซิงค์สไลด์สด</span></button>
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
              ${ROLE === "student" ? `<button type="button" class="or-follow-pill${state.followHost ? " is-on" : ""}" id="hs2FollowLiveBtn">📡 ${state.followHost ? "ซิงค์สด On" : "ซิงค์สด Off"}</button>` : `<span class="or-mini-chip">📡 Host Sync${cur.maxSubSteps ? ` · Step ${state.subStep + 1}/${cur.maxSubSteps}` : ""}</span>`}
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
        renderModal();
      });
    });
    modal.querySelectorAll("[data-hs2-sfilter]").forEach((btn) => {
      btn.addEventListener("click", () => { state.sorterFilter = btn.dataset.hs2Sfilter; renderModal(); });
    });
    modal.querySelectorAll("[data-hs2-jump]").forEach((btn) => {
      btn.addEventListener("click", () => { state.autoPlay = false; state.toolsMenuOpen = false; state.viewMode = "deck"; goToSlide(Number(btn.dataset.hs2Jump) || 0, 0); });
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
        else if (act === "zoom-qr") { state.qrZoomOpen = true; renderModal(); }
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
    if (h === "hs2" || h === "hs2-slides" || h === "hs2-quiz") {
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
    getSlides: () => SLIDES,
    getQuizItems: () => QUIZ_ITEMS,
    pptxHref: PPTX_HREF,
    pdfHref: PDF_HREF
  };

  function checkUrlAutoOpen() {
    const params = new URLSearchParams(window.location.search);
    const h = (window.location.hash || "").replace(/^#/, "").toLowerCase();
    if (
      params.get("page") === "hs2-slides" ||
      params.get("hs2_print") === "1" ||
      h === "hs2" ||
      h === "hs2-slides" ||
      h === "hs2-quiz"
    ) {
      setTimeout(() => {
        openDeck(0, {
          viewMode: params.get("hs2_print") === "1" ? "handout" : h === "hs2-quiz" ? "quiz" : "deck"
        });
      }, 60);
    }
  }

  window.addEventListener("hashchange", checkUrlAutoOpen);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", checkUrlAutoOpen);
  } else {
    checkUrlAutoOpen();
  }
})();
