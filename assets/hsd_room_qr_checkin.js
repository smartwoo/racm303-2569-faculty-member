/* ==========================================================================
   RACM 303 (2569) — Per-Room PPT, QR Code & 3-Digit Student ID Check-in Engine
   - Pure-JS ISO/IEC 18004 QR Code Generator (Vector SVG + Lossless PNG Bytes)
   - Dedicated 6-Room HTML & PPT Registry for HS1, HS4 & HS5 (*-room1..6.html)
   - Full-Screen Giant QR Lightbox with Real-Time Check-in Counter
   - Mobile-First 3-Digit Student ID Check-in Gate (Numpad + Keyboard + Roster)
   - Strict Confidentiality: Zero answer keys or faculty-only data
   ========================================================================== */
(function (root) {
  "use strict";

  const PROD_STUDENT_BASE = "https://smartwoo.github.io/racm303-2569-student/";
  const PROD_FACULTY_BASE = "https://smartwoo.github.io/racm303-2569-faculty-member/";
  const CHECKIN_FRESH_MS = 10 * 60 * 60 * 1000; // 10 hours (same class day)
  const DEDICATED_ROOM_HTML_MODULES = new Set(["HS1", "HS4", "HS5"]);

  const DEFAULT_HS1_ROOMS = [
    { id: 1, roomCode: "1C1-02", instructor: "ผศ. นพ.สัมฤทธิ์ / นพ.พีรสิชฌ์", count: 29 },
    { id: 2, roomCode: "1C1-03", instructor: "อ. นพ.ภูษิต", count: 28 },
    { id: 3, roomCode: "1C1-04", instructor: "นพ.ภรัณยู", count: 28 },
    { id: 4, roomCode: "1C1-05", instructor: "อ. นพ.ฉัตรชัย", count: 28 },
    { id: 5, roomCode: "1C1-06", instructor: "อ. พญ.วริษา", count: 28 },
    { id: 6, roomCode: "1C1-07", instructor: "อ. นพ.ณัฐวุฒิ", count: 28 }
  ];

  const HS6_SHARED_INSTRUCTOR = "ผศ. นพ.สัมฤทธิ์ / นพ.พีรสิชฌ์ และคณาจารย์ทีมระบบสุขภาพ";
  const HS6_SHARED_INSTRUCTOR_TOOLTIP =
    "ผศ. นพ.สัมฤทธิ์ ศรีธำรงสวัสดิ์, นพ.พีรสิชฌ์ สิทธิรัตน์, อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์, อ. นพ.ภูษิต ประคองสาย, รศ. พญ.เริงฤดี ปธานวนิช, อ. นพ.ฉัตรชัย อิ่มอารมย์, อ. พญ.วริษา สุนทรวินิต, ผศ. นพ.วิชช์ เกษมทรัพย์, นพ.ภรัณยู โอสถธนากร";
  const HS6_SHARED_STUDENT_QR_URL = `${PROD_STUDENT_BASE}?page=hs-discussion&module=HS6#hs-discussion-HS6`;
  const HS6_SHARED_SHORT_URL = "racm303-2569-student/#hs-discussion-HS6";

  const HS6_FIELD_SITE_ROOMS = [
    { id: 1, siteName: "กุฉินารายณ์", siteLabel: "1.กุฉินารายณ์", slug: "kuchinarai", color: "#007aff", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 20 },
    { id: 2, siteName: "ด่านซ้าย", siteLabel: "2.ด่านซ้าย", slug: "dansai", color: "#28a745", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 19 },
    { id: 3, siteName: "ตะกั่วป่า", siteLabel: "3.ตะกั่วป่า", slug: "takuapa", color: "#0097a7", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 18 },
    { id: 4, siteName: "ท่าวังผา", siteLabel: "4.ท่าวังผา", slug: "thawangpha", color: "#e67e22", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 18 },
    { id: 5, siteName: "เพชรบูรณ์ 1", siteLabel: "5.เพชรบูรณ์ 1", slug: "phetchabun1", color: "#5856d6", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 18 },
    { id: 6, siteName: "เพชรบูรณ์ 2", siteLabel: "6.เพชรบูรณ์ 2", slug: "phetchabun2", color: "#af52de", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 18 },
    { id: 7, siteName: "อุบลรัตน์", siteLabel: "7.อุบลรัตน์", slug: "ubonrat", color: "#d97706", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 18 },
    { id: 8, siteName: "ท่าสองยาง", siteLabel: "8.ท่าสองยาง", slug: "thasongyang", color: "#0d9488", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 20 },
    { id: 9, siteName: "อุ้มผาง", siteLabel: "9.อุ้มผาง", slug: "umphang", color: "#e11d48", physicalRoom: "2C2-03 ชั้น 2 อาคารพรีคลินิก", shortRoom: "2C2-03", count: 20 }
  ];

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isFieldSiteBreakoutModule(modCode) {
    return String(modCode || "").trim().toUpperCase() === "HS6";
  }

  function getModuleRoomCount(modCode) {
    return isFieldSiteBreakoutModule(modCode) ? 9 : 6;
  }

  function getModuleRoomIds(modCode) {
    return isFieldSiteBreakoutModule(modCode) ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6];
  }

  function clampRoomId(n, modCodeOpt) {
    const num = Number(n);
    const maxR = modCodeOpt ? getModuleRoomCount(modCodeOpt) : 9;
    return num >= 1 && num <= maxR ? Math.floor(num) : 1;
  }

  function getStudentAssignedRoom(stuObj, modCodeOpt) {
    if (!stuObj) return 1;
    if (isFieldSiteBreakoutModule(modCodeOpt)) {
      const areaStr = String(stuObj.area || "").trim();
      const hit = HS6_FIELD_SITE_ROOMS.find((s) => s.siteName === areaStr);
      return hit ? hit.id : 1;
    }
    return clampRoomId(stuObj.disc || 1, modCodeOpt || "HS1");
  }

  function hasDedicatedRoomHtml(modCode) {
    return DEDICATED_ROOM_HTML_MODULES.has(String(modCode || "").toUpperCase());
  }

  function getDedicatedRoomHtmlFile(modCode, roomId) {
    const mc = String(modCode || "").toUpperCase();
    if (!DEDICATED_ROOM_HTML_MODULES.has(mc)) return "";
    return `${mc.toLowerCase()}-room${clampRoomId(roomId, mc)}.html`;
  }

  function alignGateInputAboveMobileKeyboard(fieldEl) {
    if (!fieldEl || typeof window === "undefined" || typeof document === "undefined") return;
    const isMobileOrCoarse =
      (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse), (max-width: 960px)").matches) ||
      (window.innerWidth || 1280) <= 960;
    if (!isMobileOrCoarse) return;

    const runAlign = () => {
      if (!fieldEl.isConnected || document.activeElement !== fieldEl) return;
      if (root && root.RACM_MOBILE_KBD_FIT && typeof root.RACM_MOBILE_KBD_FIT.scrollIntoView === "function") {
        root.RACM_MOBILE_KBD_FIT.scrollIntoView(fieldEl, true);
        return;
      }
      document.body.classList.add("is-mobile-kbd-open");
      const vv = window.visualViewport;
      const vvScale = vv && vv.scale ? vv.scale : 1;
      const vvTop = vv && vvScale <= 1.06 ? Math.max(0, vv.offsetTop || 0) : 0;
      const vvH = vv && vvScale <= 1.06 ? vv.height : window.innerHeight || 600;
      const anchor =
        fieldEl.closest(".hsd-srp-pin-lock-bar, .hsd-compact-step-lock, .hsd-qr-checkin-card") || fieldEl;
      const modalBody = anchor.closest(".hsd-km-body, .hsd-km-dialog");
      if (modalBody) {
        const mRect = modalBody.getBoundingClientRect();
        const aRect = anchor.getBoundingClientRect();
        const dy = aRect.top - (mRect.top + 8);
        if (Math.abs(dy) > 6) modalBody.scrollTop += dy;
        return;
      }
      const rect = anchor.getBoundingClientRect();
      const desiredTop = vvTop + 8;
      let deltaY = rect.top - desiredTop;
      if (rect.bottom - deltaY > vvTop + vvH - 8) {
        deltaY = Math.max(deltaY, rect.bottom - (vvTop + vvH - 8));
      }
      if (Math.abs(deltaY) > 6) {
        window.scrollTo({
          top: Math.max(0, (window.scrollY || window.pageYOffset || 0) + deltaY),
          behavior: "auto"
        });
      }
    };

    requestAnimationFrame(runAlign);
    setTimeout(runAlign, 110);
    setTimeout(runAlign, 260);
  }

  /* ---------- 1. Pure-JS ISO/IEC 18004 QR Code Generator (ECC-M, Versions 1..10) ---------- */
  const QR_ECC_M = [
    null,
    [10, 1, 16, 0, 0],
    [16, 1, 28, 0, 0],
    [26, 1, 44, 0, 0],
    [18, 2, 32, 0, 0],
    [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0],
    [18, 4, 31, 0, 0],
    [22, 2, 38, 2, 39],
    [22, 3, 36, 2, 37],
    [26, 4, 43, 1, 44]
  ];
  const QR_ALIGN = [
    [],
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
  ];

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
      const r = GF_EXP[i];
      for (let j = 0; j < poly.length; j += 1) {
        nxt[j] ^= poly[j];
        nxt[j + 1] ^= gfMul(poly[j], r);
      }
      poly = nxt;
    }
    const rem = new Array(degree).fill(0);
    for (let i = 0; i < data.length; i += 1) {
      const factor = data[i] ^ rem[0];
      rem.shift();
      rem.push(0);
      for (let j = 0; j < degree; j += 1) {
        rem[j] ^= gfMul(poly[j + 1], factor);
      }
    }
    return rem;
  }

  function qrMaskBit(maskId, r, c) {
    if (maskId === 0) return (r + c) % 2 === 0;
    if (maskId === 1) return r % 2 === 0;
    if (maskId === 2) return c % 3 === 0;
    if (maskId === 3) return (r + c) % 3 === 0;
    if (maskId === 4) return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    if (maskId === 5) return ((r * c) % 2) + ((r * c) % 3) === 0;
    if (maskId === 6) return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }

  const qrMatrixCache = new Map();

  function buildQrMatrix(text) {
    const key = String(text || "");
    if (qrMatrixCache.has(key)) return qrMatrixCache.get(key);

    const raw = new TextEncoder().encode(key);
    const n = raw.length;
    let ver = 0;
    for (let v = 1; v <= 10; v += 1) {
      const [, b1, d1, b2, d2] = QR_ECC_M[v];
      const totalData = b1 * d1 + b2 * d2;
      const lenBits = v <= 9 ? 8 : 16;
      if (4 + lenBits + n * 8 <= totalData * 8) {
        ver = v;
        break;
      }
    }
    if (!ver) ver = 10;
    const [ecCw, b1, d1, b2, d2] = QR_ECC_M[ver];
    const totalData = b1 * d1 + b2 * d2;

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i -= 1) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(n, ver <= 9 ? 8 : 16);
    for (let i = 0; i < n; i += 1) pushBits(raw[i], 8);
    pushBits(0, Math.min(4, totalData * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let k = 0; k < 8; k += 1) v = (v << 1) | bits[i + k];
      dataBytes.push(v);
    }
    let padIdx = 0;
    while (dataBytes.length < totalData) {
      dataBytes.push(padIdx % 2 === 0 ? 0xec : 0x11);
      padIdx += 1;
    }

    const blocksData = [];
    const blocksEc = [];
    let pos = 0;
    for (let i = 0; i < b1; i += 1) {
      const blk = dataBytes.slice(pos, pos + d1);
      pos += d1;
      blocksData.push(blk);
      blocksEc.push(rsRemainder(blk, ecCw));
    }
    for (let i = 0; i < b2; i += 1) {
      const blk = dataBytes.slice(pos, pos + d2);
      pos += d2;
      blocksData.push(blk);
      blocksEc.push(rsRemainder(blk, ecCw));
    }

    const interleaved = [];
    const maxD = Math.max(d1, d2);
    for (let i = 0; i < maxD; i += 1) {
      for (let bi = 0; bi < blocksData.length; bi += 1) {
        if (i < blocksData[bi].length) interleaved.push(blocksData[bi][i]);
      }
    }
    for (let i = 0; i < ecCw; i += 1) {
      for (let bi = 0; bi < blocksEc.length; bi += 1) {
        interleaved.push(blocksEc[bi][i]);
      }
    }

    const size = ver * 4 + 17;
    const modules = Array.from({ length: size }, () => new Array(size).fill(false));
    const isFunc = Array.from({ length: size }, () => new Array(size).fill(false));
    const setFunc = (r, c, dark) => {
      modules[r][c] = dark;
      isFunc[r][c] = true;
    };

    const drawFinder = (top, left) => {
      for (let dy = -1; dy <= 7; dy += 1) {
        for (let dx = -1; dx <= 7; dx += 1) {
          const r = top + dy;
          const c = left + dx;
          if (r >= 0 && r < size && c >= 0 && c < size) {
            const inOuter = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6;
            const inWhite = dy >= 1 && dy <= 5 && dx >= 1 && dx <= 5;
            const inCore = dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4;
            setFunc(r, c, inOuter && (!inWhite || inCore));
          }
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i += 1) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    const apos = QR_ALIGN[ver];
    for (let ai = 0; ai < apos.length; ai += 1) {
      for (let aj = 0; aj < apos.length; aj += 1) {
        const cy = apos[ai];
        const cx = apos[aj];
        if ((cy === 6 && cx === 6) || (cy === 6 && cx === size - 7) || (cy === size - 7 && cx === 6)) continue;
        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            setFunc(cy + dy, cx + dx, Math.max(Math.abs(dy), Math.abs(dx)) !== 1);
          }
        }
      }
    }

    for (let i = 0; i < 9; i += 1) {
      if (i !== 6) {
        setFunc(8, i, false);
        setFunc(i, 8, false);
      }
    }
    for (let i = 0; i < 8; i += 1) {
      setFunc(8, size - 1 - i, false);
      setFunc(size - 1 - i, 8, false);
    }
    setFunc(size - 8, 8, true);

    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >> 11) & 1 ? 0x1f25 : 0);
      const vbits = (ver << 12) | rem;
      for (let i = 0; i < 18; i += 1) {
        const bit = ((vbits >> i) & 1) === 1;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunc(a, b, bit);
        setFunc(b, a, bit);
      }
    }

    const allBits = [];
    for (let i = 0; i < interleaved.length; i += 1) {
      for (let b = 7; b >= 0; b -= 1) allBits.push((interleaved[i] >> b) & 1);
    }

    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col -= 1;
      for (let step = 0; step < size; step += 1) {
        const r = upward ? size - 1 - step : step;
        for (let dc = 0; dc >= -1; dc -= 1) {
          const c = col + dc;
          if (!isFunc[r][c]) {
            modules[r][c] = bitIdx < allBits.length ? allBits[bitIdx] === 1 : false;
            bitIdx += 1;
          }
        }
      }
      upward = !upward;
    }

    const writeFormat = (mat, msk) => {
      const data = (0b00 << 3) | msk;
      let rem = data;
      for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >> 9) & 1 ? 0x537 : 0);
      const bits15 = ((data << 10) | rem) ^ 0x5412;
      for (let i = 0; i < 6; i += 1) mat[i][8] = ((bits15 >> i) & 1) === 1;
      mat[7][8] = ((bits15 >> 6) & 1) === 1;
      mat[8][8] = ((bits15 >> 7) & 1) === 1;
      mat[8][7] = ((bits15 >> 8) & 1) === 1;
      for (let i = 9; i < 15; i += 1) mat[8][14 - i] = ((bits15 >> i) & 1) === 1;
      for (let i = 0; i < 8; i += 1) mat[8][size - 1 - i] = ((bits15 >> i) & 1) === 1;
      for (let i = 8; i < 15; i += 1) mat[size - 15 + i][8] = ((bits15 >> i) & 1) === 1;
      mat[size - 8][8] = true;
    };

    const calcPenalty = (mat) => {
      let score = 0;
      for (let r = 0; r < size; r += 1) {
        let run = 1;
        for (let c = 1; c < size; c += 1) {
          if (mat[r][c] === mat[r][c - 1]) {
            run += 1;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < size; c += 1) {
        let run = 1;
        for (let r = 1; r < size; r += 1) {
          if (mat[r][c] === mat[r - 1][c]) {
            run += 1;
            if (run === 5) score += 3;
            else if (run > 5) score += 1;
          } else run = 1;
        }
      }
      let darkCnt = 0;
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (mat[r][c]) darkCnt += 1;
          if (r < size - 1 && c < size - 1) {
            const v = mat[r][c];
            if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) score += 3;
          }
        }
      }
      const total = size * size;
      score += Math.floor(Math.abs(darkCnt * 20 - total * 10) / total) * 10;
      return score;
    };

    let bestMat = modules;
    let bestScore = 1e9;
    for (let msk = 0; msk < 8; msk += 1) {
      const cand = modules.map((row) => row.slice());
      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          if (!isFunc[r][c] && qrMaskBit(msk, r, c)) cand[r][c] = !cand[r][c];
        }
      }
      writeFormat(cand, msk);
      const sc = calcPenalty(cand);
      if (sc < bestScore) {
        bestScore = sc;
        bestMat = cand;
      }
    }

    const res = { size, matrix: bestMat };
    qrMatrixCache.set(key, res);
    return res;
  }

  function buildQrSvg(text, extraCls, ariaLabel) {
    const { size, matrix } = buildQrMatrix(text);
    const qz = 3;
    const vb = size + qz * 2;
    let pathD = "";
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (matrix[r][c]) {
          pathD += `M${c + qz},${r + qz}h1v1h-1z`;
        }
      }
    }
    const cls = extraCls ? ` ${extraCls}` : "";
    const lbl = escHtml(ariaLabel || `QR Code ${text}`);
    return `<svg class="ppt-ok-qr-svg${cls}" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges" role="img" aria-label="${lbl}"><rect width="${vb}" height="${vb}" fill="#ffffff" rx="2"/><path d="${pathD}" fill="#0f172a"/></svg>`;
  }

  /* ---------- 1b. Pure-JS Lossless PNG Encoder for Native .pptx Slide 1 QR ---------- */
  const PNG_CRC_TBL = (function () {
    const tbl = new Uint32Array(256);
    for (let n = 0; n < 256; n += 1) {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function pngCrc32(bytes, start, len) {
    let c = 0xffffffff;
    const end = start + len;
    for (let i = start; i < end; i += 1) {
      c = PNG_CRC_TBL[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function adler32(bytes) {
    let a = 1;
    let b = 0;
    for (let i = 0; i < bytes.length; i += 1) {
      a = (a + bytes[i]) % 65521;
      b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
  }

  function makePngChunk(type4, dataBytes) {
    const out = new Uint8Array(12 + dataBytes.length);
    const dv = new DataView(out.buffer);
    dv.setUint32(0, dataBytes.length, false);
    for (let i = 0; i < 4; i += 1) out[4 + i] = type4.charCodeAt(i);
    out.set(dataBytes, 8);
    const crc = pngCrc32(out, 4, 4 + dataBytes.length);
    dv.setUint32(8 + dataBytes.length, crc, false);
    return out;
  }

  function buildQrPngBytes(text, scalePx, quietModules) {
    const scale = Math.max(4, Math.min(20, Number(scalePx) || 9));
    const qz = Math.max(2, Number(quietModules) || 4);
    const { size, matrix } = buildQrMatrix(text);
    const totalMods = size + qz * 2;
    const imgSize = totalMods * scale;

    // Grayscale 8-bit scanlines: [filterByte=0, ...imgSize pixels]
    const rowLen = 1 + imgSize;
    const rawScanlines = new Uint8Array(imgSize * rowLen);
    for (let py = 0; py < imgSize; py += 1) {
      const mr = Math.floor(py / scale) - qz;
      const rowOffset = py * rowLen;
      rawScanlines[rowOffset] = 0; // Filter 0 (None)
      for (let px = 0; px < imgSize; px += 1) {
        const mc = Math.floor(px / scale) - qz;
        const isDark = mr >= 0 && mr < size && mc >= 0 && mc < size && matrix[mr][mc];
        rawScanlines[rowOffset + 1 + px] = isDark ? 15 : 255;
      }
    }

    // Wrap rawScanlines in valid uncompressed zlib stream (0x78 0x01 + stored blocks + adler32)
    const maxBlk = 65535;
    const numBlocks = Math.ceil(rawScanlines.length / maxBlk) || 1;
    const zOut = new Uint8Array(2 + numBlocks * 5 + rawScanlines.length + 4);
    const zdv = new DataView(zOut.buffer);
    zOut[0] = 0x78;
    zOut[1] = 0x01;
    let zPos = 2;
    for (let b = 0; b < numBlocks; b += 1) {
      const start = b * maxBlk;
      const slice = rawScanlines.subarray(start, Math.min(rawScanlines.length, start + maxBlk));
      const len = slice.length;
      const isLast = b === numBlocks - 1 ? 1 : 0;
      zOut[zPos] = isLast;
      zdv.setUint16(zPos + 1, len, true);
      zdv.setUint16(zPos + 3, (~len) & 0xffff, true);
      zOut.set(slice, zPos + 5);
      zPos += 5 + len;
    }
    zdv.setUint32(zPos, adler32(rawScanlines), false);

    // IHDR (width, height, bitDepth=8, colorType=0 grayscale, comp=0, filter=0, interlace=0)
    const ihdr = new Uint8Array(13);
    const idv = new DataView(ihdr.buffer);
    idv.setUint32(0, imgSize, false);
    idv.setUint32(4, imgSize, false);
    ihdr[8] = 8;
    ihdr[9] = 0;
    ihdr[10] = 0;
    ihdr[11] = 0;
    ihdr[12] = 0;

    const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const cIhdr = makePngChunk("IHDR", ihdr);
    const cIdat = makePngChunk("IDAT", zOut);
    const cIend = makePngChunk("IEND", new Uint8Array(0));

    const png = new Uint8Array(sig.length + cIhdr.length + cIdat.length + cIend.length);
    let p = 0;
    png.set(sig, p);
    p += sig.length;
    png.set(cIhdr, p);
    p += cIhdr.length;
    png.set(cIdat, p);
    p += cIdat.length;
    png.set(cIend, p);
    return png;
  }

  /* ---------- 2. Room Metadata & Dedicated HTML / PPT URL Resolver ---------- */
  const HS_SESSION_UNLOCK_ISO_FALLBACK = {
    HS1: "2026-11-26T12:00:00+07:00",
    HS2: "2026-11-30T12:00:00+07:00",
    HS3: "2026-11-30T17:00:00+07:00",
    HS4: "2026-12-01T12:00:00+07:00",
    HS5: "2026-12-01T17:00:00+07:00",
    HS6: "2026-12-04T12:00:00+07:00"
  };

  function isHsSessionTimePassed(modCode, modMetaObj) {
    const mc = String(modCode || "HS1").toUpperCase();
    const iso = (modMetaObj && modMetaObj.unlockAfterIso) || HS_SESSION_UNLOCK_ISO_FALLBACK[mc] || "";
    const unlockAtMs = iso ? Date.parse(iso) : 0;
    return unlockAtMs > 0 ? Date.now() >= unlockAtMs : false;
  }

  function getRoomMeta(modCodeOpt, roomIdOpt) {
    const modCode = /^HS[1-6]$/i.test(String(modCodeOpt || ""))
      ? String(modCodeOpt).toUpperCase()
      : "HS1";
    const isFieldSiteMode = isFieldSiteBreakoutModule(modCode);
    const roomId = clampRoomId(roomIdOpt || 1, modCode);
    const sched = (root && root.RACM_SCHEDULE_DATA) || {};
    const roster = (root && root.RACM_ROSTER_DATA) || {};
    const pinCode = `${modCode}-R${roomId}`;

    let roomCode = "";
    let physicalRoom = "";
    let shortPhysicalRoom = "";
    let cleanRoomSlug = "";
    let instructor = "";
    let instructorTooltip = "";
    let siteName = "";
    let siteLabel = "";
    let siteColor = "";
    let assignedStudents = [];
    let expectedCount = 28;

    if (isFieldSiteMode) {
      const siteInfo = HS6_FIELD_SITE_ROOMS[roomId - 1] || HS6_FIELD_SITE_ROOMS[0];
      siteName = siteInfo.siteName;
      siteLabel = siteInfo.siteLabel;
      siteColor = siteInfo.color;
      physicalRoom = siteInfo.physicalRoom;
      shortPhysicalRoom = siteInfo.shortRoom;
      roomCode = `${siteInfo.shortRoom} · ${siteInfo.siteLabel}`;
      cleanRoomSlug = `Site${roomId}_${siteInfo.slug}_${siteInfo.shortRoom}`;
      instructor = HS6_SHARED_INSTRUCTOR;
      instructorTooltip = HS6_SHARED_INSTRUCTOR_TOOLTIP;
      assignedStudents = Array.isArray(roster.students)
        ? roster.students.filter((s) => String(s.area || "").trim() === siteInfo.siteName)
        : [];
      expectedCount = assignedStudents.length || siteInfo.count || 18;
    } else {
      const fallback = DEFAULT_HS1_ROOMS[roomId - 1] || DEFAULT_HS1_ROOMS[0];
      const rot = (sched.hsRotation || []).find((r) => Number(r.group) === roomId) || {};
      const modCell = rot[modCode] || {};
      roomCode = modCell.room || rot.room || fallback.roomCode;
      physicalRoom = roomCode;
      shortPhysicalRoom = (String(roomCode).match(/1C1-0[2-7]|2C2-0[1-3]/) || [fallback.roomCode])[0];
      cleanRoomSlug = shortPhysicalRoom;
      instructor = modCell.instructor || fallback.instructor;
      instructorTooltip = instructor;
      assignedStudents = Array.isArray(roster.students)
        ? roster.students.filter((s) => Number(s.disc) === roomId)
        : [];
      expectedCount = assignedStudents.length || rot.count || fallback.count || 28;
    }

    const isHs1 = modCode === "HS1";
    const hasDedicatedHtml = hasDedicatedRoomHtml(modCode);
    const htmlFile = hasDedicatedHtml ? getDedicatedRoomHtmlFile(modCode, roomId) : "";
    const studentQrUrl = isFieldSiteMode
      ? HS6_SHARED_STUDENT_QR_URL
      : hasDedicatedHtml
      ? `${PROD_STUDENT_BASE}${htmlFile}`
      : `${PROD_STUDENT_BASE}?page=hs-discussion&module=${modCode}&room=${roomId}#hs-discussion-${modCode}-R${roomId}`;
    const displayShortUrl = isFieldSiteMode
      ? HS6_SHARED_SHORT_URL
      : hasDedicatedHtml
      ? `racm303-2569-student/${htmlFile}`
      : `racm303-2569-student/#hs-discussion-${modCode}-R${roomId}`;
    const facultyRoomHref = hasDedicatedHtml
      ? htmlFile
      : isFieldSiteMode
      ? `?page=hs-discussion&module=${modCode}#hs-discussion-${modCode}`
      : `?page=hs-discussion&module=${modCode}&room=${roomId}#hs-discussion-${modCode}-R${roomId}`;
    const facultyRoomFullUrl = hasDedicatedHtml
      ? `${PROD_FACULTY_BASE}${htmlFile}`
      : `${PROD_FACULTY_BASE}${facultyRoomHref}`;
    const studentRoomHref = hasDedicatedHtml
      ? htmlFile
      : isFieldSiteMode
      ? `?page=hs-discussion&module=${modCode}#hs-discussion-${modCode}`
      : `?page=hs-discussion&module=${modCode}&room=${roomId}#hs-discussion-${modCode}-R${roomId}`;
    const pptxFileName = isFieldSiteMode
      ? `RACM303_2569_${modCode}_All_9_Groups_2C2-03.pptx`
      : `RACM303_2569_${modCode}_Room${roomId}_${cleanRoomSlug}.pptx`;
    const staticPptxHref = isHs1 ? `exports/pptx/${pptxFileName}` : "";
    const centralModulePdfFileName = `RACM303_2569_${modCode}_Blank_Worksheet_16x9.pdf`;
    const centralModulePdfHref = `exports/pdf/${centralModulePdfFileName}`;
    const roomPdfFileName = centralModulePdfFileName;
    const staticRoomPdfHref = centralModulePdfHref;
    const hs1AnswerKeyPdfFileName = `RACM303_2569_HS1_Answer_Key_16x9.pdf`;
    const hs1AnswerKeyPdfHref = `exports/pdf/${hs1AnswerKeyPdfFileName}`;
    const moduleAnswerKeyPdfFileName = `RACM303_2569_${modCode}_Answer_Key_16x9.pdf`;
    const moduleAnswerKeyPdfHref = `exports/pdf/${moduleAnswerKeyPdfFileName}`;
    const isFacultyPortal = Boolean(root && root.PORTAL_ROLE === "faculty");
    const hsdMods =
      root && root.RACM_HS_DISCUSSION_DATA && Array.isArray(root.RACM_HS_DISCUSSION_DATA.modules)
        ? root.RACM_HS_DISCUSSION_DATA.modules
        : [];
    const modMetaObj = hsdMods.find((x) => x && x.id === modCode) || null;
    const relMods =
      root && root.RACM_HS_DISCUSSION_KEY && Array.isArray(root.RACM_HS_DISCUSSION_KEY.releasedModules)
        ? root.RACM_HS_DISCUSSION_KEY.releasedModules
        : [];
    const answerKeyUnlocked = isFacultyPortal || isHsSessionTimePassed(modCode, modMetaObj) || relMods.includes(modCode);
    const unlockAfterLabel = (modMetaObj && modMetaObj.unlockAfterLabel) || "หลังจบคาบเรียน";
    const unlockShortLabel = (modMetaObj && modMetaObj.unlockShortLabel) || "หลังจบคาบ";
    const centralCombinedPdfFileName = answerKeyUnlocked ? moduleAnswerKeyPdfFileName : hs1AnswerKeyPdfFileName;
    const centralCombinedPdfHref = answerKeyUnlocked ? moduleAnswerKeyPdfHref : hs1AnswerKeyPdfHref;

    return {
      modCode,
      roomId,
      isFieldSiteMode,
      siteName,
      siteLabel,
      siteColor,
      physicalRoom,
      shortPhysicalRoom,
      roomCode,
      cleanRoomSlug,
      instructor,
      instructorTooltip,
      pinCode,
      expectedCount,
      assignedStudents,
      isHs1,
      hasDedicatedHtml,
      htmlFile,
      studentQrUrl,
      displayShortUrl,
      facultyRoomHref,
      facultyRoomFullUrl,
      studentRoomHref,
      pptxFileName,
      staticPptxHref,
      roomPdfFileName,
      staticRoomPdfHref,
      centralModulePdfFileName,
      centralModulePdfHref,
      hs1AnswerKeyPdfFileName,
      hs1AnswerKeyPdfHref,
      moduleAnswerKeyPdfFileName,
      moduleAnswerKeyPdfHref,
      answerKeyPdfFileName: moduleAnswerKeyPdfFileName,
      answerKeyPdfHref: moduleAnswerKeyPdfHref,
      answerKeyUnlocked,
      unlockAfterLabel,
      unlockShortLabel,
      centralCombinedPdfFileName,
      centralCombinedPdfHref
    };
  }

  function getCentralPdfMeta(modCodeOpt) {
    const m = getRoomMeta(modCodeOpt || "HS1", 1);
    return {
      modCode: m.modCode,
      modulePdfFileName: m.centralModulePdfFileName,
      modulePdfHref: m.centralModulePdfHref,
      hs1AnswerKeyPdfFileName: m.hs1AnswerKeyPdfFileName,
      hs1AnswerKeyPdfHref: m.hs1AnswerKeyPdfHref,
      answerKeyPdfFileName: m.moduleAnswerKeyPdfFileName,
      answerKeyPdfHref: m.moduleAnswerKeyPdfHref,
      answerKeyUnlocked: m.answerKeyUnlocked,
      unlockAfterLabel: m.unlockAfterLabel,
      unlockShortLabel: m.unlockShortLabel,
      combinedPdfFileName: m.centralCombinedPdfFileName,
      combinedPdfHref: m.centralCombinedPdfHref
    };
  }

  function getAllModuleRoomMetas(modCodeOpt) {
    const mc = /^HS[1-6]$/i.test(String(modCodeOpt || "")) ? String(modCodeOpt).toUpperCase() : "HS1";
    return getModuleRoomIds(mc).map((r) => getRoomMeta(mc, r));
  }

  function getAllHs1RoomMetas() {
    return getAllModuleRoomMetas("HS1");
  }

  function saveStepPinPrefillStudent(stu) {
    if (!stu || !stu.id) return;
    const sid = String(stu.id);
    try {
      sessionStorage.setItem("racm303_hsd_prefill_sid", sid);
      sessionStorage.setItem("racm303_hsd_step5_pin_sid", sid);
    } catch (_) {}
    if (!root || root.PORTAL_ROLE !== "faculty") {
      try {
        localStorage.setItem("racm303_hsd_prefill_sid", sid);
        localStorage.setItem("racm303_my_sid", sid);
        localStorage.setItem("racm303_login_uid", sid);
      } catch (_) {}
    }
  }

  function clearStepPinPrefillStudent() {
    try {
      sessionStorage.removeItem("racm303_hsd_prefill_sid");
      sessionStorage.removeItem("racm303_hsd_step5_pin_sid");
      sessionStorage.removeItem("racm303_hsd_room_confirmed");
      sessionStorage.removeItem("racm303_hsd_session_joined_v1");
    } catch (_) {}
    try {
      localStorage.removeItem("racm303_hsd_prefill_sid");
      localStorage.removeItem("racm303_personal_student");
    } catch (_) {}
  }

  function clearAllStudentIdentityFromQr() {
    clearStepPinPrefillStudent();
    clearStudentCheckin();
    try {
      localStorage.removeItem("racm303_my_sid");
      localStorage.removeItem("racm303_login_uid");
    } catch (_) {}
    if (typeof document !== "undefined") {
      document.querySelectorAll("[data-hsd-pin-resettable='1']").forEach((el) => {
        if (typeof el._resetPinState === "function") {
          try {
            el._resetPinState();
          } catch (_) {}
        }
      });
    }
  }

  function getSavedStudentFromStorage() {
    const roster = ((root && root.RACM_ROSTER_DATA && root.RACM_ROSTER_DATA.students) || []);
    if (!roster.length) return null;
    if (root && root.PORTAL_ROLE === "faculty") return null;
    try {
      const savedSid = String(
        localStorage.getItem("racm303_my_sid") ||
          localStorage.getItem("racm303_login_uid") ||
          sessionStorage.getItem("racm303_hsd_prefill_sid") ||
          ""
      ).trim();
      if (savedSid) {
        const hit = roster.find((s) => String(s.id) === savedSid);
        if (hit) return hit;
      }
    } catch (_) {}
    return null;
  }

  function getInitialStepPinStudent() {
    const roster = ((root && root.RACM_ROSTER_DATA && root.RACM_ROSTER_DATA.students) || []);
    if (!roster.length) return null;
    if (root && root.PORTAL_ROLE === "faculty") return null;
    try {
      if (typeof window !== "undefined" && window.location && window.location.search) {
        const sp = new URLSearchParams(window.location.search);
        if (sp.get("autocheckin") === "1") {
          const qSid = (sp.get("sid") || "").trim();
          if (qSid) {
            const hit = roster.find((s) => String(s.id) === qSid);
            if (hit) return hit;
          }
          const qPin = (sp.get("pin") || "").trim();
          if (/^\d{1,3}$/.test(qPin)) {
            const padded = qPin.padStart(3, "0");
            const hits = roster.filter((s) => String(s.id).slice(-3) === padded);
            if (hits.length === 1) return hits[0];
          }
        }
      }
    } catch (_) {}
    return getSavedStudentFromStorage();
  }

  function buildStudentCheckinHrefWithSid(modCodeOpt, roomIdOpt, stuObj, teamIdOpt) {
    const meta = getRoomMeta(modCodeOpt, roomIdOpt);
    if (meta.isFieldSiteMode) {
      return `?page=hs-discussion&module=${meta.modCode}#hs-discussion-${meta.modCode}`;
    }
    const hasStu = Boolean(stuObj && stuObj.id);
    const sidParam = hasStu ? `sid=${encodeURIComponent(String(stuObj.id))}&autocheckin=1` : "";
    const teamParam =
      Number(teamIdOpt) >= 1 && Number(teamIdOpt) <= 3 ? `&team=${Number(teamIdOpt)}` : "";
    if (meta.hasDedicatedHtml && meta.htmlFile) {
      return sidParam ? `${meta.htmlFile}?${sidParam}${teamParam}` : meta.htmlFile;
    }
    const extraQuery = sidParam ? `&${sidParam}${teamParam}` : teamParam;
    return `?page=hs-discussion&module=${meta.modCode}&room=${meta.roomId}${extraQuery}#hs-discussion-${meta.modCode}-R${meta.roomId}`;
  }

  /* ---------- 3. Student Check-in Persistence (Scoped per Module & Room) ---------- */
  function checkinStorageKey(modCode, roomId) {
    const mc = String(modCode || "HS1").toUpperCase();
    return `racm303_hsd_qr_checkin_v1_${mc}_R${clampRoomId(roomId, mc)}`;
  }

  function getStudentCheckinRecord(modCode, roomId) {
    const key = checkinStorageKey(modCode, roomId);
    try {
      const sRaw = sessionStorage.getItem(key);
      if (sRaw) {
        const parsed = JSON.parse(sRaw);
        if (parsed && parsed.studentId) {
          return parsed;
        }
      }
    } catch (_) {}
    try {
      const lRaw = localStorage.getItem(key);
      if (lRaw) {
        const parsed = JSON.parse(lRaw);
        if (parsed && parsed.studentId && Date.now() - (Number(parsed.checkedInMs) || 0) < CHECKIN_FRESH_MS) {
          return parsed;
        }
      }
    } catch (_) {}
    return null;
  }

  function isStudentCheckedIn(modCode, roomId) {
    return Boolean(getStudentCheckinRecord(modCode, roomId));
  }

  function markStudentCheckedIn(modCode, roomId, studentObj, teamId, opts) {
    if (!studentObj || !studentObj.id) return null;
    const now = Date.now();
    const effMod = String(modCode || "HS1").toUpperCase();
    const effRoom = clampRoomId(roomId, effMod);
    const effTeam = Number(teamId) >= 1 && Number(teamId) <= 3 ? Number(teamId) : 0;
    const live = root && root.RACM_LIVE_CLASSROOM;
    const rec = {
      modCode: effMod,
      roomId: effRoom,
      studentId: String(studentObj.id),
      shortNo: String(studentObj.id).slice(-3),
      fullName: String(studentObj.fullName || studentObj.name || ""),
      nickname: String(studentObj.nickname || ""),
      assignedDisc: getStudentAssignedRoom(studentObj, effMod),
      teamId: effTeam,
      checkedInMs: now,
      checkedInISO: new Date(now).toISOString()
    };
    const key = checkinStorageKey(effMod, effRoom);
    const raw = JSON.stringify(rec);
    const isKiosk = Boolean((opts && opts.kioskMode) || (root && root.PORTAL_ROLE === "faculty"));
    if (!isKiosk) {
      try {
        sessionStorage.setItem(key, raw);
        sessionStorage.setItem("racm303_hsd_room_confirmed", "1");
        sessionStorage.setItem("racm303_hsd_session_joined_v1", "1");
      } catch (_) {}
      try {
        localStorage.setItem(key, raw);
        localStorage.setItem("racm303_my_sid", String(studentObj.id));
        localStorage.setItem("racm303_login_uid", String(studentObj.id));
      } catch (_) {}
    }
    if (live && !(opts && opts.skipLiveBroadcast)) {
      if (typeof live.checkinStudentToRoom === "function") {
        live.checkinStudentToRoom(studentObj, effRoom, effMod, effTeam, { kioskMode: isKiosk });
      } else if (!isKiosk && typeof live.joinSessionWithStudent === "function") {
        live.joinSessionWithStudent(studentObj, effRoom, effMod, effTeam);
      }
    }
    return rec;
  }

  function syncStudentAutoCheckinToLive(modCodeOpt, roomIdOpt, stuObj) {
    if (!stuObj || !stuObj.id || (root && root.PORTAL_ROLE === "faculty")) return null;
    const effMod = /^HS[1-6]$/i.test(String(modCodeOpt || "")) ? String(modCodeOpt).toUpperCase() : "HS1";
    const effRoom = clampRoomId(roomIdOpt || getStudentAssignedRoom(stuObj, effMod), effMod);
    const live = root && root.RACM_LIVE_CLASSROOM;
    if (live && typeof live.startEngine === "function") {
      live.startEngine();
    }
    saveStepPinPrefillStudent(stuObj);
    return markStudentCheckedIn(effMod, effRoom, stuObj, 0, { kioskMode: false });
  }

  function clearStudentCheckin(modCode, roomId) {
    if (modCode && roomId) {
      const key = checkinStorageKey(modCode, roomId);
      try {
        sessionStorage.removeItem(key);
      } catch (_) {}
      try {
        localStorage.removeItem(key);
      } catch (_) {}
      return;
    }
    // Clear all rooms if not specified
    ["HS1", "HS2", "HS3", "HS4", "HS5", "HS6"].forEach((m) => {
      getModuleRoomIds(m).forEach((r) => {
        const k = checkinStorageKey(m, r);
        try {
          sessionStorage.removeItem(k);
        } catch (_) {}
        try {
          localStorage.removeItem(k);
        } catch (_) {}
      });
    });
  }

  /* ---------- 4. Student Roster Lookup by 3-Digit Code ---------- */
  function matchStudentsBy3DigitPin(pinStr, roomIdOpt, modCodeOpt) {
    const roster = ((root && root.RACM_ROSTER_DATA && root.RACM_ROSTER_DATA.students) || []);
    const effMod = modCodeOpt ? String(modCodeOpt).toUpperCase() : "HS1";
    const roomNum = clampRoomId(roomIdOpt || 1, effMod);
    const raw = String(pinStr || "").trim();
    if (!raw) {
      return { paddedPin: "", inRoom: [], otherRooms: [], all: [] };
    }
    const isInTargetRoom = (s) => getStudentAssignedRoom(s, effMod) === roomNum;
    const digitsOnly = raw.replace(/\D/g, "");
    if (digitsOnly.length >= 7) {
      const exact7 = roster.filter((s) => String(s.id) === digitsOnly.slice(0, 7));
      return {
        paddedPin: exact7[0] ? String(exact7[0].id).slice(-3) : digitsOnly.slice(-3),
        inRoom: exact7.filter(isInTargetRoom),
        otherRooms: exact7.filter((s) => !isInTargetRoom(s)),
        all: exact7
      };
    }
    if (/^\d{1,3}$/.test(raw)) {
      const padded = raw.padStart(3, "0");
      const matches = roster.filter((s) => String(s.id).slice(-3) === padded);
      return {
        paddedPin: padded,
        inRoom: matches.filter(isInTargetRoom),
        otherRooms: matches.filter((s) => !isInTargetRoom(s)),
        all: matches
      };
    }
    const q = raw.toLocaleLowerCase("th");
    const textMatches = roster.filter((s) =>
      `${s.id} ${s.nickname || ""} ${s.fullName || ""} ${s.name || ""}`.toLocaleLowerCase("th").includes(q)
    );
    return {
      paddedPin: "",
      inRoom: textMatches.filter(isInTargetRoom),
      otherRooms: textMatches.filter((s) => !isInTargetRoom(s)),
      all: textMatches
    };
  }

  /* ---------- 5. Live Room Presence Summary Helper (Scoped per Module & Room Across All Module Rooms) ---------- */
  function getLiveRoomJoinedStats(roomId, modCodeOpt) {
    const rMeta = getRoomMeta(modCodeOpt || "HS1", roomId);
    const live = root && root.RACM_LIVE_CLASSROOM;
    if (live && typeof live.startEngine === "function") {
      live.startEngine();
    }
    const pres =
      live && typeof live.getPresenceSummary === "function"
        ? live.getPresenceSummary(rMeta.roomId, rMeta.modCode)
        : { joinedStudents: [], teamCounts: { 1: 0, 2: 0, 3: 0 } };
    const joinedList = Array.isArray(pres.joinedStudents) ? pres.joinedStudents : [];
    const bySid = new Map();
    joinedList.forEach((p) => {
      const sid = String(
        p.studentId || (p.participantId && p.participantId.startsWith("sid_") ? p.participantId.slice(4) : "") || ""
      ).trim();
      if (sid) bySid.set(sid, p);
    });
    return {
      roomMeta: rMeta,
      joinedList,
      bySid,
      joinedCount: joinedList.length,
      expectedCount: rMeta.expectedCount,
      teamCounts: pres.teamCounts || { 1: 0, 2: 0, 3: 0 }
    };
  }

  function getAllFieldSiteGroupsLiveStats(modCodeOpt) {
    const effMod = /^HS[1-6]$/i.test(String(modCodeOpt || "")) ? String(modCodeOpt).toUpperCase() : "HS6";
    const roomIds = getModuleRoomIds(effMod);
    let totalJoined = 0;
    let totalExpected = 0;
    const allJoinedStudents = [];
    const seenSids = new Set();

    const groups = roomIds.map((rId) => {
      const st = getLiveRoomJoinedStats(rId, effMod);
      totalJoined += st.joinedCount;
      totalExpected += st.expectedCount;
      st.joinedList.forEach((p) => {
        const sid = String(
          p.studentId || (p.participantId && p.participantId.startsWith("sid_") ? p.participantId.slice(4) : "") || ""
        ).trim();
        const dedupKey = sid || String(p.participantId || "");
        if (dedupKey && seenSids.has(dedupKey)) return;
        if (dedupKey) seenSids.add(dedupKey);
        allJoinedStudents.push(
          Object.assign({}, p, {
            groupId: rId,
            siteName: st.roomMeta.siteName,
            siteLabel: st.roomMeta.siteLabel,
            siteColor: st.roomMeta.siteColor,
            groupJoinedCount: st.joinedCount,
            groupExpectedCount: st.expectedCount
          })
        );
      });
      return {
        roomId: rId,
        meta: st.roomMeta,
        siteName: st.roomMeta.siteName,
        siteLabel: st.roomMeta.siteLabel,
        siteColor: st.roomMeta.siteColor,
        joinedList: st.joinedList,
        bySid: st.bySid,
        joinedCount: st.joinedCount,
        expectedCount: st.expectedCount
      };
    });

    allJoinedStudents.sort((a, b) => (Number(b.joinedWallMs) || 0) - (Number(a.joinedWallMs) || 0));

    return {
      modCode: effMod,
      groups,
      totalJoined,
      totalExpected,
      allJoinedStudents
    };
  }

  /* ---------- 6. Faculty CSV Attendance Export ---------- */
  function closeResetCheckinConfirmModal() {}

  function openResetCheckinConfirmModal() {}

  function exportRoomCheckinCsv(modCodeOpt, roomIdOpt) {
    if (typeof document === "undefined") return;
    const effMod = /^HS[1-6]$/i.test(String(modCodeOpt || "")) ? String(modCodeOpt).toUpperCase() : "HS1";
    const isAllFieldSites =
      isFieldSiteBreakoutModule(effMod) &&
      (roomIdOpt === 0 || roomIdOpt === "0" || roomIdOpt === "ALL" || roomIdOpt === undefined || roomIdOpt === null);

    if (isAllFieldSites) {
      const allStats = getAllFieldSiteGroupsLiveStats(effMod);
      const rows = [
        [
          "ลำดับ",
          "รหัสนักศึกษา",
          "เลขท้าย 3 ตัว",
          "ชื่อ-นามสกุล",
          "ชื่อเล่น",
          "กลุ่มพื้นที่ภาคสนาม",
          "ยอด Check-in กลุ่ม",
          "สถานะ Check-in",
          "เวลา Check-in"
        ]
      ];
      let seq = 0;
      allStats.groups.forEach((g) => {
        g.meta.assignedStudents.forEach((stu) => {
          seq += 1;
          const sid = String(stu.id || "");
          const pres = g.bySid.get(sid);
          const timeStr =
            pres && pres.joinedWallMs
              ? new Date(pres.joinedWallMs).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
              : "";
          rows.push([
            String(seq),
            sid,
            sid.slice(-3),
            stu.fullName || stu.name || "",
            stu.nickname || "",
            g.siteLabel,
            `${g.joinedCount}/${g.expectedCount}`,
            pres ? "Check-in แล้ว (ออนไลน์)" : "ยังไม่ Check-in",
            timeStr
          ]);
        });
      });

      const csvText =
        "\uFEFF" +
        rows
          .map((r) =>
            r
              .map((cell) => {
                const s = String(cell == null ? "" : cell).replace(/"/g, '""');
                return `"${s}"`;
              })
              .join(",")
          )
          .join("\r\n");

      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Checkin_${effMod}_All_9_Fieldwork_Groups_2C2-03.csv`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 1200);
      return;
    }

    const meta = getRoomMeta(effMod, roomIdOpt);
    const stats = getLiveRoomJoinedStats(meta.roomId, meta.modCode);
    const rows = [
      [
        "ลำดับ",
        "รหัสนักศึกษา",
        "เลขท้าย 3 ตัว",
        "ชื่อ-นามสกุล",
        "ชื่อเล่น",
        meta.isFieldSiteMode ? "กลุ่มพื้นที่ภาคสนาม" : "ห้องอภิปราย",
        "สถานะออนไลน์",
        "เวลาเริ่มออนไลน์"
      ]
    ];

    meta.assignedStudents.forEach((stu, idx) => {
      const sid = String(stu.id || "");
      const pres = stats.bySid.get(sid);
      const timeStr =
        pres && pres.joinedWallMs
          ? new Date(pres.joinedWallMs).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
          : "";
      rows.push([
        String(idx + 1),
        sid,
        sid.slice(-3),
        stu.fullName || stu.name || "",
        stu.nickname || "",
        `${meta.pinCode} (${meta.roomCode})`,
        pres ? "ออนไลน์" : "ออฟไลน์",
        timeStr
      ]);
    });

    // Also include any guest students from other rooms currently online in this room
    stats.joinedList.forEach((p) => {
      const sid = String(p.studentId || "");
      if (sid && meta.assignedStudents.some((s) => String(s.id) === sid)) return;
      const timeStr = p.joinedWallMs
        ? new Date(p.joinedWallMs).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
        : "";
      rows.push([
        "เพิ่มเติม",
        sid || p.participantId || "",
        p.shortNo || (sid ? sid.slice(-3) : ""),
        p.fullName || p.name || "",
        p.nickname || "",
        `${meta.pinCode} (${meta.roomCode})`,
        "ออนไลน์ (ต่างกลุ่ม)",
        timeStr
      ]);
    });

    const csvText =
      "\uFEFF" +
      rows
        .map((r) =>
          r
            .map((cell) => {
              const s = String(cell == null ? "" : cell).replace(/"/g, '""');
              return `"${s}"`;
            })
            .join(",")
        )
        .join("\r\n");

    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Online_${meta.modCode}_Room${meta.roomId}_${meta.cleanRoomSlug}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1200);
  }

  /* ---------- 7. Full-Screen Giant QR Lightbox ---------- */
  let qrModalUnsub = null;

  function closeRoomQrZoomModal() {
    if (typeof document === "undefined") return;
    const bd = document.getElementById("hsdRoomQrZoomModal");
    if (bd) bd.hidden = true;
    if (qrModalUnsub) {
      qrModalUnsub();
      qrModalUnsub = null;
    }
  }

  function openRoomQrZoomModal(modCodeOpt, roomIdOpt) {
    if (typeof document === "undefined") return;
    const live = root && root.RACM_LIVE_CLASSROOM;
    const effMod = /^HS[1-6]$/i.test(String(modCodeOpt || "")) ? String(modCodeOpt).toUpperCase() : "HS1";
    const isSharedFieldQr = isFieldSiteBreakoutModule(effMod);
    const effRoom = clampRoomId(roomIdOpt || (live ? live.getRoomId() : 1), effMod);
    const meta = getRoomMeta(effMod, effRoom);
    const isFaculty = root.PORTAL_ROLE === "faculty";

    if (isFaculty && !isSharedFieldQr && live && live.getRoomId() !== effRoom) {
      live.setRoom(effRoom, false);
    }

    let bd = document.getElementById("hsdRoomQrZoomModal");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "hsdRoomQrZoomModal";
      bd.className = "hsd-qr-zoom-backdrop hsd-no-print";
      bd.setAttribute("role", "dialog");
      bd.setAttribute("aria-modal", "true");
      bd.addEventListener("click", (ev) => {
        if (ev.target === bd) closeRoomQrZoomModal();
      });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && bd && !bd.hidden) {
          closeRoomQrZoomModal();
        }
      });
      document.body.appendChild(bd);
    }

    function renderDialog() {
      const qrSvg = buildQrSvg(
        meta.studentQrUrl,
        "is-giant-modal-qr",
        isSharedFieldQr
          ? `QR Code รวมทั้ง 9 กลุ่มพื้นที่ภาคสนาม คาบ ${meta.modCode}`
          : `QR Code เข้าห้อง ${meta.pinCode} ห้อง ${meta.roomCode}`
      );

      let liveBoxInnerHtml = "";
      if (isSharedFieldQr) {
        const allStats = getAllFieldSiteGroupsLiveStats(meta.modCode);
        const groupChipsHtml = allStats.groups
          .map((g) => {
            const hasIn = g.joinedCount > 0;
            return `<span class="hsd-qr-zoom-group-cnt-pill${hasIn ? " has-joined" : ""}" style="--grp-color:${escHtml(g.siteColor)}"><span class="hsd-ans-group-dot"></span><span>${escHtml(g.siteLabel)}</span><strong>${g.joinedCount}/${g.expectedCount}</strong></span>`;
          })
          .join("");
        const stuPillsHtml = allStats.allJoinedStudents.length
          ? allStats.allJoinedStudents
              .map((p) => {
                const sNo = p.shortNo || (p.studentId ? String(p.studentId).slice(-3) : "");
                return `<span class="hsd-qr-zoom-stu-pill is-group-colored" style="--grp-color:${escHtml(p.siteColor)}"><span class="hsd-ans-group-dot"></span><strong>${escHtml(sNo)} ${escHtml(p.nickname || p.fullName || "")}</strong><span class="hsd-qr-zoom-stu-gbadge">${escHtml(p.siteLabel)} (${p.groupJoinedCount}/${p.groupExpectedCount})</span></span>`;
              })
              .join("")
          : `<span class="hsd-qr-zoom-blank-hint">✨ Blank Live Lobby — รอนักศึกษาทั้ง 9 กลุ่มสแกน QR และกดรหัส 3 ตัวท้ายเพื่อ Check-in…</span>`;

        liveBoxInnerHtml = `
          <div class="hsd-qr-zoom-live-count">🟢 Check-in รวมทั้ง 9 กลุ่มตอนนี้ ${allStats.totalJoined} / ${allStats.totalExpected} คน</div>
          <div class="hsd-qr-zoom-group-cnt-row">${groupChipsHtml}</div>
          <div class="hsd-qr-zoom-live-pills">${stuPillsHtml}</div>
        `;
      } else {
        const stats = getLiveRoomJoinedStats(meta.roomId, meta.modCode);
        const pillsHtml = stats.joinedList.length
          ? stats.joinedList
              .map((p) => {
                const sNo = p.shortNo || (p.studentId ? String(p.studentId).slice(-3) : "");
                return `<span class="hsd-qr-zoom-stu-pill">🟢 ${escHtml(sNo)} ${escHtml(p.nickname || p.fullName || "")}</span>`;
              })
              .join("")
          : `<span style="font-size:13px;opacity:0.8">รอนักศึกษาเปิดหน้าสไลด์ห้องนี้ (เปิดแท็บค้างไว้ = ออนไลน์ทันที)…</span>`;
        liveBoxInnerHtml = `
          <div class="hsd-qr-zoom-live-count">🟢 ออนไลน์ในห้อง ${escHtml(meta.roomCode)} ตอนนี้ ${stats.joinedCount} / ${stats.expectedCount} คน</div>
          <div class="hsd-qr-zoom-live-pills">${pillsHtml}</div>
        `;
      }

      const pinHeadText = isSharedFieldQr
        ? `📍 ${escHtml(meta.modCode)} · ลิงก์เดียว & QR Code อันเดียวทั้ง 9 กลุ่มพื้นที่ (ไม่ต้องแยก Breakout Room)`
        : `📍 ${escHtml(meta.pinCode)} · ห้องอภิปรายที่ ${meta.roomId}`;
      const roomInfoText = isSharedFieldQr
        ? `รวม 9 กลุ่มพื้นที่ภาคสนาม (1.กุฉินารายณ์ – 9.อุ้มผาง) · ห้อง ${escHtml(meta.physicalRoom)} · อ.ผู้สอน: ${escHtml(meta.instructor)}`
        : `ห้อง ${escHtml(meta.roomCode)} · อ.ประจำห้อง: ${escHtml(meta.instructor)}`;
      const copyBtnLabel = isSharedFieldQr ? `📋 คัดลอกลิงก์เดียวสไลด์ ${meta.modCode}` : `📋 คัดลอกลิงก์ห้อง ${meta.roomCode}`;

      bd.innerHTML = `
        <div class="hsd-qr-zoom-dialog">
          <div class="hsd-qr-zoom-top-bar">
            <button type="button" class="btn sm is-modal-top-close" id="hsdQrZoomTopCloseBtn" data-modal-close="1">✕ ปิดหน้าต่าง</button>
          </div>
          <div class="hsd-qr-zoom-box">${qrSvg}</div>
          <div class="hsd-qr-zoom-meta">
            <div class="hsd-qr-zoom-meta-head" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px">
              <span class="hsd-qr-zoom-pin">${pinHeadText}</span>
              <div class="racm-unav-pair is-compact" role="navigation" aria-label="ปุ่มย้อนกลับและหน้าหลักใหญ่">
                <button type="button" class="racm-unav-btn is-back" data-racm-nav="back" title="ย้อนกลับ 1 หน้าก่อนหน้านี้"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg><span class="racm-unav-lbl">ย้อนกลับ</span></button>
                <button type="button" class="racm-unav-btn is-home" data-racm-nav="home" title="กลับหน้าหลักใหญ่พอร์ทัล RACM 303"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg><span class="racm-unav-lbl">หน้าหลักใหญ่</span></button>
              </div>
            </div>
            <h3 class="hsd-qr-zoom-title">Case Discussion: ${escHtml(meta.modCode)}</h3>
            <div class="hsd-qr-zoom-room">${roomInfoText}</div>
            <div class="ppt-ok-qr-steps" style="text-align:left">
              <div class="ppt-ok-qr-step"><span class="ppt-ok-qr-step-num">1</span><span>${
                isSharedFieldQr
                  ? `ใช้กล้องมือถือหรือ LINE สแกน <strong>QR Code อันเดียวกัน</strong> (ลิงก์เดียวทั้ง 9 กลุ่ม ไม่ต้องแยก Breakout Room)`
                  : `ใช้กล้องมือถือหรือ LINE สแกน <strong>QR Code ประจำห้อง ${escHtml(meta.roomCode)}</strong> ด้านซ้าย`
              }</span></div>
              <div class="ppt-ok-qr-step"><span class="ppt-ok-qr-step-num">2</span><span>${
                isSharedFieldQr
                  ? `เริ่มจาก <strong>Blank Live Lobby</strong> — ไปกดเลข <strong>รหัส 3 ตัวท้ายใน Slide</strong> เพื่อจัดเข้ากลุ่มพื้นที่ตัวเองตามสีและนับยอดกลุ่มทันที`
                  : `กรอกรหัส 3 ตัวท้ายครั้งแรกครั้งเดียว — <strong>เปิดแท็บค้างไว้ = 🟢 ออนไลน์อัตโนมัติ</strong> · ปิดแท็บ/ออกจากหน้า = ⚪ ออฟไลน์ทันที`
              }</span></div>
            </div>
            <div class="hsd-qr-zoom-url" title="${escHtml(meta.studentQrUrl)}">🔗 ${escHtml(meta.studentQrUrl)}</div>
            <div class="hsd-qr-zoom-live-box" id="hsdQrZoomLiveBox">${liveBoxInnerHtml}</div>
            <div class="hsd-qr-zoom-actions">
              <button type="button" class="btn sm primary" id="hsdQrZoomCopyBtn">${escHtml(copyBtnLabel)}</button>
              <a class="btn sm teal" href="${escHtml(meta.studentQrUrl)}" target="_blank" rel="noopener">↗ เปิดสไลด์ นศพ. (${escHtml(isSharedFieldQr ? `${meta.modCode} · ลิงก์เดียวรวม 9 กลุ่ม` : (meta.htmlFile || meta.pinCode))})</a>
              ${isFaculty && meta.hasDedicatedHtml ? `<button type="button" class="btn sm" id="hsdQrZoomCopyFacBtn">🔴 คัดลอกลิงก์ PPT อาจารย์ (${escHtml(meta.htmlFile)})</button>` : ""}
              ${isFaculty ? `<button type="button" class="btn sm" id="hsdQrZoomCsvBtn">📥 ส่งออกรายชื่อ Check-in (.csv)</button>` : ""}
              <button type="button" class="btn sm" id="hsdQrZoomCloseBtn">✕ ปิดหน้าต่าง (Esc)</button>
            </div>
          </div>
        </div>
      `;

      const copyBtn = bd.querySelector("#hsdQrZoomCopyBtn");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(meta.studentQrUrl).then(() => {
              copyBtn.textContent = "✓ คัดลอกลิงก์แล้ว!";
              setTimeout(() => {
                if (copyBtn.isConnected) copyBtn.textContent = copyBtnLabel;
              }, 1500);
            }).catch(() => {});
          }
        });
      }
      const copyFacBtn = bd.querySelector("#hsdQrZoomCopyFacBtn");
      if (copyFacBtn) {
        copyFacBtn.addEventListener("click", () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(meta.facultyRoomFullUrl).then(() => {
              copyFacBtn.textContent = "✓ คัดลอกลิงก์ PPT อาจารย์แล้ว!";
              setTimeout(() => {
                if (copyFacBtn.isConnected) copyFacBtn.textContent = `🔴 คัดลอกลิงก์ PPT อาจารย์ (${meta.htmlFile})`;
              }, 1500);
            }).catch(() => {});
          }
        });
      }
      const csvBtn = bd.querySelector("#hsdQrZoomCsvBtn");
      if (csvBtn) {
        csvBtn.addEventListener("click", () => exportRoomCheckinCsv(meta.modCode, isSharedFieldQr ? 0 : meta.roomId));
      }
      bd.querySelectorAll("#hsdQrZoomCloseBtn, #hsdQrZoomTopCloseBtn").forEach((btn) => {
        btn.addEventListener("click", () => closeRoomQrZoomModal());
      });
    }

    renderDialog();
    bd.hidden = false;

    if (qrModalUnsub) qrModalUnsub();
    if (live && typeof live.on === "function") {
      qrModalUnsub = live.on("presence", () => {
        if (!bd.hidden) renderDialog();
      });
    }
  }

  let idlePinFieldSeq = 0;
  let lastGlobalTabKeyMs = 0;
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener(
      "keydown",
      (ev) => {
        if (ev && ev.key === "Tab") lastGlobalTabKeyMs = Date.now();
      },
      true
    );
  }

  function applyIdlePinInputGuards(el, namePrefix) {
    if (!el) return;
    idlePinFieldSeq += 1;
    el.name = `${namePrefix || "racm_pin"}_${Date.now().toString(36)}_${idlePinFieldSeq}`;
    el.autocomplete = "off";
    el.spellcheck = false;
    el.autocapitalize = "off";
    el.defaultValue = "";
    el.setAttribute("autocomplete", "off");
    el.setAttribute("autocorrect", "off");
    el.setAttribute("aria-autocomplete", "none");
    el.setAttribute("data-form-type", "other");
    el.setAttribute("data-lpignore", "true");
    el.setAttribute("data-1p-ignore", "true");
  }

  /* ---------- 8. Dedicated 6-Room PPT, 16:9 Blank Worksheet PDF & 3-Digit Room-Lock Section (HS1–HS6) ---------- */
  function buildSixRoomPptsSectionDOM(modCodeOpt, opts) {
    const cfg = opts || {};
    let modCode = /^HS[1-6]$/i.test(String(modCodeOpt || "")) ? String(modCodeOpt).toUpperCase() : "HS1";
    const isFaculty = root.PORTAL_ROLE === "faculty";
    const activeRoom = Number(cfg.activeRoomId) || 0;

    // Remember returning student profile from localStorage (no auto-clear); input stays unfocused until user taps
    let pinQuery = "";
    let lockedStudent = !isFaculty
      ? (cfg.myStudent && cfg.myStudent.id ? cfg.myStudent : getSavedStudentFromStorage())
      : null;
    let manualUnlockedAll = false;
    let needIdPromptMsg = "";
    let userEngagedPin = false;

    const sec = document.createElement("section");
    sec.className = "hsd-six-room-ppts-section hsd-no-print";
    sec.setAttribute("data-hsd-pin-resettable", "1");
    sec.setAttribute("aria-label", `เข้าห้องย่อย Breakout Room และดาวน์โหลดใบงาน 16:9 PDF ประจำคาบ ${modCode}`);

    const head = document.createElement("div");
    head.className = "hsd-srp-head";
    const headLeft = document.createElement("div");
    headLeft.className = "hsd-srp-head-copy";
    const headRight = document.createElement("div");
    headRight.className = "hsd-srp-central-pdf-bar";
    head.append(headLeft, headRight);
    sec.appendChild(head);

    if (cfg.allowModuleSwitch) {
      const modStrip = document.createElement("div");
      modStrip.className = "hsd-srp-mod-strip";
      ["HS1", "HS2", "HS3", "HS4", "HS5", "HS6"].forEach((mc) => {
        const mb = document.createElement("button");
        mb.type = "button";
        mb.className = `hsd-srp-mod-pill${mc === modCode ? " is-active" : ""}`;
        mb.dataset.srpMod = mc;
        mb.textContent = `คาบ ${mc}`;
        mb.addEventListener("click", () => {
          if (modCode === mc) return;
          modCode = mc;
          modStrip.querySelectorAll(".hsd-srp-mod-pill").forEach((el) => {
            el.classList.toggle("is-active", el.dataset.srpMod === modCode);
          });
          syncSectionUI();
          if (typeof cfg.onModuleChange === "function") {
            cfg.onModuleChange(modCode);
          }
        });
        modStrip.appendChild(mb);
      });
      sec.appendChild(modStrip);
    }

    // 3-Digit Student ID Lookup & Breakout Room Entry Bar
    const lockBar = document.createElement("div");
    lockBar.className = "hsd-srp-pin-lock-bar";

    const lockFormCol = document.createElement("div");
    lockFormCol.className = "hsd-srp-pin-form-col";
    const lockLabel = document.createElement("label");
    lockLabel.className = "hsd-srp-pin-label";
    const inputRow = document.createElement("div");
    inputRow.className = "hsd-srp-pin-input-row";

    const pinInput = document.createElement("input");
    pinInput.type = "text";
    pinInput.inputMode = "numeric";
    applyIdlePinInputGuards(pinInput, "racm_srp_pin");
    pinInput.maxLength = 24;
    pinInput.className = "hsd-srp-pin-input";
    pinInput.placeholder = "กรอกรหัส 3 ตัวท้าย (เช่น 018)…";
    pinInput.value = "";

    const markUserEngaged = () => {
      userEngagedPin = true;
    };
    pinInput.addEventListener("pointerdown", markUserEngaged, { passive: true });
    pinInput.addEventListener("mousedown", markUserEngaged, { passive: true });
    pinInput.addEventListener("touchstart", markUserEngaged, { passive: true });
    pinInput.addEventListener("click", markUserEngaged, { passive: true });

    const clearPinBtn = document.createElement("button");
    clearPinBtn.type = "button";
    clearPinBtn.className = "hsd-srp-pin-clear-btn";
    clearPinBtn.textContent = "🔄 สลับรหัส";
    clearPinBtn.hidden = true;

    inputRow.append(pinInput, clearPinBtn);
    lockFormCol.append(lockLabel, inputRow);

    const lockResultCol = document.createElement("div");
    lockResultCol.className = "hsd-srp-lock-result";

    lockBar.append(lockFormCol, lockResultCol);
    sec.appendChild(lockBar);

    const siteStrip = document.createElement("div");
    siteStrip.className = "hsd-srp-site-strip";
    siteStrip.hidden = true;
    sec.appendChild(siteStrip);

    const grid = document.createElement("div");
    grid.className = "hsd-srp-grid";
    sec.appendChild(grid);

    function commitStudentProfileAndNavigate(rId, stuObj) {
      const targetRoom = stuObj ? getStudentAssignedRoom(stuObj, modCode) : clampRoomId(rId, modCode);
      const meta = getRoomMeta(modCode, targetRoom);
      if (stuObj && stuObj.id) {
        saveStepPinPrefillStudent(stuObj);
        if (!isFaculty) {
          markStudentCheckedIn(modCode, targetRoom, stuObj, 0, { skipLiveBroadcast: true });
          if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
            try {
              root.RACM_PORTAL_API.applyMyStudent(stuObj, true);
            } catch (_) {}
          }
        }
      }
      if (isFaculty) {
        if (!meta.hasDedicatedHtml && typeof cfg.onOpenRoomPpt === "function") {
          cfg.onOpenRoomPpt(targetRoom, modCode, stuObj || null);
          return;
        }
        window.location.href = meta.facultyRoomHref;
        return;
      }
      if (typeof cfg.onGoCheckinRoom === "function" && !meta.hasDedicatedHtml) {
        cfg.onGoCheckinRoom(modCode, targetRoom, stuObj || null);
        return;
      }
      if (meta.hasDedicatedHtml) {
        window.location.href = buildStudentCheckinHrefWithSid(modCode, targetRoom, stuObj);
        return;
      }
      if (typeof cfg.onOpenRoomPpt === "function") {
        cfg.onOpenRoomPpt(targetRoom, modCode, stuObj || null);
        return;
      }
      window.location.href = buildStudentCheckinHrefWithSid(modCode, targetRoom, stuObj);
    }

    function resolveFromPinQuery(rawVal) {
      const q = String(rawVal || "").trim();
      manualUnlockedAll = false;
      needIdPromptMsg = "";
      if (!q) {
        lockedStudent = !isFaculty ? getSavedStudentFromStorage() : null;
        return;
      }
      const digits = q.replace(/\D/g, "");
      if (/^\d{1,2}$/.test(q)) {
        lockedStudent = null;
        return;
      }
      const res = matchStudentsBy3DigitPin(q, 1, modCode);
      if (res.all.length === 1) {
        lockedStudent = res.all[0];
      } else if (lockedStudent && !res.all.some((s) => s.id === lockedStudent.id)) {
        lockedStudent = null;
      } else if (!digits && res.all.length !== 1) {
        lockedStudent = null;
      }
    }

    pinInput.addEventListener("focus", () => {
      if (!userEngagedPin && Date.now() - lastGlobalTabKeyMs > 400) {
        if (typeof pinInput.blur === "function") pinInput.blur();
        return;
      }
      userEngagedPin = true;
      alignGateInputAboveMobileKeyboard(pinInput);
    });

    pinInput.addEventListener("input", () => {
      if (!userEngagedPin && document.activeElement !== pinInput) {
        pinInput.value = "";
        pinQuery = "";
        lockedStudent = !isFaculty ? getSavedStudentFromStorage() : null;
        return;
      }
      userEngagedPin = true;
      pinQuery = pinInput.value;
      resolveFromPinQuery(pinQuery);
      syncSectionUI();
      alignGateInputAboveMobileKeyboard(pinInput);
    });

    pinInput.addEventListener("keydown", (ev) => {
      userEngagedPin = true;
      if (ev.key === "Enter") {
        ev.preventDefault();
        const trimmed = pinInput.value.trim();
        if (/^\d{1,3}$/.test(trimmed)) {
          pinQuery = trimmed.padStart(3, "0");
          pinInput.value = pinQuery;
          const res = matchStudentsBy3DigitPin(pinQuery, 1, modCode);
          if (res.all.length === 1) {
            lockedStudent = res.all[0];
            syncSectionUI();
            const targetRoom = getStudentAssignedRoom(lockedStudent, modCode);
            commitStudentProfileAndNavigate(targetRoom, lockedStudent);
            return;
          }
          syncSectionUI();
        } else if (lockedStudent) {
          const targetRoom = getStudentAssignedRoom(lockedStudent, modCode);
          commitStudentProfileAndNavigate(targetRoom, lockedStudent);
        }
      }
    });

    sec._resetPinState = () => {
      userEngagedPin = false;
      pinQuery = "";
      pinInput.value = "";
      lockedStudent = null;
      manualUnlockedAll = false;
      needIdPromptMsg = "";
      if (document.activeElement === pinInput && typeof pinInput.blur === "function") {
        pinInput.blur();
      }
      syncSectionUI();
    };

    sec._refreshSavedPinState = () => {
      if (!userEngagedPin) {
        pinQuery = "";
        pinInput.value = "";
        lockedStudent = !isFaculty ? getSavedStudentFromStorage() : null;
        syncSectionUI();
      }
    };

    sec._focusPinInputWithPrompt = (msgText) => {
      userEngagedPin = true;
      needIdPromptMsg = msgText || "🔑 กรุณากรอกรหัสนักศึกษา 3 ตัวท้ายด้านซ้าย แล้วกดยืนยันเพื่อเข้าสู่ Breakout Room ที่ถูกต้องของคุณ";
      syncSectionUI();
      if (typeof pinInput.focus === "function") pinInput.focus({ preventScroll: true });
      alignGateInputAboveMobileKeyboard(pinInput);
      if (typeof pinInput.scrollIntoView === "function" && !document.body.classList.contains("is-mobile-kbd-open")) {
        pinInput.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };

    clearPinBtn.addEventListener("click", () => {
      userEngagedPin = false;
      pinQuery = "";
      pinInput.value = "";
      lockedStudent = null;
      manualUnlockedAll = false;
      needIdPromptMsg = "";
      clearStepPinPrefillStudent();
      if (!isFaculty && root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.clearAllPersonalization === "function") {
        root.RACM_PORTAL_API.clearAllPersonalization({ keepCurrentTab: true, skipRenderHsd: true });
      }
      syncSectionUI();
      if (document.activeElement === pinInput && typeof pinInput.blur === "function") {
        pinInput.blur();
      }
    });

    requestAnimationFrame(() => {
      if (!userEngagedPin) {
        if (pinInput.value) {
          pinInput.value = "";
          pinQuery = "";
          lockedStudent = !isFaculty ? getSavedStudentFromStorage() : null;
          syncSectionUI();
        }
        if (document.activeElement === pinInput && typeof pinInput.blur === "function") {
          pinInput.blur();
        }
      }
    });

    function syncSectionUI() {
      const cPdf = getCentralPdfMeta(modCode);
      const isFieldMode = isFieldSiteBreakoutModule(modCode);
      const roomIds = getModuleRoomIds(modCode);
      const isRoomLocked = Boolean(!isFieldMode && lockedStudent && !manualUnlockedAll);
      const lockedRoomId = isRoomLocked ? getStudentAssignedRoom(lockedStudent, modCode) : 0;
      const fallbackMyStu = cfg.myStudent && cfg.myStudent.id ? cfg.myStudent : null;
      const myDiscRoom =
        lockedRoomId ||
        (fallbackMyStu
          ? getStudentAssignedRoom(fallbackMyStu, modCode)
          : isFaculty && !isFieldMode
          ? Number(cfg.myStudentDisc) || 0
          : 0);

      const openUnifiedHs6Slide = () => {
        const uMeta = getRoomMeta(modCode, 1);
        if (isFaculty) {
          if (typeof cfg.onOpenRoomPpt === "function") {
            cfg.onOpenRoomPpt(0, modCode, null);
            return;
          }
          window.location.href = uMeta.facultyRoomHref;
          return;
        }
        if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.openHsDiscussion === "function") {
          root.RACM_PORTAL_API.openHsDiscussion(modCode);
          return;
        }
        if (typeof cfg.onOpenRoomPpt === "function") {
          cfg.onOpenRoomPpt(0, modCode, null);
          return;
        }
        window.location.href = uMeta.studentRoomHref;
      };

      headLeft.innerHTML = `
        <h4 class="hsd-srp-title">${
          isFaculty
            ? isFieldMode
              ? `📊 ห้องเรียนรวมสไลด์เดียว (ลิงก์เดียว &amp; QR เดียว) — Case Discussion: ${escHtml(modCode)} (รวม 9 กลุ่มพื้นที่ · ห้อง 2C2-03)`
              : `📊 เลือกห้องเรียน PPT, ใบงานเปล่า 16:9 (.PDF) &amp; Live Lobby — Case Discussion: ${escHtml(modCode)} (ครบ 6 ห้อง)`
            : isFieldMode
            ? `📱 ห้องเรียนรวม ${escHtml(modCode)} (ลิงก์เดียว &amp; QR Code อันเดียว · ไม่ต้องแยก Breakout Room)`
            : `🚪 เข้าห้องย่อย Breakout Room — Case Discussion: ${escHtml(modCode)} (Room 1–6)`
        }</h4>
        <p class="hsd-srp-sub">${
          isFieldMode
            ? `ทั้ง 9 กลุ่มพื้นที่ภาคสนามใช้ลิงก์เดียวกันและ QR Code อันเดียว (ห้อง 2C2-03) · เริ่มจาก Blank Live Lobby แล้วไปกดเลขรหัส 3 ตัวท้ายใน Slide เพื่อจัดกลุ่มตามพื้นที่ตัวเองอัตโนมัติ`
            : isFaculty
            ? `แต่ละห้องมีสไลด์ 16:9 แยกห้อง (Room 1–6), สถานะออนไลน์เรียลไทม์แบบ Google Docs, QR Code ประจำห้อง และไฟล์ .PDF ใบงานเปล่า 16:9 ชุดเดียวใช้ร่วมกันทั้งคาบ`
            : `เปิดหน้าสไลด์ค้างไว้ = 🟢 ออนไลน์อัตโนมัติ · ปิดแท็บหรือออกจากหน้าสไลด์ = ⚪ ออฟไลน์ทันที (จำรหัสในเบราว์เซอร์ ไม่ต้องกรอกใหม่ทุกคาบ)`
        }</p>
      `;

      const akBtnUnlocked = Boolean(isFaculty || cPdf.answerKeyUnlocked);
      headRight.innerHTML =
        (isFieldMode
          ? `<button type="button" class="hsd-srp-central-pdf-btn is-shared-qr" data-open-shared-hs6-qr="1" title="แสดง QR Code อันเดียวสำหรับทั้ง 9 กลุ่มพื้นที่ภาคสนาม (${escHtml(modCode)})">📱 QR อันเดียวรวม 9 กลุ่ม (${escHtml(modCode)})</button>`
          : "") +
        `<a class="hsd-srp-central-pdf-btn is-mod" href="${escHtml(cPdf.modulePdfHref)}" download="${escHtml(cPdf.modulePdfFileName)}" title="ดาวน์โหลดไฟล์ PDF ใบงานเปล่าประจำคาบ ${escHtml(modCode)} (16:9 Optimal Font)">⬇ PDF ใบงานเปล่า ${escHtml(modCode)} (16:9)</a>` +
        (akBtnUnlocked
          ? `<a class="hsd-srp-central-pdf-btn is-all" href="${escHtml(cPdf.answerKeyPdfHref)}" download="${escHtml(cPdf.answerKeyPdfFileName)}" title="ดาวน์โหลด ${escHtml(cPdf.answerKeyPdfFileName)} — เฉลยแนวคำตอบมาตรฐาน &amp; Key Takeaways ประจำคาบ ${escHtml(modCode)} (16:9)">⬇ PDF พร้อม Answer Key คาบ ${escHtml(modCode)} (16:9)</a>`
          : `<button type="button" class="hsd-srp-central-pdf-btn is-all is-locked-ak" data-locked-ak-btn="1" title="ไฟล์ ${escHtml(cPdf.answerKeyPdfFileName)} จะเปิดให้ดาวน์โหลดหลังจบคาบเรียน (${escHtml(cPdf.unlockAfterLabel)})" style="opacity:0.78;cursor:not-allowed;background:#f8fafc;border:1.5px dashed #94a3b8;color:#475569;font-family:inherit;">🔒 PDF พร้อม Answer Key คาบ ${escHtml(modCode)} (เปิด ${escHtml(cPdf.unlockShortLabel)})</button>`);
      const sharedQrBtn = headRight.querySelector("[data-open-shared-hs6-qr]");
      if (sharedQrBtn) {
        sharedQrBtn.addEventListener("click", () => openRoomQrZoomModal(modCode, 1));
      }
      const lockedAkBtn = headRight.querySelector("[data-locked-ak-btn]");
      if (lockedAkBtn) {
        lockedAkBtn.addEventListener("click", () => {
          if (root && typeof root.alert === "function") {
            root.alert(`🔒 เฉลย Answer Key คาบ ${modCode} (${cPdf.answerKeyPdfFileName}) จะเปิดให้ดาวน์โหลดหลังจบคาบอภิปราย (${cPdf.unlockAfterLabel})`);
          }
        });
      }

      // For HS6 unified single-link mode, students enter their 3-digit ID inside Slide 1 directly (no Breakout Room lock gate!)
      lockBar.hidden = isFieldMode;

      lockLabel.innerHTML = isFaculty
        ? `🔑 <span>ค้นหานักศึกษาด้วยรหัส <strong>3 ตัวท้าย</strong> เพื่อตรวจห้องย่อยตามตาราง <strong>${escHtml(modCode)}</strong></span>`
        : lockedStudent
        ? `🔑 <span>จำโปรไฟล์ของคุณแล้ว — กดปุ่มเข้าห้องด้านขวาเพื่อ <strong>🟢 ออนไลน์ทันที</strong> (หรือพิมพ์รหัสใหม่หากต้องการสลับผู้ใช้)</span>`
        : `🔑 <span>กรอกรหัสนักศึกษา <strong>3 ตัวท้าย</strong> ครั้งเดียว → เข้าสู่ Breakout Room (${escHtml(modCode)}) และออนไลน์อัตโนมัติ</span>`;
      clearPinBtn.hidden = !pinQuery && !lockedStudent;

      // Render Lock Result Zone (HS1–HS5)
      lockResultCol.replaceChildren();
      const trimmed = String(pinQuery || "").trim();

      if (!isFieldMode && lockedStudent) {
        const sNo = String(lockedStudent.id).slice(-3);
        const stuRoom = getStudentAssignedRoom(lockedStudent, modCode);
        const lMeta = getRoomMeta(modCode, stuRoom);
        const stuStats = getLiveRoomJoinedStats(stuRoom, modCode);
        const myLivePres = stuStats.bySid.get(String(lockedStudent.id));
        const liveTxt = myLivePres ? " · 🟢 ออนไลน์ในห้องอยู่ตอนนี้" : "";
        lockBar.classList.add("is-locked-ready");

        const pillAssignedText = manualUnlockedAll
          ? `🔓 แสดงครบ ${roomIds.length} ห้อง`
          : `Breakout Room ห้อง ${stuRoom} (${escHtml(lMeta.roomCode)})`;
        const detailLineHtml = `📍 กลุ่มอภิปรายที่ ${stuRoom} · <strong>ห้อง ${escHtml(lMeta.roomCode)}</strong> · อ.ประจำห้อง: ${escHtml(lMeta.instructor)}`;

        const infoDiv = document.createElement("div");
        infoDiv.className = "hsd-srp-lock-matched-info";
        infoDiv.innerHTML =
          `<div class="hsd-srp-lock-badge-row">` +
          `<span class="hsd-srp-lock-pill">${pillAssignedText}</span>` +
          `<strong>รหัส ${escHtml(lockedStudent.id)} (ท้าย ${escHtml(sNo)}) · ${escHtml(lockedStudent.nickname ? `${lockedStudent.nickname} (${lockedStudent.fullName || lockedStudent.name})` : (lockedStudent.fullName || lockedStudent.name))}${escHtml(liveTxt)}</strong>` +
          `</div>` +
          `<div class="hsd-srp-lock-room-detail">${detailLineHtml}</div>`;

        const ctaWrap = document.createElement("div");
        ctaWrap.className = "hsd-srp-lock-cta-wrap";

        const goCheckinBtn = document.createElement("button");
        goCheckinBtn.type = "button";
        goCheckinBtn.className = "hsd-srp-go-checkin-btn";
        goCheckinBtn.textContent = isFaculty
          ? `▶ เปิด PPT ห้อง ${stuRoom} (${lMeta.roomCode}) →`
          : `▶ เข้าห้องของฉัน: Breakout Room ห้อง ${stuRoom} (${lMeta.roomCode}) →`;
        goCheckinBtn.addEventListener("click", () => commitStudentProfileAndNavigate(stuRoom, lockedStudent));

        const newWinHref = isFaculty
          ? lMeta.facultyRoomHref
          : buildStudentCheckinHrefWithSid(modCode, stuRoom, lockedStudent);
        const openNewWinA = document.createElement("a");
        openNewWinA.className = "hsd-srp-act-btn is-new-win-btn";
        openNewWinA.href = newWinHref;
        openNewWinA.target = "_blank";
        openNewWinA.rel = "noopener";
        openNewWinA.textContent = `↗ เปิดหน้าต่างใหม่`;
        openNewWinA.title = `เปิด Breakout Room ห้อง ${stuRoom} (${lMeta.roomCode}) ในแท็บ/หน้าต่างใหม่`;
        openNewWinA.addEventListener("click", () => {
          saveStepPinPrefillStudent(lockedStudent);
          if (!isFaculty) {
            markStudentCheckedIn(modCode, stuRoom, lockedStudent, 0, { skipLiveBroadcast: true });
            if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
              try {
                root.RACM_PORTAL_API.applyMyStudent(lockedStudent, true);
              } catch (_) {}
            }
          }
        });

        ctaWrap.append(goCheckinBtn, openNewWinA);
        if (isFaculty) {
          const toggleAllBtn = document.createElement("button");
          toggleAllBtn.type = "button";
          toggleAllBtn.className = "hsd-srp-unlock-view-btn";
          toggleAllBtn.textContent = manualUnlockedAll ? `🔒 ล็อกเฉพาะห้อง ${stuRoom}` : "ดูครบ 6 ห้อง";
          toggleAllBtn.addEventListener("click", () => {
            manualUnlockedAll = !manualUnlockedAll;
            syncSectionUI();
          });
          ctaWrap.appendChild(toggleAllBtn);
        }
        lockResultCol.append(infoDiv, ctaWrap);
      } else if (!isFieldMode) {
        lockBar.classList.remove("is-locked-ready");
        if (needIdPromptMsg && !trimmed) {
          const err = document.createElement("div");
          err.className = "hsd-srp-lock-err";
          err.textContent = needIdPromptMsg;
          lockResultCol.appendChild(err);
        } else if (!trimmed) {
          const hint = document.createElement("div");
          hint.className = "hsd-srp-lock-idle-hint";
          hint.innerHTML =
            `กรอกเลขรหัสนักศึกษา <strong>3 ตัวท้าย</strong> (เช่น <code>018</code>) ครั้งเดียว → กดปุ่มเข้าสู่ Breakout Room เพื่อออนไลน์อัตโนมัติทันที`;
          lockResultCol.appendChild(hint);
        } else if (/^\d{1,2}$/.test(trimmed)) {
          const padded = trimmed.padStart(3, "0");
          const hint = document.createElement("div");
          hint.className = "hsd-srp-lock-idle-hint";
          hint.innerHTML = `กรอกอีก ${3 - trimmed.length} หลัก (หรือกด <strong>Enter</strong> หากเป็นรหัสท้าย <code>${escHtml(padded)}</code>)`;
          lockResultCol.appendChild(hint);
        } else {
          const res = matchStudentsBy3DigitPin(trimmed, 1, modCode);
          if (res.all.length > 1) {
            const box = document.createElement("div");
            box.className = "hsd-srp-disambig-wrap";
            box.innerHTML = `<div class="hsd-srp-disambig-lbl">พบรหัสท้าย "${escHtml(trimmed)}" ตรงกัน ${res.all.length} คน — แตะเลือกชื่อของคุณเพื่อเข้า Breakout Room ที่ถูกต้อง:</div>`;
            const row = document.createElement("div");
            row.className = "hsd-srp-disambig-row";
            res.all.slice(0, 6).forEach((cand) => {
              const candRoom = getStudentAssignedRoom(cand, modCode);
              const cMeta = getRoomMeta(modCode, candRoom);
              const candRoomDesc = `ห้อง ${candRoom} (${cMeta.roomCode})`;
              const b = document.createElement("button");
              b.type = "button";
              b.className = "hsd-srp-disambig-btn";
              b.innerHTML = `✅ เลือก: ${escHtml(cand.id)} <strong>${escHtml(cand.nickname || cand.name)}</strong> → เข้า Breakout Room ${escHtml(candRoomDesc)}`;
              b.addEventListener("click", () => {
                lockedStudent = cand;
                pinQuery = String(cand.id);
                pinInput.value = pinQuery;
                manualUnlockedAll = false;
                commitStudentProfileAndNavigate(candRoom, cand);
              });
              row.appendChild(b);

              const nw = document.createElement("a");
              nw.className = "hsd-srp-act-btn is-new-win-btn";
              nw.href = isFaculty ? cMeta.facultyRoomHref : buildStudentCheckinHrefWithSid(modCode, candRoom, cand);
              nw.target = "_blank";
              nw.rel = "noopener";
              nw.textContent = `↗ หน้าต่างใหม่ (ห้อง ${candRoom})`;
              nw.addEventListener("click", () => {
                saveStepPinPrefillStudent(cand);
                if (!isFaculty) {
                  markStudentCheckedIn(modCode, candRoom, cand, 0, { skipLiveBroadcast: true });
                  if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
                    try {
                      root.RACM_PORTAL_API.applyMyStudent(cand, true);
                    } catch (_) {}
                  }
                }
              });
              row.appendChild(nw);
            });
            box.appendChild(row);
            lockResultCol.appendChild(box);
          } else {
            const err = document.createElement("div");
            err.className = "hsd-srp-lock-err";
            err.textContent = `ไม่พบรหัส "${trimmed}" ในรายชื่อนักศึกษา 169 คน — กรุณาตรวจสอบรหัส 3 ตัวท้ายอีกครั้ง`;
            lockResultCol.appendChild(err);
          }
        }
      }

      // Render 9 Color-Coded Fieldwork Group Counter Strip for HS6 (clicking any opens the single unified HS6 slide!)
      siteStrip.replaceChildren();
      if (isFieldMode) {
        siteStrip.hidden = false;
        siteStrip.setAttribute("role", "group");
        siteStrip.setAttribute("aria-label", "ยอด Check-in รายกลุ่มพื้นที่ภาคสนาม 1–9 ในสไลด์รวมคาบ HS6");
        roomIds.forEach((rId) => {
          const sMeta = getRoomMeta(modCode, rId);
          const sStats = getLiveRoomJoinedStats(rId, modCode);
          const isMine = myDiscRoom === rId;
          const pillBtn = document.createElement("button");
          pillBtn.type = "button";
          pillBtn.className = `hsd-srp-site-pill${isMine ? " is-active" : ""}${sStats.joinedCount > 0 ? " has-joined" : ""}`;
          pillBtn.style.setProperty("--grp-color", sMeta.siteColor);
          pillBtn.title = `${sMeta.siteLabel} · Check-in แล้ว ${sStats.joinedCount}/${sStats.expectedCount} คน (คลิกเพื่อเปิดสไลด์รวม HS6)`;
          pillBtn.innerHTML =
            `<span class="hsd-srp-site-dot" style="background:${escHtml(sMeta.siteColor)}"></span>` +
            `<span>${escHtml(sMeta.siteLabel)}</span>` +
            `<span class="hsd-srp-site-cnt${sStats.joinedCount > 0 ? " is-nonzero" : ""}">${sStats.joinedCount}/${sStats.expectedCount}</span>`;
          pillBtn.addEventListener("click", () => openUnifiedHs6Slide());
          siteStrip.appendChild(pillBtn);
        });
      } else {
        siteStrip.hidden = true;
      }

      // Render Cards: ONE Single Unified Classroom Card for HS6 (no Breakout Rooms!), or 6 Breakout Room Cards for HS1–HS5
      grid.replaceChildren();
      grid.classList.remove("is-nine-rooms");
      grid.classList.toggle("is-single-unified-hs6", isFieldMode);

      if (isFieldMode) {
        const uMeta = getRoomMeta(modCode, 1);
        const allStats = getAllFieldSiteGroupsLiveStats(modCode);
        const targetShareUrl = isFaculty ? uMeta.facultyRoomFullUrl : uMeta.studentQrUrl;

        const uCard = document.createElement("div");
        uCard.className = "hsd-srp-card is-hs6-unified-single-card is-active-room";

        const top = document.createElement("div");
        top.className = "hsd-srp-top";

        const qrBtn = document.createElement("button");
        qrBtn.type = "button";
        qrBtn.className = "hsd-srp-qr-btn";
        qrBtn.title = `คลิกเพื่อขยาย QR Code อันเดียวของคาบ ${modCode} (${uMeta.displayShortUrl})`;
        qrBtn.innerHTML = buildQrSvg(uMeta.studentQrUrl, "", `QR อันเดียวรวม 9 กลุ่ม ${modCode}`);
        qrBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          openRoomQrZoomModal(modCode, 1);
        });

        const liveBadgeHtml =
          allStats.totalJoined > 0
            ? `<span class="hsd-srp-html-pill is-live-checkin-pill">🟢 Check-in รวม ${allStats.totalJoined}/${allStats.totalExpected} คน</span>`
            : `<span class="hsd-srp-html-pill">✨ Blank Live Lobby (0/${allStats.totalExpected})</span>`;

        const metaDiv = document.createElement("div");
        metaDiv.className = "hsd-srp-meta";
        metaDiv.innerHTML = `
          <div class="hsd-srp-badges">
            <span class="hsd-srp-pin">${escHtml(modCode)} · ลิงก์เดียวรวม 9 กลุ่ม</span>
            <span class="hsd-srp-html-pill is-locked-mine-pill">✓ ไม่ต้องแยก Breakout Room</span>
            ${liveBadgeHtml}
          </div>
          <div class="hsd-srp-room-name">Case Discussion: ${escHtml(modCode)} — สไลด์รวมทั้ง 9 กลุ่มพื้นที่ภาคสนาม · ห้อง ${escHtml(uMeta.physicalRoom)}</div>
          <div class="hsd-srp-inst" title="${escHtml(uMeta.instructorTooltip || uMeta.instructor)}">อ.ผู้สอน: ${escHtml(uMeta.instructor)} · <strong>เปิดสไลด์แล้วไปกดเลขรหัส 3 ตัวท้ายใน Slide 1 เพื่อจัดกลุ่มตามพื้นที่ตัวเอง</strong></div>
          <div class="hsd-srp-unified-url-pill" title="${escHtml(uMeta.studentQrUrl)}">🔗 ลิงก์เดียว นศพ.: ${escHtml(uMeta.studentQrUrl)}</div>
        `;

        top.append(qrBtn, metaDiv);
        uCard.appendChild(top);

        const acts = document.createElement("div");
        acts.className = "hsd-srp-actions";

        const openUnifiedBtn = document.createElement("button");
        openUnifiedBtn.type = "button";
        openUnifiedBtn.className = "hsd-srp-act-btn is-primary is-checkin-pulse";
        openUnifiedBtn.textContent = isFaculty
          ? `▶ เปิดสไลด์ ${modCode} (ลิงก์เดียวรวมทั้ง 9 กลุ่มพื้นที่) →`
          : `▶ เปิดสไลด์ ${modCode} (ลิงก์เดียว · ไปกดรหัส 3 ตัวท้ายในสไลด์) →`;
        openUnifiedBtn.addEventListener("click", () => openUnifiedHs6Slide());

        const newTabA = document.createElement("a");
        newTabA.className = "hsd-srp-act-btn is-new-win-btn";
        newTabA.href = isFaculty ? uMeta.facultyRoomHref : uMeta.studentRoomHref;
        newTabA.target = "_blank";
        newTabA.rel = "noopener";
        newTabA.textContent = "↗ เปิดหน้าต่างใหม่";
        newTabA.title = `เปิดสไลด์รวม ${modCode} ในแท็บ/หน้าต่างใหม่`;

        const qrZoomBtn = document.createElement("button");
        qrZoomBtn.type = "button";
        qrZoomBtn.className = "hsd-srp-act-btn";
        qrZoomBtn.textContent = "📱 ขยาย QR Code อันเดียว";
        qrZoomBtn.addEventListener("click", () => openRoomQrZoomModal(modCode, 1));

        const copySingleLinkBtn = document.createElement("button");
        copySingleLinkBtn.type = "button";
        copySingleLinkBtn.className = "hsd-srp-act-btn";
        const copyIdleTxt = isFaculty ? "🔗 คัดลอกลิงก์ นศพ. (ลิงก์เดียว)" : "🔗 คัดลอกลิงก์เดียว";
        copySingleLinkBtn.textContent = copyIdleTxt;
        copySingleLinkBtn.title = uMeta.studentQrUrl;
        copySingleLinkBtn.addEventListener("click", () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(uMeta.studentQrUrl).then(() => {
              copySingleLinkBtn.textContent = "✓ คัดลอกลิงก์แล้ว!";
              setTimeout(() => {
                if (copySingleLinkBtn.isConnected) copySingleLinkBtn.textContent = copyIdleTxt;
              }, 1600);
            }).catch(() => {});
          }
        });

        acts.append(openUnifiedBtn, newTabA, qrZoomBtn, copySingleLinkBtn);
        if (isFaculty) {
          const copyFacBtn = document.createElement("button");
          copyFacBtn.type = "button";
          copyFacBtn.className = "hsd-srp-act-btn";
          copyFacBtn.textContent = "🔴 คัดลอกลิงก์อาจารย์";
          copyFacBtn.title = targetShareUrl;
          copyFacBtn.addEventListener("click", () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(targetShareUrl).then(() => {
                copyFacBtn.textContent = "✓ คัดลอกแล้ว!";
                setTimeout(() => {
                  if (copyFacBtn.isConnected) copyFacBtn.textContent = "🔴 คัดลอกลิงก์อาจารย์";
                }, 1600);
              }).catch(() => {});
            }
          });
          acts.appendChild(copyFacBtn);
        }

        uCard.appendChild(acts);
        grid.appendChild(uCard);
        return;
      }

      roomIds.forEach((rId) => {
        const meta = getRoomMeta(modCode, rId);
        const rStats = getLiveRoomJoinedStats(rId, modCode);
        const hasCheckedIn = rStats.joinedCount > 0;
        const isMine = myDiscRoom === rId;
        const isCur = activeRoom === rId;
        const isLockedTarget = isRoomLocked && lockedRoomId === rId;
        const isLockedOut = isRoomLocked && lockedRoomId !== rId;

        const card = document.createElement("div");
        card.className =
          `hsd-srp-card` +
          `${isMine ? " is-my-assigned-room" : ""}` +
          `${isCur ? " is-active-room" : ""}` +
          `${isLockedTarget ? " is-locked-target" : ""}` +
          `${isLockedOut ? " is-locked-other" : ""}`;

        const top = document.createElement("div");
        top.className = "hsd-srp-top";

        const qrBtn = document.createElement("button");
        qrBtn.type = "button";
        qrBtn.className = "hsd-srp-qr-btn";
        qrBtn.disabled = isLockedOut;
        qrBtn.title = `คลิกเพื่อขยาย QR Code ประจำห้อง ${meta.roomCode} (${meta.displayShortUrl})`;
        qrBtn.innerHTML = buildQrSvg(meta.studentQrUrl, "", `QR ห้อง ${meta.roomCode}`);
        qrBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          if (isLockedOut) return;
          openRoomQrZoomModal(modCode, rId);
        });

        const liveBadgeHtml = hasCheckedIn
          ? `<span class="hsd-srp-html-pill is-live-checkin-pill">🟢 ออนไลน์ ${rStats.joinedCount}/${rStats.expectedCount} คน</span>`
          : `<span class="hsd-srp-html-pill">ออนไลน์ 0/${rStats.expectedCount}</span>`;

        const lockedOutLabel = `🔒 ห้องของคุณคือห้อง ${lockedRoomId}`;
        const cardRoomTitle = `Breakout Room ${rId} · ${escHtml(meta.roomCode)} (${meta.expectedCount} คน)`;

        const metaDiv = document.createElement("div");
        metaDiv.className = "hsd-srp-meta";
        metaDiv.innerHTML = `
          <div class="hsd-srp-badges">
            <span class="hsd-srp-pin">${escHtml(meta.pinCode)}</span>
            ${meta.htmlFile ? `<span class="hsd-srp-html-pill" title="${escHtml(isFaculty ? meta.facultyRoomFullUrl : meta.studentQrUrl)}">${escHtml(meta.htmlFile)}</span>` : ""}
            ${liveBadgeHtml}
            ${isLockedTarget ? `<span class="hsd-srp-html-pill is-locked-mine-pill">✓ Breakout Room ของคุณ</span>` : isMine ? `<span class="hsd-srp-html-pill is-locked-mine-pill">★ ห้องของคุณ</span>` : ""}
            ${isLockedOut ? `<span class="hsd-srp-html-pill is-locked-out-pill">${lockedOutLabel}</span>` : ""}
          </div>
          <div class="hsd-srp-room-name">${cardRoomTitle}</div>
          <div class="hsd-srp-inst" title="${escHtml(meta.instructorTooltip || meta.instructor)}">อ.ประจำห้อง: ${escHtml(meta.instructor)}</div>
        `;

        top.append(qrBtn, metaDiv);
        card.appendChild(top);

        const acts = document.createElement("div");
        acts.className = "hsd-srp-actions";

        const openRoomBtn = document.createElement("button");
        openRoomBtn.type = "button";
        openRoomBtn.className = `hsd-srp-act-btn is-primary${isLockedTarget ? " is-checkin-pulse" : ""}`;
        openRoomBtn.disabled = isLockedOut;
        openRoomBtn.textContent = isFaculty
          ? `▶ เปิด PPT ห้อง ${rId} (${meta.roomCode})`
          : isLockedTarget
          ? `▶ เข้าห้อง ${rId} (${meta.roomCode}) →`
          : `▶ เลือกเข้าห้อง ${rId} (${meta.roomCode}) →`;
        openRoomBtn.addEventListener("click", () => {
          if (isLockedOut) return;
          commitStudentProfileAndNavigate(rId, isLockedTarget ? lockedStudent : null);
        });

        const roomTargetStu = isLockedTarget ? lockedStudent : null;
        const newTabRoomA = document.createElement("a");
        newTabRoomA.className = "hsd-srp-act-btn is-new-win-btn";
        newTabRoomA.href = isFaculty
          ? meta.facultyRoomHref
          : buildStudentCheckinHrefWithSid(modCode, rId, roomTargetStu);
        newTabRoomA.target = "_blank";
        newTabRoomA.rel = "noopener";
        newTabRoomA.textContent = "↗ หน้าต่างใหม่";
        newTabRoomA.title = `เปิดห้อง ${rId} (${meta.roomCode}) ในหน้าต่าง/แท็บใหม่`;
        if (isLockedOut) {
          newTabRoomA.setAttribute("tabindex", "-1");
          newTabRoomA.setAttribute("aria-disabled", "true");
          newTabRoomA.addEventListener("click", (ev) => ev.preventDefault());
        } else if (roomTargetStu) {
          newTabRoomA.addEventListener("click", () => {
            saveStepPinPrefillStudent(roomTargetStu);
            if (!isFaculty) {
              markStudentCheckedIn(modCode, rId, roomTargetStu, 0, { skipLiveBroadcast: true });
              if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
                try {
                  root.RACM_PORTAL_API.applyMyStudent(roomTargetStu, true);
                } catch (_) {}
              }
            }
          });
        }

        const qrZoomBtn = document.createElement("button");
        qrZoomBtn.type = "button";
        qrZoomBtn.className = "hsd-srp-act-btn";
        qrZoomBtn.disabled = isLockedOut;
        qrZoomBtn.textContent = "📱 QR";
        qrZoomBtn.title = `แสดง QR Code สำหรับห้อง ${meta.roomCode}`;
        qrZoomBtn.addEventListener("click", () => {
          if (isLockedOut) return;
          openRoomQrZoomModal(modCode, rId);
        });

        acts.append(openRoomBtn, newTabRoomA, qrZoomBtn);
        if (isFaculty && meta.hasDedicatedHtml) {
          const copyFacRoomBtn = document.createElement("button");
          copyFacRoomBtn.type = "button";
          copyFacRoomBtn.className = "hsd-srp-act-btn";
          copyFacRoomBtn.textContent = "🔗 คัดลอก Link";
          copyFacRoomBtn.title = `คัดลอกลิงก์ PPT อาจารย์ห้อง ${rId}: ${meta.facultyRoomFullUrl}`;
          copyFacRoomBtn.addEventListener("click", () => {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(meta.facultyRoomFullUrl).then(() => {
                copyFacRoomBtn.textContent = "✓ คัดลอกแล้ว!";
                setTimeout(() => {
                  if (copyFacRoomBtn.isConnected) copyFacRoomBtn.textContent = "🔗 คัดลอก Link";
                }, 1600);
              }).catch(() => {});
            }
          });
          acts.appendChild(copyFacRoomBtn);
        }
        card.appendChild(acts);
        grid.appendChild(card);
      });
    }

    const liveRef = root && root.RACM_LIVE_CLASSROOM;
    if (liveRef && typeof liveRef.startEngine === "function") {
      liveRef.startEngine();
    }
    syncSectionUI();
    if (liveRef && typeof liveRef.on === "function") {
      const unsubPres = liveRef.on("presence", () => {
        if (!sec.isConnected) {
          unsubPres();
          return;
        }
        syncSectionUI();
      });
    }
    if (typeof window !== "undefined") {
      const onUnlockTick = () => {
        if (!sec.isConnected) {
          window.removeEventListener("racm:hs-unlock-tick", onUnlockTick);
          return;
        }
        syncSectionUI();
      };
      window.addEventListener("racm:hs-unlock-tick", onUnlockTick);
    }
    return sec;
  }

  /* ---------- 8b. Compact 3-Digit Room-Lock & PDF Strip for Episode Modal (Step 05) ---------- */
  function buildCompactStepPinLockDOM(modCodeOpt, opts) {
    const cfg = opts || {};
    const modCode = /^HS[1-6]$/i.test(String(modCodeOpt || "")) ? String(modCodeOpt).toUpperCase() : "HS1";
    const isFieldMode = isFieldSiteBreakoutModule(modCode);
    const isFaculty = root.PORTAL_ROLE === "faculty";
    let curStu = !isFaculty
      ? (cfg.myStudent && cfg.myStudent.id ? cfg.myStudent : getSavedStudentFromStorage())
      : null;
    let curVal = "";

    const box = document.createElement("div");
    box.className = "hsd-compact-step-lock";
    box.setAttribute("data-hsd-pin-resettable", "1");

    const topRow = document.createElement("div");
    topRow.className = "hsd-csl-top";
    function syncCompactTopRow() {
      const cPdf = getCentralPdfMeta(modCode);
      const akChipUnlocked = Boolean(isFaculty || cPdf.answerKeyUnlocked);
      topRow.innerHTML =
        `<span class="hsd-csl-title">${
          isFieldMode
            ? `📱 คาบ ${escHtml(modCode)} ใช้ลิงก์เดียว &amp; QR Code อันเดียวทั้ง 9 กลุ่มพื้นที่ (ไม่ต้องแยก Breakout Room · กดเลขรหัส 3 ตัวท้ายใน Slide):`
            : isFaculty
            ? `🔑 ค้นหานักศึกษาด้วยรหัส 3 ตัวท้าย (${escHtml(modCode)}):`
            : `🔑 เข้าสู่ Breakout Room (${escHtml(modCode)}) — เปิดหน้าค้างไว้ = ออนไลน์อัตโนมัติ:`
        }</span>` +
        `<div class="hsd-csl-pdfs">` +
        `<a class="hsd-csl-pdf-chip" href="${escHtml(cPdf.modulePdfHref)}" download="${escHtml(cPdf.modulePdfFileName)}">⬇ .PDF ใบงานเปล่า ${escHtml(modCode)} (16:9)</a>` +
        (akChipUnlocked
          ? `<a class="hsd-csl-pdf-chip" href="${escHtml(cPdf.answerKeyPdfHref)}" download="${escHtml(cPdf.answerKeyPdfFileName)}" title="ดาวน์โหลด ${escHtml(cPdf.answerKeyPdfFileName)}">⬇ .PDF พร้อม Answer Key ${escHtml(modCode)}</a>`
          : `<button type="button" class="hsd-csl-pdf-chip" data-locked-csl-ak="1" title="เปิดให้ดาวน์โหลดหลังจบคาบเรียน (${escHtml(cPdf.unlockAfterLabel)})" style="opacity:0.75;cursor:not-allowed;background:#f8fafc;border-style:dashed;color:#64748b;font-family:inherit;">🔒 Answer Key ${escHtml(modCode)} (${escHtml(cPdf.unlockShortLabel)})</button>`) +
        `</div>`;
      const lockedCslAk = topRow.querySelector("[data-locked-csl-ak]");
      if (lockedCslAk) {
        lockedCslAk.addEventListener("click", () => {
          if (root && typeof root.alert === "function") {
            root.alert(`🔒 เฉลย Answer Key คาบ ${modCode} (${cPdf.answerKeyPdfFileName}) จะเปิดให้ดาวน์โหลดหลังจบคาบอภิปราย (${cPdf.unlockAfterLabel})`);
          }
        });
      }
    }
    syncCompactTopRow();
    if (typeof window !== "undefined") {
      const onCslUnlockTick = () => {
        if (!box.isConnected) {
          window.removeEventListener("racm:hs-unlock-tick", onCslUnlockTick);
          return;
        }
        syncCompactTopRow();
      };
      window.addEventListener("racm:hs-unlock-tick", onCslUnlockTick);
    }

    const midRow = document.createElement("div");
    midRow.className = "hsd-csl-mid";
    const inp = document.createElement("input");
    inp.type = "text";
    inp.inputMode = "numeric";
    applyIdlePinInputGuards(inp, "racm_csl_pin");
    inp.maxLength = 16;
    inp.className = "hsd-csl-input";
    inp.placeholder = "กรอกรหัส 3 ตัวท้าย (เช่น 018)";
    inp.value = "";
    inp.hidden = isFieldMode;
    let userEngagedCsl = false;
    const markEngagedCsl = () => {
      userEngagedCsl = true;
    };
    inp.addEventListener("pointerdown", markEngagedCsl, { passive: true });
    inp.addEventListener("mousedown", markEngagedCsl, { passive: true });
    inp.addEventListener("touchstart", markEngagedCsl, { passive: true });
    inp.addEventListener("click", markEngagedCsl, { passive: true });

    const statusWrap = document.createElement("div");
    statusWrap.className = "hsd-csl-status";
    midRow.append(inp, statusWrap);
    box.append(topRow, midRow);

    if (isFaculty && hasDedicatedRoomHtml(modCode)) {
      const facRoomsBar = document.createElement("div");
      facRoomsBar.className = "hsd-csl-fac-rooms-bar";
      facRoomsBar.style.cssText =
        "display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;padding-top:8px;border-top:1px dashed rgba(185,28,28,0.22);";
      const lbl = document.createElement("span");
      lbl.style.cssText = "font-size:12px;font-weight:700;color:#991b1b;margin-right:2px;";
      lbl.textContent = `🔴 ลิงก์ Slide แยกห้อง (${modCode}):`;
      facRoomsBar.appendChild(lbl);

      const metas = getAllModuleRoomMetas(modCode);
      metas.forEach((rm) => {
        const a = document.createElement("a");
        a.className = "hsd-csl-pdf-chip";
        a.href = rm.facultyRoomHref;
        a.style.cssText =
          "text-decoration:none;border-color:rgba(185,28,28,0.32);background:rgba(254,242,242,0.92);color:#991b1b;font-weight:700;";
        a.title = `เปิด ${rm.facultyRoomFullUrl} (${rm.instructor})`;
        a.textContent = `${rm.pinCode} · ${rm.cleanRoomSlug} (${rm.instructor})`;
        facRoomsBar.appendChild(a);
      });

      const copyAllBtn = document.createElement("button");
      copyAllBtn.type = "button";
      copyAllBtn.className = "hsd-csl-pdf-chip";
      copyAllBtn.style.cssText = "cursor:pointer;font-family:inherit;font-weight:700;";
      copyAllBtn.textContent = `📋 คัดลอกลิงก์ครบ ${metas.length} ห้อง (${modCode})`;
      copyAllBtn.addEventListener("click", () => {
        const lines = metas.map(
          (rm) =>
            `🔴 [${rm.pinCode} · ห้อง ${rm.cleanRoomSlug}] Case Discussion: ${rm.modCode} (${rm.instructor})\n${rm.facultyRoomFullUrl}`
        );
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lines.join("\n\n")).then(() => {
            copyAllBtn.textContent = `✓ คัดลอกครบ ${metas.length} ห้องแล้ว!`;
            setTimeout(() => {
              if (copyAllBtn.isConnected) copyAllBtn.textContent = `📋 คัดลอกลิงก์ครบ ${metas.length} ห้อง (${modCode})`;
            }, 1800);
          }).catch(() => {});
        }
      });
      facRoomsBar.appendChild(copyAllBtn);
      box.appendChild(facRoomsBar);
    }

    function goRoom(rId, stuObj) {
      if (isFieldMode) {
        const uMeta = getRoomMeta(modCode, 1);
        if (typeof cfg.onNavigate === "function") {
          cfg.onNavigate(modCode, 0, null, uMeta);
          return;
        }
        if (!isFaculty && root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.openHsDiscussion === "function") {
          root.RACM_PORTAL_API.openHsDiscussion(modCode);
          return;
        }
        window.location.href = isFaculty ? uMeta.facultyRoomHref : uMeta.studentRoomHref;
        return;
      }
      const targetRoom = stuObj ? getStudentAssignedRoom(stuObj, modCode) : clampRoomId(rId, modCode);
      const m = getRoomMeta(modCode, targetRoom);
      if (stuObj) {
        saveStepPinPrefillStudent(stuObj);
        if (!isFaculty) {
          markStudentCheckedIn(modCode, targetRoom, stuObj, 0, { skipLiveBroadcast: true });
          if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
            try {
              root.RACM_PORTAL_API.applyMyStudent(stuObj, true);
            } catch (_) {}
          }
        }
      }
      if (typeof cfg.onNavigate === "function") {
        cfg.onNavigate(modCode, targetRoom, stuObj, m);
        return;
      }
      window.location.href = isFaculty
        ? m.facultyRoomHref
        : buildStudentCheckinHrefWithSid(modCode, targetRoom, stuObj);
    }

    function sync() {
      statusWrap.replaceChildren();
      if (isFieldMode) {
        const uMeta = getRoomMeta(modCode, 1);
        const allSt = getAllFieldSiteGroupsLiveStats(modCode);
        const openUnifiedBtn = document.createElement("button");
        openUnifiedBtn.type = "button";
        openUnifiedBtn.className = "hsd-csl-checkin-btn";
        openUnifiedBtn.textContent = isFaculty
          ? `▶ เปิดสไลด์ ${modCode} (ลิงก์เดียวรวม 9 กลุ่ม · Check-in ${allSt.totalJoined}/${allSt.totalExpected}) →`
          : `▶ เปิดสไลด์ ${modCode} (ลิงก์เดียว · ไปกดเลขรหัส 3 ตัวท้ายในสไลด์) →`;
        openUnifiedBtn.addEventListener("click", () => goRoom(0, null));

        const qrBtn = document.createElement("button");
        qrBtn.type = "button";
        qrBtn.className = "hsd-csl-cand-btn";
        qrBtn.textContent = "📱 QR Code อันเดียว";
        qrBtn.addEventListener("click", () => openRoomQrZoomModal(modCode, 1));

        const newTabA = document.createElement("a");
        newTabA.className = "hsd-csl-cand-btn";
        newTabA.href = isFaculty ? uMeta.facultyRoomHref : uMeta.studentRoomHref;
        newTabA.target = "_blank";
        newTabA.rel = "noopener";
        newTabA.textContent = "↗ เปิดหน้าต่างใหม่";

        statusWrap.append(openUnifiedBtn, qrBtn, newTabA);
        return;
      }
      const q = String(curVal || "").trim();
      if (curStu) {
        const rId = getStudentAssignedRoom(curStu, modCode);
        const m = getRoomMeta(modCode, rId);
        const sNo = String(curStu.id).slice(-3);
        const rStats = getLiveRoomJoinedStats(rId, modCode);
        const myPres = rStats.bySid.get(String(curStu.id));
        const liveTxt = myPres ? " · 🟢 ออนไลน์" : "";
        const roomDesc = `${rId} (${m.roomCode})`;
        const badge = document.createElement("span");
        badge.className = "hsd-csl-matched";
        badge.innerHTML = `✓ <strong>${escHtml(curStu.id)} (${escHtml(sNo)}) ${escHtml(curStu.nickname || curStu.name)}${escHtml(liveTxt)}</strong> → Breakout Room ${escHtml(roomDesc)}`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hsd-csl-checkin-btn";
        btn.textContent = isFaculty
          ? `▶ เปิด PPT ห้อง ${rId}`
          : `▶ เข้า Breakout Room ห้อง ${rId} (${m.roomCode}) →`;
        btn.addEventListener("click", () => goRoom(rId, curStu));

        const newTabA = document.createElement("a");
        newTabA.className = "hsd-csl-cand-btn";
        newTabA.href = isFaculty ? m.facultyRoomHref : buildStudentCheckinHrefWithSid(modCode, rId, curStu);
        newTabA.target = "_blank";
        newTabA.rel = "noopener";
        newTabA.textContent = `↗ เปิดหน้าต่างใหม่`;
        newTabA.addEventListener("click", () => {
          saveStepPinPrefillStudent(curStu);
          if (!isFaculty) {
            markStudentCheckedIn(modCode, rId, curStu, 0, { skipLiveBroadcast: true });
            if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
              try {
                root.RACM_PORTAL_API.applyMyStudent(curStu, true);
              } catch (_) {}
            }
          }
        });

        const clr = document.createElement("button");
        clr.type = "button";
        clr.className = "hsd-csl-clear";
        clr.textContent = "🔄";
        clr.title = "สลับรหัสนักศึกษา";
        clr.addEventListener("click", () => {
          userEngagedCsl = false;
          curStu = null;
          curVal = "";
          inp.value = "";
          clearStepPinPrefillStudent();
          if (!isFaculty && root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.clearAllPersonalization === "function") {
            root.RACM_PORTAL_API.clearAllPersonalization({ keepCurrentTab: true, skipRenderHsd: true });
          }
          sync();
          if (document.activeElement === inp && typeof inp.blur === "function") {
            inp.blur();
          }
        });
        statusWrap.append(badge, btn, newTabA, clr);
        return;
      }
      if (q.length >= 3) {
        const res = matchStudentsBy3DigitPin(q, 1, modCode);
        if (res.all.length > 1) {
          res.all.slice(0, 4).forEach((cand) => {
            const candRoom = getStudentAssignedRoom(cand, modCode);
            const cMeta = getRoomMeta(modCode, candRoom);
            const candRoomLbl = `ห้อง ${candRoom} (${cMeta.roomCode})`;
            const cb = document.createElement("button");
            cb.type = "button";
            cb.className = "hsd-csl-checkin-btn";
            cb.textContent = `✅ เลือก: ${cand.id} ${cand.nickname || cand.name} → เข้า Breakout Room ${candRoomLbl}`;
            cb.addEventListener("click", () => {
              curStu = cand;
              curVal = String(cand.id);
              inp.value = curVal;
              goRoom(candRoom, cand);
            });
            statusWrap.appendChild(cb);
          });
          return;
        }
      }
      if (isFaculty) {
        const chips = document.createElement("div");
        chips.className = "hsd-csl-room-chips";
        getModuleRoomIds(modCode).forEach((rNum) => {
          const rm = getRoomMeta(modCode, rNum);
          const rSt = getLiveRoomJoinedStats(rNum, modCode);
          const cntSuffix = rSt.joinedCount > 0 ? ` (🟢 ${rSt.joinedCount}/${rSt.expectedCount})` : "";
          const a = document.createElement("button");
          a.type = "button";
          a.className = "tv-hosp-chip";
          a.style.fontSize = "11.8px";
          a.style.padding = "3px 8px";
          a.textContent = `ห้อง ${rNum} · ${rm.cleanRoomSlug}${cntSuffix} →`;
          a.addEventListener("click", () => goRoom(rNum, null));
          chips.appendChild(a);
        });
        statusWrap.appendChild(chips);
      } else {
        const hint = document.createElement("span");
        hint.style.fontSize = "12px";
        hint.style.opacity = "0.85";
        hint.textContent = "พิมพ์รหัส 3 ตัวท้ายครั้งเดียวเพื่อเข้าสู่ Breakout Room และออนไลน์อัตโนมัติ";
        statusWrap.appendChild(hint);
      }
    }

    box._resetPinState = () => {
      userEngagedCsl = false;
      curStu = null;
      curVal = "";
      inp.value = "";
      if (document.activeElement === inp && typeof inp.blur === "function") {
        inp.blur();
      }
      sync();
    };

    box._refreshSavedPinState = () => {
      if (!userEngagedCsl) {
        curVal = "";
        inp.value = "";
        curStu = !isFaculty ? getSavedStudentFromStorage() : null;
        sync();
      }
    };

    inp.addEventListener("focus", () => {
      if (!userEngagedCsl && Date.now() - lastGlobalTabKeyMs > 400) {
        if (typeof inp.blur === "function") inp.blur();
        return;
      }
      userEngagedCsl = true;
      alignGateInputAboveMobileKeyboard(inp);
    });

    inp.addEventListener("input", () => {
      if (!userEngagedCsl && document.activeElement !== inp) {
        inp.value = "";
        curVal = "";
        curStu = !isFaculty ? getSavedStudentFromStorage() : null;
        return;
      }
      userEngagedCsl = true;
      curVal = inp.value;
      const q = curVal.trim();
      if (!q) {
        curStu = !isFaculty ? getSavedStudentFromStorage() : null;
      } else if (/^\d{1,2}$/.test(q)) {
        curStu = null;
      } else {
        const res = matchStudentsBy3DigitPin(q, 1, modCode);
        curStu = res.all.length === 1 ? res.all[0] : null;
      }
      sync();
      alignGateInputAboveMobileKeyboard(inp);
    });

    inp.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        const q = inp.value.trim();
        if (/^\d{1,3}$/.test(q)) {
          curVal = q.padStart(3, "0");
          inp.value = curVal;
          const res = matchStudentsBy3DigitPin(curVal, 1, modCode);
          if (res.all.length === 1) {
            curStu = res.all[0];
            sync();
            goRoom(getStudentAssignedRoom(curStu, modCode), curStu);
          } else {
            sync();
          }
        } else if (curStu) {
          goRoom(getStudentAssignedRoom(curStu, modCode), curStu);
        }
      }
    });

    const liveRef = root && root.RACM_LIVE_CLASSROOM;
    if (liveRef && typeof liveRef.startEngine === "function") {
      liveRef.startEngine();
    }
    sync();
    if (liveRef && typeof liveRef.on === "function") {
      const unsub = liveRef.on("presence", () => {
        if (!box.isConnected) {
          unsub();
          return;
        }
        sync();
      });
    }
    return box;
  }

  /* ---------- 8c. In-Slide 3-Digit Student ID Keypad & Auto Fieldwork Group Widget (HS6 Slide 1) ---------- */
  function buildHs6InSlidePinCheckinWidgetDOM(opts) {
    const cfg = opts || {};
    const modCode = /^HS[1-6]$/i.test(String(cfg.modCode || "")) ? String(cfg.modCode).toUpperCase() : "HS6";
    const knownStu = cfg.knownStu && cfg.knownStu.id ? cfg.knownStu : null;
    const isOnlineHere = Boolean(cfg.isOnlineHere && knownStu);

    const wrap = document.createElement("div");
    wrap.className = `ppt-hs6-inslide-pin-card${isOnlineHere ? " is-checked-in" : ""}`;

    if (isOnlineHere && knownStu) {
      const myRoom = getStudentAssignedRoom(knownStu, modCode);
      const gMeta = getRoomMeta(modCode, myRoom);
      const gStats = getLiveRoomJoinedStats(myRoom, modCode);
      const sNo = String(knownStu.id).slice(-3);
      const displayNick = knownStu.nickname
        ? `${knownStu.nickname} (${knownStu.fullName || knownStu.name || ""})`
        : knownStu.fullName || knownStu.name || "";

      if (gMeta.siteColor) {
        wrap.style.setProperty("--grp-color", gMeta.siteColor);
      }

      const titleEl = document.createElement("div");
      titleEl.className = "ppt-hs6-pin-title";
      titleEl.textContent = `🟢 Check-in สำเร็จ · จัดกลุ่มตามรหัส ${sNo}`;

      const subEl = document.createElement("div");
      subEl.className = "ppt-hs6-pin-sub";
      subEl.textContent = `รหัส ${knownStu.id} · ${displayNick} · ห้อง ${gMeta.shortPhysicalRoom}`;

      const grpBadge = document.createElement("div");
      grpBadge.className = "hsd-ans-group-pill";
      grpBadge.style.setProperty("--grp-color", gMeta.siteColor || "#2563eb");
      grpBadge.style.alignSelf = "flex-start";
      grpBadge.dataset.pptOkStuGroupCnt = "1";
      grpBadge.dataset.mod = modCode;
      grpBadge.dataset.room = String(myRoom);
      grpBadge.innerHTML =
        `<span class="hsd-ans-group-dot"></span>` +
        `<span>กลุ่ม ${escHtml(gMeta.siteLabel)} · Check-in แล้ว ${gStats.joinedCount}/${gStats.expectedCount} คน</span>`;

      const acts = document.createElement("div");
      acts.className = "ppt-ok-stu-lobby-actions";
      acts.style.marginTop = "2px";

      const startBtn = document.createElement("button");
      startBtn.type = "button";
      startBtn.className = "ppt-ok-stu-lobby-btn is-start";
      startBtn.textContent = "▶ เริ่มทำใบงาน →";
      startBtn.addEventListener("click", () => {
        if (typeof cfg.onJumpToFirstQuestion === "function") cfg.onJumpToFirstQuestion();
      });

      const switchBtn = document.createElement("button");
      switchBtn.type = "button";
      switchBtn.className = "ppt-ok-stu-lobby-btn is-leave";
      switchBtn.textContent = "🔄 กดรหัส 3 ตัวใหม่";
      switchBtn.addEventListener("click", () => {
        if (typeof cfg.onChangeStudent === "function") cfg.onChangeStudent();
      });

      acts.append(startBtn, switchBtn);
      wrap.append(titleEl, grpBadge, subEl, acts);
      return wrap;
    }

    let curDigits = knownStu ? String(knownStu.id).slice(-3) : "";

    const titleEl = document.createElement("div");
    titleEl.className = "ppt-hs6-pin-title";
    titleEl.textContent = "🔢 กดเลขรหัส 3 ตัวท้ายในสไลด์ → จัดกลุ่มตามพื้นที่ตัวเอง";

    const subEl = document.createElement("div");
    subEl.className = "ppt-hs6-pin-sub";
    subEl.textContent = "ใช้ลิงก์เดียวกันทั้ง 9 กลุ่ม (ไม่ต้องแยก Breakout Room) — พอกดรหัส 3 ตัวเสร็จจะขึ้นสีและยอดกลุ่มของคุณทันที";

    const inputRow = document.createElement("div");
    inputRow.className = "ppt-hs6-pin-input-row";

    const pinInp = document.createElement("input");
    pinInp.type = "text";
    pinInp.inputMode = "numeric";
    applyIdlePinInputGuards(pinInp, "racm_hs6_slide_pin");
    pinInp.maxLength = 3;
    pinInp.className = "ppt-hs6-pin-input";
    pinInp.placeholder = "กดรหัส 3 ตัวท้าย เช่น 018";
    pinInp.value = curDigits;

    const openSheetSmallBtn = document.createElement("button");
    openSheetSmallBtn.type = "button";
    openSheetSmallBtn.className = "ppt-ok-stu-lobby-btn";
    openSheetSmallBtn.textContent = "▶ ดูโจทย์ →";
    openSheetSmallBtn.addEventListener("click", () => {
      if (typeof cfg.onJumpToFirstQuestion === "function") cfg.onJumpToFirstQuestion();
    });

    inputRow.append(pinInp, openSheetSmallBtn);

    const keypad = document.createElement("div");
    keypad.className = "ppt-hs6-pin-keypad";
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "⌫", "ล้าง"];
    keys.forEach((k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `ppt-hs6-kbtn${k === "ล้าง" ? " is-clear" : ""}`;
      b.textContent = k;
      b.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (k === "ล้าง") {
          curDigits = "";
        } else if (k === "⌫") {
          curDigits = curDigits.slice(0, -1);
        } else if (curDigits.length < 3) {
          curDigits += k;
        } else {
          curDigits = k;
        }
        pinInp.value = curDigits;
        renderMatchZone();
      });
      keypad.appendChild(b);
    });

    const matchZone = document.createElement("div");

    function confirmMatched(stu) {
      if (!stu || !stu.id) return;
      const grpRoom = getStudentAssignedRoom(stu, modCode);
      if (typeof cfg.onConfirmStudent === "function") {
        cfg.onConfirmStudent(stu, grpRoom);
      }
    }

    function renderMatchZone() {
      matchZone.replaceChildren();
      const trimmed = String(curDigits || "").replace(/\D/g, "").slice(0, 3);
      if (!trimmed) {
        return;
      }
      if (trimmed.length < 3) {
        const hint = document.createElement("div");
        hint.className = "ppt-hs6-pin-sub";
        hint.textContent = `กดเพิ่มอีก ${3 - trimmed.length} หลัก (หรือกด Enter หากเป็นรหัส ${trimmed.padStart(3, "0")})`;
        matchZone.appendChild(hint);
        return;
      }
      const res = matchStudentsBy3DigitPin(trimmed, 1, modCode);
      if (!res.all.length) {
        const err = document.createElement("div");
        err.className = "hsd-srp-lock-err";
        err.style.fontSize = "11.8px";
        err.textContent = `ไม่พบรหัสท้าย "${trimmed}" ในรายชื่อนักศึกษา 169 คน`;
        matchZone.appendChild(err);
        return;
      }
      res.all.slice(0, 3).forEach((stu) => {
        const grpRoom = getStudentAssignedRoom(stu, modCode);
        const gMeta = getRoomMeta(modCode, grpRoom);
        const gStats = getLiveRoomJoinedStats(grpRoom, modCode);
        const alreadyIn = gStats.bySid.has(String(stu.id));
        const nextCount = alreadyIn ? gStats.joinedCount : gStats.joinedCount + 1;
        const sNo = String(stu.id).slice(-3);

        const mBox = document.createElement("div");
        mBox.className = "ppt-hs6-pin-match-box";
        if (gMeta.siteColor) mBox.style.setProperty("--grp-color", gMeta.siteColor);

        const line1 = document.createElement("div");
        line1.style.cssText = "font-size:12.2px;font-weight:800;line-height:1.35;";
        line1.innerHTML =
          `<span class="hsd-ans-group-pill" style="--grp-color:${escHtml(gMeta.siteColor)};margin-right:6px">` +
          `<span class="hsd-ans-group-dot"></span>กลุ่ม ${escHtml(gMeta.siteLabel)} (${gStats.joinedCount}/${gStats.expectedCount})</span>` +
          `รหัส ${escHtml(sNo)} · ${escHtml(stu.nickname || stu.name || "")}`;

        const confirmBtn = document.createElement("button");
        confirmBtn.type = "button";
        confirmBtn.className = "ppt-hs6-confirm-btn";
        if (gMeta.siteColor) confirmBtn.style.setProperty("--grp-color", gMeta.siteColor);
        confirmBtn.textContent = `🟢 กดยืนยัน Check-in เข้ากลุ่ม ${gMeta.siteLabel} (${nextCount}/${gStats.expectedCount}) →`;
        confirmBtn.addEventListener("click", () => confirmMatched(stu));

        mBox.append(line1, confirmBtn);
        matchZone.appendChild(mBox);
      });
    }

    pinInp.addEventListener("input", () => {
      curDigits = pinInp.value.replace(/\D/g, "").slice(0, 3);
      if (pinInp.value !== curDigits) pinInp.value = curDigits;
      renderMatchZone();
    });

    pinInp.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.key === "Enter") {
        ev.preventDefault();
        const raw = pinInp.value.replace(/\D/g, "");
        if (!raw) return;
        curDigits = raw.slice(0, 3).padStart(3, "0");
        pinInp.value = curDigits;
        const res = matchStudentsBy3DigitPin(curDigits, 1, modCode);
        if (res.all.length === 1) {
          confirmMatched(res.all[0]);
        } else {
          renderMatchZone();
        }
      }
    });

    renderMatchZone();
    wrap.append(titleEl, subEl, inputRow, keypad, matchZone);
    return wrap;
  }

  /* ---------- 9. Reusable 3-Digit Student ID Check-in Card + Side-by-Side Room Check-in Status ---------- */
  let activeCheckinPresUnsub = null;
  let globalCheckinKeyRouterInstalled = false;

  function findActiveVisibleCheckinCard() {
    if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return null;
    const modalCard = document.querySelector("#hsdKahootLobbyModal:not([hidden]) [data-hsd-checkin-card='1'][data-interactive='1']");
    if (modalCard) return modalCard;
    const gateCard = document.querySelector(".hsd-qr-checkin-gate-wrap [data-hsd-checkin-card='1'][data-interactive='1']");
    if (gateCard && gateCard.offsetParent !== null) return gateCard;
    const allCards = document.querySelectorAll("[data-hsd-checkin-card='1'][data-interactive='1']");
    for (let i = 0; i < allCards.length; i += 1) {
      const el = allCards[i];
      if (el && el.isConnected && el.offsetParent !== null) return el;
    }
    return null;
  }

  function ensureGlobalCheckinKeyListener() {
    if (globalCheckinKeyRouterInstalled || typeof window === "undefined") return;
    globalCheckinKeyRouterInstalled = true;
    window.addEventListener(
      "keydown",
      (ev) => {
        if (ev.isComposing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
        const t = ev.target;
        const ae = typeof document !== "undefined" ? document.activeElement : null;
        const tag = t && t.tagName ? String(t.tagName).toUpperCase() : "";
        const aeTag = ae && ae.tagName ? String(ae.tagName).toUpperCase() : "";
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          (t && t.isContentEditable) ||
          aeTag === "INPUT" ||
          aeTag === "TEXTAREA" ||
          aeTag === "SELECT" ||
          (ae && ae.isContentEditable)
        ) {
          return;
        }
        const activeCard = findActiveVisibleCheckinCard();
        if (!activeCard) return;
        if (/^[0-9]$/.test(ev.key)) {
          ev.preventDefault();
          activeCard._pushDigit(ev.key);
        } else if (ev.key === "Backspace" && activeCard._hasDigits && activeCard._hasDigits()) {
          ev.preventDefault();
          activeCard._popDigit();
        } else if ((ev.key === "Delete" || ev.key === "Escape") && activeCard._hasDigits && activeCard._hasDigits()) {
          ev.preventDefault();
          if (typeof activeCard._clearDigits === "function") activeCard._clearDigits();
        } else if (ev.key === "Enter" && activeCard._canSubmit && activeCard._canSubmit()) {
          ev.preventDefault();
          ev.stopPropagation();
          activeCard._submitCheckin();
        }
      },
      true
    );
  }

  function teardownCheckinGateListeners() {
    if (activeCheckinPresUnsub) {
      activeCheckinPresUnsub();
      activeCheckinPresUnsub = null;
    }
  }

  function buildRoomCheckinCardElement(opts) {
    const cfg = opts || {};
    const live = root && root.RACM_LIVE_CLASSROOM;
    const modCode = String(cfg.modCode || "HS1").toUpperCase();
    const isUnifiedFieldSite = isFieldSiteBreakoutModule(modCode) && cfg.unifiedFieldSiteCheckin !== false;
    const roomId = clampRoomId(cfg.roomId || (live ? live.getRoomId() : 1), modCode);
    const meta = getRoomMeta(modCode, roomId);
    const isCompact = cfg.variant === "compact";
    const interactive = cfg.interactive !== false;
    const kioskMode = Boolean(cfg.kioskMode);

    if (interactive) {
      ensureGlobalCheckinKeyListener();
    }

    const prefillStu = !kioskMode && cfg.prefillStudent && cfg.prefillStudent.id ? cfg.prefillStudent : null;
    let pinDigits = prefillStu ? String(prefillStu.id).slice(-3) : "";
    let pickedStudent = prefillStu || null;
    let flashSuccessMsg = "";
    let flashTimer = null;
    const keyBtnMap = new Map();

    function flashNumpadKey(keyId) {
      const btn = keyBtnMap.get(String(keyId));
      if (!btn || !btn.classList) return;
      btn.classList.add("is-key-pressed");
      if (btn._pressTimer) clearTimeout(btn._pressTimer);
      btn._pressTimer = setTimeout(() => {
        btn.classList.remove("is-key-pressed");
      }, 150);
    }

    const card = document.createElement("div");
    card.className = `hsd-qr-checkin-card${isCompact ? " is-compact-embed" : ""}`;
    card.setAttribute("data-hsd-checkin-card", "1");
    card.setAttribute("data-hsd-pin-resettable", "1");
    card.setAttribute("data-interactive", interactive ? "1" : "0");
    card.setAttribute("data-room-id", String(isUnifiedFieldSite ? 0 : roomId));

    // 1. Room Banner (📍 HS1-RX · ห้อง 1C1-0Y | 🟢 Check-in แล้ว X/28 คน)
    const hero = document.createElement("div");
    hero.className = "hsd-qcg-hero";
    const heroTop = document.createElement("div");
    heroTop.className = "hsd-qcg-hero-top";
    const pinPill = document.createElement("span");
    pinPill.className = "hsd-qcg-pin-pill";
    pinPill.textContent = isUnifiedFieldSite
      ? `📍 ${meta.modCode} · QR เดียวกันทั้ง 9 กลุ่มพื้นที่ (${meta.shortPhysicalRoom})`
      : meta.isFieldSiteMode
      ? `📍 ${meta.pinCode} · กลุ่ม ${meta.siteLabel} (${meta.shortPhysicalRoom})`
      : `📍 ${meta.pinCode} · ห้อง ${meta.roomCode}`;
    const livePill = document.createElement("span");
    livePill.className = "hsd-qcg-live-pill";
    heroTop.append(pinPill, livePill);

    const hTitle = document.createElement("h3");
    hTitle.className = "hsd-qcg-title";
    hTitle.textContent = isCompact
      ? isUnifiedFieldSite
        ? `Check-in รวมทั้ง 9 กลุ่ม (${meta.modCode})`
        : `Check-in เข้าห้องเรียน (${meta.modCode})`
      : isUnifiedFieldSite
      ? `Case Discussion: ${meta.modCode} — Check-in ด้วยรหัส 3 ตัวท้าย`
      : `Case Discussion: ${meta.modCode} — Check-in เข้าห้องเรียน`;

    const hSub = document.createElement("p");
    hSub.className = "hsd-qcg-sub";
    hSub.textContent = isUnifiedFieldSite
      ? `ห้อง ${meta.physicalRoom} · ทั้ง 9 กลุ่มใช้ QR เดียวกัน — กดรหัสเพื่อแยกกลุ่มตามสีและดูยอด Check-in ของกลุ่มคุณ`
      : meta.isFieldSiteMode
      ? `กลุ่มพื้นที่ภาคสนาม ${meta.siteLabel} (ห้อง ${meta.physicalRoom}) · อ.ผู้สอน: ${meta.instructor}`
      : `ห้องอภิปรายที่ ${meta.roomId} (ห้อง ${meta.roomCode}) · อ.ประจำห้อง: ${meta.instructor}`;
    hero.append(heroTop, hTitle, hSub);
    card.appendChild(hero);

    // 2. Step Title + Direct-Typeable 3-Digit PIN Slots [•] [•] [•]
    const stepLbl = document.createElement("div");
    stepLbl.className = "hsd-qcg-step-title";
    stepLbl.textContent = "กรอกรหัสนักศึกษา 3 ตัวท้าย (เช่น 056) เพื่อ Check-in";
    card.appendChild(stepLbl);

    const slotsRow = document.createElement("div");
    slotsRow.className = "hsd-qcg-pin-slots";
    const slotEls = [0, 1, 2].map((idx) => {
      const s = document.createElement("input");
      s.type = "text";
      s.inputMode = "numeric";
      s.pattern = "[0-9]*";
      applyIdlePinInputGuards(s, `racm_qcg_s${idx}`);
      s.className = "hsd-qcg-slot";
      s.placeholder = "•";
      s.setAttribute("aria-label", `รหัสนักศึกษาหลักที่ ${idx + 1}`);
      if (idx === 0) {
        s.setAttribute("data-ppt-ok-sid-input", "1");
      }
      if (!interactive) {
        s.disabled = true;
      } else {
        s.addEventListener("focus", () => {
          if (idx > pinDigits.length && slotEls[pinDigits.length] && typeof slotEls[pinDigits.length].focus === "function") {
            slotEls[pinDigits.length].focus({ preventScroll: true });
            alignGateInputAboveMobileKeyboard(slotEls[pinDigits.length]);
            return;
          }
          if (typeof s.select === "function") s.select();
          alignGateInputAboveMobileKeyboard(s);
        });
        s.addEventListener("keydown", (ev) => {
          if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
          if (/^[0-9]$/.test(ev.key)) {
            ev.preventDefault();
            if (pinDigits.length === 3 && (idx === 0 || idx === 2)) {
              flashNumpadKey(ev.key);
              flashSuccessMsg = "";
              pickedStudent = null;
              pinDigits = ev.key;
              autoResolveCandidate();
              syncUI();
              if (slotEls[1] && typeof slotEls[1].focus === "function") slotEls[1].focus({ preventScroll: true });
              alignGateInputAboveMobileKeyboard(slotEls[1] || s);
              return;
            }
            setDigitAtSlot(idx, ev.key);
            const nextIdx = Math.min(2, pinDigits.length);
            if (slotEls[nextIdx] && nextIdx !== idx && typeof slotEls[nextIdx].focus === "function") {
              slotEls[nextIdx].focus({ preventScroll: true });
            }
            alignGateInputAboveMobileKeyboard(slotEls[nextIdx] || s);
          } else if (ev.key === "Backspace") {
            ev.preventDefault();
            flashNumpadKey("back");
            if (idx < pinDigits.length) {
              pinDigits = pinDigits.slice(0, idx) + pinDigits.slice(idx + 1);
              pickedStudent = null;
              autoResolveCandidate();
              syncUI();
              const prevIdx = Math.max(0, idx - (idx >= pinDigits.length ? 1 : 0));
              if (slotEls[prevIdx] && typeof slotEls[prevIdx].focus === "function") {
                slotEls[prevIdx].focus({ preventScroll: true });
              }
            } else {
              popDigit();
              const prevIdx = Math.max(0, pinDigits.length);
              if (slotEls[prevIdx] && typeof slotEls[prevIdx].focus === "function") {
                slotEls[prevIdx].focus({ preventScroll: true });
              }
            }
          } else if (ev.key === "ArrowLeft" && idx > 0) {
            ev.preventDefault();
            if (slotEls[idx - 1] && typeof slotEls[idx - 1].focus === "function") slotEls[idx - 1].focus({ preventScroll: true });
          } else if (ev.key === "ArrowRight" && idx < 2) {
            ev.preventDefault();
            if (slotEls[idx + 1] && typeof slotEls[idx + 1].focus === "function") slotEls[idx + 1].focus({ preventScroll: true });
          } else if (ev.key === "Delete" || ev.key === "Escape") {
            ev.preventDefault();
            clearAllDigits();
            if (slotEls[0] && typeof slotEls[0].focus === "function") slotEls[0].focus({ preventScroll: true });
          } else if (ev.key === "Enter") {
            ev.preventDefault();
            ev.stopPropagation();
            submitCheckin();
          }
        });
        s.addEventListener("input", () => {
          const digits = String(s.value || "").replace(/\D/g, "");
          if (!digits) {
            if (idx < pinDigits.length) {
              pinDigits = pinDigits.slice(0, idx) + pinDigits.slice(idx + 1);
              pickedStudent = null;
              autoResolveCandidate();
            }
            syncUI();
            alignGateInputAboveMobileKeyboard(s);
            return;
          }
          if (digits.length >= 3) {
            flashSuccessMsg = "";
            pinDigits = digits.slice(-3);
            flashNumpadKey(pinDigits.slice(-1));
            pickedStudent = null;
            autoResolveCandidate();
            syncUI();
            if (slotEls[2] && typeof slotEls[2].focus === "function") slotEls[2].focus({ preventScroll: true });
            alignGateInputAboveMobileKeyboard(slotEls[2] || s);
            return;
          }
          const ch = digits.slice(-1);
          if ((pinDigits[idx] || "") !== ch) {
            setDigitAtSlot(idx, ch);
            if (idx < 2 && slotEls[idx + 1] && typeof slotEls[idx + 1].focus === "function") {
              slotEls[idx + 1].focus({ preventScroll: true });
              alignGateInputAboveMobileKeyboard(slotEls[idx + 1]);
              return;
            }
          } else {
            syncUI();
          }
          alignGateInputAboveMobileKeyboard(s);
        });
        s.addEventListener("paste", (ev) => {
          ev.preventDefault();
          const pasted = String((ev.clipboardData && ev.clipboardData.getData("text")) || "").trim();
          const onlyNums = pasted.replace(/\D/g, "");
          if (onlyNums.length >= 1) {
            flashSuccessMsg = "";
            pinDigits = onlyNums.slice(-3);
            flashNumpadKey(pinDigits.slice(-1));
            pickedStudent = null;
            autoResolveCandidate();
            syncUI();
            const targetSlot = slotEls[Math.min(2, Math.max(0, pinDigits.length - 1))];
            if (targetSlot && typeof targetSlot.focus === "function") targetSlot.focus();
          }
        });
      }
      slotsRow.appendChild(s);
      return s;
    });
    card.appendChild(slotsRow);

    // Verification status + disambiguation / wrong-room box
    const verifyBox = document.createElement("div");
    verifyBox.className = "hsd-qcg-verify-box is-idle";
    card.appendChild(verifyBox);

    // Tactile Numeric Keypad (0-9, Clear, Backspace — syncs with physical keyboard & touch)
    const numpad = document.createElement("div");
    numpad.className = "hsd-qcg-numpad";
    numpad.setAttribute("role", "group");
    numpad.setAttribute("aria-label", "แป้นกดรหัสนักศึกษา 3 ตัวท้าย");

    ["1", "2", "3", "4", "5", "6", "7", "8", "9"].forEach((d) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hsd-qcg-key";
      b.textContent = d;
      keyBtnMap.set(d, b);
      if (interactive) b.addEventListener("click", () => pushDigit(d));
      numpad.appendChild(b);
    });

    function clearAllDigits() {
      flashNumpadKey("clear");
      flashSuccessMsg = "";
      pinDigits = "";
      pickedStudent = null;
      if (!kioskMode && !isUnifiedFieldSite && root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.clearAllPersonalization === "function") {
        root.RACM_PORTAL_API.clearAllPersonalization({ keepCurrentTab: true, skipRenderHsd: true });
      }
      syncUI();
    }

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "hsd-qcg-key is-fn";
    clearBtn.textContent = "ล้าง";
    keyBtnMap.set("clear", clearBtn);
    if (interactive) {
      clearBtn.addEventListener("click", clearAllDigits);
    }

    const zeroBtn = document.createElement("button");
    zeroBtn.type = "button";
    zeroBtn.className = "hsd-qcg-key";
    zeroBtn.textContent = "0";
    keyBtnMap.set("0", zeroBtn);
    if (interactive) zeroBtn.addEventListener("click", () => pushDigit("0"));

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "hsd-qcg-key is-fn";
    backBtn.setAttribute("aria-label", "ลบตัวท้าย");
    backBtn.textContent = "⌫";
    keyBtnMap.set("back", backBtn);
    if (interactive) backBtn.addEventListener("click", () => popDigit());

    numpad.append(clearBtn, zeroBtn, backBtn);
    card.appendChild(numpad);

    // Big Check-in Submit Button
    const submitBtn = document.createElement("button");
    submitBtn.type = "button";
    submitBtn.className = "hsd-qcg-submit-btn";
    if (interactive) submitBtn.addEventListener("click", () => submitCheckin());
    card.appendChild(submitBtn);

    function autoResolveCandidate() {
      const query = pinDigits.length === 3 ? pinDigits : "";
      if (!query) {
        pickedStudent = null;
        return;
      }
      const res = matchStudentsBy3DigitPin(query, roomId, modCode);
      // Only auto-select when uniquely matched across all 169 students so shared codes (e.g. 053) always ask user to pick!
      if (res.all.length === 1) {
        pickedStudent = res.all[0];
      } else if (pickedStudent && !res.all.some((s) => s.id === pickedStudent.id)) {
        pickedStudent = null;
      }
    }

    function setDigitAtSlot(slotIdx, d) {
      flashNumpadKey(d);
      flashSuccessMsg = "";
      pickedStudent = null;
      if (pinDigits.length === 3 && slotIdx === 0) {
        pinDigits = d;
      } else if (slotIdx >= pinDigits.length) {
        pinDigits = (pinDigits + d).slice(0, 3);
      } else {
        pinDigits = (pinDigits.slice(0, slotIdx) + d + pinDigits.slice(slotIdx + 1)).slice(0, 3);
      }
      autoResolveCandidate();
      syncUI();
    }

    function pushDigit(d) {
      flashNumpadKey(d);
      flashSuccessMsg = "";
      if (pinDigits.length >= 3) {
        pinDigits = d;
        pickedStudent = null;
      } else {
        pinDigits += d;
      }
      autoResolveCandidate();
      syncUI();
    }

    function popDigit() {
      flashNumpadKey("back");
      flashSuccessMsg = "";
      pinDigits = pinDigits.slice(0, -1);
      pickedStudent = null;
      autoResolveCandidate();
      syncUI();
    }

    function formatCandRoomPillHtml(cand) {
      const cRoom = getStudentAssignedRoom(cand, modCode);
      const cMeta = getRoomMeta(modCode, cRoom);
      if (cMeta.isFieldSiteMode) {
        const cSt = getLiveRoomJoinedStats(cRoom, modCode);
        return `<span class="hsd-ans-group-pill" style="--grp-color:${escHtml(cMeta.siteColor)}"><span class="hsd-ans-group-dot"></span>${escHtml(cMeta.siteLabel)} (${cSt.joinedCount}/${cSt.expectedCount})</span>`;
      }
      return `<span>Breakout Room ห้อง ${cRoom}</span>`;
    }

    function syncUI() {
      const pickedRoom = pickedStudent ? getStudentAssignedRoom(pickedStudent, modCode) : 0;
      if (typeof cfg.onHighlightGroup === "function") {
        cfg.onHighlightGroup(pickedRoom || 0);
      }

      if (isUnifiedFieldSite) {
        const allStats = getAllFieldSiteGroupsLiveStats(modCode);
        if (pickedStudent && pickedRoom) {
          const pMeta = getRoomMeta(modCode, pickedRoom);
          const pSt = getLiveRoomJoinedStats(pickedRoom, modCode);
          const alreadyIn = pSt.bySid.has(String(pickedStudent.id));
          const afterCnt = alreadyIn ? pSt.joinedCount : pSt.joinedCount + 1;
          pinPill.textContent = `📍 ${meta.modCode} · กลุ่ม ${pMeta.siteLabel} (${pMeta.shortPhysicalRoom})`;
          livePill.textContent = alreadyIn
            ? `🟢 ${pMeta.siteLabel}: Check-in แล้ว ${pSt.joinedCount}/${pSt.expectedCount} คน`
            : `🟢 ${pMeta.siteLabel}: ${pSt.joinedCount}/${pSt.expectedCount} → ${afterCnt}/${pSt.expectedCount} คน`;
        } else {
          pinPill.textContent = `📍 ${meta.modCode} · QR เดียวกันทั้ง 9 กลุ่มพื้นที่ (${meta.shortPhysicalRoom})`;
          livePill.textContent = `🟢 Check-in รวม ${allStats.totalJoined}/${allStats.totalExpected} คน`;
        }
      } else {
        const stats = getLiveRoomJoinedStats(roomId, modCode);
        livePill.textContent = `🟢 ออนไลน์ ${stats.joinedCount}/${stats.expectedCount} คน`;
      }

      slotEls.forEach((el, idx) => {
        const ch = pinDigits[idx] || "";
        if (el.value !== ch) el.value = ch;
        el.classList.toggle("is-filled", Boolean(ch));
        el.classList.toggle("is-active-cursor", pinDigits.length === idx || (pinDigits.length === 3 && idx === 2));
      });

      verifyBox.replaceChildren();
      verifyBox.style.removeProperty("--grp-color");
      submitBtn.style.removeProperty("--grp-color");

      const query = pinDigits;
      if (flashSuccessMsg && !query) {
        verifyBox.className = "hsd-qcg-verify-box is-matched";
        verifyBox.innerHTML = flashSuccessMsg;
      } else if (!query || pinDigits.length < 3) {
        verifyBox.className = "hsd-qcg-verify-box is-idle";
        verifyBox.textContent =
          pinDigits.length > 0
            ? `กรอกอีก ${3 - pinDigits.length} หลัก (หรือกด Enter / ยืนยัน หากเป็นเลข ${pinDigits.padStart(3, "0")})`
            : isUnifiedFieldSite
            ? `กรอกรหัส 3 ตัวท้ายในช่อง • • • เพื่อ Check-in และดูยอดผู้ Check-in ในกลุ่มพื้นที่ของคุณตามสี`
            : `กรอกรหัส 3 ตัวท้ายใหม่ในช่อง • • • แล้วกดปุ่มยืนยันเพื่อเข้าสู่ Breakout Room ที่ถูกต้อง`;
      } else {
        const res = matchStudentsBy3DigitPin(query, roomId, modCode);
        if (pickedStudent) {
          const sNo = String(pickedStudent.id).slice(-3);
          const stuRoom = getStudentAssignedRoom(pickedStudent, modCode);
          if (isUnifiedFieldSite) {
            const stuMeta = getRoomMeta(modCode, stuRoom);
            const stuGroupSt = getLiveRoomJoinedStats(stuRoom, modCode);
            const alreadyIn = stuGroupSt.bySid.has(String(pickedStudent.id));
            const prevCnt = stuGroupSt.joinedCount;
            const afterCnt = alreadyIn ? prevCnt : prevCnt + 1;
            const expCnt = stuGroupSt.expectedCount;
            verifyBox.className = "hsd-qcg-verify-box is-matched is-group-colored";
            verifyBox.style.setProperty("--grp-color", stuMeta.siteColor);
            verifyBox.innerHTML =
              `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px">` +
              `<span class="hsd-ans-group-pill" style="--grp-color:${escHtml(stuMeta.siteColor)}"><span class="hsd-ans-group-dot"></span>กลุ่ม ${escHtml(stuMeta.siteLabel)}</span>` +
              `<strong>✅ รหัส ${escHtml(pickedStudent.id)} (เบอร์ ${escHtml(sNo)}) · ${escHtml(pickedStudent.nickname || pickedStudent.name)}</strong>` +
              `</div>` +
              `<div>${
                alreadyIn
                  ? `Check-in อยู่แล้วในกลุ่ม <strong>${escHtml(stuMeta.siteLabel)}</strong> · ตอนนี้ Check-in แล้ว <strong>${prevCnt}/${expCnt} คน</strong>`
                  : `ยอด Check-in ของ <strong>${escHtml(stuMeta.siteLabel)}</strong>: จาก <strong>${prevCnt}/${expCnt}</strong> เดิม → เป็น <strong>${afterCnt}/${expCnt} คน</strong>`
              }</div>`;
          } else if (stuRoom === roomId) {
            verifyBox.className = "hsd-qcg-verify-box is-matched";
            verifyBox.innerHTML =
              `<div><strong>✅ รหัส ${escHtml(pickedStudent.id)} (เบอร์ ${escHtml(sNo)}) · ${escHtml(pickedStudent.nickname || pickedStudent.name)}</strong></div>` +
              `<div>${escHtml(pickedStudent.fullName || pickedStudent.name)} · ${meta.isFieldSiteMode ? `กลุ่ม ${escHtml(meta.siteLabel)} (${escHtml(meta.shortPhysicalRoom)})` : `Breakout Room ห้อง ${stuRoom} (${escHtml(meta.roomCode)})`}</div>`;
          } else {
            const otherMeta = getRoomMeta(modCode, stuRoom);
            const otherLbl = otherMeta.isFieldSiteMode
              ? `Breakout Room ${otherMeta.siteLabel} (${otherMeta.shortPhysicalRoom})`
              : `Breakout Room ห้อง ${stuRoom} (${otherMeta.roomCode})`;
            verifyBox.className = "hsd-qcg-verify-box is-wrong-room";
            const msgDiv = document.createElement("div");
            msgDiv.innerHTML =
              `<strong>📍 รหัส ${escHtml(pickedStudent.id)} · ${escHtml(pickedStudent.nickname || pickedStudent.name)}</strong> ` +
              `อยู่ <strong>${escHtml(otherLbl)}</strong> — กดปุ่มยืนยันด้านล่างเพื่อย้ายเข้ากลุ่มที่ถูกต้องทันที`;
            verifyBox.appendChild(msgDiv);
          }

          if (res.all.length > 1) {
            const candList = document.createElement("div");
            candList.className = "hsd-qcg-cand-list";
            res.all.slice(0, 4).forEach((cand) => {
              const cb = document.createElement("button");
              cb.type = "button";
              cb.className = `hsd-qcg-cand-btn${pickedStudent && pickedStudent.id === cand.id ? " is-selected" : ""}`;
              cb.innerHTML =
                `<span>🎓 ${escHtml(cand.id)} · <strong>${escHtml(cand.nickname || cand.name)}</strong></span>` +
                formatCandRoomPillHtml(cand);
              cb.addEventListener("click", () => {
                pickedStudent = cand;
                pinDigits = String(cand.id).slice(-3);
                syncUI();
              });
              candList.appendChild(cb);
            });
            verifyBox.appendChild(candList);
          }
        } else if (res.all.length > 1) {
          verifyBox.className = "hsd-qcg-verify-box is-idle";
          const lead = document.createElement("div");
          lead.innerHTML = `พบรหัสท้าย "${escHtml(query)}" ตรงกัน <strong>${res.all.length} คน</strong> — แตะเลือกชื่อของคุณก่อนกดยืนยัน:`;
          const candList = document.createElement("div");
          candList.className = "hsd-qcg-cand-list";
          const ordered = isUnifiedFieldSite ? res.all.slice(0, 5) : [...res.inRoom, ...res.otherRooms].slice(0, 5);
          ordered.forEach((cand) => {
            const cb = document.createElement("button");
            cb.type = "button";
            cb.className = "hsd-qcg-cand-btn";
            cb.innerHTML =
              `<span>🎓 ${escHtml(cand.id)} · <strong>${escHtml(cand.nickname || cand.name)}</strong></span>` +
              formatCandRoomPillHtml(cand);
            cb.addEventListener("click", () => {
              pickedStudent = cand;
              pinDigits = String(cand.id).slice(-3);
              syncUI();
            });
            candList.appendChild(cb);
          });
          verifyBox.append(lead, candList);
        } else {
          verifyBox.className = "hsd-qcg-verify-box is-error";
          verifyBox.textContent = `ไม่พบรหัสท้าย "${query}" ในรายชื่อนักศึกษา 169 คน`;
        }
      }

      if (pickedStudent) {
        const sNo = String(pickedStudent.id).slice(-3);
        const nick = pickedStudent.nickname ? ` ${pickedStudent.nickname}` : "";
        const assignedRoom = getStudentAssignedRoom(pickedStudent, modCode);
        if (isUnifiedFieldSite) {
          const trueMeta = getRoomMeta(modCode, assignedRoom);
          const gSt = getLiveRoomJoinedStats(assignedRoom, modCode);
          const alreadyIn = gSt.bySid.has(String(pickedStudent.id));
          const afterCnt = alreadyIn ? gSt.joinedCount : gSt.joinedCount + 1;
          submitBtn.className = "hsd-qcg-submit-btn is-ready is-group-colored";
          submitBtn.style.setProperty("--grp-color", trueMeta.siteColor);
          submitBtn.textContent = `✅ กดยืนยัน Check-in ${trueMeta.siteLabel} (${afterCnt}/${gSt.expectedCount} คน) · ${sNo}${nick} →`;
        } else if (!kioskMode && assignedRoom !== roomId) {
          const trueMeta = getRoomMeta(modCode, assignedRoom);
          const trueLbl = trueMeta.isFieldSiteMode
            ? `${trueMeta.siteLabel} (${trueMeta.shortPhysicalRoom})`
            : `ห้อง ${assignedRoom} (${trueMeta.roomCode})`;
          submitBtn.className = "hsd-qcg-submit-btn is-ready";
          submitBtn.textContent = `✅ ยืนยันและย้ายไป Breakout Room ${trueLbl} · ${sNo}${nick} →`;
        } else {
          const curLbl = meta.isFieldSiteMode
            ? `${meta.siteLabel} (${meta.shortPhysicalRoom})`
            : `ห้อง ${roomId} (${meta.roomCode})`;
          submitBtn.className = "hsd-qcg-submit-btn is-ready";
          submitBtn.textContent = `✅ ยืนยันและเข้าสู่ Breakout Room ${curLbl} · ${sNo}${nick} →`;
        }
      } else {
        submitBtn.className = "hsd-qcg-submit-btn";
        submitBtn.textContent = isUnifiedFieldSite
          ? `กรอกรหัส 3 ตัวท้ายแล้วกดยืนยันเพื่อ Check-in เข้ากลุ่มพื้นที่ของคุณ`
          : `กรอกรหัส 3 ตัวท้ายใหม่แล้วกดยืนยันเข้า Breakout Room`;
      }
    }

    function submitCheckin() {
      if (!interactive) return;
      if (!pickedStudent && pinDigits.length >= 1 && pinDigits.length <= 3) {
        const padded = pinDigits.padStart(3, "0");
        const res = matchStudentsBy3DigitPin(padded, roomId, modCode);
        if (res.all.length === 1) {
          pinDigits = padded;
          pickedStudent = res.all[0];
        } else if (res.all.length > 1) {
          pinDigits = padded;
          syncUI();
          return;
        }
      }
      if (!pickedStudent) {
        verifyBox.className = "hsd-qcg-verify-box is-error";
        verifyBox.textContent = "กรุณากรอกรหัสนักศึกษา 3 ตัวท้ายและเลือกชื่อของคุณก่อนกดยืนยัน";
        return;
      }

      const stuDone = pickedStudent;
      const sNo = String(stuDone.id).slice(-3);
      const nick = stuDone.nickname || stuDone.name || "";
      const assignedRoom = getStudentAssignedRoom(stuDone, modCode);
      const targetCheckinRoom = isUnifiedFieldSite ? assignedRoom : roomId;
      const targetMeta = getRoomMeta(modCode, targetCheckinRoom);

      if (kioskMode) {
        const beforeSt = getLiveRoomJoinedStats(targetCheckinRoom, modCode);
        const wasIn = beforeSt.bySid.has(String(stuDone.id));
        if (live && typeof live.checkinStudentToRoom === "function") {
          live.checkinStudentToRoom(stuDone, targetCheckinRoom, modCode, 0, { kioskMode: true });
        } else if (live && typeof live.joinSessionWithStudent === "function") {
          live.joinSessionWithStudent(stuDone, targetCheckinRoom, modCode, 0);
        }
        const afterSt = getLiveRoomJoinedStats(targetCheckinRoom, modCode);
        const shownCnt = Math.max(afterSt.joinedCount, wasIn ? beforeSt.joinedCount : beforeSt.joinedCount + 1);
        pinDigits = "";
        pickedStudent = null;
        flashSuccessMsg = isUnifiedFieldSite
          ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px"><span class="hsd-ans-group-pill" style="--grp-color:${escHtml(targetMeta.siteColor)}"><span class="hsd-ans-group-dot"></span>กลุ่ม ${escHtml(targetMeta.siteLabel)} · ${shownCnt}/${afterSt.expectedCount} คน</span><strong>✅ Check-in สำเร็จ! เบอร์ ${escHtml(sNo)} · ${escHtml(nick)}</strong></div><div>ยอด Check-in ของ ${escHtml(targetMeta.siteLabel)} อัปเดตจาก ${beforeSt.joinedCount}/${afterSt.expectedCount} เป็น <strong>${shownCnt}/${afterSt.expectedCount} คน</strong></div>`
          : `<div><strong>✅ Check-in สำเร็จ! เบอร์ ${escHtml(sNo)} · ${escHtml(nick)}</strong></div><div>อัปเดตขึ้น Live Lobby ห้อง ${escHtml(targetMeta.roomCode)} แล้ว</div>`;
        if (flashTimer) clearTimeout(flashTimer);
        flashTimer = setTimeout(() => {
          flashSuccessMsg = "";
          if (card.isConnected) syncUI();
        }, 4800);
        syncUI();
        if (typeof cfg.onCompletedCheckin === "function") {
          cfg.onCompletedCheckin(stuDone, targetCheckinRoom, 0, null);
        }
        return;
      }

      saveStepPinPrefillStudent(stuDone);
      if (!isUnifiedFieldSite && assignedRoom !== roomId) {
        const recOther = markStudentCheckedIn(modCode, assignedRoom, stuDone, 0, { skipLiveBroadcast: true });
        if (root.RACM_HSD_ROOM_PAGE && hasDedicatedRoomHtml(modCode)) {
          window.location.href = buildStudentCheckinHrefWithSid(modCode, assignedRoom, stuDone);
          return;
        }
        if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
          try {
            root.RACM_PORTAL_API.applyMyStudent(stuDone, true);
          } catch (_) {}
        }
        if (typeof cfg.onCompletedCheckin === "function") {
          cfg.onCompletedCheckin(stuDone, assignedRoom, 0, recOther);
        }
        return;
      }
      const rec = markStudentCheckedIn(modCode, targetCheckinRoom, stuDone, 0);
      if (root && root.RACM_PORTAL_API && typeof root.RACM_PORTAL_API.applyMyStudent === "function") {
        try {
          root.RACM_PORTAL_API.applyMyStudent(stuDone, true);
        } catch (_) {}
      }
      if (typeof cfg.onCompletedCheckin === "function") {
        cfg.onCompletedCheckin(stuDone, targetCheckinRoom, 0, rec);
      }
    }

    card._prefillStudent = (stu) => {
      if (!stu || !stu.id) return;
      flashSuccessMsg = "";
      pickedStudent = stu;
      pinDigits = String(stu.id).slice(-3);
      syncUI();
    };
    card._resetPinState = () => {
      flashSuccessMsg = "";
      pinDigits = "";
      pickedStudent = null;
      syncUI();
    };
    card._syncUI = syncUI;
    card._pushDigit = pushDigit;
    card._popDigit = popDigit;
    card._clearDigits = clearAllDigits;
    card._submitCheckin = submitCheckin;
    card._hasDigits = () => Boolean(pinDigits.length > 0);
    card._canSubmit = () => Boolean(pickedStudent || (pinDigits.length >= 1 && pinDigits.length <= 3));
    card._hasPickedStudent = () => Boolean(pickedStudent);

    syncUI();
    return card;
  }

  function buildRoomCheckinStatusPanelDOM(arg1, arg2, arg3) {
    const cfg =
      arg1 && typeof arg1 === "object"
        ? arg1
        : Object.assign({}, arg3 || {}, { modCode: arg1, roomId: arg2 });
    const modCode = String(cfg.modCode || "HS1").toUpperCase();
    const isUnifiedFieldSite = isFieldSiteBreakoutModule(modCode) && cfg.unifiedFieldSiteCheckin !== false;
    const roomId = clampRoomId(cfg.roomId || 1, modCode);
    const meta = getRoomMeta(modCode, roomId);
    let highlightedGroupId = Number(cfg.highlightGroupId) || 0;

    const panel = document.createElement("div");
    panel.className = "hsd-qr-status-side-card";
    panel.setAttribute("data-hsd-checkin-status-panel", "1");

    function renderPanel() {
      panel.replaceChildren();

      if (isUnifiedFieldSite) {
        const allStats = getAllFieldSiteGroupsLiveStats(modCode);
        const pct = Math.min(100, Math.round((allStats.totalJoined / Math.max(1, allStats.totalExpected)) * 100));
        const hlGroup = highlightedGroupId ? allStats.groups.find((g) => g.roomId === highlightedGroupId) : null;

        // 1. Dark Unified Blank Live Lobby Header
        const head = document.createElement("div");
        head.className = "hsd-qsp-head";

        const headTop = document.createElement("div");
        headTop.className = "hsd-qsp-head-top";
        const kicker = document.createElement("span");
        kicker.className = "hsd-qsp-kicker";
        kicker.textContent =
          allStats.totalJoined === 0
            ? `🟢 BLANK LIVE LOBBY · ห้อง ${meta.shortPhysicalRoom} (ใช้ QR เดียวกันทั้ง 9 กลุ่ม)`
            : `🟢 LIVE LOBBY · ห้อง ${meta.shortPhysicalRoom} (รวมทั้ง 9 กลุ่มพื้นที่ภาคสนาม)`;

        const qrBtn = document.createElement("button");
        qrBtn.type = "button";
        qrBtn.className = "hsd-qsp-qr-btn";
        qrBtn.textContent = "📱 QR รวม 9 กลุ่ม";
        qrBtn.addEventListener("click", () => openRoomQrZoomModal(modCode, 1));
        headTop.append(kicker, qrBtn);

        const titleRow = document.createElement("div");
        titleRow.className = "hsd-qsp-title-row";
        const hTitle = document.createElement("h4");
        hTitle.className = "hsd-qsp-title";
        if (hlGroup) {
          hTitle.innerHTML = `<span class="hsd-ans-group-dot" style="background:${escHtml(hlGroup.siteColor)};display:inline-block;vertical-align:middle;margin-right:6px"></span>กลุ่ม ${escHtml(hlGroup.siteLabel)} · Check-in แล้ว ${hlGroup.joinedCount}/${hlGroup.expectedCount} คน`;
        } else {
          hTitle.textContent = `Check-in รวมทั้ง 9 กลุ่มตอนนี้ ${allStats.totalJoined}/${allStats.totalExpected} คน`;
        }
        const waitSpan = document.createElement("span");
        waitSpan.className = "hsd-qsp-wait-badge";
        waitSpan.textContent = hlGroup
          ? `รวมทั้งห้อง ${allStats.totalJoined}/${allStats.totalExpected} คน`
          : allStats.totalJoined === 0
          ? "เริ่มจาก Blank Live Lobby"
          : `กำลัง Check-in ${allStats.groups.filter((g) => g.joinedCount > 0).length}/9 กลุ่ม`;
        titleRow.append(hTitle, waitSpan);

        const progTrack = document.createElement("div");
        progTrack.className = "hsd-qsp-prog-track";
        const progFill = document.createElement("div");
        progFill.className = "hsd-qsp-prog-fill";
        if (hlGroup) {
          const gPct = Math.min(100, Math.round((hlGroup.joinedCount / Math.max(1, hlGroup.expectedCount)) * 100));
          progFill.style.width = `${gPct}%`;
          progFill.style.background = hlGroup.siteColor;
        } else {
          progFill.style.width = `${pct}%`;
        }
        progTrack.appendChild(progFill);

        head.append(headTop, titleRow, progTrack);
        panel.appendChild(head);

        // 2. 9 Color-Coded Fieldwork Group Scoreboard (0/20 .. 0/18 -> 5/18)
        const groupStrip = document.createElement("div");
        groupStrip.className = "hsd-qsp-hs6-group-strip";
        allStats.groups.forEach((g) => {
          const isTarget = highlightedGroupId === g.roomId;
          const badge = document.createElement("div");
          badge.className =
            `hsd-qsp-hs6-group-chip` +
            `${g.joinedCount > 0 ? " has-joined" : " is-zero"}` +
            `${isTarget ? " is-preview-target" : ""}`;
          badge.style.setProperty("--grp-color", g.siteColor);
          badge.innerHTML =
            `<span class="hsd-ans-group-dot"></span>` +
            `<span class="hsd-qsp-hs6-gname">${escHtml(g.siteLabel)}</span>` +
            `<strong class="hsd-qsp-hs6-gcnt">${g.joinedCount}/${g.expectedCount}</strong>`;
          groupStrip.appendChild(badge);
        });
        panel.appendChild(groupStrip);

        // 3. Blank Live Lobby Body (shows ONLY checked-in students colored by group — starts blank!)
        if (!allStats.allJoinedStudents.length) {
          const blankBox = document.createElement("div");
          blankBox.className = "hsd-qsp-blank-lobby";
          blankBox.innerHTML =
            `<div class="hsd-qsp-blank-badge">✨ BLANK LIVE LOBBY</div>` +
            `<div class="hsd-qsp-blank-title">เริ่มจากหน้าว่าง — รอนักศึกษาทั้ง 9 กลุ่มกดรหัส 3 ตัวท้ายเพื่อ Check-in</div>` +
            `<div class="hsd-qsp-blank-sub">พอกดรหัสเสร็จ ระบบจะแสดงชื่อพร้อมสีประจำกลุ่มพื้นที่ (1–9) และอัปเดตยอดผู้ Check-in ของกลุ่มนั้นทันที</div>`;
          panel.appendChild(blankBox);
        } else {
          const grid = document.createElement("div");
          grid.className = "hsd-qsp-roster-grid is-hs6-colored-feed";
          allStats.allJoinedStudents.forEach((p) => {
            const sid = String(p.studentId || "");
            const sNo = p.shortNo || (sid ? sid.slice(-3) : "");
            const dispName = p.nickname
              ? `${p.nickname}`
              : String(p.name || p.fullName || "นักศึกษา").split(" ")[0];
            const item = document.createElement("div");
            item.className = "hsd-qsp-stu-chip is-checked-in is-group-colored";
            item.style.setProperty("--grp-color", p.siteColor);
            item.title = `${sid} · ${p.fullName || dispName} — ${p.siteLabel} (${p.groupJoinedCount}/${p.groupExpectedCount} คน)`;
            item.innerHTML =
              `<span class="hsd-qsp-stu-code">${escHtml(sNo)}</span>` +
              `<span class="hsd-qsp-stu-name">${escHtml(dispName)}</span>` +
              `<span class="hsd-ans-group-pill" style="--grp-color:${escHtml(p.siteColor)}"><span class="hsd-ans-group-dot"></span>${escHtml(p.siteLabel)} · ${p.groupJoinedCount}/${p.groupExpectedCount}</span>`;
            grid.appendChild(item);
          });
          panel.appendChild(grid);
        }

        // 4. Footer
        const foot = document.createElement("div");
        foot.className = "hsd-qsp-foot";
        const hint = document.createElement("span");
        hint.className = "hsd-qsp-foot-hint";
        hint.textContent = "💡 ทั้ง 9 กลุ่มใช้ QR Code เดียวกัน — แยกสีประจำกลุ่มพื้นที่ (1–9) และนับยอด Check-in รายกลุ่มอัตโนมัติ";
        foot.appendChild(hint);
        if (typeof cfg.onPreviewSlides === "function") {
          const slideBtn = document.createElement("button");
          slideBtn.type = "button";
          slideBtn.className = "btn sm";
          slideBtn.textContent = `เปิดดูสไลด์ ${meta.modCode} →`;
          slideBtn.addEventListener("click", () => cfg.onPreviewSlides());
          foot.appendChild(slideBtn);
        }
        panel.appendChild(foot);
        return;
      }

      const stats = getLiveRoomJoinedStats(roomId, modCode);
      const pct = Math.min(100, Math.round((stats.joinedCount / Math.max(1, stats.expectedCount)) * 100));

      // 1. Dark Status Header (mirrors Slide 1 Room PIN + Live Online Status header)
      const head = document.createElement("div");
      head.className = "hsd-qsp-head";

      const headTop = document.createElement("div");
      headTop.className = "hsd-qsp-head-top";
      const kicker = document.createElement("span");
      kicker.className = "hsd-qsp-kicker";
      kicker.textContent = meta.isFieldSiteMode
        ? `🟢 LIVE ONLINE · กลุ่ม ${meta.siteLabel} · ห้อง ${meta.shortPhysicalRoom} (${meta.pinCode})`
        : `🟢 LIVE ONLINE · ห้อง ${meta.roomCode} (${meta.pinCode})`;

      const qrBtn = document.createElement("button");
      qrBtn.type = "button";
      qrBtn.className = "hsd-qsp-qr-btn";
      qrBtn.textContent = meta.isFieldSiteMode ? "📱 QR รวม 9 กลุ่ม" : "📱 QR ห้องนี้";
      qrBtn.addEventListener("click", () => openRoomQrZoomModal(modCode, roomId));
      headTop.append(kicker, qrBtn);

      const titleRow = document.createElement("div");
      titleRow.className = "hsd-qsp-title-row";
      const hTitle = document.createElement("h4");
      hTitle.className = "hsd-qsp-title";
      hTitle.textContent = meta.isFieldSiteMode
        ? `สมาชิกกลุ่ม ${meta.siteLabel} · ออนไลน์ตอนนี้ ${stats.joinedCount}/${stats.expectedCount} คน`
        : `สมาชิกห้อง ${meta.roomCode} · ออนไลน์ตอนนี้ ${stats.joinedCount}/${stats.expectedCount} คน`;
      const waitSpan = document.createElement("span");
      waitSpan.className = "hsd-qsp-wait-badge";
      const remain = Math.max(0, stats.expectedCount - stats.joinedCount);
      waitSpan.textContent = remain === 0 ? "🎉 ออนไลน์ครบทุกคน!" : `ออฟไลน์ ${remain} คน`;
      titleRow.append(hTitle, waitSpan);

      const progTrack = document.createElement("div");
      progTrack.className = "hsd-qsp-prog-track";
      const progFill = document.createElement("div");
      progFill.className = "hsd-qsp-prog-fill";
      progFill.style.width = `${pct}%`;
      progTrack.appendChild(progFill);

      head.append(headTop, titleRow, progTrack);
      panel.appendChild(head);

      // 2. Live Student Online Status Grid
      const grid = document.createElement("div");
      grid.className = "hsd-qsp-roster-grid";
      meta.assignedStudents.forEach((stu) => {
        const sid = String(stu.id || "");
        const sNo = sid.slice(-3);
        const pres = stats.bySid.get(sid);
        const joined = Boolean(pres);
        const dispName = stu.nickname
          ? `${stu.nickname} (${String(stu.name || stu.fullName || "").split(" ")[0]})`
          : String(stu.name || stu.fullName || "").split(" ")[0];

        const item = document.createElement(joined ? "div" : "button");
        if (!joined) item.type = "button";
        item.className = `hsd-qsp-stu-chip${joined ? " is-checked-in" : " is-waiting"}`;
        item.title = joined
          ? `${sid} · ${stu.fullName || stu.name} — ออนไลน์อยู่ตอนนี้`
          : `แตะเพื่อเลือกเบอร์ ${sNo} (${stu.nickname || stu.name}) ไปยังช่องยืนยันตัวตนด้านซ้าย`;
        item.innerHTML =
          `<span class="hsd-qsp-stu-code">${escHtml(sNo)}</span>` +
          `<span class="hsd-qsp-stu-name">${escHtml(dispName)}</span>` +
          `<span class="hsd-qsp-stu-badge">${joined ? "🟢 ออนไลน์" : "⚪ ออฟไลน์"}</span>`;
        if (!joined && typeof cfg.onPickStudent === "function") {
          item.addEventListener("click", () => cfg.onPickStudent(stu));
        }
        grid.appendChild(item);
      });
      panel.appendChild(grid);

      // 3. Hint + Optional Slide Preview Footer
      const foot = document.createElement("div");
      foot.className = "hsd-qsp-foot";
      const hint = document.createElement("span");
      hint.className = "hsd-qsp-foot-hint";
      hint.textContent = "💡 กรอกรหัส 3 ตัวท้ายครั้งเดียว — เปิดแท็บค้างไว้ = ออนไลน์อัตโนมัติ · ปิดแท็บ/ออกจากหน้า = ออฟไลน์ทันที";
      foot.appendChild(hint);
      if (typeof cfg.onPreviewSlides === "function") {
        const slideBtn = document.createElement("button");
        slideBtn.type = "button";
        slideBtn.className = "btn sm";
        slideBtn.textContent = `เปิดสไลด์ ${meta.modCode} →`;
        slideBtn.addEventListener("click", () => cfg.onPreviewSlides());
        foot.appendChild(slideBtn);
      }
      panel.appendChild(foot);
    }

    panel._setHighlightGroup = (gId) => {
      const next = Number(gId) || 0;
      if (next !== highlightedGroupId) {
        highlightedGroupId = next;
        renderPanel();
      }
    };
    panel._syncStatus = renderPanel;
    renderPanel();
    return panel;
  }

  function renderStudentQrCheckinGateDOM(container, opts) {
    if (!container || typeof document === "undefined") return;
    teardownCheckinGateListeners();

    const cfg = opts || {};
    const live = root && root.RACM_LIVE_CLASSROOM;
    const modCode = String(cfg.modCode || "HS1").toUpperCase();
    const isUnifiedFieldSite = isFieldSiteBreakoutModule(modCode) && cfg.unifiedFieldSiteCheckin !== false;
    const roomId = clampRoomId(cfg.roomId || (live ? live.getRoomId() : 1), modCode);
    const meta = getRoomMeta(modCode, roomId);

    if (live && typeof live.setActiveModule === "function") {
      live.setActiveModule(modCode);
    }
    if (!isUnifiedFieldSite && live && live.getRoomId() !== roomId) {
      live.setRoom(roomId, false);
    }

    const gateNavRow = document.createElement("div");
    gateNavRow.className = "hsd-no-print";
    gateNavRow.style.cssText = "display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:10px;";
    gateNavRow.innerHTML = `
      <span style="font-size:12.5px;color:var(--muted, #64748b);font-weight:600">📍 ${
        isUnifiedFieldSite
          ? `Check-in คาบ ${escHtml(modCode)} — ใช้ QR เดียวกันทั้ง 9 กลุ่มพื้นที่ภาคสนาม (ห้อง ${escHtml(meta.shortPhysicalRoom)})`
          : `ยืนยันตัวตนเข้าห้องกลุ่มย่อย ${escHtml(modCode)} (${meta.isFieldSiteMode ? `กลุ่มพื้นที่ ${escHtml(meta.siteLabel)}` : `ห้องที่ ${roomId}`})`
      }</span>
    `;
    container.appendChild(gateNavRow);

    const wrap = document.createElement("div");
    wrap.className = "hsd-qr-checkin-gate-wrap is-side-by-side";

    let statusPanel = null;
    const checkinCard = buildRoomCheckinCardElement({
      modCode,
      roomId,
      unifiedFieldSiteCheckin: isUnifiedFieldSite,
      variant: "full",
      kioskMode: false,
      onHighlightGroup: (gId) => {
        if (statusPanel && typeof statusPanel._setHighlightGroup === "function") {
          statusPanel._setHighlightGroup(gId);
        }
      },
      onCompletedCheckin: (pickedStudent, rId, finalTeam, rec) => {
        teardownCheckinGateListeners();
        if (typeof cfg.onCompletedCheckin === "function") {
          cfg.onCompletedCheckin(pickedStudent, rId, finalTeam, rec);
        }
      }
    });

    statusPanel = buildRoomCheckinStatusPanelDOM({
      modCode,
      roomId,
      unifiedFieldSiteCheckin: isUnifiedFieldSite,
      onPickStudent: (stu) => {
        if (checkinCard && typeof checkinCard._prefillStudent === "function") {
          checkinCard._prefillStudent(stu);
          checkinCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      },
      onPreviewSlides: cfg.onPreviewSlides
    });

    wrap.append(checkinCard, statusPanel);

    if (live && typeof live.on === "function") {
      activeCheckinPresUnsub = live.on("presence", () => {
        if (!wrap.isConnected) return;
        if (typeof checkinCard._syncUI === "function") checkinCard._syncUI();
        if (typeof statusPanel._syncStatus === "function") statusPanel._syncStatus();
      });
    }

    container.appendChild(wrap);
  }

  const api = {
    PROD_STUDENT_BASE,
    PROD_FACULTY_BASE,
    HS6_FIELD_SITE_ROOMS,
    HS6_SHARED_INSTRUCTOR,
    HS6_SHARED_STUDENT_QR_URL,
    HS6_SHARED_SHORT_URL,
    isFieldSiteBreakoutModule,
    getModuleRoomCount,
    getModuleRoomIds,
    clampRoomId,
    getStudentAssignedRoom,
    hasDedicatedRoomHtml,
    getDedicatedRoomHtmlFile,
    buildQrMatrix,
    buildQrSvg,
    buildQrPngBytes,
    getRoomMeta,
    getCentralPdfMeta,
    getAllModuleRoomMetas,
    getAllHs1RoomMetas,
    saveStepPinPrefillStudent,
    clearStepPinPrefillStudent,
    clearAllStudentIdentityFromQr,
    getSavedStudentFromStorage,
    getInitialStepPinStudent,
    buildStudentCheckinHrefWithSid,
    getStudentCheckinRecord,
    isStudentCheckedIn,
    markStudentCheckedIn,
    syncStudentAutoCheckinToLive,
    clearStudentCheckin,
    matchStudentsBy3DigitPin,
    getLiveRoomJoinedStats,
    getAllFieldSiteGroupsLiveStats,
    exportRoomCheckinCsv,
    openResetCheckinConfirmModal,
    closeResetCheckinConfirmModal,
    openRoomQrZoomModal,
    closeRoomQrZoomModal,
    buildSixRoomPptsSectionDOM,
    buildCompactStepPinLockDOM,
    buildHs6InSlidePinCheckinWidgetDOM,
    buildRoomCheckinCardElement,
    buildRoomCheckinStatusPanelDOM,
    renderStudentQrCheckinGateDOM,
    teardownCheckinGateListeners
  };

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("pageshow", (ev) => {
      if (typeof document === "undefined") return;
      document
        .querySelectorAll(".hsd-six-room-ppts-section[data-hsd-pin-resettable='1'], .hsd-compact-step-lock[data-hsd-pin-resettable='1']")
        .forEach((el) => {
          if (ev && ev.persisted && typeof el._refreshSavedPinState === "function") {
            try {
              el._refreshSavedPinState();
            } catch (_) {}
          }
        });
      const act = document.activeElement;
      if (
        act &&
        act.classList &&
        (act.classList.contains("hsd-srp-pin-input") || act.classList.contains("hsd-csl-input")) &&
        typeof act.blur === "function"
      ) {
        act.blur();
      }
    });
  }

  if (root) {
    root.RACM_HSD_ROOM_QR = api;
  }

  /* ==========================================================================
     HS6 Full-Bleed Native Framework Visuals & Auto-Fit Engine (All 8 Slides)
     ========================================================================== */
  const HS6_FW_SPEC_BY_KEY = {
    "cs-8-1-framework": "uhc-effective-coverage",
    "hs6_fw_uhc_effective_coverage": "uhc-effective-coverage",
    "cs-8-2-framework": "uhc-financial-protection",
    "hs6_fw_uhc_cube_financial_protection": "uhc-financial-protection",
    "cs-9-1-framework-1": "insurance-basic-assumptions",
    "hs6_fw_insurance_basic_assumptions": "insurance-basic-assumptions",
    "cs-9-1-framework-2": "oic-21-exclusions",
    "hs6_fw_oic_21_exclusions": "oic-21-exclusions",
    "cs-9-2-framework": "sss-sections-comparison",
    "hs6_fw_sss_sections_comparison": "sss-sections-comparison",
    "cs-10-1-framework-1": "fee-for-service",
    "hs6_fw_fee_for_service": "fee-for-service",
    "cs-10-1-framework-2": "capitation-mechanism",
    "hs6_fw_capitation_mechanism": "capitation-mechanism",
    "cs-10-2-framework-risk": "financial-risk-continuum",
    "hs6_fw_financial_risk_continuum": "financial-risk-continuum",
    "cs-10-2-framework": "whr2000-payment-behavior",
    "hs6_fw_whr2000_payment_behavior": "whr2000-payment-behavior"
  };

  let hs6FwFontDeltaPx = 0;

  function resolveHs6FwVariant(fw) {
    if (!fw) return "";
    if (fw.id && HS6_FW_SPEC_BY_KEY[fw.id]) return HS6_FW_SPEC_BY_KEY[fw.id];
    const src = String(fw.imageSrc || "");
    const keys = Object.keys(HS6_FW_SPEC_BY_KEY);
    for (let i = 0; i < keys.length; i += 1) {
      if (src.includes(keys[i])) return HS6_FW_SPEC_BY_KEY[keys[i]];
    }
    return "";
  }

  function buildUhcEffectiveCoverageSvgMarkup() {
    return `
      <svg class="hs6-fw-cube-svg" viewBox="0 0 905 635" role="img" aria-label="UHC Cube และ HRH Effective Coverage Cascade พร้อมคำอธิบายภาษาไทยและลูกศรเคลื่อนไหว">
        <defs>
          <linearGradient id="hs6UhcOuterTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#d5dce6"/>
            <stop offset="100%" stop-color="#bcc6d4"/>
          </linearGradient>
          <linearGradient id="hs6UhcOuterBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#e5eaf1"/>
            <stop offset="100%" stop-color="#d8e0ea"/>
          </linearGradient>
          <linearGradient id="hs6UhcOuterSide" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#cbd5e1"/>
            <stop offset="100%" stop-color="#b4c0cf"/>
          </linearGradient>
          <linearGradient id="hs6HrhFront" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#9b963b"/>
            <stop offset="100%" stop-color="#bab556"/>
          </linearGradient>
          <linearGradient id="hs6HrhTop" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#e5e19b"/>
            <stop offset="100%" stop-color="#d4cf7c"/>
          </linearGradient>
          <linearGradient id="hs6HrhPrism" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f5f3c4" stop-opacity="0.78"/>
            <stop offset="100%" stop-color="#e6e29c" stop-opacity="0.62"/>
          </linearGradient>
          <marker id="hs6ArrBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#1d4ed8"/>
          </marker>
          <marker id="hs6ArrTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#0d9488"/>
          </marker>
          <marker id="hs6ArrRose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#e11d48"/>
          </marker>
          <marker id="hs6ArrAmber" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#d97706"/>
          </marker>
          <marker id="hs6ArrGreen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#059669"/>
          </marker>
        </defs>

        <!-- 1. OUTER UHC CUBE (3D Isometric Perspective) -->
        <rect x="135" y="54" width="465" height="290" fill="url(#hs6UhcOuterBack)" stroke="#64748b" stroke-width="1.8"/>
        <polygon points="40,136 135,54 135,344 40,426" fill="#dce3ec" stroke="#64748b" stroke-width="1.8"/>
        <polygon points="40,426 135,344 600,344 505,426" fill="#eef2f7" stroke="#64748b" stroke-width="1.8"/>
        <polygon points="40,136 135,54 600,54 505,136" fill="url(#hs6UhcOuterTop)" fill-opacity="0.55" stroke="#475569" stroke-width="2"/>
        <polygon points="505,136 600,54 600,344 505,426" fill="url(#hs6UhcOuterSide)" fill-opacity="0.48" stroke="#475569" stroke-width="2"/>

        <!-- Outer UHC Cube Header Badge -->
        <g transform="translate(146, 64)">
          <rect x="0" y="0" width="356" height="34" rx="9" fill="#0f172a" fill-opacity="0.9"/>
          <text x="178" y="22" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="14.8" font-weight="800" fill="#ffffff">1. UHC Cube — กล่องหลักประกันสุขภาพถ้วนหน้า</text>
        </g>

        <!-- 2. INNER HRH CUBE BOUNDING PRISM -->
        <polygon points="154,222 196,188 552,188 510,222" fill="url(#hs6HrhPrism)" stroke="#78716c" stroke-width="1.6" stroke-dasharray="6 4"/>
        <rect x="154" y="222" width="356" height="188" fill="url(#hs6HrhPrism)" stroke="#57534e" stroke-width="1.7" stroke-dasharray="6 4"/>
        <polygon points="510,222 552,188 552,376 510,410" fill="#ebe7aa" fill-opacity="0.78" stroke="#78716c" stroke-width="1.6"/>

        <!-- Inner HRH Cube Label Pill (cleanly positioned inside outer cube frame x=135..505) -->
        <g transform="translate(144, 148)">
          <rect x="0" y="0" width="352" height="30" rx="8" fill="#fefce8" stroke="#ca8a04" stroke-width="1.5"/>
          <text x="176" y="19.5" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="800" fill="#713f12">2. HRH Cube: เพดานความครอบคลุมจาก “ความพร้อมของกำลังคน”</text>
        </g>

        <!-- 3. 5-STEP TANAHASHI EFFECTIVE COVERAGE STAIRCASE -->
        <polygon points="154,376 196,342 267,342 225,376" fill="url(#hs6HrhTop)" stroke="#57534e" stroke-width="1.4"/>
        <polygon points="225,340 267,306 338,306 296,340" fill="url(#hs6HrhTop)" stroke="#57534e" stroke-width="1.4"/>
        <polygon points="296,304 338,270 409,270 367,304" fill="url(#hs6HrhTop)" stroke="#57534e" stroke-width="1.4"/>
        <polygon points="367,268 409,234 480,234 438,268" fill="url(#hs6HrhTop)" stroke="#57534e" stroke-width="1.4"/>
        <polygon points="438,232 480,198 552,198 510,232" fill="url(#hs6HrhTop)" stroke="#57534e" stroke-width="1.4"/>
        <polygon points="510,232 552,198 552,376 510,410" fill="#d9d482" stroke="#57534e" stroke-width="1.5"/>

        <polygon points="154,410 154,376 225,376 225,340 296,340 296,304 367,304 367,268 438,268 438,232 510,232 510,410"
                 fill="url(#hs6HrhFront)" stroke="#3f3d1d" stroke-width="2.2"/>

        <!-- Bilingual Step Labels (66px wide inside each 71px step — zero riser overlap!) -->
        <g font-family="'Anuphan','Sarabun',sans-serif" text-anchor="middle">
          <g class="hs6-svg-step-glow-1">
            <rect x="156.5" y="380" width="66" height="27" rx="5" fill="#ffffff" fill-opacity="0.93"/>
            <text x="189.5" y="391.5" font-size="9.6" font-weight="800" fill="#0f172a">Availability</text>
            <text x="189.5" y="403" font-size="8.6" font-weight="700" fill="#334155">มีบริการ</text>
          </g>
          <g class="hs6-svg-step-glow-2">
            <rect x="227.5" y="344" width="66" height="27" rx="5" fill="#ffffff" fill-opacity="0.93"/>
            <text x="260.5" y="355.5" font-size="9.6" font-weight="800" fill="#0f172a">Accessibility</text>
            <text x="260.5" y="367" font-size="8.6" font-weight="700" fill="#334155">เข้าถึงได้</text>
          </g>
          <g class="hs6-svg-step-glow-3">
            <rect x="298.5" y="308" width="66" height="27" rx="5" fill="#ffffff" fill-opacity="0.93"/>
            <text x="331.5" y="319.5" font-size="9.4" font-weight="800" fill="#0f172a">Acceptability</text>
            <text x="331.5" y="331" font-size="8.6" font-weight="700" fill="#334155">ยอมรับได้</text>
          </g>
          <g class="hs6-svg-step-glow-4">
            <rect x="369.5" y="272" width="66" height="27" rx="5" fill="#ffffff" fill-opacity="0.93"/>
            <text x="402.5" y="283.5" font-size="9.6" font-weight="800" fill="#0f172a">Utilization</text>
            <text x="402.5" y="295" font-size="8.6" font-weight="700" fill="#334155">ใช้จริง</text>
          </g>
          <g class="hs6-svg-step-glow-5">
            <rect x="441" y="236" width="66" height="30" rx="6" fill="#ecfdf5" stroke="#059669" stroke-width="1.6"/>
            <text x="474" y="249" font-size="10.8" font-weight="900" fill="#065f46">Quality</text>
            <text x="474" y="261" font-size="9.2" font-weight="800" fill="#047857">ได้ผลจริง</text>
          </g>
        </g>

        <!-- Animated Escalating Effective Coverage Flow Curve -->
        <path d="M 176 368 Q 245 316 322 284 T 474 222" fill="none" stroke="#059669" stroke-width="3.6" class="hs6-svg-flow-dash" marker-end="url(#hs6ArrGreen)"/>
        <g transform="translate(162, 232)">
          <rect x="0" y="0" width="214" height="26" rx="13" fill="#ecfdf5" stroke="#10b981" stroke-width="1.5"/>
          <text x="107" y="17" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.8" font-weight="800" fill="#065f46">⤴ ไต่บันได 5 ขั้นสู่ Effective Coverage</text>
        </g>

        <!-- Outer Cube Front Frame Outline -->
        <rect x="40" y="136" width="465" height="290" fill="none" stroke="#334155" stroke-width="2.4"/>

        <!-- 4. Y AXIS & COST-TO-USER GAP ARROWS -->
        <line x1="616" y1="60" x2="616" y2="180" stroke="#e11d48" stroke-width="3.2" class="hs6-svg-flow-dash" marker-start="url(#hs6ArrRose)" marker-end="url(#hs6ArrRose)"/>
        <g transform="translate(630, 62)">
          <rect x="0" y="0" width="264" height="58" rx="10" fill="#fff1f2" stroke="#fda4af" stroke-width="1.5"/>
          <text x="11" y="21" font-family="'Anuphan','Sarabun',sans-serif" font-size="12.6" font-weight="800" fill="#9f1239">ภาระจ่ายเงินเองหน้างาน (OOP)</text>
          <text x="11" y="39" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="700" fill="#be123c">(Services that entail a cost</text>
          <text x="11" y="53" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="700" fill="#be123c">to the user)</text>
        </g>

        <line x1="616" y1="340" x2="616" y2="192" stroke="#1d4ed8" stroke-width="3.4" marker-end="url(#hs6ArrBlue)"/>
        <g transform="translate(630, 134)">
          <g class="hs6-svg-nudge-y">
            <rect x="0" y="0" width="264" height="84" rx="11" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.6"/>
            <text x="11" y="22" font-family="'Anuphan','Sarabun',sans-serif" font-size="13" font-weight="800" fill="#1e3a8a">↑ แกน Y (Direct Costs Covered)</text>
            <text x="11" y="42" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.6" font-weight="700" fill="#1e293b">สัดส่วนค่าใช้จ่ายที่ไม่ต้องจ่ายเงินเอง</text>
            <text x="11" y="60" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.6" font-weight="600" fill="#475569">(Proportion of services not requiring</text>
            <text x="11" y="75" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.6" font-weight="600" fill="#475569">out-of-pocket fee at point of service)</text>
          </g>
        </g>

        <!-- 5. Z AXIS & ESSENTIAL SERVICES GAP ARROWS -->
        <line x1="558" y1="380" x2="602" y2="344" stroke="#d97706" stroke-width="3.2" marker-start="url(#hs6ArrAmber)" marker-end="url(#hs6ArrAmber)"/>
        <g transform="translate(630, 234)">
          <rect x="0" y="0" width="264" height="54" rx="10" fill="#fffbeb" stroke="#fcd34d" stroke-width="1.5"/>
          <text x="11" y="22" font-family="'Anuphan','Sarabun',sans-serif" font-size="12.4" font-weight="800" fill="#92400e">ช่องว่างชุดบริการที่ยังไม่ครอบคลุม</text>
          <text x="11" y="41" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="700" fill="#b45309">(Gaps in essential services)</text>
        </g>

        <line x1="522" y1="436" x2="626" y2="350" stroke="#0d9488" stroke-width="3.6" class="hs6-svg-flow-dash" marker-end="url(#hs6ArrTeal)"/>
        <g transform="translate(630, 304)">
          <g class="hs6-svg-nudge-z">
            <rect x="0" y="0" width="264" height="78" rx="11" fill="#f0fdfa" stroke="#5eead4" stroke-width="1.6"/>
            <text x="11" y="22" font-family="'Anuphan','Sarabun',sans-serif" font-size="13" font-weight="800" fill="#065f46">↗ แกน Z (Essential Services)</text>
            <text x="11" y="42" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.6" font-weight="700" fill="#1e293b">สัดส่วนบริการที่จำเป็นที่ครอบคลุม</text>
            <text x="11" y="61" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.4" font-weight="600" fill="#475569">(Proportion of essential services covered)</text>
          </g>
        </g>

        <!-- 6. X AXIS & POPULATION / EFFECTIVE COVERAGE GAPS -->
        <line x1="44" y1="444" x2="150" y2="444" stroke="#e11d48" stroke-width="3" marker-start="url(#hs6ArrRose)" marker-end="url(#hs6ArrRose)"/>
        <g transform="translate(12, 454)">
          <rect x="0" y="0" width="138" height="54" rx="9" fill="#fff1f2" stroke="#fda4af" stroke-width="1.4"/>
          <text x="69" y="20" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="800" fill="#9f1239">ประชากรที่ยังไร้สิทธิ</text>
          <text x="69" y="35" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="9.8" font-weight="700" fill="#be123c">(Population needing</text>
          <text x="69" y="48" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="9.8" font-weight="700" fill="#be123c">services, not covered)</text>
        </g>

        <line x1="158" y1="444" x2="506" y2="444" stroke="#334155" stroke-width="2.4" stroke-dasharray="6 4" marker-start="url(#hs6ArrBlue)" marker-end="url(#hs6ArrBlue)"/>
        <text x="348" y="465" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="800" fill="#1e293b">ใครได้รับความครอบคลุมที่มีประสิทธิผลจริง? (Who gets effective coverage?)</text>

        <line x1="166" y1="482" x2="434" y2="482" stroke="#d97706" stroke-width="3.4" class="hs6-svg-flow-dash" marker-start="url(#hs6ArrAmber)" marker-end="url(#hs6ArrAmber)"/>
        <rect x="184" y="490" width="222" height="36" rx="9" fill="#fffbeb" stroke="#f59e0b" stroke-width="1.5"/>
        <text x="295" y="506" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="800" fill="#92400e">ช่องว่างความครอบคลุมที่มีประสิทธิผล</text>
        <text x="295" y="520" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.2" font-weight="700" fill="#b45309">(Effective coverage gap)</text>

        <line x1="440" y1="482" x2="508" y2="482" stroke="#059669" stroke-width="4" marker-start="url(#hs6ArrGreen)" marker-end="url(#hs6ArrGreen)"/>
        <rect x="418" y="490" width="146" height="36" rx="9" fill="#ecfdf5" stroke="#10b981" stroke-width="1.5"/>
        <text x="491" y="506" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="800" fill="#065f46">ได้รับบริการคุณภาพจริง</text>
        <text x="491" y="520" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.2" font-weight="700" fill="#047857">(Effective coverage)</text>

        <!-- Full X Axis Baseline Animated Arrow -->
        <line x1="40" y1="544" x2="564" y2="544" stroke="#1d4ed8" stroke-width="4" class="hs6-svg-flow-dash" marker-end="url(#hs6ArrBlue)"/>
        <g transform="translate(38, 554)">
          <g class="hs6-svg-nudge-x">
            <rect x="0" y="0" width="556" height="46" rx="10" fill="#eff6ff" stroke="#93c5fd" stroke-width="1.5"/>
            <text x="14" y="20" font-family="'Anuphan','Sarabun',sans-serif" font-size="12.6" font-weight="800" fill="#1e3a8a">→ แกน X (Population Coverage): สัดส่วนประชากรที่ได้รับความคุ้มครองด้านสุขภาพ</text>
            <text x="14" y="37" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.8" font-weight="600" fill="#475569">(X axis represents the percentage of the population covered by health services)</text>
          </g>
        </g>

        <text x="40" y="622" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.5" font-weight="600" fill="#64748b">ที่มา: ดัดแปลงจาก WHO World Health Report (2010), UN ECOSOC (2000), Tanahashi (1978) และ Campbell et al. (2013)</text>
      </svg>
    `;
  }

  function buildUhcFinancialProtectionSvgMarkup() {
    return `
      <svg class="hs6-fw-cube-svg" viewBox="0 0 890 610" role="img" aria-label="UHC Cube 3 มิติการขยายความคุ้มครองทางการเงิน พร้อมลูกศรเคลื่อนไหวและคำอธิบายภาษาไทย">
        <defs>
          <linearGradient id="hs6PoolFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#0369a1"/>
          </linearGradient>
          <linearGradient id="hs6PoolTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#0ea5e9"/>
          </linearGradient>
          <linearGradient id="hs6PoolSide" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0369a1"/>
            <stop offset="100%" stop-color="#075985"/>
          </linearGradient>
          <marker id="hs6FpBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.4" markerHeight="6.4" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#2563eb"/>
          </marker>
          <marker id="hs6FpTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.4" markerHeight="6.4" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#0d9488"/>
          </marker>
          <marker id="hs6FpRose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.4" markerHeight="6.4" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#e11d48"/>
          </marker>
        </defs>

        <!-- Outer Target UHC Cube -->
        <polygon points="72,158 204,64 614,64 482,158" fill="#f8fafc" stroke="#334155" stroke-width="2.2"/>
        <polygon points="482,158 614,64 614,348 482,442" fill="#f1f5f9" stroke="#334155" stroke-width="2.2"/>
        <line x1="204" y1="64" x2="204" y2="348" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="6 5"/>
        <line x1="72" y1="442" x2="204" y2="348" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="6 5"/>
        <line x1="204" y1="348" x2="614" y2="348" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="6 5"/>

        <!-- Target Header Pill -->
        <g transform="translate(210, 76)">
          <rect x="0" y="0" width="396" height="34" rx="9" fill="#0f172a" fill-opacity="0.88"/>
          <text x="198" y="22" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.8" font-weight="800" fill="#ffffff">กรอบเป้าหมายความคุ้มครองถ้วนหน้า 100% (Total Health Needs)</text>
        </g>

        <!-- Inner Current Pooled Funds 3D Cube -->
        <polygon points="222,300 302,242 556,242 482,300" fill="url(#hs6PoolTop)" stroke="#0c4a6e" stroke-width="2"/>
        <polygon points="482,300 556,242 556,390 482,442" fill="url(#hs6PoolSide)" stroke="#0c4a6e" stroke-width="2"/>
        <rect x="222" y="300" width="260" height="142" fill="url(#hs6PoolFront)" stroke="#0c4a6e" stroke-width="2.2"/>

        <text x="352" y="364" text-anchor="middle" font-family="'Plus Jakarta Sans','Anuphan',sans-serif" font-size="19" font-weight="800" fill="#ffffff">Current pooled funds</text>
        <text x="352" y="392" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="13.2" font-weight="700" fill="#e0f2fe">(งบกองทุนรวมหลักประกันสุขภาพปัจจุบัน)</text>

        <!-- Outer Front Wireframe -->
        <rect x="72" y="158" width="410" height="284" fill="none" stroke="#1e293b" stroke-width="2.5"/>

        <!-- EXPANSION ARROW 1: X AXIS -->
        <line x1="216" y1="394" x2="80" y2="394" stroke="#2563eb" stroke-width="4.2" class="hs6-svg-flow-dash-rev" marker-start="url(#hs6FpBlue)" marker-end="url(#hs6FpBlue)"/>
        <g transform="translate(78, 310)">
          <rect x="0" y="0" width="136" height="70" rx="10" fill="#eff6ff" stroke="#60a5fa" stroke-width="1.8"/>
          <text x="68" y="21" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.6" font-weight="800" fill="#1e3a8a">ขยายสู่ผู้ยังไร้สิทธิ</text>
          <text x="68" y="40" text-anchor="middle" font-family="'Plus Jakarta Sans',sans-serif" font-size="11.2" font-weight="700" fill="#1d4ed8">Extend to</text>
          <text x="68" y="56" text-anchor="middle" font-family="'Plus Jakarta Sans',sans-serif" font-size="11.2" font-weight="700" fill="#1d4ed8">non-covered</text>
        </g>

        <!-- X Axis Main Baseline Arrow & Thai Label -->
        <line x1="482" y1="468" x2="78" y2="468" stroke="#2563eb" stroke-width="4.2" marker-end="url(#hs6FpBlue)"/>
        <g transform="translate(46, 484)">
          <g class="hs6-svg-nudge-x">
            <rect x="0" y="0" width="440" height="68" rx="13" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>
            <rect x="12" y="12" width="92" height="44" rx="9" fill="#2563eb"/>
            <text x="58" y="31" text-anchor="middle" font-family="'Plus Jakarta Sans',sans-serif" font-size="14.5" font-weight="800" fill="#ffffff">X axis</text>
            <text x="58" y="48" text-anchor="middle" font-family="'Anuphan',sans-serif" font-size="11" font-weight="700" fill="#dbeafe">แกนประชากร</text>
            <text x="118" y="30" font-family="'Anuphan','Sarabun',sans-serif" font-size="13.6" font-weight="800" fill="#1e3a8a">ความครอบคลุมประชากร: ใครมีสิทธิบ้าง?</text>
            <text x="118" y="51" font-family="'Plus Jakarta Sans','Anuphan',sans-serif" font-size="12" font-weight="700" fill="#475569">Population: who is covered?</text>
          </g>
        </g>

        <!-- EXPANSION ARROW 2: Y AXIS -->
        <line x1="352" y1="294" x2="352" y2="164" stroke="#e11d48" stroke-width="4.2" class="hs6-svg-flow-dash" marker-start="url(#hs6FpRose)" marker-end="url(#hs6FpRose)"/>
        <g transform="translate(228, 168)">
          <rect x="0" y="0" width="242" height="66" rx="11" fill="#fff1f2" stroke="#fb7185" stroke-width="1.8"/>
          <text x="121" y="23" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="12.4" font-weight="800" fill="#9f1239">↑ ลดการร่วมจ่าย &amp; ค่าธรรมเนียม</text>
          <text x="121" y="42" text-anchor="middle" font-family="'Plus Jakarta Sans',sans-serif" font-size="11.4" font-weight="700" fill="#be123c">(Reduce cost sharing and fees</text>
          <text x="121" y="57" text-anchor="middle" font-family="'Anuphan',sans-serif" font-size="10.6" font-weight="700" fill="#be123c">ลดภาระจ่ายเงินเองหน้างาน OOP)</text>
        </g>

        <!-- Y Axis Main Right Upward Arrow & Thai Label -->
        <line x1="632" y1="348" x2="632" y2="70" stroke="#e11d48" stroke-width="4.2" class="hs6-svg-flow-dash" marker-end="url(#hs6FpRose)"/>
        <g transform="translate(648, 66)">
          <g class="hs6-svg-nudge-y">
            <rect x="0" y="0" width="228" height="156" rx="13" fill="#fff1f2" stroke="#f43f5e" stroke-width="2"/>
            <rect x="12" y="12" width="128" height="34" rx="8" fill="#e11d48"/>
            <text x="76" y="34" text-anchor="middle" font-family="'Plus Jakarta Sans','Anuphan',sans-serif" font-size="13" font-weight="800" fill="#ffffff">↑ Y axis · ค่าใช้จ่าย</text>
            <text x="12" y="68" font-family="'Anuphan','Sarabun',sans-serif" font-size="13.2" font-weight="800" fill="#9f1239">สัดส่วนค่าใช้จ่ายที่</text>
            <text x="12" y="88" font-family="'Anuphan','Sarabun',sans-serif" font-size="13.2" font-weight="800" fill="#9f1239">กองทุนจ่ายแทนผู้ป่วย</text>
            <text x="12" y="114" font-family="'Plus Jakarta Sans',sans-serif" font-size="11.6" font-weight="700" fill="#475569">Direct costs: proportion</text>
            <text x="12" y="132" font-family="'Plus Jakarta Sans',sans-serif" font-size="11.6" font-weight="700" fill="#475569">of the costs covered</text>
          </g>
        </g>

        <!-- EXPANSION ARROW 3: Z AXIS (fits cleanly inside x=482..614!) -->
        <line x1="558" y1="312" x2="610" y2="272" stroke="#0d9488" stroke-width="4.2" class="hs6-svg-flow-dash" marker-start="url(#hs6FpTeal)" marker-end="url(#hs6FpTeal)"/>
        <g transform="translate(486, 174)">
          <rect x="0" y="0" width="122" height="62" rx="10" fill="#f0fdfa" stroke="#2dd4bf" stroke-width="1.8"/>
          <text x="61" y="21" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="10.8" font-weight="800" fill="#065f46">เพิ่มชุดสิทธิประโยชน์</text>
          <text x="61" y="39" text-anchor="middle" font-family="'Plus Jakarta Sans',sans-serif" font-size="10.4" font-weight="700" fill="#0f766e">Include other</text>
          <text x="61" y="54" text-anchor="middle" font-family="'Plus Jakarta Sans',sans-serif" font-size="10.4" font-weight="700" fill="#0f766e">services</text>
        </g>

        <!-- Z Axis Main Diagonal Arrow & Thai Label -->
        <line x1="496" y1="454" x2="626" y2="358" stroke="#0d9488" stroke-width="4.2" class="hs6-svg-flow-dash" marker-end="url(#hs6FpTeal)"/>
        <g transform="translate(534, 422)">
          <g class="hs6-svg-nudge-z">
            <rect x="0" y="0" width="342" height="130" rx="13" fill="#f0fdfa" stroke="#14b8a6" stroke-width="2"/>
            <rect x="12" y="12" width="132" height="34" rx="8" fill="#0d9488"/>
            <text x="78" y="34" text-anchor="middle" font-family="'Plus Jakarta Sans','Anuphan',sans-serif" font-size="13.2" font-weight="800" fill="#ffffff">↗ Z axis · ชุดบริการ</text>
            <text x="14" y="68" font-family="'Anuphan','Sarabun',sans-serif" font-size="13.4" font-weight="800" fill="#065f46">ชุดสิทธิประโยชน์: คุ้มครองบริการใดบ้าง?</text>
            <text x="14" y="92" font-family="'Plus Jakarta Sans',sans-serif" font-size="12" font-weight="700" fill="#475569">Services: which services are covered?</text>
            <text x="14" y="114" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.2" font-weight="700" fill="#0f766e">(OPD · IPD · ยาจำเป็น · P&amp;P · โรคค่าใช้จ่ายสูง)</text>
          </g>
        </g>

        <text x="48" y="588" font-family="'Anuphan','Sarabun',sans-serif" font-size="12" font-weight="600" fill="#64748b">ที่มา: ดัดแปลงจาก WHO World Health Report 2010 — Health Systems Financing: The Path to Universal Coverage</text>
      </svg>
    `;
  }

  function buildFinancialRiskContinuumSvgMarkup() {
    return `
      <svg class="hs6-fw-cube-svg" viewBox="0 0 920 600" role="img" aria-label="ภาพที่ 1 รูปแบบการจ่ายค่ารักษาพยาบาลและความเสี่ยงทางการเงินระหว่างกองทุนและหน่วยบริการ">
        <defs>
          <marker id="hs6RiskBlueArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.4" markerHeight="6.4" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#1d4ed8"/>
          </marker>
          <marker id="hs6RiskRoseArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.4" markerHeight="6.4" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#e11d48"/>
          </marker>
          <marker id="hs6RiskAxisArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.8" markerHeight="5.8" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#334155"/>
          </marker>
          <linearGradient id="hs6RiskPayerShade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3b82f6" stop-opacity="0.14"/>
            <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.01"/>
          </linearGradient>
          <linearGradient id="hs6RiskProvShade" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.01"/>
            <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.14"/>
          </linearGradient>
        </defs>

        <!-- Title Header (Exact Thai Figure Title) -->
        <text x="28" y="34" font-family="'Anuphan','Sarabun',sans-serif" font-size="17.8" font-weight="800" fill="#0f172a">ภาพที่ 1: รูปแบบการจ่ายค่ารักษาพยาบาลและความเสี่ยงทางการเงินระหว่างกองทุนและหน่วยบริการ</text>

        <!-- Main Plot Frame -->
        <rect x="28" y="50" width="868" height="492" rx="16" fill="#ffffff" stroke="#93c5fd" stroke-width="1.8"/>

        <!-- Y-Axis Label Header -->
        <text x="60" y="92" font-family="'Plus Jakarta Sans','Anuphan',sans-serif" font-size="24" font-weight="800" fill="#0f172a">Financial risk</text>
        <text x="226" y="91" font-family="'Anuphan','Sarabun',sans-serif" font-size="15" font-weight="700" fill="#475569">(ระดับความเสี่ยงทางการเงินส่วนเกินต้นทุน)</text>

        <!-- High / Low Y-axis pills -->
        <g transform="translate(46, 122)">
          <rect x="0" y="0" width="68" height="28" rx="8" fill="#fff1f2" stroke="#fda4af" stroke-width="1.4"/>
          <text x="34" y="19" text-anchor="middle" font-family="'Anuphan',sans-serif" font-size="12" font-weight="800" fill="#be123c">สูง (High)</text>
        </g>
        <g transform="translate(46, 358)">
          <rect x="0" y="0" width="68" height="28" rx="8" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1.4"/>
          <text x="34" y="19" text-anchor="middle" font-family="'Anuphan',sans-serif" font-size="12" font-weight="800" fill="#1d4ed8">ต่ำ (Low)</text>
        </g>

        <!-- Vertical Grid Guides for the 6 Payment Steps -->
        <g stroke="#e2e8f0" stroke-width="1.4" stroke-dasharray="5 5">
          <line x1="175" y1="118" x2="175" y2="396"/>
          <line x1="305" y1="118" x2="305" y2="396"/>
          <line x1="435" y1="118" x2="435" y2="396"/>
          <line x1="565" y1="118" x2="565" y2="396"/>
          <line x1="695" y1="118" x2="695" y2="396"/>
          <line x1="825" y1="118" x2="825" y2="396"/>
        </g>

        <!-- Subtle Shaded Risk Triangles -->
        <polygon points="145,134 850,368 145,368" fill="url(#hs6RiskPayerShade)"/>
        <polygon points="145,368 850,134 850,368" fill="url(#hs6RiskProvShade)"/>

        <!-- Axes -->
        <line x1="126" y1="396" x2="126" y2="112" stroke="#1e293b" stroke-width="2.4" marker-end="url(#hs6RiskAxisArr)"/>
        <line x1="126" y1="396" x2="872" y2="396" stroke="#1e293b" stroke-width="2.4" marker-end="url(#hs6RiskAxisArr)"/>

        <!-- PAYER LINE (Downward Sloping: High Risk at FFS -> Low Risk at Capitation) -->
        <line x1="145" y1="134" x2="848" y2="366" stroke="#1d4ed8" stroke-width="3.2" stroke-opacity="0.28"/>
        <line x1="145" y1="134" x2="848" y2="366" stroke="#1d4ed8" stroke-width="4.2" class="hs6-svg-flow-dash" marker-end="url(#hs6RiskBlueArr)"/>

        <!-- PROVIDER LINE (Upward Sloping: Low Risk at FFS -> High Risk at Capitation) -->
        <line x1="145" y1="366" x2="848" y2="134" stroke="#e11d48" stroke-width="3.2" stroke-opacity="0.28"/>
        <line x1="145" y1="366" x2="848" y2="134" stroke="#e11d48" stroke-width="4.2" class="hs6-svg-flow-dash" marker-end="url(#hs6RiskRoseArr)"/>

        <!-- Crossover Risk-Sharing Node (x=496.5, y=250) -->
        <circle cx="496.5" cy="250" r="8" fill="#ffffff" stroke="#0f172a" stroke-width="3"/>
        <g transform="translate(396, 198)">
          <rect x="0" y="0" width="202" height="30" rx="15" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
          <text x="101" y="20" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.6" font-weight="800" fill="#334155">⚖️ จุดแบ่งรับความเสี่ยงร่วมกัน</text>
        </g>

        <!-- Angled PROVIDER Label Badge (Upward Slope ~ -18.25 deg) -->
        <g transform="translate(656, 174) rotate(-18.2)">
          <g class="hs6-svg-nudge-x">
            <rect x="-134" y="-44" width="268" height="38" rx="11" fill="#fff1f2" stroke="#f43f5e" stroke-width="2"/>
            <text x="0" y="-20" text-anchor="middle" font-family="'Plus Jakarta Sans','Anuphan',sans-serif" font-size="15.2" font-weight="800" fill="#be123c">provider (รพ./หน่วยบริการ) ↗</text>
          </g>
        </g>

        <!-- Angled PAYER Label Badge (Downward Slope ~ +18.25 deg) -->
        <g transform="translate(656, 326) rotate(18.2)">
          <g class="hs6-svg-nudge-x">
            <rect x="-134" y="8" width="268" height="38" rx="11" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>
            <text x="0" y="32" text-anchor="middle" font-family="'Plus Jakarta Sans','Anuphan',sans-serif" font-size="15.2" font-weight="800" fill="#1d4ed8">payer (กองทุนประกันฯ) ↘</text>
          </g>
        </g>

        <!-- Start-Point Callouts on Left (FFS) -->
        <g transform="translate(148, 102)">
          <rect x="0" y="0" width="178" height="26" rx="8" fill="#dbeafe"/>
          <text x="89" y="17" text-anchor="middle" font-family="'Anuphan',sans-serif" font-size="11.2" font-weight="800" fill="#1e3a8a">กองทุนรับความเสี่ยงสูงสุด</text>
        </g>
        <g transform="translate(148, 370)">
          <rect x="0" y="0" width="164" height="24" rx="8" fill="#ffe4e6"/>
          <text x="82" y="16" text-anchor="middle" font-family="'Anuphan',sans-serif" font-size="11" font-weight="800" fill="#9f1239">รพ. ความเสี่ยงต่ำสุด</text>
        </g>

        <!-- 6 X-Axis Payment Mechanisms (English + Thai + Country A/B markers) -->
        <g font-family="'Plus Jakarta Sans','Anuphan',sans-serif" text-anchor="middle">
          <g transform="translate(175, 420)">
            <text x="0" y="0" font-size="15.5" font-weight="800" fill="#0f172a">Fee for</text>
            <text x="0" y="19" font-size="15.5" font-weight="800" fill="#0f172a">service</text>
            <text x="0" y="38" font-size="11.6" font-weight="700" fill="#475569">จ่ายตามรายชิ้น</text>
          </g>
          <g transform="translate(305, 420)">
            <text x="0" y="0" font-size="15.5" font-weight="800" fill="#1e3a8a">Fee</text>
            <text x="0" y="19" font-size="15.5" font-weight="800" fill="#1e3a8a">schedule</text>
            <text x="0" y="38" font-size="11.6" font-weight="700" fill="#2563eb">ตารางราคา</text>
            <text x="0" y="53" font-size="11.2" font-weight="800" fill="#1d4ed8">[ประเทศ A]</text>
          </g>
          <g transform="translate(435, 420)">
            <text x="0" y="0" font-size="15.5" font-weight="800" fill="#0f172a">Per</text>
            <text x="0" y="19" font-size="15.5" font-weight="800" fill="#0f172a">diem</text>
            <text x="0" y="38" font-size="11.6" font-weight="700" fill="#475569">เหมาจ่ายรายวันนอน</text>
          </g>
          <g transform="translate(565, 420)">
            <text x="0" y="0" font-size="15.5" font-weight="800" fill="#0f766e">Per Case</text>
            <text x="0" y="19" font-size="15.5" font-weight="800" fill="#0f766e">(DRG)</text>
            <text x="0" y="38" font-size="11.6" font-weight="700" fill="#0d9488">เหมาจ่ายรายกลุ่มโรค</text>
          </g>
          <g transform="translate(695, 420)">
            <text x="0" y="0" font-size="15.5" font-weight="800" fill="#0f172a">Per</text>
            <text x="0" y="19" font-size="15.5" font-weight="800" fill="#0f172a">episode</text>
            <text x="0" y="38" font-size="11.6" font-weight="700" fill="#475569">เหมาจ่ายต่อช่วงโรค</text>
          </g>
          <g transform="translate(822, 420)">
            <text x="0" y="10" font-size="16" font-weight="900" fill="#9f1239">Capitation</text>
            <text x="0" y="34" font-size="11.6" font-weight="800" fill="#be123c">เหมาจ่ายรายหัว</text>
            <text x="0" y="50" font-size="11.2" font-weight="800" fill="#e11d48">[ประเทศ B]</text>
          </g>
        </g>

        <!-- Bundling Direction Bar inside Plot Bottom (820px wide with 22px inner margins — zero border overflow!) -->
        <g transform="translate(52, 492)">
          <rect x="0" y="0" width="820" height="34" rx="17" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.4"/>
          <text x="22" y="21.5" text-anchor="start" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.8" font-weight="800" fill="#1e293b">แยกจ่ายรายรายการ (Unbundled)</text>
          <line x1="214" y1="17" x2="258" y2="17" stroke="#64748b" stroke-width="2" stroke-linecap="round"/>
          <text x="418" y="21.5" text-anchor="middle" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.8" font-weight="800" fill="#0f172a">ระดับการมัดรวมหน่วยการจ่ายเพิ่มขึ้น (Bundling) ➔</text>
          <line x1="580" y1="17" x2="624" y2="17" stroke="#64748b" stroke-width="2" stroke-linecap="round"/>
          <text x="798" y="21.5" text-anchor="end" font-family="'Anuphan','Sarabun',sans-serif" font-size="11.8" font-weight="800" fill="#1e293b">มัดรวมสูงสุด (Most Bundled)</text>
        </g>

        <!-- Exact Thai Note at Bottom -->
        <text x="28" y="576" font-family="'Anuphan','Sarabun',sans-serif" font-size="15.8" font-weight="700" fill="#0f172a">
          <tspan font-weight="900">หมายเหตุ:</tspan>  payer หมายถึง กองทุนประกันสุขภาพ  และ  provider หมายถึง หน่วยบริการ / โรงพยาบาล
        </text>
      </svg>
    `;
  }

  function populateHs6VariantContent(rootEl, variant) {
    rootEl.innerHTML = "";
    if (variant === "uhc-effective-coverage") {
      const split = document.createElement("div");
      split.className = "hs6-fw-split";
      split.style.setProperty("--hs6-left-fr", "1.16fr");
      split.style.setProperty("--hs6-right-fr", "1fr");

      const left = document.createElement("div");
      left.className = "hs6-fw-panel";
      const svgWrap = document.createElement("div");
      svgWrap.className = "hs6-fw-svg-wrap";
      svgWrap.innerHTML = buildUhcEffectiveCoverageSvgMarkup();
      left.appendChild(svgWrap);

      const right = document.createElement("div");
      right.className = "hs6-fw-panel";
      right.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill">Essential Framework · SDG 3.8.1 Service Coverage</span>
              <h2 class="hs6-fw-h1">Moving towards UHC: Ensuring Needed Services Are Equally Distributed &amp; Easily Accessed</h2>
              <p class="hs6-fw-sub">กรอบสังเคราะห์ความครอบคลุมบริการที่จำเป็นและกำลังคนด้านสุขภาพ · ที่มา: Campbell et al. (2013) · WHO (2010) · Tanahashi (1978)</p>
            </div>

            <div class="hs6-fw-subcard is-blue">
              <h3 class="hs6-fw-h2">1. สามแกนหลักของ UHC Cube (X · Y · Z Axes)</h3>
              <ul class="hs6-fw-list">
                <li><strong>• แกน X (Population — ความครอบคลุมประชากร):</strong> สัดส่วนประชากรที่ได้รับสิทธิความคุ้มครองในระบบบริการสุขภาพ</li>
                <li><strong>• แกน Z (Services — ชุดสิทธิประโยชน์):</strong> สัดส่วนชุดบริการสุขภาพที่จำเป็น (Essential health services) ที่ระบบครอบคลุม</li>
                <li><strong>• แกน Y (Direct costs — ความคุ้มครองทางการเงิน):</strong> สัดส่วนค่าใช้จ่ายที่กองทุนจ่ายแทนโดยผู้ป่วยไม่ต้องจ่ายเงินเอง ณ จุดบริการ</li>
              </ul>
            </div>

            <div class="hs6-fw-subcard is-teal">
              <h3 class="hs6-fw-h2">2. บันได 5 ขั้นสู่ความครอบคลุมที่มีประสิทธิผล (Effective Coverage)</h3>
              <p style="margin:0;font-size:0.93em;line-height:1.38;">การยกระดับดัชนี <strong>Service Coverage Index (SDG 3.8.1)</strong> ไม่ใช่แค่มีสิทธิบนกระดาษ แต่ต้องปิดช่องว่างครบทั้ง 5 ขั้น:</p>
              <div class="hs6-fw-flow-strip">
                <span class="hs6-fw-flow-step is-teal">1. Availability (มีบริการ/กำลังคน)</span>
                <span class="hs6-fw-flow-arrow is-teal">➔</span>
                <span class="hs6-fw-flow-step is-teal">2. Accessibility (เข้าถึงสะดวก)</span>
                <span class="hs6-fw-flow-arrow is-teal">➔</span>
                <span class="hs6-fw-flow-step is-teal">3. Acceptability (ยอมรับได้)</span>
                <span class="hs6-fw-flow-arrow is-teal">➔</span>
                <span class="hs6-fw-flow-step is-teal">4. Utilization (ใช้จริง)</span>
                <span class="hs6-fw-flow-arrow is-teal">➔</span>
                <span class="hs6-fw-flow-step is-amber">5. Quality (คุณภาพได้ผลจริง)</span>
              </div>
            </div>
          </div>
        </div>
      `;
      split.append(left, right);
      rootEl.appendChild(split);
      return;
    }

    if (variant === "uhc-financial-protection") {
      const split = document.createElement("div");
      split.className = "hs6-fw-split";
      split.style.setProperty("--hs6-left-fr", "1.12fr");
      split.style.setProperty("--hs6-right-fr", "1fr");

      const left = document.createElement("div");
      left.className = "hs6-fw-panel";
      const svgWrap = document.createElement("div");
      svgWrap.className = "hs6-fw-svg-wrap";
      svgWrap.innerHTML = buildUhcFinancialProtectionSvgMarkup();
      left.appendChild(svgWrap);

      const right = document.createElement("div");
      right.className = "hs6-fw-panel";
      right.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill is-rose">Essential Framework · SDG 3.8.2 Financial Risk Protection</span>
              <h2 class="hs6-fw-h1">UHC Cube: Expanding Financial Risk Protection</h2>
              <p class="hs6-fw-sub">กรอบวิเคราะห์สาเหตุของภาวะล้มละลายจากค่ารักษาพยาบาล (Catastrophic Out-of-Pocket Health Spending) · WHO (2010)</p>
            </div>

            <div class="hs6-fw-subcard is-blue">
              <h3 class="hs6-fw-h2">→ แกน X — Population: ใครได้รับความคุ้มครอง? (Extend to non-covered)</h3>
              <p style="margin:0;font-size:0.94em;line-height:1.38;">หากความครอบคลุมประชากรในระบบหลักประกันสุขภาพยังจำกัด (เช่น แรงงานนอกระบบ/กลุ่มเปราะบางตกหล่น) ผู้ไร้สิทธิต้องควักเงินจ่ายค่ารักษาเองทั้งหมด (100% OOP)</p>
            </div>

            <div class="hs6-fw-subcard is-teal">
              <h3 class="hs6-fw-h2">↗ แกน Z — Services: คุ้มครองบริการใดบ้าง? (Include other services)</h3>
              <p style="margin:0;font-size:0.94em;line-height:1.38;">หากชุดสิทธิประโยชน์แคบ ไม่ครอบคลุมโรคเรื้อรัง ยาราคาแพง หรือการรักษาซับซ้อน ประชาชนแม้มีสิทธิก็ยังต้องจ่ายเงินเองสำหรับบริการนอกชุดสิทธิประโยชน์</p>
            </div>

            <div class="hs6-fw-subcard is-rose">
              <h3 class="hs6-fw-h2">↑ แกน Y — Direct Costs: กองทุนจ่ายแทนสัดส่วนเท่าใด? (Reduce cost sharing)</h3>
              <p style="margin:0;font-size:0.94em;line-height:1.38;">หากอัตราการร่วมจ่าย ณ จุดบริการ (Co-payment / User fees / เพดานเบิกต่ำ) ยังสูง เมื่อเจ็บป่วยรุนแรงครัวเรือนจึงเผชิญ <strong>Catastrophic OOP Spending</strong></p>
            </div>
          </div>
        </div>
      `;
      split.append(left, right);
      rootEl.appendChild(split);
      return;
    }

    if (variant === "insurance-basic-assumptions") {
      const split = document.createElement("div");
      split.className = "hs6-fw-split";
      split.style.setProperty("--hs6-left-fr", "1.16fr");
      split.style.setProperty("--hs6-right-fr", "1fr");

      const left = document.createElement("div");
      left.className = "hs6-fw-panel";
      left.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill">Health Insurance Theory · 5 Actuarial Assumptions</span>
              <h2 class="hs6-fw-h1">Basic Assumptions: Health Insurance Theory (5 สมมติฐานพื้นฐาน)</h2>
              <p class="hs6-fw-sub">เงื่อนไขพื้นฐาน 5 ประการที่ทำให้ตลาดประกันสุขภาพภาคสมัครใจคำนวณเบี้ยและถัวเฉลี่ยความเสี่ยง (Risk Pooling) ได้จริง</p>
            </div>

            <div class="hs6-fw-num-stack">
              <div class="hs6-fw-num-item">
                <span class="hs6-fw-num-badge">1</span>
                <div class="hs6-fw-num-text"><strong>Known <em>p</em> &amp; <em>E</em>:</strong> ผู้รับประกันสามารถคาดการณ์ความน่าจะเป็นของการเจ็บป่วย (<em>p</em>) และค่าใช้จ่ายคาดหมาย (<em>E</em>) ของกลุ่มประชากรเป้าหมายได้</div>
              </div>
              <div class="hs6-fw-num-item is-alert-rose">
                <span class="hs6-fw-num-badge">2</span>
                <div class="hs6-fw-num-text"><strong style="color:#be123c;"><em>p</em> &lt; 1 (ความน่าจะเป็นของการเกิดโรค/เคลมต้องไม่เข้าใกล้ 1):</strong> หากเกิดแน่นอน (<em>p</em> → 1) เบี้ยประกันจะสูงเท่าค่ารักษาจริงจนถัวเฉลี่ยความเสี่ยงไม่ได้</div>
              </div>
              <div class="hs6-fw-num-item is-alert-amber">
                <span class="hs6-fw-num-badge">3</span>
                <div class="hs6-fw-num-text"><strong style="color:#b45309;"><em>p</em> is not known to the insured (ไม่มีความไม่สมมาตรของข้อมูล):</strong> หากผู้ซื้อรู้ความเสี่ยงตนมากกว่าบริษัท ➔ เกิด <strong>Adverse Selection</strong></div>
              </div>
              <div class="hs6-fw-num-item">
                <span class="hs6-fw-num-badge">4</span>
                <div class="hs6-fw-num-text"><strong>Independent Risk (ความเสี่ยงเป็นอิสระต่อกัน ไม่เกิดพร้อมกันทั้งกลุ่ม):</strong> ความเจ็บป่วยไม่เป็น Covariate risk เช่น โรคระบาดใหญ่หรือภัยพิบัติ</div>
              </div>
              <div class="hs6-fw-num-item">
                <span class="hs6-fw-num-badge">5</span>
                <div class="hs6-fw-num-text"><strong>No Moral Hazard Gain (การเจ็บป่วยต้องไม่สร้างผลประโยชน์ส่วนเกินแก่ผู้เอาประกัน):</strong> ป้องกันแรงจูงใจการใช้บริการเกินความจำเป็นทางการแพทย์</div>
              </div>
            </div>
          </div>
        </div>
      `;

      const right = document.createElement("div");
      right.className = "hs6-fw-panel is-ghost";
      right.innerHTML = `
        <div class="hs6-fw-panel is-rose" style="flex:1 1 0%;">
          <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
            <div class="hs6-fw-fit-inner">
              <div>
                <span class="hs6-fw-kicker-pill is-rose">เชื่อมโยงข้อ 2.1 (ส่วนแรก: โรคติดต่อทางเพศสัมพันธ์ &amp; HIV)</span>
                <h3 class="hs6-fw-h1 is-rose" style="font-size:1.26em;">เหตุใดประกันเอกชนจึงยกเว้น STI และ HIV?</h3>
              </div>
              <div class="hs6-fw-flow-strip">
                <span class="hs6-fw-flow-step is-amber">ผู้ซื้อรู้ความเสี่ยงตนมากกว่า (ขัดข้อ 3)</span>
                <span class="hs6-fw-flow-arrow">➔</span>
                <span class="hs6-fw-flow-step is-rose">Adverse Selection + <em>p</em> → 1 (ขัดข้อ 2)</span>
              </div>
              <ul class="hs6-fw-list">
                <li><strong>• ความไม่สมมาตรของข้อมูล (Information Asymmetry):</strong> ผู้มีพฤติกรรมเสี่ยงทางเพศรู้ระดับความเสี่ยงของตนดีกว่าบริษัทและตัดสินใจเข้ามาซื้อประกันมากกว่ากลุ่มความเสี่ยงต่ำ (<strong>Adverse Selection</strong>)</li>
                <li><strong>• ความน่าจะเป็นของการเคลมสูง (<em>p</em> เข้าใกล้ 1):</strong> และ HIV เป็นโรคเรื้อรังที่ต้องรับยาต้านไวรัสต่อเนื่องระยะยาว ทำให้บริษัทถัวเฉลี่ยความเสี่ยงในตลาดสมัครใจไม่ได้ จึงตั้งข้อยกเว้น</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="hs6-fw-panel is-teal" style="flex:1 1 0%;">
          <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
            <div class="hs6-fw-fit-inner">
              <div>
                <span class="hs6-fw-kicker-pill is-teal">เชื่อมโยงข้อ 2.1 (ส่วนหลัง: บริการป้องกันเชิงรุก PrEP &amp; PEP)</span>
                <h3 class="hs6-fw-h1 is-teal" style="font-size:1.26em;">เหตุใดจึงไม่คุ้มครองบริการป้องกันเชิงรุก PrEP / PEP?</h3>
              </div>
              <div class="hs6-fw-flow-strip">
                <span class="hs6-fw-flow-step is-teal">ตั้งใจใช้แน่นอน (<em>p</em> → 1)</span>
                <span class="hs6-fw-flow-arrow is-teal">+</span>
                <span class="hs6-fw-flow-step is-blue">Positive Externalities ➔ บทบาทภาครัฐ</span>
              </div>
              <ul class="hs6-fw-list">
                <li><strong>• ผู้ซื้อตั้งใจเบิกใช้แน่นอน (<em>p</em> เข้าใกล้ 1):</strong> มีเฉพาะกลุ่มเสี่ยงที่ต้องการรับยาป้องกันเข้ามาซื้อ ทำให้การเคลมเกิดเกือบแน่นอน ไม่สามารถเฉลี่ยความเสี่ยงกับคนทั่วไปได้</li>
                <li><strong>• ผลกระทบภายนอกทางบวก (Positive Externalities):</strong> การตัดวงจรแพร่เชื้อ HIV เป็นประโยชน์ต่อสังคมส่วนรวม ตลาดเอกชนจึงจัดสรรต่ำกว่าจุดเหมาะสม ต้องใช้ <strong>งบ P&amp;P ถ้วนหน้าของรัฐ</strong> คุ้มครองแทน</li>
              </ul>
            </div>
          </div>
        </div>
      `;
      split.append(left, right);
      rootEl.appendChild(split);
      return;
    }

    if (variant === "oic-21-exclusions") {
      const panel = document.createElement("div");
      panel.className = "hs6-fw-panel";
      panel.style.flex = "1 1 0%";
      panel.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="11" data-hs6-max-fs="26">
          <div class="hs6-fw-fit-inner">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1em;flex-wrap:wrap;">
              <div style="flex:1 1 60%;min-width:0;">
                <h2 class="hs6-fw-h1" style="margin:0;">ข้อยกเว้นสำคัญ (21 ข้อ) ตามแบบมาตรฐานสัญญาประกันสุขภาพของ คปภ. (คำสั่งนายทะเบียนที่ 56/2562)</h2>
                <p class="hs6-fw-sub">บริษัทประกันอาจตัดบางข้อออกได้ตามแผนความคุ้มครอง · <strong>กรอบสีแดง/ส้ม = ข้อยกเว้นที่เชื่อมโยงโดยตรงกับกรณีศึกษาที่ 2 (STI/HIV &amp; บริการป้องกันโรคเชิงรุก)</strong></p>
              </div>
              <span class="hs6-fw-kicker-pill is-rose">OIC Standard Health Policy Exclusions</span>
            </div>

            <div class="hs6-fw-oic-grid">
              <div class="hs6-fw-oic-col">
                <div class="hs6-fw-oic-item">1. ภาวะที่เป็นผลจากความผิดปกติที่เกิดขึ้นแต่กำเนิด หรือระบบสร้างอวัยวะบกพร่อง</div>
                <div class="hs6-fw-oic-item">2. การตรวจรักษาหรือการผ่าตัดเพื่อเสริมสวย หรือการแก้ไขปัญหาผิวพรรณ</div>
                <div class="hs6-fw-oic-item">3. การตั้งครรภ์ แท้งบุตร ทำแท้ง การคลอดบุตร โรคแทรกซ้อนจากการตั้งครรภ์ การมีบุตรยาก</div>
                <div class="hs6-fw-oic-item is-hit-rose">★ 4. โรคเอดส์ (AIDS) หรือกามโรค หรือโรคติดต่อทางเพศสัมพันธ์ (STI) — [ตรงกับโจทย์ข้อ 2.1]</div>
                <div class="hs6-fw-oic-item">5. การตรวจรักษา/ป้องกันเพื่อชะลอความเสื่อมของวัย ฮอร์โมนทดแทนวัยใกล้หมดระดู เสื่อมสมรรถภาพทางเพศ</div>
                <div class="hs6-fw-oic-item is-hit-amber">★ 6. การตรวจสุขภาพทั่วไป และการขอรับบริการป้องกันโรคเชิงรุกโดยไม่มีอาการเจ็บป่วย</div>
                <div class="hs6-fw-oic-item">7. การตรวจรักษาความผิดปกติเกี่ยวกับสายตา และการทำเลสิค (LASIK)</div>
                <div class="hs6-fw-oic-item">8. การตรวจรักษาหรือผ่าตัดเกี่ยวกับฟันหรือเหงือก (ยกเว้นอุบัติเหตุฉุกเฉิน)</div>
                <div class="hs6-fw-oic-item">9. การรักษาบำบัดการติดยาเสพติด บุหรี่ สุรา หรือสารออกฤทธิ์ต่อจิตและประสาท</div>
                <div class="hs6-fw-oic-item">10. การตรวจรักษาอาการหรือโรคที่เกี่ยวเนื่องกับภาวะทางจิต โรคจิตเวช หรือพฤติกรรม</div>
                <div class="hs6-fw-oic-item">11. การตรวจรักษาที่ยังอยู่ในระหว่างทดลอง ภาวะหยุดหายใจขณะหลับ การนอนกรน</div>
              </div>
              <div class="hs6-fw-oic-col">
                <div class="hs6-fw-oic-item is-hit-amber">★ 12. การฉีดวัคซีน/เวชภัณฑ์ป้องกันโรค (ยกเว้นวัคซีนพิษสุนัขบ้าหลังถูกสัตว์กัด &amp; บาดทะยักหลังบาดเจ็บ)</div>
                <div class="hs6-fw-oic-item">13. การตรวจรักษาที่ไม่ใช่การแพทย์แผนปัจจุบัน รวมถึงการแพทย์ทางเลือก</div>
                <div class="hs6-fw-oic-item">14. ค่าบริการทางการแพทย์ที่ผู้เอาประกันภัยซึ่งเป็นแพทย์สั่งให้แก่ตนเอง</div>
                <div class="hs6-fw-oic-item">15. การฆ่าตัวตาย การพยายามฆ่าตัวตาย หรือการทำร้ายร่างกายตนเองโดยเจตนา</div>
                <div class="hs6-fw-oic-item">16. การบาดเจ็บขณะอยู่ใต้ฤทธิ์สารเสพติด หรือมีแอลกอฮอล์ในเลือด ≥ 150 mg% จนครองสติไม่ได้</div>
                <div class="hs6-fw-oic-item">17. การบาดเจ็บที่เกิดขึ้นขณะผู้เอาประกันภัยก่ออาชญากรรมความผิดอาญาร้ายแรง</div>
                <div class="hs6-fw-oic-item">18. การบาดเจ็บจากการแข่งรถ แข่งเรือ สกี เจ็ตสกี ชกมวย โดดร่ม บันจี้จั๊มพ์ ดำน้ำลึกใช้ถังอากาศ</div>
                <div class="hs6-fw-oic-item">19. สงคราม สงครามกลางเมือง การกบฏ การจลาจล การปฏิวัติ การประกาศกฎอัยการศึก</div>
                <div class="hs6-fw-oic-item">20. การก่อการร้าย (Terrorism)</div>
                <div class="hs6-fw-oic-item">21. การแผ่รังสีหรือกัมมันตภาพรังสีจากเชื้อเพลิงนิวเคลียร์ หรืออาวุธนิวเคลียร์</div>
                <div class="hs6-fw-oic-item is-summary-note">💡 บทสรุปเชิงระบบ: ช่องว่างตลาดประกันสมัครใจ (ข้อ 4, 6, 12) จึงต้องอาศัยงบสร้างเสริมสุขภาพและป้องกันโรค (P&amp;P) ของภาครัฐดูแลประชากรทุกคน</div>
              </div>
            </div>
          </div>
        </div>
      `;
      rootEl.appendChild(panel);
      return;
    }

    if (variant === "sss-sections-comparison") {
      const panel = document.createElement("div");
      panel.className = "hs6-fw-panel";
      panel.style.flex = "1 1 0%";
      panel.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="29">
          <div class="hs6-fw-fit-inner">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1em;flex-wrap:wrap;">
              <div style="flex:1 1 60%;min-width:0;">
                <h2 class="hs6-fw-h1 is-teal" style="margin:0;">Social Security Scheme — เปรียบเทียบสิทธิประกันสังคม มาตรา 33 · 39 · 40</h2>
                <p class="hs6-fw-sub">กรอบวิเคราะห์แนวทางเพิ่มหลักประกันความมั่นคงด้านรายได้และสังคมสำหรับแรงงานนอกระบบ (เชื่อมโยงโจทย์ข้อ 2.2)</p>
              </div>
              <span class="hs6-fw-kicker-pill is-teal">Social Security Act · Section 33 / 39 / 40</span>
            </div>

            <div class="hs6-fw-table-wrap">
              <table class="hs6-fw-table">
                <colgroup>
                  <col style="width:24%;"/>
                  <col style="width:24%;"/>
                  <col style="width:24%;"/>
                  <col style="width:28%;"/>
                </colgroup>
                <thead>
                  <tr>
                    <th>สิทธิประโยชน์ (Benefits)</th>
                    <th>มาตรา 33 (Section 33)<br/><span style="font-size:0.82em;font-weight:600;opacity:0.9;">ลูกจ้างในระบบบริษัท/โรงงาน</span></th>
                    <th>มาตรา 39 (Section 39)<br/><span style="font-size:0.82em;font-weight:600;opacity:0.9;">ผู้เคยอยู่ ม.33 สมัครต่อเอง</span></th>
                    <th class="is-highlight-teal">★ มาตรา 40 (Section 40)<br/><span style="font-size:0.82em;font-weight:700;opacity:0.95;">แรงงานนอกระบบ / อาชีพอิสระ</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="is-subhead-row">
                    <td>รูปแบบ &amp; เงินสมทบผู้ประกันตน</td>
                    <td>บังคับ (Mandatory) · 5% ของค่าจ้าง<br/>(สูงสุด 750–875 บาท/เดือน)</td>
                    <td>สมัครใจ (Voluntary · เคยส่ง ม.33)<br/>432 บาท/เดือน</td>
                    <td class="is-highlight-teal is-col-s40">สมัครใจ 3 ทางเลือก + รัฐร่วมสมทบ<br/><strong>70 / 100 / 300 บาท/เดือน</strong></td>
                  </tr>
                  <tr>
                    <td>1. เจ็บป่วย / อุบัติเหตุ (Sickness)</td>
                    <td>✓ ค่ารักษา + เงินทดแทนขาดรายได้ 50% (≤90 วัน)</td>
                    <td>✓ ค่ารักษา + เงินทดแทนขาดรายได้ 50% (≤90 วัน)</td>
                    <td class="is-col-s40" style="color:#065f46;font-weight:800;">✓ เงินทดแทนขาดรายได้ 300 บาท/วัน*<br/>(ครบทุกทางเลือก 70 / 100 / 300)</td>
                  </tr>
                  <tr>
                    <td>2. คลอดบุตร (Maternity)</td>
                    <td style="color:#059669;font-weight:800;">✓ เหมาจ่ายคลอด + ลาคลอด 50%</td>
                    <td style="color:#059669;font-weight:800;">✓ เหมาจ่ายคลอด + เงินสงเคราะห์</td>
                    <td class="is-col-s40" style="color:#e11d48;font-weight:800;">✗ (ใช้สิทธิฝากครรภ์/คลอดในบัตรทอง UCS)</td>
                  </tr>
                  <tr>
                    <td>3. ทุพพลภาพ (Disability)</td>
                    <td style="color:#059669;font-weight:800;">✓ เงินทดแทนตลอดชีวิต</td>
                    <td style="color:#059669;font-weight:800;">✓ เงินทดแทนตลอดชีวิต</td>
                    <td class="is-col-s40" style="color:#059669;font-weight:800;">✓ เงินทดแทน (ทุกทางเลือก 70 / 100 / 300)</td>
                  </tr>
                  <tr>
                    <td>4. เสียชีวิต (Death / ค่าทำศพ)</td>
                    <td style="color:#059669;font-weight:800;">✓ ค่าทำศพ + เงินสงเคราะห์</td>
                    <td style="color:#059669;font-weight:800;">✓ ค่าทำศพ + เงินสงเคราะห์</td>
                    <td class="is-col-s40" style="color:#059669;font-weight:800;">✓ ค่าทำศพ (ทุกทางเลือก 70 / 100 / 300)</td>
                  </tr>
                  <tr>
                    <td>5. ชราภาพ (Old Age Pension/Lump-sum)</td>
                    <td style="color:#059669;font-weight:800;">✓ บำนาญ / บำเหน็จชราภาพ</td>
                    <td style="color:#059669;font-weight:800;">✓ บำนาญ / บำเหน็จชราภาพ</td>
                    <td class="is-col-s40" style="color:#b45309;font-weight:800;">✓✓ บำเหน็จชราภาพ (ทางเลือก 100 &amp; 300 บาท)</td>
                  </tr>
                  <tr class="is-pink-row">
                    <td>6. สงเคราะห์บุตร (Child Allowance)</td>
                    <td style="color:#059669;font-weight:800;">✓ รายเดือนต่อบุตร</td>
                    <td style="color:#059669;font-weight:800;">✓ รายเดือนต่อบุตร</td>
                    <td class="is-col-s40">★ ✓✓✓ เฉพาะทางเลือกที่ 3 (300 บาท/เดือน) เท่านั้น!</td>
                  </tr>
                  <tr>
                    <td>7. ว่างงาน (Unemployment)</td>
                    <td style="color:#059669;font-weight:800;">✓ เงินทดแทนระหว่างว่างงาน</td>
                    <td style="color:#e11d48;font-weight:800;">✗ ไม่คุ้มครอง</td>
                    <td class="is-col-s40" style="color:#e11d48;font-weight:800;">✗ ไม่คุ้มครอง</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="hs6-fw-foot-strip">
              <span>📌 สรุป มาตรา 40: <strong>70 บ./ด.</strong> (✓ 3 กรณีพื้นฐาน) · <strong>100 บ./ด.</strong> (✓✓ เพิ่มบำเหน็จชราภาพ) · <strong style="color:#9d174d;">300 บ./ด. (✓✓✓ ครบ 5 กรณี รวมบำเหน็จชราภาพ &amp; สงเคราะห์บุตร)</strong></span>
              <span style="color:#065f46;">*ค่ารักษาพยาบาลยังคงใช้สิทธิบัตรทอง (UCS) ควบคู่กันได้เต็มสิทธิ · กองทุนเงินทดแทน (WCF) เฉพาะลูกจ้าง ม.33</span>
            </div>
          </div>
        </div>
      `;
      rootEl.appendChild(panel);
      return;
    }

    if (variant === "fee-for-service") {
      const split = document.createElement("div");
      split.className = "hs6-fw-split";
      split.style.setProperty("--hs6-left-fr", "1.04fr");
      split.style.setProperty("--hs6-right-fr", "1fr");

      const left = document.createElement("div");
      left.className = "hs6-fw-panel";
      left.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill">Provider Payment Mechanism #1 · ประเทศ A</span>
              <h2 class="hs6-fw-h1">Fee-for-Services (FFS) — การจ่ายตามรายบริการ</h2>
              <p class="hs6-fw-sub">กองทุนหรือผู้ป่วยจ่ายเงินให้โรงพยาบาลตามจำนวนรายการบริการที่สั่งตรวจ/รักษาจริงในแต่ละครั้ง</p>
            </div>

            <div class="hs6-fw-subcard is-blue" style="justify-content:space-around;">
              <h3 class="hs6-fw-h2">3 รูปแบบย่อยของอัตราค่าบริการภายใต้ระบบ FFS (Pay per item of service)</h3>
              <ul class="hs6-fw-list">
                <li><strong>▸ 1. Open-ended fees (อัตราปลายเปิด):</strong> ผู้ให้บริการตั้งราคาเรียกเก็บเองโดยไม่มีเพดานควบคุม</li>
                <li><strong>▸ 2. Negotiated fee schedule (อัตราตามที่เจรจาตกลง):</strong> กองทุนและเครือข่ายหน่วยบริการต่อรองตารางราคากลางร่วมกัน</li>
                <li><strong>▸ 3. Regulated fee schedule (ตารางราคาที่รัฐ/กองทุนกำหนด — ตรงกับประเทศ A):</strong> แม้คุมราคาต่อหน่วย (Price) คงที่ แต่ไม่จำกัดปริมาณการสั่งบริการ (Volume &amp; Intensity)</li>
              </ul>
            </div>

            <div class="hs6-fw-subcard is-amber" style="flex:0 0 auto;">
              <div style="font-size:0.95em;line-height:1.36;font-weight:700;color:#92400e;">
                💡 <strong>ทิศทางความเสี่ยงทางการเงิน (Financial Risk):</strong> ความเสี่ยงส่วนเกินต้นทุนอยู่ที่ <strong>“กองทุน/ผู้จ่ายเงิน”</strong> 100% — แพทย์และโรงพยาบาลมีอิสระเต็มที่ในการสั่งตรวจ ยา และหัตถการแล้วเบิกได้ทุกรายการ
              </div>
            </div>
          </div>
        </div>
      `;

      const right = document.createElement("div");
      right.className = "hs6-fw-panel is-rose";
      right.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill is-rose">สมการรายจ่ายสุขภาพภายใต้ระบบ FFS</span>
              <h2 class="hs6-fw-h1 is-rose">Expenditure Determinants under FFS</h2>
            </div>

            <div class="hs6-fw-formula-box">
              <div style="font-size:1.06em;font-weight:900;color:#0f172a;">รายจ่ายรวม (Total Expenditure) =</div>
              <div style="padding-left:0.7em;display:flex;flex-direction:column;gap:0.22em;font-size:0.98em;font-weight:800;color:#be123c;">
                <div>Quantity of inputs per unit* <span style="font-weight:600;color:#475569;">(ปริมาณปัจจัยต่อหน่วย)</span></div>
                <div>× Price of inputs* <span style="font-weight:600;color:#475569;">(ราคาต่อหน่วยตามตาราง Fee Schedule)</span></div>
                <div>× Volume of services* <span style="font-weight:700;color:#9f1239;">(จำนวนครั้งการนัด/มารับบริการ)</span></div>
                <div>× Intensity of services* <span style="font-weight:700;color:#9f1239;">(ความเข้มข้นของแล็บ/หัตถการ/ยาราคาแพง)</span></div>
              </div>
            </div>

            <div class="hs6-fw-flow-strip">
              <span class="hs6-fw-flow-step is-rose">Volume ↑ × Intensity ↑</span>
              <span class="hs6-fw-flow-arrow">➔</span>
              <span class="hs6-fw-flow-step is-amber">Supplier-Induced Demand (SID)</span>
              <span class="hs6-fw-flow-arrow">➔</span>
              <span class="hs6-fw-flow-step is-rose">งบบานปลาย คุมค่าใช้จ่ายยาก</span>
            </div>

            <div class="hs6-fw-subcard is-rose" style="flex:0 0 auto;">
              <h3 class="hs6-fw-h2">* ผลต่อพฤติกรรมผู้ให้บริการ (Provider Behavior — ประเทศ A)</h3>
              <p style="margin:0;font-size:0.93em;line-height:1.38;">เนื่องจากแพทย์มีความรู้เหนือผู้ป่วย (Information Asymmetry) และยิ่งให้บริการมากยิ่งมีรายรับเพิ่ม จึงจูงใจให้เพิ่มทั้งความถี่การนัด (<strong>Volume</strong>) และตรวจ/จ่ายยาราคาแพงเกินจำเป็น (<strong>Intensity / SID</strong>)</p>
            </div>
          </div>
        </div>
      `;
      split.append(left, right);
      rootEl.appendChild(split);
      return;
    }

    if (variant === "capitation-mechanism") {
      const split = document.createElement("div");
      split.className = "hs6-fw-split";
      split.style.setProperty("--hs6-left-fr", "1.08fr");
      split.style.setProperty("--hs6-right-fr", "1fr");

      const left = document.createElement("div");
      left.className = "hs6-fw-panel";
      left.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="29">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill is-teal">Provider Payment Mechanism #2 · ประเทศ B</span>
              <h2 class="hs6-fw-h1 is-teal">Capitation — กลไกการเหมาจ่ายรายหัวประชากร</h2>
              <p class="hs6-fw-sub">จ่ายงบประมาณล่วงหน้าตามจำนวนผู้มีสิทธิที่ลงทะเบียนกับหน่วยบริการประจำ (Gatekeeper) ไม่ว่าจะป่วยมารับบริการกี่ครั้งก็ตาม</p>
            </div>

            <div class="hs6-fw-num-stack">
              <div class="hs6-fw-num-item">
                <span class="hs6-fw-num-badge" style="background:#0f766e;">1</span>
                <div class="hs6-fw-num-text"><strong>Gatekeeper Registration:</strong> ประชาชนลงทะเบียนหน่วยบริการปฐมภูมิประจำเพื่อดูแลต่อเนื่องและคัดกรองก่อนส่งต่อ</div>
              </div>
              <div class="hs6-fw-num-item">
                <span class="hs6-fw-num-badge" style="background:#0f766e;">2</span>
                <div class="hs6-fw-num-text"><strong>การคำนวณอัตราต่อหัว (Rate Calculation):</strong> <strong>Flat rate</strong> (เท่ากันทุกคน) เทียบกับ <strong>Risk-adjusted capitation</strong> (ปรับตามอายุ เพศ โรคเรื้อรัง พื้นที่ห่างไกล)</div>
              </div>
              <div class="hs6-fw-num-item" style="background:#ecfdf5;border-color:#5eead4;">
                <span class="hs6-fw-num-badge" style="background:#059669;">3</span>
                <div class="hs6-fw-num-text"><strong>ขอบเขตการมัดรวม:</strong> <strong>Inclusive capitation</strong> มัดรวมทั้ง OP + IP (<em>เช่น ประกันสังคม SSS และประเทศ B</em>) vs <strong>Exclusive capitation</strong> เฉพาะ OP แล้วแยก IP จ่ายด้วย DRGs (<em>เช่น บัตรทอง UCS</em>)</div>
              </div>
              <div class="hs6-fw-num-item">
                <span class="hs6-fw-num-badge" style="background:#0f766e;">4</span>
                <div class="hs6-fw-num-text"><strong>การประยุกต์ในไทย:</strong> ผู้ประกันตน SSS เลือกขึ้นทะเบียน รพ.คู่สัญญาได้เอง vs สิทธิ UCS ลงทะเบียนหน่วยบริการปฐมภูมิใกล้บ้าน</div>
              </div>
            </div>
          </div>
        </div>
      `;

      const right = document.createElement("div");
      right.className = "hs6-fw-panel is-teal";
      right.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill is-teal">สมการรายจ่ายสุขภาพภายใต้ระบบ Capitation</span>
              <h2 class="hs6-fw-h1 is-teal">Expenditure Determinants under Capitation</h2>
            </div>

            <div class="hs6-fw-formula-box is-teal">
              <div style="font-size:1.05em;font-weight:900;color:#0f172a;">รายจ่ายรวมของกองทุน (Total Expenditure) =</div>
              <div style="font-size:1.18em;font-weight:900;color:#065f46;text-align:center;padding:0.28em 0;">
                Number of beneficiaries* × Capitation rate*
              </div>
              <div style="font-size:0.9em;font-weight:700;color:#0f766e;text-align:center;">
                (จำนวนประชากรผู้ลงทะเบียนรับสิทธิ × อัตราเหมาจ่ายรายหัวต่อปีที่กำหนดล่วงหน้า)
              </div>
            </div>

            <div class="hs6-fw-flow-strip">
              <span class="hs6-fw-flow-step is-teal">งบรวมคงที่แม่นยำ</span>
              <span class="hs6-fw-flow-arrow is-teal">➔</span>
              <span class="hs6-fw-flow-step is-blue">โอนความเสี่ยงสู่ รพ.</span>
              <span class="hs6-fw-flow-arrow is-teal">➔</span>
              <span class="hs6-fw-flow-step is-amber">เน้น P&amp;P / ระวัง Under-provision</span>
            </div>

            <div class="hs6-fw-subcard is-teal">
              <h3 class="hs6-fw-h2">* ผลต่อพฤติกรรมผู้ให้บริการ (Provider Behavior — ประเทศ B)</h3>
              <ul class="hs6-fw-list">
                <li><strong>• ควบคุมงบประมาณระดับมหภาคได้ดีเยี่ยม:</strong> กองทุนทราบงบประมาณล่วงหน้าชัดเจน โดยโอนความเสี่ยงส่วนเกินต้นทุนมายังโรงพยาบาล</li>
                <li><strong>• แรงจูงใจสองด้าน:</strong> แพทย์เน้นส่งเสริมป้องกันโรคและใช้ยาคุ้มค่า แต่หากรับความเสี่ยงมากเกินไปอาจเสี่ยงเกิดการให้บริการต่ำกว่าเกณฑ์ (<strong>Under-provision</strong>) หรือเลี่ยงผู้ป่วยหนัก (<strong>Cream-skimming</strong>)</li>
              </ul>
            </div>
          </div>
        </div>
      `;
      split.append(left, right);
      rootEl.appendChild(split);
      return;
    }

    if (variant === "financial-risk-continuum") {
      const split = document.createElement("div");
      split.className = "hs6-fw-split";
      split.style.setProperty("--hs6-left-fr", "1.22fr");
      split.style.setProperty("--hs6-right-fr", "1fr");

      const left = document.createElement("div");
      left.className = "hs6-fw-panel";
      const svgWrap = document.createElement("div");
      svgWrap.className = "hs6-fw-svg-wrap";
      svgWrap.innerHTML = buildFinancialRiskContinuumSvgMarkup();
      left.appendChild(svgWrap);

      const right = document.createElement("div");
      right.className = "hs6-fw-panel";
      right.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="29">
          <div class="hs6-fw-fit-inner">
            <div>
              <span class="hs6-fw-kicker-pill">Key Takeaway #6 · Essential Framework (1/2)</span>
              <h2 class="hs6-fw-h1">การมัดรวมหน่วยการจ่าย (Payment Bundling) และการโอนความเสี่ยงทางการเงิน</h2>
              <p class="hs6-fw-sub">ความสัมพันธ์ผกผันระหว่างความเสี่ยงของกองทุนประกันสุขภาพ (Payer) กับหน่วยบริการ/โรงพยาบาล (Provider)</p>
            </div>

            <div class="hs6-fw-subcard is-blue">
              <h3 class="hs6-fw-h2">1. แยกจ่ายตามรายบริการ (FFS &amp; Fee Schedule · ประเทศ A)</h3>
              <p style="margin:0;font-size:0.93em;line-height:1.38;"><strong>Payer รับความเสี่ยงสูงสุด:</strong> เบิกตามจำนวนรายการที่ตรวจจริง โรงพยาบาลแทบไม่มีความเสี่ยงขาดทุน จึงจูงใจเพิ่มปริมาณและความเข้มข้นบริการ (<strong>เสี่ยงเกิด SID &amp; งบบานปลาย</strong>)</p>
            </div>

            <div class="hs6-fw-subcard is-teal">
              <h3 class="hs6-fw-h2">2. แบ่งรับความเสี่ยงระดับกลาง (Per Diem · DRG · Per Episode)</h3>
              <p style="margin:0;font-size:0.93em;line-height:1.38;"><strong>มัดรวมต่อวันนอน/ต่อเคสโรค:</strong> เช่น ระบบ <strong>DRGs ผู้ป่วยใน</strong> โรงพยาบาลรับความเสี่ยงต้นทุนภายใน 1 ครั้งของการรับไว้รักษา จูงใจลดวันนอนและบริหารต้นทุนต่อเคส</p>
            </div>

            <div class="hs6-fw-subcard is-rose">
              <h3 class="hs6-fw-h2">3. มัดรวมรายหัวประชากร (Capitation · ประเทศ B)</h3>
              <p style="margin:0;font-size:0.93em;line-height:1.38;"><strong>Provider รับความเสี่ยงสูงสุด:</strong> กองทุนคุมงบรวมได้แม่นยำ โอนความเสี่ยงส่วนเกินต้นทุนมายังโรงพยาบาล จูงใจเน้นป้องกันโรค แต่ต้องกำกับไม่ให้เกิด <strong>Under-provision</strong></p>
            </div>
          </div>
        </div>
      `;
      split.append(left, right);
      rootEl.appendChild(split);
      return;
    }

    if (variant === "whr2000-payment-behavior") {
      const panel = document.createElement("div");
      panel.className = "hs6-fw-panel";
      panel.style.flex = "1 1 0%";
      panel.innerHTML = `
        <div class="hs6-fw-fit-zone" data-hs6-min-fs="12" data-hs6-max-fs="30">
          <div class="hs6-fw-fit-inner">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1em;flex-wrap:wrap;">
              <div style="flex:1 1 60%;min-width:0;">
                <h2 class="hs6-fw-h1" style="margin:0;">Payment &amp; Provider Behavior — เปรียบเทียบแรงจูงใจของกลไกการจ่ายเงิน</h2>
                <p class="hs6-fw-sub">ที่มา: WHO World Health Report 2000 — กรอบทฤษฎีหลักสำหรับวิเคราะห์จุดแข็ง–จุดอ่อนของประเทศ A (FFS) และประเทศ B (Capitation) ในโจทย์ข้อ 3.1 &amp; 3.2</p>
              </div>
              <span class="hs6-fw-kicker-pill">WHO World Health Report 2000</span>
            </div>

            <div class="hs6-fw-table-wrap">
              <table class="hs6-fw-table">
                <colgroup>
                  <col style="width:28%;"/>
                  <col style="width:18%;"/>
                  <col style="width:18%;"/>
                  <col style="width:18%;"/>
                  <col style="width:18%;"/>
                </colgroup>
                <thead>
                  <tr>
                    <th>กลไกการจ่ายเงินแก่หน่วยบริการ<br/><span style="font-size:0.84em;font-weight:600;opacity:0.9;">(Provider Payment Mechanism)</span></th>
                    <th>Prevent health problem<br/><span style="font-size:0.84em;font-weight:600;opacity:0.9;">(การส่งเสริมป้องกันโรค)</span></th>
                    <th>Deliver services<br/><span style="font-size:0.84em;font-weight:600;opacity:0.9;">(ปริมาณการให้บริการ)</span></th>
                    <th>Responsiveness<br/><span style="font-size:0.84em;font-weight:600;opacity:0.9;">(การตอบสนองผู้ป่วย)</span></th>
                    <th>Contain costs<br/><span style="font-size:0.84em;font-weight:600;opacity:0.9;">(การควบคุมค่าใช้จ่าย)</span></th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="is-ffs-row">
                    <td>
                      <div style="color:#1e3a8a;font-size:1.04em;">Fee-For-Services (FFS) <span style="color:#2563eb;">[ประเทศ A]</span></div>
                      <div style="font-size:0.84em;font-weight:600;color:#475569;">จ่ายตามรายการบริการจริงทุกชิ้น (ผู้จ่ายรับความเสี่ยง)</div>
                    </td>
                    <td style="color:#64748b;font-size:1.15em;font-weight:800;">+ / −</td>
                    <td>
                      <div style="color:#059669;font-size:1.22em;font-weight:900;">+ + +</div>
                      <div style="color:#be123c;font-size:0.84em;font-weight:800;">(เสี่ยงเกิด SID สั่งเกินจำเป็น)</div>
                    </td>
                    <td>
                      <div style="color:#059669;font-size:1.22em;font-weight:900;">+ + +</div>
                      <div style="color:#047857;font-size:0.82em;font-weight:700;">(ดูแลเอาใจใส่ รอคอยสั้น)</div>
                    </td>
                    <td>
                      <div style="color:#e11d48;font-size:1.22em;font-weight:900;">− − −</div>
                      <div style="color:#be123c;font-size:0.82em;font-weight:800;">(งบบานปลายคุมยากที่สุด)</div>
                    </td>
                  </tr>
                  <tr class="is-cap-row">
                    <td>
                      <div style="color:#065f46;font-size:1.04em;">Capitation <span style="color:#059669;">[ประเทศ B]</span></div>
                      <div style="font-size:0.84em;font-weight:600;color:#475569;">เหมาจ่ายรายหัวล่วงหน้า (รพ.รับความเสี่ยง)</div>
                    </td>
                    <td>
                      <div style="color:#059669;font-size:1.22em;font-weight:900;">+ + +</div>
                      <div style="color:#047857;font-size:0.82em;font-weight:700;">(จูงใจป้องกันไม่ให้คนป่วย)</div>
                    </td>
                    <td>
                      <div style="color:#e11d48;font-size:1.22em;font-weight:900;">− −</div>
                      <div style="color:#be123c;font-size:0.84em;font-weight:800;">(เสี่ยง Under-provision)</div>
                    </td>
                    <td>
                      <div style="color:#059669;font-size:1.18em;font-weight:900;">+ +</div>
                      <div style="color:#047857;font-size:0.82em;font-weight:700;">(เมื่อเปิดให้เลือกย้ายหน่วยได้)</div>
                    </td>
                    <td>
                      <div style="color:#059669;font-size:1.22em;font-weight:900;">+ + +</div>
                      <div style="color:#047857;font-size:0.82em;font-weight:800;">(คุมเพดานงบรวมได้แม่นยำ)</div>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <div style="font-size:1.02em;">Case-based payment (DRGs)</div>
                      <div style="font-size:0.84em;font-weight:600;color:#475569;">จ่ายรายกรณีผู้ป่วยในตามกลุ่มวินิจฉัยโรคร่วม</div>
                    </td>
                    <td style="color:#64748b;font-size:1.15em;font-weight:800;">+ / −</td>
                    <td>
                      <div style="color:#059669;font-size:1.18em;font-weight:900;">+ +</div>
                      <div style="color:#64748b;font-size:0.8em;font-weight:700;">(ลดวันนอน รพ. / ระวัง Upcoding)</div>
                    </td>
                    <td style="color:#059669;font-size:1.18em;font-weight:900;">+ +</td>
                    <td>
                      <div style="color:#059669;font-size:1.18em;font-weight:900;">+ +</div>
                      <div style="color:#047857;font-size:0.8em;font-weight:700;">(ดียิ่งขึ้นเมื่อคู่ Global Budget)</div>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <div style="font-size:1.02em;">Global budget (งบประมาณรวม)</div>
                      <div style="font-size:0.84em;font-weight:600;color:#475569;">จัดสรรงบก้อนรวมคงที่ให้หน่วยบริการรายปี</div>
                    </td>
                    <td style="color:#059669;font-size:1.18em;font-weight:900;">+ +</td>
                    <td style="color:#e11d48;font-size:1.18em;font-weight:900;">− −</td>
                    <td style="color:#64748b;font-size:1.15em;font-weight:800;">+ / −</td>
                    <td style="color:#059669;font-size:1.22em;font-weight:900;">+ + +</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="hs6-fw-foot-strip">
              <span>⚖️ <strong>ข้อสรุปเชิงนโยบาย:</strong> ไม่มีวิธีจ่ายเงินเดี่ยววิธีใดสมบูรณ์แบบ จึงต้องออกแบบระบบผสมผสาน (<strong>Blended Payment</strong> เช่น บัตรทองไทยใช้ Capitation + DRGs under Global Budget + Fee Schedule เฉพาะบริการสำคัญ) ควบคู่ระบบกำกับคุณภาพ</span>
            </div>
          </div>
        </div>
      `;
      rootEl.appendChild(panel);
    }
  }

  function fitHs6NativeFrameworkStage(stageEl) {
    if (!stageEl || !stageEl.isConnected) return;
    const zones = Array.from(stageEl.querySelectorAll(".hs6-fw-fit-zone"));
    if (!zones.length) return;
    zones.forEach((zone) => {
      const inner = zone.querySelector(".hs6-fw-fit-inner") || zone.firstElementChild;
      if (!inner) return;
      const availH = zone.clientHeight;
      const availW = zone.clientWidth;
      if (availH < 40 || availW < 80) return;

      const tableWraps = Array.from(zone.querySelectorAll(".hs6-fw-table-wrap"));
      const childBoxes = Array.from(
        zone.querySelectorAll(".hs6-fw-subcard, .hs6-fw-oic-item, .hs6-fw-num-item, .hs6-fw-table th, .hs6-fw-table td")
      );
      const minFs = Number(zone.getAttribute("data-hs6-min-fs")) || 10.5;
      const maxFs = Number(zone.getAttribute("data-hs6-max-fs")) || 30;
      let lo = minFs;
      let hi = maxFs;
      let best = minFs;
      for (let i = 0; i < 14; i += 1) {
        const mid = (lo + hi) / 2;
        zone.style.setProperty("--hs6-zone-fs", `${mid.toFixed(2)}px`);
        const fitsOuter = zone.scrollHeight <= availH + 1 && inner.offsetHeight <= availH + 1 && zone.scrollWidth <= availW + 2;
        const fitsTables = tableWraps.every((tw) => {
          const tbl = tw.querySelector("table");
          return tw.scrollHeight <= tw.clientHeight + 2 && (!tbl || tbl.offsetHeight <= tw.clientHeight + 2);
        });
        const fitsChildren = childBoxes.every(
          (bx) => bx.scrollWidth <= bx.clientWidth + 2 && bx.scrollHeight <= bx.clientHeight + 3
        );
        if (fitsOuter && fitsTables && fitsChildren) {
          best = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }
      const adjusted = Math.max(9.5, Math.min(maxFs + 4, best * 0.97 + hs6FwFontDeltaPx));
      zone.style.setProperty("--hs6-zone-fs", `${adjusted.toFixed(2)}px`);
    });
  }

  function buildHs6NativeFrameworkStageDOM(fw, opts) {
    const variant = resolveHs6FwVariant(fw);
    if (!variant) return null;
    const isAnimatedCube =
      variant === "uhc-effective-coverage" ||
      variant === "uhc-financial-protection" ||
      variant === "financial-risk-continuum";

    const stage = document.createElement("div");
    stage.className = "ppt-concept-summary-stage is-16x9-canvas is-framework-visual-stage is-hs6-native-fw-stage";
    stage.setAttribute("data-hs6-fw-variant", variant);

    const rootWrap = document.createElement("div");
    rootWrap.className = "hs6-fw-root";
    populateHs6VariantContent(rootWrap, variant);
    stage.appendChild(rootWrap);

    if (!opts || !opts.isStaticExport) {
      const bar = document.createElement("div");
      bar.className = "hs6-fw-float-bar hsd-no-print";

      if (isAnimatedCube) {
        const replayBtn = document.createElement("button");
        replayBtn.type = "button";
        replayBtn.className = "hs6-fw-ctrl-btn is-accent";
        replayBtn.textContent = "✨ เล่นลูกศรซ้ำ";
        replayBtn.title = "เล่น Animation ลูกศรและลำดับขั้นใหม่อีกครั้ง";
        replayBtn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          populateHs6VariantContent(rootWrap, variant);
          requestAnimationFrame(() => fitHs6NativeFrameworkStage(stage));
        });
        bar.appendChild(replayBtn);
      }

      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.className = "hs6-fw-ctrl-btn";
      minusBtn.textContent = "ก−";
      minusBtn.title = "ลดขนาดตัวอักษร";
      minusBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        hs6FwFontDeltaPx = Math.max(-5, hs6FwFontDeltaPx - 1);
        fitHs6NativeFrameworkStage(stage);
      });

      const autoBtn = document.createElement("button");
      autoBtn.type = "button";
      autoBtn.className = "hs6-fw-ctrl-btn";
      autoBtn.textContent = "Auto Fit";
      autoBtn.title = "ปรับขนาดตัวอักษรพอดีพื้นที่อัตโนมัติ";
      autoBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        hs6FwFontDeltaPx = 0;
        fitHs6NativeFrameworkStage(stage);
      });

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.className = "hs6-fw-ctrl-btn";
      plusBtn.textContent = "ก+";
      plusBtn.title = "เพิ่มขนาดตัวอักษร";
      plusBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        hs6FwFontDeltaPx = Math.min(6, hs6FwFontDeltaPx + 1);
        fitHs6NativeFrameworkStage(stage);
      });

      bar.append(minusBtn, autoBtn, plusBtn);

      if (opts && typeof opts.buildExtraControls === "function") {
        opts.buildExtraControls(bar);
      }
      stage.appendChild(bar);

      if (typeof ResizeObserver !== "undefined") {
        let roRaf = 0;
        const ro = new ResizeObserver(() => {
          if (roRaf) cancelAnimationFrame(roRaf);
          roRaf = requestAnimationFrame(() => fitHs6NativeFrameworkStage(stage));
        });
        ro.observe(stage);
      }
      if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          if (stage.isConnected) fitHs6NativeFrameworkStage(stage);
        }).catch(() => {});
      }
    }

    requestAnimationFrame(() => fitHs6NativeFrameworkStage(stage));
    setTimeout(() => fitHs6NativeFrameworkStage(stage), 90);
    return stage;
  }

  if (root) {
    root.RACM_HS6_FW_VISUALS = {
      canRender: (fw) => Boolean(resolveHs6FwVariant(fw)),
      resolveVariant: resolveHs6FwVariant,
      buildStageDOM: buildHs6NativeFrameworkStageDOM,
      fitStageDOM: fitHs6NativeFrameworkStage
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
