/* ==========================================================================
   RACM 303 (2569) — Five-Stage Research Pathway, Study Design Decision Tree,
   13-Formula + Pilot/Qualitative Sample Size Studio & Statistical Analysis Hub
   Integrates: V2 Five-Stage Pathway · Kaewkungwal (2023a–g) · EP4/EP7/EP8 · RAGE 301 · Form 4A
   ========================================================================== */
(function () {
  "use strict";

  var Z_ALPHA_TWO = { "0.10": 1.6449, "0.05": 1.96, "0.01": 2.5758 };
  var Z_ALPHA_ONE = { "0.10": 1.2816, "0.05": 1.6449, "0.025": 1.96, "0.01": 2.3263 };
  var Z_POWER = { "0.80": 0.84162123, "0.85": 1.0364, "0.90": 1.2816, "0.95": 1.6449 };

  var FIGURES = {
    pathway: {
      src: "assets/images/survey_design/research_pathway_five_stages.png?v=20261203hd1",
      title: "ภาพที่ 1 เส้นทางการวิจัยห้าขั้นและการตรวจย้อนกลับ (Five-Stage Research Pathway & Alignment Check)",
      caption:
        "วิธีอ่าน: แต่ละขั้นมีคำถามหลักหนึ่งข้อ เครื่องมือช่วยคิดสามอย่าง และผลผลิตหนึ่งชิ้นที่ส่งต่อให้ขั้นถัดไป เส้นประด้านล่างเตือนให้ตรวจย้อนจากผลการวิเคราะห์กลับไปถึงปัญหาตั้งต้นทุกครั้ง (Alignment Check)"
    },
    designTree: {
      src: "assets/images/survey_design/study_design_sample_size_tree.png?v=20261203hd1",
      title: "ภาพที่ 2 แผนผังตัดสินใจจากวัตถุประสงค์หลักสู่รูปแบบการศึกษาและสิ่งที่ต้องใส่ในสูตรขนาดตัวอย่าง",
      caption:
        "วิธีอ่าน: เริ่มจากกล่องบนสุด (คำถามที่ 1 วัตถุประสงค์หลัก) ตอบคำถามทีละข้อ (คำถามที่ 1–4 เลือกรูปแบบการศึกษา · คำถามที่ 5–6 เลือกสูตรและปรับขนาดตัวอย่าง) กิ่งกลางดัดแปลงจาก Grimes & Schulz (2002)"
    },
    analysisTree: {
      src: "assets/images/survey_design/analysis_decision_tree.png?v=20261203hd1",
      title: "ภาพที่ 3 แผนผังเลือกสถิติตามชนิดตัวแปรผลลัพธ์ (Y) ลักษณะกลุ่ม และการกระจายข้อมูล พร้อมคำสั่ง Stata",
      caption:
        "วิธีอ่าน: เริ่มจากชนิดของตัวแปรผลลัพธ์หลัก (Y) ถามว่าเปรียบเทียบกี่กลุ่ม อิสระหรือจับคู่ และแจกแจงปกติหรือไม่ กล่องปลายทางแสดงชื่อสถิติและคำสั่ง Stata (ดัดแปลงจาก Kaewkungwal, 2023a, 2023g)"
    }
  };

  var FIGURE_GALLERY = [
    { src: FIGURES.pathway.src, caption: FIGURES.pathway.title + " — " + FIGURES.pathway.caption },
    { src: FIGURES.designTree.src, caption: FIGURES.designTree.title + " — " + FIGURES.designTree.caption },
    { src: FIGURES.analysisTree.src, caption: FIGURES.analysisTree.title + " — " + FIGURES.analysisTree.caption }
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function openDiagramZoom(figKey, customLightboxFn) {
    var f = FIGURES[figKey] || FIGURES.pathway;
    var cap = f.title + " — " + f.caption;
    if (typeof customLightboxFn === "function") {
      customLightboxFn(f.src, cap, FIGURE_GALLERY);
      return;
    }
    var lb = document.getElementById("imageLightbox");
    var img = document.getElementById("lightboxImg");
    var lbCap = document.getElementById("lightboxCaption");
    if (lb && img) {
      img.src = f.src;
      img.style.transform = "none";
      if (lbCap) lbCap.textContent = cap;
      lb.hidden = false;
    } else {
      window.open(f.src, "_blank", "noopener");
    }
  }

  function renderFigureCardHtml(figKey) {
    var f = FIGURES[figKey] || FIGURES.pathway;
    return (
      '<div class="ep-hsd-fig-card">' +
        '<div class="ep-hsd-fig-head">' +
          '<span class="ep-hsd-fig-title">🖼️ ' + esc(f.title) + '</span>' +
          '<button type="button" class="btn sm teal" data-zoom-fig="' + esc(figKey) + '">🔍 คลิกขยายแผนผังเต็มจอ (Zoom)</button>' +
        '</div>' +
        '<div class="ep-hsd-fig-frame" data-zoom-fig="' + esc(figKey) + '" title="คลิกเพื่อขยายภาพเต็มจอ">' +
          '<img src="' + esc(f.src) + '" alt="' + esc(f.title) + '" loading="lazy">' +
        '</div>' +
        '<div class="ep-hsd-fig-caption">' + esc(f.caption) + '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
     ALL 17 PATHWAYS (Covering Formulas 1–13 + Pilot Rule of 12 + Qualitative)
     ========================================================================== */
  var PATHWAYS = {
    desc_prop: {
      id: "desc_prop",
      code: "สูตรที่ 1 · PATH 1A",
      formulaNum: "สูตรที่ 1",
      group: "desc",
      q1Obj: "describe",
      gate1: "obs",
      gate2: "desc_cs",
      gate3: "cat",
      varBadge: "🏷️ สัดส่วนเดียว (p)",
      shortTitle: "ภาคตัดขวางเชิงพรรณนา · สัดส่วนเดียว (Single Proportion)",
      studyDesign: "Descriptive Cross-sectional Survey (การสำรวจภาคตัดขวางเชิงพรรณนา)",
      statGoal: "Precision / Estimation (ความแม่นยำที่ยอมรับได้ ±d — ไม่ใช้ Power)",
      outcomeScale: "Binary / Categorical (เช่น ความชุกโรคความดันโลหิตสูง p)",
      effectMeasure: "สัดส่วน / ความชุก ร้อยละ พร้อม 95% CI",
      statTest: "Stata: tab X, prop X · SPSS: Frequencies / Explore (95% CI)",
      formulaText: "n = [ Z²_(1−α/2) × p(1 − p) ] / d²",
      whyLeadHere:
        "เมื่อวัตถุประสงค์หลักคือบรรยายหรือประมาณค่าสัดส่วน/ความชุกในประชากร 1 กลุ่ม (ไม่เปรียบเทียบกลุ่ม) ขนาดตัวอย่างถูกกำหนดด้วยความแม่นยำที่ยอมรับได้ (d) และความชุกคาดการณ์ (p) จากการสำรวจก่อนหน้า (Charan & Biswas, 2013)",
      pitfall:
        "ข้อควรระวังสำคัญ: d เป็นความคลาดเคลื่อนสัมบูรณ์ (Absolute precision) หากโรคมีความชุกต่ำมาก เช่น p = 2% (0.02) ห้ามใช้ d = ±5% (0.05) เพราะกว้างกว่าค่าที่ต้องการวัด! ต้องเลือก d ให้เล็กกว่า p หรือสลับไปใช้ความคลาดเคลื่อนสัมพัทธ์ (Relative precision เช่น 20% ของ p = 0.004) (Kaewkungwal, 2023b)",
      links: [
        { sec: "ep7", label: "🎬 EP7: Health Survey" },
        { sec: "rage301-3", label: "🎬 R301-3: Estimation & 95% CI" }
      ],
      defaults: { alpha: "0.05", sided: "two", p: 0.25, precMode: "abs", d: 0.05, relEps: 20, useFpc: false, popN: 2000, deff: 1.38, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    desc_mean: {
      id: "desc_mean",
      code: "สูตรที่ 2 · PATH 1B",
      formulaNum: "สูตรที่ 2",
      group: "desc",
      q1Obj: "describe",
      gate1: "obs",
      gate2: "desc_cs",
      gate3: "cont",
      varBadge: "📏 ค่าเฉลี่ยเดียว (μ)",
      shortTitle: "ภาคตัดขวางเชิงพรรณนา · ค่าเฉลี่ยเดียว (Single Mean)",
      studyDesign: "Descriptive Cross-sectional Survey (ประมาณค่าเฉลี่ยตัวแปรต่อเนื่อง)",
      statGoal: "Precision / Estimation (ความแม่นยำของค่าเฉลี่ย ±d — ไม่ใช้ Power)",
      outcomeScale: "Continuous (เช่น SBP mmHg, HbA1c %, คะแนนความรู้)",
      effectMeasure: "Mean (SD) พร้อม 95% CI (หรือ Median [IQR] / Geometric mean หากเบ้มาก)",
      statTest: "Stata: sum Y, detail · mean Y · SPSS: Descriptives → Explore",
      formulaText: "n = [ Z²_(1−α/2) × σ² ] / d²",
      whyLeadHere:
        "เมื่อต้องการประมาณค่าเฉลี่ยของตัวแปรต่อเนื่องในประชากร ขนาดตัวอย่างขึ้นกับส่วนเบี่ยงเบนมาตรฐาน (σ) จากงานก่อนหน้าหรือ Pilot study และความคลาดเคลื่อนที่ยอมรับได้ (±d) ในหน่วยเดียวกับตัวแปร",
      pitfall:
        "หน่วยของ σ และ d ต้องตรงกันเสมอ (เช่น SBP มี SD = 15 mmHg ยอมให้คลาดเคลื่อน ±2 mmHg → ได้ n = 217 คน) และต้องตรวจการกระจายข้อมูลก่อนรายงานเสมอ",
      links: [
        { sec: "ep7", label: "🎬 EP7: Health Survey" },
        { sec: "rage301-2", label: "🎬 R301-2: Mean & SD" }
      ],
      defaults: { alpha: "0.05", sided: "two", sigma: 15, dMean: 2, useFpc: false, popN: 2000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    rct_prop: {
      id: "rct_prop",
      code: "สูตรที่ 3 · PATH 2A",
      formulaNum: "สูตรที่ 3",
      group: "exp",
      q1Obj: "compare",
      gate1: "exp",
      gate2: "rct_ind",
      gate3: "cat",
      varBadge: "🏷️ สัดส่วน 2 กลุ่ม (RCT)",
      shortTitle: "Individual RCT (Superiority) · สัดส่วนสองกลุ่ม (Two Proportions)",
      studyDesign: "Individual Randomised Controlled Trial (RCT สุ่มรายบุคคล แบบเหนือกว่า)",
      statGoal: "Statistical Power (ทดสอบสมมติฐานผลของการรักษา/โปรแกรม)",
      outcomeScale: "Binary Outcome (สัดส่วนเกิดผลลัพธ์ p₁ vs p₂ · แบ่งกลุ่ม 1 : r)",
      effectMeasure: "Relative Risk (RR) / Risk Difference (ARR) & NNT พร้อม 95% CI",
      statTest: "Chi-square · Modified Poisson: poisson Y X, irr vce(robust) (รายงาน RR)",
      formulaText: "n₁ = [ Z_(1−α/2)√((1 + 1/r)·p̄(1−p̄)) + Z_(1−β)√(p₁(1−p₁) + p₂(1−p₂)/r) ]² / (p₁ − p₂)²",
      whyLeadHere:
        "ผู้วิจัยกำหนดการรักษาหรือมาตรการที่ศึกษาและสุ่มรายบุคคลเข้ากลุ่ม เพื่อพิสูจน์ว่าอัตราเกิดผลลัพธ์ต่างกันอย่างมีความหมายทางคลินิก (เช่น โปรแกรมเลิกบุหรี่ คาดเลิกได้ 20% เทียบกลุ่มควบคุม 10% สุ่ม 1:1 → ต้องใช้ 199 คนต่อกลุ่ม; Wang & Ji, 2020)",
      pitfall:
        "ห้ามตั้งผลต่าง |p₁ − p₂| ใหญ่เกินจริงเพื่อให้ได้ขนาดตัวอย่างเล็ก เพราะจะทำให้ตรวจไม่พบผลต่างที่มีความหมายทางคลินิก (MCID) และต้องวิเคราะห์แบบ Intention-to-Treat (ITT) ตาม CONSORT 2025",
      links: [
        { sec: "ep8", label: "🎬 EP8: Experimental & RCT" },
        { sec: "ep9", label: "🎬 EP9: EBM & NNT" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.20, p2: 0.10, ratio: 1, useFpc: false, popN: 2000, deff: 1.0, clusterM: 20, icc: 0.05, dropoutPct: 15 }
    },

    rct_mean: {
      id: "rct_mean",
      code: "สูตรที่ 4 · PATH 2B",
      formulaNum: "สูตรที่ 4",
      group: "exp",
      q1Obj: "compare",
      gate1: "exp",
      gate2: "rct_ind",
      gate3: "cont",
      varBadge: "📏 ค่าเฉลี่ย 2 กลุ่ม (RCT)",
      shortTitle: "Individual RCT (Superiority) · ค่าเฉลี่ยสองกลุ่ม (Two Means)",
      studyDesign: "Individual Randomised Controlled Trial (RCT รายบุคคล · ผลลัพธ์ต่อเนื่อง)",
      statGoal: "Statistical Power (ตรวจจับผลต่างค่าเฉลี่ย Δ = MCID)",
      outcomeScale: "Continuous Outcome (เช่น HbA1c %, SBP mmHg)",
      effectMeasure: "Mean Difference (β หรือ Δ) พร้อม 95% CI",
      statTest: "Stata: ttest Y, by(X) · regress Y X baseline · SPSS: Independent T-Test / ANCOVA",
      formulaText: "n_ต่อกลุ่ม = [ 2σ² (Z_(1−α/2) + Z_(1−β))² ] / Δ²   (กรณีแบ่งไม่เท่ากันใช้ σ₁² + σ₂²/r)",
      whyLeadHere:
        "เมื่อ RCT วัดผลลัพธ์ต่อเนื่อง เช่น ดูแลผู้ป่วยเบาหวาน ต้องการตรวจจับผลต่าง HbA1c Δ = 0.5% (MCID) โดยมี SD = 1.0% จะได้ 63 คนต่อกลุ่ม (โปรแกรมที่ใช้ t-distribution เช่น G*Power ได้ 64 คนต่อกลุ่ม ถือว่าถูกทั้งคู่) เมื่อเผื่อสูญหาย 15% = 63 / 0.85 = 75 คนต่อกลุ่ม (Julious, 2004; Faul et al., 2007)",
      pitfall:
        "ไม่ควรแปลงตัวแปรต่อเนื่อง (เช่น HbA1c) ให้เป็นตัวแปรกลุ่ม (คุมได้/ไม่ได้) โดยไม่จำเป็น เพราะจะเสียข้อมูลและสูญเสีย Statistical Power อย่างมาก",
      links: [
        { sec: "ep8", label: "🎬 EP8: RCT & Blinding" },
        { sec: "rage301-4", label: "🎬 R301-4: Power & Sample Size" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", mu1: 7.0, mu2: 7.5, sd1: 1.0, sd2: 1.0, ratio: 1, useFpc: false, popN: 2000, deff: 1.0, clusterM: 20, icc: 0.05, dropoutPct: 15 }
    },

    rct_noninf: {
      id: "rct_noninf",
      code: "สูตรที่ 5 · PATH 2C",
      formulaNum: "สูตรที่ 5",
      group: "exp",
      q1Obj: "compare",
      gate1: "exp",
      gate2: "rct_noninf",
      gate3: "cat",
      varBadge: "🛡️ ไม่ด้อยกว่า (Margin δ)",
      shortTitle: "Non-inferiority RCT · ทดสอบความไม่ด้อยกว่า (ผลลัพธ์ใช่/ไม่ใช่)",
      studyDesign: "Non-inferiority Randomised Controlled Trial (RCT แบบไม่ด้อยกว่า)",
      statGoal: "One-sided Power (พิสูจน์ว่าวิธีใหม่ซึ่งสะดวก/ประหยัดกว่า ไม่ด้อยกว่าวิธีมาตรฐานเกินขอบเขต δ)",
      outcomeScale: "Binary Outcome เมื่อคาดว่าสองวิธีให้ผลสำเร็จ p เท่ากันจริง",
      effectMeasure: "Risk Difference พร้อมขอบล่าง/บนของ 95% CI เทียบกับ Non-inferiority margin (δ)",
      statTest: "95% CI two-sided (เทียบเท่า α ทางเดียว = 0.025) เทียบเกณฑ์ δ · รายงานทั้ง ITT และ Per-protocol",
      formulaText: "n_ต่อกลุ่ม = [ 2 × p(1 − p) × (Z_(1−α) + Z_(1−β))² ] / δ²   (ใช้ α ทางเดียว = 0.025 → Z = 1.96)",
      whyLeadHere:
        "ใช้เมื่อวิธีใหม่มีข้อดีด้านอื่น (เช่น Telemedicine สะดวกกว่ามาโรงพยาบาล) และคาดว่าคุมโรคได้เท่ากัน (เช่น p = 85% ทั้งคู่) ถ้ายอมให้ด้อยกว่าได้ไม่เกิน δ = 10 จุดร้อยละ (0.10) ที่ α ทางเดียว 0.025 และ Power 80% จะต้องใช้ 201 คนต่อกลุ่ม (Piaggio et al., 2012; Julious, 2004)",
      pitfall:
        "ขอบเขตความไม่ด้อยกว่า (δ) ต้องตกลงด้วยเหตุผลทางคลินิกล่วงหน้าก่อนเริ่มเก็บข้อมูล และต้องรายงานตามแนวทาง CONSORT Extension for Non-inferiority Trials (Piaggio et al., 2012)",
      links: [
        { sec: "ep8", label: "🎬 EP8: Experimental Designs" },
        { sec: "ep9", label: "🎬 EP9: Clinical Appraisal" }
      ],
      defaults: { alpha: "0.025", sided: "one", power: "0.80", pCommon: 0.85, niMargin: 0.10, useFpc: false, popN: 2000, deff: 1.0, clusterM: 20, icc: 0.05, dropoutPct: 10 }
    },

    cluster_rct: {
      id: "cluster_rct",
      code: "สูตรที่ 6 · PATH 2D",
      formulaNum: "สูตรที่ 6",
      group: "exp",
      q1Obj: "compare",
      gate1: "exp",
      gate2: "rct_cluster",
      gate3: "cat",
      varBadge: "🏘️ สุ่มทั้งกลุ่ม (×DE)",
      shortTitle: "Cluster RCT · สุ่มระดับ รพ.สต./หมู่บ้าน/โรงเรียน (Design Effect)",
      studyDesign: "Cluster Randomised Controlled Trial (RCT แบบสุ่มทั้งกลุ่ม)",
      statGoal: "Power × Design Effect (ชดเชยความคล้ายคลึงกันของคนในกลุ่มเดียวกัน ICC)",
      outcomeScale: "Binary หรือ Continuous (คำนวณ n รายบุคคลก่อน แล้วคูณ DE = 1 + (m − 1)ICC)",
      effectMeasure: "RR / OR / Mean Difference ที่ปรับความสัมพันธ์ภายในกลุ่ม (Cluster-adjusted 95% CI)",
      statTest: "Stata: xtgee / melogit / mixed / poisson vce(cluster id) (ห้ามวิเคราะห์เหมือนสุ่มรายคน!)",
      formulaText: "DE = 1 + (m − 1)·ICC  ──▶  n_ต่อแขน = n_รายบุคคล × DE  ──▶  จำนวนกลุ่มต่อแขน k = ⌈n_ต่อแขน / m⌉",
      whyLeadHere:
        "เมื่อการรักษาหรือมาตรการที่ศึกษาจัดระดับพื้นที่ เช่น อสม. เยี่ยมบ้านระดับ รพ.สต. (แห่งละ m = 20 คน, คาด ICC = 0.05) จะได้ DE = 1 + 19(0.05) = 1.95 ขนาดตัวอย่างจึงพุ่งจาก 199 เป็น 389 คนต่อแขน หรือ 20 รพ.สต. ต่อแขน! ICC เพียง 0.05 ก็ทำให้ต้องใช้คนเกือบสองเท่า (Killip et al., 2004; Campbell et al., 2012)",
      pitfall:
        "กฎสำคัญ: การเพิ่ม ‘จำนวนกลุ่ม (k)’ ช่วยเพิ่ม Power ได้ดีกว่าการเพิ่ม ‘จำนวนคนต่อกลุ่ม (m)’ มาก และต้องแยกให้ชัดระหว่าง Random sampling (สุ่มตัวอย่างเพื่ออ้างอิงประชากร) กับ Randomisation (สุ่มเข้ากลุ่มเพื่อให้สองแขนเทียบกันได้)",
      links: [
        { sec: "ep8", label: "🎬 EP8: Cluster Trials" },
        { sec: "ep7", label: "🎬 EP7: Cluster & DEFF" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.20, p2: 0.10, ratio: 1, clusterM: 20, icc: 0.05, useFpc: false, popN: 5000, deff: 1.0, dropoutPct: 10 }
    },

    paired_mean: {
      id: "paired_mean",
      code: "สูตรที่ 7 · PATH 2E",
      formulaNum: "สูตรที่ 7",
      group: "exp",
      q1Obj: "compare",
      gate1: "exp",
      gate2: "quasi_paired",
      gate3: "cont",
      varBadge: "🔄 ก่อน–หลังคนเดิม (σ_d)",
      shortTitle: "กึ่งทดลอง (Quasi-Experimental) · ก่อน–หลังในกลุ่มเดียว (Paired Means)",
      studyDesign: "Quasi-Experimental Pre–Post Study (วัดก่อน–หลังในคนเดิม) หรือ Crossover",
      statGoal: "Paired Power (ทดสอบผลต่างเฉลี่ยภายในบุคคลเดียวกัน)",
      outcomeScale: "Paired Continuous (ผลต่างรายบุคคล d_i = หลัง − ก่อน)",
      effectMeasure: "Mean Difference ของผลต่างก่อน–หลัง (หรือ Median difference หากเบ้มาก) พร้อม 95% CI",
      statTest: "Stata: ttest Y1 == Y2 (ปกติ) · signrank Y1 = Y2 (เบ้) · เชิงกลุ่มใช้ McNemar: symmetry Y1 Y2",
      formulaText: "n = [ (Z_(1−α/2) + Z_(1−β))² × σ_d² ] / Δ²   (σ_d = SD ของผลต่างก่อน–หลัง)",
      whyLeadHere:
        "เช่น อบรม อสม. แล้ววัดคะแนนความรู้ก่อน–หลัง คาดคะแนนเพิ่ม Δ = 5 คะแนน และ SD ของผลต่าง σ_d = 12 คะแนน จะได้ n = 46 คน (โปรแกรมที่ใช้ t-distribution ได้ 48 คน) หากมีกลุ่มเปรียบเทียบที่ไม่ได้สุ่ม ให้ใช้สูตร 2 กลุ่มและเผื่อขนาดตัวอย่างสำหรับปรับ Confounding (Julious, 2004)",
      pitfall:
        "ค่าที่ใส่ในสูตรต้องเป็น ‘SD ของผลต่างก่อน–หลัง (σ_d)’ เสมอ ไม่ใช่ SD ของคะแนนก่อนเรียนหรือหลังเรียนครั้งใดครั้งหนึ่ง!",
      links: [
        { sec: "ep8", label: "🎬 EP8: Quasi-Experimental" },
        { sec: "rage301-5", label: "🎬 R301-5: Paired t-test" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", deltaD: 5, sdD: 12, useFpc: false, popN: 1000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    survival_hr: {
      id: "survival_hr",
      code: "สูตรที่ 8 · PATH 2F",
      formulaNum: "สูตรที่ 8",
      group: "exp",
      q1Obj: "compare",
      gate1: "exp",
      gate2: "time_event",
      gate3: "tte",
      varBadge: "⏱️ เวลาจนเกิดเหตุการณ์ (HR)",
      shortTitle: "Time-to-Event (RCT หรือ Cohort) · จำนวนเหตุการณ์และผู้เข้าร่วม (Hazard Ratio)",
      studyDesign: "Survival / Time-to-Event Study (ใช้ได้ทั้ง RCT และ Cohort ที่ติดตามเวลาจนเกิดเหตุการณ์)",
      statGoal: "Event-driven Power (อำนาจการทดสอบขึ้นกับ ‘จำนวนเหตุการณ์ E’ ไม่ใช่จำนวนคนทั้งหมด!)",
      outcomeScale: "Time-to-Event (เวลาจนเกิดโรค การเสียชีวิต หรือการกลับเป็นซ้ำ)",
      effectMeasure: "Hazard Ratio (HR) พร้อม 95% CI และเส้นชีพ Kaplan–Meier",
      statTest: "Stata: stset time, fail(event) · sts test X (Log-rank) · stcox X1 X2 + ตรวจ estat phtest",
      formulaText: "E = [ (1 + r)² (Z_(1−α/2) + Z_(1−β))² ] / [ r · (ln HR)² ]  (เมื่อ 1:1 คือ 4(Z_α+Z_β)² / (ln HR)²)  ──▶  N = E / P(event)",
      whyLeadHere:
        "ตามสูตรของ Schoenfeld (1983) หากต้องการตรวจจับ HR = 0.70 (แบ่งกลุ่ม 1:1, α = 0.05, Power 80%) ต้องเกิดเหตุการณ์รวม E = 247 ครั้ง และหากคาดว่าผู้เข้าร่วม 40% จะเกิดเหตุการณ์ในช่วงติดตาม ต้องรับผู้เข้าร่วมทั้งหมด N = 247 / 0.40 = 618 คน",
      pitfall:
        "หากโรคเกิดช้าหรือติดตามสั้นจน P(เกิดเหตุการณ์) ต่ำ จำนวนคนที่ต้องรับเข้า (N) จะสูงมาก แม้จำนวนเหตุการณ์ E เท่าเดิม และก่อนรายงาน Cox regression ต้องตรวจข้อสมมติ Proportional hazards (`estat phtest`) เสมอ",
      links: [
        { sec: "ep4", label: "🎬 EP4: Cohort & Person-Time" },
        { sec: "ep8", label: "🎬 EP8: Clinical Trials" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", hrVal: 0.70, probEvent: 0.40, ratio: 1, useFpc: false, popN: 5000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    cohort_prop: {
      id: "cohort_prop",
      code: "สูตรที่ 9 · PATH 3A",
      formulaNum: "สูตรที่ 9",
      group: "analytic",
      q1Obj: "compare",
      gate1: "obs",
      gate2: "cohort",
      gate3: "cat",
      varBadge: "➡️ Cohort (p₁ = RR × p₀)",
      shortTitle: "Cohort Study (ตามจากปัจจัยไปหาผล) · แปลง RR เป็นสัดส่วนเข้าสูตรที่ 3",
      studyDesign: "Prospective / Retrospective Cohort Study (เริ่มจากกลุ่มสัมผัส vs ไม่สัมผัส → ตามดูการเกิดโรค)",
      statGoal: "Statistical Power (ตรวจจับความเสี่ยงสัมพัทธ์ RR)",
      outcomeScale: "Binary Cumulative Incidence (อุบัติการณ์กลุ่มไม่สัมผัส p₀ และ RR ที่ต้องการตรวจจับ)",
      effectMeasure: "Relative Risk (RR) หรือ Incidence Rate Ratio (IRR เมื่อเวลาติดตามไม่เท่ากัน)",
      statTest: "Modified Poisson: poisson Y X, irr vce(robust) (ให้ RR) · เวลาไม่เท่ากันใช้ poisson exposure(time) / nbreg",
      formulaText: "ขั้นที่ 1: p₁ = RR × p₀  ──▶  ขั้นที่ 2: แทน p₁ และ p₀ ลงในสูตรที่ 3 (สัดส่วนสองกลุ่ม)",
      whyLeadHere:
        "ในงาน Cohort ผู้วิจัยทราบอุบัติการณ์ในกลุ่มไม่สัมผัสปัจจัย (เช่น p₀ = 5% = 0.05) และกำหนด RR ที่มีความหมายทางคลินิก (เช่น RR = 2.0 → p₁ = 0.10) เมื่อแทนในสูตรที่ 3 แบบ 1:1 จะได้ 435 คนต่อกลุ่ม (Wang & Ji, 2020) หากสนใจเวลาจนเกิดเหตุการณ์ให้ใช้สูตรที่ 8 แทน",
      pitfall:
        "เมื่อโรคพบน้อยมาก (p₀ ต่ำมาก) Cohort ต้องใช้คนจำนวนมหาศาลและติดตามนาน ควรพิจารณาใช้ Case-Control Study (สูตรที่ 10) แทน",
      links: [
        { sec: "ep4", label: "🎬 EP4: Cohort & RR" },
        { sec: "ep3", label: "🎬 EP3: Loss to Follow-up" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p0Cohort: 0.05, rrVal: 2.0, ratio: 1, useFpc: false, popN: 5000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 15 }
    },

    case_control: {
      id: "case_control",
      code: "สูตรที่ 10 · PATH 3B",
      formulaNum: "สูตรที่ 10",
      group: "analytic",
      q1Obj: "compare",
      gate1: "obs",
      gate2: "case_control",
      gate3: "cat",
      varBadge: "⬅️ Case-Control (OR & p₀)",
      shortTitle: "Case-Control Study (ย้อนจากผลไปหาปัจจัย) · สัดส่วนสัมผัสใน Control & OR",
      studyDesign: "Unmatched Case-Control Study (เริ่มจากผู้ที่เป็นโรค Case และไม่เป็นโรค Control → ย้อนดูปัจจัย)",
      statGoal: "Statistical Power (ตรวจจับ Odds Ratio เมื่อโรคพบน้อยหรือมีระยะแฝงนาน)",
      outcomeScale: "Binary Exposure History (สัดส่วนการสัมผัสปัจจัยในกลุ่ม Control p₀ และ OR)",
      effectMeasure: "Odds Ratio (OR) พร้อม 95% CI (เป็นตัวชี้วัดหลักเพียงตัวเดียว เพราะกำหนดจำนวน case/control เอง)",
      statTest: "Stata: tab X Y, chi · mhodds Y X Z · logistic Y X1 X2 (ถ้าจับคู่รายคู่ใช้ clogit Y X, group(pair) or)",
      formulaText: "p₁(ใน Case) = (OR × p₀) / [1 + p₀(OR − 1)]  ──▶  แทน p₁ และ p₀ ลงสูตรที่ 3 (r = จำนวน Controls ต่อ 1 Case)",
      whyLeadHere:
        "เมื่อกลุ่มควบคุมมีผู้สัมผัสปัจจัย p₀ = 20% (0.20) และต้องการตรวจจับ OR = 2.0 จะได้ p₁ = 0.333: หากใช้ 1:1 ต้องใช้ 172 cases + 172 controls; หากเพิ่มเป็น 2 controls ต่อ 1 case จะลดเหลือ 126 cases + 252 controls (แต่เกิน 4 controls ต่อ case ประโยชน์ลดลงมาก — Diminishing returns) (Wang & Ji, 2020)",
      pitfall:
        "ข้อผิดพลาดที่พบบ่อยที่สุดของกิ่งนี้: ห้ามใส่ ‘ความชุกของโรค’ แทน p₀ เด็ดขาด! ค่า p₀ ที่ต้องใส่คือ ‘สัดส่วนการสัมผัสปัจจัยเสี่ยงในกลุ่มควบคุม (Controls)’ เสมอ และหากเป็น Matched case-control ต้องใช้วิธีของ Dupont (1988)",
      links: [
        { sec: "ep4", label: "🎬 EP4: Case-Control & OR" },
        { sec: "ep3", label: "🎬 EP3: Selection & Recall Bias" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p0: 0.20, orVal: 2.0, ratio: 1, useFpc: false, popN: 5000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    analytic_cs_prop: {
      id: "analytic_cs_prop",
      code: "สูตรที่ 3 · PATH 3C",
      formulaNum: "สูตรที่ 3 (Analytical Survey)",
      group: "analytic",
      q1Obj: "compare",
      gate1: "obs",
      gate2: "analytic_cs",
      gate3: "cat",
      varBadge: "⚖️ ภาคตัดขวางวิเคราะห์ (PR)",
      shortTitle: "Analytical Cross-sectional · เปรียบเทียบความชุกสองกลุ่ม (รายงาน PR)",
      studyDesign: "Analytical Cross-sectional Study (วัดปัจจัยและผลลัพธ์พร้อมกันในครั้งเดียว)",
      statGoal: "Statistical Power (ทดสอบความสัมพันธ์ในงานสำรวจภาคสนาม ฟอร์ม 4A)",
      outcomeScale: "Binary Outcome (ความชุกในกลุ่มสัมผัส p₁ vs กลุ่มไม่สัมผัส p₂)",
      effectMeasure: "Prevalence Ratio (PR) พร้อม 95% CI (หลีกเลี่ยงการแปล OR เป็นความเสี่ยงเมื่อโรคพบบ่อย!)",
      statTest: "Chi-square · ปรับตัวกวนให้ค่า PR โดยตรงด้วย Modified Poisson: poisson Y X, irr vce(robust) (Barros & Hirakata, 2003; Zou, 2004)",
      formulaText: "ใช้สูตรที่ 3 เปรียบเทียบสัดส่วนสองกลุ่ม (p₁ vs p₂ ที่ระดับ α และ Power 1 − β)",
      whyLeadHere:
        "ข้อผิดพลาดสำคัญในการสำรวจชุมชนคือใช้สูตรความชุก (สูตรที่ 1) ทั้งที่วัตถุประสงค์หลักต้องการเปรียบเทียบสองกลุ่ม! หากงานสำรวจมีทั้ง Descriptive และ Analytical ให้คำนวณทั้งคู่โดยยึดวัตถุประสงค์หลัก หรือเลือกค่า n ที่มากกว่าเพื่อป้องกัน Power ไม่พอ",
      pitfall:
        "กับดักการแปลผล: ในงานภาคตัดขวางที่ผลลัพธ์พบบ่อย (>10%) ค่า OR จาก Logistic regression จะสูงเกินค่า PR อย่างมาก ห้ามแปล OR ว่า ‘เสี่ยงเป็นกี่เท่า’ จึงควรรายงาน PR ด้วย Poisson แบบ robust (`poisson Y X, irr vce(robust)`)",
      links: [
        { sec: "ep7", label: "🎬 EP7: Health Survey" },
        { sec: "ep4", label: "🎬 EP4: Cross-sectional" },
        { sec: "rage301-5", label: "🎬 R301-5: Chi-square" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.35, p2: 0.18, ratio: 1, useFpc: false, popN: 2000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    analytic_two_means: {
      id: "analytic_two_means",
      code: "สูตรที่ 4 · PATH 3D",
      formulaNum: "สูตรที่ 4 (Analytical Means)",
      group: "analytic",
      q1Obj: "compare",
      gate1: "obs",
      gate2: "analytic_cs",
      gate3: "cont",
      varBadge: "📏 เทียบ 2 ค่าเฉลี่ยอิสระ",
      shortTitle: "Analytical Cross-sectional / Cohort · เปรียบเทียบค่าเฉลี่ยสองกลุ่ม",
      studyDesign: "Analytical Cross-sectional หรือ Cohort Study ที่ผลลัพธ์หลักต่อเนื่อง",
      statGoal: "Statistical Power (เปรียบเทียบค่าเฉลี่ยระหว่าง 2 กลุ่มอิสระ)",
      outcomeScale: "Continuous Outcome (μ₁ vs μ₂, SD σ₁ และ σ₂)",
      effectMeasure: "Mean Difference (β) พร้อม 95% CI",
      statTest: "Stata: sdtest Y, by(X) แล้ว ttest Y, by(X) · ปรับตัวกวนด้วย regress Y X1 X2 X3 (เบ้ใช้ ranksum)",
      formulaText: "n₁ = [ (Z_(1−α/2) + Z_(1−β))² × (σ₁² + σ₂²/r) ] / (μ₁ − μ₂)²  ;  n₂ = r·n₁",
      whyLeadHere:
        "ใช้เมื่อเปรียบเทียบตัวแปรต่อเนื่องระหว่าง 2 กลุ่มอิสระ (เช่น คะแนนภาวะหมดไฟ หรือน้ำหนักทารกแรกเกิดระหว่างมารดาสูบกับไม่สูบบุหรี่) โดย t-test เป็นกรณีพิเศษของ Linear regression ที่ต่อยอดไปปรับตัวแปรกวนได้ทันที (Kaewkungwal, 2023d)",
      pitfall:
        "หากข้อมูลเบ้มากจนต้องใช้สถิติ Non-parametric (Mann–Whitney U / `ranksum`) ควรเผื่อขนาดตัวอย่างเพิ่มราว 15% และรายงานมัธยฐาน (IQR) ควบคู่กัน",
      links: [
        { sec: "rage301-5", label: "🎬 R301-5: Independent t-test" },
        { sec: "spss", label: "💻 SPSS: T-Test & Regression" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", mu1: 138, mu2: 130, sd1: 15, sd2: 15, ratio: 1, useFpc: false, popN: 2000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    correlation: {
      id: "correlation",
      code: "สูตรที่ 11 · PATH 3E",
      formulaNum: "สูตรที่ 11",
      group: "analytic",
      q1Obj: "compare",
      gate1: "obs",
      gate2: "corr",
      gate3: "cont",
      varBadge: "📈 สหสัมพันธ์ r (Fisher z)",
      shortTitle: "Analytical Cross-sectional · ค่าสหสัมพันธ์ตัวแปรต่อเนื่องสองตัว (Correlation)",
      studyDesign: "Analytical Cross-sectional Study (ดูความสัมพันธ์เชิงเส้นของตัวแปรต่อเนื่อง X กับ Y)",
      statGoal: "Statistical Power (ตรวจจับค่าสัมประสิทธิ์สหสัมพันธ์ r ด้วยการแปลง Fisher z)",
      outcomeScale: "Continuous คู่กับ Continuous (เช่น ความรอบรู้ด้านสุขภาพกับ HbA1c)",
      effectMeasure: "Pearson r (ปกติ) หรือ Spearman ρ (ไม่ปกติ) พร้อม 95% CI",
      statTest: "Stata: pwcorr Y X, sig (ปกติ) · spearman Y X (ไม่ปกติ) · ถดถอยพหุคูณใช้ regress",
      formulaText: "C = 0.5 × ln[(1 + r) / (1 − r)]  ──▶  n = [ (Z_(1−α/2) + Z_(1−β)) / C ]² + 3",
      whyLeadHere:
        "ตัวอย่าง: คาดค่าสหสัมพันธ์ r = 0.30 ระหว่างความรอบรู้ด้านสุขภาพกับระดับ HbA1c ที่ α = 0.05 และ Power 80% จะได้ C = 0.3095 และต้องใช้ขนาดตัวอย่าง n = 85 คน (กรณีวิเคราะห์ถดถอยพหุคูณ ให้กำหนดขนาดผล f² และจำนวนตัวแปรอิสระใน G*Power; Cohen, 1992; Faul et al., 2007)",
      pitfall:
        "ควรตรวจแผนภาพการกระจาย (Scatter plot) เสมอ เพราะหากความสัมพันธ์ไม่เป็นเส้นตรง (Non-linear) ค่า Pearson r จะต่ำหลอก ต้องแปลงข้อมูล เช่น log หรือใช้พหุนาม (Kaewkungwal, 2023f)",
      links: [
        { sec: "rage301-5", label: "🎬 R301-5: Correlation" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", corrR: 0.30, useFpc: false, popN: 1000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    diag_accuracy: {
      id: "diag_accuracy",
      code: "สูตรที่ 12 · PATH 4A",
      formulaNum: "สูตรที่ 12",
      group: "special",
      q1Obj: "diag",
      gate1: "obs",
      gate2: "diag",
      gate3: "cat",
      varBadge: "🧪 ความแม่นของการตรวจ (Se/Sp)",
      shortTitle: "Diagnostic Accuracy Study · ความแม่นยำของการตรวจคัดกรอง/วินิจฉัย (Buderer)",
      studyDesign: "Diagnostic Accuracy Study (เทียบเครื่องมือตรวจ Index test กับ Gold standard)",
      statGoal: "Precision ของ Sensitivity (Se) และ Specificity (Sp) ปรับด้วยความชุกของโรค (Prevalence)",
      outcomeScale: "Binary Test vs Reference Standard (รายงานตามแนวทาง STARD 2015)",
      effectMeasure: "Sensitivity, Specificity, PPV, NPV, Likelihood Ratios (LR+, LR−) และ ROC AUC พร้อม 95% CI",
      statTest: "ตาราง 2×2 เทียบ Gold standard พร้อมคำนวณ Exact / Wilson 95% CI (Bossuyt et al., 2015)",
      formulaText: "n_ป่วย = Z²·Se(1−Se)/d² ⇒ N_Se = n_ป่วย / Prev  ;  n_ไม่ป่วย = Z²·Sp(1−Sp)/d² ⇒ N_Sp = n_ไม่ป่วย / (1−Prev)  ──▶  ใช้ค่าที่มากกว่า!",
      whyLeadHere:
        "ต้องมี ‘ผู้ป่วยจริง’ พอที่จะประมาณ Se และ ‘ผู้ไม่ป่วยจริง’ พอที่จะประมาณ Sp! ตัวอย่าง: คาด Se = 0.90, Sp = 0.85, d = 0.05 ในกลุ่มที่มีความชุกโรค 20% → ต้องมีผู้ป่วย 139 คน (ต้องตรวจ 139/0.20 = 695 คน) และผู้ไม่ป่วย 196 คน (ต้องตรวจ 196/0.80 = 245 คน) จึงต้องใช้ค่าที่มากกว่าคือ 695 คน (Buderer, 1996; Hajian-Tilaki, 2014)",
      pitfall:
        "ยิ่งโรคมีความชุกต่ำมากเท่าไร จำนวนคนทั้งหมดที่ต้องตรวจคัดกรอง (N_Se = n_ป่วย / ความชุก) จะยิ่งพุ่งสูงขึ้นอย่างมากเพื่อให้พบผู้ป่วยครบตามเป้า!",
      links: [
        { sec: "ep2", label: "🎬 EP2: Diagnostic Test (Se/Sp/PPV)" }
      ],
      defaults: { alpha: "0.05", sided: "two", seVal: 0.90, spVal: 0.85, dDiag: 0.05, prevDiag: 0.20, useFpc: false, popN: 5000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    prediction_riley: {
      id: "prediction_riley",
      code: "สูตรที่ 13 · PATH 4B",
      formulaNum: "สูตรที่ 13",
      group: "special",
      q1Obj: "predict",
      gate1: "obs",
      gate2: "predict",
      gate3: "cat",
      varBadge: "🤖 แบบจำลองทำนาย (Riley)",
      shortTitle: "Clinical Prediction Model · กลุ่มพัฒนาแบบจำลอง (Riley Criteria ป้องกัน Overfitting)",
      studyDesign: "Development Cohort / Registry Study สำหรับสร้างแบบจำลองทำนายความเสี่ยงรายบุคคล",
      statGoal: "Prevent Overfitting (คำนวณครบเกณฑ์ของ Riley แล้วใช้ค่ามากที่สุด — ไม่ใช้กฎ 10 EPV อย่างเดียว!)",
      outcomeScale: "Binary / Time-to-Event Prediction (จำนวนพารามิเตอร์ P, ความชุกผลลัพธ์ φ, และ R²_CS ที่คาด)",
      effectMeasure: "Calibration (slope/intercept), Discrimination (C-statistic / AUC), Brier score ตาม TRIPOD+AI",
      statTest: "โปรแกรม pmsampsize ใน R หรือ Stata · Penalised / Multivariable Regression (Riley et al., 2020; Collins et al., 2024)",
      formulaText: "เกณฑ์ความหดตัว (Shrinkage S = 0.9): n = P / [ (S − 1) · ln(1 − R²_CS / S) ]   (เทียบกับเกณฑ์ความแม่นความเสี่ยงรวม ±0.05 และ Optimism ≤ 0.05)",
      whyLeadHere:
        "กฎ 10 EPV เดิม (Peduzzi et al., 1996) ไม่เพียงพอต่อการป้องกัน Overfitting! ตัวอย่าง: ทำนายการกลับมานอน รพ. ซ้ำ (ความชุก 10%, พารามิเตอร์ P = 15 ตัว, คาดอธิบายได้ 15% ของ max R²_CS → R²_CS = 0.072) เกณฑ์ที่ 1 = 139 คน, เกณฑ์ Shrinkage ≥ 0.9 = 1,807 คน, เกณฑ์ Optimism = 598 คน → ต้องใช้ 1,807 คน (~181 เหตุการณ์; ขณะที่กฎ 10 EPV ได้เพียง 1,500 คนซึ่งน้อยเกินไป!) (Riley et al., 2019, 2020)",
      pitfall:
        "พารามิเตอร์ P นับรวมทุกดีกรีอิสระของตัวแปรที่จะพิจารณาใส่ในแบบจำลอง (เช่น ตัวแปรกลุ่ม 4 ระดับนับเป็น 3 พารามิเตอร์, เส้นโค้ง spline หรือจุดตัดย่อยนับแยกทั้งหมด)",
      links: [
        { sec: "ep4", label: "🎬 EP4: Cohort & Prognosis" }
      ],
      defaults: { alpha: "0.05", sided: "two", predParams: 15, predPrev: 0.10, predPctMaxR2: 15, shrinkage: 0.90, useFpc: false, popN: 10000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 5 }
    },

    pilot_study: {
      id: "pilot_study",
      code: "กฎ 12/กลุ่ม · PATH 4C",
      formulaNum: "Pilot Rule of 12",
      group: "special",
      q1Obj: "pilot",
      gate1: "exp",
      gate2: "pilot",
      gate3: "cont",
      varBadge: "🚀 การศึกษานำร่อง (Pilot)",
      shortTitle: "Pilot / Feasibility Study · ทดลองความเป็นไปได้ก่อนทำจริง (ไม่คำนวณ Power!)",
      studyDesign: "Pilot / Feasibility Study (การศึกษานำร่องเพื่อเตรียมความพร้อมก่อนการวิจัยหลัก)",
      statGoal: "Feasibility & Precision of SD/Retention (ห้ามคำนวณ Power เพื่อทดสอบประสิทธิผล!)",
      outcomeScale: "อัตราการรับเข้า (Recruitment), อัตราคงอยู่ (Retention), ความเหมาะสมของเครื่องมือ และประมาณค่า SD",
      effectMeasure: "ร้อยละความสำเร็จของการรับเข้า/คงอยู่ พร้อม 95% CI และค่าประมาณ SD เบื้องต้น",
      statTest: "สถิติเชิงพรรณนาและช่วงความเชื่อมั่น 95% CI (ไม่เน้นค่า p ทดสอบสมมติฐานประสิทธิผล)",
      formulaText: "กฎของ Julious (2005): แนะนำ 12 คนต่อกลุ่ม (เมื่อไม่มีข้อมูลเดิม) · หรือใช้สูตรที่ 1 ประมาณอัตราการคงอยู่ด้วยความแม่นยำ d",
      whyLeadHere:
        "การศึกษานำร่องมีหน้าที่ตอบว่า ‘ทำได้จริงหรือไม่’ จึงไม่ควรคำนวณ Power ทดสอบประสิทธิผล! คำแนะนำมาตรฐานคือ 12 คนต่อกลุ่ม เพราะความแม่นยำของการประมาณค่าเฉลี่ยและความแปรปรวน (SD) เพิ่มขึ้นช้ามากเมื่อเกิน 12 คนต่อกลุ่ม (Julious, 2005) หรือหากต้องการประมาณอัตราการคงอยู่ให้ใช้สูตรที่ 1 แทน",
      pitfall:
        "ห้ามนำขนาดผล (Effect size) ที่ได้จาก Pilot ขนาดเล็กไปตัดสินว่า ‘การรักษาไม่ได้ผล’ เพราะ Pilot ไม่ได้ออกแบบให้มี Power พอ และระวังความคลาดเคลื่อนสูงของค่า Effect size จากตัวอย่างขนาดเล็ก",
      links: [
        { sec: "ep7", label: "🎬 EP7: Questionnaire Try-out" },
        { sec: "ep8", label: "🎬 EP8: Trial Feasibility" }
      ],
      defaults: { alpha: "0.05", sided: "two", pilotMode: "rule12", pilotArms: 2, pilotPerArm: 12, retP: 0.80, retD: 0.10, useFpc: false, popN: 1000, deff: 1.0, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },

    qualitative_sat: {
      id: "qualitative_sat",
      code: "Saturation · PATH 4D",
      formulaNum: "ไม่ใช้สูตร (Saturation & Information Power)",
      group: "special",
      q1Obj: "explore",
      gate1: "obs",
      gate2: "qual",
      gate3: "qual",
      varBadge: "💬 เชิงคุณภาพ (IDI / FGD)",
      shortTitle: "Qualitative Study (IDI / FGD) · ความอิ่มตัวของข้อมูล & พลังของข้อมูล (Information Power)",
      studyDesign: "Qualitative Research: สัมภาษณ์เชิงลึก (IDI) หรือสนทนากลุ่ม (FGD)",
      statGoal: "Data Saturation & Information Power (ไม่ใช้สูตรคำนวณเชิงปริมาณ แต่ต้องให้เหตุผลทางวิชาการ!)",
      outcomeScale: "ความหมาย ประสบการณ์ เหตุผล และบริบทของผู้ให้ข้อมูล (รายงานตาม COREQ / SRQR)",
      effectMeasure: "ประเด็นหลักและประเด็นย่อย (Themes & Sub-themes) พร้อมข้อความโควตประกอบบริบท",
      statTest: "Thematic Analysis 6 ขั้นตอน (Braun & Clarke, 2006) · รายงานตาม COREQ / SRQR",
      formulaText: "ไม่ใช้สูตรสถิติ · อ้างอิงหลักฐาน Saturation: 9–17 IDIs หรือ 4–8 FGDs (Hennink & Kaiser, 2022) ร่วมกับ 5 มิติ Information Power (Malterud et al., 2016)",
      whyLeadHere:
        "เมื่อคำถามวิจัยถามว่า ‘ทำไม อย่างไร รู้สึกอย่างไร’ งานทบทวนอย่างเป็นระบบพบว่างานที่กลุ่มตัวอย่างคล้ายกันและวัตถุประสงค์แคบถึงจุดอิ่มตัวที่ 9–17 การสัมภาษณ์เชิงลึก (IDI) หรือ 4–8 การสนทนากลุ่ม (FGD) (Hennink & Kaiser, 2022; Guest et al., 2006 พบอิ่มตัวใน 12 รายแรก) และประเมินปรับขนาดด้วย Information Power 5 มิติ (Malterud et al., 2016)",
      pitfall:
        "แม้ไม่ใช้สูตรคำนวณ ก็ต้องเขียนอธิบายเหตุผลของจำนวนตัวอย่างเบื้องต้นในโครงร่างวิจัยเสมอ (อ้างอิงความแคบของโจทย์ ความเฉพาะของกลุ่ม ทฤษฎีรองรับ และเกณฑ์หยุดเก็บเมื่อข้อมูลอิ่มตัว)",
      links: [
        { sec: "ep7", label: "🎬 EP7: Community Context" }
      ],
      defaults: { qualMethod: "idi", aimScope: "narrow", sampleSpec: "dense", theoryUse: "applied", dialogueQual: "strong", analysisType: "case", dropoutPct: 0 }
    }
  };

  var PRESETS = [
    {
      id: "v2_ht_survey",
      label: "🏥 สูตร 1: สำรวจ HT + Cluster DE (V2)",
      pathId: "desc_prop",
      note: "ตัวอย่าง V2 (สูตรที่ 1): สำรวจความชุกความดันสูง p = 25%, d = ±5% → n₀ = 289 คน · สุ่มหมู่บ้านละ 20 คน (ICC = 0.02 → DE = 1.38) = 399 คน · เผื่อไม่ตอบ 10% = 444 คน!",
      patch: { alpha: "0.05", sided: "two", p: 0.25, precMode: "abs", d: 0.05, useFpc: false, deff: 1.38, clusterM: 20, icc: 0.02, dropoutPct: 10 }
    },
    {
      id: "analytic_survey_pr",
      label: "⚖️ ฟอร์ม 4A: ภาคตัดขวางวิเคราะห์ (PR)",
      pathId: "analytic_cs_prop",
      note: "สำรวจภาคตัดขวางเชิงวิเคราะห์ เปรียบเทียบความชุกคุมความดันไม่ได้ระหว่างกลุ่มกินเค็มจัด (35%) vs ไม่เค็มจัด (18%) ที่ Power 80% พร้อมรายงาน PR ด้วย Modified Poisson",
      patch: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.35, p2: 0.18, ratio: 1, useFpc: false, deff: 1.0, dropoutPct: 10 }
    },
    {
      id: "v2_rct_hba1c",
      label: "💊 สูตร 4: RCT เบาหวาน HbA1c (V2)",
      pathId: "rct_mean",
      note: "ตัวอย่าง V2 (สูตรที่ 4): โปรแกรมดูแลเบาหวาน ตรวจจับผลต่าง HbA1c Δ = 0.5% (SD = 1.0%) → 63 คน/กลุ่ม · เผื่อสูญหาย 15% (63/0.85) = 75 คน/กลุ่ม (รวม 150 คน)",
      patch: { alpha: "0.05", sided: "two", power: "0.80", mu1: 7.0, mu2: 7.5, sd1: 1.0, sd2: 1.0, ratio: 1, useFpc: false, deff: 1.0, dropoutPct: 15 }
    },
    {
      id: "v2_noninf_tele",
      label: "🛡️ สูตร 5: Non-inferiority Telemed",
      pathId: "rct_noninf",
      note: "ตัวอย่าง V2 (สูตรที่ 5): เทียบ Telemedicine กับมา รพ. คาดคุมโรคได้ 85% เท่ากัน ขอบเขตไม่ด้อยกว่า δ = 10% (α ทางเดียว 0.025, Power 80%) → 201 คน/กลุ่ม",
      patch: { alpha: "0.025", sided: "one", power: "0.80", pCommon: 0.85, niMargin: 0.10, useFpc: false, deff: 1.0, dropoutPct: 0 }
    },
    {
      id: "v2_cluster_rct",
      label: "🏘️ สูตร 6: Cluster RCT รพ.สต. (ICC 0.05)",
      pathId: "cluster_rct",
      note: "ตัวอย่าง V2 (สูตรที่ 6): เลิกบุหรี่ (20% vs 10% → 199 คน/แขน) สุ่มระดับ รพ.สต. แห่งละ m = 20 คน, ICC = 0.05 → DE = 1.95 → 389 คน/แขน (20 รพ.สต./แขน)",
      patch: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.20, p2: 0.10, ratio: 1, clusterM: 20, icc: 0.05, dropoutPct: 0 }
    },
    {
      id: "v2_survival_hr",
      label: "⏱️ สูตร 8: Time-to-Event (HR = 0.70)",
      pathId: "survival_hr",
      note: "ตัวอย่าง V2 (สูตรที่ 8): ตรวจจับ HR = 0.70 → ต้องเกิดเหตุการณ์ E = 247 ครั้ง · คาดเกิดเหตุการณ์ 40% ในช่วงติดตาม → ต้องรับทั้งหมด N = 618 คน",
      patch: { alpha: "0.05", sided: "two", power: "0.80", hrVal: 0.70, probEvent: 0.40, ratio: 1, dropoutPct: 0 }
    },
    {
      id: "v2_cc_or",
      label: "🔎 สูตร 10: Case-Control (p₀=20%, OR=2)",
      pathId: "case_control",
      note: "ตัวอย่าง V2 (สูตรที่ 10): กลุ่มควบคุมสัมผัสปัจจัย p₀ = 20%, OR = 2.0 → 1:1 ใช้ 172 cases + 172 controls (ลองเปลี่ยนเป็น 2:1 จะลดเหลือ 126 cases + 252 controls!)",
      patch: { alpha: "0.05", sided: "two", power: "0.80", p0: 0.20, orVal: 2.0, ratio: 1, dropoutPct: 0 }
    },
    {
      id: "v2_diag_buderer",
      label: "🧪 สูตร 12: Diagnostic (Se 90%, Prev 20%)",
      pathId: "diag_accuracy",
      note: "ตัวอย่าง V2 (สูตรที่ 12): คัดกรองคาด Se = 0.90, Sp = 0.85, d = 0.05 ในกลุ่มความชุก 20% → N_Se = 695 คน vs N_Sp = 245 คน → ต้องตรวจรวม 695 คน!",
      patch: { alpha: "0.05", sided: "two", seVal: 0.90, spVal: 0.85, dDiag: 0.05, prevDiag: 0.20, dropoutPct: 0 }
    },
    {
      id: "v2_riley_pred",
      label: "🤖 สูตร 13: Prediction Model (Riley)",
      pathId: "prediction_riley",
      note: "ตัวอย่าง V2 (สูตรที่ 13): ทำนายนอน รพ. ซ้ำ (ความชุก 10%, พารามิเตอร์ P = 15, อธิบาย 15% ของ max R²_CS) → เกณฑ์ Shrinkage ต้องใช้ 1,807 คน (มากกว่า 10 EPV ที่ได้แค่ 1,500 คน!)",
      patch: { predParams: 15, predPrev: 0.10, predPctMaxR2: 15, shrinkage: 0.90, dropoutPct: 0 }
    },
    {
      id: "v2_qual_idi",
      label: "💬 เชิงคุณภาพ: Saturation & Info Power",
      pathId: "qualitative_sat",
      note: "ตัวอย่าง V2 (กิ่งคุณภาพ): สัมภาษณ์เชิงลึก (IDI) วางแผนจากความอิ่มตัว 9–17 ราย (Hennink & Kaiser, 2022) และประเมิน Information Power 5 มิติ (Malterud et al., 2016)",
      patch: { qualMethod: "idi", aimScope: "narrow", sampleSpec: "dense", theoryUse: "applied", dialogueQual: "strong", analysisType: "case", dropoutPct: 0 }
    }
  ];

  function twoPropN1(p1, p2, r, zA, zB) {
    var pbar = (p1 + r * p2) / (1 + r);
    var t1 = zA * Math.sqrt((1 + 1 / r) * pbar * (1 - pbar));
    var t2 = zB * Math.sqrt(p1 * (1 - p1) + (p2 * (1 - p2)) / r);
    return Math.ceil(Math.pow(t1 + t2, 2) / Math.pow(p1 - p2, 2));
  }

  function resolvePathIdFromQ(q1, g1, g2, g3) {
    if (q1 === "explore") return "qualitative_sat";
    if (q1 === "describe") return g3 === "cont" ? "desc_mean" : "desc_prop";
    if (q1 === "diag") return "diag_accuracy";
    if (q1 === "predict") return "prediction_riley";
    if (q1 === "pilot") return "pilot_study";
    // q1 === "compare"
    if (g1 === "exp") {
      if (g2 === "rct_noninf") return "rct_noninf";
      if (g2 === "rct_cluster") return "cluster_rct";
      if (g2 === "quasi_paired") return "paired_mean";
      if (g2 === "time_event" || g3 === "tte") return "survival_hr";
      return g3 === "cont" ? "rct_mean" : "rct_prop";
    } else {
      if (g2 === "cohort") {
        if (g3 === "tte") return "survival_hr";
        return g3 === "cont" ? "analytic_two_means" : "cohort_prop";
      }
      if (g2 === "case_control") return "case_control";
      if (g2 === "corr") return "correlation";
      return g3 === "cont" ? "analytic_two_means" : "analytic_cs_prop";
    }
  }

  function computeSampleSize(pathId, vals) {
    if (pathId === "qualitative_sat") {
      var isFgd = vals.qualMethod === "fgd";
      var score = 0;
      if (vals.aimScope === "narrow") score += 1;
      if (vals.sampleSpec === "dense") score += 1;
      if (vals.theoryUse === "applied") score += 1;
      if (vals.dialogueQual === "strong") score += 1;
      if (vals.analysisType === "case") score += 1;
      var rangeTxt = "";
      var recMid = 12;
      if (isFgd) {
        if (score >= 4) { rangeTxt = "4–6 กลุ่มสนทนา (FGDs)"; recMid = 5; }
        else if (score >= 2) { rangeTxt = "6–8 กลุ่มสนทนา (FGDs)"; recMid = 7; }
        else { rangeTxt = "8–12 กลุ่มสนทนา (FGDs · โจทย์กว้าง/หลายบริบท)"; recMid = 10; }
      } else {
        if (score >= 4) { rangeTxt = "9–12 การสัมภาษณ์เชิงลึก (IDIs)"; recMid = 12; }
        else if (score >= 2) { rangeTxt = "12–17 การสัมภาษณ์เชิงลึก (IDIs)"; recMid = 15; }
        else { rangeTxt = "18–30 การสัมภาษณ์เชิงลึก (IDIs · โจทย์กว้าง/ข้ามกลุ่ม)"; recMid = 24; }
      }
      return {
        error: "",
        isQualitative: true,
        infoScore: score,
        qualMethod: vals.qualMethod || "idi",
        rangeTxt: rangeTxt,
        n0: recMid,
        nDeff: recMid,
        nFpc: recMid,
        nFinal: recMid,
        deff: 1.0,
        applyFpc: false,
        popN: 0,
        dropPct: 0,
        detailLine:
          "คะแนนพลังของข้อมูล (Information Power) = " + score + "/5 มิติ → แนะนำวางแผนเก็บเบื้องต้น " + rangeTxt + " และยุติการเก็บเมื่อถึงความอิ่มตัวของข้อมูล (Data Saturation; Hennink & Kaiser, 2022; Malterud et al., 2016)",
        groupBreakdown: rangeTxt,
        finalGroupNote: "เก็บแบบเจาะจง (Purposive) และประเมินความอิ่มตัวต่อเนื่องระหว่างเก็บข้อมูล",
        extraHtml: ""
      };
    }

    var zA = (vals.sided === "one" ? Z_ALPHA_ONE : Z_ALPHA_TWO)[vals.alpha] || 1.96;
    var zB = Z_POWER[vals.power] || 0.84162123;
    var n0 = 0;
    var groupBreakdown = "";
    var detailLine = "";
    var extraHtml = "";
    var err = "";
    var nArmsForFinal = 1;
    var allocRatioForFinal = 1;

    if (pathId === "desc_prop") {
      var P = Number(vals.p);
      var dUse = vals.precMode === "rel" ? P * ((Number(vals.relEps) || 20) / 100) : Number(vals.d);
      if (!(P > 0 && P < 1)) err = "กรุณาใส่ค่าความชุกคาดการณ์ p เป็นทศนิยม 0.005–0.995 (เช่น 25% = 0.25)";
      else if (!(dUse > 0 && dUse < 0.5)) err = "กรุณาใส่ค่าความคลาดเคลื่อน d ให้ถูกต้อง (เช่น 0.05)";
      else {
        var raw1 = (zA * zA * P * (1 - P)) / (dUse * dUse);
        n0 = Math.ceil(raw1);
        detailLine =
          "n = [ (" + zA.toFixed(2) + ")² × " + P.toFixed(3) + " × " + (1 - P).toFixed(3) + " ] / (" + dUse.toFixed(4) + ")² = " + raw1.toFixed(1) + " → ปัดขึ้นเป็น " + n0 + " คน";
        if (vals.precMode !== "rel" && dUse >= P) {
          extraHtml =
            '<div class="ep-dss-pitfall-box">⚠️ <strong>คำเตือนความชุกต่ำ:</strong> ขณะนี้ค่า d (' + dUse.toFixed(3) + ') กว้างเท่ากับหรือมากกว่าความชุก p (' + P.toFixed(3) + ')! ควรลดค่า d ให้เล็กกว่า p หรือสลับไปใช้ความคลาดเคลื่อนสัมพัทธ์ (Relative precision เช่น 20% ของ p)</div>';
        }
      }
    } else if (pathId === "desc_mean") {
      var sig = Number(vals.sigma);
      var dm = Number(vals.dMean);
      if (!(sig > 0 && dm > 0)) err = "กรุณาใส่ค่า SD (σ) > 0 และความคลาดเคลื่อน d > 0";
      else {
        var raw2 = (zA * zA * sig * sig) / (dm * dm);
        n0 = Math.ceil(raw2);
        detailLine =
          "n = [ (" + zA.toFixed(2) + ")² × (" + sig + ")² ] / (" + dm + ")² = " + raw2.toFixed(1) + " → ปัดขึ้นเป็น " + n0 + " คน";
      }
    } else if (pathId === "rct_prop" || pathId === "analytic_cs_prop") {
      var p1 = Number(vals.p1);
      var p2 = Number(vals.p2);
      var r = Math.max(0.25, Number(vals.ratio) || 1);
      if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1)) err = "ค่า p₁ และ p₂ ต้องอยู่ระหว่าง 0.001 ถึง 0.999";
      else if (Math.abs(p1 - p2) < 0.0005) err = "ค่า p₁ และ p₂ ต้องแตกต่างกัน (p₁ ≠ p₂)";
      else {
        var n1 = twoPropN1(p1, p2, r, zA, zB);
        var n2 = Math.ceil(r * n1);
        n0 = n1 + n2;
        nArmsForFinal = 2;
        allocRatioForFinal = r;
        var ratioEst = (p1 / p2).toFixed(2);
        groupBreakdown = "กลุ่มที่ 1 = " + n1 + " คน + กลุ่มที่ 2 = " + n2 + " คน";
        detailLine =
          "เปรียบเทียบ p₁ = " + (p1 * 100).toFixed(1) + "% vs p₂ = " + (p2 * 100).toFixed(1) + "% (" + (pathId === "analytic_cs_prop" ? "PR" : "RR") + " = " + ratioEst + ") → ต้องใช้กลุ่มที่ 1 = " + n1 + " คน และกลุ่มที่ 2 = " + n2 + " คน (รวม " + n0 + " คน)";
      }
    } else if (pathId === "cohort_prop") {
      var p0Coh = Number(vals.p0Cohort);
      var rrCoh = Number(vals.rrVal);
      var rCoh = Math.max(0.25, Number(vals.ratio) || 1);
      var p1Coh = p0Coh * rrCoh;
      if (!(p0Coh > 0 && p0Coh < 1)) err = "อุบัติการณ์กลุ่มไม่สัมผัส (p₀) ต้องอยู่ระหว่าง 0.001 ถึง 0.95";
      else if (!(rrCoh > 0 && Math.abs(rrCoh - 1) >= 0.05 && p1Coh < 1)) err = "ค่า RR ต้องไม่เท่ากับ 1.0 และ p₁ = RR × p₀ ต้องน้อยกว่า 1.0";
      else {
        var nExp = twoPropN1(p1Coh, p0Coh, rCoh, zA, zB);
        var nUnexp = Math.ceil(rCoh * nExp);
        n0 = nExp + nUnexp;
        nArmsForFinal = 2;
        allocRatioForFinal = rCoh;
        groupBreakdown = "สัมผัส = " + nExp + " คน + ไม่สัมผัส = " + nUnexp + " คน";
        detailLine =
          "สูตรที่ 9: p₁ = RR × p₀ = " + rrCoh + " × " + p0Coh + " = " + p1Coh.toFixed(4) + " → แทนสูตรที่ 3 ได้กลุ่มสัมผัส = " + nExp + " คน และไม่สัมผัส = " + nUnexp + " คน (รวม " + n0 + " คน)";
      }
    } else if (pathId === "case_control") {
      var p0 = Number(vals.p0);
      var orV = Number(vals.orVal);
      var rCC = Math.max(1, Math.round(Number(vals.ratio) || 1));
      if (!(p0 > 0 && p0 < 1)) err = "สัดส่วนการสัมผัสปัจจัยในกลุ่มควบคุม (p₀) ต้องอยู่ระหว่าง 0.01 ถึง 0.99";
      else if (!(orV > 0 && Math.abs(orV - 1) >= 0.05)) err = "ค่า Odds Ratio (OR) ต้อง > 0 และไม่เท่ากับ 1.0";
      else {
        var pCase = (orV * p0) / (1 + p0 * (orV - 1));
        var nCase = twoPropN1(pCase, p0, rCC, zA, zB);
        var nCtrl = Math.ceil(rCC * nCase);
        n0 = nCase + nCtrl;
        nArmsForFinal = 2;
        allocRatioForFinal = rCC;
        groupBreakdown = "Cases = " + nCase + " คน + Controls = " + nCtrl + " คน (1:" + rCC + ")";
        detailLine =
          "สูตรที่ 10: จาก p₀(Control) = " + (p0 * 100).toFixed(1) + "% และ OR = " + orV + " → สัดส่วนสัมผัสในกลุ่ม Case p₁ = " + (pCase * 100).toFixed(1) + "% → ต้องใช้ Cases = " + nCase + " คน และ Controls = " + nCtrl + " คน";
        var dimCells = [1, 2, 3, 4, 5, 6].map(function (rk) {
          var nc = twoPropN1(pCase, p0, rk, zA, zB);
          return '<div class="ep-dss-mini-cell ' + (rk === rCC ? "is-picked" : "") + '"><div>1 : ' + rk + '</div><div><strong>' + nc + '</strong> cases</div><div style="color:var(--muted,#64748b);">+' + (nc * rk) + ' ctrls</div></div>';
        }).join("");
        extraHtml =
          '<div class="ep-dss-calc-steps"><strong>📉 ผลของการเพิ่มจำนวน Controls ต่อ Case (Diminishing returns):</strong> การเพิ่มเกิน 4 controls ต่อ 1 case ลดจำนวน case ได้อีกน้อยมาก' +
          '<div class="ep-dss-mini-grid">' + dimCells + '</div></div>';
      }
    } else if (pathId === "rct_mean" || pathId === "analytic_two_means") {
      var m1 = Number(vals.mu1);
      var m2 = Number(vals.mu2);
      var s1 = Number(vals.sd1);
      var s2 = Number(vals.sd2);
      var rM = Math.max(0.25, Number(vals.ratio) || 1);
      var diffM = Math.abs(m1 - m2);
      if (!(s1 > 0 && s2 > 0 && diffM > 0)) err = "ค่า SD ต้อง > 0 และผลต่างค่าเฉลี่ย Δ = |μ₁ − μ₂| ต้อง > 0";
      else {
        var rawM1 = (Math.pow(zA + zB, 2) * (s1 * s1 + (s2 * s2) / rM)) / (diffM * diffM);
        var n1M = Math.ceil(rawM1);
        var n2M = Math.ceil(rM * n1M);
        n0 = n1M + n2M;
        nArmsForFinal = 2;
        allocRatioForFinal = rM;
        groupBreakdown = "กลุ่มที่ 1 = " + n1M + " คน + กลุ่มที่ 2 = " + n2M + " คน";
        detailLine =
          "ผลต่าง Δ = |μ₁ − μ₂| = " + diffM.toFixed(2) + " → (" + zA.toFixed(2) + "+" + zB.toFixed(2) + ")² = " + Math.pow(zA + zB, 2).toFixed(2) + " → ได้ n₁ = " + n1M + " คนต่อกลุ่ม (รวม 2 กลุ่ม = " + n0 + " คน; หมายเหตุ G*Power ใช้ t-distribution อาจมากกว่า 1–2 คน)";
      }
    } else if (pathId === "rct_noninf") {
      var pCom = Number(vals.pCommon);
      var niM = Number(vals.niMargin);
      var zOne = Z_ALPHA_ONE[vals.alpha] || 1.96;
      if (!(pCom > 0 && pCom < 1 && niM > 0 && niM < 0.5)) err = "กรุณาใส่สัดส่วนสำเร็จ p (0.01–0.99) และขอบเขตไม่ด้อยกว่า δ (เช่น 0.10)";
      else {
        var rawNI = (2 * pCom * (1 - pCom) * Math.pow(zOne + zB, 2)) / (niM * niM);
        var nArmNI = Math.ceil(rawNI);
        n0 = nArmNI * 2;
        nArmsForFinal = 2;
        allocRatioForFinal = 1;
        groupBreakdown = "กลุ่มละ " + nArmNI + " คน (รวม 2 แขน = " + n0 + " คน)";
        detailLine =
          "สูตรที่ 5 (α ทางเดียว = " + vals.alpha + ", Z = " + zOne.toFixed(2) + "): n_ต่อกลุ่ม = 2 × " + pCom + " × " + (1 - pCom).toFixed(2) + " × (" + zOne.toFixed(2) + "+" + zB.toFixed(2) + ")² / (" + niM + ")² = " + rawNI.toFixed(1) + " → " + nArmNI + " คนต่อกลุ่ม";
      }
    } else if (pathId === "cluster_rct") {
      var cp1 = Number(vals.p1);
      var cp2 = Number(vals.p2);
      var cm = Math.max(2, Math.round(Number(vals.clusterM) || 20));
      var cicc = Math.max(0.001, Math.min(0.5, Number(vals.icc) || 0.05));
      if (!(cp1 > 0 && cp1 < 1 && cp2 > 0 && cp2 < 1 && Math.abs(cp1 - cp2) >= 0.001)) err = "กรุณาใส่ p₁ และ p₂ ที่ต่างกัน (0.01–0.99)";
      else {
        var nIndArm = twoPropN1(cp1, cp2, 1, zA, zB);
        var cDE = 1 + (cm - 1) * cicc;
        var nClustArm = Math.ceil(nIndArm * cDE);
        var kArm = Math.ceil(nClustArm / cm);
        n0 = nClustArm * 2;
        nArmsForFinal = 2;
        allocRatioForFinal = 1;
        groupBreakdown = kArm + " กลุ่มต่อแขน (แขนละ " + nClustArm + " คน · รวม " + (kArm * 2) + " กลุ่ม)";
        detailLine =
          "สูตรที่ 6: n_รายบุคคล = " + nIndArm + " คน/แขน × DE [1 + (" + cm + "−1)×" + cicc + " = " + cDE.toFixed(2) + "] = " + nClustArm + " คน/แขน → ต้องสุ่มอย่างน้อย k = " + kArm + " รพ.สต./หมู่บ้าน ต่อแขน!";
      }
    } else if (pathId === "paired_mean") {
      var dD = Math.abs(Number(vals.deltaD));
      var sD = Number(vals.sdD);
      if (!(dD > 0 && sD > 0)) err = "ผลต่างเฉลี่ย Δ และ SD ของผลต่าง (σ_d) ต้อง > 0";
      else {
        var raw7 = (Math.pow(zA + zB, 2) * sD * sD) / (dD * dD);
        n0 = Math.ceil(raw7);
        groupBreakdown = n0 + " คน (วัดก่อน–หลังในคนเดิม)";
        detailLine =
          "สูตรที่ 7: n = (" + zA.toFixed(2) + "+" + zB.toFixed(2) + ")² × (" + sD + ")² / (" + dD + ")² = " + raw7.toFixed(1) + " → ปัดขึ้นเป็น " + n0 + " คน (t-distribution ใน G*Power จะได้มากกว่า ~2 คน)";
      }
    } else if (pathId === "survival_hr") {
      var hr = Number(vals.hrVal);
      var pEv = Number(vals.probEvent);
      var rSurv = Math.max(0.25, Number(vals.ratio) || 1);
      if (!(hr > 0 && Math.abs(hr - 1) >= 0.02)) err = "ค่า Hazard Ratio (HR) ต้อง > 0 และไม่เท่ากับ 1.0 (เช่น 0.70 หรือ 1.50)";
      else if (!(pEv > 0.01 && pEv <= 1)) err = "สัดส่วนผู้ที่จะเกิดเหตุการณ์ในช่วงติดตาม P(event) ต้องอยู่ระหว่าง 0.02 ถึง 1.00";
      else {
        var rawE = (Math.pow(1 + rSurv, 2) * Math.pow(zA + zB, 2)) / (rSurv * Math.pow(Math.log(hr), 2));
        var reqE = Math.ceil(rawE);
        n0 = Math.ceil(reqE / pEv);
        nArmsForFinal = 2;
        allocRatioForFinal = rSurv;
        groupBreakdown = "ต้องเกิดเหตุการณ์ E = " + reqE + " ครั้ง → รับเข้า N = " + n0 + " คน";
        detailLine =
          "สูตรที่ 8 (Schoenfeld, 1983): ln(" + hr + ") = " + Math.log(hr).toFixed(4) + " → จำนวนเหตุการณ์ที่ต้องเกิด E = " + rawE.toFixed(1) + " ≈ " + reqE + " ครั้ง ÷ P(event " + (pEv * 100).toFixed(0) + "%) = " + n0 + " คน";
      }
    } else if (pathId === "correlation") {
      var cr = Math.abs(Number(vals.corrR));
      if (!(cr >= 0.05 && cr < 0.99)) err = "ค่าสหสัมพันธ์ |r| ต้องอยู่ระหว่าง 0.05 ถึง 0.98";
      else {
        var C = 0.5 * Math.log((1 + cr) / (1 - cr));
        var raw11 = Math.pow((zA + zB) / C, 2) + 3;
        n0 = Math.ceil(raw11);
        detailLine =
          "สูตรที่ 11: C = 0.5 × ln[(1+" + cr + ")/(1−" + cr + ")] = " + C.toFixed(4) + " → n = ((" + zA.toFixed(2) + "+" + zB.toFixed(2) + ")/" + C.toFixed(4) + ")² + 3 = " + raw11.toFixed(1) + " → " + n0 + " คน";
      }
    } else if (pathId === "diag_accuracy") {
      var se = Number(vals.seVal);
      var sp = Number(vals.spVal);
      var dDg = Number(vals.dDiag);
      var prev = Number(vals.prevDiag);
      if (!(se > 0 && se < 1 && sp > 0 && sp < 1 && dDg > 0 && dDg < 0.3 && prev > 0.005 && prev < 0.995)) {
        err = "กรุณาใส่ค่า Se, Sp, ความชุก (0.01–0.99) และความคลาดเคลื่อน d (เช่น 0.05) ให้ถูกต้อง";
      } else {
        var nDis = Math.ceil((zA * zA * se * (1 - se)) / (dDg * dDg));
        var nNon = Math.ceil((zA * zA * sp * (1 - sp)) / (dDg * dDg));
        var NSe = Math.ceil(nDis / prev);
        var NSp = Math.ceil(nNon / (1 - prev));
        n0 = Math.max(NSe, NSp);
        groupBreakdown = "N_Se = " + NSe + " คน vs N_Sp = " + NSp + " คน → เลือกค่ามากกว่า";
        detailLine =
          "สูตรที่ 12 (Buderer, 1996): ต้องมีผู้ป่วยจริง " + nDis + " คน (ตรวจ N_Se = " + nDis + "/" + prev + " = " + NSe + " คน) และผู้ไม่ป่วยจริง " + nNon + " คน (ตรวจ N_Sp = " + nNon + "/" + (1 - prev).toFixed(2) + " = " + NSp + " คน) → ใช้ค่าสูงสุด = " + n0 + " คน";
      }
    } else if (pathId === "prediction_riley") {
      var Ppar = Math.max(1, Math.round(Number(vals.predParams) || 15));
      var phi = Number(vals.predPrev);
      var pctMax = Number(vals.predPctMaxR2) || 15;
      var S = Number(vals.shrinkage) || 0.90;
      if (!(phi > 0.01 && phi < 0.99 && pctMax > 1 && pctMax < 90 && S >= 0.8 && S < 0.99)) {
        err = "กรุณาใส่ความชุกผลลัพธ์ (0.02–0.98), % ของ max R²_CS (5–80%) และ Shrinkage S (เช่น 0.90)";
      } else {
        var maxR2 = 1 - Math.pow(Math.pow(phi, phi) * Math.pow(1 - phi, 1 - phi), 2);
        var r2cs = (pctMax / 100) * maxR2;
        var nCrit1 = Math.ceil(Math.pow(1.96 / 0.05, 2) * phi * (1 - phi));
        var nCrit2 = Math.ceil(Ppar / ((S - 1) * Math.log(1 - r2cs / S)));
        var sOpt = r2cs / (r2cs + 0.05 * maxR2);
        var nCrit3 = Math.ceil(Ppar / ((sOpt - 1) * Math.log(1 - r2cs / sOpt)));
        var n10Epv = Math.ceil((10 * Ppar) / phi);
        n0 = Math.max(nCrit1, nCrit2, nCrit3);
        var eventsExp = Math.round(n0 * phi);
        groupBreakdown = "สูงสุดจาก 3 เกณฑ์ Riley = " + n0 + " คน (~" + eventsExp + " เหตุการณ์)";
        detailLine =
          "สูตรที่ 13 (Riley et al., 2020): max(R²_CS) = " + maxR2.toFixed(3) + " → R²_CS ที่คาด = " + r2cs.toFixed(3) + " → เกณฑ์ความแม่นความเสี่ยงรวม = " + nCrit1 + " คน · เกณฑ์ Shrinkage (≥" + S + ") = " + nCrit2 + " คน · เกณฑ์ Optimism (≤0.05) = " + nCrit3 + " คน → เลือกค่ามากที่สุด = " + n0 + " คน";
        extraHtml =
          '<div class="ep-dss-calc-steps"><strong>🔍 เปรียบเทียบเกณฑ์ของ Riley et al. (2020) กับกฎ 10 EPV เดิม:</strong>' +
          '<div style="margin-top:4px;">• กฎ 10 EPV อย่างเดียวจะได้ ' + (10 * Ppar) + ' เหตุการณ์ = <strong>' + n10Epv + ' คน</strong> ' +
          (n0 > n10Epv ? '(น้อยกว่าเกณฑ์ Shrinkage ที่ต้องการ <strong>' + n0 + ' คน</strong> จึงเสี่ยง Overfitting!)' : '(เกณฑ์ Riley ใช้ ' + n0 + ' คน)') + '</div></div>';
      }
    } else if (pathId === "pilot_study") {
      if (vals.pilotMode === "retention") {
        var rp = Number(vals.retP);
        var rd = Number(vals.retD);
        if (!(rp > 0 && rp < 1 && rd > 0 && rd < 0.4)) err = "กรุณาใส่อัตราคงอยู่ที่คาด (เช่น 0.80) และความแม่นยำ d (เช่น 0.10)";
        else {
          n0 = Math.ceil((zA * zA * rp * (1 - rp)) / (rd * rd));
          groupBreakdown = "ประมาณอัตราคงอยู่ ±" + (rd * 100).toFixed(0) + "%";
          detailLine = "ใช้สูตรที่ 1 ประมาณอัตราคงอยู่ (" + (rp * 100).toFixed(0) + "% ± " + (rd * 100).toFixed(0) + "%) → ต้องใช้ทั้งหมด " + n0 + " คน";
        }
      } else {
        var arms = Math.max(1, Math.round(Number(vals.pilotArms) || 2));
        var perArm = Math.max(8, Math.round(Number(vals.pilotPerArm) || 12));
        n0 = arms * perArm;
        groupBreakdown = arms + " กลุ่ม × " + perArm + " คน/กลุ่ม (กฎ Julious, 2005)";
        detailLine = "งานนำร่องไม่คำนวณ Power ทดสอบประสิทธิผล! ใช้หลักความเป็นไปได้และการประมาณค่า SD เบื้องต้น " + perArm + " คนต่อกลุ่ม × " + arms + " กลุ่ม = " + n0 + " คน";
      }
    }

    if (err) return { error: err };

    // Recommended Adjustment Sequence (V2 Section 4.3.12):
    // Base Formula (with unequal allocation) -> Design Effect (DE) -> FPC -> Attrition n/(1-d) LAST!
    var deff = pathId === "cluster_rct" ? 1.0 : Math.max(1.0, Math.min(6.0, Number(vals.deff) || 1.0));
    var nDeff = Math.ceil(n0 * deff);
    var popN = Math.max(20, Math.round(Number(vals.popN) || 2000));
    var applyFpc = Boolean(vals.useFpc) && popN > 0;
    var nFpc = applyFpc ? Math.ceil(nDeff / (1 + (nDeff - 1) / popN)) : nDeff;
    var dropQ = Math.max(0, Math.min(0.6, (Number(vals.dropoutPct) || 0) / 100));
    var nFinal = Math.ceil(nFpc / (1 - dropQ));

    var finalGroupNote = groupBreakdown;
    if (nArmsForFinal === 2 && nFinal !== n0) {
      var f1 = Math.ceil(nFinal / (1 + allocRatioForFinal));
      var f2 = Math.ceil(allocRatioForFinal * f1);
      nFinal = f1 + f2;
      if (pathId === "case_control") finalGroupNote = "เก็บจริงสุทธิ: Cases " + f1 + " + Controls " + f2 + " คน";
      else if (pathId === "cluster_rct") {
        var cmFinal = Math.max(2, Math.round(Number(vals.clusterM) || 20));
        var kFin = Math.ceil(f1 / cmFinal);
        finalGroupNote = "เก็บจริงสุทธิ: แขนละ " + f1 + " คน (" + kFin + " กลุ่มต่อแขน · รวม " + (kFin * 2) + " กลุ่ม)";
      } else {
        finalGroupNote = "เก็บจริงสุทธิ: กลุ่มที่ 1 = " + f1 + " คน + กลุ่มที่ 2 = " + f2 + " คน";
      }
    }

    return {
      error: "",
      isQualitative: false,
      n0: n0,
      deff: deff,
      nDeff: nDeff,
      applyFpc: applyFpc,
      popN: popN,
      nFpc: nFpc,
      dropPct: Math.round(dropQ * 100),
      nFinal: nFinal,
      detailLine: detailLine,
      groupBreakdown: groupBreakdown,
      finalGroupNote: finalGroupNote,
      extraHtml: extraHtml
    };
  }

  function renderSynthesisTree(container, opts) {
    if (!container) return;
    var onJumpEp = opts && typeof opts.onJumpEp === "function" ? opts.onJumpEp : null;
    var onOpenLightbox = opts && typeof opts.onOpenLightbox === "function" ? opts.onOpenLightbox : null;
    var initPathId = (opts && opts.initialPathId && PATHWAYS[opts.initialPathId]) ? opts.initialPathId : "desc_prop";
    var initBase = PATHWAYS[initPathId] || PATHWAYS.desc_prop;

    var state = {
      viewTab: "wizard", // 'wizard' | 'map' | 'matrix'
      activePreset: opts && opts.initialPatch ? "" : "v2_ht_survey",
      pathId: initBase.id,
      showDeCalc: false,
      vals: Object.assign({}, initBase.defaults, (opts && opts.initialPatch) || {})
    };

    function selectPathway(nextPathId, customPatch, presetId) {
      var pObj = PATHWAYS[nextPathId] || PATHWAYS.desc_prop;
      state.pathId = pObj.id;
      state.activePreset = presetId || "";
      state.vals = Object.assign({}, pObj.defaults, customPatch || {});
      draw();
    }

    function buildMethodsParagraph(pObj, calc) {
      if (!calc || calc.error) return "";
      if (calc.isQualitative) {
        return (
          "การศึกษานี้ใช้รูปแบบการวิจัยเชิงคุณภาพ (" + (calc.qualMethod === "fgd" ? "การสนทนากลุ่ม FGD" : "การสัมภาษณ์เชิงลึก IDI") +
          ") คัดเลือกผู้ให้ข้อมูลแบบเจาะจง (Purposive sampling) กำหนดขนาดตัวอย่างเบื้องต้นจำนวน " + calc.rangeTxt +
          " โดยพิจารณาจากหลักพลังของข้อมูล (Information power 5 มิติ; Malterud et al., 2016) ร่วมกับหลักฐานเชิงประจักษ์ด้านความอิ่มตัวของข้อมูล (Data saturation; Hennink & Kaiser, 2022) และจะยุติการเก็บข้อมูลเมื่อไม่พบประเด็นหลักใหม่เพิ่มเติม วิเคราะห์ข้อมูลเชิงประเด็น (Thematic analysis) และรายงานตามแนวทาง COREQ"
        );
      }
      var alphaTxt = state.vals.alpha || "0.05";
      var sideTxt = state.vals.sided === "one" ? "ทางเดียว" : "สองทาง";
      var base =
        "รูปแบบการศึกษาเป็น " + pObj.studyDesign +
        " คำนวณขนาดตัวอย่างยึดวัตถุประสงค์หลักข้อเดียว (" + pObj.statGoal + ") ด้วย" + pObj.formulaNum + " (" + pObj.formulaText + ")" +
        " กำหนดระดับนัยสำคัญ" + sideTxt + " α = " + alphaTxt +
        (pObj.group === "exp" || pObj.group === "analytic" ? " และอำนาจการทดสอบ (Power) ร้อยละ " + Math.round(Number(state.vals.power || 0.8) * 100) : "") +
        " โดยอ้างอิงค่าตั้งต้นจาก [ระบุงานวิจัยก่อนหน้า/สถิติ รพ.สต.] ได้ขนาดตัวอย่างตั้งต้น " + calc.n0 + " คน" +
        (calc.deff > 1 ? " ปรับขยายด้วยตัวคูณจากการสุ่มเป็นกลุ่ม (Design Effect = " + calc.deff.toFixed(2) + ") ได้ " + calc.nDeff + " คน" : "") +
        (calc.applyFpc ? " ปรับประชากรขนาดเล็ก (FPC, N = " + calc.popN + ") ได้ " + calc.nFpc + " คน" : "") +
        (calc.dropPct > 0 ? " และเผื่อการสูญหาย/ไม่ตอบกลับร้อยละ " + calc.dropPct + " ด้วยการหารด้วย (1 − " + (calc.dropPct / 100).toFixed(2) + ") เป็นขั้นสุดท้าย จึงต้องรับเข้าศึกษาทั้งหมด " + calc.nFinal + " คน" : " รวมต้องศึกษาทั้งหมด " + calc.nFinal + " คน") +
        (calc.finalGroupNote ? " (" + calc.finalGroupNote + ")" : "") + ".";
      return base;
    }

    function renderBranchLeaf(pid) {
      var p = PATHWAYS[pid];
      var sel = state.pathId === pid;
      return (
        '<button type="button" class="ep-dss-leaf-btn ' + (sel ? "is-selected" : "") + '" data-pick-path="' + esc(pid) + '">' +
          '<div class="ep-dss-leaf-top">' +
            '<span class="ep-dss-leaf-code">' + esc(p.code) + '</span>' +
            '<span class="ep-dss-leaf-var">' + esc(p.varBadge) + '</span>' +
          '</div>' +
          '<div class="ep-dss-leaf-name">' + esc(p.shortTitle) + '</div>' +
          '<div class="ep-dss-leaf-formula">' + esc(p.formulaText) + '</div>' +
        '</button>'
      );
    }

    function renderVisualMapSection(includeFigure2) {
      return (
        (includeFigure2 ? renderFigureCardHtml("designTree") : "") +
        '<div class="ep-dss-map-card">' +
          '<div class="ep-dss-map-head">' +
            '<h4>🌳 ผังตัดสินใจครบทุกกิ่ง (4 สายหลัก · 15 เส้นทาง: สูตรที่ 1–13 + Pilot + เชิงคุณภาพ) — รูปแบบการศึกษากำหนดสูตร (Design Dictates the Formula)</h4>' +
            '<span>คลิกกล่องใดก็ได้เพื่อเปิดเครื่องคำนวณและวิธีแทนค่าด้านล่างทันที</span>' +
          '</div>' +
          '<div class="ep-dss-branches-grid">' +
            '<div class="ep-dss-branch-col is-desc">' +
              '<div class="ep-dss-bcol-head">' +
                '<span class="ep-dss-bcol-tag">กิ่งที่ 1 · บรรยาย / ประมาณค่า</span>' +
                '<div class="ep-dss-bcol-title">ภาคตัดขวางเชิงพรรณนา (Precision d)</div>' +
                '<div class="ep-dss-bcol-rule">ถามว่า “มีเท่าไร” · ยึดความแม่นยำที่ยอมรับได้ <strong>(±d)</strong> · ไม่ใช้ Power</div>' +
              '</div>' +
              renderBranchLeaf("desc_prop") +
              renderBranchLeaf("desc_mean") +
            '</div>' +
            '<div class="ep-dss-branch-col is-exp">' +
              '<div class="ep-dss-bcol-head">' +
                '<span class="ep-dss-bcol-tag">กิ่งที่ 2 · ทดสอบผล: ผู้วิจัยกำหนดปัจจัย</span>' +
                '<div class="ep-dss-bcol-title">งานเชิงทดลอง (RCT / Cluster / กึ่งทดลอง)</div>' +
                '<div class="ep-dss-bcol-rule">ถามว่า “ได้ผลหรือไม่” · กำหนด <strong>MCID / δ / HR</strong> + <strong>Power (1−β)</strong></div>' +
              '</div>' +
              renderBranchLeaf("rct_prop") +
              renderBranchLeaf("rct_mean") +
              renderBranchLeaf("rct_noninf") +
              renderBranchLeaf("cluster_rct") +
              renderBranchLeaf("paired_mean") +
              renderBranchLeaf("survival_hr") +
            '</div>' +
            '<div class="ep-dss-branch-col is-analytic">' +
              '<div class="ep-dss-bcol-head">' +
                '<span class="ep-dss-bcol-tag">กิ่งที่ 3 · ทดสอบผล: งานเชิงสังเกต</span>' +
                '<div class="ep-dss-bcol-title">Cohort · Case-Control · ภาคตัดขวางวิเคราะห์</div>' +
                '<div class="ep-dss-bcol-rule">ถามว่า “สัมพันธ์กันหรือไม่” · แยกตามทิศทางเริ่มศึกษา <strong>(RR · OR · PR · r)</strong></div>' +
              '</div>' +
              renderBranchLeaf("cohort_prop") +
              renderBranchLeaf("case_control") +
              renderBranchLeaf("analytic_cs_prop") +
              renderBranchLeaf("analytic_two_means") +
              renderBranchLeaf("correlation") +
            '</div>' +
            '<div class="ep-dss-branch-col is-special">' +
              '<div class="ep-dss-bcol-head">' +
                '<span class="ep-dss-bcol-tag">กิ่งที่ 4 · วินิจฉัย · ทำนาย · นำร่อง · คุณภาพ</span>' +
                '<div class="ep-dss-bcol-title">วัตถุประสงค์เฉพาะทาง (Q1 กิ่งพิเศษ)</div>' +
                '<div class="ep-dss-bcol-rule">ความแม่นการตรวจ · ป้องกัน Overfitting (Riley) · กฎ 12 คน · ความอิ่มตัวข้อมูล</div>' +
              '</div>' +
              renderBranchLeaf("diag_accuracy") +
              renderBranchLeaf("prediction_riley") +
              renderBranchLeaf("pilot_study") +
              renderBranchLeaf("qualitative_sat") +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderInputsHtml(pObj) {
      var v = state.vals;
      var pid = pObj.id;
      var html = [];

      if (pid === "qualitative_sat") {
        html.push(
          '<div class="ep-dss-field span-2">' +
            '<label>วิธีเก็บข้อมูลเชิงคุณภาพหลัก</label>' +
            '<select data-in-redraw="qualMethod">' +
              '<option value="idi" ' + (v.qualMethod === "idi" ? "selected" : "") + '>สัมภาษณ์เชิงลึก รายบุคคล (In-depth Interview: IDI — อิ่มตัวราว 9–17 ราย)</option>' +
              '<option value="fgd" ' + (v.qualMethod === "fgd" ? "selected" : "") + '>สนทนากลุ่ม (Focus Group Discussion: FGD — อิ่มตัวราว 4–8 กลุ่ม)</option>' +
            '</select>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>1. ขอบเขตของวัตถุประสงค์ (Study Aim)</label>' +
            '<select data-in="aimScope">' +
              '<option value="narrow" ' + (v.aimScope === "narrow" ? "selected" : "") + '>แคบและชัดเจน (ใช้คนน้อยลง)</option>' +
              '<option value="broad" ' + (v.aimScope === "broad" ? "selected" : "") + '>กว้างและซับซ้อน (ต้องใช้คนมากขึ้น)</option>' +
            '</select>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>2. ความเฉพาะของกลุ่มตัวอย่าง (Sample Specificity)</label>' +
            '<select data-in="sampleSpec">' +
              '<option value="dense" ' + (v.sampleSpec === "dense" ? "selected" : "") + '>กลุ่มเฉพาะเจาะจง คล้ายกันสูง</option>' +
              '<option value="varied" ' + (v.sampleSpec === "varied" ? "selected" : "") + '>หลากหลายบริบท / หลายพื้นที่</option>' +
            '</select>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>3. การใช้ทฤษฎีที่มีอยู่รองรับ (Established Theory)</label>' +
            '<select data-in="theoryUse">' +
              '<option value="applied" ' + (v.theoryUse === "applied" ? "selected" : "") + '>มีกรอบทฤษฎีชัดเจนรองรับ</option>' +
              '<option value="none" ' + (v.theoryUse === "none" ? "selected" : "") + '>สำรวจบุกเบิก ไม่ใช้ทฤษฎีตั้งต้น</option>' +
            '</select>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>4. คุณภาพบทสนทนา (Quality of Dialogue)</label>' +
            '<select data-in="dialogueQual">' +
              '<option value="strong" ' + (v.dialogueQual === "strong" ? "selected" : "") + '>ผู้วิจัยเชี่ยวชาญ สนทนาได้ลึก</option>' +
              '<option value="weak" ' + (v.dialogueQual === "weak" ? "selected" : "") + '>ผู้สัมภาษณ์มือใหม่ / ประเด็นเปราะบาง</option>' +
            '</select>' +
          '</div>' +
          '<div class="ep-dss-field span-2">' +
            '<label>5. กลยุทธ์การวิเคราะห์ (Analysis Strategy — Malterud et al., 2016)</label>' +
            '<select data-in="analysisType">' +
              '<option value="case" ' + (v.analysisType === "case" ? "selected" : "") + '>วิเคราะห์เชิงลึกในกลุ่มเดียว (In-depth thematic)</option>' +
              '<option value="crosscase" ' + (v.analysisType === "crosscase" ? "selected" : "") + '>เปรียบเทียบข้ามหลายกลุ่มย่อย (Cross-case analysis — ใช้คนมากขึ้น)</option>' +
            '</select>' +
          '</div>'
        );
        return html.join("");
      }

      if (pid !== "prediction_riley" && pid !== "pilot_study") {
        if (pid === "rct_noninf") {
          html.push(
            '<div class="ep-dss-field">' +
              '<label>ระดับนัยสำคัญทางเดียว α (One-sided)</label>' +
              '<select data-in="alpha">' +
                '<option value="0.025" ' + (v.alpha === "0.025" ? "selected" : "") + '>α ทางเดียว = 0.025 (Z = 1.96 · มาตรฐาน CONSORT)</option>' +
                '<option value="0.05" ' + (v.alpha === "0.05" ? "selected" : "") + '>α ทางเดียว = 0.05 (Z = 1.645)</option>' +
              '</select>' +
            '</div>'
          );
        } else {
          html.push(
            '<div class="ep-dss-field">' +
              '<label>ระดับนัยสำคัญสองทาง α (Confidence)</label>' +
              '<select data-in="alpha">' +
                '<option value="0.10" ' + (v.alpha === "0.10" ? "selected" : "") + '>α = 0.10 (90% CI · Z = 1.645)</option>' +
                '<option value="0.05" ' + (v.alpha === "0.05" ? "selected" : "") + '>α = 0.05 (95% CI · Z = 1.96)</option>' +
                '<option value="0.01" ' + (v.alpha === "0.01" ? "selected" : "") + '>α = 0.01 (99% CI · Z = 2.576)</option>' +
              '</select>' +
            '</div>'
          );
        }

        if (pObj.group === "exp" || pObj.group === "analytic") {
          html.push(
            '<div class="ep-dss-field">' +
              '<label>อำนาจการทดสอบ Power (1 − β)</label>' +
              '<select data-in="power">' +
                '<option value="0.80" ' + (v.power === "0.80" ? "selected" : "") + '>Power 80% (Z = 0.84 · มาตรฐาน)</option>' +
                '<option value="0.85" ' + (v.power === "0.85" ? "selected" : "") + '>Power 85% (Z = 1.04)</option>' +
                '<option value="0.90" ' + (v.power === "0.90" ? "selected" : "") + '>Power 90% (Z = 1.28)</option>' +
                '<option value="0.95" ' + (v.power === "0.95" ? "selected" : "") + '>Power 95% (Z = 1.645)</option>' +
              '</select>' +
            '</div>'
          );
        } else {
          html.push(
            '<div class="ep-dss-field">' +
              '<label>หลักคิดของสูตรนี้</label>' +
              '<input type="text" value="ความแม่นยำ (Precision ±d) ไม่ใช้ Power" disabled>' +
            '</div>'
          );
        }
      }

      if (pid === "desc_prop") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ความชุกคาดการณ์ p (ทศนิยม 0–1)</label>' +
            '<input type="number" step="0.01" min="0.005" max="0.99" data-in="p" value="' + esc(v.p) + '">' +
            '<small>เช่น 25% = 0.25 (ไม่มีข้อมูลเก่าใส่ 0.50)</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ชนิดความคลาดเคลื่อนที่ยอมรับได้</label>' +
            '<select data-in-redraw="precMode">' +
              '<option value="abs" ' + (v.precMode !== "rel" ? "selected" : "") + '>สัมบูรณ์ Absolute (±d จุดร้อยละ)</option>' +
              '<option value="rel" ' + (v.precMode === "rel" ? "selected" : "") + '>สัมพัทธ์ Relative (% ของค่า p · เมื่อโรคพบน้อย)</option>' +
            '</select>' +
          '</div>' +
          (v.precMode === "rel"
            ? '<div class="ep-dss-field span-2">' +
                '<label>ความคลาดเคลื่อนสัมพัทธ์ (% ของค่า p เช่น 20%)</label>' +
                '<input type="number" step="5" min="5" max="50" data-in="relEps" value="' + esc(v.relEps || 20) + '">' +
                '<small>d = (ร้อยละสัมพัทธ์ / 100) × p</small>' +
              '</div>'
            : '<div class="ep-dss-field span-2">' +
                '<label>ความคลาดเคลื่อนสัมบูรณ์ d (ทศนิยม 0–1)</label>' +
                '<input type="number" step="0.005" min="0.002" max="0.30" data-in="d" value="' + esc(v.d) + '">' +
                '<small>เช่น ±5 จุดร้อยละ = 0.05 (ต้องเลือก d ให้เล็กกว่า p เสมอ)</small>' +
              '</div>')
        );
      } else if (pid === "desc_mean") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ส่วนเบี่ยงเบนมาตรฐาน (SD, σ)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="sigma" value="' + esc(v.sigma) + '">' +
            '<small>เช่น SBP SD = 15 mmHg</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความคลาดเคลื่อนที่ยอมรับได้ (±d)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="dMean" value="' + esc(v.dMean) + '">' +
            '<small>เช่น ±2 mmHg (หน่วยเดียวกับ σ)</small>' +
          '</div>'
        );
      } else if (pid === "rct_prop" || pid === "analytic_cs_prop") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>' + (pid === "rct_prop" ? "สัดส่วนผลลัพธ์กลุ่มทดลอง (p₁)" : "ความชุกในกลุ่มสัมผัสปัจจัย (p₁)") + '</label>' +
            '<input type="number" step="0.01" min="0.005" max="0.995" data-in="p1" value="' + esc(v.p1) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>' + (pid === "rct_prop" ? "สัดส่วนผลลัพธ์กลุ่มควบคุม (p₂)" : "ความชุกในกลุ่มไม่สัมผัสปัจจัย (p₂)") + '</label>' +
            '<input type="number" step="0.01" min="0.005" max="0.995" data-in="p2" value="' + esc(v.p2) + '">' +
          '</div>' +
          '<div class="ep-dss-field span-2">' +
            '<label>อัตราส่วนขนาดกลุ่ม r = n₂ / n₁ (แบ่งเท่ากัน 1:1 ใส่ 1)</label>' +
            '<input type="number" step="0.5" min="0.5" max="5" data-in="ratio" value="' + esc(v.ratio) + '">' +
          '</div>'
        );
      } else if (pid === "cohort_prop") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>อุบัติการณ์ในกลุ่มไม่สัมผัสปัจจัย (p₀)</label>' +
            '<input type="number" step="0.01" min="0.005" max="0.90" data-in="p0Cohort" value="' + esc(v.p0Cohort) + '">' +
            '<small>เช่น 5% = 0.05</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความเสี่ยงสัมพัทธ์ที่ต้องการตรวจจับ (RR)</label>' +
            '<input type="number" step="0.1" min="0.2" max="20" data-in="rrVal" value="' + esc(v.rrVal) + '">' +
            '<small>สูตรที่ 9 แปลง p₁ = RR × p₀ เข้าสูตรที่ 3</small>' +
          '</div>' +
          '<div class="ep-dss-field span-2">' +
            '<label>อัตราส่วนกลุ่มไม่สัมผัส ต่อ กลุ่มสัมผัส (r)</label>' +
            '<input type="number" step="0.5" min="0.5" max="5" data-in="ratio" value="' + esc(v.ratio) + '">' +
          '</div>'
        );
      } else if (pid === "case_control") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>สัดส่วนการสัมผัสปัจจัยในกลุ่มควบคุม (p₀)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.95" data-in="p0" value="' + esc(v.p0) + '">' +
            '<small>⚠️ ใส่สัดส่วนของปัจจัยใน Control ไม่ใช่ความชุกโรค!</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>Odds Ratio (OR) ที่ต้องการตรวจจับ</label>' +
            '<input type="number" step="0.1" min="0.2" max="20" data-in="orVal" value="' + esc(v.orVal) + '">' +
          '</div>' +
          '<div class="ep-dss-field span-2">' +
            '<label>จำนวน Controls ต่อ 1 Case (r)</label>' +
            '<select data-in="ratio">' +
              '<option value="1" ' + (Number(v.ratio) === 1 ? "selected" : "") + '>1 : 1 (Controls เท่ากับ Cases)</option>' +
              '<option value="2" ' + (Number(v.ratio) === 2 ? "selected" : "") + '>2 : 1 (ลดจำนวน Case ที่หายากได้มาก)</option>' +
              '<option value="3" ' + (Number(v.ratio) === 3 ? "selected" : "") + '>3 : 1</option>' +
              '<option value="4" ' + (Number(v.ratio) === 4 ? "selected" : "") + '>4 : 1 (เพดานสูงสุดที่คุ้มค่า — เกินนี้ลด Case ได้น้อยมาก)</option>' +
            '</select>' +
          '</div>'
        );
      } else if (pid === "rct_mean" || pid === "analytic_two_means") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ค่าเฉลี่ยกลุ่มที่ 1 (μ₁)</label>' +
            '<input type="number" step="0.1" data-in="mu1" value="' + esc(v.mu1) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ค่าเฉลี่ยกลุ่มที่ 2 (μ₂ · ผลต่าง Δ = MCID)</label>' +
            '<input type="number" step="0.1" data-in="mu2" value="' + esc(v.mu2) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>SD กลุ่มที่ 1 (σ₁)</label>' +
            '<input type="number" step="0.1" min="0.05" data-in="sd1" value="' + esc(v.sd1) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>SD กลุ่มที่ 2 (σ₂)</label>' +
            '<input type="number" step="0.1" min="0.05" data-in="sd2" value="' + esc(v.sd2) + '">' +
          '</div>'
        );
      } else if (pid === "rct_noninf") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>สัดส่วนสำเร็จที่คาดว่าเท่ากันทั้งสองวิธี (p)</label>' +
            '<input type="number" step="0.01" min="0.05" max="0.98" data-in="pCommon" value="' + esc(v.pCommon) + '">' +
            '<small>เช่น คุมโรคได้ 85% = 0.85</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ขอบเขตความไม่ด้อยกว่า (Margin δ)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.30" data-in="niMargin" value="' + esc(v.niMargin) + '">' +
            '<small>เช่น ยอมให้ด้อยกว่าไม่เกิน 10% = 0.10</small>' +
          '</div>'
        );
      } else if (pid === "cluster_rct") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>สัดส่วนผลลัพธ์กลุ่มทดลอง (p₁)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.99" data-in="p1" value="' + esc(v.p1) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>สัดส่วนผลลัพธ์กลุ่มควบคุม (p₂)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.99" data-in="p2" value="' + esc(v.p2) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>จำนวนคนเฉลี่ยต่อกลุ่ม/รพ.สต. (m)</label>' +
            '<input type="number" step="1" min="2" max="500" data-in="clusterM" value="' + esc(v.clusterM) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ค่าสหสัมพันธ์ภายในกลุ่ม (ICC · มัก 0.005–0.30)</label>' +
            '<input type="number" step="0.005" min="0.001" max="0.50" data-in="icc" value="' + esc(v.icc) + '">' +
          '</div>'
        );
      } else if (pid === "paired_mean") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ผลต่างค่าเฉลี่ยก่อน–หลังที่คาด (Δ)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="deltaD" value="' + esc(v.deltaD) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>SD ของผลต่างก่อน–หลัง (σ_d)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="sdD" value="' + esc(v.sdD) + '">' +
            '<small>⚠️ ต้องใช้ SD ของผลต่าง ไม่ใช่ SD ครั้งเดียว!</small>' +
          '</div>'
        );
      } else if (pid === "survival_hr") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>Hazard Ratio (HR) ที่ต้องการตรวจจับ</label>' +
            '<input type="number" step="0.05" min="0.10" max="10" data-in="hrVal" value="' + esc(v.hrVal) + '">' +
            '<small>เช่น ลดความเสี่ยงเหลือ 0.70 เท่า</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>สัดส่วนผู้ที่จะเกิดเหตุการณ์ในช่วงติดตาม P(event)</label>' +
            '<input type="number" step="0.05" min="0.02" max="1.00" data-in="probEvent" value="' + esc(v.probEvent) + '">' +
            '<small>เช่น คาดเกิดเหตุการณ์ 40% = 0.40</small>' +
          '</div>'
        );
      } else if (pid === "correlation") {
        html.push(
          '<div class="ep-dss-field span-2">' +
            '<label>ค่าสหสัมพันธ์ |r| ที่คาดหวัง (เช่น 0.30)</label>' +
            '<input type="number" step="0.05" min="0.05" max="0.95" data-in="corrR" value="' + esc(v.corrR) + '">' +
          '</div>'
        );
      } else if (pid === "diag_accuracy") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ความไวที่คาด Sensitivity (Se)</label>' +
            '<input type="number" step="0.01" min="0.10" max="0.99" data-in="seVal" value="' + esc(v.seVal) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความจำเพาะที่คาด Specificity (Sp)</label>' +
            '<input type="number" step="0.01" min="0.10" max="0.99" data-in="spVal" value="' + esc(v.spVal) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความคลาดเคลื่อนที่ยอมรับได้ (±d)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.20" data-in="dDiag" value="' + esc(v.dDiag) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความชุกของโรคในกลุ่มที่จะตรวจ (Prevalence)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.95" data-in="prevDiag" value="' + esc(v.prevDiag) + '">' +
            '<small>เช่น 20% = 0.20</small>' +
          '</div>'
        );
      } else if (pid === "prediction_riley") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>จำนวนพารามิเตอร์ที่จะพิจารณา (P)</label>' +
            '<input type="number" step="1" min="1" max="100" data-in="predParams" value="' + esc(v.predParams) + '">' +
            '<small>เช่น 15 พารามิเตอร์</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความชุกของผลลัพธ์ (Outcome prevalence φ)</label>' +
            '<input type="number" step="0.01" min="0.02" max="0.90" data-in="predPrev" value="' + esc(v.predPrev) + '">' +
            '<small>เช่น 10% = 0.10</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>% ของ max(R²_CS) ที่คาดว่าอธิบายได้</label>' +
            '<input type="number" step="1" min="5" max="60" data-in="predPctMaxR2" value="' + esc(v.predPctMaxR2) + '">' +
            '<small>เมื่อไม่มีข้อมูลเก่า นิยมตั้งอย่างระมัดระวัง 15%</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ค่าความหดตัวเป้าหมาย (Shrinkage S)</label>' +
            '<input type="number" step="0.01" min="0.80" max="0.95" data-in="shrinkage" value="' + esc(v.shrinkage) + '">' +
            '<small>มาตรฐาน Riley et al. (2020) ใช้ S = 0.90</small>' +
          '</div>'
        );
      } else if (pid === "pilot_study") {
        html.push(
          '<div class="ep-dss-field span-2">' +
            '<label>หลักคิดของการศึกษานำร่อง (Pilot Study)</label>' +
            '<select data-in-redraw="pilotMode">' +
              '<option value="rule12" ' + (v.pilotMode !== "retention" ? "selected" : "") + '>กฎ 12 คนต่อกลุ่มของ Julious (2005) — เมื่อไม่มีข้อมูลเดิม</option>' +
              '<option value="retention" ' + (v.pilotMode === "retention" ? "selected" : "") + '>ประมาณอัตราการคงอยู่/รับเข้าด้วยความแม่นยำ ±d (ใช้สูตรที่ 1)</option>' +
            '</select>' +
          '</div>' +
          (v.pilotMode === "retention"
            ? '<div class="ep-dss-field">' +
                '<label>อัตราการคงอยู่ที่คาดหวัง (p)</label>' +
                '<input type="number" step="0.05" min="0.10" max="0.98" data-in="retP" value="' + esc(v.retP || 0.80) + '">' +
              '</div>' +
              '<div class="ep-dss-field">' +
                '<label>ความแม่นยำที่ต้องการ (±d)</label>' +
                '<input type="number" step="0.02" min="0.02" max="0.25" data-in="retD" value="' + esc(v.retD || 0.10) + '">' +
              '</div>'
            : '<div class="ep-dss-field">' +
                '<label>จำนวนกลุ่มในการศึกษานำร่อง</label>' +
                '<input type="number" step="1" min="1" max="6" data-in="pilotArms" value="' + esc(v.pilotArms || 2) + '">' +
              '</div>' +
              '<div class="ep-dss-field">' +
                '<label>จำนวนคนต่อกลุ่ม (มาตรฐาน = 12)</label>' +
                '<input type="number" step="1" min="8" max="50" data-in="pilotPerArm" value="' + esc(v.pilotPerArm || 12) + '">' +
              '</div>')
        );
      }

      return html.join("");
    }

    function updateCalcReadoutOnly() {
      var pObj = PATHWAYS[state.pathId] || PATHWAYS.desc_prop;
      var calc = computeSampleSize(pObj.id, state.vals);
      var outWrap = container.querySelector("#epDssCalcLiveOut");
      if (!outWrap) return;

      if (calc.error) {
        outWrap.innerHTML = '<div class="ep-dss-pitfall-box">⚠️ ' + esc(calc.error) + '</div>';
        return;
      }

      var methodsTxt = buildMethodsParagraph(pObj, calc);
      if (calc.isQualitative) {
        outWrap.innerHTML =
          '<div class="ep-dss-n-box is-final" style="padding:14px 16px;">' +
            '<span class="ep-dss-n-lbl">แผนขนาดตัวอย่างเชิงคุณภาพที่แนะนำ (Saturation &amp; Information Power)</span>' +
            '<span class="ep-dss-n-val" style="font-size:21px;">' + esc(calc.rangeTxt) + '</span>' +
            '<span class="ep-dss-n-sub">Information Power = ' + calc.infoScore + ' / 5 มิติ (ยิ่งคะแนนสูง ยิ่งใช้จำนวนรายน้อยลง)</span>' +
          '</div>' +
          '<div class="ep-dss-calc-steps"><div><strong>เหตุผลประกอบโครงร่าง:</strong> ' + esc(calc.detailLine) + '</div></div>' +
          '<div class="ep-dss-calc-steps" style="display:flex;flex-direction:column;gap:8px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<strong>📝 ย่อหน้าต้นแบบสำหรับเขียนในโครงร่างวิจัยเชิงคุณภาพ (COREQ):</strong>' +
              '<button type="button" class="btn sm teal" id="epDssCopyMethodsBtn">📋 คัดลอกย่อหน้านี้</button>' +
            '</div>' +
            '<p style="margin:0;font-size:12.6px;line-height:1.55;color:var(--muted,#475569);">' + esc(methodsTxt) + '</p>' +
          '</div>';
      } else {
        outWrap.innerHTML =
          '<div class="ep-dss-readout-pipeline">' +
            '<div class="ep-dss-n-box">' +
              '<span class="ep-dss-n-lbl">① สูตรหลัก n₀</span>' +
              '<span class="ep-dss-n-val">' + calc.n0 + '</span>' +
              '<span class="ep-dss-n-sub">' + esc(calc.groupBreakdown || "ตั้งต้น") + '</span>' +
            '</div>' +
            '<div class="ep-dss-n-box">' +
              '<span class="ep-dss-n-lbl">② คูณ DE (กลุ่ม)</span>' +
              '<span class="ep-dss-n-val">' + calc.nDeff + '</span>' +
              '<span class="ep-dss-n-sub">' + (pObj.id === "cluster_rct" ? "รวม DE ในข้อ ① แล้ว" : "DE ×" + calc.deff.toFixed(2)) + '</span>' +
            '</div>' +
            '<div class="ep-dss-n-box">' +
              '<span class="ep-dss-n-lbl">③ ปรับ FPC (N)</span>' +
              '<span class="ep-dss-n-val">' + calc.nFpc + '</span>' +
              '<span class="ep-dss-n-sub">' + (calc.applyFpc ? "N = " + calc.popN : "ไม่ใช้ FPC") + '</span>' +
            '</div>' +
            '<div class="ep-dss-n-box is-final">' +
              '<span class="ep-dss-n-lbl">④ n สุทธิสุดท้าย</span>' +
              '<span class="ep-dss-n-val">' + calc.nFinal + '</span>' +
              '<span class="ep-dss-n-sub">หาร (1 − ' + (calc.dropPct / 100).toFixed(2) + ')</span>' +
            '</div>' +
          '</div>' +
          '<div class="ep-dss-calc-steps">' +
            '<div><strong>วิธีคำนวณและแทนค่า:</strong> ' + esc(calc.detailLine) + '</div>' +
            (calc.finalGroupNote ? '<div style="margin-top:4px;color:#0f766e;font-weight:700;">📌 ' + esc(calc.finalGroupNote) + '</div>' : '') +
          '</div>' +
          (calc.extraHtml || '') +
          '<div class="ep-dss-calc-steps" style="display:flex;flex-direction:column;gap:8px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<strong>📝 ร่างย่อหน้าขนาดตัวอย่างพร้อมวางในโครงร่าง / สไลด์ฟอร์ม 4A:</strong>' +
              '<button type="button" class="btn sm teal" id="epDssCopyMethodsBtn">📋 คัดลอกย่อหน้านี้</button>' +
            '</div>' +
            '<p style="margin:0;font-size:12.6px;line-height:1.55;color:var(--muted,#475569);">' + esc(methodsTxt) + '</p>' +
          '</div>';
      }

      var cpBtn = outWrap.querySelector("#epDssCopyMethodsBtn");
      if (cpBtn && navigator.clipboard) {
        cpBtn.addEventListener("click", function () {
          navigator.clipboard.writeText(methodsTxt).then(function () {
            cpBtn.textContent = "✓ คัดลอกแล้ว";
            setTimeout(function () { cpBtn.textContent = "📋 คัดลอกย่อหน้านี้"; }, 1600);
          });
        });
      }
    }

    function draw() {
      var pObj = PATHWAYS[state.pathId] || PATHWAYS.desc_prop;
      var activePresetObj = PRESETS.find(function (pr) { return pr.id === state.activePreset; });
      var isQual = pObj.id === "qualitative_sat";

      var q1Options = [
        { id: "describe", title: "1. บรรยาย/ประมาณค่า (Describe)", sub: "ความชุก ค่าเฉลี่ย → Precision (d)" },
        { id: "compare", title: "2. ทดสอบผล/ความสัมพันธ์ (Compare)", sub: "ทดลองหรือสังเกต → Power (1−β)" },
        { id: "diag", title: "3. ความแม่นของการตรวจ (Diagnostic)", sub: "Se, Sp + ความชุก (สูตรที่ 12)" },
        { id: "predict", title: "4. ทำนายความเสี่ยง (Prediction)", sub: "เกณฑ์ Riley ป้องกัน Overfitting (สูตรที่ 13)" },
        { id: "pilot", title: "5. นำร่องความเป็นไปได้ (Pilot)", sub: "กฎ 12 คน/กลุ่ม ไม่คิด Power!" },
        { id: "explore", title: "6. เข้าใจความหมาย (Qualitative)", sub: "IDI / FGD → Saturation & Info Power" }
      ];

      var expG2Opts = [
        { id: "rct_ind", title: "สุ่มรายคน · แบบเหนือกว่า (Superiority RCT)", sub: "สูตรที่ 3 (สัดส่วน) หรือ สูตรที่ 4 (ค่าเฉลี่ย)" },
        { id: "rct_noninf", title: "สุ่มรายคน · แบบไม่ด้อยกว่า (Non-inferiority)", sub: "สูตรที่ 5 · ขอบเขตไม่ด้อยกว่า δ" },
        { id: "rct_cluster", title: "สุ่มทั้งกลุ่ม · Cluster RCT (รพ.สต./โรงเรียน)", sub: "สูตรที่ 6 · คูณ DE = 1 + (m−1)ICC" },
        { id: "quasi_paired", title: "ไม่สุ่ม · กึ่งทดลอง ก่อน–หลังคนเดิม", sub: "สูตรที่ 7 · ใช้ SD ของผลต่าง (σ_d)" },
        { id: "time_event", title: "สนใจเวลาจนเกิดเหตุการณ์ (Time-to-Event)", sub: "สูตรที่ 8 · จำนวนเหตุการณ์ E & HR" }
      ];

      var obsG2Opts = [
        { id: "cohort", title: "ตามจากปัจจัยไปหาผล (Cohort Study)", sub: "สูตรที่ 9 (RR × p₀) หรือ สูตรที่ 8 (HR)" },
        { id: "case_control", title: "ย้อนจากผลไปหาปัจจัย (Case-Control)", sub: "สูตรที่ 10 · สัดส่วนสัมผัสใน Control & OR" },
        { id: "analytic_cs", title: "วัดพร้อมกันครั้งเดียว (ภาคตัดขวางวิเคราะห์)", sub: "รายงาน PR (Modified Poisson) · สูตร 3 หรือ 4" },
        { id: "corr", title: "ความสัมพันธ์ตัวแปรต่อเนื่องคู่กัน (Correlation)", sub: "สูตรที่ 11 · แปลง Fisher z จากค่า r" }
      ];

      var showQ2to4 = pObj.q1Obj === "compare";
      var showQ5Scale = pObj.q1Obj === "describe" || (pObj.q1Obj === "compare" && (pObj.gate2 === "rct_ind" || pObj.gate2 === "cohort" || pObj.gate2 === "analytic_cs"));

      container.innerHTML =
        '<div class="ep-dss-root">' +
          '<div class="ep-dss-hero">' +
            '<div class="ep-dss-hero-top">' +
              '<div>' +
                '<span class="ep-dss-kicker">🧭 STEP 3 &amp; 4A · SIX-QUESTION DECISION TREE &amp; 13-FORMULA + PILOT/QUALITATIVE STUDIO</span>' +
                '<h3 class="ep-dss-title">6 คำถามหลักพาจากวัตถุประสงค์วิจัย ➔ รูปแบบการศึกษา ➔ ตัวชี้วัดความสัมพันธ์ ➔ สูตรขนาดตัวอย่างที่ถูกต้อง</h3>' +
                '<p class="ep-dss-sub">หลักสำคัญ: <strong>รูปแบบการศึกษาเป็นตัวกำหนดสูตรขนาดตัวอย่าง ไม่ใช่สูตรเป็นตัวกำหนดรูปแบบการศึกษา (Design dictates the formula)</strong> และขนาดตัวอย่างต้องยึด<strong>วัตถุประสงค์หลักเพียงข้อเดียว (One primary outcome)</strong> (Charan &amp; Biswas, 2013; Grimes &amp; Schulz, 2002)</p>' +
              '</div>' +
            '</div>' +
            '<div class="ep-dss-chain-strip">' +
              '<div class="ep-dss-chain-step"><strong>คำถามที่ 1 · Objective</strong><span>วัตถุประสงค์หลักคืออะไร?</span><small>บรรยาย · ทดสอบ · วินิจฉัย · ทำนาย · นำร่อง · คุณภาพ</small></div>' +
              '<div class="ep-dss-chain-step"><strong>คำถามที่ 2 · Assign?</strong><span>ผู้วิจัยกำหนดปัจจัยหรือไม่?</span><small>ใช่ = เชิงทดลอง · ไม่ใช่ = เชิงสังเกต</small></div>' +
              '<div class="ep-dss-chain-step"><strong>คำถามที่ 3 · Randomise?</strong><span>สุ่มเข้ากลุ่มหรือไม่ &amp; สุ่มอะไร?</span><small>รายคน · ทั้งกลุ่ม (×DE) · ไม่สุ่ม (กึ่งทดลอง)</small></div>' +
              '<div class="ep-dss-chain-step"><strong>คำถามที่ 4 · Direction</strong><span>งานเชิงสังเกตเริ่มจากอะไร?</span><small>Cohort (E→O) · Case-Control (O←E) · ภาคตัดขวาง</small></div>' +
              '<div class="ep-dss-chain-step"><strong>คำถามที่ 5 · Outcome Y</strong><span>ตัวแปรผลลัพธ์หลักเป็นชนิดใด?</span><small>ใช่/ไม่ใช่ · ต่อเนื่อง · เวลาเกิดเหตุการณ์ · สหสัมพันธ์</small></div>' +
              '<div class="ep-dss-chain-step"><strong>คำถามที่ 6 · Adjustments</strong><span>ลำดับปรับขนาดก่อนลงโครงร่าง</span><small>แบ่งไม่เท่ากัน → ×DE → FPC → ÷(1−สูญหาย) ท้ายสุด</small></div>' +
            '</div>' +
          '</div>' +

          '<div class="ep-dss-modebar">' +
            '<div class="ep-dss-tabs" role="tablist">' +
              '<button type="button" class="ep-dss-tab ' + (state.viewTab === "wizard" ? "is-active" : "") + '" data-dss-tab="wizard">🧭 6 คำถามตัดสินใจ + เครื่องคำนวณสด</button>' +
              '<button type="button" class="ep-dss-tab ' + (state.viewTab === "map" ? "is-active" : "") + '" data-dss-tab="map">🖼️ ภาพที่ 2 &amp; ผังครบ 15 เส้นทาง</button>' +
              '<button type="button" class="ep-dss-tab ' + (state.viewTab === "matrix" ? "is-active" : "") + '" data-dss-tab="matrix">📐 ตัวชี้วัด (PR/RR/OR/HR) &amp; ตารางจับคู่สูตร</button>' +
            '</div>' +
            '<div class="ep-dss-presets">' +
              '<span class="ep-dss-preset-lbl">⚡ ตัวอย่างจากบทเรียน:</span>' +
              PRESETS.map(function (pr) {
                return '<button type="button" class="ep-dss-preset-chip ' + (state.activePreset === pr.id ? "is-active" : "") + '" data-dss-preset="' + esc(pr.id) + '">' + esc(pr.label) + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +

          (state.viewTab === "map" ? renderVisualMapSection(true) : "") +

          (state.viewTab === "wizard"
            ? renderVisualMapSection(true) +
              (activePresetObj
                ? '<div class="ep-dss-pitfall-box" style="background:rgba(13,148,136,0.09);border-color:rgba(13,148,136,0.3);"><strong>📌 โจทย์ตัวอย่างที่เลือก (' + esc(activePresetObj.label) + '):</strong> ' + esc(activePresetObj.note) + '</div>'
                : '') +
              '<div class="ep-dss-workbench" id="epDssWorkbench">' +
                '<div class="ep-dss-gates-card">' +
                  '<div class="ep-dss-gate-box">' +
                    '<div class="ep-dss-gate-lbl">① คำถามที่ 1: วัตถุประสงค์หลักของการศึกษาคืออะไร? (Primary Objective — ยึดข้อเดียว)</div>' +
                    '<div class="ep-dss-gate-opts">' +
                      q1Options.map(function (o) {
                        return '<button type="button" class="ep-dss-opt-btn ' + (pObj.q1Obj === o.id ? "is-active" : "") + '" data-q1="' + esc(o.id) + '"><strong>' + esc(o.title) + '</strong><span>' + esc(o.sub) + '</span></button>';
                      }).join("") +
                    '</div>' +
                  '</div>' +

                  (showQ2to4
                    ? '<div class="ep-dss-gate-box">' +
                        '<div class="ep-dss-gate-lbl">② คำถามที่ 2: ผู้วิจัยเป็นผู้กำหนดว่าใครได้รับปัจจัยหรือไม่? (Investigator assigns exposure?)</div>' +
                        '<div class="ep-dss-gate-opts">' +
                          '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate1 === "exp" ? "is-active" : "") + '" data-g1="exp"><strong>💊 ใช่ = การศึกษาเชิงทดลอง (Experimental)</strong><span>ผู้วิจัยกำหนดการรักษาหรือโปรแกรมเอง</span></button>' +
                          '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate1 === "obs" ? "is-active" : "") + '" data-g1="obs"><strong>🔍 ไม่ใช่ = การศึกษาเชิงสังเกต (Observational)</strong><span>เฝ้าดูสิ่งที่เกิดขึ้นตามธรรมชาติ มีกลุ่มเปรียบเทียบ</span></button>' +
                        '</div>' +
                      '</div>' +
                      '<div class="ep-dss-gate-box">' +
                        '<div class="ep-dss-gate-lbl">' + (pObj.gate1 === "exp" ? "③ คำถามที่ 3: สุ่มเข้ากลุ่มหรือไม่ และสุ่มระดับใด? (Randomisation ≠ Random sampling!)" : "④ คำถามที่ 4: งานเชิงสังเกตเริ่มต้นจากอะไร? (Direction of Inquiry)") + '</div>' +
                        '<div class="ep-dss-gate-opts">' +
                          (pObj.gate1 === "exp" ? expG2Opts : obsG2Opts).map(function (o) {
                            return '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate2 === o.id ? "is-active" : "") + '" data-g2="' + esc(o.id) + '"><strong>' + esc(o.title) + '</strong><span>' + esc(o.sub) + '</span></button>';
                          }).join("") +
                        '</div>' +
                      '</div>'
                    : '') +

                  (showQ5Scale
                    ? '<div class="ep-dss-gate-box">' +
                        '<div class="ep-dss-gate-lbl">⑤ คำถามที่ 5: ชนิดของตัวแปรผลลัพธ์หลัก (Outcome Type Y)</div>' +
                        '<div class="ep-dss-gate-opts">' +
                          '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate3 === "cat" ? "is-active" : "") + '" data-g3="cat"><strong>🏷️ ใช่/ไม่ใช่ (Binary / Categorical)</strong><span>สัดส่วน p, ความชุก, การเกิดโรค</span></button>' +
                          '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate3 === "cont" ? "is-active" : "") + '" data-g3="cont"><strong>📏 ต่อเนื่อง (Continuous)</strong><span>ค่าเฉลี่ย μ และ SD σ (เช่น HbA1c, SBP)</span></button>' +
                          (pObj.gate2 === "cohort" ? '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate3 === "tte" ? "is-active" : "") + '" data-g3="tte"><strong>⏱️ เวลาจนเกิดเหตุการณ์ (Time-to-Event)</strong><span>ใช้สูตรที่ 8 (จำนวนเหตุการณ์ E &amp; HR)</span></button>' : '') +
                        '</div>' +
                      '</div>'
                    : '') +

                  '<div class="ep-dss-synth-box">' +
                    '<div class="ep-dss-synth-badges">' +
                      '<span class="ep-dss-pill is-teal">' + esc(pObj.code) + '</span>' +
                      '<span class="ep-dss-pill is-blue">' + esc(pObj.studyDesign) + '</span>' +
                    '</div>' +
                    '<div style="font-size:13.3px;line-height:1.56;color:var(--ink,#0f172a);">' +
                      '<div><strong>หลักคิดขนาดตัวอย่าง:</strong> ' + esc(pObj.statGoal) + '</div>' +
                      '<div><strong>ตัวชี้วัดหลักที่จะรายงาน:</strong> ' + esc(pObj.effectMeasure) + '</div>' +
                      '<div><strong>สถิติที่ใช้คู่กัน (Stata / SPSS):</strong> ' + esc(pObj.statTest) + '</div>' +
                      '<div style="margin-top:6px;"><strong>คำอธิบายและตัวอย่าง:</strong> ' + esc(pObj.whyLeadHere) + '</div>' +
                    '</div>' +
                    '<div class="ep-dss-formula-banner">' + esc(pObj.formulaText) + '</div>' +
                    '<div class="ep-dss-pitfall-box"><strong>⚠️ ข้อควรระวังประจำกิ่งนี้:</strong> ' + esc(pObj.pitfall) + '</div>' +
                    (onJumpEp && pObj.links && pObj.links.length
                      ? '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                          pObj.links.map(function (lk) {
                            return '<button type="button" class="btn sm teal" data-dss-jump-ep="' + esc(lk.sec) + '">' + esc(lk.label) + ' →</button>';
                          }).join("") +
                        '</div>'
                      : '') +
                  '</div>' +
                '</div>' +

                '<div class="ep-dss-calc-card">' +
                  '<div>' +
                    '<h4 style="margin:0;font-family:var(--font-display);font-size:16.5px;color:var(--ink,#0f172a);">🧮 เครื่องคำนวณสด: ' + esc(pObj.code) + '</h4>' +
                    '<p style="margin:3px 0 0;font-size:12.6px;color:var(--muted,#64748b);">ทุกผลลัพธ์ปัดเศษขึ้นเป็นจำนวนเต็มเสมอ (Always round up) และเผื่อสูญหายเป็นขั้นสุดท้าย</p>' +
                  '</div>' +
                  '<div class="ep-dss-inputs-grid">' + renderInputsHtml(pObj) + '</div>' +

                  (!isQual
                    ? '<div class="ep-dss-adj-divider">⑥ คำถามที่ 6: ปรับขนาดก่อนเขียนลงโครงร่าง (ลำดับ: สูตรหลัก → ×DE → FPC → ÷(1−d) สุดท้าย)</div>' +
                      '<div class="ep-dss-inputs-grid">' +
                        (pObj.id === "cluster_rct"
                          ? '<div class="ep-dss-field"><label>Design Effect (DE)</label><input type="text" value="คำนวณจาก m และ ICC ในสูตรที่ 6 แล้ว" disabled></div>'
                          : '<div class="ep-dss-field">' +
                              '<label style="display:flex;justify-content:space-between;gap:4px;"><span>Design Effect (DE · สุ่มกลุ่ม)</span><button type="button" style="border:0;background:none;color:#0f766e;font-size:11.3px;font-weight:700;cursor:pointer;padding:0;" id="epDssToggleDeHelper">คำนวณจาก m &amp; ICC ▾</button></label>' +
                              '<input type="number" step="0.02" min="1.00" max="6.00" data-in="deff" value="' + esc(state.vals.deff) + '">' +
                              '<small>DE = 1 + (m − 1)×ICC (สุ่มรายคน = 1.00)</small>' +
                            '</div>') +
                        '<div class="ep-dss-field">' +
                          '<label><input type="checkbox" data-in-chk="useFpc" ' + (state.vals.useFpc ? "checked" : "") + ' style="width:auto;margin-right:6px;">ประชากรขนาดเล็ก FPC (ทราบ N)</label>' +
                          '<input type="number" step="50" min="20" data-in="popN" value="' + esc(state.vals.popN) + '" ' + (state.vals.useFpc ? "" : "disabled") + '>' +
                          '<small>n_ปรับ = n / [1 + (n − 1)/N]</small>' +
                        '</div>' +
                        (state.showDeCalc && pObj.id !== "cluster_rct"
                          ? '<div class="ep-dss-field span-2 ep-dss-de-helper">' +
                              '<div style="font-size:12px;font-weight:700;color:#0f766e;">🧮 คำนวณตัวคูณ DE = 1 + (m − 1) × ICC (เช่น หมู่บ้านละ m = 20 คน, ICC = 0.02 → DE = 1.38)</div>' +
                              '<div class="ep-dss-inputs-grid">' +
                                '<div class="ep-dss-field"><label>จำนวนคนต่อกลุ่ม (m)</label><input type="number" step="1" min="2" max="500" id="epDssDeM" value="' + esc(state.vals.clusterM || 20) + '"></div>' +
                                '<div class="ep-dss-field"><label>ค่า ICC (0.005–0.30)</label><input type="number" step="0.005" min="0.001" max="0.50" id="epDssDeIcc" value="' + esc(state.vals.icc || 0.02) + '"></div>' +
                              '</div>' +
                              '<button type="button" class="btn sm teal" id="epDssApplyDeBtn">✓ คำนวณและส่งค่า DE เข้าช่องปรับขนาด</button>' +
                            '</div>'
                          : '') +
                        '<div class="ep-dss-field span-2">' +
                          '<label>เผื่อสูญหายหรือไม่ตอบกลับเป็นขั้นสุดท้าย (% Attrition / Non-response)</label>' +
                          '<input type="number" step="5" min="0" max="50" data-in="dropoutPct" value="' + esc(state.vals.dropoutPct) + '">' +
                          '<small>⚠️ ต้องหารด้วย (1 − d) ไม่ใช่คูณ (1 + d)! เช่น 63 คน เผื่อ 15%: 63 / 0.85 = 75 คน (ถ้าคูณ 1.15 ได้ 73 คน เมื่อหาย 15% เหลือ 62 คน ซึ่งไม่พอ!)</small>' +
                        '</div>' +
                      '</div>'
                    : '') +

                  '<div id="epDssCalcLiveOut" style="display:flex;flex-direction:column;gap:10px;"></div>' +
                '</div>' +
              '</div>'
            : "") +

          (state.viewTab === "matrix"
            ? '<div class="ep-dss-map-card">' +
                '<div class="ep-dss-map-head"><h4>📐 หัวข้อ 3.2 รูปแบบการศึกษากำหนดตัวชี้วัดความสัมพันธ์ (Measures of Association by Design)</h4></div>' +
                '<div class="ep-dss-matrix-wrap">' +
                  '<table class="ep-dss-table">' +
                    '<thead><tr><th>รูปแบบการศึกษา</th><th>ตัวชี้วัดหลัก</th><th>ความหมาย</th><th>สถิติถดถอยและคำสั่ง Stata ที่ให้ตัวชี้วัดนี้</th></tr></thead>' +
                    '<tbody>' +
                      '<tr><td><strong>ภาคตัดขวางเชิงวิเคราะห์</strong></td><td><strong>อัตราส่วนความชุก (Prevalence Ratio: PR)</strong></td><td>ความชุกในกลุ่มสัมผัสเป็นกี่เท่าของกลุ่มไม่สัมผัส</td><td>Poisson ที่ใช้ความแปรปรวนแบบ robust (<code>poisson Y X, irr vce(robust)</code>) หรือ log-binomial (เมื่อโรคพบบ่อย OR จะสูงเกิน PR มาก; Barros &amp; Hirakata, 2003; Zou, 2004)</td></tr>' +
                      '<tr><td><strong>Cohort, RCT</strong></td><td><strong>ความเสี่ยงสัมพัทธ์ (Relative Risk: RR)</strong></td><td>โอกาสเกิดโรคใหม่ในกลุ่มสัมผัสเป็นกี่เท่า</td><td>Modified Poisson แบบ robust (<code>poisson Y X, irr vce(robust)</code>)</td></tr>' +
                      '<tr><td><strong>Cohort, RCT ที่ติดตามเวลาไม่เท่ากัน</strong></td><td><strong>อัตราส่วนอัตราอุบัติการณ์ (Incidence Rate Ratio: IRR)</strong></td><td>อัตราเกิดโรคต่อคน–เวลา (Person-time) เป็นกี่เท่า</td><td>Poisson (<code>poisson Y X, irr exposure(time)</code>) หรือ Negative binomial (<code>nbreg</code> เมื่อ Overdispersion)</td></tr>' +
                      '<tr><td><strong>Cohort, RCT ที่สนใจเวลาจนเกิดเหตุการณ์</strong></td><td><strong>อัตราส่วนอันตราย (Hazard Ratio: HR)</strong></td><td>อัตราเกิดเหตุการณ์ ณ แต่ละเวลาเป็นกี่เท่า</td><td>Cox proportional hazards (<code>stcox X1 X2</code> · ตรวจด้วย <code>estat phtest</code>)</td></tr>' +
                      '<tr><td><strong>Case-Control</strong> (และคำนวณได้ทุกรูปแบบ)</td><td><strong>อัตราส่วนออดส์ (Odds Ratio: OR)</strong></td><td>ออดส์ของการเกิดโรคในกลุ่มสัมผัสเป็นกี่เท่า</td><td>Logistic regression (<code>logistic Y X1 X2</code> · ถ้าจับคู่ใช้ <code>clogit</code>) — ในงาน Case-control เป็นตัวชี้วัดหลักเพียงตัวเดียวเพราะผู้วิจัยกำหนดจำนวน case/control เอง</td></tr>' +
                    '</tbody>' +
                  '</table>' +
                '</div>' +

                '<div class="ep-dss-map-head" style="margin-top:8px;"><h4>📋 ตารางจับคู่กิ่งแผนผัง รูปแบบการศึกษา และสูตรคำนวณครบทั้ง 15 เส้นทาง</h4></div>' +
                '<div class="ep-dss-matrix-wrap">' +
                  '<table class="ep-dss-table">' +
                    '<thead><tr><th>กิ่ง / รหัส</th><th>รูปแบบการศึกษา</th><th>เป้าหมายคำนวณ</th><th>สูตร / เกณฑ์ที่ใช้</th><th>ค่าที่ต้องกำหนดและที่มา</th></tr></thead>' +
                    '<tbody>' +
                      Object.keys(PATHWAYS).map(function (k) {
                        var p = PATHWAYS[k];
                        return (
                          '<tr>' +
                            '<td><strong>' + esc(p.code) + '</strong></td>' +
                            '<td>' + esc(p.shortTitle) + '</td>' +
                            '<td>' + esc(p.statGoal) + '</td>' +
                            '<td><code>' + esc(p.formulaText) + '</code></td>' +
                            '<td><button type="button" class="btn sm teal" data-pick-path="' + esc(p.id) + '">เปิดคำนวณ →</button></td>' +
                          '</tr>'
                        );
                      }).join("") +
                    '</tbody>' +
                  '</table>' +
                '</div>' +

                '<div class="ep-dss-map-head" style="margin-top:8px;"><h4>🔄 สรุป 4 การปรับขนาดตัวอย่างก่อนเขียนลงโครงร่าง (Final Adjustments)</h4></div>' +
                '<div class="ep-dss-golden-grid">' +
                  '<div class="ep-dss-golden-item"><strong>1. แบ่งกลุ่มไม่เท่ากัน k : 1 (Unequal Allocation)</strong><p>ขนาดตัวอย่างรวมจะเพิ่มขึ้นเป็น <code>(1 + k)² / 4k</code> เท่าของการแบ่ง 1:1 (เช่น แบ่ง 2:1 ต้องใช้คนรวมมากขึ้น 1.125 เท่า) มักใช้เมื่อยาแพงหรือหา Case ยาก</p></div>' +
                  '<div class="ep-dss-golden-item"><strong>2. เก็บข้อมูลหรือสุ่มเป็นกลุ่ม (Design Effect: DE)</strong><p>คูณขยายด้วย <code>DE = 1 + (m − 1)ICC</code> เช่น 289 คน สุ่มหมู่บ้านละ m = 20, ICC = 0.02 → DE = 1.38 ได้ 399 คน (การเพิ่มจำนวนกลุ่มเพิ่ม Power ดีกว่าเพิ่มคนในกลุ่ม)</p></div>' +
                  '<div class="ep-dss-golden-item"><strong>3. ประชากรมีขนาดเล็ก (Finite Population Correction: FPC)</strong><p>ปรับด้วย <code>n_ปรับ = n / [1 + (n − 1)/N]</code> เช่น 289 คน จากประชากรทั้งอำเภอ N = 2,000 คน ปรับลดเหลือ 253 คน</p></div>' +
                  '<div class="ep-dss-golden-item"><strong>4. เผื่อสูญหาย/ไม่ตอบกลับเป็นขั้นสุดท้ายเสมอ: n / (1 − d)</strong><p>อัตราตอบกลับงานสำรวจสัมภาษณ์มักอยู่ที่ ~75% (ไปรษณีย์ ~65%) งานวิเคราะห์มักเผื่อสูญหาย 15–20% (Kelley et al., 2003) ต้องหารด้วย (1 − d) ห้ามคูณ (1 + d)!</p></div>' +
                '</div>' +
              '</div>'
            : "") +
        '</div>';

      // Bind events
      container.querySelectorAll("[data-zoom-fig]").forEach(function (el) {
        el.addEventListener("click", function () {
          openDiagramZoom(el.getAttribute("data-zoom-fig"), onOpenLightbox);
        });
      });

      container.querySelectorAll("[data-dss-tab]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.viewTab = btn.getAttribute("data-dss-tab") || "wizard";
          draw();
        });
      });

      container.querySelectorAll("[data-dss-preset]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var pid = btn.getAttribute("data-dss-preset");
          var pr = PRESETS.find(function (x) { return x.id === pid; });
          if (pr) {
            state.viewTab = "wizard";
            selectPathway(pr.pathId, pr.patch, pr.id);
          }
        });
      });

      container.querySelectorAll("[data-pick-path]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextId = btn.getAttribute("data-pick-path");
          state.viewTab = "wizard";
          selectPathway(nextId, null, "");
          var wb = container.querySelector("#epDssWorkbench");
          if (wb) wb.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      });

      container.querySelectorAll("[data-q1]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextQ1 = btn.getAttribute("data-q1");
          var defG1 = nextQ1 === "compare" ? pObj.gate1 : "obs";
          var defG2 = defG1 === "exp" ? "rct_ind" : "analytic_cs";
          selectPathway(resolvePathIdFromQ(nextQ1, defG1, defG2, pObj.gate3 === "qual" ? "cat" : pObj.gate3), null, "");
        });
      });

      container.querySelectorAll("[data-g1]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextG1 = btn.getAttribute("data-g1");
          var defG2 = nextG1 === "exp" ? "rct_ind" : "cohort";
          selectPathway(resolvePathIdFromQ("compare", nextG1, defG2, pObj.gate3 === "tte" ? "cat" : pObj.gate3), null, "");
        });
      });

      container.querySelectorAll("[data-g2]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextG2 = btn.getAttribute("data-g2");
          selectPathway(resolvePathIdFromQ("compare", pObj.gate1, nextG2, pObj.gate3), null, "");
        });
      });

      container.querySelectorAll("[data-g3]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextG3 = btn.getAttribute("data-g3");
          selectPathway(resolvePathIdFromQ(pObj.q1Obj, pObj.gate1, pObj.gate2, nextG3), null, "");
        });
      });

      container.querySelectorAll("[data-in]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          state.vals[inp.getAttribute("data-in")] = inp.value;
          state.activePreset = "";
          updateCalcReadoutOnly();
        });
      });

      container.querySelectorAll("[data-in-redraw]").forEach(function (inp) {
        inp.addEventListener("change", function () {
          state.vals[inp.getAttribute("data-in-redraw")] = inp.value;
          state.activePreset = "";
          draw();
        });
      });

      container.querySelectorAll("[data-in-chk]").forEach(function (chk) {
        chk.addEventListener("change", function () {
          state.vals[chk.getAttribute("data-in-chk")] = Boolean(chk.checked);
          state.activePreset = "";
          draw();
        });
      });

      var togDe = container.querySelector("#epDssToggleDeHelper");
      if (togDe) {
        togDe.addEventListener("click", function () {
          state.showDeCalc = !state.showDeCalc;
          draw();
        });
      }

      var applyDe = container.querySelector("#epDssApplyDeBtn");
      if (applyDe) {
        applyDe.addEventListener("click", function () {
          var mVal = Math.max(2, Number((container.querySelector("#epDssDeM") || {}).value) || 20);
          var iccVal = Math.max(0.001, Number((container.querySelector("#epDssDeIcc") || {}).value) || 0.02);
          state.vals.clusterM = mVal;
          state.vals.icc = iccVal;
          state.vals.deff = Number((1 + (mVal - 1) * iccVal).toFixed(3));
          state.showDeCalc = false;
          draw();
        });
      }

      container.querySelectorAll("[data-dss-jump-ep]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var targetSec = btn.getAttribute("data-dss-jump-ep");
          if (onJumpEp && targetSec) {
            onJumpEp(targetSec);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      });

      updateCalcReadoutOnly();
    }

    draw();
  }

  /* ==========================================================================
     STRUCTURED KNOWLEDGE DATASETS (STAGES 1, 2, 4B, 5, PITFALLS, EXERCISES)
     ========================================================================== */
  var SEVEN_CRITERIA = [
    {
      id: "relevance",
      name: "1. ความสำคัญ (Relevance)",
      q: "ปัญหาใหญ่และกว้างเพียงใด ใครได้รับผล รุนแรงแค่ไหน",
      fail: "ไม่ควรทำ ถ้าไม่ใช่ปัญหาสุขภาพที่สำคัญ",
      veto: true,
      rubric: {
        1: "ไม่เป็นปัญหาสำคัญ / กระทบน้อยและไม่รุนแรง",
        2: "สำคัญปานกลาง / กระทบบางกลุ่ม",
        3: "สำคัญยิ่ง / ปัญหาใหญ่ พบบ่อย หรือรุนแรงมาก"
      }
    },
    {
      id: "duplication",
      name: "2. ไม่ซ้ำงานเดิม (Avoidance of duplication)",
      q: "เคยมีผู้ศึกษาในพื้นที่นี้หรือพื้นที่ที่คล้ายกันแล้วหรือยัง",
      fail: "ไม่ควรทำ ถ้ามีข้อมูลเพียงพอแล้ว",
      veto: true,
      rubric: {
        1: "ซ้ำซ้อน / มีข้อมูลตอบครบในบริบทนี้แล้ว",
        2: "มีข้อมูลบางส่วน แต่ยังขาดประเด็นหลัก",
        3: "ยังไม่มีข้อมูลน่าเชื่อถือเพื่อแก้ปัญหานี้ในพื้นที่"
      }
    },
    {
      id: "urgency",
      name: "3. ความเร่งด่วน (Urgency of data needed)",
      q: "ผู้ตัดสินใจต้องการคำตอบเร็วเพียงใด",
      fail: "เลื่อนไปทำภายหลังได้",
      veto: false,
      rubric: {
        1: "ไม่เร่งด่วน ชะลอทำภายหลังได้",
        2: "ใช้ข้อมูลได้ทันที แต่ยังพอรอได้บ้าง",
        3: "เร่งด่วนมาก ต้องใช้ข้อมูลตัดสินใจทันที"
      }
    },
    {
      id: "political",
      name: "4. การยอมรับทางการเมืองและสังคม (Political acceptability)",
      q: "ผู้บริหารและชุมชนยอมรับหัวข้อนี้หรือไม่",
      fail: "ต้องปรับหัวข้อหรือชวนผู้เกี่ยวข้องมาร่วมตั้งแต่ต้น",
      veto: false,
      rubric: {
        1: "ไม่เป็นที่ยอมรับ / ขัดแย้งสูงในพื้นที่",
        2: "ยอมรับปานกลาง (ต้องชี้แจงและดึงมีส่วนร่วม)",
        3: "ผู้บริหารและชุมชนยอมรับและสนับสนุนเต็มที่"
      }
    },
    {
      id: "feasibility",
      name: "5. ความเป็นไปได้ (Feasibility)",
      q: "มีคน เวลา งบประมาณ และผู้ให้คำปรึกษาพอหรือไม่",
      fail: "ต้องลดขอบเขตการศึกษา",
      veto: false,
      rubric: {
        1: "ทำไม่ได้จริง เกินกำลังคน/เวลา/งบที่มี",
        2: "พอทำได้หากลดขอบเขตหรือหาทรัพยากรเสริม",
        3: "ทำได้จริงอย่างราบรื่นภายใต้ทรัพยากรที่มี"
      }
    },
    {
      id: "applicability",
      name: "6. การนำผลไปใช้ (Applicability)",
      q: "ผลจะถูกนำไปใช้ประกอบการตัดสินใจจริงหรือไม่",
      fail: "ทบทวนว่าใครจะเป็นผู้ใช้ผล",
      veto: false,
      rubric: {
        1: "โอกาสนำผลและข้อเสนอแนะไปใช้จริงน้อยมาก",
        2: "มีโอกาสนำไปใช้ได้บางส่วนตามเงื่อนไข",
        3: "มีโอกาสสูงมากที่จะนำผลไปปฏิบัติจริง"
      }
    },
    {
      id: "ethics",
      name: "7. การยอมรับทางจริยธรรม (Ethical acceptability)",
      q: "มีความเสี่ยงต่อผู้เข้าร่วมหรือไม่ ขอความยินยอมได้หรือไม่",
      fail: "ห้ามทำเด็ดขาด! แม้จะผ่านเกณฑ์อื่นทั้งหมด",
      veto: true,
      rubric: {
        1: "มีปัญหาจริยธรรมรุนแรง / ขอความยินยอมไม่ได้ (ห้ามทำ!)",
        2: "มีประเด็นอ่อนไหวเล็กน้อย แต่จัดการปกป้องได้ครบ",
        3: "ไม่มีความเสี่ยงจริยธรรม ขอความยินยอมได้ชัดเจน"
      }
    }
  ];

  var SAMPLING_METHODS = [
    {
      id: "srs",
      tag: "PROBABILITY 01",
      name: "Simple Random Sampling (SRS)",
      thName: "สุ่มอย่างง่าย",
      deff: 1.0,
      fpcOk: true,
      formula: "มีบัญชีรายชื่อครบถ้วน (Sampling frame) แล้วสุ่มด้วยตัวเลขสุ่ม · ใช้สูตรมาตรฐานได้ (DE = 1.00)",
      howToField: "ดึงทะเบียนรายชื่อที่ครบถ้วนและเป็นปัจจุบัน (เช่น ทะเบียนผู้ป่วย HT จาก HOSxP/JHCIS จำนวน N คน) ให้ลำดับ 1–N แล้วสุ่มตัวเลขด้วยคอมพิวเตอร์จนครบ n คน",
      whenBest: "ประชากรไม่ใหญ่เกินไป มีบัญชีรายชื่อครบ และตามเก็บรายบุคคลที่สุ่มได้จริง",
      sampleSizeImpact: "ไม่ต้องคูณ DE (DE = 1.0) และหากประชากรมีขนาดเล็กปรับลดด้วย FPC ได้",
      biasWarning: "หากผู้ที่สุ่มได้ไม่อยู่บ้าน ห้ามเปลี่ยนไปสัมภาษณ์คนข้างบ้านทันทีโดยไม่ทำตามแผนสำรอง เพราะจะเกิด Selection bias"
    },
    {
      id: "systematic",
      tag: "PROBABILITY 02",
      name: "Systematic Random Sampling",
      thName: "สุ่มเป็นระบบ (ช่วง k = N/n)",
      deff: 1.0,
      fpcOk: true,
      formula: "คำนวณช่วง k = N / n · สุ่มจุดเริ่มระหว่าง 1 ถึง k แล้วเลือกทุกลำดับที่ k",
      howToField: "เช่น ทะเบียนผู้ป่วย 600 คน ต้องการ 150 คน → k = 4 สุ่มจุดเริ่มระหว่าง 1–4 ได้เลข 2 จึงเลือกคนที่ 2, 6, 10, 14, ... จนครบ",
      whenBest: "มีรายชื่อเรียงลำดับ เช่น ทะเบียนผู้ป่วย หรือเลขที่หลังคาเรือนตามแผนที่เดินดิน",
      sampleSizeImpact: "ใช้สูตรมาตรฐานได้ใกล้เคียงสุ่มอย่างง่าย (DE = 1.0)",
      biasWarning: "ระวังรายชื่อที่เรียงเป็นรอบซ้ำตรงกับช่วง k (Periodic pattern เช่น เรียงคู่สามี–ภรรยาสลับกันทุก 2 ลำดับ)"
    },
    {
      id: "stratified",
      tag: "PROBABILITY 03",
      name: "Stratified Random Sampling",
      thName: "สุ่มแบบแบ่งชั้นภูมิ",
      deff: 1.0,
      fpcOk: true,
      formula: "แบ่งประชากรเป็นชั้นที่ไม่ซ้อนกัน แล้วสุ่มในแต่ละชั้น ตามสัดส่วน (Proportional) หรือไม่ตามสัดส่วน (Disproportionate)",
      howToField: "แบ่งชั้นภูมิสำคัญที่ผลลัพธ์ต่างกัน เช่น เขตเมืองกับชนบท หรือกลุ่มวัย แล้วสุ่มอย่างง่าย/เป็นระบบภายในแต่ละชั้น",
      whenBest: "เมื่อต้องการรับประกันว่าทุกชั้นย่อยมีจำนวนตัวอย่างเพียงพอในการวิเคราะห์",
      sampleSizeImpact: "เพิ่มความแม่นยำ (DE ≤ 1.0) · แต่ถ้าสุ่มแบบไม่ตามสัดส่วน (Disproportionate) ต้องถ่วงน้ำหนัก (Sampling weight) ตอนวิเคราะห์เสมอ!",
      biasWarning: "หากสุ่มไม่ตามสัดส่วนประชากรจริงแล้วนำมารวมคำนวณร้อยละดิบโดยไม่ถ่วงน้ำหนัก ค่าประมาณรวมจะเอนเอียง"
    },
    {
      id: "cluster",
      tag: "PROBABILITY 04",
      name: "Cluster Sampling",
      thName: "สุ่มแบบกลุ่ม (หมู่บ้าน/โรงเรียน)",
      deff: 1.5,
      fpcOk: true,
      formula: "สุ่มกลุ่ม เช่น หมู่บ้าน แล้วเก็บทุกคนในกลุ่มที่สุ่มได้ · ต้องคูณ DE = 1 + (m − 1)ICC",
      howToField: "เมื่อไม่มีบัญชีรายชื่อรายคนทั้งอำเภอ แต่มีรายชื่อหมู่บ้าน จึงสุ่มหมู่บ้านมา k แห่ง แล้วเก็บผู้เข้าเกณฑ์ในหมู่บ้านที่สุ่มได้",
      whenBest: "ไม่มีรายชื่อรายคน แต่มีรายชื่อพื้นที่/องค์กร และต้องการลดต้นทุนการเดินทางภาคสนาม",
      sampleSizeImpact: "คนในกลุ่มเดียวกันคล้ายกัน (ICC > 0) ต้องคูณขยายขนาดตัวอย่างด้วย DE และปรับการวิเคราะห์ตามกลุ่ม (GEE / Mixed / vce(cluster))",
      biasWarning: "ห้ามสุ่มจำนวนกลุ่มน้อยเกินไปแต่เก็บคนต่อกลุ่มเยอะ — การเพิ่มจำนวนกลุ่มช่วยเพิ่ม Power ได้ดีกว่าการเพิ่มคนในแต่ละกลุ่มมาก (Killip et al., 2004)"
    },
    {
      id: "multistage",
      tag: "PROBABILITY 05",
      name: "Multi-stage Sampling",
      thName: "สุ่มหลายขั้น (ระบุ PSU & น้ำหนัก)",
      deff: 1.5,
      fpcOk: true,
      formula: "สุ่มหน่วยขั้นแรก (Primary Sampling Unit: PSU เช่น ตำบล/หมู่บ้าน) ➔ สุ่มหน่วยขั้นที่สองและสามในหน่วยที่ได้",
      howToField: "ขั้นที่ 1 สุ่มตำบล/หมู่บ้าน (PSU) → ขั้นที่ 2 สุ่มครัวเรือนเป็นระบบ → ขั้นที่ 3 สุ่มผู้มีสิทธิ์ในครัวเรือน (เช่น Kish grid)",
      whenBest: "การสำรวจสุขภาพระดับอำเภอ จังหวัด หรือประเทศ",
      sampleSizeImpact: "หลักสำคัญ (Kaewkungwal, 2023b): การเพิ่มจำนวน PSU และลดจำนวนครัวเรือนต่อกลุ่มทำให้ผลเชื่อถือได้มากขึ้น! เช่น ต้องการ 6,000 ครัวเรือน → ‘600 PSU × 10 ครัวเรือน’ น่าเชื่อถือกว่า ‘400 PSU × 15 ครัวเรือน’",
      biasWarning: "ตอนวิเคราะห์ต้องใช้คำสั่งข้อมูลสำรวจ (`svyset` ใน Stata หรือ Complex Samples) ที่ระบุ PSU, ชั้นภูมิ (Strata) และน้ำหนัก (Weight) ห้ามวิเคราะห์เหมือนสุ่มอย่างง่าย!"
    },
    {
      id: "convenience",
      tag: "NON-PROBABILITY 01",
      name: "Convenience / Consecutive Sampling",
      thName: "ตามสะดวก หรือตามลำดับที่มา",
      deff: 1.0,
      fpcOk: false,
      formula: "เลือกผู้ที่มารับบริการหรือติดต่อได้สะดวก · ไม่ทราบความน่าจะเป็นของการถูกเลือก",
      howToField: "เช่น เก็บผู้ป่วยทุกคนที่เดินเข้าคลินิกตามลำดับ (Consecutive) หรือผู้ที่เดินผ่านมาในตลาดนัดชุมชน (Convenience)",
      whenBest: "งานวิจัยในคลินิกเฉพาะทาง หรืองานศึกษานำร่อง (Pilot study)",
      sampleSizeImpact: "แม้คำนวณจำนวนคนจากสูตรได้ แต่ไม่มีหลักฐานว่าเป็นตัวแทนของประชากรทั้งชุมชน (อ้างอิงผลไปทั้งประชากรไม่ได้!)",
      biasWarning: "ระวัง Berkson’s / Healthcare-seeking bias ในคลินิก และ Healthy worker effect หากเก็บเฉพาะเวลากลางวันวันทำงาน ต้องเขียนข้อจำกัดในรายงานให้ชัด"
    },
    {
      id: "purposive",
      tag: "NON-PROBABILITY 02",
      name: "Purposive / Quota Sampling",
      thName: "เลือกแบบเจาะจง (ผู้เชี่ยวชาญ/โควตา/หลากหลาย)",
      deff: 1.0,
      fpcOk: false,
      formula: "เลือกตามลักษณะที่กำหนดล่วงหน้า (Expert, Quota, Maximum variation) แล้วตรวจว่าผู้ตอบมีลักษณะตรงจริง",
      howToField: "กำหนดคุณลักษณะผู้ให้ข้อมูลหลัก (Key informants) ที่รู้ลึกหรือมีความหลากหลายทางบริบท เช่น อสม. ดีเด่น ผู้ดูแลผู้ป่วยติดเตียง ผู้นำชุมชน",
      whenBest: "งานวิจัยเชิงคุณภาพ (IDI, FGD) หรืองานที่ต้องการกลุ่มเป้าหมายเฉพาะเจาะจง",
      sampleSizeImpact: "ในงานเชิงคุณภาพวางแผนขนาดตัวอย่างตามความอิ่มตัวของข้อมูล (Saturation) และพลังของข้อมูล (Information power)",
      biasWarning: "หากใช้แบบโควตาในงานเชิงปริมาณ อาจมีน้ำหนักเกินในกลุ่มที่เข้าถึงง่ายหรือเต็มใจตอบมากกว่า"
    },
    {
      id: "snowball",
      tag: "NON-PROBABILITY 03",
      name: "Snowball & Respondent-Driven Sampling (RDS)",
      thName: "บอกต่อ (Snowball) และ RDS",
      deff: 1.5,
      fpcOk: false,
      formula: "ให้ผู้เข้าร่วมเริ่มต้น (Seeds) แนะนำคนอื่นที่มีลักษณะเดียวกันต่อเป็นทอด ๆ",
      howToField: "เริ่มจากผู้ให้ข้อมูลตั้งต้นไม่กี่รายที่ได้รับความไว้วางใจ แล้วให้คูปองหรือชวนเพื่อนในเครือข่ายมาร่วมศึกษา (RDS เก็บขนาดเครือข่ายเพื่อถ่วงน้ำหนัก)",
      whenBest: "ประชากรกลุ่มซ่อนเร้นหรือเข้าถึงยาก (Hard-to-reach populations) เช่น แรงงานข้ามชาติไม่ขึ้นทะเบียน ผู้ใช้สารเสพติด",
      sampleSizeImpact: "คนในเครือข่ายเดียวกันมักคล้ายกันสูง (Homophily) ใน RDS มักต้องเผื่อ Design Effect สูง (เช่น 1.5–2.5)",
      biasWarning: "ตัวอย่างอาจกระจุกเฉพาะเครือข่ายสังคมเดียวกัน ไม่เป็นตัวแทนของผู้ที่แยกตัวโดดเดี่ยว"
    }
  ];

  var STAT_ADVISOR_CASES = [
    {
      id: "cont_2_ind_norm",
      yType: "cont",
      label: "ต่อเนื่อง · 2 กลุ่มอิสระ · แจกแจงปกติ",
      testName: "Independent t-test (ตรวจความแปรปรวนก่อน)",
      stata: "sdtest Y, by(X)  แล้ว  ttest Y, by(X)  (เติม unequal ถ้า SD ต่างกัน)",
      spss: "Analyze → Compare Means → Independent-Samples T Test (ดู Levene's test)",
      report: "รายงาน Mean (SD) แต่ละกลุ่ม และผลต่างค่าเฉลี่ย (Mean difference) พร้อม 95% CI",
      example: "ตัวอย่าง ก.: ภาวะหมดไฟเภสัชกรฝรั่งเศส ชาย 72.78 (SD 18.78) vs หญิง 68.10 (SD 18.77), sdtest p = 0.98, ชายสูงกว่า 4.68 คะแนน (p < 0.001)"
    },
    {
      id: "cont_2_ind_skew",
      yType: "cont",
      label: "ต่อเนื่อง · 2 กลุ่มอิสระ · ไม่ปกติ หรือ อันดับ",
      testName: "Mann–Whitney U test (Wilcoxon rank-sum)",
      stata: "ranksum Y, by(X)",
      spss: "Analyze → Nonparametric Tests → Independent Samples (Mann-Whitney U)",
      report: "รายงาน Median (IQR) ของแต่ละกลุ่ม พร้อมขนาดผลต่างและค่า p",
      example: "ตัวอย่าง ค.: ค่า Ct โควิด-19 ในกานา หญิง 4,235 คน มัธยฐาน 34.89 vs ชาย 4,540 คน มัธยฐาน 34.37 (p = 0.0007 — นัยสำคัญเพราะ n ใหญ่มาก แต่ต่างกันเพียง 0.52 รอบ แทบไม่มีผลทางคลินิก!)"
    },
    {
      id: "cont_3_ind_norm",
      yType: "cont",
      label: "ต่อเนื่อง · ≥ 3 กลุ่มอิสระ · แจกแจงปกติ",
      testName: "One-way ANOVA + Post-hoc Bonferroni",
      stata: "oneway Y X, tab bonf  (ห้ามรัน t-test หลายคู่เอง!)",
      spss: "Analyze → Compare Means → One-Way ANOVA (Post Hoc: Bonferroni)",
      report: "รายงาน Mean (SD) ทุกกลุ่ม ค่า F และผลต่างรายคู่ที่ปรับ Bonferroni แล้ว",
      example: "ตัวอย่าง ข.: วิธีสอน 3 แบบ (บรรยาย 52.11, เว็บ 56.66, ผสมผสาน 64.26) F = 10.53, p < 0.001 (ระวังกลุ่มเว็บมี SD 8.74 ต่างจากกลุ่มอื่นที่มี SD 18–22!)"
    },
    {
      id: "cont_3_ind_skew",
      yType: "cont",
      label: "ต่อเนื่อง · ≥ 3 กลุ่มอิสระ · ไม่ปกติ หรือ อันดับ",
      testName: "Kruskal–Wallis test",
      stata: "kwallis Y, by(X)",
      spss: "Analyze → Nonparametric Tests → Kruskal-Wallis H",
      report: "รายงาน Median (IQR) ของแต่ละกลุ่ม",
      example: "ใช้เมื่อเปรียบเทียบตัวแปรต่อเนื่องที่เบ้มาก หรือระดับคะแนนอันดับตั้งแต่ 3 กลุ่มอิสระขึ้นไป"
    },
    {
      id: "cont_paired_norm",
      yType: "cont",
      label: "ต่อเนื่อง · วัดซ้ำในคนเดิม 2 ครั้ง (ก่อน–หลัง) · ปกติ",
      testName: "Paired t-test (วัดซ้ำ ≥3 ครั้งใช้ Repeated ANOVA / GEE / Mixed)",
      stata: "ttest Y1 == Y2   (≥3 ครั้ง: xtgee หรือ mixed)",
      spss: "Analyze → Compare Means → Paired-Samples T Test",
      report: "รายงานค่าเฉลี่ยผลต่าง (Mean paired difference) พร้อม 95% CI",
      example: "ห้ามใช้ Independent t-test กับข้อมูลก่อน–หลังในคนเดิม เพราะผิดข้อสมมติความเป็นอิสระและเสียประโยชน์จากการจับคู่"
    },
    {
      id: "cont_paired_skew",
      yType: "cont",
      label: "ต่อเนื่อง · วัดซ้ำในคนเดิม 2 ครั้ง · ไม่ปกติ",
      testName: "Wilcoxon signed-rank test (≥3 ครั้งใช้ Friedman)",
      stata: "signrank Y1 = Y2",
      spss: "Analyze → Nonparametric Tests → Related Samples (Wilcoxon)",
      report: "รายงานมัธยฐาน (IQR) ก่อน–หลัง และมัธยฐานของผลต่าง",
      example: "ตัวอย่าง ง.: แอนติบอดีลบล้างฤทธิ์ (NAb) ผู้ป่วยโควิดไทย 40 คน มัธยฐานเพิ่มจาก 84.98 เป็น 90.61 (z ≈ −4.22, p < 0.001)"
    },
    {
      id: "cont_corr_reg",
      yType: "cont",
      label: "ต่อเนื่อง · สหสัมพันธ์กับ X ต่อเนื่อง / ปรับตัวกวนหลายตัว",
      testName: "Pearson r / Spearman ρ และ Multiple Linear Regression",
      stata: "pwcorr Y X, sig · spearman Y X · ปรับตัวกวน: regress Y X1 X2 X3",
      spss: "Analyze → Correlate → Bivariate · Analyze → Regression → Linear",
      report: "รายงาน r หรือ ρ · ถดถอยรายงานสัมประสิทธิ์ β (ผลต่างของค่าเฉลี่ย) พร้อม 95% CI และ R²",
      example: "ตัวอย่าง ฉ.: ยา tenofovir ในเส้นผมกับเม็ดเลือดขาว 57 คน Spearman ρ = 0.64 (p < 0.001) · ตัวอย่าง ช.: t-test น้ำหนักทารกให้ผลเท่ากับ simple regress (เบากว่า 281.7 กรัม, p = 0.009)"
    },
    {
      id: "cat_ind",
      yType: "cat",
      label: "เชิงกลุ่ม (ใช่/ไม่ใช่) · กลุ่มอิสระ",
      testName: "Chi-square test (หรือ Fisher's exact เมื่อค่าคาดหวัง < 5)",
      stata: "tab X Y, row chi   (ถ้า Expected < 5 ใช้: tab X Y, exact)",
      spss: "Analyze → Descriptive Statistics → Crosstabs (Chi-square + Risk)",
      report: "รายงาน n (%) ของแต่ละกลุ่ม พร้อม PR / RR / OR และ 95% CI",
      example: "ตัวอย่าง ช.: มารดาสูบบุหรี่กับทารก <2,500 กรัม (n = 189) พบ 40.5% vs 25.2%, χ² = 4.92, p = 0.026, Crude OR = 2.02 (95% CI 1.08–3.78)"
    },
    {
      id: "cat_paired",
      yType: "cat",
      label: "เชิงกลุ่ม (ใช่/ไม่ใช่) · จับคู่ หรือ วัดก่อน–หลังในตัวเดิม",
      testName: "McNemar test (สนใจคู่ที่ผลไม่ตรงกัน Discordant pairs)",
      stata: "symmetry Y1 Y2   (หรือ mcc)",
      spss: "Analyze → Crosstabs → McNemar",
      report: "รายงานสัดส่วนครั้งที่ 1 vs 2 และจำนวนคู่ที่เปลี่ยนผล พร้อม 95% CI",
      example: "ตัวอย่าง จ.: เชื้อ Chlamydia suis ในสุกร 589 ตัว ลดจาก 39.9% เป็น 24.8% (คู่ผลไม่ตรงกัน 175 vs 86 ตัว, χ² = 30.35, p < 0.001)"
    },
    {
      id: "cat_multivar",
      yType: "cat",
      label: "เชิงกลุ่ม · ปรับตัวแปรกวน (PR vs OR / แยกชั้น / พหุตัวแปร)",
      testName: "Mantel–Haenszel · Logistic (OR) · Modified Poisson (PR / RR)",
      stata: "แยกชั้น: mhodds Y X Z · OR: logistic Y X1 X2 · PR/RR: poisson Y X1 X2, irr vce(robust) · จับคู่: clogit · อันดับ: ologit",
      spss: "Binary Logistic Regression / Generalized Linear Models (Poisson log-link robust)",
      report: "งานภาคตัดขวางที่โรคพบบ่อยรายงาน Adjusted PR (95% CI) · งาน Case-control รายงาน Adjusted OR (95% CI)",
      example: "กรณีศึกษา OC กับ MI (n = 1,976): Crude OR = 1.68 → ปรับอายุด้วย Mantel–Haenszel OR = 3.97 (2.43–6.49) และ Logistic OR = 4.00 (2.45–6.53)!"
    },
    {
      id: "count_rate",
      yType: "count",
      label: "จำนวนนับ หรือ อัตราต่อคน–เวลา (Count / Incidence Rate)",
      testName: "Poisson Regression หรือ Negative Binomial (เมื่อกระจายเกิน Overdispersion)",
      stata: "poisson Y X, irr exposure(time)   · ถ้า Overdispersion ใช้: nbreg Y X, irr exposure(time)",
      spss: "Analyze → Generalized Linear Models → Poisson / Negative Binomial loglinear",
      report: "รายงาน Incidence Rate Ratio (IRR) พร้อม 95% CI",
      example: "ใช้เมื่อเวลาติดตามแต่ละคนไม่เท่ากัน หรือนับจำนวนครั้งของการกำเริบโรค"
    },
    {
      id: "tte_surv",
      yType: "tte",
      label: "เวลาจนเกิดเหตุการณ์ (Time-to-Event / Survival)",
      testName: "Kaplan–Meier + Log-rank test และ Cox Proportional Hazards",
      stata: "stset time, fail(event) · sts graph, by(X) · sts test X · ปรับตัวกวน: stcox X1 X2 แล้วตรวจ estat phtest",
      spss: "Analyze → Survival → Kaplan-Meier / Cox Regression",
      report: "รายงานเส้นรอดชีพ มัธยฐานเวลารอดชีพ และ Hazard Ratio (HR) พร้อม 95% CI",
      example: "ต้องตรวจข้อสมมติสัดส่วนอันตรายคงที่ด้วย estat phtest เสมอ (Stata รุ่นเก่าใช้ stphtest)"
    }
  ];

  var COMMON_PITFALLS = [
    { stg: "1", title: "เขียน ‘หัวข้อ’ แทน ‘ปัญหาวิจัย’", why: "เช่น เขียนแค่ ‘ความดันโลหิตสูง’ ไม่บอกว่าอะไรผิดไปจากที่ควรเป็น จึงตั้งคำถามวิจัยต่อไม่ได้", fix: "ระบุช่องห่าง (Discrepancy) ขนาด ใครได้รับผล และความรุนแรง" },
    { stg: "2", title: "ตั้งวัตถุประสงค์หลักหลายข้อเท่า ๆ กัน", why: "ขนาดตัวอย่างและแผนการวิเคราะห์หลักยึดได้เพียงข้อเดียว", fix: "เลือกวัตถุประสงค์หลัก 1 ข้อ ที่เหลือเป็นวัตถุประสงค์รอง" },
    { stg: "3", title: "ใช้ OR จากงานภาคตัดขวางที่โรคพบบ่อย แล้วแปลว่า ‘เสี่ยงเป็นกี่เท่า’", why: "เมื่อผลลัพธ์พบบ่อย OR จะสูงกว่า PR อย่างมาก (Barros & Hirakata, 2003)", fix: "รายงาน PR ด้วย Poisson แบบ robust (`poisson Y X, irr vce(robust)`)" },
    { stg: "4", title: "ใช้สูตรความชุก (สูตรที่ 1) กับงานที่ต้องเปรียบเทียบสองกลุ่ม", why: "สูตรความชุกคุมเพียงความแม่นยำ (d) ไม่ได้คุม Power (1−β)", fix: "กลับไปคำถามที่ 1 ถ้าต้องการทดสอบสมมติฐาน ให้ใช้สูตรที่ 3 หรือ 4 (หรือเลือกค่า n ที่มากกว่า)" },
    { stg: "4", title: "ใส่ ‘ความชุกของโรค’ ในสูตร Case-Control", why: "งาน Case-Control เลือกคนตามผลลัพธ์ จึงต้องใช้สัดส่วนการสัมผัสปัจจัยในกลุ่มควบคุม", fix: "ใช้สูตรที่ 10 โดยใส่ p₀ ของการสัมผัสปัจจัยในกลุ่ม Control" },
    { stg: "4", title: "สุ่มเป็นกลุ่ม (Cluster) แต่คำนวณขนาดตัวอย่างเหมือนสุ่มรายคน", why: "คนในกลุ่มเดียวกันคล้ายกัน ทำให้ Power ลดลงและเกิดผลบวกลวงได้ง่าย (Killip et al., 2004)", fix: "คูณขยายด้วย DE = 1 + (m − 1)ICC และรายงานค่า ICC ที่ใช้อ้างอิง" },
    { stg: "4", title: "ใช้กฎ 10 EPV อย่างเดียวในงานพัฒนาแบบจำลองทำนาย", why: "ไม่ได้ป้องกัน Overfitting และไม่รับประกันความแม่นของความเสี่ยงรวม (Riley et al., 2020)", fix: "คำนวณครบทุกเกณฑ์ด้วย `pmsampsize` (รวมเกณฑ์ Shrinkage ≥ 0.9) แล้วใช้ค่ามากที่สุด" },
    { stg: "4", title: "คำนวณ Power ให้การศึกษานำร่อง (Pilot study)", why: "งานนำร่องตอบเรื่องความเป็นไปได้ ไม่ได้ทดสอบประสิทธิผล (Julious, 2005)", fix: "ใช้กฎ 12 คนต่อกลุ่ม หรือใช้สูตรที่ 1 ประมาณความแม่นยำของอัตราคงอยู่" },
    { stg: "4", title: "จงใจเลือกผลต่าง Δ ใหญ่ ๆ เพื่อให้ได้ขนาดตัวอย่างเล็ก", why: "ผลต่างที่เล็กกว่านั้นแต่มีความหมายทางคลินิกจะตรวจไม่พบ (Underpowered)", fix: "กำหนดขนาดผลตาม MCID จากหลักฐานทางคลินิกหรือฉันทามติ" },
    { stg: "4", title: "เผื่อสูญหายด้วยการคูณ (1 + d)", why: "ได้ขนาดตัวอย่างน้อยกว่าที่ต้องการ (เช่น 63 × 1.15 = 73 หาย 15% เหลือ 62 ไม่ครบ 63!)", fix: "หารด้วย (1 − d) เสมอ เช่น 63 / 0.85 = 75 คน (หาย 15% เหลือ 64 คน)" },
    { stg: "4", title: "เก็บตัวอย่างตามสะดวก (Convenience) แล้วอ้างผลไปทั้งประชากร", why: "ไม่มีหลักฐานว่าตัวอย่างเป็นตัวแทนของประชากร (Kaewkungwal, 2023b)", fix: "ใช้การสุ่มแบบอาศัยความน่าจะเป็น หรือเขียนข้อจำกัดการอ้างอิงผลให้ชัดเจน" },
    { stg: "5", title: "รายงานค่าเฉลี่ยเลขคณิตของข้อมูลที่เบ้มาก", why: "ค่าเฉลี่ยถูกดึงขึ้นด้วยค่าสุดโต่ง เช่น IgG ค่าเฉลี่ย 82.04 แต่มัธยฐาน 28.34", fix: "รายงานมัธยฐาน (IQR) หรือค่าเฉลี่ยเรขาคณิต (Geometric mean)" },
    { stg: "5", title: "ใช้ t-test หลายคู่แทน ANOVA เมื่อมี 3 กลุ่มขึ้นไป", why: "โอกาสพบนัยสำคัญโดยบังเอิญ (Type I error) เพิ่มขึ้นตามจำนวนคู่ที่ทดสอบ", fix: "ใช้ ANOVA ก่อน แล้วเปรียบเทียบรายคู่ด้วยการปรับ เช่น Bonferroni" },
    { stg: "5", title: "ใช้สถิติกลุ่มอิสระกับข้อมูลวัดก่อน–หลังในคนเดิม", why: "ผิดข้อสมมติความเป็นอิสระ และเสียพลังจากการตัดความแปรปรวนระหว่างบุคคล", fix: "ใช้ Paired t-test, Wilcoxon signed-rank หรือ McNemar" },
    { stg: "5", title: "สุ่มเป็นกลุ่มหรือหลายขั้น แต่วิเคราะห์เหมือนสุ่มอย่างง่าย", why: "ค่าความคลาดเคลื่อนมาตรฐาน (SE) จะเล็กเกินจริง ทำให้ค่า p ต่ำหลอก", fix: "ใช้คำสั่งข้อมูลสำรวจ (`svy`), GEE (`xtgee`) หรือ Mixed model (`mixed`, `melogit`)" },
    { stg: "5", title: "สรุปว่า ‘ไม่มีผล’ เพียงเพราะ p > 0.05", why: "Absence of evidence is not evidence of absence (Altman & Bland, 1995)", fix: "รายงานขนาดผลพร้อม 95% CI แล้วดูว่าช่วงความเชื่อมั่นครอบผลที่มีความหมายหรือไม่" },
    { stg: "5", title: "เลือกตัวแปรกวนด้วยเกณฑ์ p < 0.05 อย่างเดียว", why: "อาจตัดตัวแปรกวนสำคัญทิ้ง โดยเฉพาะเมื่อตัวอย่างไม่ใหญ่ (Mickey & Greenland, 1989)", fix: "เลือกตามกรอบแนวคิด / แผนภาพเหตุและผล (DAG) และดูการเปลี่ยนค่าประมาณ ≥ 10%" },
    { stg: "all", title: "เขียนแค่ ‘ใช้โปรแกรม G*Power ได้ n = 120’ หรือ ‘ใช้สถิติที่เหมาะสม’", why: "ผู้อ่านและผู้ประเมินตรวจสอบทำซ้ำไม่ได้ (Noordzij et al., 2010)", fix: "ระบุสูตร α, Power, ขนาดผล ค่าตั้งต้นพร้อมแหล่งอ้างอิง สถิติที่ใช้กับ Y แต่ละตัว และรุ่นโปรแกรม" }
  ];

  var EXERCISE_1_STEPS = [
    { step: "ขั้นที่ 1 ระบุปัญหา", q: "ช่องห่าง (Discrepancy) คืออะไร และผ่านเกณฑ์เลือกหัวข้อ 7 ข้อหรือไม่?", ans: "สัดส่วนผู้ป่วยที่ควบคุมความดันได้ต่ำกว่าเกณฑ์เป้าหมายมาก — เป็นปัญหาสำคัญ เร่งด่วนต่อการวางแผนบริการของทีมสุขภาพอำเภอ และยังไม่มีหลักฐานของการเยี่ยมบ้านร่วมกับโทรติดตามในบริบท รพ.สต. นี้" },
    { step: "ขั้นที่ 2 คำถามวิจัย", q: "เขียนองค์ประกอบ PICO และสมมติฐานหลัก (H₀) อย่างไร?", ans: "P = ผู้ป่วยความดันโลหิตสูงที่ขึ้นทะเบียนกับ รพ.สต. · I = เยี่ยมบ้านโดย อสม. ร่วมกับโทรติดตาม · C = การดูแลตามปกติ · O = สัดส่วนผู้ที่ควบคุมความดันได้ที่ 6 เดือน · H₀: สัดส่วนการควบคุมความดันได้ในสองกลุ่มเท่ากัน" },
    { step: "ขั้นที่ 3 รูปแบบการศึกษา", q: "ผู้วิจัยกำหนดปัจจัยหรือไม่ สุ่มระดับใด และใช้ตัวชี้วัดใด?", ans: "ผู้วิจัยกำหนดโปรแกรมเองและสุ่มทั้ง รพ.สต. (เพราะ อสม. ทำงานระดับหมู่บ้าน ป้องกันการปนเปื้อนข้ามกลุ่ม) → เป็น Cluster RCT · ตัวชี้วัดหลักคือ RR หรือผลต่างของสัดส่วน" },
    { step: "ขั้นที่ 4 เก็บข้อมูล", q: "ใช้สูตรขนาดตัวอย่างใด และต้องระวังการวัดอย่างไร?", ans: "คำนวณด้วยสูตรที่ 3 (สัดส่วนสองกลุ่ม) แล้วคูณ DE (จาก ICC ระดับ รพ.สต. และจำนวนผู้ป่วยต่อแห่ง m) จากนั้นเผื่อสูญหายด้วยการหาร (1 − d) · วัดความดันด้วยเครื่องมาตรฐานและนิยามเชิงปฏิบัติการเดียวกันทุกแห่ง" },
    { step: "ขั้นที่ 5 วิเคราะห์", q: "ใช้สถิติหลักใดเพื่อตอบคำถามและจัดการข้อมูลระดับกลุ่ม?", ans: "Y เป็นใช่/ไม่ใช่ และข้อมูลเก็บเป็นกลุ่ม (ไม่เป็นอิสระกัน) จึงใช้ GEE (`xtgee`) หรือ Mixed logistic (`melogit`) หรือ Modified Poisson แบบ robust ที่ระบุกลุ่ม รายงาน RR หรือผลต่างสัดส่วนพร้อม 95% CI และปรับค่าความดันตั้งต้น" },
    { step: "ตรวจย้อนกลับ (Alignment Check)", q: "ผลการวิเคราะห์กลับมาตอบคำถามวิจัยข้อเดิมตรงกันหรือไม่?", ans: "ตรงสมบูรณ์! ผลที่รายงานคือสัดส่วนที่ควบคุมความดันได้ที่ 6 เดือน ตรงกับ O ใน PICO และตรงกับตัวแปรหลักที่ใช้คำนวณขนาดตัวอย่างตั้งแต่ต้น" }
  ];

  var EXERCISE_2_ITEMS = [
    {
      id: "ex2_1",
      scenario: "ข้อ 1: ต้องการทราบความชุกของภาวะซึมเศร้าในผู้สูงอายุของอำเภอหนึ่ง โดยสุ่มหมู่บ้านก่อนแล้วสุ่มผู้สูงอายุในหมู่บ้าน",
      design: "ภาคตัดขวางเชิงพรรณนา สุ่มหลายขั้น (Descriptive cross-sectional, Multi-stage sampling)",
      sample: "สูตรที่ 1 (สัดส่วนเดียว) × DE (ชดเชยการสุ่มหมู่บ้าน) แล้วหารด้วย (1 − อัตราไม่ตอบ)",
      stat: "ร้อยละพร้อม 95% CI ที่คำนึงถึงการสุ่มเป็นกลุ่ม (PSU) และน้ำหนักตัวอย่าง (`svy: prop`)"
    },
    {
      id: "ex2_2",
      scenario: "ข้อ 2: ต้องการหาปัจจัยเสี่ยงของวัณโรคดื้อยาหลายขนาน (MDR-TB) ซึ่งพบน้อย โดยเริ่มจากผู้ป่วยที่ได้รับการวินิจฉัยแล้ว",
      design: "Case-Control Study (ย้อนจากผลไปหาปัจจัย)",
      sample: "สูตรที่ 10: ใช้สัดส่วนการสัมผัสปัจจัยในกลุ่มควบคุม (p₀), OR ที่คาด และจำนวน Controls ต่อ Case (r)",
      stat: "Chi-square แล้วต่อด้วย Logistic regression (`logistic` หรือ `clogit` ถ้าจับคู่) รายงาน Adjusted OR พร้อม 95% CI"
    },
    {
      id: "ex2_3",
      scenario: "ข้อ 3: ต้องการประเมินว่าแบบคัดกรองโรคซึมเศร้า 2 คำถาม (2Q) แยกผู้ป่วยได้แม่นเพียงใดเมื่อเทียบกับการวินิจฉัยของจิตแพทย์",
      design: "Diagnostic Accuracy Study (การศึกษาความแม่นยำของการตรวจ)",
      sample: "สูตรที่ 12 (Buderer): คำนวณจาก Se, Sp ที่คาด, ความคลาดเคลื่อน d และความชุกของโรคในกลุ่มที่จะตรวจ (เลือกค่าที่มากกว่า)",
      stat: "Sensitivity, Specificity, PPV, NPV พร้อม 95% CI รายงานตามแนวทาง STARD 2015"
    },
    {
      id: "ex2_4",
      scenario: "ข้อ 4: อบรม อสม. แล้ววัดคะแนนความรู้ก่อนและหลังอบรมในคนเดิม พบว่าคะแนนมีการกระจายเบ้มาก",
      design: "กึ่งทดลอง ก่อน–หลังกลุ่มเดียว (Quasi-experimental single-group pre–post)",
      sample: "สูตรที่ 7 (Paired means): ใช้ SD ของผลต่างก่อน–หลัง (σ_d) และผลต่างคะแนนที่คาดหวัง (เผื่อเพิ่ม ~15% สำหรับ Non-parametric)",
      stat: "Wilcoxon signed-rank test (`signrank`) รายงานมัธยฐาน (IQR) และมัธยฐานของผลต่าง"
    },
    {
      id: "ex2_5",
      scenario: "ข้อ 5: ต้องการเข้าใจประสบการณ์ ความหมาย และภาระของผู้ดูแลผู้ป่วยติดเตียงในชุมชน",
      design: "การวิจัยเชิงคุณภาพ สัมภาษณ์เชิงลึก (Qualitative study: In-depth interview)",
      sample: "ไม่ใช้สูตรคำนวณ วางแผนเบื้องต้น 9–17 รายจากหลักความอิ่มตัวของข้อมูล (Saturation) และพลังของข้อมูล (Information power)",
      stat: "การวิเคราะห์เชิงประเด็น (Thematic analysis 6 ขั้นตอน) และรายงานตามแนวทาง COREQ / SRQR"
    }
  ];

  var CHECKLIST_ITEMS = [
    { id: "chk_1", text: "1. [Alignment] ปัญหาวิจัยระบุช่องห่างชัดเจน นำไปสู่วัตถุประสงค์หลักเพียงข้อเดียว (One primary outcome) พร้อม PICO/PECO และกรอบแนวคิด (X, Y, ตัวกวน)" },
    { id: "chk_2", text: "2. [Study Design & Measure] เลือกรูปแบบการศึกษาตรงคำถาม และจับคู่ตัวชี้วัดถูกต้อง (งานภาคตัดขวางที่โรคพบบ่อยวางแผนรายงาน PR ไม่ใช่แปล OR เป็นความเสี่ยง)" },
    { id: "chk_3", text: "3. [Sample Size Formula] เลือกสูตรขนาดตัวอย่างตามรูปแบบการศึกษา (หากสำรวจชุมชนฟอร์ม 4A มีทั้งหาความชุกและเปรียบเทียบกลุ่ม ได้คำนวณเทียบและใช้ค่า n ที่เพียงพอแล้ว)" },
    { id: "chk_4", text: "4. [Inputs & Adjustments] ระบุ α, Power, ขนาดผล (MCID) และที่มาของค่าตั้งต้นครบถ้วน · ปรับ DE (กรณีสุ่มกลุ่ม) / FPC และเผื่อสูญหายด้วยการหาร (1 − d) เป็นขั้นสุดท้าย" },
    { id: "chk_5", text: "5. [Population & Sampling] นิยามเกณฑ์คัดเข้า–คัดออก และเลือกวิธีสุ่มตัวอย่างสอดคล้องกับพื้นที่จริง (หากสุ่มไม่ตามสัดส่วนหรือหลายขั้น ได้วางแผนถ่วงน้ำหนักและระบุ PSU)" },
    { id: "chk_6", text: "6. [Measurement & Bias] นิยามเชิงปฏิบัติการและรหัสข้อมูลชัดเจน · เก็บตัวแปรตัวเลขแบบต่อเนื่องไว้ก่อน · ตรวจความตรง/ความเที่ยง และป้องกัน Selection/Measurement bias ตั้งแต่ก่อนเก็บ" },
    { id: "chk_7", text: "7. [Statistical Plan & Dummy Tables] ร่าง Dummy Tables ครบ · วางแผนตรวจการกระจายข้อมูลก่อนเลือกสถิติ · รายงานขนาดผลพร้อม 95% CI ไม่ใช่เพียงค่า p" },
    { id: "chk_8", text: "8. [Reporting Guideline] ตรวจสอบรายการครบตามแนวทางมาตรฐานสากล (STROBE / Kelley Survey Practice / CONSORT 2025 / STARD / TRIPOD+AI / COREQ) และพร้อมนำเสนอฟอร์ม 4A" }
  ];

  var REFERENCES_LIST = [
    "Kaewkungwal, J. (2023a–g). Lecture slides & Analysis using Stata commands (Introduction, Sampling & sample size, Descriptive & comparison, Linear/Logistic/Non-linear regression, Stata handout). Field Epidemiology Training Program (FETP), Mahidol University.",
    "Altman, D. G., & Bland, J. M. (1995). Absence of evidence is not evidence of absence. BMJ, 311(7003), 485. https://doi.org/10.1136/bmj.311.7003.485",
    "Barros, A. J. D., & Hirakata, V. N. (2003). Alternatives for logistic regression in cross-sectional studies: Models that directly estimate the prevalence ratio. BMC Medical Research Methodology, 3, 21. https://doi.org/10.1186/1471-2288-3-21",
    "Bossuyt, P. M., et al. (2015). STARD 2015: Essential items for reporting diagnostic accuracy studies. BMJ, 351, h5527. https://doi.org/10.1136/bmj.h5527",
    "Braun, V., & Clarke, V. (2006). Using thematic analysis in psychology. Qualitative Research in Psychology, 3(2), 77–101. https://doi.org/10.1191/1478088706qp063oa",
    "Buderer, N. M. F. (1996). Incorporating the prevalence of disease into the sample size calculation for sensitivity and specificity. Academic Emergency Medicine, 3(9), 895–900. https://doi.org/10.1111/j.1553-2712.1996.tb03538.x",
    "Campbell, M. K., et al. (2012). CONSORT 2010 statement: Extension to cluster randomised trials. BMJ, 345, e5661. https://doi.org/10.1136/bmj.e5661",
    "Charan, J., & Biswas, T. (2013). How to calculate sample size for different study designs in medical research? Indian Journal of Psychological Medicine, 35(2), 121–126. https://doi.org/10.4103/0253-7176.116232",
    "Cohen, J. (1992). A power primer. Psychological Bulletin, 112(1), 155–159. https://doi.org/10.1037/0033-2909.112.1.155",
    "Collins, G. S., et al. (2024). TRIPOD+AI statement: Updated guidance for reporting clinical prediction models. BMJ, 385, e078378. https://doi.org/10.1136/bmj-2023-078378",
    "Cummings, S. R., Browner, W. S., & Hulley, S. B. (2013). Conceiving the research question. In Designing clinical research (4th ed.). Lippincott Williams & Wilkins.",
    "Dupont, W. D. (1988). Power calculations for matched case-control studies. Biometrics, 44(4), 1157–1168. https://doi.org/10.2307/2531743",
    "Faul, F., et al. (2007). G*Power 3: A flexible statistical power analysis program. Behavior Research Methods, 39(2), 175–191. https://doi.org/10.3758/BF03193146",
    "Fetters, M. D., Curry, L. A., & Creswell, J. W. (2013). Achieving integration in mixed methods designs. Health Services Research, 48(6 Pt 2), 2134–2156. https://doi.org/10.1111/1475-6773.12117",
    "Genser, B., et al. (2007). A guide to modern statistical analysis of immunological data. BMC Immunology, 8, 27. https://doi.org/10.1186/1471-2172-8-27",
    "Greenland, S., Pearl, J., & Robins, J. M. (1999). Causal diagrams for epidemiologic research. Epidemiology, 10(1), 37–48. https://doi.org/10.1097/00001648-199901000-00008",
    "Grimes, D. A., & Schulz, K. F. (2002). An overview of clinical research: The lay of the land. The Lancet, 359(9300), 57–61. https://doi.org/10.1016/S0140-6736(02)07283-5",
    "Guest, G., Bunce, A., & Johnson, L. (2006). How many interviews are enough? Field Methods, 18(1), 59–82. https://doi.org/10.1177/1525822X05279903",
    "Hajian-Tilaki, K. (2014). Sample size estimation in diagnostic test studies. Journal of Biomedical Informatics, 48, 193–204. https://doi.org/10.1016/j.jbi.2014.02.013",
    "Hennink, M., & Kaiser, B. N. (2022). Sample sizes for saturation in qualitative research: A systematic review. Social Science & Medicine, 292, 114523. https://doi.org/10.1016/j.socscimed.2021.114523",
    "Hopewell, S., et al. (2025). CONSORT 2025 statement: Updated guideline for reporting randomised trials. BMJ, 389, e081123. https://doi.org/10.1136/bmj-2024-081123",
    "Julious, S. A. (2004). Sample sizes for clinical trials with Normal data. Statistics in Medicine, 23(12), 1921–1986. https://doi.org/10.1002/sim.1783",
    "Julious, S. A. (2005). Sample size of 12 per group rule of thumb for a pilot study. Pharmaceutical Statistics, 4(4), 287–291. https://doi.org/10.1002/pst.185",
    "Kelley, K., et al. (2003). Good practice in the conduct and reporting of survey research. International Journal for Quality in Health Care, 15(3), 261–266. https://doi.org/10.1093/intqhc/mzg031",
    "Killip, S., Mahfoud, Z., & Pearce, K. (2004). What is an intracluster correlation coefficient? Annals of Family Medicine, 2(3), 204–208. https://doi.org/10.1370/afm.141",
    "Koo, T. K., & Li, M. Y. (2016). Selecting and reporting intraclass correlation coefficients for reliability research. Journal of Chiropractic Medicine, 15(2), 155–163. https://doi.org/10.1016/j.jcm.2016.02.012",
    "Malterud, K., Siersma, V. D., & Guassora, A. D. (2016). Sample size in qualitative interview studies: Guided by information power. Qualitative Health Research, 26(13), 1753–1760. https://doi.org/10.1177/1049732315617444",
    "Mann, C. J. (2003). Observational research methods: Cohort, cross sectional, and case-control studies. Emergency Medicine Journal, 20(1), 54–60. https://doi.org/10.1136/emj.20.1.54",
    "Mickey, R. M., & Greenland, S. (1989). The impact of confounder selection criteria on effect estimation. American Journal of Epidemiology, 129(1), 125–137. https://doi.org/10.1093/oxfordjournals.aje.a115101",
    "Mokkink, L. B., et al. (2010). The COSMIN study taxonomy and definitions of measurement properties. Journal of Clinical Epidemiology, 63(7), 737–745. https://doi.org/10.1016/j.jclinepi.2010.02.006",
    "Noordzij, M., et al. (2010). Sample size calculations: Basic principles and common pitfalls. Nephrology Dialysis Transplantation, 25(5), 1388–1393. https://doi.org/10.1093/ndt/gfp732",
    "O'Brien, B. C., et al. (2014). Standards for reporting qualitative research (SRQR). Academic Medicine, 89(9), 1245–1251. https://doi.org/10.1097/ACM.0000000000000388",
    "Page, M. J., et al. (2021). The PRISMA 2020 statement: Updated guideline for reporting systematic reviews. BMJ, 372, n71. https://doi.org/10.1136/bmj.n71",
    "Peduzzi, P., et al. (1996). Simulation study of events per variable in logistic regression. Journal of Clinical Epidemiology, 49(12), 1373–1379. https://doi.org/10.1016/S0895-4356(96)00236-3",
    "Piaggio, G., et al. (2012). Reporting of noninferiority and equivalence randomized trials: CONSORT extension. JAMA, 308(24), 2594–2604. https://doi.org/10.1001/jama.2012.87802",
    "Richardson, W. S., et al. (1995). The well-built clinical question. ACP Journal Club, 123(3), A12–A13. https://doi.org/10.7326/ACPJC-1995-123-3-A12",
    "Riley, R. D., et al. (2019 & 2020). Calculating the sample size required for developing a clinical prediction model. Statistics in Medicine, 38(7), 1276–1296 & BMJ, 368, m441. https://doi.org/10.1136/bmj.m441",
    "Schoenfeld, D. A. (1983). Sample-size formula for the proportional-hazards regression model. Biometrics, 39(2), 499–503. https://doi.org/10.2307/2531021",
    "Thabane, L., et al. (2009). Posing the research question: Not so simple. Canadian Journal of Anesthesia, 56(1), 71–79. https://doi.org/10.1007/s12630-008-9007-4",
    "Thiese, M. S. (2014). Observational and interventional study design types. Biochemia Medica, 24(2), 199–210. https://doi.org/10.11613/BM.2014.022",
    "Tong, A., Sainsbury, P., & Craig, J. (2007). COREQ: A 32-item checklist for interviews and focus groups. International Journal for Quality in Health Care, 19(6), 349–357. https://doi.org/10.1093/intqhc/mzm042",
    "VanderWeele, T. J. (2019). Principles of confounder selection. European Journal of Epidemiology, 34(3), 211–219. https://doi.org/10.1007/s10654-019-00494-6",
    "Varkevisser, C. M., Pathmanathan, I., & Brownlee, A. (2003). Designing and conducting health systems research projects: Vol. 1. KIT / IDRC. https://idrc-crdi.ca/sites/default/files/openebooks/069-1/index.html",
    "Vittinghoff, E., & McCulloch, C. E. (2007). Relaxing the rule of ten events per variable. American Journal of Epidemiology, 165(6), 710–718. https://doi.org/10.1093/aje/kwk052",
    "von Elm, E., et al. (2007). The STROBE statement: Guidelines for reporting observational studies. The Lancet, 370(9596), 1453–1457. https://doi.org/10.1016/S0140-6736(07)61602-X",
    "Wang, X., & Ji, X. (2020). Sample size estimation in clinical research. Chest, 158(1, Suppl.), S12–S20. https://doi.org/10.1016/j.chest.2020.03.010",
    "Wong, G., et al. (2013). RAMESES publication standards: Realist syntheses. BMC Medicine, 11, 21. https://doi.org/10.1186/1741-7015-11-21",
    "Zou, G. (2004). A modified Poisson regression approach to prospective studies with binary data. American Journal of Epidemiology, 159(7), 702–706. https://doi.org/10.1093/aje/kwh090"
  ];

  function normalizeHubSec(s) {
    var v = String(s || "all").trim().toLowerCase();
    if (v === "stage1" || v === "stage2" || v === "problem" || v === "question") return "problem-question";
    if (v === "tree" || v === "samplesize" || v === "sample-size") return "decision-tree";
    if (v === "stat" || v === "stats" || v === "stage5") return "analysis";
    if (["all", "problem-question", "decision-tree", "sampling", "analysis", "blueprint"].indexOf(v) >= 0) return v;
    return "all";
  }

  function renderOverviewPathwayCardHtml() {
    return (
      '<section class="ep-hsd-card" id="hsdSecOverview">' +
        '<div class="ep-hsd-card-head">' +
          '<div>' +
            '<span class="ep-hsd-card-kicker">FIVE-STAGE RESEARCH PATHWAY &amp; ALIGNMENT CHECK · ภาพรวมเส้นทางการวิจัย 5 ขั้น</span>' +
            '<h3 class="ep-hsd-card-title">เส้นทางการวิจัยห้าขั้น: จากปัญหาสู่การวิเคราะห์ (From Problem to Analysis)</h3>' +
            '<p class="ep-hsd-card-sub" style="margin-bottom:4px;font-size:13px;opacity:0.9;"><em>เรียบเรียงโดย ณัฐวุฒิ เอี่ยงธนรัตน์ · บูรณาการจากเนื้อหาและสื่อการสอนหมวดระบาดวิทยาและชีวสถิติของคณาจารย์ผู้สอน RACM 303</em></p>' +
            '<p class="ep-hsd-card-sub">งานวิจัยและการสำรวจสุขภาพที่ดีมี<strong>เส้นเดียวกันตลอดทั้งเรื่อง (Alignment)</strong> — ปัญหานำไปสู่คำถามวิจัย คำถามวิจัยกำหนดรูปแบบการศึกษา รูปแบบการศึกษากำหนดวิธีสุ่ม ขนาดตัวอย่างและสถิติ และผลการวิเคราะห์ต้องกลับมาตอบคำถามวิจัยข้อเดิม</p>' +
          '</div>' +
          '<a class="btn sm teal" href="downloads/เส้นทางการวิจัย_5_ขั้น_Study_Design_to_Sample_Size_2569.md?v=20261205auth1" download>📥 ดาวน์โหลดเอกสารคำสอนฉบับเต็ม (.md)</a>' +
        '</div>' +

        '<div class="ep-hsd-keymsg-grid">' +
          '<div class="ep-hsd-keymsg-item"><strong>1. เส้นเดียวกันทั้งเรื่อง (Alignment)</strong>ปัญหา → คำถามวิจัย → รูปแบบการศึกษา → วิธีสุ่ม ขนาดตัวอย่าง และสถิติ → ผลวิเคราะห์ตอบคำถามข้อเดิม</div>' +
          '<div class="ep-hsd-keymsg-item"><strong>2. รูปแบบกำหนดสูตร (Design Dictates Formula)</strong>ไม่มีสูตรเดียวที่ใช้ได้กับทุกรูปแบบ รูปแบบการศึกษาและวัตถุประสงค์หลักเป็นตัวกำหนดสูตรเสมอ (Charan &amp; Biswas, 2013)</div>' +
          '<div class="ep-hsd-keymsg-item"><strong>3. สถิติกำหนดด้วย 3 สิ่งหลัก</strong>ได้แก่ (1) ชนิดตัวแปรผลลัพธ์ Y, (2) จำนวนและลักษณะกลุ่ม (อิสระ vs จับคู่), และ (3) รูปร่างการกระจายข้อมูล (Kaewkungwal, 2023a)</div>' +
          '<div class="ep-hsd-keymsg-item"><strong>4. รายงานขนาดผลพร้อม 95% CI เสมอ</strong>ไม่ดูเพียงค่า p เพราะค่า p &gt; 0.05 ไม่ได้แปลว่าไม่มีผล (Absence of evidence ≠ evidence of absence; Altman &amp; Bland, 1995)</div>' +
        '</div>' +

        renderFigureCardHtml("pathway") +

        '<div>' +
          '<div style="font-family:var(--font-display);font-size:14.6px;font-weight:700;margin-bottom:8px;color:var(--ink,#0f172a);">📋 ตารางที่ 1 ห้าขั้นของการวิจัยเชื่อมกับสิบคำถามเติมคำโครงร่าง (Fill in the Blanks Q2–Q9) และผลผลิตที่ต้องได้</div>' +
          '<div class="ep-dss-matrix-wrap">' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>ขั้น</th><th>คำถามเติมคำที่ตอบ (Fill in the Blanks)</th><th>ผลผลิตที่ต้องส่งต่อให้ขั้นถัดไป (Output)</th></tr></thead>' +
              '<tbody>' +
                '<tr><td><strong>ขั้นที่ 1 ระบุปัญหา</strong> (Problem identification)</td><td>Q2 ที่มาและการทบทวนวรรณกรรม (Background)</td><td>ข้อความปัญหา ความสำคัญ สิ่งที่รู้แล้ว และช่องว่างความรู้ (Knowledge gap)</td></tr>' +
                '<tr><td><strong>ขั้นที่ 2 ตั้งคำถามวิจัย</strong> (Research question)</td><td>Q3 คำถามวิจัย · Q4 สมมติฐาน · Q5 เหตุผลหรือทฤษฎี</td><td>คำถามหลักหนึ่งข้อ สมมติฐาน และกรอบแนวคิดที่ระบุตัวแปร X, Y และตัวแปรกวน</td></tr>' +
                '<tr><td><strong>ขั้นที่ 3 เลือกรูปแบบการศึกษา</strong> (Study design)</td><td>Q6 รูปแบบการศึกษา</td><td>รูปแบบการศึกษา และตัวชี้วัดความสัมพันธ์ที่จะรายงาน (PR, RR, IRR, HR หรือ OR)</td></tr>' +
                '<tr><td><strong>ขั้นที่ 4 เก็บข้อมูล</strong> (Data collection)</td><td>Q7 ข้อมูล</td><td>เกณฑ์ประชากร วิธีสุ่ม ขนาดตัวอย่าง เครื่องมือวัด และนิยามตัวแปร</td></tr>' +
                '<tr><td><strong>ขั้นที่ 5 วิเคราะห์หรือสังเคราะห์</strong> (Analysis / Synthesis)</td><td>Q7 การวิเคราะห์ → นำไปสู่ Q8 ผลการศึกษา และ Q9 ข้อจำกัด</td><td>แผนการวิเคราะห์ที่ตอบคำถามหลัก และขนาดผลพร้อม 95% CI</td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderStage1And2CardHtml(hubState) {
    var scores = hubState.critScores;
    var totalScore = 0;
    var ethicsFail = Number(scores.ethics) === 1;
    var relFail = Number(scores.relevance) === 1 || Number(scores.duplication) === 1;
    SEVEN_CRITERIA.forEach(function (c) {
      totalScore += Number(scores[c.id] || 2);
    });

    return (
      '<section class="ep-hsd-card" id="hsdSecStage12">' +
        '<div class="ep-hsd-card-head">' +
          '<div>' +
            '<span class="ep-hsd-card-kicker">STAGE 01 &amp; 02 · PROBLEM IDENTIFICATION (7 CRITERIA) &amp; RESEARCH QUESTION (PICO · FINER · DAG)</span>' +
            '<h3 class="ep-hsd-card-title">ขั้นที่ 1 ระบุปัญหาวิจัย (เกณฑ์ 7 ข้อ) และขั้นที่ 2 ตั้งคำถามวิจัย สมมติฐาน &amp; ตัวแปร</h3>' +
            '<p class="ep-hsd-card-sub"><strong>ปัญหาไม่ใช่หัวข้อ!</strong> “ความดันโลหิตสูง” เป็นเพียงหัวข้อ ส่วน “ผู้ป่วยความดันโลหิตสูงในอำเภอนี้ควบคุมความดันได้ต่ำกว่าเป้าหมายมาก” จึงเป็นปัญหา — คือ<strong>ช่องห่างระหว่างสิ่งที่เป็นอยู่กับสิ่งที่ควรเป็น (Discrepancy)</strong> ที่ระบุขนาด ใครได้รับผล และความรุนแรง (Varkevisser et al., 2003)</p>' +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-two-col">' +
          '<div class="ep-hsd-info-box is-teal">' +
            '<h5>🌪️ 1.3 กรวยสามช่วงจากปัญหาสู่ช่องว่างความรู้ (Knowledge Gap Funnel)</h5>' +
            '<ul>' +
              '<li><strong>ช่วงที่ 1 ความสำคัญของปัญหา (Importance):</strong> เช่น ผู้ป่วยความดันโลหิตสูงที่ขึ้นทะเบียนในอำเภอควบคุมความดันได้ตามเกณฑ์เพียงส่วนน้อย</li>' +
              '<li><strong>ช่วงที่ 2 สิ่งที่งานวิจัยเดิมพบแล้ว (Existing research · 1 ย่อหน้า 1 ประเด็น):</strong> งานในพื้นที่อื่นพบว่าการเยี่ยมบ้านโดย อสม. ช่วยให้ผู้ป่วยกินยาสม่ำเสมอขึ้น</li>' +
              '<li><strong>ช่วงที่ 3 ช่องว่างความรู้หรือข้อขัดแย้ง (Gap → นำไปสู่คำถามวิจัยโดยตรง):</strong> ยังไม่มีงานที่ทดสอบว่าการเยี่ยมบ้านร่วมกับการติดตามทางโทรศัพท์ช่วยให้ควบคุมความดันได้ดีขึ้นในบริบทของ รพ.สต. หรือไม่</li>' +
            '</ul>' +
          '</div>' +
          '<div class="ep-hsd-info-box is-blue">' +
            '<h5>🔎 2.2–2.3 เกณฑ์ FINER · สมมติฐาน (H₀) · บทบาทตัวแปร &amp; แผนภาพเหตุผล (DAG)</h5>' +
            '<ul>' +
              '<li><strong>เกณฑ์ FINER:</strong> ทำได้จริง (Feasible) · น่าสนใจ (Interesting) · ให้ความรู้ใหม่ (Novel) · มีจริยธรรม (Ethical) · มีประโยชน์ต่อการตัดสินใจ (Relevant)</li>' +
              '<li><strong>สมมติฐาน:</strong> งานเชิงพรรณนา (“มีเท่าไร”) <em>ไม่ต้องมีสมมติฐาน</em> ส่วนงานเชิงวิเคราะห์ต้องตั้ง <strong>Null hypothesis (H₀)</strong> เช่น สัดส่วนเกิดโรคหรือค่าเฉลี่ยสองกลุ่มเท่ากัน</li>' +
              '<li><strong>ตัวแปร 3 บทบาท:</strong> ตัวแปรต้น (X), ตัวแปรตาม (Y), และตัวแปรภายนอก (Extraneous/Confounder) ซึ่งควบคุมได้ตอนออกแบบ (คัดเข้า–ออก, จับคู่, สุ่ม) หรือวัดเก็บไว้ปรับตอนวิเคราะห์ด้วย <strong>Causal diagram (DAG)</strong> (Greenland et al., 1999)</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<div style="font-family:var(--font-display);font-size:14.6px;font-weight:700;color:var(--ink,#0f172a);">⚖️ 1.2 ตารางประเมินเกณฑ์เลือกหัวข้อวิจัย 7 ข้อ (ให้คะแนน 1–3 ร่วมกับพื้นที่ — Varkevisser et al., 2003)</div>' +
            '<span class="ep-dss-pill ' + (ethicsFail ? "is-rose" : relFail ? "is-amber" : "is-teal") + '">' +
              (ethicsFail
                ? "⛔ ไม่ผ่านจริยธรรม (1 คะแนน): ห้ามทำเด็ดขาด แม้เกณฑ์อื่นเต็ม!"
                : relFail
                ? "⚠️ ไม่สำคัญหรือซ้ำงานเดิม (1 คะแนน): ควรทบทวนหัวข้อใหม่ (คะแนนรวม " + totalScore + "/21)"
                : "✅ คะแนนรวมหัวข้อนี้: " + totalScore + " / 21 คะแนน (ยิ่งสูงยิ่งน่าทำ)") +
            '</span>' +
          '</div>' +
          '<div class="ep-hsd-scale-legend">' +
            '<strong>เกณฑ์การให้คะแนน 1–3 ในแต่ละข้อ (Rating Scale):</strong>' +
            '<span class="ep-dss-pill is-rose">1 คะแนน = ต่ำ / ไม่เข้าเกณฑ์ (ไม่ควรทำหรือมีอุปสรรคใหญ่)</span>' +
            '<span class="ep-dss-pill is-amber">2 คะแนน = ปานกลาง / พอทำได้แต่ต้องปรับขอบเขตหรือเงื่อนไข</span>' +
            '<span class="ep-dss-pill is-teal">3 คะแนน = สูง / เหมาะสมชัดเจนและพร้อมดำเนินการ</span>' +
          '</div>' +
          '<div class="ep-dss-matrix-wrap">' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>เกณฑ์ทั้ง 7 ข้อ</th><th>คำถามที่ต้องตอบ &amp; ผลถ้าไม่ผ่าน</th><th>ลองให้คะแนนและดูความหมายแต่ละระดับ (1 · 2 · 3 คะแนน)</th></tr></thead>' +
              '<tbody>' +
                SEVEN_CRITERIA.map(function (c) {
                  var cur = Number(scores[c.id] || 2);
                  return (
                    '<tr>' +
                      '<td style="min-width:190px;"><strong>' + esc(c.name) + '</strong></td>' +
                      '<td style="min-width:220px;"><div>' + esc(c.q) + '</div><div style="margin-top:3px;font-size:11.8px;color:#b45309;"><strong>ถ้าได้ 1:</strong> ' + esc(c.fail) + '</div></td>' +
                      '<td><div class="ep-hsd-score-group">' +
                        [1, 2, 3].map(function (val) {
                          var toneCls = val === 1 ? (c.veto ? " is-danger" : " is-warn") : val === 2 ? " is-warn" : "";
                          var descTxt = (c.rubric && c.rubric[val]) || "";
                          return (
                            '<button type="button" class="ep-hsd-score-btn' + toneCls + (cur === val ? " is-on" : "") + '" data-crit-id="' + esc(c.id) + '" data-crit-val="' + val + '">' +
                              '<span class="ep-hsd-score-num">' + val + '</span>' +
                              '<span class="ep-hsd-score-txt">' + esc(descTxt) + '</span>' +
                            '</button>'
                          );
                        }).join("") +
                      '</div></td>' +
                    '</tr>'
                  );
                }).join("") +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-two-col">' +
          '<div class="ep-hsd-info-box">' +
            '<h5>🧩 2.1 แยกองค์ประกอบคำถามด้วย PICO หรือ PECO (Richardson et al., 1995)</h5>' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>องค์ประกอบ</th><th>ตัวอย่าง PICO (การเยี่ยมบ้าน)</th><th>ตัวอย่าง PECO (บุหรี่กับน้ำหนักทารก)</th></tr></thead>' +
              '<tbody>' +
                '<tr><td><strong>P</strong> (Population)</td><td>ผู้ป่วย HT ที่ขึ้นทะเบียนกับ รพ.สต.</td><td>หญิงตั้งครรภ์ที่มาฝากครรภ์</td></tr>' +
                '<tr><td><strong>I / E</strong> (Intervention / Exposure)</td><td>เยี่ยมบ้านโดย อสม. + โทรติดตาม</td><td>สูบบุหรี่ระหว่างตั้งครรภ์</td></tr>' +
                '<tr><td><strong>C</strong> (Comparison)</td><td>การดูแลตามปกติ</td><td>ไม่สูบบุหรี่</td></tr>' +
                '<tr><td><strong>O</strong> (Outcome)</td><td>สัดส่วนผู้ที่ควบคุมความดันได้ที่ 6 เดือน</td><td>ทารกน้ำหนักแรกเกิด &lt; 2,500 กรัม</td></tr>' +
                '<tr><td><strong>T</strong> (Time)</td><td>6 เดือน</td><td>ตลอดการตั้งครรภ์</td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
          '<div class="ep-hsd-info-box">' +
            '<h5>🧭 2.4 ชนิดของคำถามบอกทางไปสู่รูปแบบการศึกษาโดยตรง</h5>' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>คำถามขึ้นต้นว่า</th><th>ชนิดคำถาม</th><th>รูปแบบการศึกษาที่มักใช้</th></tr></thead>' +
              '<tbody>' +
                '<tr><td>มีเท่าไร พบบ่อยเพียงใด</td><td>เชิงพรรณนา (Descriptive)</td><td>ภาคตัดขวางเชิงพรรณนา</td></tr>' +
                '<tr><td>สัมพันธ์กันหรือไม่</td><td>เชิงวิเคราะห์ (Association)</td><td>ภาคตัดขวางเชิงวิเคราะห์, Case-Control, Cohort</td></tr>' +
                '<tr><td>ได้ผลหรือไม่</td><td>ผลของการรักษา/โปรแกรม (Effect)</td><td>RCT, กึ่งทดลอง (Quasi-experimental)</td></tr>' +
                '<tr><td>ตรวจแม่นเพียงใด</td><td>ความแม่นของการตรวจ (Diagnostic)</td><td>Diagnostic accuracy study</td></tr>' +
                '<tr><td>ใครเสี่ยงมากกว่า</td><td>พยากรณ์/ทำนาย (Prognosis/Prediction)</td><td>Cohort, Development cohort</td></tr>' +
                '<tr><td>ทำไม อย่างไร รู้สึกอย่างไร</td><td>ทำความเข้าใจ (Exploratory)</td><td>การวิจัยเชิงคุณภาพ (IDI, FGD)</td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderSamplingAndMeasurementCardHtml(hubState) {
    var curS = SAMPLING_METHODS.find(function (m) { return m.id === hubState.sampId; }) || SAMPLING_METHODS[4];
    return (
      '<section class="ep-hsd-card" id="hsdSecSampling">' +
        '<div class="ep-hsd-card-head">' +
          '<div>' +
            '<span class="ep-hsd-card-kicker">STAGE 04B · SELECTION CRITERIA · 8 SAMPLING TECHNIQUES &amp; MEASUREMENT / BIAS CONTROL</span>' +
            '<h3 class="ep-hsd-card-title">ขั้นที่ 4 เก็บข้อมูล: เกณฑ์คัดเลือก · วิธีสุ่มตัวอย่างครบ 8 วิธี · คุณภาพการวัด (COSMIN/ICC) และการป้องกันอคติ</h3>' +
            '<p class="ep-hsd-card-sub">การสุ่มแบบอาศัยความน่าจะเป็น (Probability sampling) ช่วยให้อ้างอิงผลไปถึงประชากรได้ ส่วนการวัดที่นิยามชัดเจนช่วยป้องกันอคติที่แก้ไขย้อนหลังในการวิเคราะห์ไม่ได้</p>' +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-four-col">' +
          '<div class="ep-hsd-info-box is-blue"><h5>1. Target &amp; Study Population</h5><p>ระบุประชากรเป้าหมายและประชากรศึกษาให้ตรงคำถามวิจัย ทั้งลักษณะประชากร ลักษณะทางคลินิก พื้นที่ และช่วงเวลา</p></div>' +
          '<div class="ep-hsd-info-box is-blue"><h5>2. Inclusion vs Exclusion</h5><p><strong>Inclusion</strong> คือคุณลักษณะเข้าศึกษา ส่วน <strong>Exclusion</strong> คือกลุ่มย่อยในผู้ผ่านเกณฑ์ที่ไม่ศึกษา เช่น เสี่ยงขาดติดตามสูง ให้ข้อมูลครบไม่ได้ ข้อจำกัดจริยธรรม</p></div>' +
          '<div class="ep-hsd-info-box is-teal"><h5>3. กฎทอง Multi-stage PSU</h5><p>การเพิ่มจำนวนหน่วยขั้นแรก (PSU) และลดคนต่อกลุ่มให้ผลน่าเชื่อถือกว่า เช่น <strong>600 PSU × 10 ครัวเรือน</strong> ดีกว่า 400 PSU × 15 ครัวเรือน (Kaewkungwal, 2023b)</p></div>' +
          '<div class="ep-hsd-info-box is-amber"><h5>4. Random Sampling ≠ Randomisation</h5><p><strong>Random sampling</strong> สุ่มคนเข้าศึกษาเพื่ออ้างอิงประชากร ส่วน <strong>Randomisation</strong> สุ่มแบ่งกลุ่มรักษาเพื่อให้สองกลุ่มเทียบกันได้</p></div>' +
        '</div>' +

        '<div>' +
          '<div style="font-family:var(--font-display);font-size:14.4px;font-weight:700;margin-bottom:8px;color:var(--ink,#0f172a);">🎯 คลิกเลือกวิธีสุ่มตัวอย่างทั้ง 8 วิธี (Probability 5 วิธี · Non-probability 3 วิธี รวม Snowball &amp; RDS):</div>' +
          '<div class="ep-hsd-samp-tabs" role="tablist">' +
            SAMPLING_METHODS.map(function (m) {
              return (
                '<button type="button" class="ep-hsd-samp-tab ' + (m.id === curS.id ? "is-active" : "") + '" data-hsd-samp="' + esc(m.id) + '">' +
                  '<small>' + esc(m.tag) + '</small>' +
                  '<strong>' + esc(m.thName) + '</strong>' +
                  '<span style="font-size:11.2px;color:var(--muted,#64748b);">' + esc(m.name) + '</span>' +
                '</button>'
              );
            }).join("") +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-samp-detail">' +
          '<div style="display:flex;flex-direction:column;gap:9px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<span class="ep-dss-pill is-teal">' + esc(curS.tag) + ' · ' + esc(curS.name) + '</span>' +
              '<span class="ep-dss-pill is-blue">ค่าตั้งต้น DE = ' + curS.deff.toFixed(1) + '</span>' +
            '</div>' +
            '<div class="ep-dss-formula-banner" style="font-size:12.4px;">' + esc(curS.formula) + '</div>' +
            '<div style="font-size:13.2px;line-height:1.56;color:var(--ink,#0f172a);">' +
              '<div><strong>🛠️ ขั้นตอนปฏิบัติจริง:</strong> ' + esc(curS.howToField) + '</div>' +
              '<div style="margin-top:6px;"><strong>✅ เหมาะเมื่อ:</strong> ' + esc(curS.whenBest) + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:10px;justify-content:space-between;">' +
            '<div class="ep-hsd-info-box is-teal"><h5>📐 ผลต่อขนาดตัวอย่างและการวิเคราะห์</h5><p>' + esc(curS.sampleSizeImpact) + '</p></div>' +
            '<div class="ep-dss-pitfall-box"><strong>⚠️ สิ่งที่ต้องระวัง:</strong> ' + esc(curS.biasWarning) + '</div>' +
            '<button type="button" class="btn sm primary" data-apply-samp-deff="' + curS.deff + '" data-apply-samp-fpc="' + (curS.fpcOk ? "1" : "0") + '">⚡ ส่งค่า DE = ' + curS.deff.toFixed(1) + ' เข้าเครื่องคำนวณขนาดตัวอย่าง</button>' +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-three-col">' +
          '<div class="ep-hsd-info-box is-teal">' +
            '<h5>📏 4.4.1 ชนิดตัวแปร &amp; นิยามปฏิบัติการ (Operational Definition)</h5>' +
            '<ul>' +
              '<li><strong>เชิงกลุ่ม (Categorical):</strong> นามบัญญัติ (Nominal เช่น สูตรยา) และอันดับ (Ordinal เช่น รุนแรงน้อย–มาก)</li>' +
              '<li><strong>เชิงปริมาณ (Quantitative):</strong> ไม่ต่อเนื่อง (Discrete เช่น จำนวนบุตร) และต่อเนื่อง — อันตรภาค (Interval ไม่มีศูนย์แท้ เช่น °C) กับอัตราส่วน (Ratio มีศูนย์แท้ เช่น BMI)</li>' +
              '<li><strong>ห้ามจัดกลุ่มตัวแปรต่อเนื่องโดยไม่จำเป็น</strong> เพราะเสียข้อมูลและลด Power · กำหนดรหัสล่วงหน้า เช่น <code>1=ใช่, 2=ไม่ใช่, 99=ไม่มีข้อมูล</code></li>' +
            '</ul>' +
          '</div>' +
          '<div class="ep-hsd-info-box is-blue">' +
            '<h5>🛡️ 4.4.2 ความเที่ยง ความตรง &amp; เกณฑ์แปลผล ICC (COSMIN / Koo &amp; Li, 2016)</h5>' +
            '<ul>' +
              '<li>เครื่องมือที่ดีต้องมี <strong>ความเที่ยง (Reliability)</strong> วัดซ้ำได้เหมือนเดิม, <strong>ความตรง (Validity)</strong> วัดตรงสิ่งที่ตั้งใจวัด, และ <strong>ความไวต่อการเปลี่ยนแปลง (Responsiveness)</strong> เมื่อติดตามผล (Mokkink et al., 2010)</li>' +
              '<li><strong>เกณฑ์แปลผลช่วง 95% CI ของ ICC (ตัวแปรต่อเนื่อง):</strong> <code>&lt; 0.50</code> ต่ำ · <code>0.50–0.75</code> ปานกลาง · <code>0.75–0.90</code> ดี · <code>&gt; 0.90</code> ดีมาก (Koo &amp; Li, 2016)</li>' +
            '</ul>' +
          '</div>' +
          '<div class="ep-hsd-info-box is-rose">' +
            '<h5>⚠️ 4.4.3 อคติ 3 ชนิด: อะไรแก้ตอนวิเคราะห์ไม่ได้?</h5>' +
            '<ul>' +
              '<li><strong>Selection bias (อคติจากการเลือก)</strong> และ <strong>Measurement bias (อคติจากการวัด):</strong> <em>แก้ไขในขั้นวิเคราะห์ไม่ได้เลย!</em> ต้องป้องกันตั้งแต่การออกแบบและการเก็บข้อมูลเท่านั้น</li>' +
              '<li><strong>Confounding (ตัวแปรกวน):</strong> ปรับแก้ในขั้นวิเคราะห์ได้ (Stratified / Regression) <em>แต่ต้องวางแผนวัดเก็บตัวแปรนั้นมาตั้งแต่ขั้นที่ 4!</em></li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  function renderStage5AnalysisCardHtml(hubState) {
    var curStat = STAT_ADVISOR_CASES.find(function (x) { return x.id === hubState.statCaseId; }) || STAT_ADVISOR_CASES[0];
    return (
      '<section class="ep-hsd-card" id="hsdSecAnalysis">' +
        '<div class="ep-hsd-card-head">' +
          '<div>' +
            '<span class="ep-hsd-card-kicker">STAGE 05 · STATISTICAL DECISION TREE (STATA &amp; SPSS) · CONFOUNDING · REGRESSION &amp; SYNTHESIS</span>' +
            '<h3 class="ep-hsd-card-title">ขั้นที่ 5 วิเคราะห์หรือสังเคราะห์ข้อมูล: แผนผังเลือกสถิติ · ตัวอย่างชุดข้อมูลจริง · ตัวแปรกวน &amp; แนวทางรายงาน</h3>' +
            '<p class="ep-hsd-card-sub">เริ่มจาก<strong>บรรยายข้อมูลและตรวจการกระจายก่อนเสมอ</strong> (`hist Y`, `swilk Y`, `qnorm Y`) จากนั้นเลือกสถิติอนุมานตามชนิดของ Y จำนวน/ลักษณะกลุ่ม และการกระจาย พร้อมรายงาน<strong>ขนาดผลคู่กับ 95% CI</strong></p>' +
          '</div>' +
        '</div>' +

        renderFigureCardHtml("analysisTree") +

        '<div class="ep-hsd-stat-advisor">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
            '<div style="font-family:var(--font-display);font-size:15.2px;font-weight:800;color:var(--ink,#0f172a);">🧮 Interactive Statistical Test Advisor: เลือกชนิดของตัวแปรตาม (Y) และลักษณะข้อมูลเพื่อดูคำสั่ง Stata &amp; SPSS</div>' +
            '<select id="hsdStatCaseSelect" style="max-width:520px;padding:8px 12px;border-radius:10px;border:1px solid var(--border,#cbd5e1);font-family:var(--font-display);font-size:13.3px;font-weight:700;background:var(--surface,#fff);color:var(--ink,#0f172a);">' +
              STAT_ADVISOR_CASES.map(function (sc) {
                return '<option value="' + esc(sc.id) + '" ' + (sc.id === curStat.id ? "selected" : "") + '>' + esc(sc.label) + '</option>';
              }).join("") +
            '</select>' +
          '</div>' +
          '<div class="ep-hsd-stat-result">' +
            '<div style="display:flex;flex-direction:column;gap:6px;">' +
              '<span class="ep-dss-pill is-teal" style="align-self:flex-start;">สถิติที่แนะนำ: ' + esc(curStat.testName) + '</span>' +
              '<div style="font-size:13px;"><strong>💻 คำสั่ง Stata:</strong> <code>' + esc(curStat.stata) + '</code></div>' +
              '<div style="font-size:13px;"><strong>🖥️ เมนู SPSS:</strong> <code>' + esc(curStat.spss) + '</code></div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:6px;font-size:13px;line-height:1.52;">' +
              '<div><strong>📊 การรายงานผล:</strong> ' + esc(curStat.report) + '</div>' +
              '<div style="color:#0f766e;"><strong>📌 ตัวอย่างจริงจากชุดข้อมูลวิชา:</strong> ' + esc(curStat.example) + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="font-size:12.4px;color:var(--muted,#475569);">💡 <strong>กรณีข้อมูลเก็บเป็นกลุ่ม (เช่น รพ.สต. เดียวกัน) หรือวัดซ้ำหลายครั้ง:</strong> ข้อมูลไม่เป็นอิสระต่อกัน ต้องใช้ GEE (<code>xtgee</code>) หรือแบบจำลองหลายระดับ Mixed model (<code>mixed</code>, <code>melogit</code>) แทนสถิติพื้นฐานเสมอ</div>' +
        '</div>' +

        '<div class="ep-hsd-two-col">' +
          '<div class="ep-hsd-info-box is-blue">' +
            '<h5>📊 5.1 บรรยายข้อมูลก่อนเสมอ: ทำไมข้อมูลเบ้ห้ามดูแต่ Mean? (ตัวอย่าง IgG)</h5>' +
            '<ul>' +
              '<li><strong>สมมาตร (ใกล้เคียงปกติ):</strong> คะแนนความรู้โควิด-19 นศ.ญี่ปุ่น 361 คน มีความเบ้ 0.09 → รายงาน <strong>Mean 80.80 (SD 12.70), 95% CI 79.49–82.12</strong> ได้ (`sum Y, detail`, `mean Y`)</li>' +
              '<li><strong>เบ้ขวามาก (Skewed):</strong> แอนติบอดี IgG หลังวัคซีนเข็ม 3 (n = 427, ความเบ้ 2.27) มีค่าเฉลี่ยเลขคณิต <strong>82.04</strong> ถูกดึงด้วยค่าสุดโต่ง แต่<strong>ค่าเฉลี่ยเรขาคณิตคือ 27.79</strong> ใกล้<strong>มัธยฐาน 28.34</strong> (`means Y`) → ต้องรายงาน Median (IQR) หรือ Geometric mean!</li>' +
            '</ul>' +
          '</div>' +
          '<div class="ep-hsd-info-box is-amber">' +
            '<h5>⚖️ 5.5 ตัวแปรกวน (Confounding): กรณีศึกษา OC กับกล้ามเนื้อหัวใจตาย MI (n = 1,976)</h5>' +
            '<ul>' +
              '<li><strong>ไม่ปรับอายุ (Crude OR):</strong> <code>1.68 (95% CI 1.10–2.58)</code> เพราะหญิงอายุน้อยใช้ยาคุมมากกว่า (22.6% vs 2.7%) แต่เกิด MI น้อยกว่า (2.1% vs 24.4%) อายุจึงกดความสัมพันธ์จริงไว้!</li>' +
              '<li><strong>เมื่อปรับอายุแล้ว:</strong> Mantel–Haenszel OR พุ่งเป็น <strong>3.97 (2.43–6.49)</strong> และ Logistic OR = <strong>4.00 (2.45–6.53)</strong> (เปลี่ยน &gt; 10% · Homogeneity p = 0.17 รวมเป็นค่าเดียวได้)</li>' +
              '<li><strong>หลักเลือกตัวกวน:</strong> ใช้ Change-in-estimate ≥ 10% ดีกว่าคัดด้วย p &lt; 0.05 (Mickey &amp; Greenland, 1989) และไม่ปรับตัวแปรเครื่องมือ Instrumental variable (VanderWeele, 2019)</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div style="font-family:var(--font-display);font-size:14.6px;font-weight:700;margin-bottom:8px;color:var(--ink,#0f172a);">📚 5.4 สรุป 7 กรณีศึกษาจากชุดข้อมูลประกอบวิชา (คำถาม → ชนิดของ Y → สถิติ → ผลลัพธ์และบทเรียนสำคัญ)</div>' +
          '<div class="ep-dss-matrix-wrap">' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>กรณีศึกษา</th><th>ชนิดของ Y และกลุ่ม</th><th>สถิติที่ใช้</th><th>ผลการวิเคราะห์และข้อสังเกตสำคัญ</th></tr></thead>' +
              '<tbody>' +
                '<tr><td><strong>ก. ภาวะหมดไฟเภสัชกรฝรั่งเศส</strong></td><td>ต่อเนื่อง ปกติ · 2 กลุ่มอิสระ</td><td><code>sdtest</code> แล้ว <code>ttest</code></td><td>ชาย (n=429) เฉลี่ย 72.78 vs หญิง (n=886) เฉลี่ย 68.10 (SD ~18.8 เท่ากัน p=0.98) ชายสูงกว่า 4.68 คะแนน (p &lt; 0.001)</td></tr>' +
                '<tr><td><strong>ข. การเรียนแบบผสมผสาน นศ.เภสัช</strong></td><td>ต่อเนื่อง · 3 กลุ่ม + ปรับตัวกวน</td><td><code>oneway</code> แล้ว <code>regress</code></td><td>บรรยาย 52.11, เว็บ 56.66 (SD 8.74 ต่างจากกลุ่มอื่นมาก!), ผสมผสาน 64.26 · ปรับคะแนนก่อนเรียนและเพศแล้ว ผสมผสานสูงกว่าบรรยาย 12.0 คะแนน (R² = 0.42)</td></tr>' +
                '<tr><td><strong>ค. ค่า Ct โควิด-19 ในกานา</strong></td><td>ต่อเนื่อง ไม่ปกติ · 2 กลุ่มอิสระ</td><td>Mann–Whitney (<code>ranksum</code>)</td><td>หญิง 4,235 คน มัธยฐาน 34.89 vs ชาย 4,540 คน มัธยฐาน 34.37 (p = 0.0007) — <em>บทเรียน: n ใหญ่มากทำให้ต่างแค่ 0.5 รอบก็มีนัยสำคัญ แต่ไร้ผลทางคลินิก!</em></td></tr>' +
                '<tr><td><strong>ง. แอนติบอดี NAb ผู้ป่วยโควิดไทย</strong></td><td>ต่อเนื่อง ไม่ปกติ · วัดซ้ำคนเดิม</td><td>Wilcoxon (<code>signrank</code>)</td><td>40 คน มัธยฐานเพิ่มจากสัปดาห์ที่ 1 (84.98) เป็นสัปดาห์ที่ 2 (90.61), z ≈ −4.22, p &lt; 0.001</td></tr>' +
                '<tr><td><strong>จ. เชื้อ Chlamydia suis ในสุกร</strong></td><td>เชิงกลุ่ม · วัดซ้ำตัวเดิม 2 ครั้ง</td><td>McNemar (<code>symmetry</code>)</td><td>589 ตัว พบเชื้อลดจาก 39.9% เป็น 24.8% (คู่ที่ผลไม่ตรงกัน 175 vs 86 ตัว), χ² = 30.35, p &lt; 0.001</td></tr>' +
                '<tr><td><strong>ฉ. ยา tenofovir ในผมกับเม็ดเลือดขาว</strong></td><td>ต่อเนื่องทั้งคู่ · ไม่ปกติ</td><td>Spearman ρ (<code>spearman</code>)</td><td>57 คน มีความสัมพันธ์ไปทางเดียวกัน ρ = 0.64 (p &lt; 0.001)</td></tr>' +
                '<tr><td><strong>ช. มารดาสูบบุหรี่กับทารกน้ำหนักน้อย</strong></td><td>เชิงกลุ่ม &amp; ต่อเนื่อง · ปรับตัวกวน</td><td><code>tab chi</code>, <code>logistic</code>, <code>regress</code></td><td>189 คน ทารก &lt;2,500g พบ 40.5% vs 25.2% · Crude OR 2.02 → Adjusted OR (ปรับน้ำหนักมารดา &amp; เชื้อชาติ) = 2.89 (1.38–6.06) · <em>อนึ่ง t-test น้ำหนักเฉลี่ยให้ผลเดียวกับ simple regress (−281.7 กรัม, p=0.009)</em></td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-two-col">' +
          '<div class="ep-hsd-info-box">' +
            '<h5>📈 5.6 เลือกแบบจำลองถดถอยตามชนิด Y &amp; วัตถุประสงค์</h5>' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>ชนิดของ Y</th><th>แบบจำลอง &amp; ค่าที่รายงาน</th><th>คำสั่ง Stata</th></tr></thead>' +
              '<tbody>' +
                '<tr><td>ต่อเนื่อง ปกติ</td><td>Linear regression → β</td><td><code>regress Y X1 X2</code></td></tr>' +
                '<tr><td>ใช่/ไม่ใช่ (Case-control)</td><td>Logistic → OR (จับคู่: Conditional)</td><td><code>logistic Y X1 X2</code> / <code>clogit</code></td></tr>' +
                '<tr><td>ใช่/ไม่ใช่ (ภาคตัดขวาง/Cohort)</td><td>Modified Poisson → PR หรือ RR</td><td><code>poisson Y X, irr vce(robust)</code></td></tr>' +
                '<tr><td>อันดับ / หลายกลุ่ม</td><td>Ordinal / Multinomial logistic</td><td><code>ologit</code> / <code>mlogit, rr</code></td></tr>' +
                '<tr><td>จำนวนนับ / อัตรา</td><td>Poisson / Negative binomial → IRR</td><td><code>poisson, exposure(t)</code> / <code>nbreg</code></td></tr>' +
                '<tr><td>เวลาจนเกิดเหตุการณ์</td><td>Cox proportional hazards → HR</td><td><code>stcox X1 X2</code> + <code>estat phtest</code></td></tr>' +
                '<tr><td>วัดซ้ำ / เก็บเป็นกลุ่ม</td><td>GEE / Mixed model</td><td><code>xtgee</code>, <code>mixed</code>, <code>melogit</code></td></tr>' +
              '</tbody>' +
            '</table>' +
            '<p style="font-size:12px;margin-top:4px;"><strong>วัตถุประสงค์ถดถอย:</strong> งานสำรวจปัจจัย (คัดทีละตัวเข้าพหุตัวแปร) · งานทดสอบสมมติฐาน (ปรับตัวกวนตามกรอบแนวคิด) · งานทำนาย (เน้น Adjusted R² และระวัง Collinearity) · หากไม่เป็นเส้นตรงให้ดู Scatter plot แล้วแปลง log/ส่วนกลับ/พหุนาม</p>' +
          '</div>' +
          '<div class="ep-hsd-info-box">' +
            '<h5>🧩 5.7–5.8 การสังเคราะห์ข้อมูล &amp; แนวทางรายงานสากล (EQUATOR)</h5>' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>ชนิดงานวิจัย</th><th>วิธีสังเคราะห์หลัก</th><th>แนวทางรายงานมาตรฐาน</th></tr></thead>' +
              '<tbody>' +
                '<tr><td>RCT / Cluster / Non-inferiority</td><td>ITT analysis, Effect size + 95% CI</td><td><strong>CONSORT 2025</strong> (Hopewell et al., 2025) + Extensions</td></tr>' +
                '<tr><td>Cohort, Case-Control, ภาคตัดขวาง</td><td>PR / RR / OR ปรับตัวกวน</td><td><strong>STROBE</strong> (von Elm et al., 2007) · Survey: Kelley (2003)</td></tr>' +
                '<tr><td>ความแม่นของการตรวจ</td><td>Se, Sp, PPV, NPV + 95% CI</td><td><strong>STARD 2015</strong> (Bossuyt et al., 2015)</td></tr>' +
                '<tr><td>แบบจำลองทำนายความเสี่ยง</td><td>Calibration &amp; Discrimination</td><td><strong>TRIPOD+AI</strong> (Collins et al., 2024)</td></tr>' +
                '<tr><td>เชิงคุณภาพ (IDI / FGD)</td><td>Thematic analysis 6 ขั้น (Braun &amp; Clarke)</td><td><strong>COREQ</strong> (Tong, 2007) · <strong>SRQR</strong> (O’Brien, 2014)</td></tr>' +
                '<tr><td>ผสานวิธี (Mixed methods)</td><td>บูรณาการ 3 ระดับ &amp; Joint display (Fetters)</td><td>ตามแนวทางแต่ละส่วนประกอบ</td></tr>' +
                '<tr><td>Systematic review / Realist</td><td>Meta-analysis / CMO configuration</td><td><strong>PRISMA 2020</strong> (Page, 2021) · <strong>RAMESES</strong> (Wong, 2013)</td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  var SAMPLE_SIZE_TEMPLATE_TXT =
    "ขนาดตัวอย่างคำนวณด้วยสูตรเปรียบเทียบค่าเฉลี่ยสองกลุ่มอิสระ กำหนดระดับนัยสำคัญสองทาง 0.05 และอำนาจการทดสอบร้อยละ 80 เพื่อตรวจจับผลต่างของ HbA1c ร้อยละ 0.5 ซึ่งถือเป็นผลต่างที่มีความหมายทางคลินิก โดยใช้ส่วนเบี่ยงเบนมาตรฐานร้อยละ 1.0 จาก [ที่มา] ได้ขนาดตัวอย่าง 63 คนต่อกลุ่ม เมื่อเผื่อการสูญหายร้อยละ 15 จึงต้องรับเข้าการศึกษากลุ่มละ 75 คน รวม 150 คน";

  var ANALYSIS_TEMPLATE_TXT =
    "ข้อมูลเชิงกลุ่มนำเสนอเป็นจำนวนและร้อยละ ข้อมูลต่อเนื่องนำเสนอเป็นค่าเฉลี่ย (ส่วนเบี่ยงเบนมาตรฐาน) เมื่อแจกแจงปกติ และมัธยฐาน (พิสัยระหว่างควอร์ไทล์) เมื่อไม่ปกติ ตรวจการกระจายด้วยฮิสโตแกรมและการทดสอบ Shapiro–Wilk เปรียบเทียบผลลัพธ์หลักระหว่างกลุ่มด้วย [สถิติ] และปรับ [ตัวกวนที่กำหนดล่วงหน้าตามกรอบแนวคิด] ด้วย [แบบจำลองถดถอย] รายงานผลเป็น [ตัวชี้วัดความสัมพันธ์] พร้อมช่วงความเชื่อมั่นร้อยละ 95 กำหนดระดับนัยสำคัญสองทางที่ 0.05 และวิเคราะห์ด้วยโปรแกรม [ชื่อและรุ่น]";

  function formatRefWithLink(rawRef) {
    var safe = esc(rawRef);
    return safe.replace(/(https:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:#0f766e;text-decoration:underline;">$1</a>');
  }

  function renderBlueprintPitfallsAndExercisesHtml(hubState) {
    var doneCnt = CHECKLIST_ITEMS.filter(function (c) { return Boolean(hubState.checks[c.id]); }).length;
    var pfFilter = hubState.pitfallStage || "top";
    var filteredPitfalls = COMMON_PITFALLS.filter(function (p) {
      if (pfFilter === "top") return true;
      if (pfFilter === "12") return p.stg === "1" || p.stg === "2" || p.stg === "3";
      return p.stg === pfFilter || p.stg === "all";
    });

    return (
      '<section class="ep-hsd-card" id="hsdSecBlueprint">' +
        '<div class="ep-hsd-card-head">' +
          '<div>' +
            '<span class="ep-hsd-card-kicker">DUMMY TABLES · 18 COMMON PITFALLS · INTERACTIVE EXERCISES · REPORTING TEMPLATES &amp; FORM 4A</span>' +
            '<h3 class="ep-hsd-card-title">แม่แบบ Dummy Tables · ข้อผิดพลาดที่พบบ่อย 18 ข้อ · แบบฝึกหัดครบ 5 ขั้น และประโยคต้นแบบสำหรับเขียนโครงร่าง</h3>' +
            '<p class="ep-hsd-card-sub">ตรวจทานความสอดคล้องย้อนกลับ (Alignment Check) ฝึกแก้โจทย์จริง และคัดลอกประโยคต้นแบบที่ครบตามมาตรฐาน Noordzij et al. (2010) ลงในโครงร่างวิจัยหรือสไลด์ฟอร์ม 4A</p>' +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-two-col">' +
          '<div class="ep-hsd-info-box">' +
            '<h5>📊 แม่แบบ Dummy Table 1 &amp; 2 (บรรยายข้อมูลทั่วไป &amp; ความชุกพร้อม 95% CI)</h5>' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>ชนิดตัวแปร</th><th>ค่าที่รายงาน</th><th>คำสั่ง Stata / SPSS</th></tr></thead>' +
              '<tbody>' +
                '<tr><td>เชิงกลุ่ม (เพศ, อาชีพ, โรคร่วม)</td><td><strong>n (%)</strong></td><td>Stata: <code>tab X</code> · SPSS: <code>Frequencies</code></td></tr>' +
                '<tr><td>ต่อเนื่อง แจกแจงปกติ (อายุ, SBP)</td><td><strong>Mean (SD)</strong> + 95% CI</td><td>Stata: <code>sum Y, detail</code>, <code>mean Y</code> · SPSS: <code>Explore</code></td></tr>' +
                '<tr><td>ต่อเนื่อง เบ้มาก (รายได้, IgG)</td><td><strong>Median (IQR)</strong> / Geometric mean</td><td>Stata: <code>sum Y, detail</code>, <code>means Y</code> · SPSS: <code>Explore</code></td></tr>' +
                '<tr><td><strong>ผลลัพธ์หลัก (ความชุกโรค)</strong></td><td><strong>Prevalence % (95% CI)</strong></td><td>Stata: <code>prop Y</code> / <code>svy: prop Y</code></td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
          '<div class="ep-hsd-info-box">' +
            '<h5>📈 แม่แบบ Dummy Table 3 (วิเคราะห์ความสัมพันธ์พร้อมขนาดผล &amp; 95% CI)</h5>' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>คู่ตัวแปร (X × Y)</th><th>ขนาดผลที่รายงาน</th><th>สถิติทดสอบ (Stata / SPSS)</th></tr></thead>' +
              '<tbody>' +
                '<tr><td>2 กลุ่ม × ใช่/ไม่ใช่ (ภาคตัดขวาง)</td><td><strong>PR (95% CI)</strong> (หรือ OR ใน Case-control)</td><td><code>tab X Y, row chi</code> · ปรับตัวกวนให้ PR: <code>poisson Y X, irr vce(robust)</code></td></tr>' +
                '<tr><td>2 กลุ่มอิสระ × ต่อเนื่อง (ปกติ)</td><td><strong>Mean Diff (95% CI)</strong></td><td><code>sdtest</code> + <code>ttest Y, by(X)</code> · ปรับตัวกวน: <code>regress</code></td></tr>' +
                '<tr><td>2 กลุ่มอิสระ × ต่อเนื่อง (เบ้)</td><td><strong>Median (IQR) เทียบกลุ่ม</strong></td><td><code>ranksum Y, by(X)</code> (Mann–Whitney U)</td></tr>' +
                '<tr><td>วัดซ้ำคนเดิม (ก่อน–หลัง)</td><td><strong>ผลต่างเฉลี่ย/มัธยฐาน (95% CI)</strong></td><td>ต่อเนื่อง: <code>ttest Y1==Y2</code> / <code>signrank</code> · กลุ่ม: <code>symmetry</code> (McNemar)</td></tr>' +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<div style="font-family:var(--font-display);font-size:15px;font-weight:800;color:var(--ink,#0f172a);">🚨 ข้อผิดพลาดที่พบบ่อยตลอดเส้นทางการวิจัยครบทั้ง 18 ข้อ (Common Pitfalls &amp; Solutions)</div>' +
            '<div class="ep-hsd-filter-bar">' +
              '<button type="button" class="ep-hsd-filter-pill ' + (pfFilter === "top" ? "is-active" : "") + '" data-pf-filter="top">ทั้งหมด (18)</button>' +
              '<button type="button" class="ep-hsd-filter-pill ' + (pfFilter === "12" ? "is-active" : "") + '" data-pf-filter="12">ขั้นที่ 1–3</button>' +
              '<button type="button" class="ep-hsd-filter-pill ' + (pfFilter === "4" ? "is-active" : "") + '" data-pf-filter="4">ขั้นที่ 4 ขนาดตัวอย่าง/การสุ่ม</button>' +
              '<button type="button" class="ep-hsd-filter-pill ' + (pfFilter === "5" ? "is-active" : "") + '" data-pf-filter="5">ขั้นที่ 5 สถิติ/การแปลผล</button>' +
            '</div>' +
          '</div>' +
          '<div class="ep-dss-matrix-wrap">' +
            '<table class="ep-hsd-dummy-tbl">' +
              '<thead><tr><th>ขั้น</th><th>ข้อผิดพลาดที่พบบ่อย</th><th>ทำไมจึงผิดหลักวิชาการ</th><th>วิธีแก้ไขที่ถูกต้อง</th></tr></thead>' +
              '<tbody>' +
                filteredPitfalls.map(function (pf) {
                  return (
                    '<tr>' +
                      '<td><span class="ep-dss-pill is-amber">' + (pf.stg === "all" ? "ทุกขั้น" : "ขั้น " + esc(pf.stg)) + '</span></td>' +
                      '<td><strong>' + esc(pf.title) + '</strong></td>' +
                      '<td>' + esc(pf.why) + '</td>' +
                      '<td style="color:#0f766e;font-weight:600;">' + esc(pf.fix) + '</td>' +
                    '</tr>'
                  );
                }).join("") +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-two-col">' +
          '<div style="display:flex;flex-direction:column;gap:10px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<div style="font-family:var(--font-display);font-size:14.8px;font-weight:800;color:var(--ink,#0f172a);">🧠 แบบฝึกหัดที่ 1: เดินครบห้าขั้นด้วยตัวอย่างเดียว (เยี่ยมบ้านผู้ป่วย HT โดย อสม.)</div>' +
              '<button type="button" class="btn sm teal" id="hsdToggleAllEx1Btn">' + (hubState.showAllEx1 ? "ซ่อนเฉลยทั้งหมด" : "เปิดดูเฉลยครบทุกขั้น") + '</button>' +
            '</div>' +
            EXERCISE_1_STEPS.map(function (st, idx) {
              var open = hubState.showAllEx1 || Boolean(hubState.ex1Open[idx]);
              return (
                '<div class="ep-hsd-ex-item">' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
                    '<div><span class="ep-dss-pill is-teal">' + esc(st.step) + '</span> <strong style="font-size:13.2px;">' + esc(st.q) + '</strong></div>' +
                    '<button type="button" class="btn sm" data-ex1-idx="' + idx + '">' + (open ? "ซ่อน" : "ดูเฉลย") + '</button>' +
                  '</div>' +
                  (open ? '<div class="ep-hsd-ex-ans"><strong>แนวคำตอบ:</strong> ' + esc(st.ans) + '</div>' : '') +
                '</div>'
              );
            }).join("") +
          '</div>' +

          '<div style="display:flex;flex-direction:column;gap:10px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<div style="font-family:var(--font-display);font-size:14.8px;font-weight:800;color:var(--ink,#0f172a);">🎯 แบบฝึกหัดที่ 2: จากโจทย์ 5 สถานการณ์ ➔ รูปแบบ สูตร และสถิติหลัก</div>' +
              '<button type="button" class="btn sm teal" id="hsdToggleAllEx2Btn">' + (hubState.showAllEx2 ? "ซ่อนเฉลยทั้งหมด" : "เปิดดูเฉลยทั้ง 5 ข้อ") + '</button>' +
            '</div>' +
            EXERCISE_2_ITEMS.map(function (it) {
              var open = hubState.showAllEx2 || Boolean(hubState.ex2Open[it.id]);
              return (
                '<div class="ep-hsd-ex-item">' +
                  '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">' +
                    '<strong style="font-size:13.1px;line-height:1.45;">' + esc(it.scenario) + '</strong>' +
                    '<button type="button" class="btn sm" data-ex2-id="' + esc(it.id) + '" style="flex-shrink:0;">' + (open ? "ซ่อน" : "ดูเฉลย") + '</button>' +
                  '</div>' +
                  (open
                    ? '<div class="ep-hsd-ex-ans">' +
                        '<div><strong>• รูปแบบการศึกษา:</strong> ' + esc(it.design) + '</div>' +
                        '<div><strong>• ขนาดตัวอย่าง:</strong> ' + esc(it.sample) + '</div>' +
                        '<div><strong>• สถิติหลัก:</strong> ' + esc(it.stat) + '</div>' +
                      '</div>'
                    : '') +
                '</div>'
              );
            }).join("") +
          '</div>' +
        '</div>' +

        '<div class="ep-hsd-two-col">' +
          '<div class="ep-hsd-template-box">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<strong>📝 ประโยคต้นแบบสำหรับเขียนในโครงร่าง: ส่วนขนาดตัวอย่าง (Sample Size Template)</strong>' +
              '<button type="button" class="btn sm teal" id="hsdCopyTplSampleBtn">📋 คัดลอกต้นแบบ</button>' +
            '</div>' +
            '<blockquote class="ep-hsd-template-quote">' + esc(SAMPLE_SIZE_TEMPLATE_TXT) + '</blockquote>' +
          '</div>' +
          '<div class="ep-hsd-template-box">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
              '<strong>📝 ประโยคต้นแบบสำหรับเขียนในโครงร่าง: ส่วนการวิเคราะห์ข้อมูล (Analysis Template)</strong>' +
              '<button type="button" class="btn sm teal" id="hsdCopyTplAnalBtn">📋 คัดลอกต้นแบบ</button>' +
            '</div>' +
            '<blockquote class="ep-hsd-template-quote">' + esc(ANALYSIS_TEMPLATE_TXT) + '</blockquote>' +
          '</div>' +
        '</div>' +

        '<div style="display:flex;flex-direction:column;gap:10px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
            '<div style="font-family:var(--font-display);font-size:15px;font-weight:700;color:var(--ink,#0f172a);">✅ เช็กลิสต์ตรวจความครบถ้วนของโครงร่างวิจัย &amp; การสำรวจชุมชน ฟอร์ม 4A (' + doneCnt + '/' + CHECKLIST_ITEMS.length + ' ข้อ — Noordzij et al., 2010)</div>' +
            '<button type="button" class="btn sm" id="hsdResetChecklistBtn">↺ ล้างเช็กลิสต์</button>' +
          '</div>' +
          '<div class="ep-hsd-check-grid">' +
            CHECKLIST_ITEMS.map(function (item) {
              var chk = Boolean(hubState.checks[item.id]);
              return (
                '<label class="ep-hsd-check-item ' + (chk ? "is-done" : "") + '">' +
                  '<input type="checkbox" data-hsd-chk="' + esc(item.id) + '" ' + (chk ? "checked" : "") + '>' +
                  '<span>' + esc(item.text) + '</span>' +
                '</label>'
              );
            }).join("") +
          '</div>' +
        '</div>' +

        '<div style="border-top:1px dashed var(--border,#dbe3ef);padding-top:12px;">' +
          '<button type="button" class="btn sm" id="hsdToggleRefsBtn">📚 ' + (hubState.showRefs ? "ซ่อนรายการเอกสารอ้างอิงวิชาการ" : "เปิดดูเอกสารอ้างอิงครบชุด (Kaewkungwal 2023a–g & บทความสากลพร้อม DOI)") + '</button>' +
          (hubState.showRefs
            ? '<div class="ep-hsd-ref-list" style="margin-top:12px;">' +
                REFERENCES_LIST.map(function (r) {
                  return '<p>' + formatRefWithLink(r) + '</p>';
                }).join("") +
              '</div>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  function renderSurveyDesignHub(container, opts) {
    if (!container) return;
    var onJumpEp = opts && typeof opts.onJumpEp === "function" ? opts.onJumpEp : null;
    var onSectionChange = opts && typeof opts.onSectionChange === "function" ? opts.onSectionChange : null;
    var onOpenSpssDeck = opts && typeof opts.onOpenSpssDeck === "function" ? opts.onOpenSpssDeck : null;
    var onOpenManual = opts && typeof opts.onOpenManual === "function" ? opts.onOpenManual : null;
    var onOpenLightbox = opts && typeof opts.onOpenLightbox === "function" ? opts.onOpenLightbox : null;

    var hubState = {
      sec: normalizeHubSec(opts && opts.activeSection),
      sampId: "multistage",
      statCaseId: "cont_2_ind_norm",
      pitfallStage: "top",
      treePatch: null,
      treePathId: "desc_prop",
      critScores: { relevance: 3, duplication: 3, urgency: 2, political: 3, feasibility: 2, applicability: 3, ethics: 3 },
      ex1Open: {},
      ex2Open: {},
      showAllEx1: false,
      showAllEx2: false,
      showRefs: false,
      checks: {}
    };

    try {
      var savedChk = JSON.parse(localStorage.getItem("racm303_hsd_checklist_v2") || "{}");
      if (savedChk && typeof savedChk === "object") hubState.checks = savedChk;
    } catch (_) {}

    function saveChecks() {
      try {
        localStorage.setItem("racm303_hsd_checklist_v2", JSON.stringify(hubState.checks));
      } catch (_) {}
    }

    function setHubSec(nextSec) {
      hubState.sec = normalizeHubSec(nextSec);
      if (onSectionChange) onSectionChange(hubState.sec);
      drawHub();
    }

    function drawHub() {
      var s = hubState.sec;
      var showOverview = s === "all";
      var showStage12 = s === "all" || s === "problem-question";
      var showTree = s === "all" || s === "decision-tree";
      var showSampling = s === "all" || s === "sampling";
      var showAnalysis = s === "all" || s === "analysis";
      var showBlueprint = s === "all" || s === "blueprint";

      container.innerHTML =
        '<div class="ep-hsd-hub">' +
          '<div class="ep-hsd-nav-shell">' +
            '<div class="ep-hsd-seg-bar" role="tablist" aria-label="หมวดย่อยเส้นทางการวิจัย 5 ขั้น & Study Design Studio">' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "all" ? "is-active" : "") + '" data-hsd-sec="all">📚 รวมครบ 5 ขั้นตอน (5-Stage Pathway)</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "problem-question" ? "is-active" : "") + '" data-hsd-sec="problem-question">💡 ขั้น 1–2: ปัญหา (เกณฑ์ 7 ข้อ) &amp; คำถามวิจัย</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "decision-tree" ? "is-active" : "") + '" data-hsd-sec="decision-tree">🧭 ขั้น 3–4A: Decision Tree &amp; คำนวณ Sample Size (15 กิ่ง)</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "sampling" ? "is-active" : "") + '" data-hsd-sec="sampling">🎯 ขั้น 4B: การสุ่ม 8 วิธี &amp; การวัด/อคติ</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "analysis" ? "is-active" : "") + '" data-hsd-sec="analysis">📊 ขั้น 5: แผนผังสถิติ (Stata/SPSS) &amp; ตัวกวน</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "blueprint" ? "is-active" : "") + '" data-hsd-sec="blueprint">📋 กับดัก 18 ข้อ · แบบฝึกหัด &amp; ฟอร์ม 4A</button>' +
            '</div>' +

            '<div class="ep-hsd-pipeline-grid">' +
              '<button type="button" class="ep-hsd-pipe-card" data-hsd-sec="problem-question"><span class="ep-hsd-pipe-num">ขั้นที่ 1 · PROBLEM</span><strong>ระบุปัญหาวิจัย</strong><span>ช่องห่าง · เกณฑ์ 7 ข้อ · ช่องว่างความรู้</span></button>' +
              '<button type="button" class="ep-hsd-pipe-card" data-hsd-sec="problem-question"><span class="ep-hsd-pipe-num">ขั้นที่ 2 · QUESTION</span><strong>ตั้งคำถามวิจัย</strong><span>PICO/PECO · FINER · H₀ &amp; แผนภาพ DAG</span></button>' +
              '<button type="button" class="ep-hsd-pipe-card" data-hsd-sec="decision-tree"><span class="ep-hsd-pipe-num">ขั้นที่ 3 · DESIGN</span><strong>เลือกรูปแบบการศึกษา</strong><span>6 คำถามหลัก · ตัวชี้วัด PR / RR / OR / HR</span></button>' +
              '<button type="button" class="ep-hsd-pipe-card" data-hsd-sec="sampling"><span class="ep-hsd-pipe-num">ขั้นที่ 4 · DATA &amp; n</span><strong>เก็บข้อมูล &amp; ขนาดตัวอย่าง</strong><span>สุ่ม 8 วิธี · สูตร 1–13 + Pilot/Qual · การวัด</span></button>' +
              '<button type="button" class="ep-hsd-pipe-card" data-hsd-sec="analysis"><span class="ep-hsd-pipe-num">ขั้นที่ 5 · ANALYSIS</span><strong>วิเคราะห์หรือสังเคราะห์</strong><span>ผังเลือกสถิติ Stata/SPSS · ปรับตัวกวน · 95% CI</span></button>' +
            '</div>' +

            '<div class="ep-hsd-align-banner">' +
              '<div><strong>🔄 เส้นประตรวจย้อนกลับ (Alignment Check):</strong> ผลการวิเคราะห์ต้องตอบคำถามวิจัยข้อเดิม · ตัวแปรที่วัดต้องครบตามกรอบแนวคิด · สถิติต้องเข้ากับรูปแบบการศึกษาและวิธีสุ่ม</div>' +
              '<button type="button" class="btn sm teal" data-hsd-sec="blueprint">ฝึกทำแบบฝึกหัดครบ 5 ขั้น →</button>' +
            '</div>' +

            '<div class="ep-hsd-quicklinks">' +
              '<span class="ep-hsd-quicklinks-lbl">🔗 เชื่อมโยงบทเรียน RACM 303:</span>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="ep7">🎬 EP7: Health Survey</button>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="ep4">🎬 EP4: Study Designs</button>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="ep8">🎬 EP8: Experimental / RCT</button>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="ep2">🎬 EP2: Diagnostic Test</button>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="rage301">🎬 RAGE 301 (ครบ 5 คลิป)</button>' +
              '<button type="button" class="btn sm" id="hsdOpenSpssBtn">💻 สไลด์ปฏิบัติการ SPSS</button>' +
              '<button type="button" class="btn sm" data-hsd-ep="form-4a">📋 เกณฑ์นำเสนอฟอร์ม 4A</button>' +
              (onOpenManual ? '<button type="button" class="btn sm" id="hsdOpenManualBtn">📘 คู่มือรายวิชา 2569</button>' : '') +
            '</div>' +
          '</div>' +

          (showOverview ? renderOverviewPathwayCardHtml() : '') +
          (showStage12 ? renderStage1And2CardHtml(hubState) : '') +

          (showTree
            ? '<section class="ep-hsd-card" id="hsdSecDualObj">' +
                '<div class="ep-hsd-card-head">' +
                  '<div>' +
                    '<span class="ep-hsd-card-kicker">PRIMARY OBJECTIVE RULE vs FIELDWORK SURVEY (FORM 4A)</span>' +
                    '<h3 class="ep-hsd-card-title">หลักยึดวัตถุประสงค์หลักข้อเดียว (One Primary Outcome) และการประยุกต์ในงานสำรวจสุขภาพชุมชน ฟอร์ม 4A</h3>' +
                  '</div>' +
                '</div>' +
                '<div class="ep-hsd-two-col">' +
                  '<div class="ep-hsd-info-box is-blue">' +
                    '<h5>🎯 หลักสากล: ยึดวัตถุประสงค์หลักเพียงข้อเดียว (One Primary Objective)</h5>' +
                    '<p>ในโครงร่างวิจัยมาตรฐาน ขนาดตัวอย่างและแผนการวิเคราะห์หลักจะคำนวณจาก<strong>วัตถุประสงค์หลักเพียงข้อเดียว</strong> ส่วนวัตถุประสงค์รองใช้ข้อมูลที่ได้ตามมา — หากต้องการประมาณความชุกใช้ <strong>สูตรที่ 1 (Precision d)</strong> หากต้องการเปรียบเทียบกลุ่มต้องใช้ <strong>สูตรที่ 3 หรือ 4 (Power 1−β)</strong></p>' +
                  '</div>' +
                  '<div class="ep-hsd-info-box is-teal">' +
                    '<h5>⚖️ การประยุกต์ในรายงานสำรวจชุมชน (ฟอร์ม 4A): คำนวณเทียบและรายงาน PR</h5>' +
                    '<p>ในงานสำรวจภาคสนามของนักศึกษาที่ต้องการทั้งประมาณความชุกในชุมชนและทดสอบปัจจัยเสี่ยง แนะนำให้ลองคำนวณทั้งสองสูตรแล้ว<strong>เลือกขนาดตัวอย่างที่มากกว่า</strong>เพื่อไม่ให้เกิด Type II error และเมื่อผลลัพธ์พบบ่อยควรรายงาน <strong>Prevalence Ratio (PR)</strong> ด้วย Modified Poisson ไม่ใช่แปล OR เป็นความเสี่ยง!</p>' +
                  '</div>' +
                '</div>' +
              '</section>' +
              '<div id="hsdDecisionTreeMount"></div>'
            : '') +

          (showSampling ? renderSamplingAndMeasurementCardHtml(hubState) : '') +
          (showAnalysis ? renderStage5AnalysisCardHtml(hubState) : '') +
          (showBlueprint ? renderBlueprintPitfallsAndExercisesHtml(hubState) : '') +
        '</div>';

      var treeHost = container.querySelector("#hsdDecisionTreeMount");
      if (treeHost) {
        renderSynthesisTree(treeHost, {
          onJumpEp: onJumpEp,
          onOpenLightbox: onOpenLightbox,
          initialPathId: hubState.treePathId,
          initialPatch: hubState.treePatch
        });
      }

      container.querySelectorAll("[data-zoom-fig]").forEach(function (el) {
        if (el.closest("#hsdDecisionTreeMount")) return;
        el.addEventListener("click", function () {
          openDiagramZoom(el.getAttribute("data-zoom-fig"), onOpenLightbox);
        });
      });

      container.querySelectorAll("[data-hsd-sec]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          setHubSec(btn.getAttribute("data-hsd-sec"));
        });
      });

      container.querySelectorAll("[data-crit-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var cid = btn.getAttribute("data-crit-id");
          var cval = Number(btn.getAttribute("data-crit-val")) || 2;
          hubState.critScores[cid] = cval;
          drawHub();
        });
      });

      container.querySelectorAll("[data-hsd-samp]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          hubState.sampId = btn.getAttribute("data-hsd-samp") || "multistage";
          drawHub();
        });
      });

      container.querySelectorAll("[data-apply-samp-deff]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextDeff = Number(btn.getAttribute("data-apply-samp-deff")) || 1.0;
          var nextFpc = btn.getAttribute("data-apply-samp-fpc") === "1";
          hubState.treePathId = "desc_prop";
          hubState.treePatch = { deff: nextDeff, useFpc: nextFpc };
          if (hubState.sec !== "all" && hubState.sec !== "decision-tree") {
            hubState.sec = "decision-tree";
            if (onSectionChange) onSectionChange("decision-tree");
          }
          drawHub();
          var targetEl = container.querySelector("#hsdDecisionTreeMount");
          if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });

      var statSel = container.querySelector("#hsdStatCaseSelect");
      if (statSel) {
        statSel.addEventListener("change", function () {
          hubState.statCaseId = statSel.value;
          drawHub();
        });
      }

      container.querySelectorAll("[data-pf-filter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          hubState.pitfallStage = btn.getAttribute("data-pf-filter") || "top";
          drawHub();
        });
      });

      container.querySelectorAll("[data-ex1-idx]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var idx = btn.getAttribute("data-ex1-idx");
          hubState.ex1Open[idx] = !hubState.ex1Open[idx];
          drawHub();
        });
      });

      var togAllEx1 = container.querySelector("#hsdToggleAllEx1Btn");
      if (togAllEx1) {
        togAllEx1.addEventListener("click", function () {
          hubState.showAllEx1 = !hubState.showAllEx1;
          drawHub();
        });
      }

      container.querySelectorAll("[data-ex2-id]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-ex2-id");
          hubState.ex2Open[id] = !hubState.ex2Open[id];
          drawHub();
        });
      });

      var togAllEx2 = container.querySelector("#hsdToggleAllEx2Btn");
      if (togAllEx2) {
        togAllEx2.addEventListener("click", function () {
          hubState.showAllEx2 = !hubState.showAllEx2;
          drawHub();
        });
      }

      function bindCopyBtn(sel, txt) {
        var b = container.querySelector(sel);
        if (b && navigator.clipboard) {
          b.addEventListener("click", function () {
            navigator.clipboard.writeText(txt).then(function () {
              b.textContent = "✓ คัดลอกแล้ว";
              setTimeout(function () { b.textContent = "📋 คัดลอกต้นแบบ"; }, 1600);
            });
          });
        }
      }
      bindCopyBtn("#hsdCopyTplSampleBtn", SAMPLE_SIZE_TEMPLATE_TXT);
      bindCopyBtn("#hsdCopyTplAnalBtn", ANALYSIS_TEMPLATE_TXT);

      container.querySelectorAll("[data-hsd-chk]").forEach(function (chk) {
        chk.addEventListener("change", function () {
          var cid = chk.getAttribute("data-hsd-chk");
          if (cid) {
            hubState.checks[cid] = Boolean(chk.checked);
            saveChecks();
            drawHub();
          }
        });
      });

      var resetChkBtn = container.querySelector("#hsdResetChecklistBtn");
      if (resetChkBtn) {
        resetChkBtn.addEventListener("click", function () {
          hubState.checks = {};
          saveChecks();
          drawHub();
        });
      }

      var togRefs = container.querySelector("#hsdToggleRefsBtn");
      if (togRefs) {
        togRefs.addEventListener("click", function () {
          hubState.showRefs = !hubState.showRefs;
          drawHub();
        });
      }

      container.querySelectorAll("[data-hsd-ep]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var epSec = btn.getAttribute("data-hsd-ep");
          if (onJumpEp && epSec) onJumpEp(epSec);
        });
      });

      var spssBtn = container.querySelector("#hsdOpenSpssBtn");
      if (spssBtn) {
        spssBtn.addEventListener("click", function () {
          if (onOpenSpssDeck) onOpenSpssDeck();
          else if (onJumpEp) onJumpEp("spss");
        });
      }

      var manBtn = container.querySelector("#hsdOpenManualBtn");
      if (manBtn && onOpenManual) {
        manBtn.addEventListener("click", function () {
          onOpenManual();
        });
      }
    }

    drawHub();
  }

  window.RACM303_EP_DESIGN_SAMPLESIZE = {
    render: renderSynthesisTree,
    renderHub: renderSurveyDesignHub,
    normalizeHubSec: normalizeHubSec,
    pathways: PATHWAYS,
    samplingMethods: SAMPLING_METHODS,
    commonPitfalls: COMMON_PITFALLS
  };
})();
