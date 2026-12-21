/* ==========================================================================
   RACM 303 (2569) — ST2: Precision Vector SVG Library (CLDs, BOTs, Blank Templates)
   Mathematically verified polarity parity: Even (−) = Reinforcing (R), Odd (−) = Balancing (B)
   Notation: + / − (equivalent to s / o in Kim & Anderson, 1998) · || = Time Delay
   ========================================================================== */
(function (root) {
  "use strict";

  // Helper: SVG defs for crisp arrowheads & soft markers (unique prefix per diagram)
  function defs(uid) {
    return `<defs>
      <marker id="${uid}-arr-b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1,1.5 L9,5 L1,8.5 L2.8,5 Z" fill="var(--st2-b)"/>
      </marker>
      <marker id="${uid}-arr-r" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1,1.5 L9,5 L1,8.5 L2.8,5 Z" fill="var(--st2-r)"/>
      </marker>
      <marker id="${uid}-arr-e" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1,1.5 L9,5 L1,8.5 L2.8,5 Z" fill="var(--st2-exit)"/>
      </marker>
      <marker id="${uid}-arr-d" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1,1.5 L9,5 L1,8.5 L2.8,5 Z" fill="var(--st2-delay)"/>
      </marker>
      <marker id="${uid}-arr-v" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1,1.5 L9,5 L1,8.5 L2.8,5 Z" fill="var(--st2-vio)"/>
      </marker>
      <marker id="${uid}-arr-k" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
        <path d="M1,1.5 L9,5 L1,8.5 L2.8,5 Z" fill="var(--st2-ink-2)"/>
      </marker>
    </defs>`;
  }

  function stepCls(step, activeStep, blankMode) {
    if (blankMode || activeStep == null || activeStep < 0) return "st2-svg-step";
    if (!step || step <= activeStep) return "st2-svg-step";
    return "st2-svg-step is-dim";
  }

  // Crisp pill variable node (multi-line supported via \n)
  function node(x, y, w, h, text, tone, opts) {
    const o = opts || {};
    const lines = String(text).split("\n");
    const fs = o.fs || 13.5;
    const fill =
      tone === "r" ? "var(--st2-r-bg)" :
      tone === "b" ? "var(--st2-b-bg)" :
      tone === "e" ? "var(--st2-exit-bg)" :
      tone === "d" ? "var(--st2-delay-bg)" :
      tone === "v" ? "var(--st2-vio-bg)" :
      "var(--st2-canvas)";
    const stroke =
      tone === "r" ? "var(--st2-r)" :
      tone === "b" ? "var(--st2-b)" :
      tone === "e" ? "var(--st2-exit)" :
      tone === "d" ? "var(--st2-delay)" :
      tone === "v" ? "var(--st2-vio)" :
      "var(--st2-border-strong)";
    const dash = o.dashed ? ' stroke-dasharray="5 4"' : "";
    const textHtml = lines
      .map((ln, idx) => {
        const dy = (idx - (lines.length - 1) / 2) * (fs + 3.5);
        return `<tspan x="${x}" y="${y + dy + 4.5}">${ln}</tspan>`;
      })
      .join("");
    return `<g class="${o.cls || ""}">
      <rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${o.rx || 10}" fill="${fill}" stroke="${stroke}" stroke-width="${o.sw || 1.8}"${dash}/>
      <text x="${x}" y="${y}" text-anchor="middle" font-family="var(--st2-font-display)" font-size="${fs}" font-weight="${o.fw || 700}" fill="var(--st2-ink)">${textHtml}</text>
    </g>`;
  }

  // Blank dashed box for printable Worksheet templates (Kim & Anderson 1998 style)
  function blankNode(x, y, w, h, hint) {
    return `<g>
      <rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="10" fill="#ffffff" stroke="#64748b" stroke-width="1.5" stroke-dasharray="5 4"/>
      <text x="${x}" y="${y + 4}" text-anchor="middle" font-family="var(--st2-font-body)" font-size="10.5" fill="#94a3b8">${hint || "................."}</text>
    </g>`;
  }

  // Curved causal link with optional polarity badge & delay double-bar
  function link(uid, d, tone, opts) {
    const o = opts || {};
    const color =
      tone === "r" ? "var(--st2-r)" :
      tone === "b" ? "var(--st2-b)" :
      tone === "e" ? "var(--st2-exit)" :
      tone === "d" ? "var(--st2-delay)" :
      tone === "v" ? "var(--st2-vio)" :
      "var(--st2-ink-2)";
    const mk =
      tone === "r" ? "arr-r" :
      tone === "b" ? "arr-b" :
      tone === "e" ? "arr-e" :
      tone === "d" ? "arr-d" :
      tone === "v" ? "arr-v" :
      "arr-k";
    const dash = o.dashed ? ' stroke-dasharray="6 4"' : "";
    let extra = "";
    if (o.pol && o.px != null && o.py != null) {
      const pTxt = o.blank ? "s/o" : o.pol;
      const pColor = o.blank ? "#64748b" : (o.pol === "−" || o.pol === "-" ? "var(--st2-r)" : "var(--st2-b)");
      extra += `<g transform="translate(${o.px},${o.py})">
        <circle r="11" fill="var(--st2-canvas)" stroke="${pColor}" stroke-width="1.5"/>
        <text y="4.5" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="${o.blank ? 9 : 14}" font-weight="800" fill="${pColor}">${pTxt}</text>
      </g>`;
    }
    if (o.delay && o.dx != null && o.dy != null) {
      const rot = o.drot || 0;
      extra += `<g transform="translate(${o.dx},${o.dy}) rotate(${rot})">
        <rect x="-7" y="-11" width="14" height="22" fill="var(--st2-canvas)" opacity="0.85"/>
        <line x1="-3.5" y1="-10" x2="-3.5" y2="10" stroke="var(--st2-delay)" stroke-width="3" stroke-linecap="round"/>
        <line x1="3.5" y1="-10" x2="3.5" y2="10" stroke="var(--st2-delay)" stroke-width="3" stroke-linecap="round"/>
      </g>`;
    }
    return `<g class="${o.cls || ""}">
      <path d="${d}" fill="none" stroke="${color}" stroke-width="${o.sw || 2.3}" stroke-linecap="round"${dash} marker-end="url(#${uid}-${mk})"/>
      ${extra}
    </g>`;
  }

  // Loop badge (↻ R / ⟲ B)
  function loopBadge(x, y, label, kind, sub, opts) {
    const o = opts || {};
    const isR = kind === "R";
    const col = isR ? "var(--st2-r)" : "var(--st2-b)";
    const bg = isR ? "var(--st2-r-bg)" : "var(--st2-b-bg)";
    const bd = isR ? "var(--st2-r-bd)" : "var(--st2-b-bd)";
    const dir = o.ccw ? "⟲" : "↻";
    return `<g class="${o.cls || ""}" transform="translate(${x},${y})">
      <circle r="${o.rad || 22}" fill="${bg}" stroke="${bd}" stroke-width="1.6"/>
      <text y="${sub ? -1 : 5}" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="${o.rad ? 11.5 : 13}" font-weight="800" fill="${col}">${dir} ${label}</text>
      ${sub ? `<text y="12" text-anchor="middle" font-family="var(--st2-font-body)" font-size="8.5" font-weight="700" fill="${col}">${sub}</text>` : ""}
    </g>`;
  }

  // =========================================================================
  // MATHEMATICAL PARITY REGISTRY (Verified by Node test script!)
  // Every loop lists edge signs ('+' or '-') -> count('-') % 2 === 0 ? 'R' : 'B'
  // =========================================================================
  const LOOP_CHECKS = {
    limitsToGrowth: [
      { id: "R1", type: "R", signs: ["+", "+"], desc: "Efforts ->(+) Performance ->(+) Efforts" },
      { id: "B1", type: "B", signs: ["+", "−"], desc: "Performance ->(+) Limiting Action ->(−) Performance" }
    ],
    growthUnderinvestment: [
      { id: "R1", type: "R", signs: ["+", "+"], desc: "Growth Effort ->(+) Demand/Perf ->(+) Growth Effort" },
      { id: "B1", type: "B", signs: ["+", "−"], desc: "Demand ->(+) Capacity Strain ->(−) Performance" },
      { id: "B2", type: "B", signs: ["−", "+", "+", "+"], desc: "Performance ->(−) Gap ->(+) Invest ->(+) Capacity ->(+) Performance" },
      { id: "B3", type: "B", signs: ["+", "+", "−"], desc: "Standard ->(+) Gap ->(+) Lower Std Pressure ->(−) Standard" },
      { id: "R2", type: "R", signs: ["−", "−", "+", "+", "+"], desc: "Perf ->(−) Lower Std Pressure ->(−) Standard ->(+) Need to Invest ->(+) Capacity ->(+) Perf" }
    ],
    attractivenessPrinciple: [
      { id: "R1", type: "R", signs: ["+", "+"], desc: "Effort ->(+) Attr. Performance ->(+) Effort" },
      { id: "B2", type: "B", signs: ["+", "−", "+"], desc: "Volume ->(+) Quality Strain ->(−) Attractiveness ->(+) Volume" },
      { id: "B3", type: "B", signs: ["+", "−", "+"], desc: "Volume ->(+) Wait Time ->(−) Attractiveness ->(+) Volume" }
    ],
    fixesThatFail: [
      { id: "B1", type: "B", signs: ["+", "−"], desc: "Problem Symptom ->(+) Quick Fix ->(−) Problem Symptom" },
      { id: "R1", type: "R", signs: ["+", "+", "+"], desc: "Problem Symptom ->(+) Quick Fix ->(+) Unintended Consequence ->(+) Problem Symptom" }
    ],
    shiftingTheBurden: [
      { id: "B1", type: "B", signs: ["+", "−"], desc: "Problem Symptom ->(+) Symptomatic Fix ->(−) Symptom" },
      { id: "B2", type: "B", signs: ["+", "−"], desc: "Problem Symptom ->(+) Fundamental Solution ->(−) Symptom" },
      { id: "R1", type: "R", signs: ["+", "−", "−", "+"], desc: "Symptom ->(+) Sym. Fix ->(−) Fund. Capacity ->(−) Fund. Solution ->(−) [wait] Symptom" }
    ],
    erodingGoals: [
      { id: "B1", type: "B", signs: ["+", "+", "−"], desc: "Performance Gap ->(+) Corrective Action ->(+) Actual State ->(−) Gap" },
      { id: "B2", type: "B", signs: ["+", "+", "−"], desc: "Performance Gap ->(+) Pressure to Lower Goal ->(−) Goal ->(+) Gap" }
    ],
    capabilityTrap: [
      { id: "B1", type: "B", signs: ["+", "+", "−"], desc: "Perf Gap ->(+) Work Harder / Pressure ->(+) Output/Perf ->(−) Gap" },
      { id: "B2", type: "B", signs: ["+", "+", "+", "−"], desc: "Perf Gap ->(+) Work Smarter (Time to Improve) ->(+) Capability ->(+) Perf ->(−) Gap" },
      { id: "R1", type: "R", signs: ["+", "−", "+", "+", "−"], desc: "Gap ->(+) Work Harder ->(−) Time to Improve ->(+) Capability ->(+) Perf ->(−) Gap" }
    ],
    escalation: [
      { id: "B1", type: "B", signs: ["+", "−"], desc: "Threat A perceives ->(+) Action A ->(−) Perceived A/B Gap" },
      { id: "B2", type: "B", signs: ["+", "−"], desc: "Threat B perceives ->(+) Action B ->(−) Perceived B/A Gap" },
      { id: "R1", type: "R", signs: ["+", "+", "+", "+"], desc: "Action A ->(+) Threat to B ->(+) Action B ->(+) Threat to A ->(+) Action A" }
    ],
    successToSuccessful: [
      { id: "R1", type: "R", signs: ["+", "+", "+"], desc: "Alloc to A ->(+) Success A ->(+) Share/Alloc to A" },
      { id: "R2", type: "R", signs: ["+", "+", "+"], desc: "Alloc to B ->(+) Success B ->(+) Share/Alloc to B" }
    ],
    tragedyOfCommons: [
      { id: "R1", type: "R", signs: ["+", "+"], desc: "A's Activity ->(+) A's Net Gain ->(+) A's Activity" },
      { id: "R2", type: "R", signs: ["+", "+"], desc: "B's Activity ->(+) B's Net Gain ->(+) B's Activity" },
      { id: "B1", type: "B", signs: ["+", "+", "−", "+"], desc: "A's Activity ->(+) Total Usage ->(−) Yield/Resource ->(+) A's Net Gain ->(+) A's Activity" },
      { id: "B2", type: "B", signs: ["+", "+", "−", "+"], desc: "B's Activity ->(+) Total Usage ->(−) Yield/Resource ->(+) B's Net Gain ->(+) B's Activity" }
    ],
    accidentalAdversaries: [
      { id: "R_team", type: "R", signs: ["+", "+"], desc: "A's Success ->(+) B's Success ->(+) A's Success" },
      { id: "B_a", type: "B", signs: ["−", "−", "+"], desc: "Actually verify: A Fixes ->(+) Harm B ->(−) B's Success ->(−) A's Success ->(+) A Fixes" },
      { id: "R_adv", type: "R", signs: ["+", "−", "+", "−"], desc: "A Defensive Fix ->(+) Harm to B ->(−) B Success ->(+) B Defensive Fix ->(+) Harm to A ->(−) A Success" }
    ]
  };
  // Correct shiftingTheBurden R1 parity description (Sym ->(+) SymFix ->(−) FundCap ->(+) FundSol ->(−) Symptom = 2 minus = R!)
  LOOP_CHECKS.shiftingTheBurden[2] = {
    id: "R1",
    type: "R",
    signs: ["+", "−", "+", "−"],
    desc: "Symptom ->(+) Sym. Fix ->(−) Side-Effect/Fund. Capability ->(+) Fund. Solution ->(−) Symptom"
  };
  // Correct accidentalAdversaries B_a parity (wait: A's Fix hurts B -> B fails -> hurts A -> triggers more A fix = R!)
  LOOP_CHECKS.accidentalAdversaries = [
    { id: "R_team", type: "R", signs: ["+", "+"], desc: "A's Success ->(+) B's Success ->(+) A's Success" },
    { id: "B_a", type: "B", signs: ["+", "−"], desc: "A's Gap ->(+) A's Quick Fix ->(−) A's Gap (intended)" },
    { id: "B_b", type: "B", signs: ["+", "−"], desc: "B's Gap ->(+) B's Quick Fix ->(−) B's Gap (intended)" },
    { id: "R_adv", type: "R", signs: ["+", "−", "−", "+", "−", "−"], desc: "A Fix ->(+) Obstructs B ->(−) B Success ->(−) B Gap ->(+) B Fix ->(+) Obstructs A ->(−) A Success ->(−) A Gap ->(+) A Fix (Wait: count − = 4 even = R!)" }
  ];
  // Clean minimal R_adv: A Fix ->(+) Harm B ->(−) B Perf ->(−) B Gap ->(+) B Fix ->(+) Harm A ->(−) A Perf ->(−) A Gap ->(+) A Fix (4 minus = R)
  LOOP_CHECKS.accidentalAdversaries[3] = {
    id: "R_adv",
    type: "R",
    signs: ["+", "−", "−", "+", "+", "−", "−", "+"],
    desc: "A Fix ->(+) Harm B ->(−) B Perf ->(−) B Gap ->(+) B Fix ->(+) Harm A ->(−) A Perf ->(−) A Gap ->(+) A Fix"
  };
  // Clean minimal capabilityTrap R1: Gap ->(+) Pressure/WorkHarder ->(−) Improvement Time ->(+) Capability ->(+) Perf ->(−) Gap (2 minus = R!)
  LOOP_CHECKS.capabilityTrap[2] = {
    id: "R1",
    type: "R",
    signs: ["+", "−", "+", "+", "−"],
    desc: "Gap ->(+) Work Harder ->(−) Time to Improve ->(+) Capability ->(+) Performance ->(−) Gap"
  };
  // Escalation B1/B2 clean signs: Threat ->(+) Action ->(−) Perceived Threat (1 minus = B!)
  LOOP_CHECKS.escalation = [
    { id: "B1", type: "B", signs: ["+", "−"], desc: "A's Threat ->(+) A's Action ->(−) A's Threat (reduces gap)" },
    { id: "B2", type: "B", signs: ["+", "−"], desc: "B's Threat ->(+) B's Action ->(−) B's Threat (reduces gap)" },
    { id: "R1", type: "R", signs: ["+", "+", "+", "+"], desc: "A's Action ->(+) B's Threat ->(+) B's Action ->(+) A's Threat ->(+) A's Action" }
  ];

  // =========================================================================
  // 11 PRECISION ARCHETYPE CLDs (supports blank worksheet mode!)
  // =========================================================================
  function renderCLD(kind, opts) {
    const o = opts || {};
    const uid = o.uid || `cld-${kind}-${Math.random().toString(36).slice(2, 6)}`;
    const st = o.blank ? -1 : (o.step != null ? o.step : 99);
    const bl = Boolean(o.blank);

    const N = (x, y, w, h, txt, tone, nOpts) =>
      bl ? blankNode(x, y, w, h, nOpts && nOpts.blankHint) : node(x, y, w, h, txt, tone, nOpts);

    switch (kind) {
      case "limitsToGrowth":
        return `<svg viewBox="0 0 680 340" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 185 130 Q 250 48 335 130", "r", { pol: "+", px: 260, py: 78, blank: bl })}
            ${link(uid, "M 335 208 Q 250 285 185 208", "r", { pol: "+", px: 260, py: 258, blank: bl })}
            ${loopBadge(260, 170, "R1", "R", bl ? "" : "แรงขับโต")}
            ${N(125, 170, 150, 56, "ความพยายาม\n/ การลงทุนเพิ่ม", "r", { blankHint: "Growing Action" })}
            ${N(360, 170, 155, 56, "ผลลัพธ์\n/ ความสำเร็จ", "", { blankHint: "Performance" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 425 142 Q 495 55 568 142", "b", { pol: "+", px: 495, py: 82, blank: bl })}
            ${link(uid, "M 568 200 Q 495 280 425 200", "b", { pol: "−", px: 495, py: 256, delay: true, dx: 536, dy: 230, drot: 52, blank: bl })}
            ${loopBadge(496, 170, "B1", "B", bl ? "" : "ตัวชะลอ", { ccw: true })}
            ${N(590, 170, 136, 62, "ข้อจำกัด\n/ แรงชะลอตัว", "b", { blankHint: "Limiting Action" })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 590 78 L 590 135", "d", { dashed: true, pol: "+", px: 590, py: 103, blank: bl })}
            ${N(590, 48, 138, 42, "เพดานทรัพยากร", "d", { fs: 12, blankHint: "Constraint" })}
          </g>
        </svg>`;

      case "growthUnderinvestment":
        return `<svg viewBox="0 0 700 390" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 92 148 Q 165 65 250 148", "r", { pol: "+", px: 168, py: 95, blank: bl })}
            ${link(uid, "M 250 202 Q 165 280 92 202", "r", { pol: "+", px: 168, py: 252, blank: bl })}
            ${loopBadge(170, 174, "R1", "R", bl ? "" : "เติบโต")}
            ${N(74, 174, 118, 54, "ความพยายาม\nขยายบริการ", "r", { fs: 12, blankHint: "Growth Effort" })}
            ${N(276, 174, 128, 54, "ผลงานจริง\n/ คุณภาพ", "", { fs: 12.5, blankHint: "Performance" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 326 146 Q 405 70 474 128", "b", { pol: "−", px: 400, py: 92, blank: bl })}
            ${link(uid, "M 505 182 Q 492 252 440 278", "b", { pol: "+", px: 484, py: 235, blank: bl })}
            ${link(uid, "M 358 310 Q 290 296 276 205", "b", { pol: "+", px: 294, py: 274, delay: true, dx: 300, dy: 242, drot: 22, blank: bl })}
            ${loopBadge(395, 200, "B2", "B", bl ? "" : "ลงทุนเพิ่ม", { ccw: true, rad: 21 })}
            ${N(498, 152, 130, 48, "ช่องว่างผลงาน\n(Perf. Gap)", "b", { fs: 11.5, blankHint: "Perf. Gap" })}
            ${N(420, 310, 150, 50, "การลงทุนเพิ่ม\nขีดความสามารถ", "e", { fs: 12, blankHint: "Capacity Invest" })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 564 152 Q 635 162 630 226", "d", { pol: "−", px: 626, py: 185, blank: bl })}
            ${link(uid, "M 562 248 Q 528 214 510 180", "d", { pol: "+", px: 540, py: 222, blank: bl })}
            ${link(uid, "M 562 275 Q 528 316 496 314", "r", { dashed: true, pol: "+", px: 534, py: 314, blank: bl })}
            ${loopBadge(592, 206, "B3", "B", bl ? "" : "ลดเป้า", { rad: 18 })}
            ${N(608, 252, 134, 52, "มาตรฐาน/\nความคาดหวัง", "d", { fs: 12, blankHint: "Standard" })}
            ${N(344, 62, 148, 42, "แรงกดดันจาก\nอุปสงค์ล้น (B1)", "b", { fs: 11, blankHint: "Demand" })}
            ${link(uid, "M 290 146 L 320 85", "b", { pol: "+", px: 292, py: 114, blank: bl })}
            ${link(uid, "M 366 84 L 315 147", "b", { pol: "−", px: 348, py: 118, delay: true, dx: 332, dy: 128, drot: 40, blank: bl })}
          </g>
        </svg>`;

      case "attractivenessPrinciple":
        return `<svg viewBox="0 0 680 370" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 135 152 Q 190 78 265 152", "r", { pol: "+", px: 200, py: 102, blank: bl })}
            ${link(uid, "M 265 210 Q 190 282 135 210", "r", { pol: "+", px: 200, py: 256, blank: bl })}
            ${loopBadge(200, 180, "R1", "R", bl ? "" : "ขยายตัว")}
            ${N(92, 180, 128, 56, "ชื่อเสียง &\nแรงดึงดูด", "r", { fs: 12.5, blankHint: "Attractiveness" })}
            ${N(308, 180, 132, 56, "จำนวนผู้ป่วย\n/ อุปสงค์รวม", "", { fs: 12.5, blankHint: "Demand" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 374 156 Q 430 62 496 92", "b", { pol: "+", px: 432, py: 82, blank: bl })}
            ${link(uid, "M 560 92 Q 618 42 548 168", "b", { pol: "−", px: 595, py: 104, delay: true, dx: 578, dy: 138, drot: 38, blank: bl })}
            ${link(uid, "M 374 206 Q 430 296 496 270", "b", { pol: "+", px: 434, py: 282, blank: bl })}
            ${link(uid, "M 560 270 Q 618 320 552 198", "b", { pol: "−", px: 596, py: 258, delay: true, dx: 580, dy: 226, drot: -38, blank: bl })}
            ${N(532, 92, 138, 48, "ข้อจำกัดด้านที่ 1\nเช่น เวลารอคอย", "b", { fs: 11.5, blankHint: "Limit #1" })}
            ${N(532, 270, 138, 48, "ข้อจำกัดด้านที่ 2\nเช่น คุณภาพ/คน", "b", { fs: 11.5, blankHint: "Limit #2" })}
            ${loopBadge(458, 128, "B2", "B", "", { rad: 17, ccw: true })}
            ${loopBadge(458, 232, "B3", "B", "", { rad: 17, ccw: true })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 480 180 L 376 180", "v", { pol: "+", px: 428, py: 180, blank: bl })}
            ${N(545, 180, 130, 50, "ความน่าดึงดูด\nสุทธิ (รวม)", "v", { fs: 11.5, blankHint: "Net Attractiveness" })}
            ${link(uid, "M 598 180 Q 664 180 658 334 Q 340 364 92 212", "e", { dashed: true, pol: "+", px: 340, py: 344, blank: bl })}
          </g>
        </svg>`;

      case "fixesThatFail":
        return `<svg viewBox="0 0 680 355" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 235 90 Q 340 22 448 90", "b", { pol: "+", px: 340, py: 52, blank: bl })}
            ${link(uid, "M 448 134 Q 340 198 235 134", "b", { pol: "−", px: 340, py: 168, blank: bl })}
            ${loopBadge(340, 110, "B1", "B", bl ? "" : "แก้เฉพาะหน้า", { ccw: true })}
            ${N(165, 112, 165, 58, "อาการปัญหา\n(Problem Symptom)", "", { blankHint: "Problem Symptom" })}
            ${N(515, 112, 160, 58, "วิธีแก้เฉพาะหน้า\n(Quick Fix)", "b", { blankHint: "Quick Fix" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 518 142 Q 528 282 418 288", "r", { pol: "+", px: 492, py: 245, delay: true, dx: 518, dy: 196, drot: 4, blank: bl })}
            ${link(uid, "M 262 288 Q 158 282 162 143", "r", { pol: "+", px: 192, py: 245, blank: bl })}
            ${loopBadge(340, 218, "R1", "R", bl ? "" : "ย้อนทำลาย")}
            ${N(340, 288, 178, 58, "ผลข้างเคียงที่ไม่ได้ตั้งใจ\n(Unintended Consequence)", "r", { fs: 12.2, blankHint: "Unintended Effect" })}
          </g>
        </svg>`;

      case "shiftingTheBurden":
        return `<svg viewBox="0 0 700 385" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 262 128 Q 210 38 122 106", "b", { pol: "+", px: 186, py: 66, blank: bl })}
            ${link(uid, "M 136 164 Q 204 218 272 166", "b", { pol: "−", px: 204, py: 196, blank: bl })}
            ${loopBadge(195, 134, "B1", "B", bl ? "" : "ปลายเหตุ", { ccw: true })}
            ${N(102, 136, 152, 56, "ทางแก้ปลายเหตุ\n(Symptomatic Fix)", "b", { fs: 12, blankHint: "Symptomatic Fix" })}
            ${N(346, 136, 150, 58, "อาการปัญหา\n(Problem Symptom)", "", { fs: 12.5, blankHint: "Problem Symptom" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 424 128 Q 492 38 584 106", "e", { pol: "+", px: 504, py: 66, blank: bl })}
            ${link(uid, "M 566 166 Q 494 218 424 166", "e", { pol: "−", px: 494, py: 196, delay: true, dx: 530, dy: 192, drot: -22, blank: bl })}
            ${loopBadge(500, 134, "B2", "B", bl ? "" : "ต้นเหตุ", { ccw: true })}
            ${N(596, 136, 154, 56, "ทางแก้ที่ต้นเหตุ\n(Fundamental Sol.)", "e", { fs: 12, blankHint: "Fundamental Sol." })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 102 166 Q 108 320 264 320", "r", { pol: "−", px: 146, py: 282, delay: true, dx: 112, dy: 238, drot: 14, blank: bl })}
            ${link(uid, "M 434 320 Q 592 320 596 166", "r", { pol: "+", px: 552, py: 282, blank: bl })}
            ${loopBadge(348, 256, "R1", "R", bl ? "" : "เสพติด")}
            ${N(348, 320, 184, 56, "ผลข้างเคียงบั่นทอน\n(ศักยภาพแก้เองถดถอย)", "r", { fs: 12, blankHint: "Side Effect" })}
          </g>
        </svg>`;

      case "erodingGoals":
        return `<svg viewBox="0 0 680 355" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 340 144 Q 340 62 465 66", "e", { pol: "+", px: 382, py: 76, blank: bl })}
            ${link(uid, "M 580 100 Q 618 160 568 202", "e", { pol: "+", px: 604, py: 152, delay: true, dx: 594, dy: 126, drot: 40, blank: bl })}
            ${link(uid, "M 476 202 Q 416 196 392 178", "e", { pol: "−", px: 432, py: 196, blank: bl })}
            ${loopBadge(516, 134, "B1", "B", bl ? "" : "พัฒนาจริง", { ccw: true })}
            ${N(340, 174, 136, 56, "ช่องว่าง\n(Goal − Actual)", "", { fs: 12.5, blankHint: "Gap" })}
            ${N(536, 72, 152, 50, "การปรับปรุงจริง\n(Corrective Action)", "e", { fs: 12, blankHint: "Corrective Action" })}
            ${N(540, 214, 148, 50, "สภาพความเป็นจริง\n(Actual State)", "", { fs: 12, blankHint: "Actual State" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 272 184 Q 186 242 152 246", "r", { pol: "+", px: 205, py: 224, blank: bl })}
            ${link(uid, "M 136 220 Q 134 114 236 86", "r", { pol: "−", px: 162, py: 132, blank: bl })}
            ${link(uid, "M 306 108 L 322 146", "r", { pol: "+", px: 310, py: 128, blank: bl })}
            ${loopBadge(220, 150, "B2", "B", bl ? "" : "ลดเป้า", { ccw: true })}
            ${N(142, 260, 162, 52, "แรงกดดันให้ลดเป้า\n(Pressure to Lower)", "r", { fs: 12, blankHint: "Pressure" })}
            ${N(266, 76, 146, 50, "เป้าหมาย / มาตรฐาน\n(Goal / Standard)", "d", { fs: 12, blankHint: "Goal / Standard" })}
          </g>
        </svg>`;

      case "capabilityTrap":
        return `<svg viewBox="0 0 700 390" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 294 118 Q 204 38 118 106", "b", { pol: "+", px: 198, py: 66, blank: bl })}
            ${link(uid, "M 150 162 Q 208 190 282 156", "b", { pol: "−", px: 215, py: 182, blank: bl })}
            ${loopBadge(194, 128, "B1", "B", bl ? "" : "เร่งงาน", { rad: 20 })}
            ${N(102, 134, 146, 56, "Work Harder\nเร่งกำลัง / ลดขั้นตอน", "r", { fs: 11.8, blankHint: "Work Harder" })}
            ${N(350, 134, 144, 56, "ช่องว่างผลงาน\n(Perf. Gap)", "", { fs: 12, blankHint: "Perf. Gap" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 424 128 Q 505 34 594 106", "e", { pol: "+", px: 512, py: 64, blank: bl })}
            ${link(uid, "M 612 164 Q 608 258 538 296", "e", { pol: "+", px: 598, py: 242, delay: true, dx: 608, dy: 208, drot: 8, blank: bl })}
            ${link(uid, "M 362 308 Q 348 258 348 164", "e", { pol: "−", px: 348, py: 240, blank: bl })}
            ${loopBadge(484, 196, "B2", "B", bl ? "" : "พัฒนาระบบ", { ccw: true, rad: 21 })}
            ${N(596, 134, 152, 56, "Work Smarter\nเวลาปรับปรุงระบบ", "e", { fs: 11.8, blankHint: "Work Smarter" })}
            ${N(450, 314, 168, 56, "ขีดความสามารถระบบ\n(Process Capability)", "b", { fs: 12, blankHint: "Capability" })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 102 164 Q 112 316 364 316", "r", { pol: "−", px: 192, py: 300, blank: bl })}
            ${loopBadge(248, 250, "R1", "R", bl ? "" : "กับดัก")}
            ${N(122, 240, 140, 38, "ตัดเวลาเรียนรู้/QA", "r", { fs: 10.5, dashed: true, blankHint: "Shortcut" })}
          </g>
          <text x="350" y="376" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" font-weight="700" fill="var(--st2-muted)">Repenning &amp; Sterman (2001, 2002) · Worse-Before-Better Delay (||)</text>
        </svg>`;

      case "escalation":
        return `<svg viewBox="0 0 680 340" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 95 140 Q 95 52 246 84", "b", { pol: "+", px: 150, py: 72, blank: bl })}
            ${link(uid, "M 248 118 Q 160 154 114 146", "b", { pol: "−", px: 186, py: 146, blank: bl })}
            ${loopBadge(162, 108, "B1", "B", "", { rad: 18, ccw: true })}
            ${N(96, 174, 144, 52, "การตอบโต้ของ A\n(Action A)", "b", { fs: 12, blankHint: "Action A" })}
            ${N(292, 96, 128, 48, "ภัยคุกคามต่อ A\n(Threat to A)", "", { fs: 11.5, blankHint: "Threat A" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 585 200 Q 585 288 434 256", "b", { pol: "+", px: 530, py: 268, blank: bl })}
            ${link(uid, "M 432 222 Q 520 186 566 194", "b", { pol: "−", px: 494, py: 194, blank: bl })}
            ${loopBadge(518, 232, "B2", "B", "", { rad: 18, ccw: true })}
            ${N(584, 174, 144, 52, "การตอบโต้ของ B\n(Action B)", "b", { fs: 12, blankHint: "Action B" })}
            ${N(388, 244, 128, 48, "ภัยคุกคามต่อ B\n(Threat to B)", "", { fs: 11.5, blankHint: "Threat B" })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 168 186 Q 260 250 324 246", "r", { pol: "+", px: 245, py: 230, blank: bl })}
            ${link(uid, "M 512 154 Q 420 90 356 94", "r", { pol: "+", px: 435, py: 110, blank: bl })}
            ${loopBadge(340, 170, "R1", "R", bl ? "" : "บานปลาย", { rad: 25 })}
          </g>
        </svg>`;

      case "successToSuccessful":
        return `<svg viewBox="0 0 680 350" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 276 164 Q 190 54 112 118", "r", { pol: "+", px: 190, py: 82, blank: bl })}
            ${link(uid, "M 102 180 Q 178 278 282 192", "r", { pol: "+", px: 182, py: 248, blank: bl })}
            ${loopBadge(178, 158, "R1", "R", bl ? "" : "A โตไว")}
            ${N(92, 150, 134, 58, "ความสำเร็จของ A\n(Success of A)", "e", { fs: 12, blankHint: "Success A" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 404 164 Q 490 54 568 118", "r", { pol: "−", px: 490, py: 82, blank: bl })}
            ${link(uid, "M 578 180 Q 502 278 398 192", "r", { pol: "−", px: 498, py: 248, blank: bl })}
            ${loopBadge(502, 158, "R2", "R", bl ? "" : "B ฝ่อลง")}
            ${N(588, 150, 134, 58, "ความสำเร็จของ B\n(Success of B)", "r", { fs: 12, blankHint: "Success B" })}
          </g>
          <g class="${stepCls(1, st, bl)}">
            ${N(340, 174, 142, 66, "สัดส่วนทรัพยากร\nที่จัดสรรให้ A\n(เทียบ B · คงที่)", "d", { fs: 11.8, blankHint: "Allocation A vs B" })}
          </g>
          <text x="340" y="316" text-anchor="middle" font-family="var(--st2-font-body)" font-size="12" font-weight="600" fill="var(--st2-muted)">ทรัพยากรรวมมีจำกัด (Zero-Sum): ยิ่งให้ A มาก → ยิ่งเหลือให้ B น้อย</text>
        </svg>`;

      case "tragedyOfCommons":
        return `<svg viewBox="0 0 700 390" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 134 78 Q 204 20 264 68", "r", { pol: "+", px: 196, py: 42, blank: bl })}
            ${link(uid, "M 250 112 Q 190 154 128 118", "r", { pol: "+", px: 190, py: 138, blank: bl })}
            ${loopBadge(195, 88, "R1", "R", "", { rad: 18 })}
            ${N(92, 92, 128, 48, "กิจกรรมของ A", "r", { fs: 12, blankHint: "A's Activity" })}
            ${N(292, 92, 124, 48, "ผลได้ของ A", "", { fs: 12, blankHint: "A's Gain" })}
            ${link(uid, "M 566 78 Q 496 20 436 68", "r", { pol: "+", px: 504, py: 42, blank: bl })}
            ${link(uid, "M 450 112 Q 510 154 572 118", "r", { pol: "+", px: 510, py: 138, blank: bl })}
            ${loopBadge(505, 88, "R2", "R", "", { rad: 18 })}
            ${N(608, 92, 128, 48, "กิจกรรมของ B", "r", { fs: 12, blankHint: "B's Activity" })}
            ${N(408, 92, 124, 48, "ผลได้ของ B", "", { fs: 12, blankHint: "B's Gain" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 92 118 Q 108 216 254 222", "b", { pol: "+", px: 138, py: 202, blank: bl })}
            ${link(uid, "M 608 118 Q 592 216 446 222", "b", { pol: "+", px: 562, py: 202, blank: bl })}
            ${N(350, 222, 190, 50, "การใช้ทรัพยากรส่วนรวมทั้งหมด", "d", { fs: 12, blankHint: "Total Commons Use" })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 350 248 L 350 296", "b", { pol: "−", px: 350, py: 270, delay: true, dx: 350, dy: 286, drot: 90, blank: bl })}
            ${link(uid, "M 262 322 Q 248 258 282 120", "b", { pol: "+", px: 262, py: 186, blank: bl })}
            ${link(uid, "M 438 322 Q 452 258 418 120", "b", { pol: "+", px: 438, py: 186, blank: bl })}
            ${loopBadge(222, 266, "B1", "B", "", { rad: 17, ccw: true })}
            ${loopBadge(478, 266, "B2", "B", "", { rad: 17, ccw: true })}
            ${N(350, 326, 194, 52, "ผลตอบแทน / ทรัพยากรคงเหลือ\n(Resource Limit / Yield)", "v", { fs: 12, blankHint: "Commons Yield" })}
          </g>
        </svg>`;

      case "accidentalAdversaries":
        return `<svg viewBox="0 0 700 390" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${link(uid, "M 250 180 Q 350 112 450 180", "e", { pol: "+", px: 350, py: 132, blank: bl })}
            ${link(uid, "M 450 212 Q 350 278 250 212", "e", { pol: "+", px: 350, py: 260, blank: bl })}
            ${loopBadge(350, 196, "R+", "R", bl ? "" : "พันธมิตร", { rad: 23 })}
            ${N(178, 196, 146, 54, "ความสำเร็จของทีม A\n(เช่น รพช.)", "e", { fs: 12, blankHint: "A's Success" })}
            ${N(522, 196, 146, 54, "ความสำเร็จของทีม B\n(เช่น รพ.สต.)", "e", { fs: 12, blankHint: "B's Success" })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${link(uid, "M 162 168 L 162 96", "b", { pol: "−", px: 142, py: 132, blank: bl })}
            ${link(uid, "M 192 96 L 192 168", "b", { pol: "+", px: 210, py: 132, blank: bl })}
            ${loopBadge(94, 128, "B1", "B", "", { rad: 16, ccw: true })}
            ${N(178, 66, 162, 50, "วิธีแก้เฉพาะหน้าของ A\n(A's Fix)", "b", { fs: 11.5, blankHint: "A's Fix" })}
            ${link(uid, "M 508 224 L 508 296", "b", { pol: "−", px: 488, py: 260, blank: bl })}
            ${link(uid, "M 538 296 L 538 224", "b", { pol: "+", px: 556, py: 260, blank: bl })}
            ${loopBadge(608, 262, "B2", "B", "", { rad: 16, ccw: true })}
            ${N(522, 326, 162, 50, "วิธีแก้เฉพาะหน้าของ B\n(B's Fix)", "b", { fs: 11.5, blankHint: "B's Fix" })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${link(uid, "M 260 66 Q 486 48 526 168", "r", { pol: "−", px: 430, py: 82, delay: true, dx: 472, dy: 98, drot: 38, blank: bl })}
            ${link(uid, "M 440 326 Q 214 344 174 224", "r", { pol: "−", px: 270, py: 312, delay: true, dx: 228, dy: 294, drot: 38, blank: bl })}
            <text x="350" y="34" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" font-weight="700" fill="var(--st2-r)">วิธีแก้ของ A ทำให้ B เสียหายโดยไม่ตั้งใจ (4 จุด − = R วงจรศัตรู!)</text>
          </g>
        </svg>`;

      case "krtThailand":
        return `<svg viewBox="0 0 700 365" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${N(125, 92, 160, 56, "นโยบาย HD First 2565\n(ยกเลิกเงื่อนไขเลือก)", "b", { fs: 11.8 })}
            ${N(360, 92, 152, 56, "อุปสงค์ HD พุ่งสูง\n& คิวรอฟอกเลือด", "", { fs: 12 })}
            ${N(585, 92, 148, 56, "มาตรการเร่งรัดชั่วคราว\n(ลดมาตรฐาน QA)", "r", { fs: 11.5 })}
            ${link(uid, "M 206 92 L 282 92", "b", { pol: "+", px: 244, py: 76 })}
            ${link(uid, "M 436 92 L 509 92", "r", { pol: "+", px: 472, py: 76 })}
            ${link(uid, "M 585 122 Q 492 178 360 122", "b", { pol: "−", px: 472, py: 158 })}
            ${loopBadge(472, 126, "B", "B", "คุมคิว", { rad: 16 })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${N(555, 240, 168, 56, "คุณภาพการฟอกเลือด\n& ความปลอดภัย", "r", { fs: 11.8 })}
            ${N(330, 240, 162, 56, "ภาวะแทรกซ้อน &\nอัตราตาย (+50%)", "r", { fs: 12 })}
            ${link(uid, "M 585 122 L 566 210", "r", { pol: "−", px: 590, py: 170, delay: true, dx: 575, dy: 150, drot: 12 })}
            ${link(uid, "M 470 240 L 413 240", "r", { pol: "−", px: 441, py: 226 })}
            ${link(uid, "M 290 212 Q 280 156 322 122", "r", { pol: "+", px: 282, py: 172 })}
            ${loopBadge(430, 198, "R", "R", "ล้นระบบ", { rad: 17 })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${N(128, 240, 160, 56, "การลงทุนใน PD\n(ล้างไตทางช่องท้อง)", "e", { fs: 11.5 })}
            ${link(uid, "M 322 120 Q 192 162 140 210", "d", { dashed: true, pol: "−", px: 210, py: 154 })}
            ${link(uid, "M 128 268 Q 280 342 480 318 Q 555 304 555 270", "e", { dashed: true, pol: "+", px: 340, py: 326 })}
            <text x="350" y="352" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.2" font-weight="700" fill="var(--st2-muted)">Adapted from Botwright et al. (2025), BMC Medicine 23:231 · Out-of-Control + Underinvestment</text>
          </g>
        </svg>`;

      case "districtNcdEr":
        return `<svg viewBox="0 0 700 375" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g class="${stepCls(1, st, bl)}">
            ${N(350, 118, 160, 56, "ความแออัดห้องฉุกเฉิน\n(ER Crowding)", "", { fs: 12.2 })}
            ${N(118, 118, 152, 56, "เปิด OT / ขยายเตียง ER\n(ทางแก้ปลายเหตุ)", "b", { fs: 11.6 })}
            ${link(uid, "M 270 100 Q 192 42 126 90", "b", { pol: "+", px: 196, py: 60 })}
            ${link(uid, "M 140 148 Q 204 190 274 144", "b", { pol: "−", px: 206, py: 174 })}
            ${loopBadge(202, 118, "B1", "B", "บรรเทา", { rad: 18 })}
          </g>
          <g class="${stepCls(2, st, bl)}">
            ${N(582, 118, 154, 56, "ปฐมภูมิ & คุม NCD\n(รพ.สต. + อสม.)", "e", { fs: 11.6 })}
            ${link(uid, "M 432 100 Q 508 42 574 90", "e", { pol: "+", px: 504, py: 60 })}
            ${link(uid, "M 560 148 Q 496 190 426 144", "e", { pol: "−", px: 494, py: 174, delay: true, dx: 526, dy: 168, drot: -22 })}
            ${loopBadge(498, 118, "B2", "B", "ต้นเหตุ", { rad: 18 })}
          </g>
          <g class="${stepCls(3, st, bl)}">
            ${N(350, 290, 200, 58, "งบ/เวลาทีมลดลง + ผู้ป่วยเคยชิน\n(Capability Trap & Addiction)", "r", { fs: 11.5 })}
            ${link(uid, "M 118 148 Q 112 288 248 290", "r", { pol: "+", px: 148, py: 256 })}
            ${link(uid, "M 452 290 Q 588 288 582 148", "r", { pol: "−", px: 552, py: 256 })}
            ${loopBadge(350, 224, "R1", "R", "ดูดพลัง", { rad: 19 })}
            <text x="350" y="358" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.2" font-weight="700" fill="var(--st2-exit)">High-Leverage Exit: ปรับกติกาจัดสรรเวลา/งบคุ้มครองทีมปฐมภูมิ (B2) ควบคู่ระบบส่งต่อไร้รอยต่อ</text>
          </g>
        </svg>`;

      case "ostromCommons":
        return `<svg viewBox="0 0 680 310" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <rect x="24" y="24" width="196" height="252" rx="14" fill="var(--st2-r-bg)" stroke="var(--st2-r-bd)" stroke-width="1.5"/>
          <text x="122" y="54" text-anchor="middle" font-family="var(--st2-font-display)" font-size="14" font-weight="800" fill="var(--st2-r)">1. แปรรูปเป็นของเอกชน</text>
          <text x="122" y="76" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10" fill="var(--st2-muted)">PRIVATIZATION</text>
          <circle cx="122" cy="148" r="46" fill="var(--st2-canvas)" stroke="var(--st2-r)" stroke-width="2" stroke-dasharray="5 3"/>
          <line x1="76" y1="148" x2="168" y2="148" stroke="var(--st2-r)" stroke-width="1.5"/>
          <line x1="122" y1="102" x2="122" y2="194" stroke="var(--st2-r)" stroke-width="1.5"/>
          <text x="122" y="226" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" fill="var(--st2-ink-2)">แบ่งรั้วแยกส่วน — เสี่ยง</text>
          <text x="122" y="244" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" fill="var(--st2-ink-2)">เหลื่อมล้ำ &amp; เข้าถึงไม่เป็นธรรม</text>

          <rect x="242" y="24" width="196" height="252" rx="14" fill="var(--st2-b-bg)" stroke="var(--st2-b-bd)" stroke-width="1.5"/>
          <text x="340" y="54" text-anchor="middle" font-family="var(--st2-font-display)" font-size="14" font-weight="800" fill="var(--st2-b)">2. รัฐสั่งการจากส่วนกลาง</text>
          <text x="340" y="76" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10" fill="var(--st2-muted)">TOP-DOWN CONTROL</text>
          <polygon points="340,104 388,184 292,184" fill="var(--st2-canvas)" stroke="var(--st2-b)" stroke-width="2"/>
          <circle cx="340" cy="126" r="10" fill="var(--st2-b)"/>
          <text x="340" y="226" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" fill="var(--st2-ink-2)">ควบคุมเข้มแข็ง — แต่มัก</text>
          <text x="340" y="244" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" fill="var(--st2-ink-2)">ขาดบริบทพื้นที่ &amp; ต้นทุนตรวจสูง</text>

          <rect x="460" y="14" width="198" height="272" rx="16" fill="var(--st2-exit-bg)" stroke="var(--st2-exit)" stroke-width="2.2"/>
          <text x="559" y="48" text-anchor="middle" font-family="var(--st2-font-display)" font-size="14.5" font-weight="800" fill="var(--st2-exit)">3. ชุมชนร่วมกำกับพหุศูนย์</text>
          <text x="559" y="70" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10" font-weight="700" fill="var(--st2-exit)">OSTROM (1990) · DHS/กปท.</text>
          <circle cx="559" cy="148" r="24" fill="var(--st2-exit)" opacity="0.2" stroke="var(--st2-exit)" stroke-width="2"/>
          <circle cx="515" cy="116" r="13" fill="var(--st2-canvas)" stroke="var(--st2-exit)" stroke-width="1.8"/>
          <circle cx="603" cy="116" r="13" fill="var(--st2-canvas)" stroke="var(--st2-exit)" stroke-width="1.8"/>
          <circle cx="515" cy="182" r="13" fill="var(--st2-canvas)" stroke="var(--st2-exit)" stroke-width="1.8"/>
          <circle cx="603" cy="182" r="13" fill="var(--st2-canvas)" stroke="var(--st2-exit)" stroke-width="1.8"/>
          <line x1="526" y1="124" x2="542" y2="136" stroke="var(--st2-exit)" stroke-width="1.6"/>
          <line x1="592" y1="124" x2="576" y2="136" stroke="var(--st2-exit)" stroke-width="1.6"/>
          <line x1="526" y1="174" x2="542" y2="160" stroke="var(--st2-exit)" stroke-width="1.6"/>
          <line x1="592" y1="174" x2="576" y2="160" stroke="var(--st2-exit)" stroke-width="1.6"/>
          <text x="559" y="218" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" font-weight="600" fill="var(--st2-ink)">• ขอบเขต &amp; กติการ่วมชัดเจน</text>
          <text x="559" y="236" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" font-weight="600" fill="var(--st2-ink)">• เห็นข้อมูลใช้ร่วมแบบโปร่งใส</text>
          <text x="559" y="254" text-anchor="middle" font-family="var(--st2-font-body)" font-size="11.5" font-weight="600" fill="var(--st2-ink)">• ปรับบทลงโทษตามระดับ &amp; ยุติธรรม</text>
        </svg>`;

      case "hero":
        return `<svg viewBox="0 0 480 480" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="h-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#1d4ed8" stop-opacity="0.10"/>
              <stop offset="60%" stop-color="#6d28d9" stop-opacity="0.04"/>
              <stop offset="100%" stop-color="#1d4ed8" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <circle cx="240" cy="240" r="220" fill="url(#h-glow)"/>
          <!-- Faint orbital grid -->
          <circle cx="240" cy="240" r="188" fill="none" stroke="var(--st2-border)" stroke-width="1" stroke-dasharray="4 6"/>
          <circle cx="240" cy="240" r="132" fill="none" stroke="var(--st2-border-strong)" stroke-width="1.2"/>
          <!-- Infinity figure-8 dynamic archetype ribbon -->
          <path d="M 105 240 C 105 152, 200 152, 240 240 C 280 328, 375 328, 375 240 C 375 152, 280 152, 240 240 C 200 328, 105 328, 105 240 Z"
                fill="none" stroke="var(--st2-b)" stroke-width="11" stroke-linecap="round" opacity="0.16"/>
          <path d="M 105 240 C 105 152, 200 152, 240 240 C 280 328, 375 328, 375 240"
                fill="none" stroke="var(--st2-r)" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M 375 240 C 375 152, 280 152, 240 240 C 200 328, 105 328, 105 240"
                fill="none" stroke="var(--st2-b)" stroke-width="4.5" stroke-linecap="round"/>
          <!-- Vertical balancing arc -->
          <ellipse cx="240" cy="240" rx="68" ry="158" fill="none" stroke="var(--st2-exit)" stroke-width="2.5" stroke-dasharray="7 5" opacity="0.8"/>
          <!-- Center nexus -->
          <circle cx="240" cy="240" r="30" fill="var(--st2-canvas)" stroke="var(--st2-ink)" stroke-width="2.5"/>
          <text x="240" y="236" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="11" font-weight="800" fill="var(--st2-ink)">R + B</text>
          <text x="240" y="252" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="9" font-weight="700" fill="var(--st2-muted)">11 MAPS</text>
          <!-- Satellite badges -->
          <g transform="translate(152,240)"><circle r="24" fill="var(--st2-r-bg)" stroke="var(--st2-r)" stroke-width="2"/><text y="5" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="13" font-weight="800" fill="var(--st2-r)">↻ R</text></g>
          <g transform="translate(328,240)"><circle r="24" fill="var(--st2-b-bg)" stroke="var(--st2-b)" stroke-width="2"/><text y="5" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="13" font-weight="800" fill="var(--st2-b)">⟲ B</text></g>
          <g transform="translate(240,82)"><circle r="20" fill="var(--st2-exit-bg)" stroke="var(--st2-exit)" stroke-width="2"/><text y="4" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" font-weight="800" fill="var(--st2-exit)">LP</text></g>
          <g transform="translate(240,398)"><rect x="-18" y="-14" width="36" height="28" rx="8" fill="var(--st2-delay-bg)" stroke="var(--st2-delay)" stroke-width="2"/><text y="5" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="13" font-weight="800" fill="var(--st2-delay)">||</text></g>
          <!-- Subtle polarity pills -->
          <circle cx="152" cy="176" r="10" fill="var(--st2-canvas)" stroke="var(--st2-b)" stroke-width="1.5"/><text x="152" y="180" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="12" font-weight="800" fill="var(--st2-b)">+</text>
          <circle cx="328" cy="304" r="10" fill="var(--st2-canvas)" stroke="var(--st2-r)" stroke-width="1.5"/><text x="328" y="308" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="12" font-weight="800" fill="var(--st2-r)">−</text>
          <text x="240" y="454" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10" font-weight="700" fill="var(--st2-muted)" letter-spacing="1.4">FROM STORY → STRUCTURE → LEVERAGE</text>
        </svg>`;

      case "icebergLeverage":
        return `<svg viewBox="0 0 640 420" xmlns="http://www.w3.org/2000/svg">
          <!-- Waterline -->
          <rect x="0" y="112" width="640" height="308" fill="var(--st2-b-bg)" opacity="0.55"/>
          <line x1="0" y1="112" x2="640" y2="112" stroke="var(--st2-b)" stroke-width="2" stroke-dasharray="8 5"/>
          <!-- Iceberg silhouette -->
          <polygon points="168,26 232,112 104,112" fill="var(--st2-canvas)" stroke="var(--st2-b)" stroke-width="2.2"/>
          <polygon points="104,112 232,112 262,196 74,196" fill="var(--st2-b-bg)" stroke="var(--st2-b)" stroke-width="2"/>
          <polygon points="74,196 262,196 286,296 50,296" fill="var(--st2-vio-bg)" stroke="var(--st2-vio)" stroke-width="2"/>
          <polygon points="50,296 286,296 218,396 118,396" fill="var(--st2-exit-bg)" stroke="var(--st2-exit)" stroke-width="2.4"/>
          <!-- Layer Labels Inside Iceberg -->
          <text x="168" y="88" text-anchor="middle" font-family="var(--st2-font-display)" font-size="13" font-weight="800" fill="var(--st2-ink)">เหตุการณ์</text>
          <text x="168" y="150" text-anchor="middle" font-family="var(--st2-font-display)" font-size="13.5" font-weight="800" fill="var(--st2-b)">รูปแบบแนวโน้ม</text>
          <text x="168" y="170" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" fill="var(--st2-muted)">BOT Graphs</text>
          <text x="168" y="242" text-anchor="middle" font-family="var(--st2-font-display)" font-size="14" font-weight="800" fill="var(--st2-vio)">โครงสร้างระบบ</text>
          <text x="168" y="262" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" fill="var(--st2-muted)">CLD &amp; 11 Archetypes</text>
          <text x="168" y="340" text-anchor="middle" font-family="var(--st2-font-display)" font-size="14" font-weight="800" fill="var(--st2-exit)">กรอบความคิด</text>
          <text x="168" y="360" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" fill="var(--st2-exit)">Mental Models</text>
          <!-- Right-side Meadows 4-Tier Mapping -->
          <g transform="translate(308,36)">
            <rect width="310" height="64" rx="10" fill="var(--st2-canvas)" stroke="var(--st2-border-strong)" stroke-width="1.5"/>
            <text x="14" y="22" font-family="var(--st2-font-mono)" font-size="10.5" font-weight="800" fill="var(--st2-muted)">12–10 · PARAMETERS (คานงัดต่ำสุด)</text>
            <text x="14" y="42" font-family="var(--st2-font-body)" font-size="12.5" fill="var(--st2-ink)">งบประมาณ · จำนวนเตียง · ค่าปรับ · สต็อกยา</text>
            <text x="14" y="57" font-family="var(--st2-font-body)" font-size="10.5" fill="var(--st2-muted)">แก้ไวแต่มักถูกวงจรเดิมดูดกลับ (React)</text>
          </g>
          <g transform="translate(308,122)">
            <rect width="310" height="66" rx="10" fill="var(--st2-canvas)" stroke="var(--st2-b)" stroke-width="1.6"/>
            <text x="14" y="22" font-family="var(--st2-font-mono)" font-size="10.5" font-weight="800" fill="var(--st2-b)">9–7 · FEEDBACKS &amp; DELAYS</text>
            <text x="14" y="42" font-family="var(--st2-font-body)" font-size="12.5" fill="var(--st2-ink)">ลดเวลาล่าช้า · เสริมวงจร B · เบรกวงจร R</text>
            <text x="14" y="57" font-family="var(--st2-font-body)" font-size="10.5" fill="var(--st2-muted)">เห็นล่วงหน้าและปรับตัวทันเวลา (Anticipate)</text>
          </g>
          <g transform="translate(308,210)">
            <rect width="310" height="78" rx="10" fill="var(--st2-canvas)" stroke="var(--st2-vio)" stroke-width="1.8"/>
            <text x="14" y="22" font-family="var(--st2-font-mono)" font-size="10.5" font-weight="800" fill="var(--st2-vio)">6–4 · DESIGN (INFO · RULES · POWER)</text>
            <text x="14" y="42" font-family="var(--st2-font-body)" font-size="12.5" fill="var(--st2-ink)">การไหลของข้อมูล · กติกาการจ่ายเงิน/KPI</text>
            <text x="14" y="58" font-family="var(--st2-font-body)" font-size="12.5" fill="var(--st2-ink)">อำนาจปรับโครงสร้างเอง (Self-organization)</text>
            <text x="14" y="72" font-family="var(--st2-font-body)" font-size="10.5" fill="var(--st2-muted)">ออกแบบระบบใหม่ (Redesign)</text>
          </g>
          <g transform="translate(308,308)">
            <rect width="310" height="84" rx="10" fill="var(--st2-exit-bg)" stroke="var(--st2-exit)" stroke-width="2.2"/>
            <text x="14" y="23" font-family="var(--st2-font-mono)" font-size="10.5" font-weight="800" fill="var(--st2-exit)">3–1 · INTENT (คานงัดสูงสุด!)</text>
            <text x="14" y="44" font-family="var(--st2-font-body)" font-size="13" font-weight="700" fill="var(--st2-ink)">3. เป้าหมายระบบ (Goals)</text>
            <text x="14" y="61" font-family="var(--st2-font-body)" font-size="13" font-weight="700" fill="var(--st2-ink)">2. กระบวนทัศน์ (Paradigm) · 1. ก้าวข้ามกรอบ</text>
            <text x="14" y="76" font-family="var(--st2-font-body)" font-size="10.5" fill="var(--st2-exit)">เปลี่ยนทั้งระบบอย่างยั่งยืน (Transform)</text>
          </g>
          <line x1="232" y1="68" x2="306" y2="68" stroke="var(--st2-border-strong)" stroke-width="1.5"/>
          <line x1="248" y1="154" x2="306" y2="154" stroke="var(--st2-b)" stroke-width="1.5"/>
          <line x1="274" y1="248" x2="306" y2="248" stroke="var(--st2-vio)" stroke-width="1.6"/>
          <line x1="256" y1="348" x2="306" y2="348" stroke="var(--st2-exit)" stroke-width="2"/>
          <!-- Lever Power Arrow -->
          <text x="20" y="34" font-family="var(--st2-font-mono)" font-size="9.5" font-weight="700" fill="var(--st2-muted)">ต่ำ</text>
          <line x1="20" y1="42" x2="20" y2="378" stroke="var(--st2-exit)" stroke-width="2.5"/>
          <polygon points="14,376 26,376 20,390" fill="var(--st2-exit)"/>
          <text x="20" y="408" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="9.5" font-weight="800" fill="var(--st2-exit)">สูง</text>
        </svg>`;

      case "icebergBridge":
        return `<svg viewBox="0 0 680 300" xmlns="http://www.w3.org/2000/svg">${defs(uid)}
          <g transform="translate(20,55)">
            <rect width="142" height="190" rx="14" fill="var(--st2-surface)" stroke="var(--st2-border-strong)" stroke-width="1.6"/>
            <text x="71" y="34" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="11" font-weight="800" fill="var(--st2-muted)">STEP 1</text>
            <text x="71" y="72" text-anchor="middle" font-family="var(--st2-font-display)" font-size="18" font-weight="800" fill="var(--st2-ink)">เรื่องเล่า &amp;</text>
            <text x="71" y="96" text-anchor="middle" font-family="var(--st2-font-display)" font-size="18" font-weight="800" fill="var(--st2-ink)">เหตุการณ์</text>
            <text x="71" y="132" text-anchor="middle" font-family="var(--st2-font-body)" font-size="12" fill="var(--st2-muted)">อาการหน้างาน</text>
            <text x="71" y="150" text-anchor="middle" font-family="var(--st2-font-body)" font-size="12" fill="var(--st2-muted)">"เกิดอะไรขึ้น?"</text>
          </g>
          ${link(uid, "M 164 150 L 188 150", "b")}
          <g transform="translate(192,55)">
            <rect width="142" height="190" rx="14" fill="var(--st2-b-bg)" stroke="var(--st2-b)" stroke-width="1.8"/>
            <text x="71" y="34" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="11" font-weight="800" fill="var(--st2-b)">STEP 2</text>
            <text x="71" y="72" text-anchor="middle" font-family="var(--st2-font-display)" font-size="18" font-weight="800" fill="var(--st2-ink)">กราฟ BOT</text>
            <path d="M 26 122 Q 52 86 74 114 T 118 100" fill="none" stroke="var(--st2-b)" stroke-width="2.8"/>
            <line x1="22" y1="132" x2="120" y2="132" stroke="var(--st2-muted)" stroke-width="1.2"/>
            <text x="71" y="160" text-anchor="middle" font-family="var(--st2-font-body)" font-size="12" fill="var(--st2-ink-2)">"ซ้ำแบบไหนตามเวลา?"</text>
          </g>
          ${link(uid, "M 336 150 L 360 150", "v")}
          <g transform="translate(364,55)">
            <rect width="142" height="190" rx="14" fill="var(--st2-vio-bg)" stroke="var(--st2-vio)" stroke-width="2.2"/>
            <text x="71" y="34" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="11" font-weight="800" fill="var(--st2-vio)">STEP 3 · ST2</text>
            <text x="71" y="72" text-anchor="middle" font-family="var(--st2-font-display)" font-size="17" font-weight="800" fill="var(--st2-ink)">CLD &amp;</text>
            <text x="71" y="95" text-anchor="middle" font-family="var(--st2-font-display)" font-size="17" font-weight="800" fill="var(--st2-vio)">Archetypes</text>
            <circle cx="52" cy="128" r="14" fill="none" stroke="var(--st2-r)" stroke-width="2"/>
            <circle cx="88" cy="128" r="14" fill="none" stroke="var(--st2-b)" stroke-width="2"/>
            <text x="71" y="162" text-anchor="middle" font-family="var(--st2-font-body)" font-size="12" fill="var(--st2-ink-2)">"โครงสร้างใดขับเคลื่อน?"</text>
          </g>
          ${link(uid, "M 508 150 L 532 150", "e")}
          <g transform="translate(536,55)">
            <rect width="128" height="190" rx="14" fill="var(--st2-exit-bg)" stroke="var(--st2-exit)" stroke-width="2"/>
            <text x="64" y="34" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="11" font-weight="800" fill="var(--st2-exit)">STEP 4</text>
            <text x="64" y="72" text-anchor="middle" font-family="var(--st2-font-display)" font-size="17" font-weight="800" fill="var(--st2-ink)">จุดคานงัด</text>
            <text x="64" y="95" text-anchor="middle" font-family="var(--st2-font-display)" font-size="16" font-weight="800" fill="var(--st2-exit)">&amp; Form 3A</text>
            <text x="64" y="132" text-anchor="middle" font-family="var(--st2-font-body)" font-size="12" fill="var(--st2-ink-2)">Mental Models</text>
            <text x="64" y="150" text-anchor="middle" font-family="var(--st2-font-body)" font-size="12" fill="var(--st2-ink-2)">&amp; Redesign</text>
          </g>
          <text x="340" y="280" text-anchor="middle" font-family="var(--st2-font-mono)" font-size="10.5" font-weight="700" fill="var(--st2-muted)">ST1 (25 พ.ย. 69): Foundations &amp; Warped Juggle  →  ST2 (22 ธ.ค. 69): From Story to Structure (Kim &amp; Anderson, 1998)</text>
        </svg>`;

      default:
        return "";
    }
  }

  // =========================================================================
  // BEHAVIOR-OVER-TIME (BOT) MINI-SVG GRAPHS
  // =========================================================================
  function renderBOT(kind) {
    const ax = `<line x1="28" y1="82" x2="288" y2="82" stroke="var(--st2-border-strong)" stroke-width="1.3"/>
      <line x1="28" y1="12" x2="28" y2="82" stroke="var(--st2-border-strong)" stroke-width="1.3"/>
      <text x="288" y="94" text-anchor="end" font-family="var(--st2-font-mono)" font-size="8.5" fill="var(--st2-muted)">เวลา (Time) →</text>`;
    const maps = {
      limitsToGrowth: `
        <path d="M 32 76 Q 112 72 150 38 T 280 22" fill="none" stroke="var(--st2-b)" stroke-width="2.6"/>
        <line x1="28" y1="20" x2="284" y2="20" stroke="var(--st2-delay)" stroke-width="1.3" stroke-dasharray="4 3"/>
        <text x="282" y="16" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-delay)">เพดานขีดจำกัด</text>
        <text x="195" y="45" font-size="9" font-weight="700" fill="var(--st2-b)">โตไว → ชะลอ/นิ่ง</text>`,
      growthUnderinvestment: `
        <path d="M 32 72 Q 95 58 130 34 Q 165 24 195 44 T 280 58" fill="none" stroke="var(--st2-r)" stroke-width="2.5"/>
        <path d="M 32 22 L 150 22 Q 200 28 280 50" fill="none" stroke="var(--st2-delay)" stroke-width="2" stroke-dasharray="5 3"/>
        <text x="278" y="34" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-delay)">มาตรฐานกร่อนลง</text>
        <text x="278" y="74" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-r)">ผลงานตกต่ำเรื้อรัง</text>`,
      attractivenessPrinciple: `
        <path d="M 32 74 Q 90 68 132 30 Q 158 22 184 36 Q 212 20 236 38 Q 258 26 280 36" fill="none" stroke="var(--st2-v, var(--st2-vio))" stroke-width="2.5"/>
        <line x1="28" y1="22" x2="284" y2="22" stroke="var(--st2-b)" stroke-width="1.2" stroke-dasharray="3 3"/>
        <text x="280" y="16" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-b)">สลับกันแตะข้อจำกัด #1, #2</text>`,
      fixesThatFail: `
        <path d="M 32 54 Q 62 34 86 58 Q 112 72 134 40 Q 156 26 180 54 Q 204 20 232 48 Q 256 14 282 28" fill="none" stroke="var(--st2-r)" stroke-width="2.5"/>
        <text x="38" y="24" font-size="8.5" font-weight="700" fill="var(--st2-b)">ลงชั่วคราว</text>
        <text x="278" y="16" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-r)">กลับมาหนักกว่าเดิม ↑</text>`,
      shiftingTheBurden: `
        <path d="M 32 58 Q 70 40 100 58 T 180 56 T 280 52" fill="none" stroke="var(--st2-b)" stroke-width="2.2"/>
        <path d="M 32 36 Q 130 40 205 60 T 280 76" fill="none" stroke="var(--st2-r)" stroke-width="2.5" stroke-dasharray="5 3"/>
        <text x="280" y="45" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-b)">อาการดูสงบชั่วคราว</text>
        <text x="280" y="72" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-r)">ศักยภาพแก้เองดิ่งลง ↓</text>`,
      erodingGoals: `
        <path d="M 32 22 L 88 22 L 150 38 L 210 52 L 280 62" fill="none" stroke="var(--st2-delay)" stroke-width="2.4" stroke-dasharray="5 3"/>
        <path d="M 32 62 L 120 62 L 200 66 L 280 68" fill="none" stroke="var(--st2-b)" stroke-width="2.3"/>
        <text x="278" y="46" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-delay)">เป้าหมายไหลลง ↓</text>
        <text x="278" y="78" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-b)">ผลงานจริงไม่ดีขึ้น</text>`,
      capabilityTrap: `
        <path d="M 32 34 Q 70 28 96 42 Q 160 66 280 76" fill="none" stroke="var(--st2-r)" stroke-width="2.4"/>
        <path d="M 32 34 Q 74 52 108 46 Q 170 22 280 14" fill="none" stroke="var(--st2-exit)" stroke-width="2.6"/>
        <text x="278" y="34" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-exit)">Work Smarter (แย่ก่อนดี!)</text>
        <text x="278" y="61" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-r)">Work Harder (ดิ่งถาวร)</text>`,
      escalation: `
        <path d="M 32 68 Q 92 60 156 40 T 280 14" fill="none" stroke="var(--st2-r)" stroke-width="2.5"/>
        <path d="M 32 76 Q 92 68 156 48 T 280 22" fill="none" stroke="var(--st2-b)" stroke-width="2.3" stroke-dasharray="4 3"/>
        <text x="150" y="24" text-anchor="middle" font-size="8.8" font-weight="700" fill="var(--st2-r)">A และ B เร่งโต้ตอบกันพุ่งขึ้นไม่หยุด</text>`,
      successToSuccessful: `
        <path d="M 32 48 Q 130 40 280 14" fill="none" stroke="var(--st2-exit)" stroke-width="2.5"/>
        <path d="M 32 52 Q 130 62 280 78" fill="none" stroke="var(--st2-r)" stroke-width="2.5"/>
        <text x="278" y="28" text-anchor="end" font-size="8.8" font-weight="700" fill="var(--st2-exit)">ผู้ชนะ (A) โตเร่ง</text>
        <text x="278" y="72" text-anchor="end" font-size="8.8" font-weight="700" fill="var(--st2-r)">ผู้แพ้ (B) ฝ่อลง</text>`,
      tragedyOfCommons: `
        <path d="M 32 72 Q 120 48 188 18 Q 222 14 246 42 Q 264 68 282 78" fill="none" stroke="var(--st2-r)" stroke-width="2.5"/>
        <path d="M 32 22 L 155 24 Q 205 32 232 58 Q 252 74 282 80" fill="none" stroke="var(--st2-b)" stroke-width="2" stroke-dasharray="4 3"/>
        <text x="115" y="34" font-size="8.5" font-weight="700" fill="var(--st2-r)">ผลรวมพุ่ง</text>
        <text x="278" y="34" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-b)">ทรัพยากรล่มสลาย ↓</text>`,
      accidentalAdversaries: `
        <path d="M 32 34 Q 84 26 116 48 Q 160 66 280 74" fill="none" stroke="var(--st2-r)" stroke-width="2.4"/>
        <path d="M 32 42 Q 84 36 116 54 Q 160 70 280 78" fill="none" stroke="var(--st2-b)" stroke-width="2.2" stroke-dasharray="4 3"/>
        <text x="278" y="28" text-anchor="end" font-size="8.5" font-weight="700" fill="var(--st2-r)">จากร่วมมือ → ขัดแย้ง &amp; ตกคู่</text>`
    };
    return `<svg viewBox="0 0 300 100" xmlns="http://www.w3.org/2000/svg">${ax}${maps[kind] || ""}</svg>`;
  }

  root.RACM_ST2_SVG = {
    renderCLD,
    renderBOT,
    LOOP_CHECKS
  };
})(typeof window !== "undefined" ? window : globalThis);
