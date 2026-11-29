/* ==========================================================================
   RACM 303 (2569) — HS2: Structure of Health Systems & Models of Care
   94-Slide 5-Stage Interactive 16:9 Widescreen Master Deck (Paired Frameworks + Trimmed Clinical VDO Triggers)
   Author & Lecturer: อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์
   Session: วันจันทร์ที่ 30 พฤศจิกายน 2569 · 08.30 – 09.30 น. · ห้อง 2C2-03
   ========================================================================== */
(function () {
  "use strict";

  const ROLE = window.PORTAL_ROLE === "faculty" ? "faculty" : "student";
  const ASSET_VER = "20261129hs2autofit";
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
    vdoClipMap: {},
    vdoPlayingSlideId: null,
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
        "overallSummaryHtml": "แผนภูมิแม่บทระบบสุขภาพรามาธิบดีแสดงภาพรวมว่า <strong>ระบบสุขภาพ (Health System)</strong> ตั้งอยู่ภายใต้บริบทมหภาคของ <strong>ปัจจัยกำหนดสุขภาพเชิงโครงสร้าง (Structural Determinants of Health [HS1])</strong> โดยมีวงกลมการสร้างเสริมสุขภาพ (<code>HP: Ottawa Strategies [HS4]</code>) แตกแขนงเป็น <strong>3 ลูกศรสีฟ้าที่ชี้จัดการคนละระดับ</strong> ได้แก่ <code>(1) Build Healthy Public Policy</code> ชี้จัดการระดับโครงสร้างมหภาค, <code>(2)–(3)</code> จัดการสิ่งแวดล้อมและชุมชน (<code>SDH &amp; CDoH</code>) และ <code>(4)</code> พัฒนาทักษะส่วนบุคคล ควบคู่กับชั้นการสาธารณสุขมูลฐาน 3 องค์ประกอบ (<code>PHC [HS5]</code>) และระบบบริการที่ยึดประชาชนเป็นศูนย์กลาง (<code>IPCHS</code>)",
        "anchorHtml": "<strong>เข็มทิศชุดวิชา RACM 303:</strong> <code>Structural Determinants [HS1]</code> โอบล้อม <code>Health System [★ HS2]</code> &middot; <code>HP [HS4]</code> แตก 3 ลูกศรสีฟ้าชี้จัดการ <code>Structural</code> vs. <code>Environment (SDH/CDoH)</code> vs. <code>Individual</code>",
        "keyPoints": [
            {
                "lead": "กรอบมหภาคนอกสุด — ปัจจัยกำหนดสุขภาพเชิงโครงสร้าง (Structural Determinants [HS1]):",
                "body": "ธรรมาภิบาล นโยบายเศรษฐกิจมหภาคและสังคม กฎหมาย/ภาษี ค่านิยมวัฒนธรรม และอิทธิพลเชิงพาณิชย์ (CDoH) โอบล้อมระบบสุขภาพทั้งหมด โดยกลยุทธ์ Ottawa ข้อที่ (1) Build Healthy Public Policy แตกแขนงออกมาชี้จัดการ ณ จุดโครงสร้างต้นน้ำนี้โดยตรง"
            },
            {
                "lead": "วงกลม HP แตกเป็น 3 ลูกศรสีฟ้า + 1 ลูกศรปรับระบบบริการ (Ottawa Charter 5 Action Strategies — HS4):",
                "body": "แยกเป้าหมายการขับเคลื่อนชัดเจน ได้แก่ ลูกศรที่ 1 (1) Build Healthy Public Policy ชี้จิ้มที่ระดับ Structural Determinants, ลูกศรที่ 2 (2) Create Supportive Environments & (3) Strengthen Community Action ชี้ลงสู่ชั้นสิ่งแวดล้อม SDH/CDoH, ลูกศรที่ 3 (4) Develop Personal Skills ชี้ลงสู่ระดับบุคคล และ (5) Reorient Health Services ชี้ปรับระบบบริการสุขภาพ (HSS)"
            },
            {
                "lead": "ชั้นกลไกการสาธารณสุขมูลฐาน 3 องค์ประกอบ (WHO PHC Layer — HS5):",
                "body": "เชื่อมขอบเขตระบบสุขภาพเข้ากับประชาชนและภาคส่วนอื่นผ่าน PHC 1 การเสริมพลังประชาชนและชุมชน (สีส้ม) PHC 2 นโยบายและการทำงานข้ามภาคส่วน (สีฟ้า) และ PHC 3 บริการปฐมภูมิและสาธารณสุขจำเป็น (สีเหลือง)"
            },
            {
                "lead": "ระบบบริการสุขภาพมุ่งสู่ EQESaRR และบริการที่ยึดประชาชนเป็นศูนย์กลาง (HSS & IPCHS — ★ HS2, HS3, HS6):",
                "body": "หลอมรวม Six Building Blocks [★ HS2] (และการคลังสุขภาพ [HS6]), การป้องกัน 1°–4° [HS1] และบทบาทภาครัฐ-เอกชนกับบทบาทแพทย์ [★ HS2] สู่คุณลักษณะ EQESaRR [HS3] โดยเชื่อมโรงพยาบาลและ 7 Models of Care เข้ากับหน่วยบริการปฐมภูมิ (5S–5M–5C [HS5])"
            }
        ],
        "notes": "สไลด์คู่ที่ 1 (S02–S03): ปักหมุดแผนที่ใหญ่ของชุดวิชา HS1–HS6 ใน RACM 303 ชี้ให้นักศึกษาเห็นว่า HS2 ในวันนี้คือแกนโครงสร้างและรูปแบบการบริบาลที่เชื่อม SDH/CDoH (HS1), EQESaRR (HS3), Ottawa Charter 5 Verbs (HS4), 3 PHC Components + PCU 5S-5M-5C (HS5) และ Health Financing (HS6) เข้าด้วยกัน"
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
        "overallSummaryHtml": "การแพทย์ยุคใหม่ไม่อาจพึ่งพาเพียงวิทยาศาสตร์พื้นฐานและทักษะคลินิกข้างเตียงได้อีกต่อไป แต่ต้องอาศัย <strong>Health Systems Science</strong> เป็นเสาหลักที่สามเพื่อให้แพทย์เข้าใจความเชื่อมโยงของระบบที่กำหนดผลลัพธ์ของผู้ป่วย การเข้าใจระบบต้องก้าวข้ามการแยกส่วนแบบกองชิ้นส่วน (<em>Heap</em>) ไปสู่การมององค์รวมที่มีบูรณภาพ (<em>System Integrity</em>) ผ่านการคิดเชิงระบบทั้ง 3 มิติ คือ คิดครบ คิดลึก และคิดยาว",
        "anchorHtml": "<strong>รากฐานความคิดแพทย์ยุคใหม่:</strong> <code>Basic + Clinical + Health Systems Science</code> (Skochelak, 2017; Ackoff; Meadows, 2008)",
        "keyPoints": [
            {
                "lead": "เสาหลักที่ 3 ของการศึกษาแพทยศาสตร์ (Health Systems Science — Skochelak, 2017):",
                "body": "ผสานความรู้วิทยาศาสตร์พื้นฐาน (Basic Science) และเวชศาสตร์คลินิก (Clinical Science) เข้ากับศาสตร์ระบบสุขภาพ เพื่อให้แพทย์ทุกคนทำหน้าที่เป็นทั้งผู้รักษา ผู้ประสานระบบ และผู้นำการเปลี่ยนแปลง (Change Agent)"
            },
            {
                "lead": "ความต่างระหว่าง 'กองสิ่งของ' กับ 'ระบบ' (A Heap vs. A System — Russell Ackoff):",
                "body": "ชิ้นส่วนรถยนต์ที่กองรวมกันไม่สามารถพาผู้โดยสารเคลื่อนที่จากจุด A ไปจุด B ได้ คุณสมบัติของระบบจึงไม่ได้เกิดจากผลรวมของชิ้นส่วน แต่เกิดจาก 'ปฏิสัมพันธ์ระหว่างองค์ประกอบ' และการหั่นระบบออกเป็นส่วนย่อยย่อมทำลายหน้าที่ของระบบ (System Integrity)"
            },
            {
                "lead": "4 ขั้นตอนในการทำความเข้าใจระบบ (Meadows, 2008):",
                "body": "ระบุองค์ประกอบย่อย (Elements) ➔ วิเคราะห์ความเชื่อมโยง (Interconnections) ➔ ประเมินหน้าที่และเป้าประสงค์จริง (Purpose) ➔ สังเกตพฤติกรรมอุบัติใหม่ของทั้งระบบ (Emergent Behavior)"
            },
            {
                "lead": "การคิดเชิงระบบ 3 มิติใต้ภูเขาน้ำแข็ง (คิดครบ · คิดลึก · คิดยาว):",
                "body": "คิดครบทั้งภาพใหญ่ความสัมพันธ์ไม่เชิงเส้น คิดลึกลงไปถึงโครงสร้างแรงจูงใจและแบบแผนความคิดใต้ปรากฏการณ์ และคิดยาวถึงพลวัตป้อนกลับและผลข้างเคียงระยะยาวแทนการแก้ปัญหาเฉพาะหน้าทีละจุด"
            }
        ],
        "notes": "สไลด์คู่ที่ 2 (S04–S05): สังเคราะห์เนื้อหาจาก Lecture 1.1 Overview และ Structure & Functions (Skochelak 2017, Ackoff Car Analogy, Kauffmann Cow System Integrity, และภูเขาน้ำแข็งการคิดเชิงระบบ คิดครบ-คิดลึก-คิดยาว)"
    },
    {
        "id": "what-is-system-cipo",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "",
        "actLabel": "STAGE 1 · ANATOMY (WHAT) × PHYSIOLOGY (HOW) · CIPO",
        "timeA": "08.33 – 08.34 น.",
        "timeB": "08.34 – 08.35 น.",
        "title": "กายวิภาค × สรีรวิทยาของระบบสุขภาพ และตัวแบบการวิเคราะห์เชิงระบบ CIPO (Context · Input · Process · Output)",
        "fwImg": "hs2/hd_what_is_system_cipo.jpg",
        "overallSummaryHtml": "ตามตัวแบบ <code>CIPO</code> (Scheerens &amp; Bosker, 1997) การวิเคราะห์ระบบสุขภาพต้องแยกแยะให้ชัดระหว่าง <strong>โครงสร้าง (Structure = What?)</strong> ซึ่งเปรียบเสมือนกายวิภาคศาสตร์ กับ <strong>หน้าที่และรูปแบบการจัดบริการ (Functions &amp; Care Models = How?)</strong> ซึ่งเปรียบเสมือนสรีรวิทยา ที่ร้อยเรียงปัจจัยนำเข้าภายใต้บริบทแวดล้อมและเส้นแบ่งขอบเขตระบบ เพื่อมุ่งบรรลุ <strong>เป้าหมายทางสุขภาพ (Goals = Why?)</strong>",
        "anchorHtml": "<strong>หัวใจการวิเคราะห์ระบบ:</strong> <code>Structure = What?</code> &times; <code>Functions / Care Model = How?</code> &rarr; <code>Goals = Why?</code>",
        "keyPoints": [
            {
                "lead": "กายวิภาคศาสตร์เทียบกับสรีรวิทยาของระบบสุขภาพ (Anatomy vs. Physiology):",
                "body": "โครงสร้าง (Structure = What?) คือองค์ประกอบและทรัพยากร เช่น ทีมดูแล คลินิกปฐมภูมิ โรงพยาบาล และเครือข่ายกำกับดูแล ส่วนหน้าที่ (Functions = How?) คือกระบวนการขับเคลื่อนทรัพยากรเหล่านั้นให้เกิดบริการและผลลัพธ์ (Why?)"
            },
            {
                "lead": "ตัวแบบ CIPO และเส้นแบ่งขอบเขตระบบ (System Boundary):",
                "body": "บริบทแวดล้อม (Context & SDH) ล้อมรอบการแปลงปัจจัยนำเข้า (Input) ผ่านกระบวนการจัดบริการ (Process) สู่ผลผลิตและผลลัพธ์ (Output) โดยมีเกณฑ์เส้นแบ่งขอบเขตเป็นตัวชี้วัดว่าสิ่งใดอยู่ในหรือนอกระบบ"
            },
            {
                "lead": "อุปมาการปรุงอาหาร: วัตถุดิบชุดเดียวกันแต่กระบวนการต่างกัน ให้ผลลัพธ์คนละเมนู:",
                "body": "แม้มีปัจจัยนำเข้าชุดเดียวกัน (เช่น ไข่ หมูสับ กระทะ หรือแพทย์ พยาบาล และยา) แต่หากความต้องการของผู้ป่วยต่างกัน ระบบต้องออกแบบ 'กระบวนการจัดบริการ (Process = Model of Care)' ให้ต่างกันเพื่อตอบโจทย์เฉพาะกลุ่ม"
            }
        ],
        "notes": "สไลด์คู่ที่ 3 (S06–S07): เชื่อมแนวคิด Anatomy (What) × Physiology (How) → Goals (Why) และอุปมาการทำอาหาร (Inputs → Process → Outputs) จากสไลด์อาจารย์ณัฐวุฒิ/บวรศม เข้ากับตัวแบบ CIPO"
    },
    {
        "id": "who-me-results-chain",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "",
        "actLabel": "STAGE 1 · RESULTS CHAIN (INPUT → PROCESS → OUTPUT → OUTCOME → IMPACT)",
        "timeA": "08.35 – 08.35 น.",
        "timeB": "08.35 – 08.36 น.",
        "title": "ห่วงโซ่การติดตามและประเมินผลระบบสุขภาพ 4 ขั้น (WHO M&E Results Chain & Theory of Change · Case 1)",
        "fwImg": "hs2/hd_concise_fig04.jpg",
        "overallSummaryHtml": "การประเมินว่าการปรับปรุงระบบสุขภาพได้ผลจริงหรือไม่ต้องใช้กรอบ <strong>ห่วงโซ่ผลลัพธ์ 4 ขั้นของ WHO (2010)</strong> หรือทฤษฎีการเปลี่ยนแปลง (<em>Theory of Change</em>) ที่ไล่เรียงตามลำดับเหตุผลและกรอบเวลา ตั้งแต่ปัจจัยนำเข้าและกระบวนการ ผลผลิต ผลลัพธ์ ไปจนถึงผลกระทบระยะยาว เพื่อป้องกันความผิดพลาดจากการเลือกตัวชี้วัดผิดระดับเวลา เช่น การหวังผลลดอัตราตายภายในไม่กี่สัปดาห์หลังเริ่มโครงการ",
        "anchorHtml": "<strong>ตอบ LO 4 (Spec 4 · Case 1):</strong> จับคู่ตัวชี้วัดให้ตรงระดับเวลา <code>Inputs/Processes</code> &rarr; <code>Outputs</code> &rarr; <code>Outcomes</code> &rarr; <code>Impact</code>",
        "keyPoints": [
            {
                "lead": "ขั้นที่ 1 และ 2 — ปัจจัยนำเข้า/กระบวนการ สู่ผลผลิตระยะสั้น (Inputs & Processes ➔ Outputs):",
                "body": "วัดทรัพยากรและกิจกรรมที่ทำ (เช่น งบประมาณ บุคลากร การจัดระบบคลังยา) และสิ่งที่เกิดขึ้นทันทีหลังทำกิจกรรมในระยะเป็นสัปดาห์ถึงเดือน เช่น อัตราความพร้อมมียาจำเป็นไม่ขาดคราว และสัดส่วนหน่วยบริการที่เชื่อมข้อมูลสำเร็จ"
            },
            {
                "lead": "ขั้นที่ 3 — ผลลัพธ์ระดับกลางเมื่อประชาชนนำบริการไปใช้จริง (Outcomes):",
                "body": "วัดในระยะหลายเดือนถึง 1–3 ปี เช่น ความครอบคลุมของการรับยาต่อเนื่อง (Effective coverage) พฤติกรรมความร่วมมือในการใช้ยา และสัดส่วนผู้ป่วยที่ควบคุมระดับ HbA1c หรือความดันโลหิตได้ตามเกณฑ์"
            },
            {
                "lead": "ขั้นที่ 4 — ผลกระทบระยะยาวระดับประชากร (Impact):",
                "body": "วัดในระยะยาวหลายปี เช่น การลดอุบัติการณ์โรคหลอดเลือดสมอง ภาวะไตวายเรื้อรัง อัตราตายก่อนวัยอันควร ความเป็นธรรมทางสุขภาพ และการลดรายจ่ายสุขภาพวิกฤตของครัวเรือน"
            }
        ],
        "notes": "สไลด์คู่ที่ 12 (S24–S25): เชื่อมแผนภาพ Theory of Change / Results Chain (HITAP & WHO 2010) เพื่อใช้ตอบคำถามออกแบบ M&E ใน Case 1"
    },
    {
        "id": "boundaries-who-vs-thai",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "is-act-1",
        "actLabel": "STAGE 1 · LO 1 · SYSTEM BOUNDARY (WHO vs. พ.ร.บ. 2550)",
        "timeA": "08.36 – 08.36 น.",
        "timeB": "08.36 – 08.37 น.",
        "title": "เกณฑ์ขีดเส้นขอบเขตระบบสุขภาพ 3 วงซ้อน (WHO Primary Intent vs. Intersectoral Action vs. พ.ร.บ. 2550 ม.3)",
        "fwImg": "hs2/hd_boundaries.jpg",
        "overallSummaryHtml": "การกำหนดว่ากิจกรรมใดอยู่ในระบบสุขภาพขึ้นอยู่กับ 'เกณฑ์เส้นแบ่งขอบเขต' ที่เลือกใช้ โดยองค์การอนามัยโลก (WHO, 2000) ใช้เกณฑ์ <strong>เจตนาหลักเพื่อสุขภาพ (Primary Intent)</strong> ซึ่งกว้างกว่าระบบบริการทางการแพทย์แต่ไม่รวมกิจกรรมเศรษฐกิจหรือการศึกษาทั่วไป ขณะที่ <strong>พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3</strong> ขยายขอบเขตกว้างที่สุดให้ครอบคลุมระบบความสัมพันธ์ทั้งมวลที่เกี่ยวข้องกับสุขภาพทุกมิติ",
        "anchorHtml": "<strong>ตอบ LO 1 (Spec 1):</strong> จำแนกแม่นยำระหว่าง <code>HSS</code> &subset; <code>WHO Primary Intent</code> &subset; <code>พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 ม.3</code>",
        "keyPoints": [
            {
                "lead": "วงในสุด — ระบบบริการสุขภาพ (Health Services System):",
                "body": "ครอบคลุมเฉพาะการจัดบริการทางคลินิกและสาธารณสุขโดยบุคลากรและสถานพยาบาล ทั้งการสร้างเสริม ป้องกัน รักษา ฟื้นฟู และประคับประคอง"
            },
            {
                "lead": "วงกลาง — ระบบสุขภาพตามเกณฑ์เจตนาหลักของ WHO (Primary Intent, 2000):",
                "body": "นับรวมองค์กร บุคคล และกิจกรรมทั้งหมดที่มีวัตถุประสงค์หลักเพื่อสร้าง ซ่อม หรือรักษาสุขภาพ เช่น มารดาดูแลบุตรป่วยที่บ้านและกฎหมายหมวกนิรภัย ส่วนโรงเรียนหรือการค้าทั่วไปอยู่นอกวงแต่เชื่อมผ่านการทำงานข้ามภาคส่วน (Intersectoral Action)"
            },
            {
                "lead": "วงนอกสุด — พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3 (กว้างที่สุด):",
                "body": "นิยามเป็น 'ระบบความสัมพันธ์ทั้งมวลที่เกี่ยวข้องกับสุขภาพ' กาย จิต สังคม และปัญญา จึงนับรวมกิจกรรมเชิงพาณิชย์ที่มีผลกระทบต่อสุขภาพด้วย เช่น ร้านอาหารปรับสูตรลดโซเดียมเพื่อเพิ่มยอดขาย"
            }
        ],
        "notes": "สไลด์คู่ที่ 4 (S08–S09): ตอบโจทย์ Spec 1 และข้อสอบคลาสสิกเรื่องมารดาดูแลลูกที่บ้าน กฎหมายจราจร การศึกษาทั่วไป และร้านอาหารลดโซเดียมเพื่อการค้า"
    },
    {
        "id": "sdh-bidirectional",
        "section": "stage1",
        "sectionLabel": "Stage 1 · Concept of Systems",
        "actClass": "is-act-1",
        "actLabel": "STAGE 1 · LO 2 · 2-WAY INTERACTION WITH SDH & CDoH",
        "timeA": "08.37 – 08.37 น.",
        "timeB": "08.37 – 08.38 น.",
        "title": "ปฏิสัมพันธ์สองทิศทางระหว่างระบบบริการสุขภาพกับปัจจัยกำหนดสุขภาพทางสังคมและพาณิชย์ (SDH & CDoH)",
        "fwImg": "hs2/hd_concise_fig01.jpg",
        "overallSummaryHtml": "ตามกรอบคณะกรรมาธิการปัจจัยกำหนดสุขภาพทางสังคมของ WHO (Solar &amp; Irwin, 2010) ระบบบริการสุขภาพไม่ได้เป็นเพียงผู้ตั้งรับความเจ็บป่วยที่เกิดจาก <code>SDH</code> เท่านั้น แต่ตัวระบบบริการสุขภาพเองยังทำหน้าที่เป็นหนึ่งในปัจจัยกำหนดสุขภาพขั้นกลางที่ส่งผลสะท้อนกลับได้ทั้งสองทิศทาง คือช่วยบรรเทาความเหลื่อมล้ำเมื่อเข้าถึงได้อย่างเป็นธรรม หรือกลับซ้ำเติมความยากจนเมื่อผลักภาระค่าใช้จ่ายให้ครัวเรือน",
        "anchorHtml": "<strong>ตอบ LO 2 (Spec 2):</strong> วิเคราะห์ <code>2-Way Interaction</code> ระหว่างโครงสร้างสังคม/เศรษฐกิจ กับการออกแบบระบบบริการสุขภาพ",
        "keyPoints": [
            {
                "lead": "ทิศทางที่ 1 — ปัจจัยกำหนดสุขภาพต้นน้ำส่งผลต่อภาระโรคและการเข้าถึงบริการ (SDH ➔ Health & HSS):",
                "body": "ฐานะเศรษฐกิจ อาชีพ การศึกษา สภาพแวดล้อมที่อยู่อาศัย และอิทธิพลเชิงพาณิชย์ (CDoH) กำหนดความเสี่ยงต่อการเกิดโรคและอุปสรรคในการมารับบริการของผู้ป่วยแต่ละกลุ่ม"
            },
            {
                "lead": "ทิศทางที่ 2 (เชิงบวก) — ระบบบริการที่เข้มแข็งช่วยลดผลกระทบความเหลื่อมล้ำ (HSS Buffer Effect):",
                "body": "การจัดบริการปฐมภูมิเชิงรุกและหลักประกันสุขภาพถ้วนหน้าช่วยป้องกันความพิการและลดช่องว่างผลลัพธ์ทางสุขภาพระหว่างกลุ่มเศรษฐานะต่างกัน"
            },
            {
                "lead": "ทิศทางที่ 2 (เชิงลบ) — ระบบบริการที่แยกส่วนอาจย้อนซ้ำเติมความยากจน (Medical Impoverishment):",
                "body": "หากระบบเรียกเก็บเงินหน้างานสูงหรือผลักค่ายาและค่าเดินทางให้ผู้ป่วยจ่ายเอง (OOP) ความเจ็บป่วยจะฉุดครัวเรือนให้ล้มละลายและสูญเสียรายได้ย้อนกลับไปทำลาย SDH เดิม"
            }
        ],
        "notes": "สไลด์คู่ที่ 5 (S10–S11): เน้นความสัมพันธ์สองทางระหว่าง HSS กับ SDH ตาม Solar & Irwin (2010) และเอกสารคำสอนรามาธิบดี"
    },
    {
        "id": "fw-evolution-timeline",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · 6-ERA FRAMEWORK EVOLUTION (1966–2024)",
        "timeA": "08.38 – 08.39 น.",
        "timeB": "08.39 – 08.39 น.",
        "title": "วิวัฒนาการกรอบแนวคิดระบบสุขภาพ 6 ยุค (ค.ศ. 1966 – 2022): จากคุณภาพคลินิกสู่ระบบปรับตัวซับซ้อนและคุณค่า",
        "fwImg": "hs2/hd_fw_evolution_timeline.jpg",
        "overallSummaryHtml": "กรอบแนวคิดระบบสุขภาพไม่ได้เกิดขึ้นแบบแยกขาดจากกัน แต่พัฒนาต่อเนื่องถึง 6 ยุคตลอดกว่าครึ่งศตวรรษ เพื่ออุดจุดบอดของยุคก่อนหน้า เริ่มจากการวัดคุณภาพระดับสถานพยาบาลของ Donabedian สู่การกำหนดหน้าที่และเป้าหมายระดับชาติ (WHR 2000) กลไกปุ่มปรับนโยบาย (Control Knobs) องค์ประกอบพื้นฐาน 6 ด้าน (WHO 6BB) พลวัตระบบซับซ้อน (CAS) และระบบสุขภาพคุณภาพสูงที่มุ่งเน้นคุณค่าและความเป็นธรรม (Quintuple Aim)",
        "anchorHtml": "<strong>พัฒนาการทางความคิด (Spec 2–4):</strong> <code>SPO (1966)</code> &rarr; <code>WHR 2000</code> &rarr; <code>Control Knobs (2004)</code> &rarr; <code>6BB (2007)</code> &rarr; <code>CAS</code> &rarr; <code>HQSS / Quintuple Aim</code>",
        "keyPoints": [
            {
                "lead": "ยุคบุกเบิกคุณภาพบริการสู่หน้าที่ระดับมหภาค (ค.ศ. 1966 ➔ 2000):",
                "body": "Donabedian (1966) วางรากฐาน Structure–Process–Outcome ในระดับคลินิก ก่อนที่ WHO World Health Report 2000 จะยกระดับสู่ 4 หน้าที่หลักและ 3 เป้าหมายคุณค่าในตัวของระบบสุขภาพระดับประเทศ (ทั้งค่าเฉลี่ยและความเป็นธรรม)"
            },
            {
                "lead": "ยุคกลไกการปฏิรูปและรายการโครงสร้างหลัก (ค.ศ. 2004 ➔ 2007):",
                "body": "Roberts, Hsiao และคณะ (2004) เสนอ 5 Control Knobs เพื่อชี้คานงัดเชิงนโยบายและตัววัดขั้นกลาง ขณะที่ WHO (2007) จัดหมวดหมู่โครงสร้างระบบบริการเป็น 6 Building Blocks ที่สื่อสารและตรวจเช็กความพร้อมได้ง่าย"
            },
            {
                "lead": "ยุคพลวัตระบบซับซ้อนสู่ระบบคุณภาพสูงเน้นคุณค่า (ค.ศ. 2009 ➔ 2022):",
                "body": "de Savigny & Adam (2009) และ Atun (2012) ชี้ว่าทั้ง 6 บล็อกเชื่อมโยงไม่เชิงเส้นแบบ CAS และต่อยอดสู่ High-Quality Health System (Kruk, 2018) และ Quintuple Aim (2022) ที่ยึดผลลัพธ์ที่มีคุณค่าต่อประชาชนและความเป็นธรรมเป็นแกนกลาง"
            }
        ],
        "notes": "สไลด์คู่ที่ 7 (S14–S15): แผนที่เวลา 6 ยุค ทำให้นักศึกษาเห็นเหตุผลเชิงวิวัฒนาการว่าทำไมจึงต้องเรียนทั้ง WHR 2000, Control Knobs, 6BB, CAS, Kruk 2018 และ Quintuple Aim"
    },
    {
        "id": "whr2000-functions-objectives",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · ERA 2000 · WHO WORLD HEALTH REPORT 2000",
        "timeA": "08.39 – 08.40 น.",
        "timeB": "08.40 – 08.41 น.",
        "title": "ยุค ค.ศ. 2000 · WHO World Health Report 2000: 4 หน้าที่หลัก (Functions = How) สู่ 3 เป้าหมายร่วม (Goals = Why)",
        "fwImg": "hs2/hs2_nb_whr2000_hd.jpg",
        "overallSummaryHtml": "รายงานสุขภาพโลก ค.ศ. 2000 ขององค์การอนามัยโลกเปลี่ยนวิธีประเมินระบบสุขภาพจากการนับทรัพยากรนำเข้า มาเป็นการวิเคราะห์ว่า <strong>ระบบทำหน้าที่หลัก 4 ประการอย่างไร (Means / How)</strong> เพื่อบรรลุ <strong>เป้าหมายคุณค่าในตัว 3 ประการ (Ultimate Ends / Why)</strong> โดยต้องประเมินควบคู่กันเสมอทั้งในมิติ 'ระดับค่าเฉลี่ยโดยรวม' และ 'การกระจายตัวอย่างเป็นธรรมในสังคม'",
        "anchorHtml": "<strong>รากฐาน Functions &amp; Mutual Goals (Spec 2):</strong> 4 หน้าที่หลักขับเคลื่อนสู่ สุขภาพดี · ตอบสนองความคาดหวัง · การร่วมจ่ายที่เป็นธรรม",
        "keyPoints": [
            {
                "lead": "หน้าที่หลัก 4 ประการของระบบสุขภาพ (Four Core Functions = How):",
                "body": "ประกอบด้วย (1) การอภิบาลกำกับทิศทาง (Stewardship) (2) การสร้างและลงทุนทรัพยากรบุคคล-ความรู้-เทคโนโลยี (Creating Resources) (3) การคลังสุขภาพทั้งจัดเก็บ รวมความเสี่ยง และจัดซื้อบริการ (Financing) และ (4) การจัดบริการส่วนบุคคลและประชากร (Delivering Services)"
            },
            {
                "lead": "เป้าหมายร่วมอันมีคุณค่าในตัว 3 ประการ (Three Intrinsic Objectives = Why):",
                "body": "ได้แก่ (1) สุขภาวะของประชากรดีขึ้น (Good Health) (2) การตอบสนองต่อความคาดหวังอันชอบธรรมที่ไม่ใช่ทางคลินิก เช่น ศักดิ์ศรี ความลับ และการมีส่วนร่วมตัดสินใจ (Responsiveness) และ (3) ความเป็นธรรมในการร่วมจ่ายและคุ้มครองความเสี่ยงทางการเงิน (Fair Financial Contribution)"
            },
            {
                "lead": "วัดทั้งค่าเฉลี่ยและความเหลื่อมล้ำ (Level & Equity):",
                "body": "ระบบที่ค่าเฉลี่ยอายุคาดเฉลี่ยสูงแต่ทิ้งกลุ่มเปราะบางไว้ข้างหลัง ถือว่ายังไม่บรรลุเป้าหมายของ WHR 2000"
            }
        ],
        "notes": "สไลด์คู่ที่ 8 (S16–S17): ภาพ WHR 2000 ฉบับคมชัดสูง เชื่อมกับสไลด์ Functions & Mutual Goals ในเอกสารสอนของอาจารย์ณัฐวุฒิ"
    },
    {
        "id": "control-knobs-2004",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · ERA 2004 · FIVE CONTROL KNOBS (ROBERTS ET AL.)",
        "timeA": "08.41 – 08.41 น.",
        "timeB": "08.41 – 08.42 น.",
        "title": "ยุค ค.ศ. 2004 · Five Control Knobs (Roberts, Hsiao et al.): 5 ปุ่มปรับนโยบายและสะพานตัววัดสมรรถนะขั้นกลาง",
        "fwImg": "hs2/hs2_nb_control_knobs_2004.jpg",
        "overallSummaryHtml": "กรอบแนวคิดปุ่มปรับเชิงนโยบาย 5 ด้านของมหาวิทยาลัยฮาร์วาร์ดและธนาคารโลก (Roberts, Hsiao, Berman, &amp; Reich, 2004) เปรียบผู้กำหนดนโยบายเสมือนวิศวกรที่หมุน <strong>ปุ่มปรับเชิงโครงสร้างและพฤติกรรม 5 ปุ่ม</strong> ซึ่งไม่สามารถกระโดดไปเปลี่ยนผลลัพธ์ประชากรได้โดยตรง แต่ต้องส่งผลผ่าน <strong>มาตรวัดสมรรถนะขั้นกลาง 3 ด้าน (Efficiency · Quality · Access)</strong> ก่อนจึงจะยกระดับเป้าหมายสูงสุดของประชากรเป้าหมายได้จริง",
        "anchorHtml": "<strong>กลไกการปฏิรูประบบ (Spec 2 · Quiz ข้อ 2):</strong> <code>5 Policy Knobs</code> &rarr; <code>Efficiency · Quality · Access</code> &rarr; <code>3 Population Goals</code>",
        "keyPoints": [
            {
                "lead": "ปุ่มปรับเชิงนโยบาย 5 ด้านที่รัฐและผู้นำระบบหมุนปรับได้จริง (5 Adjustable Control Knobs):",
                "body": "",
                "subBullets": [
                    "<em>1. Financing (การคลัง):</em> วิธีระดมทุน รวมกองทุนความเสี่ยง และจัดสรรงบประมาณ",
                    "<em>2. Payment (การจ่ายเงินผู้ให้บริการ):</em> กลไกสร้างแรงจูงใจ เช่น Capitation, DRG หรือ Fee-for-Service",
                    "<em>3. Organization (การจัดองค์กร):</em> สัดส่วนรัฐ–เอกชน การกระจายอำนาจ และการบริหารจัดการภายในหน่วยบริการ",
                    "<em>4. Regulation (การกำกับดูแล):</em> กฎหมาย มาตรฐานวิชาชีพ การขึ้นทะเบียน และการรับรองคุณภาพ",
                    "<em>5. Behavior (การปรับพฤติกรรม):</em> การสื่อสารข้อมูลและการจูงใจการตัดสินใจของทั้งประชาชนและบุคลากร"
                ]
            },
            {
                "lead": "สะพานเชื่อมเชิงสาเหตุผ่านสมรรถนะขั้นกลาง 3 มาตรวัด (Intermediate Performance Measures):",
                "body": "การปรับปุ่มใดๆ ต้องทำให้เกิดประสิทธิภาพ (Efficiency) คุณภาพความปลอดภัย (Quality) และการเข้าถึงที่ปราศจากอุปสรรค (Access) เสียก่อน จึงจะบรรลุสถานะสุขภาพ ความพึงพอใจ และการคุ้มครองความเสี่ยงของประชากรเป้าหมาย"
            }
        ],
        "notes": "สไลด์คู่ที่ 9 (S18–S19): แผนภาพลูกบิดหมุน 5 ปุ่มและหน้าปัดมาตรวัดตามต้นฉบับ Roberts, Hsiao et al. (2004) Getting Health Reform Right"
    },
    {
        "id": "who-6bb-p4p-systems-pathway",
        "title": "ยุค ค.ศ. 2007 → 2009 · WHO Six Building Blocks และทางเดินผลกระทบ P4P แบบเชิงเส้นเทียบกับเชิงระบบ (de Savigny & Adam, 2009)",
        "fwImg": "hs2/hs2_nb_p4p_systems_pathway.jpg",
        "overallSummaryHtml": "กรอบ <strong>WHO Six Building Blocks (2007)</strong> จัดหมวดหมู่องค์ประกอบพื้นฐานของระบบสุขภาพเป็น 6 ด้านที่นำไปสู่เป้าหมายสูงสุด 4 ประการ แต่ <strong>de Savigny &amp; Adam (2009)</strong> ชี้ให้เห็นว่าเมื่อนำมาตรการเชิงนโยบาย เช่น การจ่ายเงินตามผลลัพธ์ (<code>Pay-for-Performance: P4P</code>) เข้ามากระตุ้น ระบบจะไม่ทำงานเป็นเส้นตรงจากกล่องการคลังไปสู่การจัดบริการเพียงเส้นเดียว (<code>Figure 3.1</code>) แต่จะส่งคลื่นผลกระทบทั้งทางบวกและทางลบกระจายข้ามทั้ง 6 บล็อกพร้อมกัน (<code>Figure 3.2</code>) โดยมีประชาชน (<code>PEOPLE</code>) เป็นแกนกลาง",
        "anchorHtml": "<strong>บทพิสูจน์ Systems Thinking (WHO, 2009):</strong> เทียบสมมติฐานเส้นตรง <code>Fig 3.1</code> กับผลสะท้อนจริงข้ามทั้ง 6 บล็อก <code>Fig 3.2</code>",
        "keyPoints": [
            {
                "lead": "โครงสร้างพื้นฐาน 6 องค์ประกอบสู่เป้าหมาย 4 ประการ (Classic WHO 2007 Framework):",
                "body": "จัดระเบียบการวิเคราะห์เป็น Service Delivery, Health Workforce, Information, Medical Products/Vaccines/Technologies, Financing และ Leadership/Governance เพื่อยกระดับสุขภาพ ความตอบสนอง การคุ้มครองทางการเงิน และประสิทธิภาพ"
            },
            {
                "lead": "ภาพลวงตาของการคิดแบบเส้นตรงแยกส่วน (Linear Thinking — Figure 3.1):",
                "body": "ผู้กำหนดนโยบายมักสมมติว่าการใช้กลไกการเงิน P4P จะส่งผลตรงไปเพิ่มปริมาณและคุณภาพการจัดบริการ แล้วทำให้สุขภาพประชาชนดีขึ้นทันทีโดยไม่กระทบองค์ประกอบอื่น"
            },
            {
                "lead": "ความจริงเชิงระบบของมาตรการ P4P ข้ามทั้ง 6 บล็อก (Systems Perspective — Figure 3.2):",
                "body": "แรงจูงใจทางการเงินอาจกระตุ้นแรงจูงใจและการคงอยู่ในพื้นที่ชนบทของบุคลากร (+Motivation/+Retention) แต่อาจก่อผลข้างเคียงให้เกิดการรายงานข้อมูลเกินจริงในระบบสารสนเทศ (+/-Improve/over report) เลือกดูแลเฉพาะโรคที่ได้แต้ม และกระทบความไว้วางใจด้านธรรมาภิบาล"
            }
        ],
        "notes": "สไลด์คู่ WHO 2007 6BB ประกบ Figure 3.1 & Figure 3.2 (de Savigny & Adam, 2009 Systems Thinking for Health Systems Strengthening) ตามภาพต้นฉบับที่อาจารย์ระบุ",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · ERA 2007–2009 · 6BB & P4P SYSTEMS PATHWAY",
        "timeA": "08.42 – 08.42 น.",
        "timeB": "08.42 – 08.43 น."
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
        "overallSummaryHtml": "กรอบ <strong>WHO Six Building Blocks (2007)</strong> จัดระเบียบโครงสร้างพื้นฐานของระบบบริการสุขภาพออกเป็น 6 องค์ประกอบที่ชัดเจนระหว่าง ฝั่งการบริหารทรัพยากรและระบบ ('คน–เงิน–ของ–ข้อมูล–การอภิบาล') กับฝั่งการส่งมอบบริการ แต่เมื่อนำไปใช้จริงต้องมองผ่านแว่น <strong>ระบบปรับตัวซับซ้อน (Complex Adaptive System: CAS)</strong> ที่มีประชาชนอยู่ตรงกลางและตอบสนองแบบไม่เชิงเส้นภายใต้บริบทแวดล้อม 8 ด้าน",
        "anchorHtml": "<strong>ตอบ LO 3–4 (Spec 3–4 · Case 1):</strong> แยกแยะ <code>6 Building Blocks</code> และเข้าใจพลวัต <code>CAS</code> ภายใต้บริบทแวดล้อม",
        "keyPoints": [
            {
                "lead": "โครงสร้างพื้นฐาน 6 องค์ประกอบของระบบบริการสุขภาพ (WHO Six Building Blocks):",
                "body": "แบ่งเป็นกลไกหนุนเสริมและบริหารระบบ 5 ด้าน ได้แก่ ภาวะผู้นำและการอภิบาล (การจัดการระบบ) การคลังสุขภาพ (เงิน) กำลังคนด้านสุขภาพ (คน) ยาและเทคโนโลยี (ของ) และสารสนเทศสุขภาพ (ข้อมูล) ที่หล่อเลี้ยงองค์ประกอบที่ 6 คือ การจัดบริการสุขภาพ (การส่งมอบบริการ)"
            },
            {
                "lead": "ประชาชนเป็นศูนย์กลาง ไม่ใช่ผู้รับบริการเชิงรับ (People at the Center — de Savigny & Adam, 2009):",
                "body": "ประชาชนเป็นทั้งผู้กำหนดความต้องการ ผู้ร่วมสร้างสุขภาพ และผู้ตัดสินใจเลือกเส้นทางการรักษาที่มีผลสะท้อนกลับต่อทุกบล็อก"
            },
            {
                "lead": "คุณลักษณะระบบปรับตัวซับซ้อนภายใต้บริบท 8 ด้าน (CAS — Atun, 2012):",
                "body": "องค์ประกอบทั้งหกมีวงจรป้อนกลับ (Feedback loops) ความหน่วงเวลา (Time delays) และการพึ่งพาเส้นทางในอดีต ภายใต้บริบทประชากร ระบาดวิทยา การเมือง กฎหมาย เศรษฐกิจ สังคม เทคโนโลยี และนิเวศวิทยา"
            }
        ],
        "notes": "สไลด์คู่ที่ 10 (S20–S21): เชื่อมคำอธิบาย 'คน–เงิน–ของ–ข้อมูล–การอภิบาล–การส่งมอบบริการ' จากสไลด์อาจารย์ณัฐวุฒิ เข้ากับแผนภาพ 6BB & CAS"
    },
    {
        "id": "cas-stockout-loop-hss",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · LO 3–4 · CAS STOCKOUT LOOP R & MULTI-BLOCK HSS",
        "timeA": "08.44 – 08.45 น.",
        "timeB": "08.45 – 08.45 น.",
        "title": "การวินิจฉัยคอขวดข้ามบล็อก วงจรเสริมแรง (Loop R) และการเสริมสร้างความเข้มแข็งระบบสุขภาพ (HSS · Case 1)",
        "fwImg": "hs2/hd_cas_6bb.jpg",
        "overallSummaryHtml": "ในระบบปรับตัวซับซ้อน อาการผิดปกติที่ปรากฏ ณ จุดจัดบริการมักเป็นปลายเหตุของความเชื่อมโยงที่ขาดตอนระหว่างองค์ประกอบต้นน้ำ ดังตัวอย่างปัญหายาโรคเรื้อรังขาดคราวที่ก่อให้เกิด <strong>วงจรป้อนกลับเสริมแรงเชิงลบ (Reinforcing Loop R)</strong> และผลกระทบไม่ตั้งใจ การเสริมสร้างความเข้มแข็งของระบบสุขภาพ (<code>HSS</code>) จึงต้องออกแบบคานงัดประสานข้ามหลายบล็อกไปพร้อมกันแทนการแก้แยกส่วนทีละกล่อง",
        "anchorHtml": "<strong>ฐานวิเคราะห์ Case Discussion ที่ 1:</strong> วินิจฉัยคอขวด รพช./รพ.สต. ด้วย <code>6BB</code> + ตัดวงจร <code>Loop R</code> ข้ามองค์ประกอบ",
        "keyPoints": [
            {
                "lead": "แยกแยะขอบเขตของแต่ละบล็อกเพื่อไม่แก้ปัญหาผิดจุด (Diagnostic Scope):",
                "body": "เช่น ปัญหายาขาดคราวหน้าห้องยาอาจไม่ได้เกิดจากเภสัชกรจ่ายยาช้า แต่เกิดจากการพยากรณ์ข้อมูล (HIS) คลาดเคลื่อน การจัดซื้อเวชภัณฑ์ล่าช้า หรือเพดานงบประมาณเครือข่าย (Financing)"
            },
            {
                "lead": "ระวังวงจรป้อนกลับเสริมแรงที่บิดเบือนข้อมูลจริง (Reinforcing Stockout Loop R):",
                "body": "เมื่อยาที่ รพ.สต. ขาดคราว ➔ ผู้ป่วยต้องไปซื้อยาเองข้างนอก ➔ ยอดเบิกจ่ายยาในระบบ HIS ดูลดลงเทียม ➔ คลังแม่ข่ายเข้าใจว่าความต้องการลดลงจึงตัดโควตาจัดสรรยารอบถัดไปให้ขาดหนักกว่าเดิม"
            },
            {
                "lead": "การเสริมสร้างความเข้มแข็งระบบสุขภาพต้องเชื่อมหลายบล็อก (Multi-Block HSS Leverage):",
                "body": "ต้องเชื่อมทะเบียนผู้ป่วยโรคเรื้อรังตามจำนวนจริง (HIS) เข้ากับเกณฑ์สำรองคลังยาขั้นต่ำ (Medical Products) กติกาชดเชยงบประมาณเครือข่าย (Financing) และการกำกับติดตามร่วมกัน (Governance)"
            }
        ],
        "notes": "สไลด์คู่ที่ 11 (S22–S23): เชื่อมตัวอย่างวงจรป้อนกลับและผลกระทบไม่ตั้งใจ (de Savigny & Adam 2009; Leerapan et al. 2021) เข้ากับโจทย์ Case 1"
    },
    {
        "id": "who-hspa-resilience",
        "title": "กรอบการประเมินสมรรถนะระบบสุขภาพสากล WHO/UHC2030 (HSPA, 2022–2026) และความยืดหยุ่นของระบบ (System Resilience)",
        "fwImg": "hs2/hs2_nb_who_hspa_resilience.jpg",
        "overallSummaryHtml": "กรอบประเมินสมรรถนะระบบสุขภาพเพื่อหลักประกันสุขภาพถ้วนหน้าของ <strong>WHO, European Observatory และ UHC2030 (Papanicolas et al., 2022; Renewed Policy Brief, 2026)</strong> วาง <strong>การอภิบาล (Governance) เป็นรากฐานโอบอุ้มทุกฟังก์ชันย่อย</strong> เพื่อขับเคลื่อนผ่านสมรรถนะการจัดบริการสู่เป้าหมายสูงสุด 5 มิติ ควบคู่กับกรอบความยืดหยุ่นของระบบสุขภาพ (<strong>Blanchet et al., 2017</strong>) ที่ประเมินขีดความสามารถในการดูดซับ ปรับตัว และพลิกโฉมเมื่อเผชิญภาวะวิกฤต",
        "anchorHtml": "<strong>กรอบสากลยุคหลังวิกฤตโรคระบาด:</strong> <code>WHO/UHC2030 HSPA (2022/2026)</code> &times; <code>Blanchet Resilience (Absorb · Adapt · Transform)</code>",
        "keyPoints": [
            {
                "lead": "การอภิบาลเป็นฐานรากเชื่อมหน้าที่ย่อยทั้ง 4 ของระบบ (WHO HSPA Functions & Sub-functions):",
                "body": "Governance โอบอุ้มการสร้างทรัพยากร การคลังสุขภาพ และการจัดบริการ (แยกชัดระหว่างการสาธารณสุข ปฐมภูมิ และบริการเฉพาะทาง) เพื่อสร้างคุณภาพ ความปลอดภัย ประสิทธิภาพ และการเข้าถึงที่เป็นธรรม"
            },
            {
                "lead": "ขยายเป้าหมายระบบสู่ความมั่งคั่งทางสังคมและความมั่นคงทางสุขภาพ (5 Final Goals):",
                "body": "นอกจากสุขภาพดี ยึดประชาชนเป็นศูนย์กลาง และคุ้มครองทางการเงินแล้ว ยังเชื่อมโยงถึงความเสมอภาคของระบบ และผลกระทบต่อสวัสดิการสังคม เศรษฐกิจ และความมั่นคงทางสุขภาพของประเทศ"
            },
            {
                "lead": "ความยืดหยุ่นของระบบสุขภาพ 3 ระดับและ 4 ขีดความสามารถ (Blanchet Resilience Framework):",
                "body": "อาศัยความรู้เท่าทันข้อมูล (Knowledge) การรับมือความไม่แน่นอน (Uncertainty) การประสานข้ามภาคส่วน (Interdependence) และความชอบธรรมได้รับความไว้วางใจ (Legitimacy) เพื่อดูดซับแรงกระแทก (Absorptive) ปรับวิธีจัดบริการ (Adaptive) และปฏิรูปโครงสร้างใหม่ (Transformative)"
            }
        ],
        "notes": "สังเคราะห์จากเอกสารอ้างอิง WHO HSPA Framework for UHC (Papanicolas et al., 2022), Policy Brief 2026 และ Blanchet Resilience Framework",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · WHO/UHC2030 GLOBAL HSPA & SYSTEM RESILIENCE",
        "timeA": "08.45 – 08.46 น.",
        "timeB": "08.46 – 08.47 น."
    },
    {
        "id": "oecd-2024-hspa",
        "title": "กรอบการประเมินสมรรถนะระบบสุขภาพฉบับปรับปรุงใหม่ของ OECD (Renewed People-Centred HSPA Framework, 2024)",
        "fwImg": "hs2/hs2_nb_oecd_2024_hspa.jpg",
        "overallSummaryHtml": "กรอบการประเมินสมรรถนะระบบสุขภาพฉบับปรับปรุงใหม่ของ <strong>OECD (2024)</strong> ยกระดับให้ <strong>การยึดประชาชนเป็นศูนย์กลาง (People-Centredness)</strong> และสุขภาวะประชากรเป็นยอดพีระมิดร่วมกัน โดยมีแกนสมรรถนะบริการ 2 เสาหลักคือ <strong>การเข้าถึงและการคุ้มครองทางการเงิน</strong> คู่กับ <strong>คุณภาพบริการครบวงจร</strong> บนรากฐานทรัพยากรและการอภิบาลที่ต้องคำนึงถึงประสิทธิภาพ ความยั่งยืนทางการคลัง สิ่งแวดล้อมสีเขียว และความยืดหยุ่นต่อวิกฤต",
        "anchorHtml": "<strong>OECD Renewed HSPA (2024):</strong> ยึด <code>People-Centredness</code> + วัดผลด้วย <code>PROMs / PREMs</code> + ความยั่งยืนสิ่งแวดล้อม (<code>Green HS</code>)",
        "keyPoints": [
            {
                "lead": "ยกระดับประสบการณ์และผลลัพธ์ในมุมมองผู้ป่วยขึ้นสู่เป้าหมายสูงสุด (PROMs & PREMs):",
                "body": "ไม่วัดเพียงอัตราตายทางคลินิก แต่วัดผลลัพธ์ที่ผู้ป่วยรายงานเอง (Patient-Reported Outcome Measures: PROMs) และประสบการณ์การรับบริการร่วมตัดสินใจ (PREMs) ควบคู่กับความเสมอภาค"
            },
            {
                "lead": "เสาหลักสมรรถนะคู่ขนาน — การเข้าถึงและคุณภาพการดูแลแบบบูรณาการ (Access × Integrated Quality):",
                "body": "เชื่อมความสามารถในการเข้าถึงบริการที่ทันเวลาและไม่ล้มละลายทางการเงิน เข้ากับคุณภาพทั้งด้านประสิทธิผล ความปลอดภัย การเคารพความต้องการผู้ป่วย และการประสานบริการไร้รอยต่อ (Care Integration)"
            },
            {
                "lead": "มิติใหม่ของฐานทรัพยากรยุคศตวรรษที่ 21 (Digital · Workforce Well-being · Environmental Sustainability):",
                "body": "ให้ความสำคัญกับสุขภาพดิจิทัล สุขภาวะของกำลังคนด้านสุขภาพ ความยั่งยืนทางการคลังในสังคมสูงวัย และการลดรอยเท้าคาร์บอนของระบบบริการสุขภาพภายใต้บริบทประชากร เศรษฐกิจ และสิ่งแวดล้อม"
            }
        ],
        "notes": "สังเคราะห์จากเอกสาร OECD (2024) Rethinking Health System Performance Assessment: A Renewed Framework",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-2",
        "actLabel": "STAGE 2 · OECD (2024) RENEWED PEOPLE-CENTRED HSPA",
        "timeA": "08.47 – 08.47 น.",
        "timeB": "08.47 – 08.48 น."
    },
    {
        "id": "kruk-hqss-2018",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-3",
        "actLabel": "STAGE 2 · KRUK ET AL. (2018) HIGH-QUALITY HEALTH SYSTEM",
        "timeA": "08.48 – 08.48 น.",
        "timeB": "08.48 – 08.49 น.",
        "title": "ยุค ค.ศ. 2018 · กรอบแนวคิดระบบสุขภาพคุณภาพสูง (High-Quality Health System Framework — Kruk et al.)",
        "fwImg": "hs2/hs2_nb_kruk_hqss_2018.jpg",
        "overallSummaryHtml": "คณะกรรมาธิการ Lancet Global Health (Kruk et al., 2018) ชี้ชัดว่าการขยายการเข้าถึงบริการและมีโครงสร้างพื้นฐานครบตาม 6 Building Blocks เพียงอย่างเดียวยังไม่เพียงพอ หากปราศจากคุณภาพ ระบบสุขภาพคุณภาพสูงที่ทำ <strong>เพื่อประชาชน (For people)</strong> ต้องเปลี่ยนจุดเน้นจากการนับรากฐานทรัพยากรไปสู่ <strong>กระบวนการบริบาลที่มีสมรรถนะและประสบการณ์ที่ดี</strong> เพื่อสร้างผลกระทบด้านสุขภาพ ความเชื่อมั่น และประโยชน์ทางเศรษฐกิจภายใต้กลไกการเรียนรู้พัฒนาต่อเนื่อง",
        "anchorHtml": "<strong>จุดเปลี่ยนกระบวนทัศน์คุณภาพ:</strong> ย้ายจุดเน้นจาก <code>Foundations (Inputs)</code> สู่ <code>Processes of Care</code> &amp; <code>Quality Impacts</code> บนฐานการเรียนรู้",
        "keyPoints": [
            {
                "lead": "รากฐาน 5 ด้านเป็นเพียงเงื่อนไขเริ่มต้น ไม่ใช่หลักประกันคุณภาพ (Foundations):",
                "body": "ได้แก่ ประชากรและความคาดหวัง (Population) การอภิบาลและภาคส่วนนอกสุขภาพ (Governance) แพลตฟอร์มการจัดบริการ (Platforms) กำลังคน (Workforce) และเครื่องมือ-ยา-ข้อมูล (Tools)"
            },
            {
                "lead": "หัวใจสำคัญอยู่ที่กระบวนการดูแล 2 มิติ (Processes of Care):",
                "body": "ต้องมีทั้งการดูแลและระบบที่มีสมรรถนะตามหลักฐานวิชาการ (Competent care and systems — วินิจฉัยแม่น รักษาทัน เชื่อมต่อไม่ขาดตอน) ควบคู่กับประสบการณ์ที่ดีของผู้รับบริการที่เคารพศักดิ์ศรี (Positive user experience)"
            },
            {
                "lead": "ผลกระทบด้านคุณภาพ 3 ประการและวงจรการเรียนรู้ (Quality Impacts & Learning Loop):",
                "body": "สร้างสุขภาพที่ดีขึ้น ความเชื่อมั่นต่อระบบ (Confidence in system) และผลประโยชน์ทางเศรษฐกิจ โดยมีกลไก Learning and improvement ป้อนกลับบนหลักความเป็นธรรม ยืดหยุ่นฟื้นตัวไว และมีประสิทธิภาพ (Equitable · Resilient · Efficient)"
            }
        ],
        "notes": "สไลด์คู่ที่ 13 (S26–S27): ภาพ Kruk et al. (2018) ฉบับสมบูรณ์ตามต้นฉบับ Lancet Global Health Commission ที่อาจารย์ใช้ในสไลด์ P49"
    },
    {
        "id": "quintuple-aim",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-3",
        "actLabel": "STAGE 2 · EVOLUTION TO QUINTUPLE AIM (2008–2022)",
        "timeA": "08.49 – 08.49 น.",
        "timeB": "08.49 – 08.50 น.",
        "title": "วิวัฒนาการเข็มทิศเป้าหมายระบบบริการสุขภาพ: จาก Triple Aim สู่ Quadruple Aim และ Quintuple Aim",
        "fwImg": "hs2/hd_concise_fig02.jpg",
        "overallSummaryHtml": "เป้าหมายของระบบบริการสุขภาพยุคใหม่ขยายขอบเขตความรับผิดชอบจาก <strong>Triple Aim (2008)</strong> ที่มุ่งยกระดับสุขภาพประชากร ประสบการณ์ผู้ป่วย และควบคุมต้นทุนต่อหัว สู่การเพิ่ม <strong>ความสุขภาวะของบุคลากร (Quadruple Aim, 2014)</strong> และบรรจุ <strong>ความเป็นธรรมทางสุขภาพ (Health Equity — Quintuple Aim, 2022)</strong> เพื่อให้มั่นใจว่าการพัฒนาคุณภาพจะไม่เกิดบนภาวะหมดไฟของคนทำงานหรือทิ้งกลุ่มเปราะบางไว้ข้างหลัง",
        "anchorHtml": "<strong>เข็มทิศ 5 เป้าหมายร่วม (Spec 2):</strong> <code>Population Health</code> + <code>Patient Experience</code> + <code>Per-Capita Cost</code> + <code>Workforce Well-Being</code> + <code>Health Equity</code>",
        "keyPoints": [
            {
                "lead": "2008 · Triple Aim (IHI — Berwick et al.):",
                "body": "วางสมดุล 3 เป้าหมายพื้นฐาน ได้แก่ การยกระดับผลลัพธ์สุขภาพของประชากร (Population Health) การพัฒนาประสบการณ์การรับบริการของผู้ป่วย (Patient Experience) และการบริหารต้นทุนต่อหัวให้คุ้มค่า (Lowering Per-Capita Cost)"
            },
            {
                "lead": "2014 · Quadruple Aim (+ Workforce Well-Being — Bodenheimer & Sinsky):",
                "body": "ชี้ว่าหากบุคลากรทางการแพทย์เผชิญภาวะหมดไฟและภาระงานล้นเกิน ระบบย่อมไม่อาจส่งมอบการดูแลที่ปลอดภัยและเห็นอกเห็นใจได้อย่างยั่งยืน"
            },
            {
                "lead": "2022 · Quintuple Aim (+ Health Equity — Nundy et al.):",
                "body": "ยกระดับ 'ความเป็นธรรมทางสุขภาพ' ขึ้นเป็นเป้าหมายหลักที่ขาดไม่ได้ เพราะค่าเฉลี่ยคุณภาพที่ดีขึ้นอาจซ่อนความเหลื่อมล้ำที่กว้างขึ้นในกลุ่มเปราะบาง"
            }
        ],
        "notes": "สไลด์คู่ที่ 14 (S28–S29): ไล่วิวัฒนาการ 2008 → 2014 → 2022 สอดคล้องกับสไลด์ P48 & P50 ของอาจารย์ณัฐวุฒิ"
    },
    {
        "id": "value-based-healthcare",
        "section": "stage2",
        "sectionLabel": "Stage 2 · 6BB, CAS & Global Frameworks",
        "actClass": "is-act-3",
        "actLabel": "STAGE 2 · VALUE-BASED HEALTHCARE & GOVERNANCE ALIGNMENT",
        "timeA": "08.50 – 08.51 น.",
        "timeB": "08.51 – 08.51 น.",
        "title": "การจัดบริการสุขภาพแบบเน้นคุณค่า (Value-Based Healthcare): สมการคุณค่าและกลไกอภิบาลสอดประสานเชิงระบบ",
        "fwImg": "hs2/hs2_nb_vbhc_alignment.jpg",
        "overallSummaryHtml": "แนวคิดการจัดบริการสุขภาพแบบเน้นคุณค่า (Porter &amp; Teisberg) นิยาม 'คุณค่า' จากอัตราส่วนของผลลัพธ์ทางคลินิกและประสบการณ์ที่มีความหมายต่อผู้ป่วย หารด้วยต้นทุนทางตรงและทางอ้อมตลอดทั้งวงจรการดูแล การบรรลุ <code>Quintuple Aim</code> จึงไม่อาจทำแบบแยกส่วนตามแผนก แต่ต้องอาศัยกลไกอภิบาลที่เชื่อมร้อยการปรับรูปแบบบริการ การวัดผลลัพธ์ระดับระบบ และการออกแบบแรงจูงใจการจ่ายเงินให้เป็นเอกภาพ",
        "anchorHtml": "<strong>หัวใจ VBHC:</strong> <code>Value = (Patient-Relevant Outcomes + Experience) / Full-Cycle Total Cost</code> ขับเคลื่อนด้วย <code>Redesign · Measure · Pay</code>",
        "keyPoints": [
            {
                "lead": "การลดต้นทุนไม่ใช่เป้าหมายตั้งต้น แต่เป็นผลพลอยได้ของระบบที่มีคุณภาพ (Optimize Value, Not Blind Cost-Cutting):",
                "body": "การตัดงบทางตรงที่ทำให้คุณภาพการรักษาลดลง เกิดภาวะแทรกซ้อนกลับมานอนโรงพยาบาลซ้ำ หรือผลักต้นทุนทางอ้อมให้ครอบครัว ถือเป็นการทำลายคุณค่า (Value Destruction)"
            },
            {
                "lead": "วัดผลลัพธ์ที่ผู้ป่วยให้ความสำคัญตลอดทั้งวงจรการดูแล (Full-Cycle & PROMs/PREMs):",
                "body": "ก้าวข้ามตัวชี้วัดเชิงปริมาณกิจกรรมรายแผนก (Volume/Checklist) ไปวัดผลลัพธ์ 3 ขั้น คือ การรอดชีวิต กระบวนการฟื้นคืนสู่ชีวิตประจำวัน (ADL/PROMs) และความยั่งยืนของสุขภาพไม่เกิดโรคแทรกซ้อนซ้ำ"
            },
            {
                "lead": "กลไกอภิบาลเชื่อมร้อย 3 คานงัดเชิงยุทธศาสตร์ (Governance-Driven Alignment):",
                "body": "(1) Redesign จัดทีมบูรณาการดูแลผู้ป่วยครบวงจร (IPUs) (2) Measure วัดคุณค่าระดับระบบ และ (3) Pay ปรับวิธีจ่ายเงินแบบเหมาจ่ายครบวงจรหรืออิงคุณค่าแทนการจ่ายตามปริมาณ"
            }
        ],
        "notes": "สไลด์คู่ที่ 15 (S30–S31): สังเคราะห์เนื้อหา Value-Based Healthcare (P51–P61 ของอาจารย์ณัฐวุฒิ) เชื่อมสมการคุณค่าเข้ากับการวัด PROMs/PREMs และ Bundled Payment"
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
        "overallSummaryHtml": "การประเมินความคุ้มค่าของระบบสุขภาพต้องแยก 'ต้นทุนงบประมาณของโรงพยาบาล' ออกจาก 'ภาระรายจ่ายควักกระเป๋าของครัวเรือน (<code>OOP</code>)' อย่างเด็ดขาด เพื่อป้องกันไม่ให้การประหยัดงบของสถานพยาบาลผลักประชาชนเข้าสู่ภาวะรายจ่ายสุขภาพวิกฤต (<code>CHE ≥ 40%</code>) ควบคู่กับการสร้างสมดุลคุณลักษณะพึงประสงค์ของระบบบริการสุขภาพทั้ง 6 ประการ (<code>EQESaRR</code>)",
        "anchorHtml": "<strong>ตอบ LO 2 &amp; เชื่อมคาบ HS3:</strong> แยกแยะกับดัก <code>Cost-Shifting</code> &rarr; <code>CHE &ge; 40%</code> และถ่วงดุลสมรรถนะ <code>EQESaRR</code>",
        "keyPoints": [
            {
                "lead": "กับดักการผลักภาระต้นทุนสู่ครัวเรือน (Hospital Cost-Shifting vs. Financial Risk Protection):",
                "body": "หากโรงพยาบาลตัดรายการยาจำเป็นหรือนัดตรวจถี่เกินจำเป็นจนผู้ป่วยต้องควักเงินซื้อยาและเสียค่าเดินทางขาดรายได้ แม้ต้นทุนโรงพยาบาลจะดูลดลง แต่ความเสี่ยงเกิดรายจ่ายวิกฤต (CHE ≥ 40% ของความสามารถในการจ่ายหลังหักค่าอาหาร) ของครัวเรือนจะพุ่งสูงขึ้น"
            },
            {
                "lead": "คุณลักษณะพึงประสงค์ 6 ประการของระบบบริการสุขภาพ (EQESaRR):",
                "body": "ได้แก่ ความเป็นธรรม (Equity) คุณภาพ (Quality) ประสิทธิภาพ (Efficiency) ความรับผิดชอบต่อสังคม (Social Accountability) ความสอดคล้องตรงปัญหาตามบริบท (Relevancy) และความยืดหยุ่นฟื้นตัวไวต่อวิกฤต (Resilience)"
            },
            {
                "lead": "การบริหารความตึงเครียดระหว่างคุณลักษณะ (Performance Trade-Offs):",
                "body": "การมุ่งเพิ่ม Efficiency เพียงด้านเดียวโดยรวมศูนย์บริการอาจบั่นทอน Equity และ Relevancy ของชุมชนห่างไกล จึงต้องใช้ธรรมาภิบาลถ่วงดุลอย่างรอบด้าน (ต่อยอดเชิงลึกในคาบ HS3)"
            }
        ],
        "notes": "สไลด์คู่ที่ 16 (S32–S33): เชื่อมโจทย์ Quiz ข้อ 3 เรื่องโรงพยาบาลตัดรายการยาให้คนไข้ไปซื้อเอง เข้ากับ CHE ≥ 40% และปูสะพาน EQESaRR ไปสู่คาบ HS3"
    },
    {
        "id": "bb-1-2-gov-workforce",
        "title": "เจาะลึกรายองค์ประกอบ (Blocks 1 & 2): ภาวะผู้นำและการอภิบาลระบบ (Governance) และกำลังคนด้านสุขภาพ (Health Workforce)",
        "fwImg": "hs2/hs2_nb_bb_1_2_gov_workforce.jpg",
        "overallSummaryHtml": "การเจาะลึกรายองค์ประกอบของ <code>WHO Six Building Blocks</code> เริ่มต้นจาก 2 กลไกผู้กำหนดทิศทางและผู้ลงมือปฏิบัติ ได้แก่ <strong>องค์ประกอบที่ 1 ภาวะผู้นำและการอภิบาล</strong> ซึ่งวางนโยบาย กฎหมาย มาตรฐานวิชาชีพ และกลไกความรับผิดชอบต่อสังคม และ <strong>องค์ประกอบที่ 2 กำลังคนด้านสุขภาพ</strong> ซึ่งต้องบริหารครบวงจรตั้งแต่การผลิต การกระจายตัวสู่ชนบท สัดส่วนสหวิชาชีพ (<code>Skill-mix</code>) แรงจูงใจ และการป้องกันภาวะหมดไฟ",
        "anchorHtml": "<strong>Stage 3 · เจาะลึกรายบล็อก (1–2):</strong> <code>Governance</code> (เข็มทิศกติกา) &times; <code>Health Workforce</code> (จำนวน · การกระจาย · Skill-Mix · ขวัญกำลังใจ)",
        "keyPoints": [
            {
                "lead": "Block 1 — ภาวะผู้นำและการอภิบาลระบบสุขภาพ (Leadership & Governance / Stewardship):",
                "body": "กำหนดทิศทางยุทธศาสตร์ชาติ กฎหมายคุ้มครองผู้บริโภคและมาตรฐานสถานพยาบาล การกระจายอำนาจ การมีส่วนร่วมของภาคประชาสังคม (เช่น สมัชชาสุขภาพ) และความโปร่งใสตรวจสอบได้"
            },
            {
                "lead": "Block 2 — กำลังคนด้านสุขภาพ (Health Workforce: Available · Competent · Responsive):",
                "body": "ไม่ใช่เพียงการเพิ่มจำนวนแพทย์หรือพยาบาลรวมทั้งประเทศ แต่ต้องแก้ความเหลื่อมล้ำของการกระจายตัวระหว่างเมืองกับชนบท และออกแบบสัดส่วนทักษะสหวิชาชีพและผู้ดูแลในชุมชน (Skill-mix & Task-sharing) ให้เหมาะกับภาระโรค"
            },
            {
                "lead": "การธำรงรักษาบุคลากรและสุขภาวะคนทำงาน (Retention & Workforce Well-being):",
                "body": "ภาระงานล้นเกิน ค่าตอบแทนไม่สอดคล้อง และความไม่ปลอดภัยในการทำงานนำไปสู่การลาออกและสมองไหลออกจากภาครัฐ ซึ่งย้อนกลับไปบั่นทอนคุณภาพและความปลอดภัยของผู้ป่วยโดยตรง"
            }
        ],
        "notes": "สไลด์เปิด Stage 3 เจาะลึกรายองค์ประกอบที่ 1 และ 2 เชื่อมเข้าสู่โจทย์กำลังคนและธรรมาภิบาลใน Case Discussion ที่ 1",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · BLOCKS 1 & 2: GOVERNANCE & HEALTH WORKFORCE",
        "timeA": "08.53 – 08.53 น.",
        "timeB": "08.53 – 08.54 น."
    },
    {
        "id": "bb-3-4-5-fin-med-his",
        "title": "เจาะลึกรายองค์ประกอบ (Blocks 3, 4 & 5): การคลังสุขภาพ [HS6] · ยาและเทคโนโลยีสุขภาพ (HTA) · ระบบสารสนเทศสุขภาพ (HIS/HIE)",
        "fwImg": "hs2/hs2_nb_bb_3_4_5_fin_med_his.jpg",
        "overallSummaryHtml": "กลไกหนุนเสริมด้านเงิน ของ และข้อมูลต้องทำงานสอดประสานกันอย่างแยกไม่ออก ได้แก่ <strong>องค์ประกอบที่ 3 การคลังสุขภาพ (เรียนเจาะลึกใน HS6)</strong> ที่รวมความเสี่ยงและจัดซื้อบริการเชิงยุทธศาสตร์ <strong>องค์ประกอบที่ 4 ยา วัคซีน และเทคโนโลยีทางการแพทย์</strong> ที่คัดเลือกด้วยบัญชียาหลักและการประเมินความคุ้มค่า (<code>HTA</code>) พร้อมระบบห่วงโซ่อุปทานที่แม่นยำ และ <strong>องค์ประกอบที่ 5 ระบบสารสนเทศสุขภาพ</strong> ที่เชื่อมโยงข้อมูลการรักษาระหว่างหน่วยบริการและเฝ้าระวังโรค",
        "anchorHtml": "<strong>Stage 3 · เจาะลึกรายบล็อก (3–5):</strong> <code>Financing [HS6]</code> &middot; <code>Essential Meds &amp; HTA</code> &middot; <code>Interoperable HIS/HIE</code>",
        "keyPoints": [
            {
                "lead": "Block 3 — การคลังสุขภาพ 3 หน้าที่ย่อย (Health Financing — เชื่อมสู่คาบ HS6):",
                "body": "ประกอบด้วยการระดมทุน (Revenue Collection เช่น ภาษีหรือเงินสมทบ) การรวมกองทุนกระจายความเสี่ยง (Risk Pooling) และการจัดซื้อบริการเชิงยุทธศาสตร์ (Strategic Purchasing) เพื่อคุ้มครองไม่ให้ครัวเรือนล้มละลายยามเจ็บป่วย"
            },
            {
                "lead": "Block 4 — ยา วัคซีน และเทคโนโลยีสุขภาพ (Medical Products, Vaccines & Technologies):",
                "body": "ครอบคลุมการประกันคุณภาพความปลอดภัย การใช้บัญชียาหลักแห่งชาติและการประเมินเทคโนโลยีด้านสุขภาพ (HTA) เพื่อความคุ้มค่า การบริหารคลังยาและห่วงโซ่ความเย็นไม่ให้ขาดคราว (Stockout) และการใช้ยาอย่างสมเหตุผล (RDU)"
            },
            {
                "lead": "Block 5 — ระบบสารสนเทศสุขภาพและการแลกเปลี่ยนข้อมูลข้ามระดับ (Health Information Systems & HIE):",
                "body": "แปลงเวชระเบียน ทะเบียนโรคเรื้อรัง และข้อมูลระบาดวิทยาให้เชื่อมโยงกันได้ระหว่างโรงพยาบาลและหน่วยปฐมภูมิ (Interoperability) เพื่อการดูแลต่อเนื่องและการตัดสินใจเชิงนโยบายบนฐานข้อมูลจริง"
            }
        ],
        "notes": "เจาะลึกองค์ประกอบที่ 3, 4 และ 5 พร้อมปักหมุดเชื่อม HS6 (Health Insurance & Financing) และโจทย์ยาขาดคราว/ข้อมูลแยกส่วนใน Case 1",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · BLOCKS 3, 4 & 5: FINANCING [HS6] · MEDS/HTA · HIS",
        "timeA": "08.54 – 08.54 น.",
        "timeB": "08.54 – 08.55 น."
    },
    {
        "id": "bb-6-service-delivery-bridge",
        "title": "เจาะลึกองค์ประกอบที่ 6: การจัดบริการสุขภาพ (Service Delivery) ที่เชื่อมโยงสองทาง (↔) กับทั้ง 5 บล็อก สู่การจัดระบบบริการ 4 มิติ",
        "fwImg": "hs2/hs2_nb_bb_6_service_delivery.jpg",
        "overallSummaryHtml": "<strong>การจัดบริการสุขภาพ (Block 6: Service Delivery)</strong> ไม่ได้เป็นปลายทางที่รอรับปัจจัยนำเข้าทางเดียว แต่มี <strong>ปฏิสัมพันธ์สองทิศทางและเชื่อมโยงซึ่งกันและกัน (Bidirectional &amp; Mutually Interconnected ↔)</strong> กับทั้งการอภิบาล การคลัง กำลังคน ยา/เทคโนโลยี และสารสนเทศตลอดเวลา เพื่อจัดบริการที่เข้าถึงได้ ปลอดภัย และต่อเนื่อง โดยสามารถจำแนกโครงสร้างการจัดบริการสุขภาพออกเป็น 4 มิติหลักเพื่อก้าวเข้าสู่ครึ่งหลังของบทเรียน",
        "anchorHtml": "<strong>จุดเชื่อมต่อสำคัญของบทเรียน:</strong> <code>5 Interconnected Blocks &harr; Block 6 Service Delivery</code> &rarr; จำแนกโครงสร้างบริการ <code>4 มิติ</code>",
        "keyPoints": [
            {
                "lead": "ปฏิสัมพันธ์สองทิศทางระหว่างการจัดบริการกับอีก 5 องค์ประกอบ (Two-Way Dynamic Interdependence ↔):",
                "body": "หน้างานบริการต้องพึ่งพากำลังคน งบประมาณ ยา และข้อมูลที่พร้อม ขณะเดียวกันข้อมูลภาระงาน ผลลัพธ์ทางคลินิก และคอขวดจากจุดจัดบริการก็จะส่งสัญญาณย้อนกลับไปปรับการอภิบาล การจัดสรรงบ การผลิตคน และการจัดซื้อยา"
            },
            {
                "lead": "คุณลักษณะของการจัดบริการสุขภาพที่ดี (Effective, Safe, Accessible & Continuity of Care):",
                "body": "ส่งมอบบริการทั้งระดับบุคคลและประชากรที่ได้มาตรฐานวิชาชีพ ลดอันตรายที่ไม่พึงประสงค์ เข้าถึงได้โดยไม่มีอุปสรรคทางภูมิศาสตร์หรือการเงิน และประสานต่อเนื่องข้ามระดับบริการ"
            },
            {
                "lead": "กรอบจำแนกการจัดระบบบริการสุขภาพ 4 มิติหลัก (4 Service Organization Dimensions):",
                "body": "จำแนกตาม (#1) ความเป็นเจ้าของรัฐ–เอกชนและแผน SAP 2568 (#2) หน้าที่บริการตลอดช่วงชีวิต 5 ประเภท (#3) ระดับความซับซ้อนของทรัพยากร 4 ระดับ และ (#4) รูปแบบการบริบาลตามความต้องการของประชากรทั้ง 7 รูปแบบ (Models of Care)"
            }
        ],
        "notes": "สไลด์สะพานเชื่อมจาก Six Building Blocks เข้าสู่การจัดระบบบริการสุขภาพ 4 มิติ (แสดงลูกศรสองหัว ↔ ครบทุกทิศทางตามที่อาจารย์ตรวจทาน)",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · BLOCK 6: SERVICE DELIVERY (↔ 5 BLOCKS) & 4 DIMENSIONS",
        "timeA": "08.55 – 08.55 น.",
        "timeB": "08.55 – 08.56 น."
    },
    {
        "id": "complex-6bb-paired-ipchs",
        "title": "สะพานเชื่อมแนวคิด: จาก \"Health Systems = Complex Systems\" (6 Building Blocks) ประกบคู่สู่บริการที่ยึดคน–ครอบครัว–ชุมชนเป็นศูนย์กลาง (WHO IPCHS, 2016)",
        "fwImg": "hs2/hs2_nb_complex_6bb_ipchs.jpg",
        "overallSummaryHtml": "การวางแผนภาพ <strong>องค์ประกอบระบบซับซ้อนทั้ง 6 ด้านที่มีประชาชน (<code>PEOPLE</code>) เป็นแกนกลางและวงล้อการอภิบาลขับเคลื่อน (WHO, 2007/2009)</strong> ประกบคู่กับกรอบ <strong>บริการสุขภาพบูรณาการที่ยึดประชาชนเป็นศูนย์กลาง (<code>WHO IPCHS, 2016</code>)</strong> เผยให้เห็นวิวัฒนาการสำคัญของการจัดบริการยุคใหม่ ที่เปลี่ยนจากระบบซึ่งยึดสถานพยาบาลและโรคเป็นตัวตั้ง มาเป็นการจัดวาง <strong>บุคคล ครอบครัว และชุมชนไว้ที่ใจกลาง</strong> โดยมีระบบสุขภาพและภาคส่วนอื่นนอกสาธารณสุขร่วมกันโอบรับ",
        "anchorHtml": "<strong>ภาพคู่เปรียบเทียบแก่นความคิด:</strong> <code>Panel A: Interconnected 6BB Around PEOPLE</code> &harr; <code>Panel B: WHO IPCHS (Person · Family · Community)</code>",
        "keyPoints": [
            {
                "lead": "ฝั่งซ้าย (Panel A) — ระบบสุขภาพคือระบบซับซ้อนที่มีประชาชนเป็นจุดตัดกลางและมีธรรมาภิบาลขับเคลื่อน:",
                "body": "กลีบทั้ง 6 ของ Building Blocks ซ้อนทับกันรอบตัวประชาชน (PEOPLE) โดยมีภาวะผู้นำและการอภิบาลเป็นแกนหมุนประสานสารสนเทศ ยา/เทคโนโลยี การคลัง กำลังคน และการจัดบริการเข้าด้วยกัน"
            },
            {
                "lead": "ฝั่งขวา (Panel B) — การจัดวางระบบบริการใหม่รอบตัวบุคคล ครอบครัว และชุมชน (WHO IPCHS, 2016):",
                "body": "ขยายวงจากใจกลางคือ บุคคล (Person) โอบล้อมด้วยครอบครัวและชุมชน อยู่ในวงการจัดบริการสุขภาพ (รูปแบบการดูแล การจัดองค์กรผู้ให้บริการ และการพัฒนาคุณภาพต่อเนื่อง) ที่ประสานแนบแน่นกับภาคส่วนอื่น เช่น การศึกษา สวัสดิการสังคม ที่อยู่อาศัย และสิ่งแวดล้อม"
            },
            {
                "lead": "นัยสำคัญต่อการออกแบบ Models of Care ในครึ่งหลังของคาบ:",
                "body": "การเลือกรูปแบบการดูแลทั้ง 7 รูปแบบจึงต้องเริ่มจากความต้องการ เป้าหมายชีวิต และบริบทครอบครัว-ชุมชนของผู้ป่วยเป็นศูนย์กลางเสมอ"
            }
        ],
        "notes": "สไลด์ประกบคู่ภาพกลีบดอกไม้ PEOPLE + วงล้อสีชมพู Leadership & Governance คู่กับวงกลมซ้อน WHO IPCHS (2016) ตามคำขอของอาจารย์",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · COMPLEX 6BB (PEOPLE) PAIRED WITH WHO IPCHS (2016)",
        "timeA": "08.56 – 08.57 น.",
        "timeB": "08.57 – 08.57 น."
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
        "overallSummaryHtml": "กรอบแนวคิด <strong>Integrated People-Centred Health Services (WHO, 2016)</strong> วาง <strong>'ตัวบุคคล (Person)'</strong> ที่แวดล้อมด้วยครอบครัวและชุมชนไว้เป็นแกนกลางสูงสุด โดยชี้ว่าการจัดส่งมอบบริการสุขภาพ (<em>Health Services Delivery</em> — ซึ่งประกอบด้วยรูปแบบการบริบาล การจัดองค์กรผู้ให้บริการ และการพัฒนาคุณภาพต่อเนื่อง) จะเกิดประสิทธิผลสูงสุดเมื่อทำหน้าที่เป็นพื้นที่ทับซ้อนที่เชื่อมร้อยองค์ประกอบระบบสุขภาพอีก 5 ด้านเข้ากับภาคส่วนอื่นๆ ของสังคมภายใต้บริบทจำเพาะของแต่ละพื้นที่",
        "anchorHtml": "<strong>สะพานเชื่อมจากโครงสร้างระบบสู่ Models of Care:</strong> <code>PERSON</code> &rarr; <code>FAMILIES / COMMUNITIES</code> &rarr; <code>HEALTH SERVICES DELIVERY</code>",
        "keyPoints": [
            {
                "lead": "ยึดตัวบุคคล ครอบครัว และชุมชนเป็นจุดตั้งต้นของการออกแบบ (Person, Families & Communities Core):",
                "body": "เปลี่ยนจากการจัดบริการตามความสะดวกของแผนกวิชาชีพหรือโรคเดี่ยวๆ มาเป็นการออกแบบบริการรอบชีวิต เป้าหมาย และบริบทครอบครัวของผู้คนจริง"
            },
            {
                "lead": "การจัดส่งมอบบริการสุขภาพประกอบด้วย 4 กลไกย่อยสำคัญ (Health Services Delivery Ring):",
                "body": "ได้แก่ การเลือกรูปแบบการบริบาล (Model of care) การจัดองค์กรเครือข่ายผู้ให้บริการ (Organization of providers) การบริหารจัดการบริการ และการพัฒนาสมรรถนะต่อเนื่อง"
            },
            {
                "lead": "พื้นที่บรรจบระหว่างระบบสุขภาพกับภาคส่วนอื่นภายใต้บริบทพื้นที่ (Health System ∩ Other Sectors in Context):",
                "body": "บริการสุขภาพที่ไร้รอยต่อต้องเชื่อมทั้ง 5 Building Blocks (การอภิบาล การคลัง ยา ข้อมูล กำลังคน) เข้ากับภาคการศึกษา สวัสดิการสังคม ที่อยู่อาศัย แรงงาน และสิ่งแวดล้อม ภายใต้บริบทระบาดวิทยาและวัฒนธรรมของสังคมนั้น"
            }
        ],
        "notes": "สไลด์คู่ที่ 17 (S34–S35): ภาพ WHO IPCHS (2016) ตามที่อาจารย์ระบุให้บรรจุในคาบนี้ ทำหน้าที่เป็นจุดเปลี่ยนผ่านอย่างสมบูรณ์จาก Health System Structure สู่ Organization of Providers และ Models of Care"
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
        "overallSummaryHtml": "โครงสร้างองค์กรผู้ให้บริการสุขภาพในประเทศไทยจำแนกตาม <strong>ความเป็นเจ้าของและเป้าหมายผลกำไร</strong> ออกเป็น 3 ภาคส่วน (ไม่ใช่จำแนกตามกองทุนผู้จ่ายเงิน) รวมถึงพลวัตการกระจายอำนาจถ่ายโอน รพ.สต. สู่ อบจ. ขณะเดียวกันในฝั่งโรงพยาบาลสังกัดสำนักงานปลัดกระทรวงสาธารณสุขได้ปรับระบบรหัสศักยภาพใหม่เป็น <strong>SAP พ.ศ. 2568 (<code>S+ · S · M+ · A · P</code>)</strong> ซึ่งสลับความหมายของตัวอักษรเดิมจนต้องระมัดระวังในการสื่อสารส่งต่อ",
        "anchorHtml": "<strong>ข้อควรระวังในการทำงานจริง (Spec 5 · Quiz ข้อ 5):</strong> จำแนกตาม <code>Ownership</code> และระวังรหัสสลับ <code>SAP 2568</code> (<code>S</code> = รพช. · <code>A</code> = รพท. · <code>P</code> = รพศ.)",
        "keyPoints": [
            {
                "lead": "จำแนกองค์กรผู้ให้บริการตามความเป็นเจ้าของ 3 ประเภท (#1 By Ownership of Organizations):",
                "body": "ได้แก่ (1) ภาครัฐ (สธ., มหาวิทยาลัย, กลาโหม, กทม., และ รพ.สต. สังกัด อบจ. ซึ่งยังคงเป็นหน่วยงานรัฐท้องถิ่น) (2) เอกชนไม่แสวงหากำไร เช่น มูลนิธิ/สภากาชาด และ (3) เอกชนแสวงหากำไร — โดยคลินิกเอกชนที่ขึ้นทะเบียนรับผู้ป่วยบัตรทองยังคงจัดเป็นเอกชนที่มีผู้ซื้อบริการภาครัฐ"
            },
            {
                "lead": "สัญญาณเตือนการสลับรหัสโรงพยาบาล สธ. ระบบใหม่ SAP พ.ศ. 2568:",
                "body": "",
                "subBullets": [
                    "<em>รพ.ชุมชนระดับอำเภอ:</em> เปลี่ยนจากรหัสเดิม <code>F1–F3, M2</code> เป็น <strong>S (Standard)</strong> และ <strong>S+</strong> (ตรงข้ามกับ S เดิมที่เคยหมายถึง รพ.ทั่วไป!)",
                    "<em>รพ.ชุมชนแม่ข่าย/ขนาดใหญ่:</em> ใช้รหัส <strong>M+ (Master+)</strong> ทำหน้าที่รับส่งต่อระดับกลาง",
                    "<em>รพ.ทั่วไปและ รพ.ศูนย์:</em> ใช้รหัส <strong>A (Advanced = รพ.ทั่วไป)</strong> และ <strong>P (Premier = รพ.ศูนย์ความเชี่ยวชาญขั้นสูง)</strong> (ตรงข้ามกับ P เดิมที่เคยหมายถึงปฐมภูมิ!)"
                ]
            }
        ],
        "notes": "สไลด์คู่ที่ 18 (S36–S37): เชื่อมการจำแนก #1 By Ownership จากสไลด์ P32 ของอาจารย์ณัฐวุฒิ เข้ากับการถ่ายโอน รพ.สต. สู่ อบจ. และตารางเทียบ GIS Service Plan เดิม vs SAP พ.ศ. 2568"
    },
    {
        "id": "lifelong-services-physician-roles",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-3",
        "actLabel": "STAGE 3 · #2 BY 5 LIFELONG FUNCTIONS & 3 PHYSICIAN ROLES",
        "timeA": "09.00 – 09.00 น.",
        "timeB": "09.00 – 09.01 น.",
        "title": "บริการสุขภาพตลอดช่วงชีวิต 5 ประเภท และบทบาทแพทย์ 3 มิติในระบบสุขภาพ",
        "fwImg": "hs2/hd_physician_roles.jpg",
        "overallSummaryHtml": "การจำแนกบริการสุขภาพตามหน้าที่ทางคลินิกครอบคลุมพันธกิจต่อเนื่องตลอดช่วงชีวิต 5 ประเภท ตั้งแต่การสร้างเสริมสุขภาพไปจนถึงการดูแลประคับประคอง ซึ่งเรียกร้องให้แพทย์ก้าวข้ามบทบาทผู้ตรวจรักษาเฉพาะโรคในห้องตรวจ ไปสู่การเป็นผู้ประสานเส้นทางบริการและพลเมืองของระบบสุขภาพที่ร่วมปรับปรุงคุณภาพและความเป็นธรรม",
        "anchorHtml": "<strong>พันธกิจวิชาชีพแพทย์:</strong> 5 ประเภทบริการสุขภาพตลอดช่วงชีวิต &times; บทบาทแพทย์ 3 ระดับ (ไมโคร–มีโซ–แมโคร)",
        "keyPoints": [
            {
                "lead": "บริการสุขภาพ 5 ประเภทตามหน้าที่ตลอดช่วงชีวิต (By Functions of Services):",
                "body": "ครอบคลุม (1) การสร้างเสริมสุขภาพ (Health Promotion) (2) การป้องกันโรค 1°–4° (Disease Prevention) (3) การตรวจวินิจฉัยและรักษาโรค (Treatment) (4) การฟื้นฟูสมรรถภาพ (Rehabilitation) และ (5) การดูแลประคับประคอง (Palliative Care)"
            },
            {
                "lead": "บทบาทที่ 1 — ผู้ให้การบริบาลทางคลินิกอย่างองค์รวม (Holistic Clinician):",
                "body": "ดูแลผู้ป่วยเฉพาะรายด้วยมาตรฐานวิชาชีพ ปลอดภัย และเข้าใจบริบทครอบครัว-สังคมโดยไม่ลดทอนผู้ป่วยเหลือเพียงอวัยวะที่บกพร่อง (รวมถึง Quaternary Prevention ป้องกันการตรวจรักษาเกินจำเป็น)"
            },
            {
                "lead": "บทบาทที่ 2 และ 3 — ผู้ประสานระบบและผู้นำการเปลี่ยนแปลง (System Navigator & Change Agent):",
                "body": "ช่วยเชื่อมต่อสิทธิ์ การส่งต่อสองทาง และทีมสหวิชาชีพไม่ให้ผู้ป่วยตกหล่น พร้อมใช้ข้อมูลหน้างานสะท้อนและแก้ไขคอขวดเชิงระบบขององค์กรและชุมชน"
            }
        ],
        "notes": "สไลด์คู่ที่ 6 (S12–S13): เชื่อมการจำแนกบริการตามหน้าที่ (#2 By Functions of Services) เข้ากับบทบาทแพทย์ 3 มิติ"
    },
    {
        "id": "levels-of-care-4cs",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-4",
        "actLabel": "STAGE 3 · #3 BY 4 RESOURCE LEVELS & PRIMARY CARE HUB",
        "timeA": "09.01 – 09.01 น.",
        "timeB": "09.01 – 09.02 น.",
        "title": "ระดับทรัพยากรบริการสุขภาพ 4 ระดับ ระบบส่งต่อสองทาง และศูนย์กลางประสานงานบริการปฐมภูมิ",
        "fwImg": "hs2-concise-fig05.jpg",
        "overallSummaryHtml": "การจำแนกบริการตามระดับความซับซ้อนของทรัพยากรแบ่งออกเป็น 4 ระดับบนฐานของการดูแลตนเองในชุมชน ตั้งแต่ระดับปฐมภูมิ ทุติยภูมิ ตติยภูมิ ไปจนถึงจตุตถภูมิขั้นสูง ความเข้มแข็งของเครือข่ายไม่ได้เกิดจากการส่งผู้ป่วยขึ้นสู่ยอดพีระมิดทางเดียว แต่เกิดจาก <strong>ระบบส่งต่อสองทิศทาง (Bidirectional Referral)</strong> ที่มีหน่วยบริการปฐมภูมิทำหน้าที่เป็นศูนย์กลางประสานการดูแล (<code>Coordination Hub</code>) ตามคุณลักษณะหลักของ Starfield และแนวคิด <code>5S–5M–5C</code>",
        "anchorHtml": "<strong>ตอบ LO 5 (Spec 5):</strong> พีระมิด 4 ระดับบริการ + <code>Up-referral / Down-referral</code> + ปฐมภูมิเป็นศูนย์กลาง (<code>4Cs / 5S–5M–5C</code>)",
        "keyPoints": [
            {
                "lead": "พีระมิดระดับบริการสุขภาพ 4 ระดับบนฐานการพึ่งตนเอง (#3 By Level of Health Resources):",
                "body": "ฐานล่างสุดคือการดูแลตนเองและครอบครัว เชื่อมสู่ (1) ปฐมภูมิใกล้บ้าน (2) ทุติยภูมิโดยแพทย์เฉพาะทางสาขาหลักและหอผู้ป่วยใน (3) ตติยภูมิซับซ้อนสูง และ (4) จตุตถภูมิ/ซุปราตติยภูมิ เช่น การปลูกถ่ายอวัยวะและโรคหายากซับซ้อน"
            },
            {
                "lead": "ระบบส่งต่อสองทิศทางพร้อมข้อมูลย้อนกลับ (Bidirectional Referral Loop):",
                "body": "ส่งต่อขึ้น (Up-referral) เมื่อเกินขีดความสามารถ และต้องส่งต่อย้อนกลับพร้อมแผนการดูแลชัดเจน (Down-referral + Discharge summary) เมื่อพ้นระยะวิกฤตเพื่อให้ชุมชนรับช่วงดูแลต่อเนื่องได้ปลอดภัย"
            },
            {
                "lead": "บริการปฐมภูมิคือหน้าที่เชิงระบบ ไม่ใช่แค่ขนาดตึกเล็ก (Starfield's 4Cs & 5S–5M–5C):",
                "body": "นิยามด้วยด่านแรกที่เข้าถึงง่าย (First-contact) ความต่อเนื่องระยะยาว (Continuity) ความครอบคลุมองค์รวม (Comprehensiveness) และการประสานงานข้ามระดับ (Coordination)"
            }
        ],
        "notes": "สไลด์คู่ที่ 19 (S38–S39): สอดคล้องกับสไลด์ P34–P35 ของอาจารย์ณัฐวุฒิ และ WHO World Health Report 2008 Primary Care as Coordination Hub"
    },
    {
        "id": "ecology-of-medical-care",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-4",
        "actLabel": "STAGE 3 · ECOLOGY OF MEDICAL CARE (1,000 PEOPLE / MONTH)",
        "timeA": "09.02 – 09.03 น.",
        "timeB": "09.03 – 09.03 น.",
        "title": "นิเวศวิทยาของการบริบาลทางการแพทย์ (Ecology of Medical Care): ความต้องการสุขภาพของประชากร 1,000 คนใน 1 เดือน",
        "fwImg": "hs2/hd_concise_fig09.jpg",
        "overallSummaryHtml": "การศึกษาคลาสสิกด้านนิเวศวิทยาการบริบาลทางการแพทย์ (White et al., 1961; Green et al., 2001) แสดงให้เห็นว่าในประชากรทั่วไป 1,000 คนต่อเดือน ผู้ที่มีอาการผิดปกติส่วนใหญ่ดูแลตนเองในชุมชน มีผู้มารับบริการผู้ป่วยนอกมากกว่าผู้ที่ต้องนอนโรงพยาบาลถึงประมาณ <strong>30 เท่า</strong> และมีไม่ถึง 1 คนที่ต้องพึ่งพาโรงพยาบาลโรงเรียนแพทย์ตติยภูมิขั้นสูง สะท้อนว่าด่านหน้าผู้ป่วยนอกและปฐมภูมิคือฐานรากตัวจริงของระบบสุขภาพ",
        "anchorHtml": "<strong>มุมมองประชากรศาสตร์คลินิก:</strong> สัดส่วนผู้ป่วยนอกต่อผู้ป่วยใน <code>~30 : 1</code> — โรงพยาบาลตติยภูมิเห็นเพียงยอดภูเขาน้ำแข็ง",
        "keyPoints": [
            {
                "lead": "ภาพลวงตาจากการฝึกในโรงพยาบาลมหาวิทยาลัย (Tertiary Referral Bias):",
                "body": "ในแต่ละเดือนจากประชากร 1,000 คน มีผู้มีอาการเจ็บป่วยราว 800 คน มารับบริการผู้ป่วยนอกประมาณ 217–327 คน นอนโรงพยาบาลทั่วไปเพียง 8 คน และเข้าถึงโรงพยาบาลโรงเรียนแพทย์เพียง < 1 คน"
            },
            {
                "lead": "การดูแลตนเองและระบบบริการปฐมภูมิรับภาระส่วนใหญ่ของสังคม:",
                "body": "หากระบบปฐมภูมิและบริการผู้ป่วยนอกอ่อนแอ เพียงร้อยละเล็กน้อยของผู้ป่วยที่ทะลักข้ามระดับจะทำให้ห้องฉุกเฉินและหอผู้ป่วยในของโรงพยาบาลใหญ่แออัดจนล่มสลายทันที"
            },
            {
                "lead": "การออกแบบระบบบริการต้องสอดคล้องกับสัดส่วนความต้องการจริงของประชากร:",
                "body": "ต้องกระจายทรัพยากร เสริมศักยภาพการดูแลตนเอง (Self-care literacy) และจัดระบบคัดกรองส่งต่อให้แม่นยำตามระดับความรุนแรงของปัญหา"
            }
        ],
        "notes": "สไลด์คู่ที่ 20 (S40–S41): อธิบายตัวเลขคลาสสิก Green et al. (2001) NEJM เพื่อให้ผู้เรียนเห็นเหตุผลเชิงประจักษ์ว่าทำไม Ambulatory & Primary Care จึงสำคัญยิ่ง"
    },
    {
        "id": "ambulatory-ods-newnormal",
        "section": "stage3",
        "sectionLabel": "Stage 3 · Each Block → IPCHS & Delivery",
        "actClass": "is-act-4",
        "actLabel": "STAGE 3 · AMBULATORY CARE, SELF-CONTAINED ODS & NEW OPD",
        "timeA": "09.03 – 09.04 น.",
        "timeB": "09.04 – 09.04 น.",
        "title": "การจัดระบบบริการผู้ป่วยนอก (Ambulatory Care), ศัลยกรรมวันเดียวกลับ (ODS) และคลินิกวิถีใหม่ (New Normal OPD)",
        "fwImg": "hs2/hd_concise_fig10.jpg",
        "overallSummaryHtml": "บริการผู้ป่วยนอก (<em>Ambulatory Care</em>) นิยามด้วยรูปแบบการรับบริการที่ไม่ต้องรับไว้ค้างคืนในโรงพยาบาล ซึ่งครอบคลุมกว้างกว่าบริการปฐมภูมิ การพัฒนาระบบผู้ป่วยนอกยุคใหม่มุ่งย้ายหัตถการที่ปลอดภัยออกจากหอผู้ป่วยในสู่ <strong>หน่วยผ่าตัดวันเดียวกลับแบบเบ็ดเสร็จ (Self-Contained ODS)</strong> และกระจายบริการติดตามโรคคงที่ออกสู่เครือข่ายใกล้บ้านและระบบการแพทย์ทางไกลเพื่อลดความแออัดและต้นทุนทางอ้อมของครอบครัว",
        "anchorHtml": "<strong>แยกคำสำคัญ (Quiz ข้อ 5):</strong> <code>Ambulatory Care</code> (รูปแบบไม่ค้างคืน — รวมคลินิกเฉพาะทาง รพศ.) &ne; <code>Primary Care</code> (หน้าที่ 4Cs) + เกณฑ์คัดกรอง <code>ODS 3 มิติ</code>",
        "keyPoints": [
            {
                "lead": "แยกแยะ Ambulatory Care ออกจาก Primary Care อย่างแม่นยำ:",
                "body": "คลินิกเฉพาะทางโรคหัวใจในโรงพยาบาลศูนย์จัดเป็น Ambulatory Care เพราะผู้ป่วยกลับบ้านได้ในวันเดียว แต่ไม่ใช่ Primary Care เพราะไม่ได้ทำหน้าที่ด่านแรกที่ดูแลองค์รวมต่อเนื่อง"
            },
            {
                "lead": "รูปแบบหน่วยผ่าตัดวันเดียวกลับแบบเบ็ดเสร็จ (Self-Contained ODS) และเกณฑ์คัดกรอง 3 มิติ:",
                "body": "แยกพื้นที่ห้องผ่าตัดและพักฟื้นออกจากคิวฉุกเฉินของ IPD เพื่อไม่ให้ถูกเลื่อนผ่าตัด โดยต้องคัดกรองครบ 3 มิติ คือ (1) ชนิดหัตถการความเสี่ยงต่ำ-ปานกลาง (2) สภาวะผู้ป่วยคงที่ (เช่น ASA I–II หรือ III ที่คุมโรคดี) และ (3) ความพร้อมทางสังคม มีผู้ดูแลพากลับและติดต่อฉุกเฉินได้สะดวก"
            },
            {
                "lead": "การจัดบริการผู้ป่วยนอกวิถีใหม่ลดความแออัด (Decentralized / New Normal OPD):",
                "body": "ผสานการเจาะเลือดใกล้บ้าน การแพทย์ทางไกล (Telemedicine) และการรับยาที่ร้านยาเครือข่ายหรือทางไปรษณีย์สำหรับผู้ป่วยอาการคงที่"
            }
        ],
        "notes": "สไลด์คู่ที่ 21 (S42–S43): ครอบคลุม Berman (2000), Castoro et al. (2007) Self-Contained ODS + 3D Selection Criteria และ DMS New Normal OPD"
    },
    {
        "id": "care-cycle-trajectories-7models",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CARE CYCLE, TRAJECTORIES & 7 MODELS OF CARE",
        "timeA": "09.04 – 09.05 น.",
        "timeB": "09.05 – 09.06 น.",
        "title": "ธรรมชาติการดำเนินโรค วงจรการดูแล (Care Cycle) และการจำแนก 7 รูปแบบการบริบาลตามความต้องการของประชากร",
        "fwImg": "hs2/hs2_nb_care_cycle_7models.jpg",
        "overallSummaryHtml": "การเปลี่ยนผ่านทางระบาดวิทยาจากยุคการเสียชีวิตเฉียบพลัน (<em>Sudden Death</em>) สู่ยุคเส้นทางโรคเรื้อรังที่มีระลอกกำเริบสลับฟื้นตัว (<em>The Hilly Road</em>) และสังคมสูงวัยที่เสื่อมถอยยาวนาน (<em>Delayed Death</em>) ทำให้รูปแบบโรงพยาบาลเฉียบพลันเพียงแบบเดียวไม่อาจตอบโจทย์ประชากรได้อีกต่อไป ระบบสุขภาพจึงต้องจำแนก <strong>รูปแบบการบริบาลออกเป็น 7 รูปแบบ</strong> ทั้งสายผู้ป่วยนอก/ควบคุมโรคเรื้อรังระยะยาวที่ไม่ต้องรอให้ทรุดเฉียบพลัน และสายวิกฤต–ฟื้นฟู–พึ่งพิง–ระยะท้าย",
        "anchorHtml": "<strong>แกนหลัก Models of Care:</strong> แยกเส้นทาง <code>Episodic Ambulatory vs. (3) Chronic Care</code> ออกจากเส้นทาง <code>(1) Emergency &rarr; (2) Acute &rarr; (4) IMC / (5) LTC / (6) Palliative &rarr; (7) EoLC</code>",
        "keyPoints": [
            {
                "lead": "ธรรมชาติของโรคและวงจรการดูแลพื้นฐาน (Natural Course & Generic Care Cycle — Verbeek & Lord, 2007):",
                "body": "เชื่อมร้อยตั้งแต่ระยะเสี่ยงและก่อนมีอาการ (ส่งเสริม-ป้องกันและคัดกรองในระดับประชากร/กลุ่มเสี่ยง) สู่ระยะมีอาการทางคลินิก (วินิจฉัย รักษา จัดการต่อเนื่อง และฟื้นฟูในระดับบุคคล)"
            },
            {
                "lead": "เส้นทางผู้ป่วยนอกและโรคเรื้อรังไม่จำเป็นต้องเริ่มจากภาวะทรุดเฉียบพลัน (Outpatient vs. Chronic Trajectory):",
                "body": "ผู้ไม่มีโรคประจำตัวที่มีอาการเจ็บป่วยเล็กน้อยใช้บริการผู้ป่วยนอกแบบครั้งคราว (Episodic Ambulatory Care) แล้วกลับสู่ปกติ ขณะที่ผู้ป่วยโรคไม่ติดต่อเรื้อรัง เช่น เบาหวานหรือความดันโลหิตสูง ต้องเข้าสู่ (3) Chronic Care เชิงรุกต่อเนื่องระยะยาวเพื่อประคองสุขภาพและป้องกันไม่ให้เกิด Acute Drop"
            },
            {
                "lead": "เส้นทางภาวะวิกฤต หลังพ้นวิกฤต และระยะท้ายของชีวิต (Acute, Post-Acute & Advanced Trajectories):",
                "body": "เมื่อเกิดวิกฤตคุกคามชีวิตต้องใช้ (1) Emergency Care และ (2) Acute Care เพื่อกู้ชีพและทำให้โรคสงบ ก่อนส่งต่อสู่สะพานฟื้นฟู (4) IMC (≤ 6 เดือน) หรือการพยุงกิจวัตรระยะยาว (5) LTC และผสาน (6) Palliative Care ตั้งแต่เริ่มมีความทุกข์ทรมานไปจนถึง (7) End-of-Life Care ในช่วง ≤ 12 เดือนสุดท้าย"
            }
        ],
        "notes": "สไลด์คู่ที่ 22 (S44–S45): สังเคราะห์สไลด์ P02–P07 ของอาจารย์ณัฐวุฒิ พร้อมแยกกราฟ Episodic Ambulatory vs Chronic Care (เช่น เบาหวาน) ออกจากกราฟ Acute Drop ตามคำแนะนำของอาจารย์"
    },
    {
        "id": "6w-service-design-engine",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · LO 6 · TWO-STEP 6W SERVICE DESIGN ENGINE",
        "timeA": "09.06 – 09.06 น.",
        "timeB": "09.06 – 09.07 น.",
        "title": "เครื่องยนต์การออกแบบบริการสุขภาพ 2 ขั้นตอนตามกรอบ 6W (Function Drives Structure)",
        "fwImg": "hs2/hd_6w_engine.jpg",
        "overallSummaryHtml": "หลักสำคัญของการออกแบบรูปแบบการบริบาลคือ <strong>'เป้าหมายและหน้าที่เป็นตัวกำหนดโครงสร้าง' (Function Drives Structure)</strong> โดยใช้กรอบคำถาม <code>6W</code> แบ่งเป็น 2 ขั้นตอน เริ่มจากการวินิจฉัยสถานะผู้ป่วยและเป้าหมายทางคลินิก (<code>WHO &amp; WHY</code>) เสียก่อน แล้วจึงออกแบบกรอบเวลา กิจกรรมบริการ สหวิชาชีพ และสถานที่รับบริการ (<code>WHEN · WHAT · WHICH · WHERE</code>) ให้สอดรับกันอย่างแม่นยำ",
        "anchorHtml": "<strong>เครื่องมือวิเคราะห์ Case 2 &amp; Case 3 (Spec 6):</strong> ขั้นที่ 1 <code>WHO &amp; WHY</code> กำหนด ขั้นที่ 2 <code>WHEN · WHAT · WHICH · WHERE</code>",
        "keyPoints": [
            {
                "lead": "ขั้นตอนที่ 1 — ตั้งต้นจากสภาวะผู้ป่วยและเป้าหมายหลักของการดูแล (Step 1: WHO & WHY):",
                "body": "ถามว่าผู้ป่วยอยู่ในสภาวะความคงที่ทางคลินิกและขีดความสามารถในการพึ่งตนเองระดับใด (WHO) และเป้าหมายสูงสุดในระยะนั้นคือกู้ชีพ ทำให้โรคสงบ ฟื้นฟูสมรรถภาพ คุมโรคเรื้อรัง พยุงกิจวัตร หรือบรรเทาความทุกข์ทรมาน (WHY)"
            },
            {
                "lead": "ขั้นตอนที่ 2 — ออกแบบระบบจัดบริการ 4 มิติให้สอดคล้องกัน (Step 2: WHEN · WHAT · WHICH · WHERE):",
                "body": "กำหนดกรอบเวลาความเร่งด่วนและความถี่ (WHEN) ชุดกิจกรรมและกระบวนการดูแลหลัก (WHAT) องค์ประกอบทีมสหวิชาชีพและผู้ดูแล (WHICH) และสถานที่จัดบริการพร้อมทิศทางส่งต่อ (WHERE)"
            },
            {
                "lead": "ผู้ป่วยหนึ่งคนต้องเปลี่ยนผ่านหลายรูปแบบการดูแลตามจังหวะโรค (Dynamic Longitudinal Journey):",
                "body": "เช่น ผู้ป่วยโรคหลอดเลือดสมองตีบเฉียบพลันต้องเคลื่อนจาก Emergency (นาทีทอง) ➔ Acute Stroke Unit (วัน-สัปดาห์) ➔ IMC ฟื้นฟูเข้มข้น (≤ 6 เดือน) ➔ Chronic Care คุมปัจจัยเสี่ยงที่ปฐมภูมิระยะยาว"
            }
        ],
        "notes": "สไลด์คู่ที่ 23 (S46–S47): กรอบ 6W เป็นแกนวิเคราะห์หลักที่นักศึกษาต้องนำไปใช้เปรียบเทียบรูปแบบการดูแลในใบงาน Case Discussion ที่ 2 และ 3"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-01-emergency",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (1) Emergency Care: นาทีวิกฤตจากจุดเกิดเหตุหกล้ม ➔ ER & ICU",
        "vdoPoster": "hs2/vdo_01_emergency.jpg",
        "clips": [
            {
                "ytId": "PLLubuaAJgQ",
                "start": 2,
                "end": 28,
                "tabLabel": "คลิป A: รามาฯ ICU กู้ชีพวิกฤต (00:02–00:28 · 26s)",
                "caption": "โฆษณา มูลนิธิรามาธิบดี — นาทีวิกฤตคุกคามชีวิตในห้องฉุกเฉินและหอผู้ป่วยวิกฤต (ตัดเฉพาะ 26 วินาทีสำคัญ)"
            },
            {
                "ytId": "Lufoqu8CCRQ",
                "start": 15,
                "end": 62,
                "tabLabel": "คลิป B: รพ.แพร่ ล้มสะโพกหัก & EMS 1669 (00:15–01:02 · 47s)",
                "caption": "รพ.แพร่ Fast Track Hip Fracture — จังหวะผู้สูงอายุหกล้มสะโพกหักที่บ้าน ทีมกู้ชีพดามสะโพก ณ จุดเกิดเหตุและนำส่ง ER"
            }
        ],
        "prompts": [
            {
                "lead": "WHO & WHEN (สภาวะคุกคามชีวิตและกรอบเวลา):",
                "body": "สังเกตความวิกฤตต่อเวลาเป็น 'นาที–ชั่วโมง' ทั้งภาวะฉุกเฉินใน ICU และอุบัติเหตุหกล้มสะโพกหักเฉียบพลันในผู้สูงอายุที่ไม่สามารถนัดหมายล่วงหน้าได้"
            },
            {
                "lead": "WHAT & WHERE (ห่วงโซ่กู้ชีพเริ่มตั้งแต่จุดเกิดเหตุ):",
                "body": "Emergency Care ไม่ได้เริ่มเมื่อถึงโรงพยาบาล แต่เชื่อมตั้งแต่การรู้จำอาการเร็ว การดามสะโพกและเคลื่อนย้ายปลอดภัยโดยทีม EMS 1669 สู่ช่องทางด่วนห้องฉุกเฉิน (ER Fast Track)"
            },
            {
                "lead": "WHY (เป้าหมายหลักก่อนส่งไม้ต่อ):",
                "body": "กู้ชีพ ประคองสัญญาณชีพ ระงับปวดเฉียบพลัน และส่งต่อไปยังการรักษาจำเพาะในระยะ Acute Care โดยไม่เสียเวลาทอง"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (1) Emergency Care และห่วงโซ่บริการฉุกเฉินของ WHO &rarr;",
        "notes": "เล่นคลิปสั้นกระชับ 26–47 วินาที (ตัดอารัมภบทออกทั้งหมด) เพื่อกระตุ้นการสังเกตห่วงโซ่ Emergency Care ตั้งแต่จุดเกิดเหตุถึงห้องฉุกเฉินและ ICU",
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
        "title": "รูปแบบที่ (1) Emergency Care: การดูแลผู้ป่วยฉุกเฉินภาวะคุกคามชีวิตเร่งด่วนและห่วงโซ่กู้ชีพ 1669",
        "fwImg": "hs2-concise-fig06.png",
        "overallSummaryHtml": "การดูแลผู้ป่วยฉุกเฉิน (<em>Emergency Care</em>) นิยามด้วย <strong>ความวิกฤตต่อเวลาและภาวะคุกคามชีวิตเฉพาะหน้า</strong> ที่ต้องการการกู้ชีพและคัดแยกโดยไม่นัดหมายล่วงหน้า ในกรอบเวลาเป็นนาทีถึงชั่วโมง ไม่ได้นิยามด้วยสถานที่เพียงอย่างเดียว ประสิทธิผลของระบบจึงขึ้นอยู่กับความไร้รอยต่อของห่วงโซ่กู้ชีพตั้งแต่จุดเกิดเหตุ (<code>EMS 1669</code>) ห้องฉุกเฉิน (<code>ED</code>) ไปจนถึงการส่งต่อเข้าสู่หน่วยรักษาจำเพาะอย่างทันท่วงที",
        "anchorHtml": "<strong>Model (1) Anatomy:</strong> <code>Physiologically Unstable / Time-Critical</code> &middot; เป้าหมายกู้ชีพ (นาที–ชั่วโมง) &middot; <code>Pre-hospital 1669 &rarr; ED</code>",
        "keyPoints": [
            {
                "lead": "สภาวะผู้ป่วยและจุดเน้นหลัก (Core Focus & Patient Status — WHO Emergency Care Framework, 2018):",
                "body": "ผู้ป่วยมีสัญญาณชีพไม่คงที่หรือเสี่ยงเสียชีวิต/พิการรุนแรงเฉียบพลัน เช่น หัวใจหยุดเต้น การหายใจล้มเหลว ช็อก บาดเจ็บรุนแรง หรือโรคหลอดเลือดสมอง/หัวใจขาดเลือดเฉียบพลัน ที่ต้องกู้ชีพและเปิดทางเดินหายใจ-ไหลเวียนเลือดทันที"
            },
            {
                "lead": "ห่วงโซ่บริการฉุกเฉินไร้รอยต่อ (Scene ➔ Transport 1669 ➔ ED / Rapid Response):",
                "body": "เชื่อมตั้งแต่การรู้จำอาการเร็วของผู้พบเหตุ ศูนย์สั่งการและปฏิบัติการฉุกเฉินนอกโรงพยาบาล (สายด่วน 1669) การคัดแยกความเร่งด่วน (Triage) และการกู้ชีพในห้องฉุกเฉินหรือทีมกู้ชีพในโรงพยาบาล"
            },
            {
                "lead": "จุดตัดสำคัญที่ไม่สับสนกับรูปแบบอื่น (Key Distinction):",
                "body": "ผู้ป่วยอาการเล็กน้อยที่เดินมาห้องฉุกเฉินนอกเวลาราชการไม่ใช่ Emergency Care โดยเนื้อแท้ ขณะที่ผู้ป่วยในหอผู้ป่วยที่ทรุดตัวเฉียบพลันต้องได้รับการดูแลแบบ Emergency Resuscitation ทันที"
            }
        ],
        "notes": "สไลด์คู่ที่ 24 (S48–S49): สอดคล้องกับสไลด์ P08–P10 ของอาจารย์ณัฐวุฒิ และ WHO Emergency Care System Framework (2018)"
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
                "lead": "WHO (ความแปรปรวนทางคลินิก — Clinically Volatile):",
                "body": "แม้ผ่านการคัดแยกฉุกเฉินมาแล้ว ผู้ป่วยสูงอายุกระดูกสะโพกหักมักมีโรคร่วมแปรปรวน เช่น หัวใจเต้นผิดจังหวะ (AF) ที่ต้องเฝ้าระวังใกล้ชิดในหอผู้ป่วยใน"
            },
            {
                "lead": "WHICH & WHAT (การบริบาลผู้ป่วยในแบบสหวิชาชีพเร่งรัด):",
                "body": "ศัลยแพทย์ออร์โธปิดิกส์ อายุรแพทย์ และวิสัญญีแพทย์ร่วมประเมิน Pre-op Clearance อย่างรวดเร็วเพื่อผ่าตัดภายใน 48–72 ชั่วโมง ลดภาวะแทรกซ้อนจากการนอนติดเตียง"
            },
            {
                "lead": "WHY (มีจุดสิ้นสุดของรอบการรักษาชัดเจน):",
                "body": "มุ่งรักษาพยาธิสภาพเฉียบพลันและทำให้สัญญาณชีพคงที่ (Medical Stabilization) เพื่อเตรียมส่งไม้ต่อสู่ระยะฟื้นฟูสมรรถภาพ"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (2) Acute Care และข้อควรระวังกับดัก 'สัญญาณชีพแรกรับปกติ' &rarr;",
        "notes": "คลิปต่อเนื่องจากผู้ป่วยสะโพกหัก รพ.แพร่ ช่วง 04:33–05:18 (45 วินาที) แสดงบทบาท Inpatient Acute Care และการประสานทีมสหวิชาชีพก่อนผ่าตัด",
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
        "title": "รูปแบบที่ (2) Acute Care: การดูแลระยะเฉียบพลันในโรงพยาบาล และกับดัก 'สัญญาณชีพปกติ' ในภาวะละเลยตนเองรุนแรง",
        "fwImg": "hs2/hd_acute_care_framework.jpg",
        "overallSummaryHtml": "การดูแลระยะเฉียบพลัน (<em>Acute Care</em>) มุ่งวินิจฉัยและบำบัดรักษาภาวะเจ็บป่วยรุนแรงหรือโรคที่กำเริบเฉียบพลันซึ่งยังมีความแปรปรวนทางคลินิกสูง (<em>Clinically Volatile</em>) จำเป็นต้องใช้ทรัพยากรเฝ้าระวังและรักษาต่อเนื่องระดับโรงพยาบาลในกรอบเวลาเป็นวันถึงสัปดาห์ โดยต้องระวังว่าข้อบ่งชี้รับเป็นผู้ป่วยในไม่ได้ดูเฉพาะสัญญาณชีพผิดปกติ แต่รวมถึงภาวะละเลยการดูแลตนเองรุนแรงที่เกินขีดความสามารถของครอบครัว",
        "anchorHtml": "<strong>Model (2) &amp; กับดัก Case 2 (Quiz ข้อ 6):</strong> <code>Clinically Volatile</code> (วัน–สัปดาห์) + เกณฑ์ <code>Severe Self-Neglect</code> แม้ Vital Signs แรกรับปกติ!",
        "keyPoints": [
            {
                "lead": "สภาวะผู้ป่วยและเป้าหมายหลัก (Medically Unstable / Clinically Volatile — SHA 2011 / OECD):",
                "body": "โรคกำลังดำเนินอยู่หรือเสี่ยงทรุดลงหากไม่ได้รับการเฝ้าระวังใกล้ชิดตลอด 24 ชั่วโมง การให้ยาทางหลอดเลือด การผ่าตัด หรือการดูแลในหอผู้ป่วยใน (IPD) หอผู้ป่วยวิกฤต (ICU) โดยมีเป้าหมายเพื่อรักษาให้หายหรือทำให้สภาวะทางการแพทย์คงที่ (Medical Stabilization)"
            },
            {
                "lead": "กฎคัดกรองสำคัญ: อย่าหลงกับดัก 'สัญญาณชีพแรกรับปกติ' (Severe Self-Neglect Triage Rule):",
                "body": "ผู้ป่วยโรคเรื้อรังหรือจิตเวชที่อาการกำเริบรุนแรง ไม่ดื่มน้ำและไม่รับประทานอาหารหลายวัน หรือเสี่ยงทำร้ายตนเอง/ผู้อื่นเกินขีดความสามารถที่บ้านจะดูแลได้ปลอดภัย ต้องรับเข้า Inpatient Acute Care ทันทีแม้ความดันและชีพจรแรกรับยังปกติ"
            },
            {
                "lead": "มีจุดสิ้นสุดของรอบการรักษาชัดเจนเพื่อส่งไม้ต่อ (Defined Episode & Safe Discharge):",
                "body": "เมื่อพ้นภาวะแปรปรวนเฉียบพลันแล้ว ต้องวางแผนจำหน่ายเชื่อมสู่ IMC, LTC หรือคลินิกโรคเรื้อรังปฐมภูมิ ไม่ใช่ปล่อยกลับบ้านแบบขาดช่วง"
            }
        ],
        "notes": "สไลด์คู่ที่ 25 (S50–S51): สอดคล้องกับสไลด์ P11–P12 ของอาจารย์ณัฐวุฒิ และภาพกรอบ Acute Care ที่ใช้ใน Case Discussion ที่ 2"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-03-chronic",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (3) Chronic Care: ร.ร.อ่อนหวาน (Remission) & หมู่บ้านลดหวาน–มัน–เค็ม",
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
                "lead": "WHO & WHERE (ผู้ป่วยอาการคงที่ในวิถีชีวิตจริง 365 วัน):",
                "body": "โรคไม่ติดต่อเรื้อรัง (NCDs) ไม่สามารถจัดการสำเร็จได้ด้วยคำสั่งสั้นๆ ในห้องตรวจโรงพยาบาลเดือนละไม่กี่นาที แต่ขึ้นอยู่กับการตัดสินใจในชีวิตประจำวันที่บ้านและชุมชน"
            },
            {
                "lead": "Self-Management Support × Proactive Team (คลิป A):",
                "body": "ร.ร.อ่อนหวานเปลี่ยนผู้ป่วยเป็น 'นักบินร่วม' ด้วยสื่อจานอาหาร การตรวจติดตามน้ำตาลด้วยตนเอง และกลไกกองทุน กปท. ร่วมกับ รพ.สต. จนผู้ป่วยเข้าสู่ระยะโรคสงบได้จริง"
            },
            {
                "lead": "Expanded CCM — ปรับสิ่งแวดล้อมชุมชนเอื้อสุขภาพ (คลิป B):",
                "body": "การสุ่มวัดความเค็มในอาหารและรณรงค์ไม่ปรุงเพิ่มระดับหมู่บ้าน เชื่อมการดูแลรายบุคคลเข้ากับการสร้างสิ่งแวดล้อมสนับสนุนตามกรอบ Expanded Chronic Care Model"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (3) Chronic Care (Wagner's CCM &rarr; Expanded CCM &rarr; WHO ICCC) &rarr;",
        "notes": "คลิปกรณีศึกษาไทย 2 มิติของการดูแลโรคเรื้อรัง: การสนับสนุนการจัดการตนเองสู่ Diabetes Remission (ท่าทราย) และการปรับสิ่งแวดล้อมอาหารชุมชน (ลดหวานมันเค็ม)",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 3 → CHRONIC CARE",
        "timeWindow": "09.11 – 09.13 น."
    },
    {
        "id": "model3-chronic-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (3) CHRONIC CARE (CCM & EXPANDED CCM)",
        "timeA": "09.13 – 09.13 น.",
        "timeB": "09.13 – 09.14 น.",
        "title": "รูปแบบที่ (3) Chronic Care: การจัดการโรคเรื้อรังเชิงรุกระยะยาว (Wagner's CCM → Expanded CCM → WHO ICCC)",
        "fwImg": "hs2/hd_concise_fig11.jpg",
        "overallSummaryHtml": "การดูแลโรคเรื้อรัง (<em>Chronic Care</em>) เป็นการจัดการภาวะเจ็บป่วยระยะยาวที่ไม่หายขาดในผู้ป่วยที่สัญญาณชีพคงที่และใช้ชีวิตอยู่ในชุมชน โดยต้องเปลี่ยนกระบวนทัศน์จากระบบตั้งรับที่รอให้เกิดภาวะแทรกซ้อน มาเป็นการดูแลเชิงรุกที่มีการวางแผนล่วงหน้าตามต้นแบบ <strong>Chronic Care Model (Wagner, 1998)</strong> ที่สร้างปฏิสัมพันธ์อันเกิดผลระหว่างผู้ป่วยที่มีความรู้และตื่นตัว กับทีมสุขภาพที่เตรียมพร้อมเชิงรุก",
        "anchorHtml": "<strong>Model (3) Anatomy (Case 2):</strong> <code>Vital Signs Stable · Non-Curable NCD</code> (เดือน–ตลอดชีวิต) &middot; <code>Informed Activated Patient &times; Prepared Proactive Team</code>",
        "keyPoints": [
            {
                "lead": "หัวใจของ Wagner's Chronic Care Model (CCM): เปลี่ยนผู้ป่วยจากผู้รับคำสั่งเป็น 'นักบินร่วม':",
                "body": "เชื่อมทรัพยากรชุมชนเข้ากับองค์ประกอบระบบบริการ 4 ด้าน ได้แก่ การสนับสนุนการจัดการตนเอง (Self-Management Support) การออกแบบระบบบริการเชิงรุก การตัดสินใจตามหลักฐานวิชาการ และระบบสารสนเทศทะเบียนโรค (Clinical Information Systems)"
            },
            {
                "lead": "วงจรสนับสนุนการจัดการตนเองแบบร่วมมือกัน (Collaborative Self-Management Cycle):",
                "body": "เก็บข้อมูลคลินิกและประสบการณ์ผู้ป่วยตั้งแต่ก่อนพบแพทย์ ร่วมตั้งเป้าหมายและแผนการดูแลระหว่างพบแพทย์ (Shared Care Plan) และติดตามเชื่อมแหล่งสนับสนุนในชุมชนต่อเนื่องหลังพบแพทย์"
            },
            {
                "lead": "ขยายสู่ระดับประชากรและมหภาค (Expanded CCM & WHO ICCC — Micro · Meso · Macro):",
                "body": "ผสานกลยุทธ์สร้างเสริมสุขภาพประชากรและนโยบายมหภาค (เช่น ภาษีน้ำตาล การควบคุมยาสูบ และสิ่งแวดล้อมเอื้อต่อสุขภาพ) เข้ากับหุ้นส่วนสามประสาน ผู้ป่วยและครอบครัว–ทีมสุขภาพ–ชุมชน"
            }
        ],
        "notes": "สไลด์คู่ที่ 26 (S52–S53): สังเคราะห์สไลด์ P13–P16 (Chronic Care, Wagner CCM, Self-Management Support) และ P100–P108 (Expanded CCM) เข้ากับ WHO ICCC"
    },
    {
        "vdoTrigger": true,
        "id": "hs2-vdo-04-imc",
        "title": "กรณีศึกษาจากภาพเคลื่อนไหวก่อนเข้า Model (4) Intermediate Care: ฝึกลุกเดินหลังผ่าตัดและโปรแกรม PIMC เชื่อมบ้าน",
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
                "lead": "WHO (พ้นวิกฤตแล้วแต่ยังบกพร่องสมรรถนะกิจวัตร):",
                "body": "หลังผ่าตัดข้อสะโพก สัญญาณชีพของผู้ป่วยคงที่แล้ว แต่ยังไม่สามารถลุกเดินและทำกิจวัตรประจำวันด้วยตนเองได้อย่างปลอดภัย (Barthel Index < 15)"
            },
            {
                "lead": "WHAT (ปรัชญา Reablement — ฝึกให้ทำเอง ไม่ใช่ทำให้แทน):",
                "body": "ทีมกายภาพบำบัดและพยาบาลเริ่มฝึกยืนและก้าวเดินด้วย Walker 3 จังหวะพร้อมสอนญาติข้างเตียงตั้งแต่วันที่ 2–3 หลังผ่าตัด"
            },
            {
                "lead": "WHEN & WHERE (สะพานเชื่อมเวลาทอง ≤ 6 เดือน):",
                "body": "โปรแกรม PIMC ส่งต่อแผนฟื้นฟูจากหอผู้ป่วยสู่โรงพยาบาลชุมชนและบ้านอย่างเป็นระบบ เพื่อสกัดกั้นไม่ให้ผู้สูงอายุกลายสภาพเป็นผู้ป่วยติดเตียงถาวร"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (4) Intermediate Care (IMC) และพีระมิดบริการฟื้นฟู 5 ระดับ &rarr;",
        "notes": "คลิปต่อเนื่องช่วงที่ 3 ของผู้ป่วยสะโพกหัก รพ.แพร่ (07:52–08:38 · 46 วินาที) ชี้ให้เห็นรอยต่อจาก Acute Care สู่ Intermediate Care (IMC)",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · CLINICAL VDO TRIGGER 4 → INTERMEDIATE CARE",
        "timeWindow": "09.14 – 09.15 น."
    },
    {
        "id": "model4-intermediate-care",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MODEL (4) INTERMEDIATE CARE (IMC · ≤ 6 MONTHS)",
        "timeA": "09.15 – 09.15 น.",
        "timeB": "09.15 – 09.16 น.",
        "title": "รูปแบบที่ (4) Intermediate Care (IMC): สะพานฟื้นฟูสมรรถภาพและ Reablement ภายใน Golden Period (≤ 6 เดือน)",
        "fwImg": "hs2/hd_concise_fig07.jpg",
        "overallSummaryHtml": "การดูแลระยะกลาง (<em>Intermediate Care: IMC</em>) เป็นบริการฟื้นฟูสมรรถภาพและฝึกทักษะการพึ่งตนเอง (<em>Reablement</em>) ที่มีกรอบเวลาจำกัด (ไม่เกิน 6 เดือนหลังพ้นวิกฤต) ทำหน้าที่เป็นสะพานเชื่อมทั้งขาลงหลังจำหน่ายจากโรงพยาบาลเฉียบพลัน (<em>Step-Down</em>) และขาขึ้นจากชุมชนเพื่อหลีกเลี่ยงการนอนโรงพยาบาลโดยไม่จำเป็น (<em>Step-Up</em>) เพื่อป้องกันไม่ให้ผู้ป่วยและผู้สูงอายุภาวะเปราะบางหลุดเข้าสู่ภาวะทุพพลภาพติดเตียงถาวร",
        "anchorHtml": "<strong>Model (4) Anatomy:</strong> <code>Medically Stable + Functionally Impaired (BI &lt; 15)</code> &middot; คาดหวังการฟื้นตัวใน <code>&le; 6 เดือน</code> &middot; <code>Reablement</code>",
        "keyPoints": [
            {
                "lead": "เงื่อนไขสำคัญของผู้ป่วยและเป้าหมายที่มีกำหนดเวลาชัดเจน (NICE NG74 & เกณฑ์ สธ. ไทย):",
                "body": "ผู้ป่วยพ้นวิกฤตและสัญญาณชีพคงที่แล้ว (Medical stability is a prerequisite) แต่ยังสูญเสียความสามารถในการทำกิจวัตร (เช่น Stroke, TBI, SCI, กระดูกสะโพกหักในผู้สูงอายุที่มี Barthel Index < 15) และมีศักยภาพฟื้นคืนสมรรถภาพได้ภายในช่วงเวลาทอง 6 เดือน"
            },
            {
                "lead": "ปรัชญา Reablement: 'ฝึกและชี้แนะให้ทำเอง' ไม่ใช่ 'ทำให้แทนทั้งหมด':",
                "body": "ทีมสหวิชาชีพ (แพทย์เวชศาสตร์ฟื้นฟู พยาบาล นักกายภาพบำบัด นักกิจกรรมบำบัด โภชนากร) ประเมินองค์รวมและปรับสภาพบ้านเพื่อกระตุ้นให้ผู้ป่วยกลับมาช่วยเหลือตนเองได้สูงสุด"
            },
            {
                "lead": "จุดตัดที่แยก IMC ออกจาก Acute Care และ LTC อย่างชัดเจน:",
                "body": "ต่างจาก Acute Care ตรงที่ไม่มีความแปรปรวนของโรคเฉียบพลันแล้ว และต่างจาก LTC ตรงที่ IMC 'มุ่งหวังการฟื้นคืนสมรรถภาพและมีเป้าหมายจำหน่ายออกตามกรอบเวลาจำกัด'"
            }
        ],
        "notes": "สไลด์คู่ที่ 27 (S54–S55): เชื่อมสไลด์ P17–P24 และ P27–P28 ของอาจารย์ณัฐวุฒิ (รวมตัวอย่าง PIMC กระดูกสะโพกหักและการสกัดกั้นภาวะเปราะบางไม่ให้ตกสู่ทุพพลภาพ ศรีนนท์ประเสริฐ 2567)"
    },
    {
        "id": "who-rehab-pyramid",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · WHO 5-TIER REHABILITATION PYRAMID",
        "timeA": "09.16 – 09.17 น.",
        "timeB": "09.17 – 09.17 น.",
        "title": "พีระมิดบริการฟื้นฟูสมรรถภาพ 5 ระดับของ WHO และการบูรณาการสมรรถนะการทำงาน (ICF Functioning)",
        "fwImg": "hs2/hd_concise_fig08.jpg",
        "overallSummaryHtml": "องค์การอนามัยโลกยกระดับการฟื้นฟูสมรรถภาพให้เป็นยุทธศาสตร์สุขภาพถ้วนหน้าสำหรับประชากรทุกกลุ่มที่สูญเสียการทำงานของร่างกายตามกรอบ <code>ICF</code> โดยจัดโครงสร้างเป็นพีระมิด 5 ระดับ ตั้งแต่หน่วยฟื้นฟูเฉพาะทางซับซ้อนสูงในโรงพยาบาลตติยภูมิ เชื่อมลงสู่บริการเวชกรรมฟื้นฟูผู้ป่วยใน/ผู้ป่วยนอก บริการปฐมภูมิ และฐานชุมชน เพื่อให้การส่งไม้ต่อจาก <code>IMC</code> กลับสู่บ้านมีความต่อเนื่องไม่ขาดตอน",
        "anchorHtml": "<strong>โครงสร้างหนุนเสริม IMC &amp; LTC:</strong> พีระมิดฟื้นฟู 5 ระดับของ WHO + อุปกรณ์ช่วยความพิการ (<code>Assistive Technology</code>) ใกล้บ้าน",
        "keyPoints": [
            {
                "lead": "ยึดสมรรถนะการใช้ชีวิตจริงตามกรอบ ICF เป็นเป้าหมาย (Functioning, Not Disease Alone):",
                "body": "ประเมินครบทั้งโครงสร้างร่างกาย การทำกิจกรรม การมีส่วนร่วมทางสังคม และปัจจัยสิ่งแวดล้อมที่เอื้อหรือเป็นอุปสรรคต่อผู้ป่วย"
            },
            {
                "lead": "โครงสร้างบริการฟื้นฟู 5 ระดับตั้งแต่ตติยภูมิถึงชุมชน (5-Tier Service Pyramid):",
                "body": "ระดับบนสุดคือศูนย์ฟื้นฟูเฉพาะทางซับซ้อนสูง (เช่น บาดเจ็บไขสันหลัง/สมองรุนแรง) ลดหลั่นสู่หอผู้ป่วยและคลินิกฟื้นฟูในโรงพยาบาลทั่วไป หน่วยบริการปฐมภูมิ และการฟื้นฟูโดยชุมชน (CBR) ที่เข้าถึงบ้านผู้ป่วย"
            },
            {
                "lead": "การเข้าถึงกายอุปกรณ์และเทคโนโลยีช่วยเหลือเป็นส่วนหนึ่งของระบบบริการหลัก:",
                "body": "การจัดหาอุปกรณ์ช่วยเดิน รถเข็น และดัดแปลงสภาพแวดล้อมบ้านอย่างเหมาะสมช่วยลดการพึ่งพิงและลดการกลับเข้ารักษาซ้ำในโรงพยาบาล"
            }
        ],
        "notes": "สไลด์คู่ที่ 28 (S56–S57): ขยายความระบบนิเวศเวชศาสตร์ฟื้นฟูที่รองรับทั้ง IMC และ LTC ตามกรอบ WHO Rehabilitation in Health Systems"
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
                "lead": "WHO & WHY (สูญเสียสมรรถภาพถาวร · มุ่งพยุงกิจวัตรและศักดิ์ศรี):",
                "body": "เมื่อผู้สูงอายุมีภาวะพึ่งพิงถาวรเกินกว่าจะฟื้นกลับเป็นปกติ เป้าหมายหลักเปลี่ยนมาเป็นการพยุงกิจวัตรประจำวัน (ADL) ป้องกันแผลกดทับ และแบ่งเบาภาระครอบครัว"
            },
            {
                "lead": "Health–Social Care Integration (คลิป A):",
                "body": "ลำสนธิโมเดลเชื่อม Care Manager วิชาชีพจากระบบสุขภาพ เข้ากับนักบริบาลชุมชน (CG) และงบประมาณสวัสดิการท้องถิ่นของ อบต. ลงเยี่ยมดูแลถึงบ้านสม่ำเสมอ"
            },
            {
                "lead": "สมการ WHO Functional Ability = IC × Environment (คลิป B):",
                "body": "แม้ขีดความสามารถทางกายภายใน (Intrinsic Capacity) ลดลงถาวร แต่การเทปูนทำทางลาดและดัดแปลงพื้นที่อาบน้ำช่วยให้สิ่งแวดล้อมชดเชยข้อจำกัดได้อย่างเป็นรูปธรรม"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด รูปแบบที่ (5) Long-Term Care (LTC) และสมการความสามารถเชิงหน้าที่ของ WHO &rarr;",
        "notes": "คลิปต้นแบบ LTC ของไทย ณ อ.ลำสนธิ จ.ลพบุรี ทั้งมิตินักบริบาลชุมชนร่วมกับท้องถิ่น และการดัดแปลงสภาพแวดล้อมบ้านผู้ป่วย",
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
        "title": "รูปแบบที่ (5) Long-Term Care (LTC): การพยุงความสามารถเชิงหน้าที่ (IC × Environment) เมื่อสูญเสียสมรรถภาพถาวร",
        "fwImg": "hs2-concise-fig12.png",
        "overallSummaryHtml": "การดูแลระยะยาว (<em>Long-Term Care: LTC</em>) มุ่งให้การสนับสนุนทางการแพทย์ กิจวัตรส่วนบุคคล และสังคมอย่างต่อเนื่องไม่จำกัดระยะเวลา แก่ผู้ที่สัญญาณชีพคงที่แต่มีการสูญเสียขีดความสามารถภายในกายหรือสมองอย่างถาวร (เช่น ติดบ้านติดเตียง หรือสมองเสื่อมหลังพ้นระยะฟื้นตัว 6 เดือน) โดยชดเชยด้วย <strong>สภาพแวดล้อมและระบบผู้ดูแล (Intrinsic Capacity × Environment)</strong> เพื่อคงความสามารถเชิงหน้าที่และศักดิ์ศรีความเป็นมนุษย์",
        "anchorHtml": "<strong>Model (5) Anatomy (Case 3):</strong> <code>Sustained Functional Dependence (&ge;1 Basic ADL)</code> &middot; ระยะเปิดยาวนาน &middot; <code>CM + CG + อปท. + Respite Care</code>",
        "keyPoints": [
            {
                "lead": "กรอบสูงวัยอย่างมีสุขภาวะของ WHO: Functional Ability = Intrinsic Capacity × Environment:",
                "body": "แม้อายุหรือโรคทำให้ขีดความสามารถภายในร่างกายและสติปัญญา (IC) ลดลงถาวร แต่หากจัดสภาพแวดล้อมทางกายภาพ อุปกรณ์ช่วยเหลือ และผู้ดูแลให้เหมาะสม ผู้สูงอายุยังสามารถดำรงชีวิตอย่างมีศักดิ์ศรีได้"
            },
            {
                "lead": "จุดตัดสำคัญจาก IMC และ Chronic Care (How LTC is Distinguished):",
                "body": "ผู้ป่วยมีความจำเป็นต้องพึ่งพิงในการทำกิจวัตรพื้นฐาน (≥ 1 Basic ADL) หรือต้องได้รับการดูแลกำกับจากภาวะสมองเสื่อมอย่างถาวรโดยไม่ได้คาดหวังการฟื้นกลับเป็นปกติเหมือน IMC และไม่ได้มุ่งปรับยาคุมโรคเพียงอย่างเดียวเหมือน Chronic Care"
            },
            {
                "lead": "เครือข่ายการจัดบริการ LTC ในชุมชนไทยและการป้องกันผู้ดูแลหมดไฟ:",
                "body": "เชื่อมระบบ Care Manager (CM) พยาบาล/สหวิชาชีพปฐมภูมิ ร่วมกับ Caregiver (CG) และกองทุน LTC ท้องถิ่น (สปสช. + อปท.) พร้อมบริการพักภาระผู้ดูแล (Respite Care) และศูนย์ดูแลกลางวัน"
            }
        ],
        "notes": "สไลด์คู่ที่ 29 (S58–S59): สอดคล้องกับสไลด์ P25–P26 ของอาจารย์ณัฐวุฒิ และกรอบ WHO Integrated Continuum of Long-Term Care (2021) สำหรับ Case 3"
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
                "lead": "WHY (เปลี่ยนเข็มทิศจากการยื้ออวัยวะสู่การบรรเทาความทุกข์ทรมาน 4 มิติ):",
                "body": "ในโรคระยะลุกลามที่ไม่ตอบสนองต่อการรักษาหายขาด หัตถการพยุงชีพเชิงรุกรานอาจกลายเป็นเพียงการยื้อกระบวนการเสียชีวิตและเพิ่มความทุกข์ทรมานทั้งผู้ป่วยและครอบครัว"
            },
            {
                "lead": "WHAT (Advance Care Planning & มาตรา 12 พ.ร.บ. สุขภาพแห่งชาติ 2550):",
                "body": "การพูดคุยเป้าหมายการดูแลล่วงหน้าและทำหนังสือแสดงเจตนา (Living Will) ขณะยังมีสติสัมปชัญญะดี ช่วยให้ทีมแพทย์และญาติเคารพเจตจำนงของผู้ป่วยได้อย่างมั่นใจ"
            },
            {
                "lead": "WHERE & WHICH (เครือข่ายประคับประคองเชื่อมโรงพยาบาลสู่บ้าน):",
                "body": "การจัดการอาการปวด-หอบเหนื่อยอย่างมีมาตรฐานร่วมกับหน่วยปฐมภูมิ ช่วยให้ผู้ป่วยใช้เวลาช่วงท้ายของชีวิต (EoLC) อย่างสงบและสมศักดิ์ศรีในบ้านของตนเอง"
            }
        ],
        "bridgeText": "ถัดไป: เข้าสู่กรอบแนวคิด (6) Palliative Care · SHS 4 มิติ · เปรียบเทียบ LTC vs. Palliative · และ (7) End-of-Life Care &rarr;",
        "notes": "คลิป BBC News ไทย ช่วง 02:10–02:58 (48 วินาที) เชื่อมโยงทั้งปรัชญา Palliative Care, การวางแผน ACP มาตรา 12 และการดูแลระยะท้ายที่บ้าน (EoLC)",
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
        "title": "รูปแบบที่ (6) Palliative Care: การดูแลประคับประคองตั้งแต่ระยะเริ่มต้นควบคู่การรักษาตัวโรค และเส้นทางโรค 3 รูปแบบ",
        "fwImg": "hs2-concise-fig13.png",
        "overallSummaryHtml": "การดูแลแบบประคับประคองยุคใหม่ก้าวข้ามความเข้าใจเดิมที่รอเริ่มเฉพาะเมื่อหมดหนทางรักษา (<em>Brink-of-Death</em>) ไปสู่ <strong>การดูแลประคับประคองแบบบูรณาการตั้งแต่ระยะเริ่มต้นควบคู่กับการรักษาตัวโรคหลัก</strong> ทันทีที่ผู้ป่วยและครอบครัวเผชิญความทุกข์ทรมานจากโรคร้ายแรง ซึ่งมีหลักฐานเชิงประจักษ์ชัดเจนว่าช่วยยกระดับคุณภาพชีวิต ลดภาวะซึมเศร้า ลดหัตถการกู้ชีพที่ไม่เกิดประโยชน์ และไม่ทำให้อายุสั้นลง (Temel et al., 2010)",
        "anchorHtml": "<strong>Model (6) Anatomy (Case 3 · Quiz ข้อ 7):</strong> เริ่มเมื่อมี <code>Serious Suffering</code> ควบคู่การรักษาโรคหลัก &middot; ไม่ต้องรอเข้าสู่ระยะใกล้เสียชีวิต",
        "keyPoints": [
            {
                "lead": "เปลี่ยนจากเส้นตัดฉับพลันสู่โมเดลคู่ขนาน (Concurrent / Bow-Tie Care Model — WHO, 2002):",
                "body": "ให้การจัดการอาการปวดและบรรเทาความทุกข์ทรมานควบคู่ไปกับเคมีบำบัด การรักษาภาวะหัวใจ/ไตล้มเหลว หรือการดูแลโรคเรื้อรังตั้งแต่ช่วงต้นของโรค แล้วค่อยเพิ่มสัดส่วนขึ้นเมื่อโรคลุกลามไปจนถึงการดูแลครอบครัวหลังสูญเสีย (Bereavement)"
            },
            {
                "lead": "หลักฐานเชิงประจักษ์ระดับ RCT (Temel et al., 2010 NEJM):",
                "body": "ผู้ป่วยมะเร็งปอดระยะแพร่กระจายที่ได้รับ Early Palliative Care ควบคู่การรักษามาตรฐาน มีคุณภาพชีวิตดีกว่า ซึมเศร้าน้อยกว่า รับเคมีบำบัดรุนแรงช่วงท้ายลดลง และมีมัธยฐานการรอดชีวิตยาวนานกว่ากลุ่มควบคุม"
            },
            {
                "lead": "เส้นทางความเสื่อมถอย 3 รูปแบบที่ต้องการการวางแผนประคับประคองต่างจังหวะ (Murray et al., 2005):",
                "body": "(1) ทรุดลงชัดเจนในช่วงสั้น เช่น มะเร็งระยะลุกลาม (2) เสื่อมลงเป็นขั้นบันไดพร้อมวิกฤตกำเริบซ้ำ เช่น หัวใจหรือปอดล้มเหลวเรื้อรัง และ (3) เสื่อมถอยช้าและยาวนาน เช่น ภาวะเปราะบางและสมองเสื่อม"
            }
        ],
        "notes": "สไลด์คู่ที่ 30 (S60–S61): สอดคล้องกับสไลด์ P29–P31 ของอาจารย์ณัฐวุฒิ, Temel et al. (2010) และเส้นทางความเสื่อมถอย 3 รูปแบบของ Murray et al. (2005)"
    },
    {
        "id": "shs-phc-palliative-network",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · 4D SHS & PHC-ANCHORED PALLIATIVE NETWORK",
        "timeA": "09.22 – 09.22 น.",
        "timeB": "09.22 – 09.23 น.",
        "title": "การประเมินความทุกข์ทรมาน 4 มิติ (SHS) และเครือข่ายบริการประคับประคองสองระดับที่มีปฐมภูมิเป็นฐาน",
        "fwImg": "hs2/hd_concise_fig14.jpg",
        "overallSummaryHtml": "เกณฑ์ชี้วัดความต้องการบริการประคับประคองไม่ได้ขึ้นอยู่กับการพยากรณ์วันเสียชีวิตเพียงอย่างเดียว แต่ยึด <strong>ความทุกข์ทรมานด้านสุขภาพอย่างรุนแรง 4 มิติ (Serious Health-Related Suffering: SHS)</strong> ของทั้งผู้ป่วยและครอบครัว โดยจัดระบบบริการเป็นเครือข่ายสองระดับที่เชื่อมทีมประคับประคองเฉพาะทางในโรงพยาบาล เข้ากับทีมบริการปฐมภูมิและชุมชนเพื่อให้ผู้ป่วยได้รับการดูแลต่อเนื่องที่บ้าน",
        "anchorHtml": "<strong>กลไกจัดบริการ (Case 3):</strong> ประเมิน <code>4D SHS</code> (กาย · จิตใจ · สังคม · จิตวิญญาณ) + เครือข่าย <code>Specialist PC &harr; Primary Care Home Team</code>",
        "keyPoints": [
            {
                "lead": "ความทุกข์ทรมานด้านสุขภาพอย่างรุนแรงครบ 4 มิติ (4D SHS — Knaul et al., 2018):",
                "body": "ครอบคลุม (1) มิติทางกาย เช่น อาการปวด หอบเหนื่อย คลื่นไส้ (2) มิติทางจิตใจ เช่น ความกลัว วิตกกังวล ซึมเศร้า (3) มิติทางสังคม เช่น ภาระผู้ดูแลและเศรษฐกิจครัวเรือน และ (4) มิติทางจิตวิญญาณ เช่น คุณค่าความหมายของชีวิตและการปล่อยวาง"
            },
            {
                "lead": "เครือข่ายจัดบริการประคับประคองสองระดับ (Two-Tier Integrated Palliative Network):",
                "body": "ทีมเฉพาะทางในโรงพยาบาล (Specialist Palliative Care) จัดการอาการซับซ้อน ปรับสูตรยาโอปิออยด์ และวางแผนร่วม ก่อนเชื่อมส่งไม้ต่อให้ทีมปฐมภูมิ (Generalist/PHC Team) เยี่ยมบ้าน ติดตามอาการ และพยุงผู้ดูแลอย่างต่อเนื่อง"
            }
        ],
        "notes": "สไลด์คู่ที่ 31 (S62–S63): ขยายความกลไกการจัดบริการประคับประคองโดยมีปฐมภูมิเป็นฐานตามแนวทาง WHO (2018) และเครือข่ายบริการสุขภาพไทย"
    },
    {
        "id": "contrast-ltc-vs-palliative",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · ANALYTIC CONTRAST: LTC vs. PALLIATIVE CARE",
        "timeA": "09.23 – 09.24 น.",
        "timeB": "09.24 – 09.24 น.",
        "title": "การเปรียบเทียบเชิงวิเคราะห์ 5 มิติ: Long-Term Care (LTC) เทียบกับ Early Integrated Palliative Care",
        "fwImg": "hs2/hd_ltc_vs_palliative.jpg",
        "overallSummaryHtml": "ในผู้สูงอายุที่มีโรคร่วมซับซ้อน การดูแลระยะยาว (<code>LTC</code>) และการดูแลแบบประคับประคอง (<code>Palliative Care</code>) มักต้องทำงานซ้อนทับและหนุนเสริมกัน แต่ทั้งสองรูปแบบมีเกณฑ์กระตุ้นเริ่มต้น เป้าหมายหลัก และชุดทักษะบริการที่แตกต่างกันอย่างชัดเจนใน 5 มิติวิเคราะห์ ซึ่งแพทย์ต้องแยกแยะให้แม่นยำเพื่อไม่ให้ผู้ป่วยติดเตียงขาดการจัดการอาการปวด หรือผู้ป่วยระยะลุกลามขาดระบบพยุงกิจวัตรที่บ้าน",
        "anchorHtml": "<strong>ตารางวิเคราะห์คู่เหมือน Case 3:</strong> <code>LTC</code> (เกณฑ์พึ่งพิง ADL ถาวร) &ne; <code>Palliative</code> (เกณฑ์ความทุกข์ทรมาน SHS โรคคุกคามชีวิต) — แต่บูรณาการร่วมกันได้!",
        "keyPoints": [
            {
                "lead": "เกณฑ์เริ่มต้นและกลุ่มเป้าหมาย (Entry Trigger & Target Population):",
                "body": "LTC เริ่มเมื่อสูญเสียความสามารถในการทำกิจวัตรพื้นฐานอย่างถาวร (Sustained ADL loss) แม้ไม่มีโรคคุกคามชีวิตระยะสั้น ขณะที่ Palliative Care เริ่มเมื่อเผชิญโรคร้ายแรงคุกคามชีวิตที่มีความทุกข์ทรมาน (SHS) แม้ผู้ป่วยยังเดินและทำกิจวัตรเองได้"
            },
            {
                "lead": "เป้าหมายหลักและกิจกรรมแกนกลาง (Core Goal & Interventions):",
                "body": "LTC เน้นชดเชยสมรรถภาพที่ขาดหาย ปรับสิ่งแวดล้อม ป้องกันแผลกดทับ/ข้อติด และหนุนผู้ดูแล ส่วน Palliative Care เน้นควบคุมอาการรบกวนรุนแรง สื่อสารเป้าหมายการรักษา และดูแลจิตใจ-จิตวิญญาณ"
            },
            {
                "lead": "การบูรณาการร่วมกันในผู้ป่วยสมองเสื่อมหรือติดเตียงระยะก้าวหน้า:",
                "body": "ใช้ระบบ LTC พยุงกิจวัตรประจำวันและลดภาระครอบครัว ควบคู่กับการนำหลัก Palliative Care เข้ามาบรรเทาอาการสุขสบายและวางแผนการดูแลล่วงหน้า"
            }
        ],
        "notes": "สไลด์คู่ที่ 32 (S64–S65): ตอบโจทย์เปรียบเทียบเชิงวิเคราะห์ใน Case Discussion ที่ 3 อย่างตรงประเด็น"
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
        "overallSummaryHtml": "การดูแลระยะท้ายของชีวิต (<em>End-of-Life Care: EoLC</em>) เป็นหมวดย่อยที่เข้มข้นของการดูแลประคับประคองสำหรับผู้ที่ได้รับการประเมินทางคลินิกแล้วว่ามีแนวโน้มเสียชีวิตภายใน <strong>12 เดือนข้างหน้า</strong> (รวมถึงระยะวันสุดท้ายของชีวิต 48–72 ชั่วโมง) โดยมีหัวใจสำคัญคือการเปลี่ยนเป้าหมายจากการรักษาตัวโรคหรือการยื้อความตายใน ICU มาเป็นการช่วยให้ผู้ป่วยใช้ชีวิตที่เหลืออย่างมีคุณภาพสูงสุดและจากไปอย่างสมศักดิ์ศรีในสถานที่ที่ปรารถนาตามเจตจำนงล่วงหน้า (<code>ACP</code>)",
        "anchorHtml": "<strong>Model (7) Anatomy:</strong> <code>Palliative &supset; EoLC (&le;12 เดือน) &supset; Hospice / Final 48–72 ชม.</code> + สิทธิ์ตาม <code>พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 12</code>",
        "keyPoints": [
            {
                "lead": "ความสัมพันธ์ของคำสำคัญ 3 วงซ้อน (Palliative Care ⊃ End-of-Life Care ⊃ Hospice Care):",
                "body": "Palliative Care เริ่มได้ตั้งแต่ต้นโรคเมื่อมีอาการทุกข์ทรมาน ส่วน EoLC เริ่มเมื่อรับรู้เส้นทางเข้าสู่ระยะท้าย (มัก ≤ 12 เดือนสุดท้าย และแยกย่อยระยะ Last days of life 48–72 ชั่วโมงสุดท้ายตาม NICE NG31) ขณะที่ Hospice Care คือรูปแบบการจัดบริการเพื่อรองรับระยะท้ายโดยเฉพาะ"
            },
            {
                "lead": "หลีกเลี่ยงการยื้อความตายที่ไร้ประโยชน์ (Avoiding Futile Intensive Care / Prolonged Death):",
                "body": "ในระยะเสื่อมถอยที่ไม่อาจย้อนกลับได้ การใส่ท่อช่วยหายใจและเครื่องพยุงชีพเชิงรุกไม่ได้ช่วยยืดชีวิตที่มีความหมาย แต่กลับเพิ่มความทรมานและพรากโอกาสการจากไปอย่างสงบท่ามกลางครอบครัว"
            },
            {
                "lead": "การวางแผนการดูแลล่วงหน้าและกฎหมายไทย (ACP & มาตรา 12 พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550):",
                "body": "เปิดพื้นที่สนทนาเรื่องเป้าหมายการรักษา สถานที่เสียชีวิตที่ต้องการ การสั่งยาล่วงหน้าคุมอาการรบกวน (Anticipatory prescribing) และเคารพหนังสือแสดงเจตนาไม่ประสงค์รับบริการสาธารณสุขที่เป็นไปเพียงเพื่อยืดการตายในวาระสุดท้าย (ไม่เร่งและไม่ยื้อความตาย)"
            }
        ],
        "notes": "สไลด์คู่ที่ 33 (S66–S67): สังเคราะห์สไลด์ P31–P34 ของอาจารย์ณัฐวุฒิ (Nested Terminology, Intensive Care Prolonged Death vs Hospice Care, NHS/NICE NG142 & NG31 และมาตรา 12)"
    },
    {
        "id": "master-7models-summary-matrix",
        "section": "stage4",
        "sectionLabel": "Stage 4 · 7 Models of Care & VDO Triggers",
        "actClass": "is-act-4",
        "actLabel": "STAGE 4 · MASTER 7-MODEL SUMMARY MATRIX",
        "timeA": "09.25 – 09.26 น.",
        "timeB": "09.26 – 09.27 น.",
        "title": "ตารางสังเคราะห์เปรียบเทียบรูปแบบการบริบาลทั้ง 7 รูปแบบ และจุดตัดทางคลินิกที่ห้ามสับสน",
        "fwImg": "hs2/hs2_nb_master_7models_summary.jpg",
        "overallSummaryHtml": "ตารางสังเคราะห์ทั้ง 7 รูปแบบการบริบาลแสดงให้เห็นว่า การจำแนกรูปแบบบริการสุขภาพไม่ได้ยึดตามชื่อแผนกหรือตัวอาคาร แต่ยึดตาม <strong>ความต้องการทางสุขภาพ สภาวะความคงที่ทางคลินิก สมรรถนะการทำงาน และพยากรณ์โรคของผู้ป่วย</strong> เป็นตัวกำหนดเป้าหมาย สถานที่ และกรอบเวลาของการดูแล เพื่อให้ระบบสามารถจัดสรรทรัพยากรได้ตรงจุดและเชื่อมต่อกันได้อย่างแม่นยำ",
        "anchorHtml": "<strong>สรุปจุดตัดแม่นยำทั้ง 7 รูปแบบ (Spec 5–6):</strong> ตรวจสอบ 3 คู่เปรียบเทียบสำคัญก่อนเข้าสู่กรณีศึกษาที่ 2 และ 3",
        "keyPoints": [
            {
                "lead": "คู่ที่ 1 — (1) Emergency Care เทียบกับ (2) Acute Care:",
                "body": "Emergency มุ่งกู้ชีพภาวะคุกคามชีวิตเฉพาะหน้าโดยไม่นัดหมายในหลักนาทีถึงชั่วโมง (1669/ED) ส่วน Acute Care มุ่งวินิจฉัยและรักษาภาวะเจ็บป่วยรุนแรงที่ยังแปรปรวนในหอผู้ป่วยในเป็นวันถึงสัปดาห์จนโรคสงบ"
            },
            {
                "lead": "คู่ที่ 2 — (4) Intermediate Care (IMC) เทียบกับ (5) Long-Term Care (LTC) และ (3) Chronic Care:",
                "body": "ทั้งสามกลุ่มมีสัญญาณชีพคงที่แล้ว แต่ Chronic Care มุ่งคุมโรคเรื้อรังระยะยาวไม่ให้กำเริบ ส่วน IMC มุ่งฟื้นฟูสมรรถภาพแบบจำกัดเวลา (≤ 6 เดือน) โดยคาดหวังการฟื้นตัว ขณะที่ LTC มุ่งพยุงกิจวัตรประจำวันระยะยาวเมื่อสูญเสียสมรรถภาพถาวร"
            },
            {
                "lead": "คู่ที่ 3 — (6) Palliative Care เทียบกับ (7) End-of-Life Care (EoLC):",
                "body": "Palliative Care เริ่มได้ตั้งแต่ระยะต้นของโรคร้ายแรงเมื่อมีความทุกข์ทรมานควบคู่การรักษาตัวโรคหลัก ส่วน EoLC เป็นการดูแลเข้มข้นเมื่อเข้าสู่เส้นทางระยะท้ายของชีวิต (≤ 12 เดือนสุดท้าย) โดยยึดความสุขสบาย ศักดิ์ศรี และ ACP เป็นเป้าหมายหลัก"
            }
        ],
        "notes": "สไลด์คู่ที่ 34 (S68–S69): สอดคล้องแบบ 1 ต่อ 1 กับตาราง Summary P35 ในสไลด์อาจารย์ณัฐวุฒิ ครบทั้ง 7 รูปแบบ (Emergency, Acute, Chronic, IMC, LTC, Palliative, EoLC)"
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
        "overallSummaryHtml": "ตามกรอบแนวคิดของ T. Hasegawa (2014) ระบบบริการสุขภาพในสังคมสูงวัยที่ประชากรมีภาวะโรคร่วมเรื้อรังหลายโรค ต้องเปลี่ยนผ่านจากการรักษาแบบเส้นตรงแยกส่วน (ป่วย–รักษา–หาย) ไปสู่ \"วงจรการดูแลที่หมุนเวียนต่อเนื่อง\" (Cyclic Continuum of Care) เพื่อรองรับธรรมชาติของโรคที่มีจังหวะคงที่ กำเริบ ฟื้นตัว และเสื่อมถอยสลับกันไปตลอดช่วงชีวิต ความยั่งยืนของระบบสุขภาพจึงไม่ได้ขึ้นอยู่กับการขยายขีดความสามารถของโรงพยาบาลเฉียบพลันเพียงอย่างเดียว แต่อยู่ที่การสร้างความเข้มแข็งให้ระบบบริการปฐมภูมิเป็นศูนย์กลางประสานงาน ควบคู่กับการเติมเต็มข้อต่อของบริการหลังพ้นวิกฤตให้เชื่อมโยงกันโดยไม่ให้ผู้ป่วยตกหล่นระหว่างทาง",
        "anchorHtml": "<strong>บทสังเคราะห์สูงสุดของ HS2:</strong> เชื่อมร้อย <code>Primary Care Hub</code> + <code>Acute Stabilization</code> + ข้อต่อหลังพ้นวิกฤต (<code>IMC · LTC · Palliative/EoLC</code>)",
        "keyPoints": [
            {
                "lead": "เส้นทางสุขภาพเป็นวงจรพลวัต ไม่ใช่เส้นตรง (Dynamic & Cyclic Transitions):",
                "body": "การจำหน่ายออกจากโรงพยาบาลไม่ใช่จุดสิ้นสุดของผู้ป่วยโรคร่วมเรื้อรัง ระบบจึงต้องออกแบบให้รองรับการหมุนเวียนไป-กลับอย่างยืดหยุ่นระหว่างโรงพยาบาล คลินิก และบ้านตามระลอกความเจ็บป่วย"
            },
            {
                "lead": "บริการปฐมภูมิคือเข็มทิศกลางของระบบ (Primary Care as Coordination Hub):",
                "body": "ทำหน้าที่เป็นศูนย์กลางประสานงานที่ยึดผู้ป่วยเป็นศูนย์กลาง (Person-Centred Continuity) เพื่อเชื่อมร้อยข้อมูลและทิศทางการดูแลข้ามหน่วยบริการไม่ให้ขาดตอน"
            },
            {
                "lead": "เปลี่ยนกระบวนทัศน์การดูแลตามเป้าหมายแต่ละระยะ (Shift in Care Models):",
                "body": "ไม่นำโมเดลการรักษาแบบเฉียบพลันไปใช้กับทุกจุดบริการ แต่ปรับปรัชญาการดูแลให้สอดคล้องกับสภาวะผู้ป่วย",
                "subBullets": [
                    "<em>คลินิกโรคเรื้อรัง (Chronic Care):</em> เดินเคียงข้างเพื่อคุมโรคต่อเนื่องและป้องกันภาวะแทรกซ้อน (Travelling Together Model)",
                    "<em>โรงพยาบาลเฉียบพลัน (Acute Care):</em> มุ่งกู้วิกฤตและทำให้สัญญาณชีพคงที่ (Invasive Stabilization Model)",
                    "<em>หน่วยฟื้นฟูระยะกลาง (IMC):</em> กู้คืนสมรรถภาพหลังพ้นวิกฤตเป็นสะพานเชื่อมก่อนกลับสู่ชุมชน (Step-Down Functional Restoration)",
                    "<em>การดูแลระยะยาว (LTC):</em> ปรับสมดุลการใช้ชีวิตและพยุงกิจวัตรประจำวันร่วมกับครอบครัว (Balance Adjustment Model)",
                    "<em>การดูแลประคับประคองและระยะท้าย (Palliative & EoLC):</em> มุ่งเน้นความสุขสบาย ศักดิ์ศรี และการจากไปอย่างสงบ (Dignified, Comfort-Focused Model)"
                ]
            },
            {
                "lead": "ลงทุนกับ \"ข้อต่อหลังพ้นวิกฤต\" เพื่อลดการกลับเข้าโรงพยาบาลซ้ำ (Seamless Post-Acute Care):",
                "body": "การมีพื้นที่รองรับหลังออกจากโรงพยาบาลเฉียบพลันที่ชัดเจนทั้ง 3 ทิศทาง ได้แก่ IMC, LTC และ Palliative/EoLC คือกลไกสำคัญที่ช่วยพยุงผู้ป่วยกลับสู่บ้านและครอบครัวได้อย่างปลอดภัย"
            }
        ],
        "notes": "สไลด์คู่ที่ 35 (S70–S71): ภาพสังเคราะห์ปิดท้าย T. Hasegawa (2014) ใช้ข้อความ ภาพรวม (Overall Summary) และ ประเด็นสำคัญ (Key Points) ตามต้นแบบที่อาจารย์กำหนดอย่างครบถ้วน"
    },
    {
        "id": "master-key-takeaways",
        "title": "บทสรุปแก่นความรู้รวบยอด 3 ประการ (Master Key Takeaways #1–#3): จากการคิดเชิงระบบสู่การออกแบบวงจรการบริบาลไร้รอยต่อ",
        "fwImg": "hs2/hs2_nb_key_takeaways.jpg",
        "overallSummaryHtml": "เนื้อหาตลอดทั้งคาบหลอมรวมเป็นเข็มทิศความคิด 3 ประการสำหรับแพทย์เวชปฏิบัติและผู้นำระบบสุขภาพ ได้แก่ <strong>(1) เข้าใจกายวิภาคและสรีรวิทยาของระบบ (<code>CIPO &amp; System Boundary</code>)</strong> ภายใต้บริบทปัจจัยกำหนดสุขภาพเชิงโครงสร้างและสังคม <strong>(2) วินิจฉัยและแก้คอขวด <code>6 Building Blocks</code> แบบบูรณาการในฐานะระบบปรับตัวซับซ้อน (<code>CAS</code>)</strong> เพื่อมุ่งสู่คุณค่าและความเป็นธรรม และ <strong>(3) ออกแบบและส่งต่อ <code>7 Models of Care</code> ตามกรอบ <code>6W</code></strong> รอบศูนย์กลางบริการปฐมภูมิอย่างไม่ขาดตอน",
        "anchorHtml": "<strong>รวบยอดก่อนเข้าห้องย่อย:</strong> <code>#1 Systems &amp; CIPO</code> &middot; <code>#2 6BB as CAS &rarr; Value/EQESaRR</code> &middot; <code>#3 6W &amp; 7 Models Around Primary Care Hub</code>",
        "keyPoints": [
            {
                "lead": "Key Takeaway #1 — มองทะลุโครงสร้างสู่หน้าที่และขอบเขตระบบ (Concept of Systems & CIPO):",
                "body": "แยกแยะ Structure (What) ออกจาก Functions (How) และ Goals (Why) จำแนกขอบเขตระบบตามเกณฑ์ WHO Primary Intent และ พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 ม.3 พร้อมตระหนักถึงปฏิสัมพันธ์สองทางกับ Structural Determinants และ SDH/CDoH"
            },
            {
                "lead": "Key Takeaway #2 — ไม่แก้ปัญหาแยกทีละกล่องในระบบปรับตัวซับซ้อน (6BB, CAS & Global HSPA):",
                "body": "ทุกมาตรการส่งผลสะท้อนข้ามทั้ง 6 องค์ประกอบแบบไม่เชิงเส้น การเสริมความเข้มแข็งระบบจึงต้องแก้หลายบล็อกสอดประสานกันและวัดผลครบ 4 ขั้นของ Results Chain เพื่อบรรลุ Quintuple Aim และ EQESaRR"
            },
            {
                "lead": "Key Takeaway #3 — ปรับรูปแบบการบริบาลตามจังหวะโรคและพยุงข้อต่อหลังพ้นวิกฤต (7 Models & Cyclic Continuum):",
                "body": "ใช้กรอบ 6W จับคู่สภาวะผู้ป่วยและศักยภาพการพึ่งตนเองเข้ากับ Emergency, Acute, Chronic, IMC, LTC, Palliative และ EoLC โดยมีบริการปฐมภูมิเป็นศูนย์กลางประสานงานตลอดวงจรชีวิต"
            }
        ],
        "notes": "สไลด์คู่สรุปรวบยอด 3 ประเด็นหลักก่อนส่งเข้าสไลด์ปิดคาบและใบงาน Small Group Discussion กรณีศึกษาที่ 1–3",
        "section": "stage5",
        "sectionLabel": "Stage 5 · Key Takeaways & Handoff",
        "actClass": "is-act-3",
        "actLabel": "STAGE 5 · MASTER KEY TAKEAWAYS (#1–#3)",
        "timeA": "09.28 – 09.28 น.",
        "timeB": "09.28 – 09.29 น."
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
    sectionLabel: "Stage 1 · Concept of Systems",
    actClass: "",
    actLabel: "OPENING · 5-STAGE LECTURE (60 MINS)",
    timeWindow: "08.30 – 08.31 น.",
    kicker: "RACM 303 · LECTURE HS2 · ACADEMIC YEAR 2569",
    title: "Structure of Health Systems & Models of Care",
    keyMessageHtml:
      "ร้อยเรียง 5 ขั้นตอนอย่างเป็นระบบ: <strong>(1) แนวคิดเชิงระบบ &amp; แผนภูมิแม่บทรามาธิบดี (Structural Determinants &rarr; HS) &middot; (2) พลวัต 6 Building Blocks &amp; กรอบสากล (WHR 2000 &rarr; Knobs &rarr; CAS &rarr; WHO/OECD HSPA &rarr; Kruk &rarr; VBHC) &middot; (3) เจาะลึกรายบล็อกสู่ WHO IPCHS &middot; (4) คลิปกรณีศึกษา &amp; 7 Models of Care &middot; (5) บทสรุปส่งต่ออภิปรายกลุ่มย่อย</strong>",
    notes:
      "สไลด์เปิดคาบบรรยาย HS2 วันจันทร์ที่ 30 พฤศจิกายน 2569 เวลา 08.30–09.30 น. ณ ห้อง 2C2-03 อาคารพรีคลินิก (CNMI) วางโครงเรื่อง 5 Stage ให้จบกระชับครบถ้วนภายใน 60 นาที",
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
    title: "เชื่อมแก่นความรู้สู่ห้องย่อย (Cases 1–3 · 09.40–12.00 น.) และสะพานต่อยอดสู่คาบ HS3 (EQESaRR)",
    keyMessageHtml:
      "<strong>ภารกิจต่อจากนี้ (09.40 – 12.00 น.):</strong> นำแว่น <code>CIPO &amp; 6BB/CAS</code> ไปผ่าทางตันโรงพยาบาลชุมชนใน <strong>Case 1</strong> และนำเครื่องยนต์ <code>6W &amp; 7 Models of Care</code> ไปออกแบบเส้นทางดูแลผู้ป่วยจริงใน <strong>Case 2–3</strong>",
    notes:
      "สไลด์ปิดคาบบรรยายเวลา 09.30 น. ส่งนักศึกษาเข้าสู่ห้องย่อย 1–6 เวลา 09.40–12.00 น. เพื่อวิเคราะห์กรณีศึกษาที่ 1–3 และเชื่อมต่อไปยังคาบ HS3",
    render: () => `
      <div style="display:flex;flex-direction:column;gap:0.65cqw;height:100%;min-height:0">
        <div class="st1-full-grid-3" data-fit-group="1" style="flex:1;min-height:0">
          <div class="or-card is-accent-blue">
            <span class="or-card-kicker">CASE DISCUSSION 1 · รพช. &amp; รพ.สต.</span>
            <h3 class="or-card-title">วินิจฉัยคอขวด 6BB ในฐานะ CAS &amp; ห่วงโซ่ผลลัพธ์</h3>
            <p class="or-card-body">จับคู่หลักฐานปัญหาหน้างานเข้ากับ <code>WHO 6 Building Blocks</code> ชี้จุดเกิดวงจรป้อนกลับเสริมแรง (<code>Loop R</code>) ออกแบบมาตรการหลายบล็อกร่วมกัน และตั้งตัวชี้วัดครบ 4 ขั้นของ <code>Results Chain</code></p>
          </div>
          <div class="or-card is-accent-teal">
            <span class="or-card-kicker">CASE DISCUSSION 2 · ACUTE vs. CHRONIC CARE</span>
            <h3 class="or-card-title">คัดกรองความเสี่ยงและเปลี่ยนผ่านสู่การจัดการโรคเรื้อรังเชิงรุก</h3>
            <p class="or-card-body">ไม่หลงกับดักสัญญาณชีพแรกรับปกติในภาวะ <strong>Severe Self-Neglect</strong> (<code>Inpatient Acute Care</code>) และเมื่อพ้นวิกฤตแล้วออกแบบระบบ <code>Chronic Care (CCM / Expanded CCM)</code> ร่วมกับชุมชนและปฐมภูมิ</p>
          </div>
          <div class="or-card is-accent-amber">
            <span class="or-card-kicker">CASE DISCUSSION 3 &amp; BRIDGE TO HS3</span>
            <h3 class="or-card-title">เชื่อมข้อต่อ IMC · LTC · Palliative · EoLC สู่ EQESaRR</h3>
            <p class="or-card-body">ออกแบบรอยต่อหลังพ้นวิกฤตทั้งสะพานฟื้นฟู <code>IMC (&le;6 ด.)</code> การพยุงสมรรถนะถาวร <code>LTC (IC &times; Env)</code> การบรรเทาทุกข์ <code>Palliative (SHS)</code> และ <code>EoLC (มาตรา 12 ACP)</code> มุ่งสู่ <code>EQESaRR</code> ในคาบ <code>HS3</code></p>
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
    { id: "stage1", labelTh: `Stage 1 · Concept of Systems & แผนภูมิแม่บท (${countSec("stage1")})`, labelEn: `Stage 1 · Concept of Systems (${countSec("stage1")})` },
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
          <button type="button" class="orl-cta-btn is-lobby-expand" data-hs2-act="jump-quiz">🧠 แบบทดสอบทบทวน (7 ข้อ)</button>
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
    if (slide.fwMode === "vdo_trigger" && slide.vdoPoster) {
      const clips = slide.clips || [];
      const isStaticLinkMode = Boolean(isHandout || window.__RACM_EXPORTING_DECK);
      const activeIdx = Math.max(0, Math.min(clips.length - 1, Number(state.vdoClipMap[slide.id]) || 0));
      const curClip = clips[activeIdx] || clips[0] || { ytId: "", start: 0, end: 30, tabLabel: "", caption: "" };
      const isPlayingLive = !isStaticLinkMode && state.vdoPlayingSlideId === slide.id && curClip.ytId;
      const ytWatchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(curClip.ytId)}&t=${Number(curClip.start) || 0}s`;
      const ytEmbedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(curClip.ytId)}?start=${Number(curClip.start) || 0}&end=${Number(curClip.end) || 45}&autoplay=1&rel=0&modestbranding=1&playsinline=1`;
      const tabsHtml = clips
        .map((c, cIdx) => {
          const clipUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(c.ytId)}&t=${Number(c.start) || 0}s`;
          if (isStaticLinkMode) {
            return `<a class="hs2-vdo-tab-link${cIdx === activeIdx ? " is-active" : ""}" href="${clipUrl}" target="_blank" rel="noopener noreferrer">🔗 ${esc(c.tabLabel)}</a>`;
          }
          return `<button type="button" class="hs2-vdo-tab-btn${cIdx === activeIdx ? " is-active" : ""}" data-hs2-vdo-tab="${cIdx}" data-hs2-vdo-sid="${esc(slide.id)}">🎬 ${esc(c.tabLabel)}</button>`;
        })
        .join("");
      const pdfStudyLinksHtml = clips
        .map((c, cIdx) => {
          const shortTag = clips.length > 1 ? `คลิป ${String.fromCharCode(65 + cIdx)}` : "เปิดดูคลิป";
          const shortUrl = `https://youtu.be/${encodeURIComponent(c.ytId)}?t=${Number(c.start) || 0}`;
          return `<a href="${shortUrl}" target="_blank" rel="noopener noreferrer">▶ ${shortTag}: youtu.be/${esc(c.ytId)}?t=${Number(c.start) || 0}s</a>`;
        })
        .join(" &nbsp;&middot;&nbsp; ");
      const promptItemsHtml = (slide.prompts || [])
        .map((p) => `<li><strong>${esc(p.lead)}</strong> ${esc(p.body)}</li>`)
        .join("");
      return `
        <article class="or-slide-canvas is-io-pitch is-vdo-trigger-canvas" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)}">
          <header class="hs2-pair-head">
            <div class="hs2-pair-head-left">
              <h2 class="hs2-pair-title">${esc(slide.title)}</h2>
              <span class="hs2-pair-mode-pill is-vdo">🎬 คลิปตัดกระชับเปิดประเด็น</span>
            </div>
            <span class="hs2-pair-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>
          </header>
          <div class="hs2-vdo-split">
            <div class="hs2-vdo-left">
              <div class="hs2-vdo-tabs">
                <div class="hs2-vdo-tab-group">${tabsHtml}</div>
                <a class="hs2-vdo-ext-link" href="${ytWatchUrl}" target="_blank" rel="noopener noreferrer">↗ เปิด YouTube</a>
              </div>
              <div class="hs2-vdo-player-frame">
                ${
                  isPlayingLive
                    ? `<iframe class="hs2-vdo-iframe" src="${ytEmbedUrl}" title="${esc(curClip.caption || slide.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`
                    : isStaticLinkMode
                    ? `<a class="hs2-vdo-poster-link" href="${ytWatchUrl}" target="_blank" rel="noopener noreferrer" title="คลิกเพื่อเปิดศึกษาคลิปบน YouTube">
                         <img class="hs2-fw-fitted-img" data-base-img="${esc(slide.vdoPoster)}" src="${IMG_BASE}/${esc(slide.vdoPoster)}?v=${ASSET_VER}" alt="${esc(slide.title)}" loading="eager" decoding="sync" />
                       </a>`
                    : `<button type="button" class="hs2-vdo-poster-btn" data-hs2-vdo-play="${esc(slide.id)}" title="คลิกเพื่อเล่นคลิปช่วงสำคัญทันที">
                         <img class="hs2-fw-fitted-img" data-base-img="${esc(slide.vdoPoster)}" src="${IMG_BASE}/${esc(slide.vdoPoster)}?v=${ASSET_VER}" alt="${esc(slide.title)}" loading="eager" decoding="sync" />
                       </button>`
                }
              </div>
              ${
                isStaticLinkMode
                  ? `<div class="hs2-vdo-pdf-links-row">
                       <span><strong>🔗 ลิงก์คลิกศึกษาคลิปเพิ่มเติม:</strong></span>
                       <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pdfStudyLinksHtml}</span>
                     </div>`
                  : `<div class="hs2-vdo-foot-bar">
                       <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><strong>ช่วงที่ตัดมา:</strong> ${esc(curClip.caption)}</span>
                       <button type="button" class="hs2-vdo-play-cta" data-hs2-vdo-play="${esc(slide.id)}">${isPlayingLive ? "⏹ ปิดตัวเล่น" : "▶ เล่นคลิปช่วงนี้"}</button>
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
            <span class="hs2-pair-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>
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
          return `<li><strong>${esc(kp.lead)}</strong>${kp.body ? " " + esc(kp.body) : ""}${subs}</li>`;
        })
        .join("");
      return `
        <article class="or-slide-canvas is-io-pitch is-fw-keypoints-canvas" data-io-theme="${ioTheme}" data-slide-id="${esc(slide.id)}" aria-label="Slide ${idx + 1}: ${esc(slide.title)} (ประเด็นสำคัญ)">
          <header class="hs2-pair-head">
            <div class="hs2-pair-head-left">
              <h2 class="hs2-pair-title">${esc(slide.title)}</h2>
              <span class="hs2-pair-mode-pill is-kp">ประเด็นสำคัญ (Key Points)</span>
            </div>
            <span class="hs2-pair-num">${String(idx + 1).padStart(2, "0")} / ${SLIDES.length}</span>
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
    state.vdoPlayingSlideId = null;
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

  function mountWidescreenPdfPrintDOM() {
    state.autoPlay = false;
    state.toolsMenuOpen = false;
    state.vdoPlayingSlideId = null;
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
    modal.querySelectorAll("[data-hs2-vdo-tab]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const sid = btn.dataset.hs2VdoSid;
        const idx = Number(btn.dataset.hs2VdoTab) || 0;
        if (sid) state.vdoClipMap[sid] = idx;
        renderModal();
      });
    });
    modal.querySelectorAll("[data-hs2-vdo-play]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const sid = btn.dataset.hs2VdoPlay;
        if (!sid) return;
        state.vdoPlayingSlideId = state.vdoPlayingSlideId === sid ? null : sid;
        renderModal();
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
    mountWidescreenPdfPrintDOM,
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
