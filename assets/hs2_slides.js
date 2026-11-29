/* ==========================================================================
   RACM 303 (2569) — HS2: Structure of Health Systems & Models of Care
   28-Slide Interactive 16:9 Apple-Keynote / Google I/O Widescreen Master Deck
   Author & Lecturer: อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์
   Session: วันจันทร์ที่ 30 พฤศจิกายน 2569 · 08.30 – 09.30 น. · ห้อง 2C2-03
   ========================================================================== */
(function () {
  "use strict";

  const ROLE = window.PORTAL_ROLE === "faculty" ? "faculty" : "student";
  const ASSET_VER = "20261129hs2m2";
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
    showNotes: ROLE === "faculty" && window.innerWidth >= 1024 && window.innerHeight >= 620,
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
      "hs2-concise-fig01.jpg",
      "hs2_fw_whr2000_functions_objectives.jpg",
      "hs2-concise-fig02.jpg",
      "hs2-concise-fig03.jpg",
      "hs2-concise-fig04.jpg",
      "hs2-concise-fig05.jpg",
      "hs2-concise-fig06.jpg",
      "hs2-concise-fig07.jpg",
      "hs2-concise-fig08.jpg",
      "hs2-concise-fig09.jpg",
      "hs2-concise-fig10.jpg",
      "hs2-concise-fig11.jpg",
      "hs2-concise-fig12.jpg",
      "hs2-concise-fig13.jpg",
      "hs2-concise-fig14.jpg",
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

  /* ---------- Essential Framework 1: Slide 04 Boundary Comparison Matrix & 4 Diagnostic Cases (Spec 1) ---------- */
  function renderBoundaryFrameworkHtml() {
    const cases = [
      {
        kicker: "CASE 01 · FORMAL HEALTH SERVICE",
        title: "รพ.สต. · คลินิก · โรงพยาบาล",
        whoCls: "is-in",
        whoTxt: "✓ อยู่ในระบบ (WHO: เจตนาหลักเพื่อสุขภาพ)",
        thCls: "is-in",
        thTxt: "✓ อยู่ในระบบ (พ.ร.บ. 2550: ความสัมพันธ์สุขภาพ)",
        note: "เป็น “ระบบบริการสุขภาพ” ซึ่งคือวงในสุดของระบบสุขภาพทั้งสองนิยาม"
      },
      {
        kicker: "CASE 02 · INFORMAL / FAMILY CARE",
        title: "มารดาดูแลบุตรป่วยที่บ้าน & อสม.",
        whoCls: "is-in",
        whoTxt: "✓ อยู่ในระบบ (WHO นับรวมแม้ไร้ค่าตอบแทน)",
        thCls: "is-in",
        thTxt: "✓ อยู่ในระบบ (ความสัมพันธ์ดูแลสุขภาพในครัวเรือน)",
        note: "ยืนยันว่าแม้ตามเกณฑ์ WHO ระบบสุขภาพก็กว้างกว่าโรงพยาบาลและวิชาชีพ"
      },
      {
        kicker: "CASE 03 · COMMERCIAL REFORMULATION",
        title: "ร้านอาหารปรับสูตรลดเค็มเพื่อเพิ่มยอดขาย",
        whoCls: "is-edge",
        whoTxt: "△ ก้ำกึ่ง/นอกระบบ WHO (เจตนาหลักคือการค้า)",
        thCls: "is-in",
        thTxt: "✓ อยู่ในระบบชัดเจน (ความสัมพันธ์ที่ส่งผลต่อสุขภาพ)",
        note: "จุดตัดสำคัญ: พ.ร.บ. สุขภาพแห่งชาติฯ ม.3 ขีดวงกว้างกว่า WHO เพราะดูความสัมพันธ์ทั้งมวล"
      },
      {
        kicker: "CASE 04 · NON-HEALTH SECTOR POLICY",
        title: "การจัดการศึกษาชั้นประถมศึกษาทั่วไป",
        whoCls: "is-out",
        whoTxt: "✕ นอกระบบ WHO → ใช้ Intersectoral Action",
        thCls: "is-in",
        thTxt: "✓ เชื่อมโยงในฐานะปัจจัยกำหนดสุขภาพ (SDH)",
        note: "เจตนาหลักคือการศึกษา มิใช่สุขภาพโดยตรง แต่ภาคสุขภาพต้องร่วมชี้นำข้ามภาคส่วน"
      }
    ];

    return `
      <div class="hs2-boundary-stage">
        <div class="hs2-boundary-top is-3col">
          <div class="or-card is-navy-tint" style="padding:0.52cqw 0.72cqw">
            <span class="or-card-kicker">1 · WHO BOUNDARY CRITERION (WHO, 2000; 2007)</span>
            <h3 class="or-card-title">เกณฑ์ “เจตนาหลักเพื่อสุขภาพ” (Primary Intent)</h3>
            <p class="or-card-text">นับรวมทุกองค์กร บุคคล และกิจกรรมที่มี<strong>เป้าหมายหลักเพื่อส่งเสริม ฟื้นฟู หรือธำรงรักษาสุขภาพ</strong> (รวมการดูแลที่บ้าน มาตรการหมวกนิรภัย และการควบคุมพาหะ)</p>
          </div>
          <div class="or-card is-amber-tint" style="padding:0.52cqw 0.72cqw">
            <span class="or-card-kicker">2 · INTERSECTORAL ACTION (WHO, 2000)</span>
            <h3 class="or-card-title">การทำงานประสานข้ามภาคส่วนนอกระบบสุขภาพ</h3>
            <p class="or-card-text">กิจกรรมที่<strong>เจตนาหลักอยู่ด้านอื่น</strong> (เช่น การศึกษา เกษตร คมนาคม การค้า) อยู่นอกเส้นระบบสุขภาพของ WHO แต่ภาคสุขภาพต้องทำหน้าที่<strong>ชี้นำและผลักดันร่วมกัน (Stewardship)</strong></p>
          </div>
          <div class="or-card is-teal-tint" style="padding:0.52cqw 0.72cqw">
            <span class="or-card-kicker">3 · พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3</span>
            <h3 class="or-card-title">เกณฑ์ “ระบบความสัมพันธ์ทั้งมวลที่เกี่ยวข้องกับสุขภาพ”</h3>
            <p class="or-card-text">นิยามสุขภาพครบ <strong>4 มิติ (กาย · จิต · ปัญญา · สังคม)</strong> และขีดวงกว้างกว่า WHO โดยนับรวมทุกความสัมพันธ์ในสังคมที่กระทบสุขภาพ แม้ผู้กระทำมิได้มีเจตนาหลักเพื่อสุขภาพ</p>
          </div>
        </div>

        <div class="hs2-boundary-cases" data-fit-group="b-cases">
          ${cases
            .map(
              (c) => `
              <div class="or-card hs2-bcase-card">
                <span class="or-card-kicker">${esc(c.kicker)}</span>
                <h3 class="or-card-title">${esc(c.title)}</h3>
                <div style="display:flex;flex-direction:column;gap:0.22cqw;margin-top:0.12cqw">
                  <span class="hs2-verdict-pill ${c.whoCls}">${esc(c.whoTxt)}</span>
                  <span class="hs2-verdict-pill ${c.thCls}">${esc(c.thTxt)}</span>
                </div>
                <p class="or-card-text" style="margin-top:auto">${esc(c.note)}</p>
              </div>
            `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  /* ---------- Essential Framework 2: Slide 13 Cross-Block CAS Feedback & Leverage Framework (Spec 4 & Case 1) ---------- */
  function renderCasCldFrameworkHtml() {
    return `
      <div class="st1-cld-clicker-stage">
        <div class="st1-cld-svg-card">
          <svg viewBox="0 0 1160 455" role="img" aria-label="Essential CAS Framework: Cross-Building-Block Feedback Loop and System Leverage Points">
            <defs>
              <marker id="hs2AhRed" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="16" refX="17" refY="8" orient="auto">
                <polygon points="0 0, 20 8, 0 16" fill="#e11d48"/>
              </marker>
              <marker id="hs2AhBlue" markerUnits="userSpaceOnUse" markerWidth="20" markerHeight="16" refX="17" refY="8" orient="auto">
                <polygon points="0 0, 20 8, 0 16" fill="#2563eb"/>
              </marker>
            </defs>

            <!-- Node 1: Drug Stockout at RPhST -->
            <g>
              <rect x="275" y="28" width="270" height="84" rx="18" fill="#fff1f2" stroke="#e11d48" stroke-width="3"/>
              <text x="410" y="58" text-anchor="middle" font-size="13.5" font-weight="800" fill="#be123c">6 · SERVICE DELIVERY (อาการหน้างาน)</text>
              <text x="410" y="84" text-anchor="middle" font-size="18" font-weight="800" fill="#0f172a">ยาโรคเรื้อรังขาดคราวที่ รพ.สต.</text>
              <text x="410" y="102" text-anchor="middle" font-size="12.5" fill="#64748b">(Frontline Service Bottleneck)</text>
            </g>

            <!-- Node 2: Patient Buys Drugs OOP / Bypasses -->
            <g>
              <rect x="564" y="178" width="290" height="88" rx="18" fill="#fffbeb" stroke="#d97706" stroke-width="2.8"/>
              <text x="709" y="206" text-anchor="middle" font-size="13" font-weight="800" fill="#b45309">2 · FINANCING &amp; PEOPLE ADAPTATION</text>
              <text x="709" y="232" text-anchor="middle" font-size="16.8" font-weight="800" fill="#0f172a">ผู้ป่วยต้องควักเงินซื้อยาเองนอกระบบ</text>
              <text x="709" y="252" text-anchor="middle" font-size="12.5" fill="#64748b">(OOP Purchase / เสี่ยง CHE &amp; ข้ามไปแออัด รพ.)</text>
            </g>
            <path d="M 545 84 Q 688 102 706 174" fill="none" stroke="#e11d48" stroke-width="4.5" marker-end="url(#hs2AhRed)"/>
            <text x="718" y="162" font-size="30" font-weight="900" fill="#e11d48">+</text>

            <!-- Node 3: Recorded Utilization in HIS Drops -->
            <g>
              <rect x="275" y="336" width="270" height="88" rx="18" fill="#eff6ff" stroke="#2563eb" stroke-width="2.8"/>
              <text x="410" y="364" text-anchor="middle" font-size="13" font-weight="800" fill="#1d4ed8">4 · HEALTH INFORMATION SYSTEMS</text>
              <text x="410" y="390" text-anchor="middle" font-size="17.5" font-weight="800" fill="#0f172a">ยอดจ่ายยาในฐานข้อมูลดูลดลง</text>
              <text x="410" y="410" text-anchor="middle" font-size="12.5" fill="#64748b">(Apparent Drop in Recorded Dispensing)</text>
            </g>
            <path d="M 698 266 Q 670 356 550 378" fill="none" stroke="#2563eb" stroke-width="4.5" marker-end="url(#hs2AhBlue)"/>
            <text x="562" y="362" font-size="34" font-weight="900" fill="#2563eb">−</text>

            <!-- Node 4: Central Supply Quota Cut -->
            <g>
              <rect x="16" y="178" width="262" height="88" rx="18" fill="#f8fafc" stroke="#475569" stroke-width="2.8"/>
              <text x="147" y="206" text-anchor="middle" font-size="13" font-weight="800" fill="#334155">5 · MEDICAL PRODUCTS SUPPLY</text>
              <text x="147" y="232" text-anchor="middle" font-size="17" font-weight="800" fill="#0f172a">คลังยาแม่ข่ายจัดสรรยาให้น้อยลง</text>
              <text x="147" y="252" text-anchor="middle" font-size="12.5" fill="#64748b">(Quota Based on Past Consumption)</text>
            </g>
            <path d="M 275 378 Q 162 356 146 270" fill="none" stroke="#2563eb" stroke-width="4.5" marker-end="url(#hs2AhBlue)"/>
            <text x="162" y="294" font-size="30" font-weight="900" fill="#2563eb">+</text>

            <path d="M 147 178 Q 168 102 270 82" fill="none" stroke="#e11d48" stroke-width="4.5" marker-end="url(#hs2AhRed)"/>
            <text x="246" y="72" font-size="34" font-weight="900" fill="#e11d48">−</text>

            <!-- Center Loop R Badge -->
            <g>
              <circle cx="410" cy="222" r="36" fill="#fff1f2" stroke="#e11d48" stroke-width="3"/>
              <text x="410" y="218" text-anchor="middle" font-size="22" font-weight="900" fill="#be123c">R</text>
              <text x="410" y="238" text-anchor="middle" font-size="10.5" font-weight="800" fill="#9f1239">วงจรเสริมแรง</text>
            </g>

            <!-- Right Essential HSS Leverage Framework Card -->
            <g transform="translate(874, 24)">
              <rect width="272" height="406" rx="18" fill="#ecfdf5" stroke="#10b981" stroke-width="2.5"/>
              <rect x="14" y="14" width="244" height="32" rx="9" fill="#059669"/>
              <text x="136" y="35" text-anchor="middle" font-size="13.8" font-weight="800" fill="#ffffff">หลักออกแบบ HSS เชื่อมข้ามกล่อง</text>
              <text x="16" y="70" font-size="14" font-weight="800" fill="#065f46">1. HIS + Medical Products:</text>
              <text x="16" y="91" font-size="12.6" fill="#1e293b">• คำนวณโควตายาจาก “ทะเบียนผู้ป่วยจริง</text>
              <text x="16" y="110" font-size="12.6" fill="#1e293b">  (Disease Registry)” แทนยอดเบิกอดีต</text>
              <text x="16" y="129" font-size="12.6" fill="#1e293b">• เชื่อมระบบเตือนสต็อกขั้นต่ำอัตโนมัติ</text>
              <line x1="16" y1="148" x2="256" y2="148" stroke="#a7f3d0" stroke-width="1.5"/>
              <text x="16" y="172" font-size="14" font-weight="800" fill="#065f46">2. Governance + Financing:</text>
              <text x="16" y="193" font-size="12.6" fill="#1e293b">• กำหนดกติกาคลังยาเครือข่าย รพช.–รพ.สต.</text>
              <text x="16" y="212" font-size="12.6" fill="#1e293b">• เพิ่มความคล่องตัวงบสำรองยาระหว่างรอโอน</text>
              <text x="16" y="231" font-size="12.6" fill="#1e293b">  เพื่อกันไม่ให้ภาระผลักเป็น OOP ของครัวเรือน</text>
              <line x1="16" y1="250" x2="256" y2="250" stroke="#a7f3d0" stroke-width="1.5"/>
              <text x="16" y="274" font-size="14" font-weight="800" fill="#065f46">3. Workforce + Service Delivery:</text>
              <text x="16" y="295" font-size="12.6" fill="#1e293b">• เภสัชกรแม่ข่ายพี่เลี้ยง + แบ่งบทบาททีม</text>
              <text x="16" y="314" font-size="12.6" fill="#1e293b">• เชื่อมร้านยาชุมชนอบอุ่นลดคิว รพ.แม่ข่าย</text>
              <rect x="14" y="336" width="244" height="54" rx="10" fill="#d1fae5"/>
              <text x="136" y="357" text-anchor="middle" font-size="12.4" font-weight="800" fill="#065f46">แก่น CAS (de Savigny &amp; Adam, 2009)</text>
              <text x="136" y="376" text-anchor="middle" font-size="11.8" font-weight="700" fill="#047857">“ผู้คนอยู่ตรงกลาง · ห้ามแก้แยกทีละกล่อง”</text>
            </g>
          </svg>
        </div>
      </div>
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

  /* ---------- 6 High-Yield Concept Check MCQs (Aligned 1-to-1 with HS2 Table Spec Competencies) ---------- */
  const QUIZ_ITEMS = [
    {
      id: "hs2_q1",
      kicker: "ข้อ 1 / 6 · ขอบเขตระบบสุขภาพ (WHO Primary Intent vs. พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550)",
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
      kicker: "ข้อ 2 / 6 · เป้าหมาย Quintuple Aim & การคุ้มครองความเสี่ยงทางการเงินของครัวเรือน",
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
      id: "hs2_q3",
      kicker: "ข้อ 3 / 6 · การวินิจฉัยคอขวดด้วย 6 Building Blocks ภายใต้ระบบซับซ้อน (CAS) & M&E",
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
      id: "hs2_q4",
      kicker: "ข้อ 4 / 6 · ระดับบริการ รหัส SAP พ.ศ. 2568 และคลินิกผู้ป่วยนอก vs. การดูแลปฐมภูมิ",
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
      id: "hs2_q5",
      kicker: "ข้อ 5 / 6 · เกณฑ์ตัดสินเลือกรูปแบบการดูแล (กับดักสัญญาณชีพแรกรับปกติ)",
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
      id: "hs2_q6",
      kicker: "ข้อ 6 / 6 · ความสอดคล้องของกรอบ 6W ตลอดความต่อเนื่องของการดูแล (IMC · CCM · LTC · Palliative)",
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

  /* ---------- Complete 28-Slide Master Deck (60-Min Lecture · 08.30–09.30 น.) ---------- */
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
        "เชื่อมโยง <strong>โครงสร้าง หน้าที่ และเป้าหมายของระบบสุขภาพ</strong> เข้ากับ <strong>การออกแบบรูปแบบการดูแลทั้ง 7 รูปแบบตามกรอบ 6W</strong> โดยมีบริการปฐมภูมิเป็นศูนย์กลางประสานงานตลอดเส้นทางชีวิตของผู้ป่วย",
      notes:
        "สไลด์เปิดคาบบรรยาย HS2 วันจันทร์ที่ 30 พฤศจิกายน 2569 เวลา 08.30–09.30 น. ณ ห้อง 2C2-03 อาคารพรีคลินิก (CNMI) ก่อนเข้าสู่คาบอภิปรายกลุ่มย่อย (09.40–12.00 น. ณ ห้องย่อย 1–6) ชี้ให้เห็นภาพรวมทั้ง 4 องก์: (Act I) ขอบเขต โครงสร้างระบบสุขภาพ และปฏิสัมพันธ์ 2 ทิศทางกับ SDH, (Act II) หน้าที่ 4 ด้าน เป้าหมาย Quintuple Aim และคุณลักษณะ EQESaRR, (Act III) กลไก 6 Building Blocks ในฐานะระบบ CAS และห่วงโซ่ M&E, และ (Act IV) การจัดบริการตามกรอบ 6W และรูปแบบการดูแลทั้ง 7 รูปแบบโดยมีปฐมภูมิเป็น Hub",
      isCover: true
    },
    {
      id: "hs2-s02-roadmap",
      num: "02",
      section: "intro",
      sectionLabel: "Opening",
      actClass: "",
      actLabel: "ESSENTIAL FRAMEWORKS · TABLE SPEC & CASE ALIGNMENT",
      timeWindow: "08.32 – 08.34 น. (2 นาที)",
      kicker: "00 · ALIGNMENT OF LEARNING OBJECTIVES, ESSENTIAL FRAMEWORKS & CASE DISCUSSION (HS2)",
      title: "แผนผังเชื่อมโยงวัตถุประสงค์การเรียนรู้ 6 ข้อ กรอบแนวคิดหลัก (Essential Frameworks) และกรณีศึกษาอภิปรายกลุ่มย่อย",
      keyMessageHtml:
        "ทุกกรอบแนวคิดในคาบบรรยายนี้เชื่อมตรงสู่ <strong>Table Specification (Spec 1–6)</strong> และ <strong>Case Discussion ทั้ง 3 กรณีศึกษา</strong> (เคส 1: <code>6 Building Blocks &amp; CAS</code> · เคส 2: <code>Acute vs Chronic/Rehab ตาม 6W</code> · เคส 3: <code>LTC vs Early Palliative Care</code>)",
      notes:
        "สไลด์แผนผังแม่บทชี้ให้ผู้เรียนเห็นความเชื่อมโยงอย่างเป็นระบบระหว่าง (1) วัตถุประสงค์การเรียนรู้ทั้ง 6 ข้อตาม Table Specification ของ HS2, (2) Essential Frameworks ที่ต้องนำไปใช้ได้จริง และ (3) การประยุกต์ใช้ในคาบอภิปรายกลุ่มย่อยเวลา 09.40–12.00 น. ทั้ง 3 กรณีศึกษา",
      render: () => `
        <div class="or-table-wrap is-hs2-6w-matrix" data-fit-table="1">
          <table class="or-table">
            <thead>
              <tr>
                <th style="width:23%">วัตถุประสงค์การเรียนรู้ (LO · Table Spec)</th>
                <th style="width:39%">Essential Framework ที่เป็นแกนวิเคราะห์</th>
                <th style="width:38%">การประยุกต์ใช้ในเวชปฏิบัติ &amp; Case Discussion (09.40–12.00 น.)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>1. ขอบเขตของระบบสุขภาพ</strong><br><code>Spec 1 · หมวดที่ 1</code></td>
                <td>เกณฑ์ <strong>Primary Intent (WHO, 2000; 2007)</strong> เทียบกับ <strong>Intersectoral Action</strong> และ <strong>พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 ม.3</strong></td>
                <td>ขีดเส้นความรับผิดชอบของระบบบริการ การดูแลในครอบครัว และการทำงานประสานข้ามภาคส่วนนอกโรงพยาบาล</td>
              </tr>
              <tr>
                <td><strong>2. องค์ประกอบ หน้าที่ &amp; เป้าหมาย</strong><br><code>Spec 2 · หมวดที่ 2–3</code></td>
                <td>ปฏิสัมพันธ์สองทิศทางกับ <strong>SDH</strong> · <strong>WHR 2000 (4 Functions &rarr; 3 Intrinsic Goals)</strong> · <strong>Quintuple Aim</strong> · <code>CHE &ge; 40%</code> · <strong>EQESaRR</strong></td>
                <td>แยกกลไกการทำงานออกจากผลลัพธ์ปลายทาง ป้องกันการลดต้นทุน รพ. ด้วยการผลักภาระค่ายาเป็น OOP ของครัวเรือน</td>
              </tr>
              <tr class="is-pc-hub-row">
                <td><strong>3. การวินิจฉัยระบบด้วย 6BB</strong><br><code>Spec 3 · หมวดที่ 4 · Case 1</code></td>
                <td>กรอบ <strong>WHO 6 Building Blocks (2007; 2010)</strong>: อภิบาล · การคลัง · กำลังคน · สารสนเทศ · ยา/เทคโนโลยี · การจัดบริการ</td>
                <td><strong>Case Discussion 1:</strong> สวมบทบาทผู้บริหาร รพช. จับคู่หลักฐานคอขวดเชิงประจักษ์เข้ากับทั้ง 6 องค์ประกอบและแนวทางแก้ไข</td>
              </tr>
              <tr class="is-pc-hub-row">
                <td><strong>4. พลวัต CAS &amp; ห่วงโซ่ผลลัพธ์</strong><br><code>Spec 4 · หมวดที่ 4 · Case 1</code></td>
                <td><strong>Complex Adaptive Systems (de Savigny &amp; Adam, 2009; Atun, 2012)</strong> + <strong>4-Step Results Chain</strong> (Inputs/Processes &rarr; Impact)</td>
                <td><strong>Case Discussion 1:</strong> วิเคราะห์ผลสะท้อนกลับข้ามองค์ประกอบ (ไม่แก้แยกทีละกล่อง) และวางตัวชี้วัดติดตามระยะสั้น–กลาง–ยาว</td>
              </tr>
              <tr>
                <td><strong>5. การเลือกรูปแบบการดูแล</strong><br><code>Spec 5 · หมวดที่ 5 · Case 2–3</code></td>
                <td>ความเป็นเจ้าของ 3 ประเภท · ระดับบริการ 4 ระดับ (<strong>SAP 2568</strong>) · <strong>Primary Care Hub (4Cs)</strong> · เกณฑ์คัดกรอง <strong>7 Models of Care</strong></td>
                <td><strong>Case Discussion 2 &amp; 3:</strong> เลือก Model of Care ตามระยะโรคและขีดความสามารถพึ่งตนเอง (ระวังข้อบ่งชี้ Acute Care แม้ Vital signs ปกติ)</td>
              </tr>
              <tr>
                <td><strong>6. การออกแบบบริการตามกรอบ 6W</strong><br><code>Spec 6 · หมวดที่ 5 · Case 2–3</code></td>
                <td>กรอบ <strong>6W (WHO &amp; WHY &rarr; WHEN · WHAT · WHICH · WHERE)</strong> · <strong>Wagner's CCM</strong> · <strong>WHO LTC</strong> · <strong>Early Integrated Palliative Care</strong></td>
                <td><strong>Case Discussion 2 &amp; 3:</strong> เปรียบเทียบความสอดคล้องของ <code>Acute vs Chronic/Rehab</code> และ <code>LTC vs Early Palliative Care</code> ครบทุกมิติ</td>
              </tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: "hs2-s03-structure-function",
      num: "03",
      section: "act1",
      sectionLabel: "Act I · Scope & SDH",
      actClass: "",
      actLabel: "ACT I · STRUCTURE × FUNCTION",
      timeWindow: "08.34 – 08.36 น. (2 นาที)",
      kicker: "01.1 · ANATOMY × PHYSIOLOGY ANALOGY & COMPLEX ADAPTIVE SYSTEMS",
      title: "การเข้าใจระบบสุขภาพต้องวิเคราะห์ทั้งโครงสร้างและหน้าที่ควบคู่กัน เสมือนกายวิภาคศาสตร์คู่สรีรวิทยาภายใต้ธรรมชาติของ CAS",
      keyMessageHtml:
        "รู้แต่เพียงว่าหัวใจมี 4 ห้อง (<code>Structure</code>) โดยไม่รู้กลไกคลื่นไฟฟ้าและการสูบฉีดเลือด (<code>Function</code>) ย่อมอธิบายอาการหน้ามืดไม่ได้ — ฉันใดก็ฉันนั้น ระบบสุขภาพยังมีผู้คนปรับตัวต่อกันตลอดเวลาในฐานะ <strong>Complex Adaptive System (CAS)</strong>",
      notes:
        "เปิดด้วยคำถาม Socratic จากเอกสารคำสอน 1.1: ถ้ารู้แค่ตำแหน่งห้องหัวใจและลิ้นหัวใจ แต่ไม่รู้สรีรวิทยาการนำไฟฟ้า จะรักษาผู้ป่วยหัวใจเต้นผิดจังหวะได้ไหม? การเทียบเคียง (Gentner, 1983) ช่วยให้เข้าใจว่า Structure = ส่วนประกอบ/ระดับชั้น (What) ส่วน Function = กลไกการทำงานประสานกัน (How) แต่จุดที่ระบบสุขภาพซับซ้อนกว่าร่างกายคือ ไม่มีพิมพ์เขียวตายตัว เพราะบุคลากร ผู้ป่วย และองค์กรต่างมีอิสระตัดสินใจและปรับตัวต่อกัน (Atun, 2012)",
      render: () => `
        <div class="st1-full-grid-3" data-fit-group="cards">
          <div class="or-card is-navy-tint">
            <span class="or-card-kicker">1 · STRUCTURE (WHAT?) &asymp; ANATOMY</span>
            <h3 class="or-card-title">โครงสร้างของระบบสุขภาพ (กายวิภาคศาสตร์)</h3>
            <ul class="or-list">
              <li>ตอบคำถามว่าระบบ<strong>ประกอบด้วยองค์ประกอบใด ตั้งอยู่ที่ใด และจัดแบ่งระดับอย่างไร</strong></li>
              <li>เช่น ประเภทหน่วยบริการ (รัฐ · เอกชนไม่หวังกำไร · เอกชนหวังกำไร) ระดับบริการ (ปฐมภูมิ–จตุรภูมิ) กำลังคน งบประมาณ ยา และสถานบริการ</li>
              <li>หากมองแต่โครงสร้างจะเห็นเป็นเพียง “รายการสิ่งของแยกส่วน” ที่อยู่นิ่ง</li>
            </ul>
          </div>

          <div class="or-card is-teal-tint">
            <span class="or-card-kicker">2 · FUNCTION (HOW?) &asymp; PHYSIOLOGY</span>
            <h3 class="or-card-title">หน้าที่และกลไกของระบบ (สรีรวิทยา)</h3>
            <ul class="or-list">
              <li>ตอบคำถามว่าองค์ประกอบเหล่านั้น<strong>ทำงาน ขับเคลื่อน และประสานกันด้วยกลไกใด</strong>เพื่อสร้างผลลัพธ์</li>
              <li>เช่น การอภิบาลกำกับทิศทาง การรวมกองทุนและซื้อบริการ การส่งต่อสองทาง และกระบวนการจัดบริการตามความต้องการของผู้ป่วย</li>
              <li>การคิดเชิงระบบ (<code>Systems Thinking</code>) ต้องวิเคราะห์โครงสร้างและหน้าที่คู่กันเสมอ <em>(Gentner, 1983)</em></li>
            </ul>
          </div>

          <div class="or-card is-amber-tint">
            <span class="or-card-kicker">3 · BEYOND BIOLOGY · COMPLEX ADAPTIVE SYSTEM</span>
            <h3 class="or-card-title">จุดที่ระบบสุขภาพต่างจากร่างกายมนุษย์</h3>
            <ul class="or-list">
              <li>ร่างกายมีโครงสร้างทางชีววิทยาที่ค่อนข้างคงที่ แต่ระบบสุขภาพ<strong>ไม่มีแผนผังตายตัวที่สั่งการแบบเส้นตรงได้ 100%</strong></li>
              <li>ประกอบด้วยผู้ป่วย ครอบครัว แพทย์ หน่วยบริการ และผู้กำหนดนโยบายที่<strong>เรียนรู้ ตอบสนอง และปรับตัวต่อแรงจูงใจตลอดเวลา</strong></li>
              <li>จึงเกิด<strong>วงจรผลสะท้อนกลับ (Feedback Loops)</strong> และผลข้างเคียงที่ไม่ได้ตั้งใจได้เสมอ <em>(Atun, 2012)</em></li>
            </ul>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s04-boundaries",
      num: "04",
      section: "act1",
      sectionLabel: "Act I · Scope & SDH",
      actClass: "",
      actLabel: "ACT I · ESSENTIAL BOUNDARY FRAMEWORK",
      timeWindow: "08.36 – 08.39 น. (3 นาที)",
      kicker: "01.2 · WHO PRIMARY INTENT VS. INTERSECTORAL ACTION VS. THAI NATIONAL HEALTH ACT SEC. 3",
      title: "กรอบขีดเส้นขอบเขตระบบสุขภาพ: เกณฑ์เจตนาหลัก (WHO) การทำงานข้ามภาคส่วน และมาตรา 3 แห่ง พ.ร.บ. สุขภาพแห่งชาติฯ",
      keyMessageHtml:
        "การขีดเส้นขอบเขตเป็นตัวกำหนดว่า <strong>ภาคส่วนใดต้องร่วมรับผิดชอบต่อสุขภาพ</strong> — ทั้งสองนิยามยืนยันตรงกันว่า <strong>ระบบสุขภาพกว้างกว่าโรงพยาบาล</strong> และกว้างกว่า “ระบบบริการสุขภาพ”",
      notes:
        "กรอบแนวคิดหลักตรงตามสมรรถนะ Table Spec ข้อที่ 1 (hs2-spec-1): เปรียบเทียบ 3 วงสำคัญให้ชัดเจน ได้แก่ (1) ในระบบตามเกณฑ์ WHO (Primary Intent = เจตนาหลักเพื่อสุขภาพ นับรวมแม่ดูแลลูกป่วยที่บ้านและมาตรการความปลอดภัยทางถนน), (2) นอกระบบ WHO แต่ส่งผลต่อสุขภาพสูง (การศึกษา คมนาคม การค้า) ต้องใช้ Intersectoral Action และ (3) นิยามตาม พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550 มาตรา 3 ที่กว้างกว่าเพราะใช้ ‘ระบบความสัมพันธ์ทั้งมวลที่เกี่ยวข้องกับสุขภาพ’",
      render: () => renderBoundaryFrameworkHtml()
    },
    {
      id: "hs2-s05-sdh-bidirectional",
      num: "05",
      section: "act1",
      sectionLabel: "Act I · Scope & SDH",
      actClass: "",
      actLabel: "ACT I · COMPONENTS & SDH",
      timeWindow: "08.39 – 08.41 น. (2 นาที)",
      kicker: "02 · HEALTH SERVICES SYSTEMS & SOCIAL DETERMINANTS OF HEALTH (BIDIRECTIONAL)",
      title: "ระบบบริการสุขภาพและปัจจัยกำหนดสุขภาพส่งผลต่อกันสองทิศทาง ภายใต้แรงขับเคลื่อนต้นน้ำของปัจจัยเชิงโครงสร้าง (SDH)",
      keyMessageHtml:
        "แพทย์ปฏิบัติงานอยู่ในกรอบสีส้มของ <strong>ระบบบริการสุขภาพ (Intermediary SDH ตัวหนึ่ง)</strong> ขณะที่ผู้ป่วยใช้ชีวิตส่วนใหญ่ท่ามกลาง <strong>สิ่งแวดล้อมและโครงสร้างเศรษฐกิจสังคม</strong> และค่ารักษาเองก็ย้อนกลับไปกระทบเศรษฐกิจครัวเรือนได้",
      notes:
        "อธิบายภาพที่ 1 (Wibulpolprasert et al., 2011; Leerapan, 2017; Solar & Irwin, 2010) ครบ 3 เส้นทางอิทธิพล: (1) Structural SDH ต้นน้ำ (การเมือง นโยบาย SES) กำหนดทั้งระบบบริการ สิ่งแวดล้อม และทรัพยากรบุคคล, (2) สิ่งแวดล้อมกำหนดพฤติกรรมและความเสี่ยงบุคคล — ย้ำความระมัดระวังทางวิชาการจาก Gan et al. (2015) ว่า Meta-analysis ของ Observational studies พบการทำงานเป็นกะมี ‘ความสัมพันธ์ (association)’ กับความเสี่ยงเบาหวานรายใหม่ (ยังไม่ยืนยันสาเหตุเดี่ยว และวัดอุบัติการณ์โรคใหม่ ไม่ใช่การคุมน้ำตาลในผู้ที่เป็นโรคแล้ว), (3) ลูกศรสองหัวขากลับ: ความเจ็บป่วยและค่ารักษา OOP ย้อนกลับมาทำให้ครัวเรือนยากจนหรือเกิด CHE (Xu et al., 2003)",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig01.jpg",
            "Conceptual Framework: Health Systems, Health Services Systems, and Social Determinants of Health",
            "<strong>ภาพที่ 1</strong> ดัดแปลงจาก Wibulpolprasert et al. (2011), Leerapan (2017) และ WHO CSDH (Solar &amp; Irwin, 2010)",
            "CONCEPTUAL FRAMEWORK · HEALTH SYSTEMS & SDH"
          )}

          <div class="or-stack-col" data-fit-group="cards">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">1 · UPSTREAM STRUCTURAL SDH &rarr; INTERMEDIARY</span>
              <h3 class="or-card-title">ปัจจัยเชิงโครงสร้างหล่อหลอมสภาพชีวิตและบริการ</h3>
              <p class="or-card-text">การเมือง นโยบายเศรษฐกิจสังคม และสถานะ <code>SES</code> (รายได้ การศึกษา อาชีพ) กำหนดทั้ง<strong>สิ่งแวดล้อมในชีวิตประจำวัน</strong> ความรอบรู้บุคคล และ<strong>การจัดระบบบริการสุขภาพ</strong> <em>(CSDH, 2008; Solar &amp; Irwin, 2010)</em></p>
            </div>
            <div class="or-card is-white">
              <span class="or-card-kicker">2 · ENVIRONMENT &rarr; INDIVIDUAL (EVIDENCE NUANCE)</span>
              <h3 class="or-card-title">สภาพการทำงานและสิ่งแวดล้อมกำหนดความเสี่ยง</h3>
              <p class="or-card-text">เช่น <em>Gan et al. (2015)</em> (Meta-analysis จาก Observational studies) พบการทำงานเป็นกะมี<strong>ความสัมพันธ์ (association)</strong> กับอุบัติการณ์เบาหวานรายใหม่ที่เพิ่มขึ้นเล็กน้อย <em>(ตีความอย่างระมัดระวัง: ยังไม่ใช่ข้อพิสูจน์สาเหตุเดี่ยว)</em></p>
            </div>
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">3 · BIDIRECTIONAL FEEDBACK (&harr; ลูกศรสองทาง)</span>
              <h3 class="or-card-title">ความเจ็บป่วยและระบบบริการย้อนกลับมากระทบฐานะ</h3>
              <p class="or-card-text">การป่วยเรื้อรังทำให้ขาดรายได้ และหากต้องควักจ่ายค่ารักษาเองหน้างานสูงเกินกำลัง ย่อมผลักดันครอบครัวเข้าสู่วิกฤตทางการเงินและวงจรความยากจน <em>(Xu et al., 2003)</em></p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s06-services-physician-roles",
      num: "06",
      section: "act1",
      sectionLabel: "Act I · Scope & SDH",
      actClass: "",
      actLabel: "ACT I · 5 SERVICES & 3 PHYSICIAN ROLES",
      timeWindow: "08.41 – 08.43 น. (2 นาที)",
      kicker: "02.1–02.2 · FIVE LIFELONG HEALTH SERVICES & THREE ROLES OF PHYSICIANS",
      title: "ระบบบริการสุขภาพจัดบริการ 5 ลักษณะตลอดช่วงชีวิต โดยแพทย์ทำหน้าที่ทั้งผู้รักษา ผู้บริหารจัดการ และผู้ส่งเสริมสุขภาพ",
      keyMessageHtml:
        "การจัดบริการที่ไม่ยืดหยุ่น (เช่น เปิดคลินิกเฉพาะเวลาราชการจนผู้ทำงานหาเช้ากินค่ำเข้าไม่ถึง) ทำให้ <strong>ระบบบริการสุขภาพเองกลายเป็นอุปสรรคเชิงสังคม (Barrier SDH)</strong> แพทย์จึงต้องสวมบทบาททั้ง 3 ด้านควบคู่กัน",
      notes:
        "ชวนสะท้อนคิดจากหัวข้อ 2.1 และ 2.2: ในโรงเรียนแพทย์เรามักเห็นบทบาทที่ 1 (Clinician) ชัดที่สุด แต่เมื่อผู้ป่วยกลับบ้าน บทบาทที่ 2 (Healthcare Manager เช่น ปรับระบบนัด คลินิกนอกเวลา เชื่อมส่งต่อ) และบทบาทที่ 3 (Health Promoter ทำงานร่วมกับชุมชนและจัดการปัจจัยเสี่ยงต้นน้ำ) คือตัวตัดสินว่าระบบบริการจะช่วยลดความเหลื่อมล้ำ หรือกลายเป็นตัวซ้ำเติมความไม่เป็นธรรมเสียเอง",
      render: () => `
        <div class="st1-split-top-bottom">
          <div class="st1-full-grid-5" data-fit-group="svc5">
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">SERVICE 01</span>
              <h3 class="or-card-title">การส่งเสริมสุขภาพ</h3>
              <p class="or-card-text"><code>Health Promotion</code> เสริมศักยภาพบุคคล ครอบครัว และสิ่งแวดล้อมให้เอื้อต่อสุขภาวะ</p>
            </div>
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">SERVICE 02</span>
              <h3 class="or-card-title">การป้องกันโรค</h3>
              <p class="or-card-text"><code>Disease Prevention</code> ภูมิคุ้มกัน คัดกรองโรคระยะเริ่มต้น และลดปัจจัยเสี่ยงจำเพาะ</p>
            </div>
            <div class="or-card is-white">
              <span class="or-card-kicker">SERVICE 03</span>
              <h3 class="or-card-title">การรักษาพยาบาล</h3>
              <p class="or-card-text"><code>Treatment</code> วินิจฉัยและบำบัดรักษาทั้งภาวะฉุกเฉิน เฉียบพลัน และโรคเรื้อรัง</p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">SERVICE 04</span>
              <h3 class="or-card-title">การฟื้นฟูสภาพ</h3>
              <p class="or-card-text"><code>Rehabilitation</code> คืนสมรรถภาพทางกาย จิตใจ และการพึ่งตนเองหลังเจ็บป่วย</p>
            </div>
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">SERVICE 05</span>
              <h3 class="or-card-title">การดูแลประคับประคอง</h3>
              <p class="or-card-text"><code>Palliative Care</code> บรรเทาความทุกข์ทรมานทั้ง 4 มิติเพื่อคุณภาพชีวิตและศักดิ์ศรี <em>(WHO, 2025)</em></p>
            </div>
          </div>

          <div class="st1-full-grid-3" data-fit-group="roles3">
            <div class="or-card is-white">
              <span class="or-card-kicker">ROLE 1 · CLINICIAN / PROVIDER</span>
              <h3 class="or-card-title">ผู้ให้การรักษาพยาบาลรายบุคคล</h3>
              <p class="or-card-text">ดูแลผู้ป่วยข้างเตียงและห้องตรวจด้วยมาตรฐานวิชาชีพ ปลอดภัย มีหลักฐานเชิงประจักษ์ และยึดผู้ป่วยเป็นศูนย์กลาง</p>
            </div>
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">ROLE 2 · HEALTHCARE MANAGER</span>
              <h3 class="or-card-title">ผู้บริหารจัดการระบบและทีมบริการ</h3>
              <p class="or-card-text">ออกแบบคิวงาน กระจายบทบาททีมสหวิชาชีพ จัดระบบบริการยืดหยุ่นไม่กีดกันผู้ทำงานเป็นกะ และบริหารทรัพยากรอย่างเป็นธรรม</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">ROLE 3 · HEALTH PROMOTER</span>
              <h3 class="or-card-title">ผู้ส่งเสริมสุขภาพและขับเคลื่อนชุมชน</h3>
              <p class="or-card-text">เชื่อมการดูแลในโรงพยาบาลเข้ากับครอบครัว ชุมชน อสม. และนโยบายสาธารณะเพื่อจัดการปัจจัยต้นน้ำ <em>(Wibulpolprasert et al., 2011)</em></p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s07-whr2000-functions-goals",
      num: "07",
      section: "act2",
      sectionLabel: "Act II · Functions & Aims",
      actClass: "is-act-2",
      actLabel: "ACT II · WHR 2000 FRAMEWORK",
      timeWindow: "08.43 – 08.46 น. (3 นาที)",
      kicker: "03.1 · WORLD HEALTH REPORT 2000 · 4 CORE FUNCTIONS VS. 3 INTRINSIC GOALS",
      title: "รายงานอนามัยโลก ค.ศ. 2000 แยก “หน้าที่ 4 ด้าน” ออกจาก “เป้าหมายหลักปลายทาง 3 ประการ” ที่มีคุณค่าในตัวเอง",
      keyMessageHtml:
        "<strong>หน้าที่ (Functions)</strong> คือสิ่งที่ระบบกระทำ · <strong>เป้าหมายทางผ่าน (Instrumental Goals)</strong> เช่น จำนวนเตียงหรือสัดส่วนแพทย์ต่อประชากร เป็นเพียงเครื่องมือ · ส่วน <strong>เป้าหมายหลักปลายทาง (Intrinsic Goals)</strong> คือผลลัพธ์สุดท้ายที่มีคุณค่าในตัวเอง",
      notes:
        "สไลด์หัวใจของ Table Spec ข้อที่ 2 (hs2-spec-2): ใช้แผนภาพต้นฉบับ WHO (2000) อธิบายความเชื่อมโยงจาก 4 Functions (Stewardship กำกับภาพรวม, Financing เก็บเงิน-รวมกองทุน-ซื้อบริการ, Creating Resources สร้างคน/ยา/เครื่องมือ, Delivering Services จัดบริการ) ไปสู่ 3 Intrinsic Goals ได้แก่ (1) Health ทั้งค่าเฉลี่ย (Level) และการกระจายที่เป็นธรรม (Distribution/Equity), (2) Responsiveness การเคารพศักดิ์ศรี/ความลับ/สิทธิตัดสินใจ และความเอาใจใส่ผู้รับบริการ (ทั้ง Level & Distribution), และ (3) Fair Financial Contribution ร่วมจ่ายตามความสามารถในการจ่าย (Ability to pay) ไม่ใช่ตามความป่วย",
      render: () => `
        <div class="st1-split-top-bottom" style="grid-template-rows:minmax(0,0.62fr) minmax(0,0.38fr)">
          ${figPlate(
            "hs2_fw_whr2000_functions_objectives.jpg",
            "WHO World Health Report 2000: Relationship between functions and objectives of a health system",
            "",
            ""
          )}

          <div class="st1-full-grid-3" data-fit-group="whr-cards">
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">INTRINSIC GOAL 1 · GOOD HEALTH</span>
              <h3 class="or-card-title">สุขภาพดีทั้ง “ค่าเฉลี่ย” และ “การกระจาย”</h3>
              <p class="or-card-text">วัดทั้งการยกระดับสถานะสุขภาพเฉลี่ยของประเทศ (<code>Goodness / Level</code>) และการลดช่องว่างความเหลื่อมล้ำระหว่างกลุ่มสังคม (<code>Fairness / Distribution</code>)</p>
            </div>
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">INTRINSIC GOAL 2 · RESPONSIVENESS</span>
              <h3 class="or-card-title">การตอบสนองความคาดหวังที่ไม่ใช่ผลคลินิก</h3>
              <p class="or-card-text">ครบ 2 มิติ: <strong>การเคารพในความเป็นบุคคล</strong> (ศักดิ์ศรี ความลับ สิทธิร่วมตัดสินใจ) และ<strong>ความใส่ใจผู้รับบริการ</strong> (ความรวดเร็ว สภาพแวดล้อม ทางเลือก) ทั้งค่าเฉลี่ยและการกระจาย</p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">INTRINSIC GOAL 3 · FAIR CONTRIBUTION</span>
              <h3 class="or-card-title">ความเป็นธรรมในการร่วมจ่ายทางการเงิน</h3>
              <p class="or-card-text">ครัวเรือนร่วมจ่ายเข้าสู่ระบบตาม<strong>ความสามารถในการจ่าย (Ability to pay)</strong> ผ่านกลไกรวมกองทุนล่วงหน้า มิใช่จ่ายตามความหนักเบาของโรคเมื่อล้มป่วย <em>(Murray &amp; Frenk, 2000)</em></p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s08-who2007-che-trap",
      num: "08",
      section: "act2",
      sectionLabel: "Act II · Functions & Aims",
      actClass: "is-act-2",
      actLabel: "ACT II · FINANCIAL PROTECTION & CHE",
      timeWindow: "08.46 – 08.48 น. (2 นาที)",
      kicker: "03.1–03.2 · WHO 2007 GOALS, CATASTROPHIC HEALTH EXPENDITURE (CHE ≥ 40%) & COST-SHIFTING TRAP",
      title: "กรอบ WHO ค.ศ. 2007 และการคุ้มครองความเสี่ยงทางการเงิน: เหตุใด “ลดต้นทุนโรงพยาบาล” จึงไม่เท่ากับ “คุ้มครองครัวเรือน”",
      keyMessageHtml:
        "กรอบ WHO (2007) ขยายสู่ 4 เป้าหมายรวม (เพิ่ม <strong>การคุ้มครองความเสี่ยงทางสังคมและการเงิน</strong> ควบคู่กับ <strong>ประสิทธิภาพที่ดีขึ้น</strong>) — ต้องระวังกับดักการประหยัดงบโรงพยาบาลด้วยการผลักภาระไปเป็นเงินควักกระเป๋าของผู้ป่วย",
      notes:
        "ย้ำนิยามตัวเลขสำคัญระดับสากลของ Xu et al. (2003) ใน The Lancet: Catastrophic Health Expenditure (CHE) คือรายจ่ายสุขภาพควักกระเป๋า (OOP) ตั้งแต่ร้อยละ 40 ขึ้นไปของความสามารถในการจ่าย (Capacity to pay = รายได้หลังหักค่าใช้จ่ายจำเป็นเพื่อการยังชีพ/อาหารพื้นฐาน) และชี้กับดักสำคัญในหัวข้อ 3.2: คำว่า ‘ดูคุ้ม’ หรือลดต้นทุนต่อหัวของระบบ/รพ. ห้ามทำด้วยการตัดยาจำเป็นแล้วให้คนไข้ไปซื้อเองนอก รพ. เพราะงบ รพ. ดูลดลงแต่ครัวเรือนล้มละลาย!",
      render: () => `
        <div class="st1-full-grid-3" data-fit-group="cards">
          <div class="or-card is-navy-tint">
            <span class="or-card-kicker">1 · WHO (2007) FOUR OVERALL GOALS</span>
            <h3 class="or-card-title">เป้าหมายรวม 4 ประการของระบบสุขภาพ</h3>
            <ul class="or-list">
              <li><strong>1. สุขภาพดีขึ้น (Improved Health):</strong> ทั้งระดับเฉลี่ย (Level) และความเป็นธรรม (Equity)</li>
              <li><strong>2. การตอบสนองต่อประชาชน (Responsiveness):</strong> เคารพศักดิ์ศรีและใส่ใจผู้รับบริการ</li>
              <li><strong>3. การคุ้มครองความเสี่ยงทางสังคมและการเงิน:</strong> ป้องกันการตกงาน การถูกตีตรา และการล้มละลายจากค่ารักษา</li>
              <li><strong>4. ประสิทธิภาพที่ดีขึ้น (Improved Efficiency):</strong> สร้างผลลัพธ์สูงสุดจากทรัพยากรที่มีจำกัด</li>
            </ul>
          </div>

          <div class="or-card is-rose-tint">
            <span class="or-card-kicker">2 · CATASTROPHIC HEALTH EXPENDITURE (CHE)</span>
            <h3 class="or-card-title">เกณฑ์รายจ่ายค่ารักษารุนแรงเกินกำลัง (&ge; 40%)</h3>
            <ul class="or-list">
              <li>นิยามตามงานวิจัยข้ามประเทศของ <em>Xu et al. (2003)</em>: ค่าใช้จ่ายสุขภาพที่ครัวเรือนต้อง<strong>ควักจ่ายเองหน้างาน (Out-of-Pocket: OOP) &ge; ร้อยละ 40</strong> ของความสามารถในการจ่าย</li>
              <li><strong>ความสามารถในการจ่าย (Capacity to pay):</strong> รายได้ที่เหลือหลังหักค่าใช้จ่ายจำเป็นขั้นต่ำเพื่อการยังชีพ</li>
              <li>เกิดบ่อยเมื่อพึ่งพาการเก็บเงินสดหน้างาน ขาดกลไกรวมกองทุนจ่ายล่วงหน้า และระบบบริการไร้ความจุรองรับ</li>
            </ul>
          </div>

          <div class="or-card is-amber-tint">
            <span class="or-card-kicker">3 · CRITICAL POLICY TRAP · ข้อควรระวังสำคัญ!</span>
            <h3 class="or-card-title">“ลดต้นทุนโรงพยาบาล” &ne; “คุ้มครองทางการเงินครัวเรือน”</h3>
            <ul class="or-list">
              <li>ต้นทุนต่อหัวประชากร (<code>Per Capita Cost</code> / “ดูคุ้ม”) วัดความประหยัดรวมของระบบบริการ</li>
              <li>หากโรงพยาบาลประหยัดงบตนเองด้วยการ<strong>ตัดรายการยาหรือเวชภัณฑ์แล้วให้ผู้ป่วยไปซื้อเองข้างนอก</strong> บัญชีรายจ่ายของโรงพยาบาลจะลดลงทันที</li>
              <li>แต่ภาระ <code>OOP</code> และความเสี่ยงเกิด <code>CHE</code> ของครอบครัวผู้ป่วยจะพุ่งสูงขึ้นทันที เป็นเพียงการ<strong>ผลักภาระต้นทุน (Cost-Shifting)</strong></li>
            </ul>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s09-quintuple-aim",
      num: "09",
      section: "act2",
      sectionLabel: "Act II · Functions & Aims",
      actClass: "is-act-2",
      actLabel: "ACT II · TRIPLE TO QUINTUPLE AIM",
      timeWindow: "08.48 – 08.50 น. (2 นาที)",
      kicker: "03.2 · EVOLUTION OF CARE SYSTEM GOALS · FROM TRIPLE AIM TO QUINTUPLE AIM",
      title: "เป้าหมายระดับองค์กรบริการขยายจาก Triple Aim สู่ Quadruple Aim และ Quintuple Aim เพื่อไม่ทิ้งบุคลากรและกลุ่มเปราะบาง",
      keyMessageHtml:
        "หากตัวชี้วัดคลินิก ความพึงพอใจ และต้นทุนเฉลี่ยดีขึ้น แต่ <strong>บุคลากรหมดไฟลาออก</strong> และ <strong>ผู้ป่วยชายขอบยังเข้าไม่ถึงบริการ</strong> ระบบนั้นย่อมไม่อาจยั่งยืนได้ จึงต้องขับเคลื่อนทั้ง <strong>5 เป้าหมายไปพร้อมกันอย่างสมดุล</strong>",
      notes:
        "เชื่อมคำถาม Socratic ในหัวข้อ 3.2 เข้ากับภาพที่ 2: (1) ค.ศ. 2008 IHI เสนอ Triple Aim (Population Health = ดูไข้, Patient Experience = ดูคน, Per Capita Cost = ดูคุ้ม ตามวลี สรพ. ของ อ.อนุวัฒน์ ศุภชุติกุล), (2) ค.ศ. 2014–2015 Bodenheimer & Sinsky และ Sikka et al. ขยายเป็น Quadruple Aim เพิ่มสุขภาวะและความหมายในการทำงานของบุคลากร (ป้องกัน Burnout), และ (3) ค.ศ. 2022 Nundy et al. (JAMA) ขยายเป็น Quintuple Aim แยก Health Equity ออกมาชัดเจนเพื่อไม่ให้ค่าเฉลี่ยรวมบดบังความเหลื่อมล้ำของกลุ่มเปราะบาง",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig02.jpg",
            "Evolution of Health System Goals: From Triple Aim to Quintuple Aim",
            "<strong>ภาพที่ 2</strong> พัฒนาการสู่ Quintuple Aim เชื่อมกับวลี สรพ. (“ดูคน ดูไข้ ดูคุ้ม”) และ EQESaRR",
            "EVOLUTION OF SYSTEM AIMS (2008 → 2022)"
          )}

          <div class="or-stack-col" data-fit-group="aims">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">AIMS 1–3 · TRIPLE AIM (BERWICK ET AL., 2008)</span>
              <h3 class="or-card-title">“ดูไข้ · ดูคน · ดูคุ้ม” ไปพร้อมกัน</h3>
              <p class="or-card-text">ยกระดับ<strong>สุขภาพประชากร</strong> (ดูไข้) ควบคู่กับ<strong>ประสบการณ์ผู้รับบริการ</strong> (ดูคน) และการจัดการ<strong>ต้นทุนต่อหัวอย่างคุ้มค่า</strong> (ดูคุ้ม) <em>(อนุวัฒน์ ศุภชุติกุล, 2561)</em></p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">AIM 4 · QUADRUPLE AIM (BODENHEIMER &amp; SINSKY, 2014)</span>
              <h3 class="or-card-title">+ คุณภาพชีวิตและความสุขในการทำงานของบุคลากร</h3>
              <p class="or-card-text">ขยายคำว่า “ดูคน” สู่ทีมผู้ให้บริการ เพราะภาวะหมดไฟ (<code>Burnout</code>) บั่นทอนความปลอดภัยของผู้ป่วย ลดคุณภาพการดูแล และเพิ่มต้นทุนการหมุนเวียนคน</p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">AIM 5 · QUINTUPLE AIM (NUNDY ET AL., 2022)</span>
              <h3 class="or-card-title">+ ความเป็นธรรมทางสุขภาพ (Health Equity)</h3>
              <p class="or-card-text">ป้องกันไม่ให้ค่าเฉลี่ยรวมที่ดีขึ้นซ่อนความเหลื่อมล้ำอย่างเป็นระบบของผู้เสียเปรียบทางสังคมและพื้นที่ห่างไกล <em>(เชื่อมตรงสู่ Equity ใน EQESaRR)</em></p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s10-eqesarr-tradeoffs",
      num: "10",
      section: "act2",
      sectionLabel: "Act II · Functions & Aims",
      actClass: "is-act-2",
      actLabel: "ACT II · EQESaRR PERFORMANCE CRITERIA",
      timeWindow: "08.50 – 08.52 น. (2 นาที)",
      kicker: "03.3 · FROM GOALS (WHERE) TO DESIRABLE CHARACTERISTICS: EQESaRR TRADE-OFFS (HOW WELL)",
      title: "เป้าหมายบอกว่าระบบมุ่งไปที่ใด (WHERE) ส่วนคุณลักษณะ EQESaRR เป็นเกณฑ์ประเมินสมรรถนะที่ต้องชั่งน้ำหนักแลกเปลี่ยนกัน (HOW WELL)",
      keyMessageHtml:
        "เกณฑ์คุณลักษณะที่พึงประสงค์ทั้ง 6 ด้านตามคำย่อ <strong><code>EQESaRR</code></strong> ต่อยอดจากเกณฑ์ความรับผิดชอบต่อสังคมขององค์การอนามัยโลก <em>(Boelen &amp; Heck, 1995)</em> — การมุ่งเพิ่มเพียงด้านเดียวอาจกระทบด้านอื่น จึงต้องชั่งน้ำหนัก <strong>Trade-offs</strong> ร่วมกันเสมอ",
      notes:
        "ปูสะพานเชื่อมไปสู่บท HS3 อย่างชัดเจน: เป้าหมาย 5 ประการบอกจุดหมายปลายทาง (WHERE) ส่วน EQESaRR เป็นไม้บรรทัดวัดคุณภาพของการจัดระบบบริการ (HOW WELL) ยกตัวอย่าง Trade-off คลาสสิก: การยุบรวมศูนย์ผ่าตัดซับซ้อนไว้ที่ รพ.ศูนย์แห่งเดียว ช่วยเพิ่ม Quality (ทีมผ่าตัดชำนาญเพราะเคสเยอะ) และ Technical Efficiency (ประหยัดต้นทุนเครื่องมือซ้ำซ้อน) แต่แลกมาด้วย Equity ในการเข้าถึงที่ลดลงของผู้ป่วยอำเภอห่างไกล จึงต้องออกแบบระบบส่งต่อและค่าเดินทางชดเชยควบคู่กัน",
      render: () => `
        <div class="st1-split-2col-bottom-banner" style="grid-template-rows:minmax(0,0.70fr) minmax(0,0.30fr)">
          <div class="hs2-grid-3x2" data-fit-group="eq6">
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">E · EQUITY</span>
              <h3 class="or-card-title">ความเป็นธรรม</h3>
              <p class="or-card-text">จัดบริการตาม<strong>ความจำเป็นทางสุขภาพ</strong> และร่วมจ่ายตาม<strong>ความสามารถในการจ่าย</strong> ไม่ทิ้งกลุ่มเปราะบาง</p>
            </div>
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">Q · QUALITY</span>
              <h3 class="or-card-title">คุณภาพบริการ</h3>
              <p class="or-card-text">ปลอดภัย ทันเวลา มีประสิทธิผลตามหลักฐานวิชาการ และยึดผู้ป่วยเป็นศูนย์กลาง (<code>STEP</code>)</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">E · EFFICIENCY</span>
              <h3 class="or-card-title">ประสิทธิภาพและความคุ้มค่า</h3>
              <p class="or-card-text">สร้างผลลัพธ์สุขภาพสูงสุดจากทรัพยากรที่มีจำกัด ทั้งเชิงเทคนิคและเชิงการจัดสรร</p>
            </div>
            <div class="or-card is-white">
              <span class="or-card-kicker">Sa · SOCIAL ACCOUNTABILITY</span>
              <h3 class="or-card-title">ความรับผิดชอบต่อสังคม</h3>
              <p class="or-card-text">โปร่งใส ตรวจสอบได้ ชี้แจงเหตุผลและเปิดพื้นที่ให้ประชาชนมีส่วนร่วมกำกับระบบ</p>
            </div>
            <div class="or-card is-white">
              <span class="or-card-kicker">R · RELEVANCE</span>
              <h3 class="or-card-title">ความสอดคล้องกับความต้องการ</h3>
              <p class="or-card-text">จัดลำดับความสำคัญของบริการให้ตรงกับปัญหาสุขภาพและบริบทจริงของชุมชนนั้น</p>
            </div>
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">R · RESILIENCE</span>
              <h3 class="or-card-title">ความยืดหยุ่นและปรับตัวได้</h3>
              <p class="or-card-text">ดูดซับ ปรับตัว และคงบริการสุขภาพที่จำเป็นไว้ได้แม้เผชิญวิกฤตโรคระบาดหรือภัยพิบัติ</p>
            </div>
          </div>

          <div class="or-card is-navy-tint" data-fit-solo="1" style="justify-content:center">
            <span class="or-card-kicker">REAL-WORLD TRADE-OFF EXAMPLE · ตัวอย่างการชั่งน้ำหนักแลกเปลี่ยนในระบบจริง (ศึกษาเชิงลึกในคาบ HS3)</span>
            <p class="or-card-text"><strong>กรณีรวมศูนย์หัตถการขั้นสูงไว้ที่โรงพยาบาลใหญ่แห่งเดียว:</strong> ช่วยเพิ่ม <strong>Quality</strong> (ปริมาณเคสสูง ทีมเชี่ยวชาญ) และ <strong>Efficiency</strong> (ลดเครื่องมือราคาแพงซ้ำซ้อน) แต่อาจลด <strong>Equity</strong> ในการเข้าถึงของผู้ป่วยชนบทห่างไกล &rarr; ผู้บริหารระบบจึงต้องออกแบบช่องทางด่วนส่งต่อและการอุดหนุนการเดินทางควบคู่กันเสมอ</p>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s11-six-building-blocks",
      num: "11",
      section: "act3",
      sectionLabel: "Act III · 6BB, CAS & M&E",
      actClass: "is-act-3",
      actLabel: "ACT III · WHO SIX BUILDING BLOCKS FRAMEWORK",
      timeWindow: "08.52 – 08.55 น. (3 นาที)",
      kicker: "04.1 · WHO SIX BUILDING BLOCKS (2007; 2010) · DIAGNOSTIC FRAMEWORK FOR SYSTEM BOTTLENECKS",
      title: "กรอบ WHO 6 Building Blocks ใช้จำแนกขอบเขตคอขวดของโรงพยาบาลและเครือข่ายบริการเพื่อแก้ปัญหาให้ตรงองค์ประกอบ",
      keyMessageHtml:
        "เวลาวิเคราะห์ปัญหาโรงพยาบาลหรือเครือข่าย (<code>Spec 3 · Case 1</code>) ต้องจับคู่ <strong>หลักฐานคอขวดเชิงประจักษ์ &rarr; ขอบเขตองค์ประกอบที่แท้จริง &rarr; แนวทางแก้ไขเชิงระบบ</strong> ให้ตรงจุด (<em>อภิบาล · เงิน · คน · ข้อมูล · ของ &rarr; บริการ</em>)",
      notes:
        "ตรงกับ Table Spec ข้อที่ 3 (hs2-spec-3) และเป็นกรอบวิเคราะห์หลักของ Case Discussion 1: ชี้ขอบเขตและตัวอย่างคอขวดของแต่ละ Building Block ให้ชัดเจน ได้แก่ (1) Governance นโยบาย กฎระเบียบ ความเป็นอิสระในการบริหาร (Autonomy) กลไกประสานข้ามหน่วยงาน และ Accountability, (2) Financing การระดมทุน รวมความเสี่ยง ซื้อบริการ และความคล่องตัวงบดำเนินการ/ลงทุน, (3) Workforce จำนวน การกระจาย ทักษะ ภาระงานที่ปลอดภัยจาก Burnout แรงจูงใจ และ Task-shifting, (4) HIS การเชื่อมโยงข้อมูลไร้รอยต่อ (Interoperability) ลดงานซ้ำซ้อน ทะเบียนโรค และ PDPA, (5) Medical Products คลังยา ห่วงโซ่อุปทาน Cold chain และ HTA, (6) Service Delivery คุณภาพ ความปลอดภัย Gatekeeping ระบบส่งต่อฉุกเฉิน และ Telemedicine",
      render: () => `
        <div class="hs2-grid-3x2" data-fit-group="bb6">
          <div class="or-card is-navy-tint">
            <span class="or-card-kicker">1 · LEADERSHIP &amp; GOVERNANCE (การอภิบาล)</span>
            <h3 class="or-card-title">กติกา นโยบาย ความคล่องตัวบริหาร &amp; ความรับผิดชอบ</h3>
            <p class="or-card-text"><strong>ขอบเขต:</strong> ยุทธศาสตร์ กฎระเบียบ ความเป็นอิสระในการบริหารจัดการ (<code>Autonomy</code>) กลไกประสานข้ามหน่วยงาน และความโปร่งใสตรวจสอบได้ (<code>Accountability</code>)</p>
          </div>

          <div class="or-card is-amber-tint">
            <span class="or-card-kicker">2 · HEALTH FINANCING (การคลังสุขภาพ)</span>
            <h3 class="or-card-title">ระดมทุน · รวมความเสี่ยง · ซื้อบริการ &amp; งบลงทุน</h3>
            <p class="or-card-text"><strong>ขอบเขต:</strong> <code>Revenue collection</code>, <code>Pooling</code>, <code>Purchasing</code> รวมถึงความเพียงพอและความคล่องตัวของงบดำเนินการ/งบลงทุนเพื่อคุ้มครองครัวเรือนจาก OOP</p>
          </div>

          <div class="or-card is-teal-tint">
            <span class="or-card-kicker">3 · HEALTH WORKFORCE (กำลังคนด้านสุขภาพ)</span>
            <h3 class="or-card-title">อัตรากำลัง ทักษะ ภาระงานปลอดภัย &amp; Task-Shifting</h3>
            <p class="or-card-text"><strong>ขอบเขต:</strong> จำนวน การกระจายที่เป็นธรรม สมรรถนะ ขวัญกำลังใจ แรงจูงใจ ภาระงานที่ป้องกันภาวะหมดไฟ (<code>Burnout</code>) และการแบ่งงานตามบทบาทวิชาชีพ (<code>Task-shifting</code>)</p>
          </div>

          <div class="or-card is-white">
            <span class="or-card-kicker">4 · HEALTH INFORMATION SYSTEMS (สารสนเทศ)</span>
            <h3 class="or-card-title">สร้าง–วิเคราะห์–เชื่อมข้อมูลไร้รอยต่อ (Interoperability)</h3>
            <p class="or-card-text"><strong>ขอบเขต:</strong> ระบบบันทึก เฝ้าระวัง ทะเบียนโรค และการเชื่อมโยงข้อมูลอิเล็กทรอนิกส์ระหว่างหน่วยบริการเพื่อลดงานซ้ำซ้อนและใช้ตัดสินใจ ควบคู่ <code>PDPA พ.ศ. 2562</code></p>
          </div>

          <div class="or-card is-white">
            <span class="or-card-kicker">5 · MEDICAL PRODUCTS &amp; TECHNOLOGIES (เวชภัณฑ์)</span>
            <h3 class="or-card-title">บัญชียาจำเป็น ห่วงโซ่อุปทาน ลูกโซ่ความเย็น &amp; HTA</h3>
            <p class="or-card-text"><strong>ขอบเขต:</strong> มาตรฐานคลังยา เครื่องมือแพทย์ ห่วงโซ่อุปทาน ระบบลูกโซ่ความเย็น (<code>Cold chain</code>) และการใช้ <code>HTA</code> ประเมินความคุ้มค่าก่อนบรรจุชุดสิทธิประโยชน์</p>
          </div>

          <div class="or-card is-rose-tint">
            <span class="or-card-kicker">6 · SERVICE DELIVERY (การจัดบริการด่านหน้า)</span>
            <h3 class="or-card-title">รูปแบบบริการ 8 คุณลักษณะ · Gatekeeping &amp; ส่งต่อ</h3>
            <p class="or-card-text"><strong>ขอบเขต:</strong> บริการที่ปลอดภัย ทันเวลา ยึดคนเป็นศูนย์กลาง ระบบคัดกรองด่านหน้า (<code>Gatekeeping</code>) ช่องทางด่วน ระบบส่งต่อฉุกเฉิน และบริการแพทย์ทางไกล (<code>Telemedicine</code>)</p>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s12-6bb-cas-context",
      num: "12",
      section: "act3",
      sectionLabel: "Act III · 6BB, CAS & M&E",
      actClass: "is-act-3",
      actLabel: "ACT III · 6BB INSIDE CAS & 8 CONTEXTS",
      timeWindow: "08.55 – 08.58 น. (3 นาที)",
      kicker: "04.1 · BEYOND STATIC CHECKLISTS · ATUN ET AL. (2013) CAS & CONTEXTUAL ENVIRONMENT",
      title: "การเสริมสร้างระบบสุขภาพต้องก้าวพ้นรายการแยกส่วน สู่การวิเคราะห์ปฏิสัมพันธ์สองทิศทางภายใต้บริบทแวดล้อม 8 ด้าน (CAS)",
      keyMessageHtml:
        "กรอบ 6 Building Blocks บอกส่วนประกอบสำคัญ แต่ไม่ได้แสดงพลวัตระหว่างกัน — ในชีวิตจริง การขยับเพียง 1 องค์ประกอบโดยไม่เตรียมองค์ประกอบอื่นรองรับ ย่อมจุดชนวนผลกระทบลูกโซ่ทั่วทั้งระบบ",
      notes:
        "อธิบายภาพที่ 3 (Panel A กรอบดัดแปลงเพื่อการสอนของ ผศ.นพ.บวรศม ลีระพันธ์ เทียบกับ Panel B ของ Atun et al., 2013 ใน The Lancet) พร้อมยกหลักฐานเชิงประจักษ์ของ Ridde et al. (2012) ในแอฟริกาตะวันตก: เมื่อรัฐบาลประกาศ ‘ยกเลิกค่าธรรมเนียมบริการ (User-fee exemption)’ (ขยับแค่กล่อง Financing กล่องเดียว) โดยไม่เตรียมคลังยา งบชดเชย และกำลังคน ผลคือผู้ป่วยทะลัก ยาหมดคลัง เงินโอนช้า บุคลากรหมดขวัญกำลังใจ และประชาชนต้องกลับไปซื้อยาแพงข้างนอกเหมือนเดิม! และชี้บริบท 8 ด้านของ Atun ที่ทำให้นโยบายเดียวกันให้ผลต่างกันในแต่ละพื้นที่",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig03.jpg",
            "Adapted WHO 6 Building Blocks Framework vs Health System as a Complex Adaptive System (Atun et al., 2013)",
            "<strong>ภาพที่ 3</strong> Panel A: กรอบ 6 Building Blocks ดัดแปลง (WHO, 2010; Leerapan, 2017) · Panel B: ระบบซับซ้อนภายใต้บริบท 8 ด้าน (Atun et al., 2013)",
            "STATIC BUILDING BLOCKS VS. DYNAMIC CAS"
          )}

          <div class="or-stack-col" data-fit-group="cas-cards">
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">EMPIRICAL LESSON · RIDDE ET AL. (2012)</span>
              <h3 class="or-card-title">บทเรียนเมื่อขยับแค่ 1 กล่องโดยไม่ดูทั้งระบบ</h3>
              <p class="or-card-text">การประกาศ<strong>ยกเลิกค่าธรรมเนียมบริการในทวีปแอฟริกา</strong> (ขยับแต่ <code>Financing</code>) โดยไม่เตรียมห่วงโซ่ยาและกำลังคน ทำให้ผู้ป่วยทะลัก ยาขาดคราว เงินชดเชยล่าช้า และบุคลากรเสียขวัญ</p>
            </div>
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">BIDIRECTIONAL ARROWS · ATUN ET AL. (2013)</span>
              <h3 class="or-card-title">ปฏิสัมพันธ์สองทิศทางและวงจรผลสะท้อนกลับ</h3>
              <p class="or-card-text">การอภิบาล การคลัง การบริหารทรัพยากร และการจัดบริการส่งผลสะท้อนกลับถึงกันตลอดเวลา การเสริมสร้างระบบ (<code>HSS</code>) จึงต้องออกแบบเป็นชุดมาตรการที่สอดรับกัน</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">8 CONTEXTUAL ENVIRONMENTS · บริบท 3 กลุ่ม 8 ด้าน</span>
              <h3 class="or-card-title">เหตุใดนโยบายเดียวกันจึงให้ผลต่างกันตามพื้นที่</h3>
              <p class="or-card-text"><strong>(1) ประชากรและระบาดวิทยา</strong> · <strong>(2) เศรษฐกิจ การเมือง กฎหมาย</strong> · และ <strong>(3) สังคมวัฒนธรรม เทคโนโลยี นิเวศวิทยา</strong> ล้อมรอบและกำกับพลวัตของระบบเสมอ</p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s13-stockout-cld-lab",
      num: "13",
      section: "act3",
      sectionLabel: "Act III · 6BB, CAS & M&E",
      actClass: "is-act-3",
      actLabel: "ACT III · CROSS-BLOCK CAS FRAMEWORK",
      timeWindow: "08.58 – 09.01 น. (3 นาที)",
      kicker: "04.1 · DE SAVIGNY & ADAM (2009) · CROSS-BUILDING-BLOCK FEEDBACK LOOP & SYSTEM LEVERAGE",
      title: "กรอบวิเคราะห์ปฏิสัมพันธ์ข้ามองค์ประกอบในระบบ CAS: เหตุใดปัญหาหน้างานจึงต้องแก้เชื่อมโยงหลาย Building Blocks พร้อมกัน",
      keyMessageHtml:
        "ตามกรอบ <strong>WHO Systems Thinking for HSS (de Savigny &amp; Adam, 2009)</strong> องค์ประกอบทั้ง 6 ด้านมี <strong>ผู้คน (People)</strong> อยู่ตรงกลางและส่งผลสะท้อนกลับไม่เป็นเส้นตรง — การแก้เพียงกล่องเดียวโดยไม่ปลดล็อกต้นน้ำจึงไม่ยั่งยืน",
      notes:
        "กรอบคิดสำคัญสำหรับ Table Spec ข้อที่ 4 (hs2-spec-4) และ Case Discussion 1: ใช้แผนภาพ Causal Loop Diagram ของปัญหายาโรคเรื้อรังขาดคราวที่ รพ.สต. ชี้ให้เห็นชัดเจนว่า อาการที่ Service Delivery ส่งผลให้ผู้ป่วยต้องจ่ายเงินซื้อยาเอง (Financing/People) -> ยอดเบิกจ่ายที่บันทึกใน HIS ดูลดลง -> คลังยาแม่ข่าย (Medical Products) ตัดโควตาจัดสรรลงไปอีก กลายเป็นวงจรเสริมแรง (Loop R) การเสริมสร้างความเข้มแข็งของระบบ (HSS) จึงต้องออกแบบชุดมาตรการเชื่อม HIS + Supply Chain + Governance/Financing + Workforce/Service ไปพร้อมกัน",
      render: () => renderCasCldFrameworkHtml()
    },
    {
      id: "hs2-s14-me-results-chain",
      num: "14",
      section: "act3",
      sectionLabel: "Act III · 6BB, CAS & M&E",
      actClass: "is-act-3",
      actLabel: "ACT III · M&E RESULTS CHAIN",
      timeWindow: "09.01 – 09.03 น. (2 นาที)",
      kicker: "04.2 · MONITORING & EVALUATION ACROSS THE 4-STEP RESULTS CHAIN (WHO & IHP+ / UHC2030)",
      title: "การติดตามและประเมินผล (M&E) ตรวจสอบความก้าวหน้าครบ 4 ขั้นของห่วงโซ่ผลลัพธ์ เชื่อมแหล่งข้อมูลสู่การตัดสินใจจริง",
      keyMessageHtml:
        "ในระบบซับซ้อนที่ผลกระทบปลายทางมี <strong>Time Delay</strong> การรอดูแต่อัตราตายในขั้น <code>Impact</code> ย่อมแก้ปัญหาไม่ทันการณ์ — ผู้บริหารจึงต้องจับคู่ตัวชี้วัดทั้ง 4 ขั้นเข้ากับ <strong>ระยะสั้น · ระยะกลาง · ระยะยาว</strong>",
      notes:
        "อธิบายภาพที่ 4 (WHO, 2010; IHP+/UHC2030) และเชื่อมกับโจทย์แก้ปัญหายาขาดคราวเมื่อครู่: (1) ระยะสั้น 1 เดือน วัดขั้น Inputs/Processes (งบ/ระบบจัดซื้อ) และ Outputs (อัตราความพร้อมมียาหน้างาน ไม่ขาดสต็อก), (2) ระยะกลาง 1 ปี วัดขั้น Outcomes (ความครอบคลุมของผู้ป่วยที่รับยาต่อเนื่อง และสัดส่วนที่คุม HbA1c/BP ได้), (3) ระยะยาวหลายปี วัดขั้น Impact (ลดอัตราโรคแทรกซ้อนไต/หลอดเลือดสมอง และลดสัดส่วนครัวเรือนที่เกิด CHE) พร้อมย้ำแหล่งข้อมูล 5 ประเภท (โดยเฉพาะ Population survey ที่จำเป็นสำหรับวัด Equity และ CHE ของคนที่มาไม่ถึง รพ.!)",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig04.jpg",
            "Monitoring and Evaluation of Health Systems Strengthening across the Results Chain (WHO, 2010)",
            "<strong>ภาพที่ 4</strong> กรอบการติดตามและประเมินผลร่วม IHP+ / UHC2030 ตลอดห่วงโซ่ผลลัพธ์ 4 ขั้น (WHO, 2010)",
            "WHO / UHC2030 M&E FRAMEWORK"
          )}

          <div class="or-stack-col" data-fit-group="me-cards">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">SHORT-TERM (เช่น 1 เดือน) · INPUTS/PROCESSES &rarr; OUTPUTS</span>
              <h3 class="or-card-title">ตรวจความพร้อมทรัพยากรและการส่งมอบบริการ</h3>
              <p class="or-card-text">วัดงบประมาณ บุคลากร ห่วงโซ่อุปทานยา (<code>Inputs</code>) เชื่อมสู่<strong>การเข้าถึง ความพร้อมของยาหน้างาน และคุณภาพความปลอดภัย</strong> (<code>Outputs</code>) เพื่อแก้คอขวดได้ทันที</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">MEDIUM &amp; LONG-TERM · OUTCOMES (1 ปี) &rarr; IMPACT (หลายปี)</span>
              <h3 class="or-card-title">วัดความครอบคลุมประชากรสู่เป้าหมายสูงสุด 4 ด้าน</h3>
              <p class="or-card-text">ระยะกลางวัด<strong>ความครอบคลุมของบริการและพฤติกรรมสุขภาพ</strong> (<code>Outcomes</code>) ก่อนประเมินผลกระทบสูงสุดด้านสุขภาพที่เป็นธรรม การคุ้มครอง <code>CHE</code> การตอบสนอง และประสิทธิภาพ (<code>Impact</code>)</p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">5 DATA SOURCES &amp; DECISION LOOP</span>
              <h3 class="or-card-title">รวบรวม 5 แหล่ง &rarr; วิเคราะห์ &rarr; สื่อสารใช้จริง</h3>
              <p class="or-card-text">ผสานข้อมูลบริหาร สำรวจสถานบริการ เวชระเบียน ทะเบียนชีพ และ<strong>การสำรวจประชากรในครัวเรือน</strong> (สำคัญเพื่อจับผู้ที่ตกหล่นไม่มา รพ. และวัด <code>CHE</code>)</p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s15-ownership-types",
      num: "15",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · SERVICE OWNERSHIP",
      timeWindow: "09.03 – 09.05 น. (2 นาที)",
      kicker: "05.1 · THREE TYPES OF HEALTH SERVICE ORGANIZATIONS BY OWNERSHIP & PROFIT MOTIVE",
      title: "หน่วยบริการสุขภาพในไทยจำแนกด้วย “ความเป็นเจ้าของและการมุ่งหากำไร” 3 ประเภท มิใช่จำแนกด้วยแหล่งเงินที่จ่ายค่าบริการ",
      keyMessageHtml:
        "ห้ามใช้ “แหล่งเงินกองทุน” แยกประเภทหน่วยบริการ เพราะประชาชนสามารถใช้ <strong>สิทธิบัตรทองหรือประกันสังคมในคลินิกและโรงพยาบาลเอกชนที่เข้าร่วมโครงการได้</strong> — ต้องพิจารณาว่า <strong>ใครเป็นเจ้าของ</strong> และ <strong>มุ่งหากำไรหรือไม่</strong>",
      notes:
        "อธิบายหัวข้อ 5.1 พร้อมอัปเดตบริบทระบบสุขภาพไทยล่าสุด 2 ประเด็นสำคัญ: (1) การถ่ายโอน รพ.สต. ราว 1 ใน 3 ของประเทศจาก สธ. ไปสังกัดองค์การบริหารส่วนจังหวัด (อบจ.) ในปีงบประมาณ 2566 (Tumkosit et al., 2026) — ยังคงเป็น ‘หน่วยบริการภาครัฐ’ ภายใต้ราชการส่วนท้องถิ่น ไม่ใช่เอกชน! และ (2) กรณีโรงพยาบาลสภากาชาดไทยที่เป็นกรณีก้ำกึ่งทางวิชาการและกฎหมาย: หากดูลักษณะองค์กรการกุศลไม่หวังกำไรจะจัดในกลุ่มที่ 2 แต่ตาม พ.ร.บ. ระบบสุขภาพปฐมภูมิ พ.ศ. 2562 จัดอยู่กลุ่มเดียวกับส่วนราชการและรัฐวิสาหกิจ",
      render: () => `
        <div class="st1-full-grid-3" data-fit-group="own3">
          <div class="or-card is-navy-tint">
            <span class="or-card-kicker">1 · PUBLIC HEALTHCARE ORGANIZATIONS</span>
            <h3 class="or-card-title">หน่วยบริการภาครัฐ (บริการสาธารณะ)</h3>
            <ul class="or-list">
              <li><strong>สังกัดกระทรวงสาธารณสุข:</strong> รพ.สต., รพ.ชุมชน, รพ.ทั่วไป, รพ.ศูนย์ และสถาบันเฉพาะทาง</li>
              <li><strong>สังกัดรัฐอื่นและมหาวิทยาลัย:</strong> โรงเรียนแพทย์ รพ.ทหาร/ตำรวจ และรัฐวิสาหกิจ</li>
              <li><strong>องค์กรปกครองส่วนท้องถิ่น (อปท.):</strong> ศูนย์บริการสาธารณสุข กทม./เทศบาล และ <strong>รพ.สต. ถ่ายโอนสู่อบจ.</strong> (~1 ใน 3 ของประเทศในปี 2566 ยังคงสถานะเป็นภาครัฐระดับท้องถิ่น · <em>Tumkosit et al., 2026</em>)</li>
            </ul>
          </div>

          <div class="or-card is-teal-tint">
            <span class="or-card-kicker">2 · NOT-FOR-PROFIT PRIVATE ORGANIZATIONS</span>
            <h3 class="or-card-title">ภาคเอกชนที่ไม่แสวงหากำไร</h3>
            <ul class="or-list">
              <li>ดำเนินการโดย<strong>มูลนิธิ องค์กรศาสนา หรือองค์กรสาธารณกุศล</strong> มุ่งช่วยเหลือสังคมโดยไม่ปันผลกำไรให้ผู้ถือหุ้น</li>
              <li><strong>ข้อสังเกตกรณีสภากาชาดไทย:</strong> ต้องระบุเกณฑ์อ้างอิงให้ชัด — ตามลักษณะองค์กรการกุศลจัดเป็นไม่แสวงหากำไร แต่ตาม <code>พ.ร.บ. ระบบสุขภาพปฐมภูมิ พ.ศ. 2562</code> จัดไว้กลุ่มเดียวกับส่วนราชการ ท้องถิ่น และสถาบันของรัฐ</li>
            </ul>
          </div>

          <div class="or-card is-amber-tint">
            <span class="or-card-kicker">3 · FOR-PROFIT PRIVATE ORGANIZATIONS</span>
            <h3 class="or-card-title">ภาคเอกชนที่แสวงหากำไร</h3>
            <ul class="or-list">
              <li>ครอบคลุมตั้งแต่<strong>ร้านขายยา คลินิกเวชกรรม/เฉพาะทาง ไปจนถึงโรงพยาบาลเอกชน</strong></li>
              <li>ช่วยเพิ่มทางเลือกและความรวดเร็ว แบ่งเบาภาระภาครัฐในเขตเมือง</li>
              <li><strong>ความเชื่อมโยงเชิงระบบ:</strong> หน่วยบริการเอกชนจำนวนมากร่วมเป็น<strong>หน่วยบริการคู่สัญญาในระบบบัตรทอง (เช่น ร้านยา/คลินิกชุมชนอบอุ่น) และประกันสังคม</strong> (ผู้ซื้อบริการภาครัฐซื้อจากผู้จัดบริการเอกชน)</li>
            </ul>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s16-levels-sap-pc-hub",
      num: "16",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · LEVELS, SAP 2568 & PC HUB",
      timeWindow: "09.05 – 09.08 น. (3 นาที)",
      kicker: "05.2 · 4 LEVELS OF CARE, MOPH SAP 2568 CODE ALERT & PRIMARY CARE AS HUB OF COORDINATION",
      title: "หน่วยบริการ 4 ระดับเชื่อมด้วยระบบส่งต่อสองทาง ระวังรหัส SAP พ.ศ. 2568 และยึดบริการปฐมภูมิเป็นศูนย์กลางประสานงาน",
      keyMessageHtml:
        "เมื่อสังคมเปลี่ยนสู่โรคเรื้อรังและโรคร่วมซับซ้อน การดูแลปฐมภูมิต้องเปลี่ยนจาก “ฐานล่างสุดของพีระมิด” มาเป็น <strong>ศูนย์กลางการประสานงาน (Hub of Coordination)</strong> ตามคุณลักษณะ <code>4Cs</code> ของ Starfield",
      notes:
        "อธิบายภาพที่ 5 (Leerapan, 2017; WHO WHR 2008) คู่กับข้อควรระวังสำคัญเวลาลงพื้นที่ รพ.แหล่งฝึกทั้ง 9 แห่งในสัปดาห์ที่ 3–5: กระทรวงสาธารณสุขปรับรหัสระดับโรงพยาบาลจาก Service Plan เดิม (F3-F1, M2-M1, S, A) มาสู่ระบบ SAP (Standard, Academy, Premium) พ.ศ. 2568 ซึ่งตัวอักษร S และ A สลับความหมายกัน! (S เดิม = รพท.ใหญ่ แต่ S ใน SAP = รพช.; A เดิม = รพศ. แต่ A ใน SAP = รพท.) พร้อมย้ำความต่างระหว่าง Primary Care (บริการด่านแรก 4Cs; ทีม PCC ~10,000 คน) กับร่มใหญ่ Primary Health Care (PHC 3 เสาหลัก Astana 2018)",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig05.jpg",
            "Levels of Care through Referral Systems and Primary Care as Hub of Coordination (WHO, 2008)",
            "<strong>ภาพที่ 5</strong> Panel A: ระดับบริการปฐมภูมิ–จตุรภูมิและระบบส่งต่อ · Panel B: ปฐมภูมิในฐานะศูนย์กลางประสานงานเครือข่าย (WHO, 2008)",
            "FROM PYRAMID BASE TO COORDINATION HUB"
          )}

          <div class="or-stack-col" data-fit-group="sap-pc">
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">⚠️ รหัสระดับ รพ. สธ. · SERVICE PLAN เดิม VS. ระบบ SAP พ.ศ. 2568</span>
              <h3 class="or-card-title">ระวังอักษร <code>S</code> และ <code>A</code> สลับความหมายกัน!</h3>
              <p class="or-card-text">
                • <strong>รพ.ชุมชน (ทุติยภูมิ):</strong> เดิม <code>F3–F1, M2</code> &rarr; SAP ใหม่คือ <strong><code>S, S+</code> (Standard)</strong><br>
                • <strong>รพ.ทั่วไป (ตติยภูมิ):</strong> เดิม <code>M1, S</code> &rarr; SAP ใหม่คือ <strong><code>A, A+</code> (Academy)</strong><br>
                • <strong>รพ.ศูนย์ (ตติยภูมิ):</strong> เดิม <code>A</code> &rarr; SAP ใหม่คือ <strong><code>P, P+</code> (Premium)</strong>
              </p>
            </div>

            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">STARFIELD’S 4Cs · คุณลักษณะหลัก 4 ประการของปฐมภูมิ</span>
              <h3 class="or-card-title">ทำไมปฐมภูมิที่เข้มแข็งจึงสร้างสุขภาพดีกว่าด้วยต้นทุนต่ำกว่า</h3>
              <p class="or-card-text"><strong>(1) ด่านแรกที่เข้าถึงได้</strong> (<code>First-contact</code>) · <strong>(2) ดูแลมุ่งเน้นบุคคลต่อเนื่องตามเวลา</strong> (<code>Person-focused over time</code>) · <strong>(3) ครอบคลุมรอบด้าน</strong> (<code>Comprehensiveness</code>) · และ <strong>(4) ประสานการดูแล</strong> (<code>Coordination</code> · ทีม PCC ~10,000 คน)</p>
            </div>

            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">CONCEPT DISTINCTION · แยกให้ชัดก่อนเรียน HS5</span>
              <h3 class="or-card-title">Primary Care (PC) &sub; Primary Health Care (PHC)</h3>
              <p class="or-card-text"><code>Primary Care</code> คือแกนกลางด้านการจัดบริการคลินิกและครอบครัว ซึ่งเป็น 1 ใน 3 เสาหลักของร่มใหญ่ <code>PHC</code> (ร่วมกับนโยบายข้ามภาคส่วนและการเสริมพลังชุมชน · <em>WHO &amp; UNICEF, 2018</em>)</p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s17-6w-framework",
      num: "17",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · THE 6W DESIGN ENGINE",
      timeWindow: "09.08 – 09.10 น. (2 นาที)",
      kicker: "05.3 · DESIGNING MODELS OF CARE WITH THE 6W FRAMEWORK (FUNCTION DRIVES STRUCTURE)",
      title: "กรอบคำถาม 6W ในการออกแบบบริการ: ยึดความต้องการของผู้ป่วย (WHO & WHY) เป็นตัวกำหนดโครงสร้างบริการ (WHEN · WHAT · WHICH · WHERE)",
      keyMessageHtml:
        "ผู้ป่วยโรคหลอดเลือดสมองคนเดียวกัน ใน <strong>นาทีแรกที่เกิดอาการ · สัปดาห์แรกในหอผู้ป่วย · 6 เดือนแรกหลังพ้นวิกฤต · และหลายปีถัดมาที่บ้าน</strong> ต้องการระบบบริการที่ออกแบบต่างกันโดยสิ้นเชิง",
      notes:
        "สไลด์แกนกลางของหมวดที่ 5 และ Table Spec ข้อที่ 6 (hs2-spec-6): ชี้หลักการสำคัญของการออกแบบ Model of Care ว่าต้องเริ่มจาก Function คือ WHO (ผู้ป่วยคือใคร มีศักยภาพพึ่งตนเองแค่ไหน) และ WHY (ปัญหาหรือเป้าหมายสุขภาพคืออะไร) ก่อนนำไปกำหนด Structure ทั้ง 4 ตัว คือ WHEN (กรอบเวลา), WHAT (กิจกรรมบริการหลัก), WHICH (ทีมผู้ให้บริการและรูปแบบความสัมพันธ์), และ WHERE (สถานที่และระบบส่งต่อ) หากจับคู่ผิด เช่น เอาผู้ป่วยฉุกเฉินมารอคิวนัด หรือเอาผู้ป่วยเรื้อรังคงที่มารับยาที่ ER ระบบจะล่มสลายทันที",
      render: () => `
        <div class="st1-split-top-bottom" style="grid-template-rows:auto minmax(0,1fr);gap:0.75cqw">
          <div class="hs2-6w-flow">
            <div class="or-card is-navy-tint" style="padding:0.55cqw 0.75cqw">
              <span class="or-card-kicker">STEP 1 · START WITH FUNCTION (ความต้องการและเป้าหมาย)</span>
              <div class="hs2-6w-pills">
                <div class="hs2-6w-box">
                  <span class="hs2-6w-tag">1. WHO?</span>
                  <strong style="font-size:clamp(10px,0.92cqw,15px)">ผู้ป่วย/กลุ่มเป้าหมายคือใคร</strong>
                  <span class="or-card-text" style="font-size:clamp(9px,0.78cqw,12.5px)">สภาวะทางคลินิก ขีดความสามารถพึ่งตนเอง และบริบทครอบครัว</span>
                </div>
                <div class="hs2-6w-box">
                  <span class="hs2-6w-tag">2. WHY?</span>
                  <strong style="font-size:clamp(10px,0.92cqw,15px)">ต้องการบรรลุเป้าหมายใด</strong>
                  <span class="or-card-text" style="font-size:clamp(9px,0.78cqw,12.5px)">กู้ชีพ · ทำให้โรคสงบ · คืนสมรรถภาพ · คุมโรค · ชดเชย ADL · บรรเทาทุกข์</span>
                </div>
              </div>
            </div>

            <div class="hs2-6w-arrow-mid" aria-hidden="true">&rarr;</div>

            <div class="or-card is-teal-tint" style="padding:0.55cqw 0.75cqw">
              <span class="or-card-kicker">STEP 2 · DESIGN MATCHING STRUCTURE (โครงสร้างบริการที่สอดรับกันเป็นเนื้อเดียว)</span>
              <div class="hs2-6w-pills is-4col">
                <div class="hs2-6w-box">
                  <span class="hs2-6w-tag">3. WHEN?</span>
                  <strong style="font-size:clamp(10px,0.88cqw,14.5px)">เมื่อใด &amp; กรอบเวลา</strong>
                  <span class="or-card-text" style="font-size:clamp(8.5px,0.75cqw,12px)">นาที · วัน · 6 เดือน · นัดหมาย · ตลอดชีวิต</span>
                </div>
                <div class="hs2-6w-box">
                  <span class="hs2-6w-tag">4. WHAT?</span>
                  <strong style="font-size:clamp(10px,0.88cqw,14.5px)">ชุดบริการหลัก</strong>
                  <span class="or-card-text" style="font-size:clamp(8.5px,0.75cqw,12px)">CPR · ผ่าตัด/IV · กายภาพ · ทะเบียน · ACP</span>
                </div>
                <div class="hs2-6w-box">
                  <span class="hs2-6w-tag">5. WHICH?</span>
                  <strong style="font-size:clamp(10px,0.88cqw,14.5px)">ทีมและปฏิสัมพันธ์</strong>
                  <span class="or-card-text" style="font-size:clamp(8.5px,0.75cqw,12px)">ทีมกู้ชีพ · ทีม IPD · หุ้นส่วนสหวิชาชีพ · ผู้ดูแล</span>
                </div>
                <div class="hs2-6w-box">
                  <span class="hs2-6w-tag">6. WHERE?</span>
                  <strong style="font-size:clamp(10px,0.88cqw,14.5px)">สถานที่จัดบริการ</strong>
                  <span class="or-card-text" style="font-size:clamp(8.5px,0.75cqw,12px)">จุดเกิดเหตุ/ER · Ward/ICU · คลินิก · บ้าน/ชุมชน</span>
                </div>
              </div>
            </div>
          </div>

          <div class="st1-full-grid-4" data-fit-group="stroke-journey">
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">ชั่วโมงที่ 1 · ISCHEMIC STROKE</span>
              <h3 class="or-card-title">1. Emergency Care</h3>
              <p class="or-card-text">ปากเบี้ยวแขนอ่อนแรงเฉียบพลัน &rarr; โทร <code>1669</code> คัดแยกส่ง Stroke Fast Track แข่งกับเวลาเป็น<strong>นาที</strong>เพื่อรักษาสมอง</p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">วันที่ 1–5 · STROKE UNIT</span>
              <h3 class="or-card-title">2. Acute Care (IPD)</h3>
              <p class="or-card-text">ให้ยาละลายลิ่มเลือด เฝ้าระวังใกล้ชิดระดับ<strong>ชั่วโมงถึงวัน</strong>ในหอผู้ป่วยจนสัญญาณชีพคงที่และพ้นระยะวิกฤต</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">เดือนที่ 1–6 · GOLDEN PERIOD</span>
              <h3 class="or-card-title">3. Intermediate Care</h3>
              <p class="or-card-text">พ้นวิกฤตแต่ <code>BI &lt; 15</code> &rarr; ฟื้นฟูกายภาพ/กิจกรรมบำบัดและ <code>Reablement</code> เชื่อม รพ.–บ้านใน<strong>กรอบเวลา 6 เดือน</strong></p>
            </div>
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">ระยะต่อเนื่องหลายปีที่บ้าน</span>
              <h3 class="or-card-title">4–7. OPD · Chronic · LTC · PC</h3>
              <p class="or-card-text">คุมความดัน/เบาหวานป้องกันเป็นซ้ำ (<code>Chronic</code>) ชดเชยความพิการหลงเหลือ (<code>LTC</code>) และวางแผนล่วงหน้า โดยมี <strong>Primary Care ประสานงาน</strong></p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s18-emergency-acute",
      num: "18",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MODELS 1 & 2 · EMERGENCY & ACUTE",
      timeWindow: "09.10 – 09.13 น. (3 นาที)",
      kicker: "05.3.1 · EMERGENCY CARE (MINUTES · 1669) VS. INPATIENT ACUTE CARE (DAYS) & TRIAGE PEARL",
      title: "รูปแบบที่ 1–2 · การดูแลฉุกเฉิน (ระดับนาที · 1669) ต่อช่วงสู่ระยะเฉียบพลันในหอผู้ป่วย (ระดับวัน) และข้อควรระวังเมื่อสัญญาณชีพปกติ",
      keyMessageHtml:
        "<strong>การดูแลฉุกเฉิน</strong> เชื่อมห่วงโซ่กู้ชีพตั้งแต่จุดเกิดเหตุถึง ER โดยไม่ติดเงื่อนไขสิทธิ (<code>พ.ร.บ. การแพทย์ฉุกเฉิน พ.ศ. 2551</code>) · ส่วน <strong>การดูแลระยะเฉียบพลัน</strong> รับไว้ดูแลในหอผู้ป่วย 24 ชม. จนรอบการเจ็บป่วยรุนแรงคลี่คลาย",
      notes:
        "เน้นความต่างของเวลาและสถานที่ตามภาพที่ 6 (Panel A เส้นทางใน ER มีทางออก 3 ทาง: กลับบ้าน, ส่งต่อ, หรือ Admit เข้า IPD Acute Care; Panel B นิยาม Acute Care แบบกว้างของ Hirshon et al., 2013) พร้อมเน้นย้ำ ‘กับดักข้อสอบและเวชปฏิบัติจริง’ (Table Spec hs2-spec-5): การตัดสินใจรับไว้ใน Inpatient Acute Care ห้ามดูเพียงค่าสัญญาณชีพ (Vital Signs) แรกรับปกติอย่างเดียว! หากผู้ป่วยมีโรคกำเริบเฉียบพลัน มีความเสี่ยงทำร้ายตนเอง/ผู้อื่น หรือละเลยการดูแลตนเองรุนแรง (Severe self-neglect เช่น ไม่ดื่มน้ำและไม่กินอาหารหลายวัน) จนเกินขีดความสามารถที่บ้านจะดูแลได้อย่างปลอดภัย ต้อง Admit เข้า Acute Care ในหอผู้ป่วยใน ไม่ใช่ให้กลับแบบ OPD!",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig06.jpg",
            "Patient Journey in the Emergency Department and Scope of Acute Care Domains",
            "<strong>ภาพที่ 6</strong> Panel A: เส้นทางผู้ป่วยในห้องฉุกเฉิน (VAGO, 2016) · Panel B: ขอบเขตกว้างของบริการเฉียบพลัน (Hirshon et al., 2013)",
            "EMERGENCY (MINUTES) → ACUTE INPATIENT (DAYS)"
          )}

          <div class="or-stack-col" data-fit-group="em-ac">
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">1 · EMERGENCY CARE · วินาทีถึงนาที (GOLDEN HOUR)</span>
              <h3 class="or-card-title">สายด่วน 1669 · ชุด FR/BLS/ILS/ALS &rarr; ER</h3>
              <p class="or-card-text">ความเร็วห่วงโซ่ถูกจำกัดด้วยข้อต่อที่ช้าที่สุด <em>(WHO, 2018a)</em> · กฎหมายไทยคุ้มครองให้ช่วยชีวิตตามข้อบ่งชี้ฉุกเฉินทันที<strong>โดยไม่นำสิทธิประกันหรือกำลังจ่ายมาเป็นเงื่อนไข</strong></p>
            </div>
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">2 · ACUTE CARE · ชั่วโมงถึงวัน (WARD / ICU / OR)</span>
              <h3 class="or-card-title">ทำให้สัญญาณชีพคงที่และคลี่คลายรอบโรคกำเริบ</h3>
              <p class="or-card-text">วินิจฉัยจำเพาะ ผ่าตัด ให้ยาทางหลอดเลือดดำ และเฝ้าระวัง 24 ชม. <em>(หมายเหตุ: รอบวิกฤตคลี่คลายไม่ได้แปลว่าโรคหายขาดเสมอไป เช่น หลัง Stroke ยังต้องฟื้นฟูต่อ)</em></p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">🚨 CLINICAL TRIAGE TRAP · ระวังกับดัก “สัญญาณชีพแรกรับปกติ”!</span>
              <h3 class="or-card-title">ละเลยตนเองรุนแรง / เสี่ยงอันตราย = ต้องเข้า Acute Care (IPD)</h3>
              <p class="or-card-text">ผู้ป่วยโรคกำเริบเฉียบพลันหรือมี <strong>Severe self-neglect</strong> (เช่น ไม่ดื่มน้ำและอาหารต่อเนื่องหลายวัน หรือเสี่ยงอันตราย) <strong>แม้ Vital Signs แรกรับยังปกติ</strong> ก็เกินขีดความสามารถของบ้าน ต้องรับไว้เฝ้าระวังในหอผู้ป่วยใน (ไม่ใช่ OPD!)</p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s19-intermediate-care",
      num: "19",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MODEL 3 · INTERMEDIATE CARE",
      timeWindow: "09.13 – 09.15 น. (2 นาที)",
      kicker: "05.3.2 · INTERMEDIATE CARE (IMC), STEP-DOWN / STEP-UP, REABLEMENT & THAI 6-MONTH SERVICE PLAN",
      title: "รูปแบบที่ 3 · การดูแลระยะกลาง (IMC) เชื่อมรอยต่อทั้ง Step-Down และ Step-Up ด้วยหลัก Reablement ในระยะเวลาทอง 6 เดือน",
      keyMessageHtml:
        "IMC คือสะพานเชื่อมที่มี <strong>กรอบเวลาจำกัด</strong> ระหว่างโรงพยาบาลเฉียบพลันกับบ้าน — ยึดหลัก <code>Reablement</code> (<strong>“สังเกตและชี้แนะให้ผู้ป่วยลงมือทำเอง แทนการเข้าไปทำให้โดยอัตโนมัติ”</strong>) เพื่อคืนสมรรถภาพสูงสุดก่อนส่งต่อ",
      notes:
        "กด Space / Clicker เพื่อสลับดูทั้ง 2 ภาพสำคัญของหัวข้อ 5.3.2: (Step 1: ภาพที่ 7) กรอบสากล NICE (2017) 4 รูปแบบบริการ (Crisis response ใน 2 ชม., Bed-based รับเตียงใน 2 วัน, Home-based/Transitional ลด Readmission 30 วันได้ 20–34%, และ Reablement พร้อม Positive risk-taking) คู่กับเกณฑ์ Service Plan IMC ของไทย: 4 โรคหลัก (Stroke, TBI, SCI, Hip fracture อายุ ≥50 ปี) ที่มี Barthel Index (BI) < 15 ติดตามจนครบ Golden Period 6 เดือน หรือจน BI = 20 (แบ่ง Intensive ≥3 ชม./วัน vs Non-intensive 1–2 ชม./วัน) และ (Step 2: ภาพที่ 8) พีระมิดฟื้นฟูสมรรถภาพ 5 ระดับของ WHO",
      maxSubSteps: 2,
      render: () => {
        const showPyramid = !isExportOrHandout() && state.subStep === 1;
        return `
          <div style="display:flex;flex-direction:column;gap:0.42cqw;height:100%;min-height:0">
            ${renderStepBarHtml(["① กรอบ IMC 4 รูปแบบ & เกณฑ์ไทย 6 เดือน (ภาพที่ 7)", "② พีระมิดบริการฟื้นฟู 5 ระดับของ WHO (ภาพที่ 8)"], state.subStep)}
            <div class="hs2-split-fig-xl" style="flex:1;min-height:0">
              ${
                showPyramid
                  ? figPlate(
                      "hs2-concise-fig08.jpg",
                      "WHO 5-Level Rehabilitation in Health Systems Pyramid",
                      "<strong>ภาพที่ 8</strong> กรอบการจัดบริการฟื้นฟูสมรรถภาพในระบบสุขภาพ 5 ระดับ (WHO SEARO, 2025; WHO, 2017)",
                      "WHO 5-LEVEL REHABILITATION PYRAMID"
                    )
                  : figPlate(
                      "hs2-concise-fig07.jpg",
                      "International Intermediate Care Framework and Thailand Service Plan IMC Criteria",
                      "<strong>ภาพที่ 7</strong> บริการระยะกลาง 4 รูปแบบ เส้นทาง Step-up/Step-down และเกณฑ์ Service Plan ไทย (NICE, 2017; สถาบันสิรินธรฯ, 2567)",
                      "IMC BRIDGE · STEP-DOWN & STEP-UP"
                    )
              }

              <div class="or-stack-col" data-fit-group="imc-cards">
                <div class="or-card is-teal-tint">
                  <span class="or-card-kicker">4 IMC MODALITIES (NICE, 2017) · รับส่งสองทาง</span>
                  <h3 class="or-card-title">Step-Down จาก รพ. &amp; Step-Up จากบ้าน</h3>
                  <p class="or-card-text"><strong>(1) Crisis response</strong> (เริ่มใน 2 ชม.) · <strong>(2) Bed-based IMC</strong> (รับเตียงใน 2 วัน) · <strong>(3) Home-based / Transitional care</strong> (ลด Readmission 30 วัน 20–34%) · และ <strong>(4) Reablement</strong></p>
                </div>
                <div class="or-card is-amber-tint">
                  <span class="or-card-kicker">HEART OF REABLEMENT · อย่าหวังดีด้วยการทำแทนหมด!</span>
                  <h3 class="or-card-title">“มือไขว้หลัง ชี้แนะให้ทำเองอย่างปลอดภัย”</h3>
                  <p class="or-card-text">เปิดโอกาสให้ผู้ป่วยฝึกทำกิจวัตรด้วยตนเองภายใต้การดูแลที่ปลอดภัย (<code>Positive risk-taking</code>) เพื่อฟื้นความมั่นใจและทักษะพึ่งตนเอง</p>
                </div>
                <div class="or-card is-navy-tint">
                  <span class="or-card-kicker">THAILAND SERVICE PLAN IMC · ระยะเวลาทอง 6 เดือน</span>
                  <h3 class="or-card-title">4 โรคหลัก · Barthel Index &lt; 15 &rarr; ติดตาม 6 เดือน</h3>
                  <p class="or-card-text"><strong>Stroke · TBI · SCI · กระดูกสะโพกหัก (&ge;50 ปี)</strong>: แบ่งเป็น <strong>Intensive</strong> (&ge;3 ชม./วัน) และ <strong>Non-intensive</strong> (1–2 ชม./วัน) — หากครบ 6 เดือนแล้วยังพึ่งพิงถาวรจึงส่งไม้ต่อสู่ <code>LTC</code></p>
                </div>
              </div>
            </div>
          </div>
        `;
      }
    },
    {
      id: "hs2-s20-ambulatory-ecology",
      num: "20",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MODEL 4A · AMBULATORY ECOLOGY",
      timeWindow: "09.15 – 09.17 น. (2 นาที)",
      kicker: "05.3.3 · AMBULATORY CARE DEFINITION & THE ECOLOGY OF MEDICAL CARE (1,000 PEOPLE / MONTH)",
      title: "รูปแบบที่ 4 (ก) · การดูแลผู้ป่วยนอกนิยามด้วยบริการไม่ค้างคืน และรองรับความเจ็บป่วยมากกว่าผู้ป่วยใน 27–30 เท่าในชีวิตจริง",
      keyMessageHtml:
        "<strong>Ambulatory Care &ne; Primary Care!</strong> คลินิกเฉพาะทางโรคหัวใจใน รพ.ศูนย์ จัดเป็น <code>Ambulatory Care</code> (เพราะไม่ค้างคืน) แต่ <strong>ไม่ใช่</strong> <code>Primary Care</code> — และหอผู้ป่วยโรงเรียนแพทย์เป็นเพียงเสี้ยวเล็กจิ๋วของความเจ็บป่วยในสังคม",
      notes:
        "ใช้ภาพคลาสสิก Ecology of Medical Care (White et al., 1961; Green et al., 2001) ในภาพที่ 9 เพื่อปรับมุมมองของนักศึกษาแพทย์ในโรงเรียนแพทย์: ในประชากร 1,000 คน/เดือน มีผู้เกิดอาการเจ็บป่วย 800 คน ไปรับบริการผู้ป่วยนอกที่คลินิกแพทย์ถึง 217 คน แผนก OPD รพ. 21 คน ห้องฉุกเฉิน 13 คน แต่นอน รพ.เฉียบพลันเพียง 8 คน และมานอนใน ‘โรงพยาบาลโรงเรียนแพทย์’ เพียง 0.7 คน! (ต่างกันกว่า 300 เท่า!) พร้อมย้ำข้อสังเกตเชิงบริบทว่าตัวเลขนี้เป็นข้อมูลสหรัฐฯ ส่วนในไทยสัดส่วนการใช้ OPD รพ.รัฐและ รพ.สต. จะสูงกว่ามากจากระบบ UHC",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig09.jpg",
            "The Ecology of Medical Care: Monthly Health Care Utilization per 1,000 Persons (Green et al., 2001)",
            "<strong>ภาพที่ 9</strong> สัดส่วนการเจ็บป่วยและการรับบริการในประชากร 1,000 คนต่อเดือน (White et al., 1961; Green et al., 2001)",
            "ECOLOGY OF MEDICAL CARE · 1,000 PERSONS / MONTH"
          )}

          <div class="or-stack-col" data-fit-group="amb-a">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">DEFINITION BY MODALITY (SHA 2011)</span>
              <h3 class="or-card-title">นิยามด้วย “การไม่รับค้างคืน (Non-Overnight)”</h3>
              <p class="or-card-text">ครอบคลุมทั้ง<strong>คลินิกผู้ป่วยนอกทั่วไป/เฉพาะทาง</strong> และ<strong>บริการดูแลกลางวัน (Day care / Day surgery)</strong> เช่น ฟอกเลือด เคมีบำบัด ส่องกล้อง และผ่าตัดวันเดียวกลับ</p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">PERSPECTIVE SHIFT · GREEN ET AL. (2001)</span>
              <h3 class="or-card-title">OPD มากกว่า IPD 27–30 เท่า · มากกว่าโรงเรียนแพทย์ &gt;300 เท่า</h3>
              <p class="or-card-text">ใน 1,000 คน/เดือน: มีอาการ <strong>800</strong> &rarr; พบแพทย์คลินิก <strong>217</strong> &rarr; นอน รพ. <strong>8</strong> &rarr; นอน รพ.โรงเรียนแพทย์เพียง <strong>0.7 คน!</strong> เตือนมิให้ยึดหอผู้ป่วยโรงเรียนแพทย์เป็นศูนย์กลางเดียวของระบบ</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">THAI UHC CONTEXT &amp; OOP SHARE</span>
              <h3 class="or-card-title">ด่านหน้าที่กำหนดภาระค่าใช้จ่ายของครัวเรือน</h3>
              <p class="or-card-text">ในประเทศกำลังพัฒนา บริการผู้ป่วยนอกคิดเป็น <strong>60–90% ของเงินควักกระเป๋า (OOP)</strong> <em>(Berman, 2000)</em> ส่วนไทยมีสัดส่วนรับบริการที่ รพ.สต. และ OPD รพ.รัฐสูงกว่าสหรัฐฯ จากหลักประกันสุขภาพถ้วนหน้า</p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s21-ambulatory-ods-newnormal",
      num: "21",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MODEL 4B · ODS & NEW NORMAL OPD",
      timeWindow: "09.17 – 09.19 น. (2 นาที)",
      kicker: "05.3.3 · MACRO/MICRO OPD REFORM, SELF-CONTAINED ONE DAY SURGERY (ODS) & NEW NORMAL OPD",
      title: "รูปแบบที่ 4 (ข) · ลดความแออัดผู้ป่วยนอกด้วยการปฏิรูปมหภาค–จุลภาค หน่วยผ่าตัดวันเดียวกลับ (ODS 3 มิติ) และ New Normal OPD",
      keyMessageHtml:
        "การลดคิวหน้าห้องตรวจโรงพยาบาลใหญ่ไม่อาจแก้ด้วยการจัดคิวภายใน (<code>Micro</code>) เพียงอย่างเดียว แต่ต้อง <strong>ยกระดับความพร้อมยาและแล็บของหน่วยปฐมภูมิใกล้บ้าน (<code>Macro</code>)</strong> เพื่อลดการข้ามระดับบริการ (<em>Bypassing</em>)",
      notes:
        "อธิบายภาพที่ 10 ครบ 3 มิติของการจัดระบบบริการผู้ป่วยนอกสมัยใหม่: (1) Berman (2000): ปรับระดับจุลภาค (Skill-mix ทีมสหวิชาชีพและระบบนัดหมาย) คู่กับระดับมหภาค (เสริมความพร้อมยา แล็บ และความเชื่อมั่นของ รพ.สต./ปฐมภูมิ เพื่อลดต้นทุนแฝงการเดินทางและลด Bypassing), (2) Castoro et al. (2007) & กรมการแพทย์ (2566): ขยาย One Day Surgery (ODS & MIS) โดย WHO แนะนำรูปแบบ ‘หน่วยแยกสัดส่วนเฉพาะใน รพ. (Self-contained unit)’ มากที่สุดเพื่อไม่ให้เคสฉุกเฉินเบียดคิวผ่าตัด พร้อมคัดกรองผู้ป่วยครบ 3 มิติ (คลินิก · ศัลยกรรม · สังคม), และ (3) New Normal OPD แยกเจาะเลือดใกล้บ้าน Telemedicine และรับยาร้านยาชุมชนอบอุ่น",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig10.jpg",
            "Macro and Micro Ambulatory Organization, One Day Surgery (ODS), and New Normal OPD",
            "<strong>ภาพที่ 10</strong> การจัดองค์กรผู้ป่วยนอกมหภาค–จุลภาค หน่วย ODS แยกสัดส่วน และบริการวิถีใหม่ (Berman, 2000; Castoro et al., 2007; กรมการแพทย์, 2566)",
            "MACRO/MICRO OPD · ODS · TELEMEDICINE"
          )}

          <div class="or-stack-col" data-fit-group="amb-b">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">1 · MACRO + MICRO DECONGESTION (BERMAN, 2000)</span>
              <h3 class="or-card-title">แก้ทั้งในหน่วยบริการและโครงสร้างเครือข่าย</h3>
              <p class="or-card-text"><strong>จุลภาค:</strong> กระจายบทบาททีมสหวิชาชีพและจัดระบบนัดเหลื่อมเวลา · <strong>มหภาค:</strong> ยกระดับรายการยาและแล็บของปฐมภูมิใกล้บ้านเพื่อลดการข้ามด่าน (<code>Bypassing</code>)</p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">2 · ONE DAY SURGERY (ODS) · เกณฑ์คัดเลือกครบ 3 มิติ</span>
              <h3 class="or-card-title">หน่วยแยกสัดส่วนเฉพาะ (Self-Contained Unit)</h3>
              <p class="or-card-text">ป้องกันเคสฉุกเฉินเบียดคิว คัดผู้ป่วยครบ 3 มิติ: <strong>(1) คลินิก</strong> (โรคคงที่) · <strong>(2) ศัลยกรรม</strong> (แผลเล็ก คุมปวดยากินได้ เช่น ต้อกระจก ไส้เลื่อน นิ่วถุงน้ำดีส่องกล้อง) · <strong>(3) สังคม</strong> (มีผู้ใหญ่ดูแล 24 ชม. แรก เดินทาง &le;1 ชม. มีโทรศัพท์)</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">3 · NEW NORMAL OPD · แยกส่วนบริการให้ใกล้บ้าน</span>
              <h3 class="or-card-title">เจาะเลือดใกล้บ้าน &rarr; Telemedicine &rarr; รับยาใกล้บ้าน</h3>
              <p class="or-card-text">ผู้ป่วยไม่ต้องเสียค่าเดินทางและขาดงานเต็มวันเพื่อมาฟังผลเลือดและรับยาเดิมซ้ำที่โรงพยาบาลใหญ่</p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s22-chronic-care-models",
      num: "22",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MODEL 5 · CHRONIC CARE",
      timeWindow: "09.19 – 09.21 น. (2 นาที)",
      kicker: "05.3.4 · CHRONIC CARE EVOLUTION · PATIENT AS “AIRPLANE PILOT” (CCM → EXPANDED CCM → WHO ICCC)",
      title: "รูปแบบที่ 5 · การดูแลโรคเรื้อรังเปลี่ยนระบบตั้งรับเป็นเชิงรุก หนุนผู้ป่วยเป็น “นักบิน” เชื่อมคลินิก ชุมชน และนโยบายมหภาค",
      keyMessageHtml:
        "ผู้ป่วยโรคเรื้อรังอยู่กับแพทย์ในห้องตรวจเพียงไม่กี่ชั่วโมงต่อปี แต่อยู่บริหารโรคด้วยตนเองทุกวันเสมือน <strong>“นักบิน” (Airplane Pilot)</strong> — ทีมสุขภาพจึงต้องเปลี่ยนจากระบบตั้งรับรอโรคกำเริบเป็น <strong>หุ้นส่วนเชิงรุก (Proactive Partnership)</strong>",
      notes:
        "เชื่อมภาพที่ 11 เข้ากับ Table Spec ข้อที่ 6 (hs2-spec-6): ไล่วิวัฒนาการทั้ง 3 กรอบ: (Panel A: Wagner's CCM, 1998/2001) จัดระบบคลินิก 6 องค์ประกอบ (Self-management support แบบตั้งเป้าร่วมกัน ไม่ใช่บ่นสอนทางเดียว, Delivery system design, Decision support, Clinical information/Disease registry + Community & Health system) สร้าง Productive interactions ระหว่าง Informed activated patient กับ Prepared proactive team; (Panel B: Expanded CCM, Barr et al., 2003) เปลี่ยนเส้นกั้นคลินิก–ชุมชนเป็น ‘เส้นประสองทาง’ บูรณาการ Ottawa Charter จัดการ SDH; และ (Panel C: WHO ICCC, 2002) สำหรับบริบทโลกกำลังพัฒนา ยกระดับสู่ ‘ไตรภาคีแห่งการดูแล (ผู้ป่วย/ครอบครัว + ทีมสุขภาพ + ชุมชน)’ ภายใต้นโยบายมหภาค 6 ด้าน",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig11.jpg",
            "Evolution of Chronic Care Frameworks: CCM, Expanded CCM, and WHO ICCC",
            "<strong>ภาพที่ 11</strong> Panel A: ต้นแบบ CCM (Wagner, 1998) · Panel B: Expanded CCM (Barr et al., 2003) · Panel C: WHO ICCC (WHO, 2002)",
            "CCM → EXPANDED CCM → WHO ICCC"
          )}

          <div class="or-stack-col" data-fit-group="chr-cards">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">A · WAGNER’S CCM · ผู้ป่วยเป็น “นักบิน” + ทีมเชิงรุก</span>
              <h3 class="or-card-title">6 องค์ประกอบสร้างปฏิสัมพันธ์แบบหุ้นส่วน</h3>
              <p class="or-card-text">ใช้<strong>ทะเบียนผู้ป่วย (Disease Registry)</strong> ติดตามเชิงรุก แนวทางตัดสินใจ และ<strong>การสนับสนุนการจัดการตนเอง</strong>แบบร่วมตั้งเป้าหมาย (ลด HbA1c และลดวันนอนภาวะหัวใจล้มเหลวได้ 35%)</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">B · EXPANDED CCM · เปิดเส้นประเชื่อมกฎบัตรออตตาวา</span>
              <h3 class="or-card-title">ทะลุกำแพงคลินิกสู่การจัดการ SDH ระดับประชากร</h3>
              <p class="or-card-text">เปลี่ยนเส้นแบ่งระหว่างระบบบริการกับชุมชนเป็น<strong>เส้นประที่เชื่อมถึงกันสองทาง</strong> ผสานนโยบายสาธารณะ สิ่งแวดล้อมที่เอื้อ และพลังชุมชน <em>(Barr et al., 2003)</em></p>
            </div>
            <div class="or-card is-amber-tint">
              <span class="or-card-kicker">C · WHO ICCC (2002) · ไตรภาคี 3 ระดับสำหรับบริบทไทย/โลก</span>
              <h3 class="or-card-title">ระดับจุลภาค (ไตรภาคี) · เมโซ · นโยบายมหภาค 6 ด้าน</h3>
              <p class="or-card-text">ยึด<strong>ผู้ป่วยและครอบครัว + ทีมสุขภาพ + ชุมชน (เช่น อสม./โรงเรียนเบาหวาน)</strong> เป็นหุ้นส่วนเท่าเทียม ภายใต้การคลังถ้วนหน้าและกฎหมายควบคุมปัจจัยเสี่ยง</p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s23-long-term-care",
      num: "23",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MODEL 6 · LONG-TERM CARE",
      timeWindow: "09.21 – 09.23 น. (2 นาที)",
      kicker: "05.3.5 · LONG-TERM CARE (LTC), INTRINSIC CAPACITY VS. FUNCTIONAL ABILITY & AGEING IN THE RIGHT PLACE",
      title: "รูปแบบที่ 6 · การดูแลระยะยาว (LTC) ชดเชยศักยภาพที่ลดลงเพื่อคงความสามารถดำเนินชีวิต เสริมพลังไม่ทำแทน และเลือกที่อยู่ที่เหมาะสม",
      keyMessageHtml:
        "ราว <strong>2 ใน 3 ของผู้สูงอายุ</strong> ต้องพึ่งพาการดูแลระยะยาวอย่างน้อยช่วงหนึ่งของชีวิต — เป้าหมายคือใช้สิ่งแวดล้อม กายอุปกรณ์ และผู้ดูแลชดเชย <code>Intrinsic Capacity</code> ที่ลดลง เพื่อรักษาระดับ <strong><code>Functional Ability</code> และศักดิ์ศรีความเป็นมนุษย์</strong>",
      notes:
        "อธิบายภาพที่ 12 (WHO, 2015; Beard et al., 2016; WHO, 2021) ย้ำ 3 แนวคิดสำคัญที่นักศึกษามักสับสน: (1) Intrinsic Capacity (ความสามารถทางกายและใจในตัวบุคคล) vs Functional Ability (สิ่งที่ทำได้จริงเมื่อรวมแรงหนุนจากกายอุปกรณ์ บ้านที่ปลอดภัย และผู้ดูแล — เส้นสีฟ้าในกราฟจึงอยู่สูงกว่าเส้นความเสื่อมทางกาย!), (2) ห้ามทำแทนผู้สูงอายุทุกอย่างในสิ่งที่ยังทำไหว เพราะยิ่งเร่งภาวะพึ่งพิง, และ (3) Ageing in place (สูงวัยในบ้านเดิม) vs Ageing in the right place (สิทธิร่วมเลือกสถานที่อยู่ทั้งบ้านหรือสถานดูแลระยะยาวที่ปลอดภัยและสมศักดิ์ศรีที่สุด เมื่ออยู่บ้านแล้วโดดเดี่ยวหรือผู้ดูแลรับภาระไม่ไหว — โดยหญิงแบกรับชั่วโมงดูแลไร้ค่าจ้างถึง 76.2% ของโลก จึงต้องมี Respite care พักผู้ดูแล)",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig12.jpg",
            "WHO Healthy Ageing Trajectory, ICOPE Care Continuum, and 6-Element Integrated LTC System",
            "<strong>ภาพที่ 12</strong> กรอบการสูงวัยอย่างมีสุขภาวะ (Beard et al., 2016) ชุดบริการ ICOPE และระบบ LTC 6 องค์ประกอบบนฐานปฐมภูมิ (WHO, 2021)",
            "WHO HEALTHY AGEING & INTEGRATED LTC"
          )}

          <div class="or-stack-col" data-fit-group="ltc-cards">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">1 · INTRINSIC CAPACITY VS. FUNCTIONAL ABILITY</span>
              <h3 class="or-card-title">ชดเชยความเสื่อมตั้งแต่เริ่มถดถอย (ICOPE)</h3>
              <p class="or-card-text">เริ่มดูแลตั้งแต่ช่วงความสามารถเริ่มลดลง (<code>Declining capacity</code>) ไม่รอจนติดเตียง ใช้กายอุปกรณ์ ปรับบ้าน และทีมชุมชนยกเส้น <strong>Functional Ability 5 มิติ</strong> ให้สูงกว่าความเสื่อมทางกาย</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">2 · EMPOWERMENT &amp; AGEING IN THE RIGHT PLACE</span>
              <h3 class="or-card-title">เสริมพลังไม่ทำแทนทั้งหมด &amp; สิทธิเลือกที่อยู่</h3>
              <p class="or-card-text">หนุนให้ผู้สูงอายุทำสิ่งที่ยังไหวด้วยตนเอง และเคารพสิทธิร่วมเลือกทั้งบ้านเดิม (<code>Ageing in place</code>) หรือสถานดูแลที่เหมาะสมปลอดภัยที่สุด (<code>Ageing in the right place</code>)</p>
            </div>
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">3 · CARERS + CARE WORKERS &amp; RESPITE CARE</span>
              <h3 class="or-card-title">ดูแลผู้ดูแลนอกระบบ &amp; ลดความเหลื่อมล้ำทางเพศ</h3>
              <p class="or-card-text">ผสานผู้ดูแลครอบครัว/อสม. เข้ากับ <code>Care Manager / Caregiver</code> พร้อมบริการ<strong>พักผู้ดูแล (Respite care)</strong> เพราะผู้หญิงแบกรับชั่วโมงดูแลไร้ค่าจ้างถึง <strong>76.2%</strong> ทั่วโลก <em>(WHO, 2021)</em></p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s24-palliative-care",
      num: "24",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MODEL 7 · PALLIATIVE CARE",
      timeWindow: "09.23 – 09.25 น. (2 นาที)",
      kicker: "05.3.6 · EARLY PALLIATIVE CARE across 3 TRAJECTORIES, PRIMARY INTEGRATION & SECTION 12 LIVING WILL",
      title: "รูปแบบที่ 7 · การดูแลแบบประคับประคองบรรเทาความทุกข์ทรมาน 4 มิติตั้งแต่วันวินิจฉัยในทุกเส้นทางโรค เชื่อมปฐมภูมิและมาตรา 12",
      keyMessageHtml:
        "เลิกเข้าใจผิดว่าต้องรอระยะสุดท้าย 6 เดือน! การเริ่มดูแลตาม <strong>ความทุกข์ทรมานรุนแรง 4 มิติ (SHS)</strong> ควบคู่การรักษาหลักตั้งแต่วันวินิจฉัย ช่วย <strong>เพิ่มคุณภาพชีวิต ลดซึมเศร้า และยืดอายุรอดชีวิตอย่างมีนัยสำคัญ</strong> <em>(Temel et al., 2010: 11.6 vs. 8.9 เดือน)</em>",
      notes:
        "กด Space / Clicker สลับดูภาพที่ 13 และภาพที่ 14: (Step 1: ภาพที่ 13) แนวทางใหม่เริ่มตั้งแต่วันวินิจฉัย (ปิดช่องว่าง Missed opportunities) พิสูจน์ด้วย RCT ของ Temel et al. (2010) ใน NEJM (มะเร็งปอดแพร่กระจาย รอดชีวิต 11.6 vs 8.9 เดือน!) และชี้เส้นทางการเสื่อมถอย 3 รูปแบบ (Lynn & Adamson, 2003; Murray et al., 2005): (1) มะเร็ง ทรุดเร็วช่วงท้าย, (2) อวัยวะล้มเหลวเรื้อรัง เช่น HF/COPD กำเริบขึ้นลงพยากรณ์ยากว่าวิกฤตครั้งไหนคือครั้งสุดท้าย, (3) สมองเสื่อม/เปราะบาง เสื่อมช้า ๆ ยาวนาน — จึงต้องใช้ความทุกข์ทรมาน (Needs-based SHS) เป็นตัวตั้ง! (Step 2: ภาพที่ 14) บูรณาการ 2 ระดับ (Primary Palliative Care + ยามอร์ฟีนชุดจำเป็น เชื่อม Specialist ผ่านศูนย์ COC) คู่กับการทำ ACP และ Living Will ตามมาตรา 12 พ.ร.บ. สุขภาพแห่งชาติ พ.ศ. 2550",
      maxSubSteps: 2,
      render: () => {
        const showThaiNet = !isExportOrHandout() && state.subStep === 1;
        return `
          <div style="display:flex;flex-direction:column;gap:0.42cqw;height:100%;min-height:0">
            ${renderStepBarHtml(["① เริ่มตั้งแต่วันวินิจฉัย & เส้นทางโรค 3 รูปแบบ (ภาพที่ 13)", "② บูรณาการปฐมภูมิ ยามอร์ฟีน & มาตรา 12 ในไทย (ภาพที่ 14)"], state.subStep)}
            <div class="hs2-split-fig-xl" style="flex:1;min-height:0">
              ${
                showThaiNet
                  ? figPlate(
                      "hs2-concise-fig14.jpg",
                      "WHO Integration of Palliative Care into Primary Health Care and Thailand Section 12 Network",
                      "<strong>ภาพที่ 14</strong> การประเมิน SHS 4 มิติ บริการ 2 ระดับ ชุดยามอร์ฟีน และการวางแผนล่วงหน้าตามมาตรา 12 เชื่อมศูนย์ COC (WHO, 2018b; กรมการแพทย์, 2568)",
                      "PRIMARY PALLIATIVE CARE & SEC. 12 ACP"
                    )
                  : figPlate(
                      "hs2-concise-fig13.jpg",
                      "Evolution to Early Palliative Care and Three Illness Trajectories",
                      "<strong>ภาพที่ 13</strong> แนวทางคุณภาพชีวิตตั้งแต่วันวินิจฉัย (Temel et al., 2010) และเส้นทางโรค 3 รูปแบบ (Murray et al., 2005)",
                      "EARLY INTEGRATION & 3 ILLNESS TRAJECTORIES"
                    )
              }

              <div class="or-stack-col" data-fit-group="pal-cards">
                <div class="or-card is-rose-tint">
                  <span class="or-card-kicker">1 · NEEDS-BASED TRIGGER · 3 เส้นทางการดำเนินโรค</span>
                  <h3 class="or-card-title">ใช้ความทุกข์ทรมาน 4 มิติ (SHS) แทนการรอ 6 เดือน</h3>
                  <p class="or-card-text">เพราะภาวะ<strong>หัวใจล้มเหลว/COPD</strong> (กำเริบสลับไปมา) และ<strong>สมองเสื่อม/เปราะบาง</strong> พยากรณ์เวลาเสียชีวิตได้ยากกว่ามะเร็ง จึงต้องเริ่มบรรเทากาย–จิต–สังคม–จิตวิญญาณทันทีที่มีความต้องการ</p>
                </div>
                <div class="or-card is-navy-tint">
                  <span class="or-card-kicker">2 · TWO-TIER DELIVERY &amp; MORPHINE ACCESS</span>
                  <h3 class="or-card-title">ปฐมภูมิจัดการอาการพื้นฐาน เชื่อมทีมเฉพาะทาง</h3>
                  <p class="or-card-text">ทีมหมอครอบครัวและเจ้าของไข้ดูแลปวด/อาการด้วยชุดจำเป็นของ WHO (หัวใจคือ <strong>มอร์ฟีนชนิดกินและฉีด</strong>) ประสานศูนย์ <code>COC</code> และปรึกษาทีมเฉพาะทางเมื่ออาการซับซ้อน</p>
                </div>
                <div class="or-card is-teal-tint">
                  <span class="or-card-kicker">3 · ACP &amp; LIVING WILL · พ.ร.บ. สุขภาพแห่งชาติฯ มาตรา 12</span>
                  <h3 class="or-card-title">วางแผนการดูแลล่วงหน้าและหนังสือแสดงเจตนา</h3>
                  <p class="or-card-text">สื่อสารเป้าหมายการรักษาและขอบเขตพยุงชีพล่วงหน้า (<code>ACP</code>) โดย<strong>มาตรา 12</strong> รับรองสิทธิปฏิเสธหัตถการที่เป็นไปเพียงเพื่อยืดการตาย และคุ้มครองบุคลากรที่ปฏิบัติตามโดยสุจริต</p>
                </div>
              </div>
            </div>
          </div>
        `;
      }
    },
    {
      id: "hs2-s25-master-6w-matrix",
      num: "25",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · MASTER 6W SYNTHESIS MATRIX",
      timeWindow: "09.25 – 09.26 น. (1 นาที)",
      kicker: "05.3.7 · PRIMARY CARE COORDINATION BASE + 7 MODELS OF CARE COMPARISON BY 6W",
      title: "ตารางสังเคราะห์ฐานรากการดูแลปฐมภูมิคู่กับรูปแบบการดูแลทั้ง 7 รูปแบบตามกรอบ 6W และจุดตัด 4 คู่ที่มักสับสน",
      keyMessageHtml:
        "จำจุดตัด <strong>4 คู่ที่มักสับสน</strong>: (1) <code>ฉุกเฉิน vs เฉียบพลัน</code> (นาทีถึง ER vs วันใน Ward) · (2) <code>IMC vs LTC</code> (ฟื้นคืนใน 6 เดือน vs ชดเชยต่อเนื่อง) · (3) <code>เรื้อรัง vs LTC</code> (นักบินคุมโรค vs ช่วยเหลือ ADL) · (4) <code>ผู้ป่วยนอก vs ปฐมภูมิ</code> (ไม่ค้างคืน vs หน้าที่ 4Cs)",
      notes:
        "ตาราง Rapid Synthesis หน้าเดียวที่สรุปครบทั้งฐานราก Primary Care (แถวสีฟ้าด้านบน) และ 7 Models of Care เรียงตามกรอบ Function (WHO & WHY) -> Structure (WHEN, WHAT/WHICH/WHERE) พร้อมคอลัมน์จุดตัดแยกความต่าง เพื่อให้นักศึกษาใช้เป็นแผนที่ความคิดก่อนเข้าห้องอภิปรายกลุ่มย่อยในอีก 15 นาทีข้างหน้า และใช้ทบทวนสอบปลายภาค",
      render: () => `
        <div class="or-table-wrap is-hs2-6w-matrix" data-fit-table="1">
          <table class="or-table">
            <colgroup>
              <col style="width:17%" />
              <col style="width:24%" />
              <col style="width:15%" />
              <col style="width:23%" />
              <col style="width:21%" />
            </colgroup>
            <thead>
              <tr>
                <th>รูปแบบการดูแล</th>
                <th>WHO &amp; WHY (Function)</th>
                <th>WHEN (กรอบเวลา)</th>
                <th>WHAT · WHICH · WHERE (Structure)</th>
                <th>จุดตัดสำคัญที่แยกจากคู่ใกล้เคียง</th>
              </tr>
            </thead>
            <tbody>
              <tr class="is-pc-hub-row">
                <td><strong>★ ฐานราก: การดูแลปฐมภูมิ (Primary Care Hub)</strong></td>
                <td>ประชากรทุกคนในพื้นที่ (~10,000 คน/ทีม PCC) · ดูแลองค์รวม 5 บริการและนำทางทั้งระบบ</td>
                <td>ตั้งแต่เกิดและ<strong>ต่อเนื่องตลอดช่วงชีวิต</strong></td>
                <td>ส่งเสริม ป้องกัน รักษา ฟื้นฟู ประคับประคองพื้นฐาน · ทีมหมอครอบครัว รพ.สต. อสม. · ชุมชน/บ้าน</td>
                <td>นิยามด้วย <strong>หน้าที่ 4Cs</strong> (ต่างจาก Ambulatory ที่ดูแค่ไม่ค้างคืน)</td>
              </tr>
              <tr>
                <td><strong>1. ฉุกเฉิน (Emergency)</strong></td>
                <td>ภาวะคุกคามชีวิต/อวัยวะเฉียบพลัน · กู้ชีพทันทีโดยไม่ติดเงื่อนไขสิทธิ</td>
                <td><strong>วินาทีถึงนาที</strong> (<em>Golden hour</em>)</td>
                <td>CPR/ALS คัดแยก ส่งต่อ · ผู้พบเหตุ ศูนย์ <code>1669</code> FR/BLS/ILS/ALS · จุดเกิดเหตุ–รถพยาบาล–ER</td>
                <td>วัดเป็นนาทีตั้งแต่จุดเกิดเหตุถึง ER (ต่างจาก Acute ที่นอน Ward)</td>
              </tr>
              <tr>
                <td><strong>2. เฉียบพลัน (Acute)</strong></td>
                <td>โรครุนแรง/กำเริบ หรือละเลยตนเองรุนแรง · ทำให้คงที่และจบรอบวิกฤต</td>
                <td><strong>ชั่วโมงถึงวัน</strong> (ตลอดรอบ Admit)</td>
                <td>ผ่าตัด ยา IV เฝ้าระวัง 24 ชม. · ทีมแพทย์/พยาบาลผู้ป่วยใน · Ward สามัญ / ICU / OR</td>
                <td>ดูความเสี่ยงและขีดความสามารถบ้าน ไม่ดูแค่ Vital signs ปกติ</td>
              </tr>
              <tr>
                <td><strong>3. ระยะกลาง (IMC)</strong></td>
                <td>พ้นวิกฤตแต่บกพร่อง ADL มีศักยภาพฟื้นตัว (ไทย: 4 โรคหลัก <code>BI &lt; 15</code>)</td>
                <td>กรอบจำกัด (สากล 1–6 สัปดาห์; ไทย <strong>6 เดือน</strong>)</td>
                <td>4 รูปแบบ + <strong>Reablement</strong> ชี้แนะให้ทำเอง · ทีมเวชศาสตร์ฟื้นฟู+ปฐมภูมิ · IMC ward/บ้าน</td>
                <td>สะพานเชื่อม Step-down/Step-up เพื่อคืนสมรรถภาพก่อนส่ง LTC</td>
              </tr>
              <tr>
                <td><strong>4. ผู้ป่วยนอก (Ambulatory)</strong></td>
                <td>ผู้ป่วยไป–กลับได้ โรคทั่วไป/เรื้อรังคงที่ และผู้เข้าเกณฑ์ผ่าตัด ODS 3 มิติ</td>
                <td>ตามนัดหมาย หรือ Walk-in (ไม่ค้างคืน)</td>
                <td>OPD ทั่วไป/เฉพาะทาง หน่วย <code>ODS</code> แยกสัดส่วน <code>New Normal OPD</code> · คลินิก/รพ./ร้านยาอบอุ่น</td>
                <td>นิยามด้วย <strong>ไม่ค้างคืน</strong> (มากกว่า IPD 27–30 เท่า)</td>
              </tr>
              <tr>
                <td><strong>5. เรื้อรัง (Chronic)</strong></td>
                <td>ผู้มีภาวะเรื้อรังทุกสาเหตุ (NCDs, HIV, จิตเวช) · คุมโรคและลดแทรกซ้อน</td>
                <td>ต่อเนื่องหลายปี · <strong>วางแผนเชิงรุก</strong></td>
                <td>หนุนผู้ป่วยเป็น “นักบิน” ทะเบียนโรค (Registry) · <strong>ไตรภาคี</strong> (ผู้ป่วย+ทีม+ชุมชน) · คลินิก/ชุมชน</td>
                <td>เปลี่ยนตั้งรับเป็นหุ้นส่วนเชิงรุก (CCM &rarr; Expanded &rarr; ICCC)</td>
              </tr>
              <tr>
                <td><strong>6. ระยะยาว (LTC)</strong></td>
                <td>ผู้สูญเสียศักยภาพในตัวบุคคลต่อเนื่อง (~2/3 ผู้สูงอายุ) · คง Functional ability</td>
                <td>ตั้งแต่ความสามารถเริ่มลดลง ต่อเนื่องยาวนาน</td>
                <td>ช่วย ADL เสริมพลังไม่ทำแทน ชุด <code>ICOPE</code> กายอุปกรณ์ พักผู้ดูแล · Carers + Care workers · บ้าน/สถานดูแล</td>
                <td>ชดเชยความเสื่อมและเลือก <em>Ageing in the right place</em></td>
              </tr>
              <tr>
                <td><strong>7. ประคับประคอง (Palliative)</strong></td>
                <td>โรคคุกคามชีวิตทั้ง 3 เส้นทางโรคและครอบครัว · บรรเทาทุกข์ 4 มิติ (<code>SHS</code>)</td>
                <td><strong>ตั้งแต่วันวินิจฉัย</strong> คู่การรักษาหลักถึงหลังสูญเสีย</td>
                <td>จัดการปวดด้วย<strong>มอร์ฟีน</strong> <code>ACP</code> &amp; <strong>มาตรา 12</strong> · ปฐมภูมิเชื่อมเฉพาะทางผ่าน <code>COC</code> · บ้าน/รพ./โฮสปิซ</td>
                <td>เริ่มตามความทุกข์ (ไม่รอ 6 เดือน) เพิ่มทั้ง QoL และอายุรอดชีวิต</td>
              </tr>
            </tbody>
          </table>
        </div>
      `
    },
    {
      id: "hs2-s26-care-model-contrasts",
      num: "26",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · CONTRASTING MODELS FRAMEWORK (CASE 2 & 3)",
      timeWindow: "09.26 – 09.28 น. (2 นาที)",
      kicker: "05.3.7 · ESSENTIAL ANALYTICAL MATRICES FOR TABLE SPEC 5–6 & CASE DISCUSSION 2–3",
      title: "กรอบวิเคราะห์เปรียบเทียบรูปแบบการดูแลคู่สำคัญ: (ก) เฉียบพลัน vs เรื้อรัง/ฟื้นฟู และ (ข) ระยะยาว vs ประคับประคอง",
      keyMessageHtml:
        "การออกแบบบริการตามกรอบ <strong>6W (WHAT · WHY · HOW)</strong> ต้องให้ <strong>สภาวะบ่งชี้ · หลักการ · กระบวนการ · สถานที่/ส่งต่อ · บทบาททีม–ผู้ป่วย–ผู้ดูแล · และตัวชี้วัดผลลัพธ์</strong> สอดรับกันเป็นเนื้อเดียว",
      notes:
        "สไลด์ Essential Framework สำคัญมากสำหรับเชื่อมเข้าสู่ Table Spec ข้อ 5–6 และ Case Discussion กรณีที่ 2 (Acute Care vs Chronic/Ambulatory & Rehab Care) และกรณีที่ 3 (Long-Term Care vs Early Integrated Palliative Care): ชี้ให้เห็นความแตกต่างอย่างเป็นระบบในทุกแถว โดยเฉพาะข้อระวังว่า (1) Severe self-neglect / ความเสี่ยงอันตราย แม้สัญญาณชีพแรกรับปกติ ต้อง Admit เข้า Acute Care, (2) โรคเรื้อรังใช้ทีมสหวิชาชีพทำงานแบบ Partnership ตาม Wagner's CCM, และ (3) Palliative Care เริ่มตั้งแต่วันวินิจฉัยโรคร้ายแรงควบคู่การรักษาหลัก ไม่ต้องรอหยุดยาเคมีบำบัดหรือรอระยะสุดท้าย",
      render: () => `
        <div class="st1-full-grid-2">
          <div class="or-table-wrap is-hs2-6w-matrix" data-fit-table="1">
            <table class="or-table">
              <thead>
                <tr>
                  <th style="width:24%">มิติ 6W (Case 2)</th>
                  <th style="width:38%">Acute Care (ผู้ป่วยในเฉียบพลัน)</th>
                  <th style="width:38%">Chronic &amp; Rehab Care (ผู้ป่วยนอก/ชุมชน)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>สภาวะบ่งชี้ (WHY)</strong></td>
                  <td>โรคกำเริบเฉียบพลัน เสี่ยงอันตราย หรือ<strong>ละเลยตนเองรุนแรง (แม้ Vital signs ปกติ)</strong></td>
                  <td>อาการคงที่ ปลอดภัยในชุมชน ต้องการคุมโรคระยะยาวและฟื้นฟูสมรรถภาพ</td>
                </tr>
                <tr>
                  <td><strong>หลักการสำคัญ</strong></td>
                  <td>ทำให้สัญญาณชีพและรอบโรคที่กำเริบกลับมาสงบปลอดภัย (<code>Stabilization</code>)</td>
                  <td>เสริมพลังให้ผู้ป่วยและครอบครัวจัดการตนเองได้ระยะยาว (<code>Empowerment</code>)</td>
                </tr>
                <tr>
                  <td><strong>กระบวนการ (WHAT)</strong></td>
                  <td>วินิจฉัยจำเพาะ ปรับยาเร่งด่วน หัตถการ และเฝ้าระวังใกล้ชิดตลอด 24 ชม.</td>
                  <td>ติดตามต่อเนื่อง ป้องกันกลับเป็นซ้ำ ฟื้นฟูกาย จิตสังคม และอาชีพ</td>
                </tr>
                <tr>
                  <td><strong>สถานที่ &amp; ส่งต่อ (WHERE)</strong></td>
                  <td>หอผู้ป่วยในโรงพยาบาล (Ward / ICU) เมื่อสงบจึงวางแผนจำหน่ายเชื่อมปฐมภูมิ</td>
                  <td>คลินิกผู้ป่วยนอก ปฐมภูมิ บ้าน และชุมชน เชื่อมด้วย<strong>ระบบส่งต่อสองทาง</strong></td>
                </tr>
                <tr>
                  <td><strong>บทบาททีม–ผู้ป่วย (WHICH)</strong></td>
                  <td>แพทย์และทีมหอผู้ป่วยในเป็นผู้กำกับดูแลหลักอย่างใกล้ชิด</td>
                  <td>ทีมสหวิชาชีพเชิงรุกทำงานแบบ<strong>หุ้นส่วน (Partnership)</strong> ตาม <code>Wagner's CCM</code></td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="or-table-wrap is-hs2-6w-matrix" data-fit-table="1">
            <table class="or-table">
              <thead>
                <tr>
                  <th style="width:24%">มิติวิเคราะห์ (Case 3)</th>
                  <th style="width:38%">Long-Term Care (การดูแลระยะยาว)</th>
                  <th style="width:38%">Early Integrated Palliative Care</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>เกณฑ์ &amp; จุดเริ่ม (WHEN)</strong></td>
                  <td>สูญเสีย <code>Intrinsic capacity</code> / พึ่งพิง ADL ต่อเนื่องหลังพ้นระยะฟื้นฟู</td>
                  <td>โรคคุกคามชีวิตที่มีทุกข์ <code>SHS</code> <strong>เริ่มตั้งแต่วินิจฉัย (ไม่รอระยะท้าย/ไม่รอหยุดเคมี)</strong></td>
                </tr>
                <tr>
                  <td><strong>เป้าหมาย &amp; บูรณาการ</strong></td>
                  <td>ชดเชยความเสื่อม คง <code>Functional ability</code> &amp; <em>Ageing in the right place</em></td>
                  <td>บรรเทาทุกข์ 4 มิติและเพิ่มคุณภาพชีวิต <strong>บูรณาการคู่กับการรักษาโรคหลัก</strong></td>
                </tr>
                <tr>
                  <td><strong>การวางแผน &amp; ผู้ดูแล</strong></td>
                  <td>แผนดูแลร่วม เสริมพลังไม่ทำแทน + หนุนผู้ดูแลครอบครัว (<code>Carers</code>) ลดล้า</td>
                  <td><strong>วางแผนดูแลล่วงหน้า (<code>ACP</code>)</strong> สำรวจค่านิยม และหนังสือแสดงเจตนา <code>ม.12</code></td>
                </tr>
                <tr>
                  <td><strong>สถานที่ &amp; เครือข่าย</strong></td>
                  <td>บ้าน ชุมชน ศูนย์ดูแลกลางวัน และสถานดูแลระยะยาว โดยมีปฐมภูมิประสาน</td>
                  <td>คลินิกคู่ขนาน หอผู้ป่วย บ้าน และโฮสปิซ เชื่อมปฐมภูมิ–เฉพาะทางไร้รอยต่อ</td>
                </tr>
                <tr>
                  <td><strong>ตัวชี้วัดความสำเร็จ</strong></td>
                  <td>ความสามารถทำกิจวัตร ความปลอดภัย (ลดหกล้ม/แผลกดทับ) และภาระผู้ดูแล</td>
                  <td>การคุมอาการปวด/หอบเหนื่อย (รวมมอร์ฟีน) คุณภาพชีวิต และการจากไปอย่างสงบ</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s27-continuum-of-care",
      num: "27",
      section: "act4",
      sectionLabel: "Act IV · 6W & 7 Care Models",
      actClass: "is-act-4",
      actLabel: "ACT IV · CYCLIC CONTINUUM OF CARE",
      timeWindow: "09.28 – 09.29 น. (1 นาที)",
      kicker: "05.3.7 · CYCLIC CONTINUUM OF CARE IN AN AGING MULTIMORBID SOCIETY (HASEGAWA, 2014)",
      title: "วงจรความต่อเนื่องของการดูแล (Continuum of Care) ในสังคมสูงวัยและโรคร่วมหลายโรค โดยมีปฐมภูมิเป็นเข็มทิศประสานงาน",
      keyMessageHtml:
        "ในชีวิตจริงของผู้สูงอายุที่มีหลายโรคร่วมกัน (<code>Multimorbidity</code>) เส้นทางของผู้ป่วยไม่ได้เดินเป็นเส้นตรงทางเดียวจบ แต่ <strong>หมุนวนเป็นวงจรข้ามรูปแบบการดูแลซ้ำไปมา</strong> จึงต้องมี <strong>Primary Care Hub และระบบข้อมูลที่ไร้รอยต่อ</strong>",
      notes:
        "สรุปภาพใหญ่ของหมวดที่ 5 ด้วยภาพที่ 15 (ดัดแปลงจาก Hasegawa, 2014): ชี้ให้เห็นว่าผู้ป่วยสูงอายุ 1 คนเคลื่อนจากคลินิกโรคเรื้อรัง (“Travelling Together Model”) เข้าสู่ รพ.เฉียบพลันเมื่อโรคกำเริบ ส่งเข้าฟื้นฟู IMC รับบริการ LTC ปรับสมดุลที่บ้าน วนกลับเข้า รพ. เมื่อเกิดวิกฤตครั้งใหม่ และเปลี่ยนผ่านสู่การดูแลประคับประคองอย่างสมศักดิ์ศรี การยึดโรงพยาบาลเป็นศูนย์กลางเดียว (Hospital-centric) จึงรับมือสังคมสูงวัยไม่ได้ ต้องย้ายฐานสู่เครือข่ายปฐมภูมิและชุมชน",
      render: () => `
        <div class="hs2-split-fig-xl">
          ${figPlate(
            "hs2-concise-fig15.jpg",
            "Cyclic Continuum of Care Models and Facilities in an Aging Multimorbid Society (Adapted from Hasegawa, 2014)",
            "<strong>ภาพที่ 15</strong> วงจรความต่อเนื่องของรูปแบบการดูแลและสถานบริการในสังคมสูงวัย (ดัดแปลงจาก Hasegawa, 2014)",
            "DYNAMIC CYCLIC CONTINUUM · PRIMARY CARE AT THE CENTER"
          )}

          <div class="or-stack-col" data-fit-group="coc-cards">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">1 · NON-LINEAR PATIENT JOURNEY</span>
              <h3 class="or-card-title">ผู้ป่วยหมุนวนข้ามรูปแบบการดูแลหลายรอบ</h3>
              <p class="or-card-text">จากคลินิกเรื้อรัง &harr; โรงพยาบาลเฉียบพลัน &rarr; ฟื้นฟูระยะกลาง (<code>IMC</code>) &harr; ดูแลระยะยาวที่บ้าน (<code>LTC</code>) &rarr; และการดูแลระยะท้ายอย่างสงบสมศักดิ์ศรี</p>
            </div>
            <div class="or-card is-rose-tint">
              <span class="or-card-kicker">2 · DANGER OF FRAGMENTATION</span>
              <h3 class="or-card-title">จุดเสี่ยงที่สุดอยู่ที่ “รอยต่อระหว่างฉากบริการ”</h3>
              <p class="or-card-text">เมื่อจำหน่ายออกจากหอผู้ป่วยโดยไร้การส่งต่อข้อมูล ยาซ้ำซ้อน หรือขาดทีมเยี่ยมบ้านรองรับ ผู้ป่วยจะเกิดภาวะแทรกซ้อนและวนกลับเข้าห้องฉุกเฉินซ้ำอย่างรวดเร็ว</p>
            </div>
            <div class="or-card is-teal-tint">
              <span class="or-card-kicker">3 · SHIFT FROM HOSPITAL-CENTRIC TO NETWORK</span>
              <h3 class="or-card-title">ปฐมภูมิเป็นเข็มทิศกลาง + สารสนเทศเชื่อมไร้รอยต่อ</h3>
              <p class="or-card-text">ทีมหมอครอบครัวคงความรับผิดชอบต่อเนื่องแม้ช่วงที่ผู้ป่วยไปรับบริการเฉพาะทาง พร้อมเชื่อมฐานข้อมูลและภาคีชุมชนตลอดวงจรชีวิต <em>(WHO, 2008; Beard et al., 2016)</em></p>
            </div>
          </div>
        </div>
      `
    },
    {
      id: "hs2-s28-takeaways-handoff",
      num: "28",
      section: "wrap",
      sectionLabel: "Synthesis & Discussion Handoff",
      actClass: "is-act-4",
      actLabel: "SYNTHESIS OF ESSENTIAL FRAMEWORKS",
      timeWindow: "09.29 – 09.30 น. (ส่งต่อสู่ 09.40–12.00 น.)",
      kicker: "CLOSING SYNTHESIS · 6 ESSENTIAL FRAMEWORKS READY FOR CASE DISCUSSION (ROOMS 1–6)",
      title: "สรุปกรอบแนวคิดหลัก (Essential Frameworks) ทั้ง 6 ประเด็น และส่งต่อสู่คาบอภิปรายกลุ่มย่อย (09.40 – 12.00 น.)",
      keyMessageHtml:
        "เชื่อมโยงครบตั้งแต่ <strong>ขอบเขตและเป้าหมายระดับมหภาค (LO 1–2)</strong> &rarr; <strong>การวินิจฉัย 6 Building Blocks และพลวัต CAS ใน รพช. (LO 3–4 · Case 1)</strong> &rarr; <strong>การเลือกรูปแบบการดูแลและออกแบบบริการตามกรอบ 6W (LO 5–6 · Case 2–3)</strong>",
      notes:
        "สรุปรวบยอด Essential Frameworks ทั้ง 6 ข้อของ HS2 ที่ตรงกับ Table Specification และส่งไม้ต่อให้นักศึกษาพัก 10 นาที (09.30–09.40 น.) ก่อนแยกเข้าห้องอภิปรายกลุ่มย่อย 6 ห้อง (09.40–12.00 น.) เพื่อฝึกวิเคราะห์กรณีศึกษาจริงทั้ง 3 กรณีของ HS2 ร่วมกับคณาจารย์ประจำกลุ่ม",
      render: () => `
        <div class="st1-split-2col-bottom-banner" style="grid-template-rows:minmax(0,0.70fr) minmax(0,0.30fr)">
          <div class="st1-full-grid-3" data-fit-group="final3">
            <div class="or-card is-navy-tint">
              <span class="or-card-kicker">LO 1–2 · SPEC 1–2 · BOUNDARIES &amp; AIMS</span>
              <h3 class="or-card-title">ขอบเขต เป้าหมาย &amp; เกณฑ์สมรรถนะ</h3>
              <p class="or-card-text">จำแนกเกณฑ์ <strong>WHO Primary Intent</strong>, <strong>Intersectoral Action</strong> และ <strong>พ.ร.บ. 2550 ม.3</strong> · เชื่อมสองทิศทางกับ <strong>SDH</strong> · แยกหน้าที่ 4 ด้านสู่ <strong>Quintuple Aim</strong> (กันวิกฤต <code>CHE &ge; 40%</code>) และชั่งน้ำหนัก <code>EQESaRR</code></p>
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
                  <button type="button" class="or-spss-cta-btn" data-hs2-act="jump-quiz">🧠 ทำแบบทดสอบทบทวน (6 ข้อ)</button>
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
    { id: "intro", labelTh: `เปิดคาบ & แผนผัง LO (${countSec("intro")})`, labelEn: `Opening & LOs (${countSec("intro")})` },
    { id: "act1", labelTh: `Act I · ขอบเขต & SDH (${countSec("act1")})`, labelEn: `Act I · Scope & SDH (${countSec("act1")})` },
    { id: "act2", labelTh: `Act II · หน้าที่ เป้าหมาย & EQESaRR (${countSec("act2")})`, labelEn: `Act II · Aims & EQESaRR (${countSec("act2")})` },
    { id: "act3", labelTh: `Act III · 6BB, CAS & M&E (${countSec("act3")})`, labelEn: `Act III · 6BB, CAS & M&E (${countSec("act3")})` },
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
                    <span>วิเคราะห์ปฏิสัมพันธ์สองทิศทางกับ SDH เชื่อมหน้าที่ 4 ด้านสู่เป้าหมาย WHR 2000, <em>Quintuple Aim</em>, <code>CHE</code> และ <code>EQESaRR</code></span>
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
    const showNotesNow = state.viewMode === "deck" && state.showNotes && !state.clickerStage;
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
                    <span class="or-sld-kicker"><span class="or-act-badge is-act-2">HS2 · LIVE INTERACTIVE CONCEPT CHECK</span><span>6 TABLE-SPEC QUESTIONS · KAHOOT &amp; MQTT SYNC</span></span>
                    <span class="or-sld-time-tag">09.27 – 09.29 น.</span>
                  </div>
                  <h2 class="or-sld-title">ทดสอบความเข้าใจแก่นสำคัญ HS2: ขอบเขต · Quintuple Aim · 6BB/CAS · SAP 2568 · 6W &amp; 7 Care Models</h2>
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
