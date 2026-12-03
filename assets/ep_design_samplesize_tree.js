/* ==========================================================================
   RACM 303 (2569) — Synthesis Studio: Study Design → Sample Size Decision Tree
   Integrates: RAGE 201 · RAGE 301 (Clips 1–5) · EP4 · EP7 · EP8 · Form 4A
   ========================================================================== */
(function () {
  "use strict";

  var Z_ALPHA_TWO = { "0.10": 1.6449, "0.05": 1.96, "0.01": 2.5758 };
  var Z_ALPHA_ONE = { "0.10": 1.2816, "0.05": 1.6449, "0.01": 2.3263 };
  var Z_POWER = { "0.80": 0.8416, "0.85": 1.0364, "0.90": 1.2816, "0.95": 1.6449 };

  var PATHWAYS = {
    desc_prop: {
      id: "desc_prop",
      code: "PATH 1A",
      group: "desc",
      gate1: "obs",
      gate2: "desc_cs",
      gate3: "cat",
      shortTitle: "Descriptive Cross-sectional · สัดส่วน/ความชุก (Prevalence P)",
      studyDesign: "Descriptive Cross-sectional Study (การสำรวจความชุกภาคตัดขวาง 1 กลุ่ม)",
      statGoal: "Estimation (การประมาณค่าพารามิเตอร์ประชากรด้วย 95% CI — ไม่ทดสอบสมมติฐาน)",
      outcomeScale: "Categorical / Dichotomous (เช่น ป่วย/ไม่ป่วย, เสี่ยง/ไม่เสี่ยง → สัดส่วน P)",
      effectMeasure: "Prevalence (%) พร้อมช่วงความเชื่อมั่น 95% CI",
      statTest: "สถิติเชิงพรรณนา n (%) และ Exact / Wald 95% CI (ไม่มี p-value)",
      formulaText: "n₀ = [ Z²_(1−α/2) × P × (1 − P) ] / d²",
      whyLeadHere:
        "เพราะผู้วิจัยไม่ได้ให้สิ่งแทรกแซง (Observational) และต้องการทราบ ‘ขนาดปัญหา/ความชุกในชุมชน 1 กลุ่ม’ ด้วยความแม่นยำที่กำหนด (±d) จึงใช้ตรรกะ Estimation ที่มีเฉพาะค่า Z_(1−α/2) และความคลาดเคลื่อนที่ยอมรับได้ d โดยไม่ต้องใส่ค่า Power (1 − β)",
      pitfall:
        "กับดักที่พบบ่อยที่สุด (EP7 Slide 12): ห้ามแทน P และ d เป็นเลขเปอร์เซ็นต์เต็ม (เช่น ห้ามแทน 20 หรือ 5) ต้องแปลงเป็นทศนิยม 0–1 เสมอ (เช่น P = 0.20, d = 0.05) · หากไม่มีงานวิจัยเก่าอ้างอิงค่า P ให้ใช้ P = 0.50 เพราะให้ผลคูณ P(1−P) = 0.25 สูงที่สุด (ได้ n ปลอดภัยที่สุด)",
      links: [
        { sec: "ep7", label: "🎬 คาบ EP7: Health Survey" },
        { sec: "rage301-1", label: "🎬 R301-1: Parameter & Variable" },
        { sec: "rage301-3", label: "🎬 R301-3: Estimation & 95% CI" }
      ],
      defaults: { alpha: "0.05", sided: "two", p: 0.25, d: 0.05, useFpc: true, popN: 1200, deff: 1.0, dropoutPct: 10 }
    },

    desc_mean: {
      id: "desc_mean",
      code: "PATH 1B",
      group: "desc",
      gate1: "obs",
      gate2: "desc_cs",
      gate3: "cont",
      shortTitle: "Descriptive Cross-sectional · ค่าเฉลี่ยประชากร (Mean μ)",
      studyDesign: "Descriptive Cross-sectional Study (สำรวจค่าเฉลี่ยตัวแปรต่อเนื่อง 1 กลุ่ม)",
      statGoal: "Estimation (ประมาณค่าเฉลี่ยประชากร μ ด้วย 95% CI)",
      outcomeScale: "Continuous (Interval / Ratio เช่น SBP mmHg, โซเดียม mg/วัน, HbA1c %)",
      effectMeasure: "Mean ± SD (หรือ Median, IQR หากเบ้) พร้อม 95% CI ของค่าเฉลี่ย",
      statTest: "Descriptive Explore (Mean, SD, 95% CI = x̄ ± t × SE)",
      formulaText: "n₀ = [ Z²_(1−α/2) × σ² ] / d²",
      whyLeadHere:
        "เมื่อต้องการประมาณ ‘ค่าเฉลี่ยของตัวแปรต่อเนื่องในประชากร 1 กลุ่ม’ ความกว้างของ 95% CI ขึ้นกับส่วนเบี่ยงเบนมาตรฐานในประชากร (σ จากวรรณกรรมหรือ Pilot study) และความคลาดเคลื่อนสูงสุดที่ยอมรับได้ (d ในหน่วยเดียวกับตัวแปร)",
      pitfall:
        "หน่วยของ σ และ d ต้องเป็นหน่วยเดียวกันเสมอ (เช่น SBP มี σ = 15 mmHg และยอมให้คลาดเคลื่อนไม่เกิน d = ±3 mmHg) และหากข้อมูลเบ้มาก (Skewed) ควรพิจารณาแปลงข้อมูลหรือรายงาน Median (IQR) ควบคู่กัน",
      links: [
        { sec: "ep7", label: "🎬 คาบ EP7: Health Survey" },
        { sec: "rage301-2", label: "🎬 R301-2: Mean & SD" },
        { sec: "rage301-3", label: "🎬 R301-3: SE & 95% CI" }
      ],
      defaults: { alpha: "0.05", sided: "two", sigma: 15, dMean: 3, useFpc: true, popN: 1200, deff: 1.0, dropoutPct: 10 }
    },

    analytic_cs_prop: {
      id: "analytic_cs_prop",
      code: "PATH 2A",
      group: "analytic",
      gate1: "obs",
      gate2: "analytic_cs",
      gate3: "cat",
      shortTitle: "Analytical Cross-sectional · เทียบ 2 สัดส่วน (PR / POR)",
      studyDesign: "Analytical Cross-sectional Study (สำรวจภาคตัดขวางเชิงวิเคราะห์)",
      statGoal: "Hypothesis Testing (ทดสอบความสัมพันธ์ระหว่างปัจจัยเสี่ยงกับโรค ณ จุดเวลาเดียว)",
      outcomeScale: "Categorical / Dichotomous (เปรียบเทียบความชุก p₁ ในกลุ่มมีปัจจัยเสี่ยง vs p₂ ในกลุ่มไม่มีปัจจัยเสี่ยง)",
      effectMeasure: "Prevalence Ratio (PR = p₁/p₂) หรือ Prevalence Odds Ratio (POR)",
      statTest: "Chi-square test (หรือ Fisher's exact test เมื่อ Expected cell < 5)",
      formulaText: "n₁ = [ Z_(1−α/2)√((1 + 1/r)·p̄(1−p̄)) + Z_(1−β)√(p₁(1−p₁) + p₂(1−p₂)/r) ]² / (p₁ − p₂)²  ;  n₂ = r·n₁",
      whyLeadHere:
        "ใน Health Survey ภาคสนามที่เก็บทั้งปัจจัยเสี่ยงและโรคพร้อมกันและต้องการทดสอบสมมติฐานว่า 2 กลุ่มมีความชุกต่างกันหรือไม่ จำเป็นต้องคุมทั้ง Type I error (α) และ Type II error (β → Power = 1 − β) จึงต้องใช้สูตรเปรียบเทียบ 2 สัดส่วนอิสระ (ห้ามใช้สูตรความชุกกลุ่มเดียวอย่างเดียวหากต้องการพลังทดสอบความสัมพันธ์ที่เพียงพอ!)",
      pitfall:
        "กฎทองของ Health Survey ภาคสนาม (ฟอร์ม 4A): หากงานสำรวจมีทั้งวัตถุประสงค์ที่ 1 (หาความชุก) และวัตถุประสงค์ที่ 2 (หาปัจจัยที่มีความสัมพันธ์) ต้องคำนวณ n ทั้งสองสูตรแล้ว ‘เลือกค่า n ที่มากกว่า’ มิฉะนั้นตอนรัน Chi-square จะเกิด Type II Error (Power ต่ำ หาความสัมพันธ์ไม่พบทั้งที่มีจริง)",
      links: [
        { sec: "ep7", label: "🎬 EP7: Health Survey" },
        { sec: "ep4", label: "🎬 EP4: Cross-sectional" },
        { sec: "rage301-4", label: "🎬 R301-4: α, β & Power" },
        { sec: "rage301-5", label: "🎬 R301-5: Chi-square" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.35, p2: 0.18, ratio: 1, useFpc: false, popN: 1200, deff: 1.0, dropoutPct: 10 }
    },

    cohort_prop: {
      id: "cohort_prop",
      code: "PATH 2B",
      group: "analytic",
      gate1: "obs",
      gate2: "cohort",
      gate3: "cat",
      shortTitle: "Cohort Study (E → O) · เทียบอุบัติการณ์ 2 กลุ่ม (RR)",
      studyDesign: "Cohort Study (การศึกษาระยะยาวไปข้างหน้า: Exposed vs Unexposed → ติดตามโรคใหม่)",
      statGoal: "Hypothesis Testing (พิสูจน์ปัจจัยเสี่ยงต่ออุบัติการณ์เกิดโรคใหม่ Incidence)",
      outcomeScale: "Categorical / Binary Incidence (สัดส่วนเกิดโรคใหม่ Iₑ = p₁ ในกลุ่มสัมผัส vs Iᵤ = p₂ ในกลุ่มไม่สัมผัส)",
      effectMeasure: "Relative Risk (RR = p₁ / p₂), Attributable Risk (AR = p₁ − p₂), AR%",
      statTest: "Chi-square test / Log-rank & Cox Regression (กรณีคิดเวลา Person-time)",
      formulaText: "n_exposed = [ Z_(1−α/2)√((1 + 1/r)·p̄(1−p̄)) + Z_(1−β)√(p₁(1−p₁) + p₂(1−p₂)/r) ]² / (p₁ − p₂)²  (โดย p₁ = RR × p₂)",
      whyLeadHere:
        "เมื่อคัดผู้ที่ยังไม่ป่วย แยกกลุ่มตามการสัมผัสปัจจัยเสี่ยง (E → O) เพื่อวัดความเสี่ยงสัมพัทธ์ (RR) โดยตรง สูตรคำนวณจะผูกกับอุบัติการณ์ในกลุ่มไม่สัมผัส (p₂) และค่า RR ขั้นต่ำที่มีความหมายทางคลินิก (p₁ = RR × p₂) พร้อมเผื่ออัตราการขาดการติดตาม (Loss to follow-up)",
      pitfall:
        "หากโรคมีอุบัติการณ์ต่ำมาก (เช่น p₂ = 0.001) ขนาดตัวอย่างของ Cohort จะใหญ่มหาศาลและต้องติดตามนาน — กรณีโรคหายาก (Rare disease) ควรย้อนกลับไปเลือก Case-Control Study แทน!",
      links: [
        { sec: "ep4", label: "🎬 EP4: Cohort & RR/AR%" },
        { sec: "ep3", label: "🎬 EP3: Loss to Follow-up Bias" },
        { sec: "rage301-4", label: "🎬 R301-4: Power & Sample Size" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.21, p2: 0.075, ratio: 1, useFpc: false, popN: 5000, deff: 1.0, dropoutPct: 15 }
    },

    case_control: {
      id: "case_control",
      code: "PATH 2C",
      group: "analytic",
      gate1: "obs",
      gate2: "case_control",
      gate3: "cat",
      shortTitle: "Case-Control Study (O → E) · โรคพบน้อย วัด Odds Ratio (OR)",
      studyDesign: "Unmatched Case-Control Study (คัดกลุ่มผู้ป่วย Case เทียบกับ Control → ย้อนถามประวัติสัมผัส)",
      statGoal: "Hypothesis Testing (ทดสอบความสัมพันธ์ด้วย Odds Ratio สำหรับโรคที่พบน้อยหรือระยะแฝงนาน)",
      outcomeScale: "Binary Status (กำหนดกลุ่มตามโรค Case vs Control · เปรียบเทียบสัดส่วนเคยสัมผัสปัจจัยเสี่ยง p_case vs p_control)",
      effectMeasure: "Odds Ratio (OR = ad / bc)",
      statTest: "Chi-square test / Logistic Regression (Adjusted OR)",
      formulaText: "ขั้นที่ 1: p₁(case) = (OR × p₀) / [1 + p₀(OR − 1)]  ──▶  ขั้นที่ 2: แทน p₁ และ p₀(control) ลงในสูตร 2 สัดส่วนอิสระ (Control : Case = r : 1)",
      whyLeadHere:
        "เพราะเริ่มคัดจากผู้ป่วย (Case) และผู้ไม่ป่วย (Control) เราจึงไม่ทราบความชุกของโรคจากตัวอย่าง แต่ใช้ ‘สัดส่วนการสัมผัสปัจจัยเสี่ยงในกลุ่ม Control (p₀)’ คู่กับ ‘Odds Ratio (OR) ที่คาดหวัง’ แปลงเป็นสัดส่วนการสัมผัสในกลุ่ม Case (p₁) แล้วคำนวณจำนวน Case และ Control!",
      pitfall:
        "เมื่อหาจำนวนผู้ป่วย Case ได้ยากในโรงพยาบาล สามารถเพิ่มอัตราส่วน Control ต่อ Case (เช่น r = 2:1 หรือ 3:1) เพื่อช่วยเพิ่ม Statistical Power ได้ โดยไม่ต้องหา Case เพิ่มมากนัก (แต่เกิน 4:1 อำนาจการทดสอบจะเพิ่มขึ้นน้อยมาก)",
      links: [
        { sec: "ep4", label: "🎬 EP4: Case-Control & OR" },
        { sec: "ep3", label: "🎬 EP3: Recall & Selection Bias" },
        { sec: "rage301-4", label: "🎬 R301-4: Power & Sample Size" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p0: 0.20, orVal: 2.5, ratio: 2, useFpc: false, popN: 5000, deff: 1.0, dropoutPct: 10 }
    },

    analytic_two_means: {
      id: "analytic_two_means",
      code: "PATH 2D",
      group: "analytic",
      gate1: "obs",
      gate2: "analytic_cs",
      gate3: "cont",
      shortTitle: "Analytical 2 Groups (Cross-sectional / Cohort) · เทียบ 2 ค่าเฉลี่ย (μ₁ vs μ₂)",
      studyDesign: "Analytical Cross-sectional หรือ Cohort Study ที่ผลลัพธ์เป็นตัวแปรต่อเนื่อง",
      statGoal: "Hypothesis Testing (เปรียบเทียบค่าเฉลี่ยตัวแปรต่อเนื่องระหว่าง 2 กลุ่มอิสระ)",
      outcomeScale: "Continuous (เช่น เปรียบเทียบค่าเฉลี่ยกรดยูริก, SBP, BMI หรือคะแนนความรู้ระหว่าง 2 กลุ่ม)",
      effectMeasure: "Mean Difference (Δ = μ₁ − μ₂) พร้อม 95% CI",
      statTest: "Independent samples t-test (แจกแจงปกติ) หรือ Mann-Whitney U test (ข้อมูลเบ้)",
      formulaText: "n₁ = [ (Z_(1−α/2) + Z_(1−β))² × (σ₁² + σ₂²/r) ] / (μ₁ − μ₂)²  ;  n₂ = r·n₁",
      whyLeadHere:
        "เมื่อเปรียบเทียบผลลัพธ์ต่อเนื่องระหว่าง 2 กลุ่มอิสระ ขนาดตัวอย่างขึ้นอยู่กับความแปรปรวนของข้อมูล (σ²) แปรผันตรง และแปรผกผันกับกำลังสองของผลต่างค่าเฉลี่ยที่มีนัยสำคัญทางคลินิก (Δ² = (μ₁ − μ₂)²)",
      pitfall:
        "หากข้อมูลเบ้มากจนต้องใช้สถิติ Non-parametric (Mann-Whitney U test) แนะนำให้คูณปรับขนาดตัวอย่างเพิ่มประมาณ 15% (Asymptotic Relative Efficiency ≈ 1 / 0.864 ≈ 1.15) เพื่อรักษาระดับ Power เท่าเดิม",
      links: [
        { sec: "rage301-5", label: "🎬 R301-5: Independent t-test" },
        { sec: "rage301-4", label: "🎬 R301-4: Power & Sample Size" },
        { sec: "spss", label: "💻 SPSS: T-Test & Explore" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", mu1: 138, mu2: 130, sd1: 15, sd2: 15, ratio: 1, useFpc: false, popN: 2000, deff: 1.0, dropoutPct: 10 }
    },

    correlation: {
      id: "correlation",
      code: "PATH 2E",
      group: "analytic",
      gate1: "obs",
      gate2: "corr",
      gate3: "cont",
      shortTitle: "Correlation Study · ความสัมพันธ์เชิงเส้น 2 ตัวแปรต่อเนื่อง (r)",
      studyDesign: "Analytical Cross-sectional (Correlation Analysis ระหว่างตัวแปรต่อเนื่อง X และ Y)",
      statGoal: "Hypothesis Testing (ทดสอบว่าสัมประสิทธิ์สหสัมพันธ์ ρ ≠ 0 หรือไม่)",
      outcomeScale: "Continuous คู่กับ Continuous (เช่น FBS กับ HbA1c ใน R301-5)",
      effectMeasure: "Pearson's r (เชิงเส้นปกติ) หรือ Spearman's rank r_s",
      statTest: "t-test for Correlation Coefficient / Linear Regression",
      formulaText: "C = 0.5 × ln[(1 + |r|) / (1 − |r|)]  ──▶  n₀ = [ (Z_(1−α/2) + Z_(1−β)) / C ]² + 3",
      whyLeadHere:
        "เมื่อศึกษาความสัมพันธ์เชิงเส้นระหว่างตัวแปรต่อเนื่อง 2 ตัว (เช่น FBS กับ HbA1c) การแปลง Fisher's z (ค่า C) ช่วยคำนวณขนาดตัวอย่างเพื่อตรวจจับระดับสหสัมพันธ์ขั้นต่ำ |r| ที่ถือว่ามีความหมายทางคลินิก (เช่น r ≥ 0.30 หรือ 0.50 ตามเกณฑ์ Hinkle)",
      pitfall:
        "ข้อควรระวังจาก R301-5: หาก n ใหญ่มาก แม้ค่า r ต่ำมาก (เช่น r = 0.12 แทบไม่มีความหมายทางคลินิก) ค่า p-value ก็อาจ < 0.05 ได้! จึงต้องกำหนดค่า |r| เป้าหมายที่มีความหมายทางปฏิบัติก่อนคำนวณ n เสมอ",
      links: [
        { sec: "rage301-5", label: "🎬 R301-5: Correlation & Hinkle" },
        { sec: "rage301-4", label: "🎬 R301-4: Power & Sample Size" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", corrR: 0.35, useFpc: false, popN: 1000, deff: 1.0, dropoutPct: 10 }
    },

    rct_prop: {
      id: "rct_prop",
      code: "PATH 3A",
      group: "exp",
      gate1: "exp",
      gate2: "rct_parallel",
      gate3: "cat",
      shortTitle: "Parallel RCT · เทียบผลลัพธ์ 2 กลุ่ม (EER vs CER / ARR & NNT)",
      studyDesign: "Randomized Controlled Trial (RCT แบบสุ่มแยก 2 กลุ่มอิสระ: Intervention vs Control)",
      statGoal: "Hypothesis Testing (พิสูจน์ประสิทธิผลของสิ่งแทรกแซงเทียบกับมาตรฐานเดิม/ยาหลอก)",
      outcomeScale: "Categorical / Binary Event (อัตราเกิดผลลัพธ์ p₁ = EER ในกลุ่มทดลอง vs p₂ = CER ในกลุ่มควบคุม)",
      effectMeasure: "RR = EER/CER, ARR = CER − EER, RRR = 1 − RR และ NNT = 1 / ARR",
      statTest: "Chi-square / Intention-to-Treat (ITT) Risk Comparison",
      formulaText: "n₁ = [ Z_(1−α/2)√((1 + 1/r)·p̄(1−p̄)) + Z_(1−β)√(p₁(1−p₁) + p₂(1−p₂)/r) ]² / (p₁ − p₂)²  (โดย |p₁ − p₂| = ARR ขั้นต่ำที่สำคัญทางคลินิก)",
      whyLeadHere:
        "ในการวิจัยเชิงทดลอง (EP8) ที่ผู้วิจัยสุ่มผู้เข้าร่วมเข้ากลุ่ม Intervention และ Control ผลต่าง |p₁ − p₂| คือค่า Absolute Risk Reduction (ARR = 1/NNT) ขั้นต่ำที่มีความหมายทางคลินิก (MCID) ซึ่งใช้เป็นตัวหารหลักในการกำหนดขนาดตัวอย่างของแต่ละแขนการทดลอง",
      pitfall:
        "ต้องวิเคราะห์แบบ Intention-to-Treat (ITT) เพื่อรักษาสมดุลของการสุ่ม (Randomization) ดังนั้นต้องเผื่ออัตราการออกกลางคัน/ไม่ร่วมมือ (Dropout / Non-adherence) อย่างรอบคอบ และหากสุ่มระดับหมู่บ้าน (Cluster RCT) ต้องคูณ Design Effect (DEFF) เสมอ!",
      links: [
        { sec: "ep8", label: "🎬 คาบ EP8: Experimental & RCT" },
        { sec: "ep9", label: "🎬 คาบ EP9: EBM & NNT" },
        { sec: "rage301-4", label: "🎬 R301-4: Power & Sample Size" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.12, p2: 0.25, ratio: 1, useFpc: false, popN: 1000, deff: 1.0, dropoutPct: 15 }
    },

    rct_mean: {
      id: "rct_mean",
      code: "PATH 3B",
      group: "exp",
      gate1: "exp",
      gate2: "rct_parallel",
      gate3: "cont",
      shortTitle: "Parallel RCT · เทียบค่าเฉลี่ย 2 กลุ่มอิสระ (MCID = μ₁ − μ₂)",
      studyDesign: "Randomized Controlled Trial (RCT 2 กลุ่มอิสระ · ผลลัพธ์ต่อเนื่อง)",
      statGoal: "Hypothesis Testing (ทดสอบผลต่างค่าเฉลี่ยเทียบเกณฑ์ MCID ทางคลินิก)",
      outcomeScale: "Continuous (เช่น ระดับ HbA1c, LDL-C, SBP หลังได้รับโปรแกรมปรับเปลี่ยนพฤติกรรม)",
      effectMeasure: "Mean Difference (μ₁ − μ₂) เทียบเกณฑ์ Minimal Clinically Important Difference (MCID)",
      statTest: "Independent t-test / ANCOVA (ปรับค่า Baseline)",
      formulaText: "n₁ = [ (Z_(1−α/2) + Z_(1−β))² × (σ₁² + σ₂²/r) ] / MCID²  ;  n₂ = r·n₁",
      whyLeadHere:
        "เมื่อ RCT วัดผลลัพธ์เป็นตัวแปรต่อเนื่อง ผู้วิจัยต้องกำหนดค่า MCID (ผลต่างน้อยที่สุดที่คุ้มค่าต่อการเปลี่ยนการรักษาในทางคลินิก) มาแทนค่า Δ = μ₁ − μ₂ เพื่อไม่ให้ได้ขนาดตัวอย่างที่เล็กเกินไป (Power ไม่พอ) หรือใหญ่เกินจำเป็น",
      pitfall:
        "จริยธรรมการวิจัยในมนุษย์ (EP8): หากโรคมีการรักษามาตรฐานที่ได้ผลอยู่แล้ว กลุ่มเปรียบเทียบต้องได้รับ Standard of Care (Active control) ไม่ใช่ปล่อยให้ไม่ได้รับการรักษา ดังนั้นค่า MCID จึงมักเป็นผลต่างส่วนเพิ่มจากรักษามาตรฐาน",
      links: [
        { sec: "ep8", label: "🎬 คาบ EP8: RCT & Blinding" },
        { sec: "rage301-4", label: "🎬 R301-4: α, β & Power" },
        { sec: "rage301-5", label: "🎬 R301-5: t-test" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", mu1: 128, mu2: 136, sd1: 14, sd2: 14, ratio: 1, useFpc: false, popN: 1000, deff: 1.0, dropoutPct: 15 }
    },

    paired_mean: {
      id: "paired_mean",
      code: "PATH 3C",
      group: "exp",
      gate1: "exp",
      gate2: "paired",
      gate3: "cont",
      shortTitle: "Pre–Post / Crossover · วัดก่อน–หลังในคนเดิม (Paired Mean Δ_d)",
      studyDesign: "Quasi-Experimental (Pre–Post กลุ่มเดียว) หรือ Crossover Trial (วัดซ้ำในคนเดิม)",
      statGoal: "Hypothesis Testing (เปรียบเทียบค่าเฉลี่ยผลต่างภายในบุคคลเดียวกัน d = หลัง − ก่อน)",
      outcomeScale: "Paired Continuous (เช่น คะแนนความรู้สุขภาพ หรือรอบเอว ก่อน–หลังอบรมในกลุ่มเดิม)",
      effectMeasure: "Mean Paired Difference (Δ_d) พร้อม 95% CI",
      statTest: "Paired t-test (ปกติ) หรือ Wilcoxon signed-rank test (เบ้)",
      formulaText: "n_pairs = [ (Z_(1−α/2) + Z_(1−β))² × σ_d² ] / Δ_d²   (โดย σ_d = SD ของผลต่างรายบุคคล)",
      whyLeadHere:
        "เมื่อวัดก่อนและหลังในคนคนเดียวกัน ความแปรปรวนระหว่างบุคคลถูกตัดออกไป จึงใช้ ‘ส่วนเบี่ยงเบนมาตรฐานของผลต่าง (σ_d)’ แทน σ รวม ทำให้ใช้จำนวนตัวอย่างน้อยกว่าการเปรียบเทียบ 2 กลุ่มอิสระ",
      pitfall:
        "ระวัง! ต้องใช้ σ_d (SD ของผลต่าง Post − Pre) ไม่ใช่เอา SD ก่อนเรียนมาใส่เฉย ๆ (หากทราบแต่ SD ก่อนและหลังและสหสัมพันธ์ r ภายในบุคคล คำนวณได้จาก σ_d = √(σ₁² + σ₂² − 2rσ₁σ₂))",
      links: [
        { sec: "ep8", label: "🎬 EP8: Experimental Designs" },
        { sec: "rage301-5", label: "🎬 R301-5: Paired vs Unpaired t-test" }
      ],
      defaults: { alpha: "0.05", sided: "two", power: "0.80", deltaD: 2.5, sdD: 5.0, useFpc: false, popN: 500, deff: 1.0, dropoutPct: 10 }
    }
  };

  var PRESETS = [
    {
      id: "survey_ht",
      label: "🏥 สำรวจความชุก HT ชุมชน (EP7)",
      pathId: "desc_prop",
      note: "สำรวจความชุกโรคความดันสูงในผู้ใหญ่อายุ ≥40 ปี ของตำบลเป้าหมาย (N = 1,200 คน) คาดความชุก P = 25% ยอมให้คลาดเคลื่อน d = ±5% เผื่อไม่ตอบ 10%",
      patch: { alpha: "0.05", sided: "two", p: 0.25, d: 0.05, useFpc: true, popN: 1200, deff: 1.0, dropoutPct: 10 }
    },
    {
      id: "cluster_survey",
      label: "🏘️ Cluster Survey หลายหมู่บ้าน (DEFF)",
      pathId: "desc_prop",
      note: "สำรวจความชุกภาวะอ้วนโดยสุ่มแบบ Cluster Sampling รายหมู่บ้าน (N = 4,500, P = 30%, d = ±5%, Design Effect = 1.5, เผื่อไม่สมบูรณ์ 10%)",
      patch: { alpha: "0.05", sided: "two", p: 0.30, d: 0.05, useFpc: true, popN: 4500, deff: 1.5, dropoutPct: 10 }
    },
    {
      id: "analytic_survey",
      label: "⚖️ Analytical Survey 2 กลุ่ม (ฟอร์ม 4A)",
      pathId: "analytic_cs_prop",
      note: "เปรียบเทียบความชุกความดันสูงระหว่างกลุ่มกินเค็มจัด (p₁ = 35%) กับไม่กินเค็มจัด (p₂ = 18%) ที่ Power 80%, α = 0.05 (แก้อาการ Power ไม่พอใน R301-4!)",
      patch: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.35, p2: 0.18, ratio: 1, useFpc: false, deff: 1.0, dropoutPct: 10 }
    },
    {
      id: "cohort_smoke",
      label: "🚬 Cohort บุหรี่ → มะเร็งปอด (EP4)",
      pathId: "cohort_prop",
      note: "โจทย์ EP4: ติดตามกลุ่มสูบบุหรี่ (Iₑ = 21%) เทียบไม่สูบ (Iᵤ = 7.5%, RR = 2.8) ที่ Power 80%, เผื่อขาดการติดตาม 15%",
      patch: { alpha: "0.05", sided: "two", power: "0.80", p1: 0.21, p2: 0.075, ratio: 1, useFpc: false, deff: 1.0, dropoutPct: 15 }
    },
    {
      id: "cc_rare",
      label: "🔎 Case-Control โรคพบน้อย 1:2 (EP4)",
      pathId: "case_control",
      note: "คัดผู้ป่วย Case เทียบกับ Control ในอัตราส่วน 1:2 (r = 2) โดยกลุ่ม Control มีประวัติสัมผัส p₀ = 20% และคาดหวัง OR = 2.5",
      patch: { alpha: "0.05", sided: "two", power: "0.80", p0: 0.20, orVal: 2.5, ratio: 2, useFpc: false, deff: 1.0, dropoutPct: 10 }
    },
    {
      id: "rct_bp",
      label: "💊 RCT ลดความดัน SBP (EP8)",
      pathId: "rct_mean",
      note: "RCT โปรแกรมลดเค็มในชุมชน คาดลด SBP เฉลี่ยจาก 136 เหลือ 128 mmHg (MCID = 8 mmHg, SD = 14 mmHg, Power 80%, เผื่อหลุด 15%)",
      patch: { alpha: "0.05", sided: "two", power: "0.80", mu1: 128, mu2: 136, sd1: 14, sd2: 14, ratio: 1, useFpc: false, deff: 1.0, dropoutPct: 15 }
    }
  ];

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function resolvePathIdFromGates(g1, g2, g3) {
    if (g1 === "obs") {
      if (g2 === "desc_cs") return g3 === "cont" ? "desc_mean" : "desc_prop";
      if (g2 === "analytic_cs") return g3 === "cont" ? "analytic_two_means" : "analytic_cs_prop";
      if (g2 === "cohort") return g3 === "cont" ? "analytic_two_means" : "cohort_prop";
      if (g2 === "case_control") return "case_control";
      if (g2 === "corr") return "correlation";
      return "desc_prop";
    } else {
      if (g2 === "paired") return "paired_mean";
      return g3 === "cont" ? "rct_mean" : "rct_prop";
    }
  }

  function computeSampleSize(pathId, vals) {
    var zA = (vals.sided === "one" ? Z_ALPHA_ONE : Z_ALPHA_TWO)[vals.alpha] || 1.96;
    var zB = Z_POWER[vals.power] || 0.8416;
    var n0 = 0;
    var groupBreakdown = "";
    var detailLine = "";
    var err = "";

    if (pathId === "desc_prop") {
      var P = Number(vals.p);
      var d = Number(vals.d);
      if (!(P > 0 && P < 1)) err = "กรุณาใส่ค่าสัดส่วน P เป็นทศนิยมระหว่าง 0.01 ถึง 0.99 (เช่น 0.25)";
      else if (!(d > 0 && d < 0.5)) err = "กรุณาใส่ค่าความคลาดเคลื่อน d เป็นทศนิยมระหว่าง 0.005 ถึง 0.49 (เช่น 0.05)";
      else {
        var raw = (zA * zA * P * (1 - P)) / (d * d);
        n0 = Math.ceil(raw);
        detailLine =
          "n₀ = [ (" + zA.toFixed(2) + ")² × " + P.toFixed(3) + " × " + (1 - P).toFixed(3) + " ] / (" + d.toFixed(3) + ")² = " + raw.toFixed(2) + " → ปัดขึ้นเป็น " + n0 + " คน";
      }
    } else if (pathId === "desc_mean") {
      var sig = Number(vals.sigma);
      var dm = Number(vals.dMean);
      if (!(sig > 0)) err = "กรุณาใส่ค่า SD (σ) > 0";
      else if (!(dm > 0)) err = "กรุณาใส่ค่าความคลาดเคลื่อน d > 0";
      else {
        var rawM = (zA * zA * sig * sig) / (dm * dm);
        n0 = Math.ceil(rawM);
        detailLine =
          "n₀ = [ (" + zA.toFixed(2) + ")² × (" + sig + ")² ] / (" + dm + ")² = " + rawM.toFixed(2) + " → ปัดขึ้นเป็น " + n0 + " คน";
      }
    } else if (pathId === "analytic_cs_prop" || pathId === "cohort_prop" || pathId === "rct_prop") {
      var p1 = Number(vals.p1);
      var p2 = Number(vals.p2);
      var r = Math.max(0.25, Number(vals.ratio) || 1);
      if (!(p1 > 0 && p1 < 1 && p2 > 0 && p2 < 1)) err = "ค่า p₁ และ p₂ ต้องอยู่ระหว่าง 0.001 ถึง 0.999";
      else if (Math.abs(p1 - p2) < 0.0005) err = "ค่า p₁ และ p₂ ต้องแตกต่างกัน (p₁ ≠ p₂)";
      else {
        var pbar = (p1 + r * p2) / (1 + r);
        var term1 = zA * Math.sqrt((1 + 1 / r) * pbar * (1 - pbar));
        var term2 = zB * Math.sqrt(p1 * (1 - p1) + (p2 * (1 - p2)) / r);
        var rawN1 = Math.pow(term1 + term2, 2) / Math.pow(p1 - p2, 2);
        var n1 = Math.ceil(rawN1);
        var n2 = Math.ceil(r * n1);
        n0 = n1 + n2;
        var rr = (p1 / p2).toFixed(2);
        var diffPct = (Math.abs(p1 - p2) * 100).toFixed(1);
        groupBreakdown = "กลุ่มที่ 1 = " + n1 + " คน + กลุ่มที่ 2 = " + n2 + " คน";
        detailLine =
          "ผลต่างสัดส่วน |p₁ − p₂| = " + diffPct + "% (Ratio p₁/p₂ = " + rr + ") → คำนวณได้ n₁ = " + n1 + " คน และ n₂ = " + n2 + " คน (รวม n₀ = " + n0 + " คน)";
      }
    } else if (pathId === "case_control") {
      var p0 = Number(vals.p0);
      var orV = Number(vals.orVal);
      var rCC = Math.max(0.5, Number(vals.ratio) || 1);
      if (!(p0 > 0 && p0 < 1)) err = "สัดส่วนการสัมผัสในกลุ่ม Control (p₀) ต้องอยู่ระหว่าง 0.01 ถึง 0.99";
      else if (!(orV > 0 && Math.abs(orV - 1) >= 0.05)) err = "ค่า Odds Ratio (OR) ต้อง > 0 และไม่เท่ากับ 1.0";
      else {
        var pCase = (orV * p0) / (1 + p0 * (orV - 1));
        var pbarCC = (pCase + rCC * p0) / (1 + rCC);
        var t1 = zA * Math.sqrt((1 + 1 / rCC) * pbarCC * (1 - pbarCC));
        var t2 = zB * Math.sqrt(pCase * (1 - pCase) + (p0 * (1 - p0)) / rCC);
        var nCase = Math.ceil(Math.pow(t1 + t2, 2) / Math.pow(pCase - p0, 2));
        var nCtrl = Math.ceil(rCC * nCase);
        n0 = nCase + nCtrl;
        groupBreakdown = "Cases = " + nCase + " คน + Controls = " + nCtrl + " คน (1:" + rCC + ")";
        detailLine =
          "จาก p₀(Control) = " + (p0 * 100).toFixed(1) + "% และ OR = " + orV + " → ได้สัดส่วนสัมผัสในกลุ่ม Case p₁ = " + (pCase * 100).toFixed(1) + "% → ต้องใช้ Case = " + nCase + " คน และ Control = " + nCtrl + " คน (รวม " + n0 + " คน)";
      }
    } else if (pathId === "analytic_two_means" || pathId === "rct_mean") {
      var m1 = Number(vals.mu1);
      var m2 = Number(vals.mu2);
      var s1 = Number(vals.sd1);
      var s2 = Number(vals.sd2);
      var rM = Math.max(0.25, Number(vals.ratio) || 1);
      var diffM = Math.abs(m1 - m2);
      if (!(s1 > 0 && s2 > 0)) err = "ค่า SD ของทั้งสองกลุ่มต้อง > 0";
      else if (!(diffM > 0)) err = "ค่าเฉลี่ย μ₁ และ μ₂ ต้องแตกต่างกัน (Δ > 0)";
      else {
        var raw1 = (Math.pow(zA + zB, 2) * (s1 * s1 + (s2 * s2) / rM)) / (diffM * diffM);
        var n1M = Math.ceil(raw1);
        var n2M = Math.ceil(rM * n1M);
        n0 = n1M + n2M;
        groupBreakdown = "กลุ่มที่ 1 = " + n1M + " คน + กลุ่มที่ 2 = " + n2M + " คน";
        detailLine =
          "ผลต่างค่าเฉลี่ย |μ₁ − μ₂| = " + diffM.toFixed(2) + " → คำนวณได้ n₁ = " + n1M + " คน และ n₂ = " + n2M + " คน (รวม n₀ = " + n0 + " คน)";
      }
    } else if (pathId === "paired_mean") {
      var dD = Math.abs(Number(vals.deltaD));
      var sD = Number(vals.sdD);
      if (!(dD > 0 && sD > 0)) err = "ค่าผลต่างเฉลี่ย Δ_d และ SD ของผลต่าง (σ_d) ต้อง > 0";
      else {
        var rawP = (Math.pow(zA + zB, 2) * sD * sD) / (dD * dD);
        n0 = Math.ceil(rawP);
        groupBreakdown = n0 + " คู่ (คนเดิมวัดก่อน–หลัง)";
        detailLine =
          "n_pairs = [ (" + zA.toFixed(2) + " + " + zB.toFixed(2) + ")² × (" + sD + ")² ] / (" + dD + ")² = " + rawP.toFixed(2) + " → ปัดขึ้นเป็น " + n0 + " คน";
      }
    } else if (pathId === "correlation") {
      var cr = Math.abs(Number(vals.corrR));
      if (!(cr >= 0.05 && cr < 0.99)) err = "ค่าสัมประสิทธิ์สหสัมพันธ์ |r| ต้องอยู่ระหว่าง 0.05 ถึง 0.98";
      else {
        var C = 0.5 * Math.log((1 + cr) / (1 - cr));
        var rawC = Math.pow((zA + zB) / C, 2) + 3;
        n0 = Math.ceil(rawC);
        detailLine =
          "Fisher's z (C) = 0.5 × ln[(1+" + cr + ")/(1−" + cr + ")] = " + C.toFixed(4) + " → n₀ = ((" + zA.toFixed(2) + "+" + zB.toFixed(2) + ")/" + C.toFixed(4) + ")² + 3 = " + rawC.toFixed(2) + " → " + n0 + " คน";
      }
    }

    if (err) {
      return { error: err };
    }

    // Gate 5 Adjustments
    var isDescOneGroup = pathId === "desc_prop" || pathId === "desc_mean";
    var popN = Math.max(10, Math.round(Number(vals.popN) || 1000));
    var applyFpc = Boolean(vals.useFpc) && isDescOneGroup && popN > 0;
    var nFpc = applyFpc ? Math.ceil(n0 / (1 + (n0 - 1) / popN)) : n0;
    var deff = Math.max(1.0, Math.min(5.0, Number(vals.deff) || 1.0));
    var nDeff = Math.ceil(nFpc * deff);
    var dropQ = Math.max(0, Math.min(0.6, (Number(vals.dropoutPct) || 0) / 100));
    var nFinal = Math.ceil(nDeff / (1 - dropQ));

    // Scale group breakdown proportionally for final n if 2-group
    var finalGroupNote = groupBreakdown;
    if (groupBreakdown && n0 > 0 && nFinal !== n0 && pathId !== "paired_mean") {
      var rUse = Math.max(0.25, Number(vals.ratio) || 1);
      var f1 = Math.ceil(nFinal / (1 + rUse));
      var f2 = Math.ceil(rUse * f1);
      nFinal = f1 + f2;
      finalGroupNote = pathId === "case_control"
        ? "เก็บจริง: Cases " + f1 + " + Controls " + f2 + " คน"
        : "เก็บจริง: กลุ่มละ " + f1 + " และ " + f2 + " คน";
    }

    return {
      error: "",
      n0: n0,
      nFpc: nFpc,
      applyFpc: applyFpc,
      popN: popN,
      deff: deff,
      nDeff: nDeff,
      dropPct: Math.round(dropQ * 100),
      nFinal: nFinal,
      detailLine: detailLine,
      groupBreakdown: groupBreakdown,
      finalGroupNote: finalGroupNote
    };
  }

  function renderSynthesisTree(container, opts) {
    if (!container) return;
    var onJumpEp = opts && typeof opts.onJumpEp === "function" ? opts.onJumpEp : null;
    var initPathId = (opts && opts.initialPathId && PATHWAYS[opts.initialPathId]) ? opts.initialPathId : "desc_prop";
    var initBase = PATHWAYS[initPathId] || PATHWAYS.desc_prop;

    var state = {
      viewTab: "wizard", // 'wizard' | 'map' | 'matrix'
      activePreset: opts && opts.initialPatch ? "" : "survey_ht",
      pathId: initBase.id,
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
      var alphaTxt = state.vals.alpha || "0.05";
      var confPct = Math.round((1 - Number(alphaTxt)) * 100);
      var base =
        "รูปแบบการศึกษาเป็น " + pObj.studyDesign +
        " คำนวณขนาดตัวอย่างตามวัตถุประสงค์ (" + pObj.statGoal + ") โดยใช้สูตร " + pObj.formulaText +
        " ที่ระดับความเชื่อมั่น " + confPct + "% (α = " + alphaTxt +
        (pObj.group !== "desc" ? ", อำนาจการทดสอบ Power = " + Math.round(Number(state.vals.power || 0.8) * 100) + "%" : "") +
        ") ได้ขนาดตัวอย่างเริ่มต้น n₀ = " + calc.n0 + " คน" +
        (calc.applyFpc ? " ปรับแก้ขนาดประชากรจำกัด (N = " + calc.popN + ") ได้ " + calc.nFpc + " คน" : "") +
        (calc.deff > 1 ? " คูณค่า Design Effect (" + calc.deff + ") สำหรับการสุ่มแบบกลุ่มก้อนได้ " + calc.nDeff + " คน" : "") +
        (calc.dropPct > 0 ? " และเผื่อข้อมูลไม่สมบูรณ์/การไม่ตอบกลับร้อยละ " + calc.dropPct + " (หารด้วย 1 − " + (calc.dropPct / 100).toFixed(2) + ") สรุปต้องเก็บตัวอย่างจริงอย่างน้อย " + calc.nFinal + " คน" : " สรุปขนาดตัวอย่างรวม " + calc.nFinal + " คน") +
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
            '<span class="ep-dss-leaf-var">' + esc(p.gate3 === "cont" ? "📏 Continuous (Mean)" : "🏷️ Categorical (Proportion)") + '</span>' +
          '</div>' +
          '<div class="ep-dss-leaf-name">' + esc(p.shortTitle) + '</div>' +
          '<div class="ep-dss-leaf-formula">' + esc(p.formulaText) + '</div>' +
        '</button>'
      );
    }

    function renderVisualMapSection() {
      return (
        '<div class="ep-dss-map-card">' +
          '<div class="ep-dss-map-head">' +
            '<h4>🌳 ผังภาพรวม Decision Tree: จากคำถามวิจัย &amp; Study Design ➔ สูตรคำนวณ Sample Size ครบทั้ง 10 เส้นทาง</h4>' +
            '<span>คลิกเลือกกล่องเส้นทางใดก็ได้เพื่อเปิดเครื่องคำนวณและดูคำอธิบายเชิงลึกด้านล่าง</span>' +
          '</div>' +
          '<div class="ep-dss-branches-grid">' +
            '<div class="ep-dss-branch-col is-desc">' +
              '<div class="ep-dss-bcol-head">' +
                '<span class="ep-dss-bcol-tag">สายที่ 1 · Observational → Descriptive</span>' +
                '<div class="ep-dss-bcol-title">มุ่งประมาณค่าใน 1 กลุ่ม (Estimation)</div>' +
                '<div class="ep-dss-bcol-rule">ไม่เปรียบเทียบกลุ่ม · ใช้เฉพาะ <strong>Z_(1−α/2)</strong> และความคลาดเคลื่อนที่ยอมรับได้ <strong>(d)</strong> · ไม่มี Power (1−β)</div>' +
              '</div>' +
              renderBranchLeaf("desc_prop") +
              renderBranchLeaf("desc_mean") +
            '</div>' +
            '<div class="ep-dss-branch-col is-analytic">' +
              '<div class="ep-dss-bcol-head">' +
                '<span class="ep-dss-bcol-tag">สายที่ 2 · Observational → Analytical</span>' +
                '<div class="ep-dss-bcol-title">มุ่งหาความสัมพันธ์ / เปรียบเทียบกลุ่ม (Hypothesis Testing)</div>' +
                '<div class="ep-dss-bcol-rule">ต้องใช้ครบทั้ง <strong>Z_(1−α/2)</strong> + <strong>Z_(1−β) (Power)</strong> + <strong>ขนาดผลต่าง (Effect Size: PR, RR, OR, Δ, r)</strong></div>' +
              '</div>' +
              renderBranchLeaf("analytic_cs_prop") +
              renderBranchLeaf("cohort_prop") +
              renderBranchLeaf("case_control") +
              renderBranchLeaf("analytic_two_means") +
              renderBranchLeaf("correlation") +
            '</div>' +
            '<div class="ep-dss-branch-col is-exp">' +
              '<div class="ep-dss-bcol-head">' +
                '<span class="ep-dss-bcol-tag">สายที่ 3 · Experimental (Intervention)</span>' +
                '<div class="ep-dss-bcol-title">ผู้วิจัยกำหนดสิ่งแทรกแซง (RCT / Pre–Post)</div>' +
                '<div class="ep-dss-bcol-rule">กำหนดผลต่างที่มีความหมายทางคลินิกขั้นต่ำ <strong>(MCID / ARR = 1/NNT)</strong> + <strong>Power (1−β)</strong> + เผื่อ Dropout (ITT)</div>' +
              '</div>' +
              renderBranchLeaf("rct_prop") +
              renderBranchLeaf("rct_mean") +
              renderBranchLeaf("paired_mean") +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    function renderInputsHtml(pObj) {
      var v = state.vals;
      var pid = pObj.id;
      var html = [];

      html.push(
        '<div class="ep-dss-field">' +
          '<label>ระดับนัยสำคัญ α (Confidence Level)</label>' +
          '<select data-in="alpha">' +
            '<option value="0.10" ' + (v.alpha === "0.10" ? "selected" : "") + '>α = 0.10 (90% CI · Z = 1.645)</option>' +
            '<option value="0.05" ' + (v.alpha === "0.05" ? "selected" : "") + '>α = 0.05 (95% CI · Z = 1.96)</option>' +
            '<option value="0.01" ' + (v.alpha === "0.01" ? "selected" : "") + '>α = 0.01 (99% CI · Z = 2.576)</option>' +
          '</select>' +
        '</div>'
      );

      if (pObj.group !== "desc") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>อำนาจการทดสอบ Power (1 − β)</label>' +
            '<select data-in="power">' +
              '<option value="0.80" ' + (v.power === "0.80" ? "selected" : "") + '>Power 80% (β = 0.20 · Z = 0.84)</option>' +
              '<option value="0.85" ' + (v.power === "0.85" ? "selected" : "") + '>Power 85% (β = 0.15 · Z = 1.04)</option>' +
              '<option value="0.90" ' + (v.power === "0.90" ? "selected" : "") + '>Power 90% (β = 0.10 · Z = 1.28)</option>' +
              '<option value="0.95" ' + (v.power === "0.95" ? "selected" : "") + '>Power 95% (β = 0.05 · Z = 1.645)</option>' +
            '</select>' +
          '</div>'
        );
      } else {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>การทดสอบสมมติฐาน (Power 1 − β)</label>' +
            '<input type="text" value="ไม่ใช้ Power (เป็น Estimation 1 กลุ่ม)" disabled>' +
          '</div>'
        );
      }

      if (pid === "desc_prop") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ความชุกที่คาดการณ์ P (ทศนิยม 0–1)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.99" data-in="p" value="' + esc(v.p) + '">' +
            '<small>เช่น 25% ให้กรอก 0.25 (ไม่ทราบให้ใส่ 0.50)</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความคลาดเคลื่อนที่ยอมรับได้ d (0–1)</label>' +
            '<input type="number" step="0.005" min="0.005" max="0.30" data-in="d" value="' + esc(v.d) + '">' +
            '<small>เช่น ±5% ให้กรอก 0.05</small>' +
          '</div>'
        );
      } else if (pid === "desc_mean") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ส่วนเบี่ยงเบนมาตรฐานที่คาดการณ์ (σ)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="sigma" value="' + esc(v.sigma) + '">' +
            '<small>จากวรรณกรรมหรือ Pilot study</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ความคลาดเคลื่อนที่ยอมรับได้ (±d)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="dMean" value="' + esc(v.dMean) + '">' +
            '<small>หน่วยเดียวกับ σ (เช่น ±3 mmHg)</small>' +
          '</div>'
        );
      } else if (pid === "analytic_cs_prop" || pid === "cohort_prop" || pid === "rct_prop") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>' + (pid === "rct_prop" ? "สัดส่วนเกิดผลลัพธ์กลุ่มทดลอง p₁ (EER)" : "สัดส่วนเกิดโรคในกลุ่มสัมผัส p₁") + '</label>' +
            '<input type="number" step="0.01" min="0.005" max="0.995" data-in="p1" value="' + esc(v.p1) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>' + (pid === "rct_prop" ? "สัดส่วนเกิดผลลัพธ์กลุ่มควบคุม p₂ (CER)" : "สัดส่วนเกิดโรคในกลุ่มไม่สัมผัส p₂") + '</label>' +
            '<input type="number" step="0.01" min="0.005" max="0.995" data-in="p2" value="' + esc(v.p2) + '">' +
          '</div>' +
          '<div class="ep-dss-field span-2">' +
            '<label>อัตราส่วนขนาดกลุ่ม r = n₂ / n₁ (ปกติ = 1 คือ 1:1)</label>' +
            '<input type="number" step="0.5" min="0.5" max="5" data-in="ratio" value="' + esc(v.ratio) + '">' +
          '</div>'
        );
      } else if (pid === "case_control") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>สัดส่วนเคยสัมผัสในกลุ่ม Control (p₀)</label>' +
            '<input type="number" step="0.01" min="0.01" max="0.95" data-in="p0" value="' + esc(v.p0) + '">' +
            '<small>เช่น 20% ของคนไม่ป่วยเคยสัมผัส → 0.20</small>' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>Odds Ratio (OR) ขั้นต่ำที่ต้องการตรวจจับ</label>' +
            '<input type="number" step="0.1" min="0.1" max="20" data-in="orVal" value="' + esc(v.orVal) + '">' +
            '<small>เช่น คาดว่าเสี่ยง 2.5 เท่า → 2.5</small>' +
          '</div>' +
          '<div class="ep-dss-field span-2">' +
            '<label>จำนวน Control ต่อ Case 1 คน (r = Controls : 1 Case)</label>' +
            '<select data-in="ratio">' +
              '<option value="1" ' + (Number(v.ratio) === 1 ? "selected" : "") + '>1 : 1 (Control เท่ากับ Case)</option>' +
              '<option value="2" ' + (Number(v.ratio) === 2 ? "selected" : "") + '>2 : 1 (Control 2 เท่าของ Case — เพิ่ม Power เมื่อ Case หายาก)</option>' +
              '<option value="3" ' + (Number(v.ratio) === 3 ? "selected" : "") + '>3 : 1 (Control 3 เท่าของ Case)</option>' +
              '<option value="4" ' + (Number(v.ratio) === 4 ? "selected" : "") + '>4 : 1 (เพดานสูงสุดที่คุ้มค่าทางสถิติ)</option>' +
            '</select>' +
          '</div>'
        );
      } else if (pid === "analytic_two_means" || pid === "rct_mean") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ค่าเฉลี่ยกลุ่มที่ 1 (μ₁)</label>' +
            '<input type="number" step="0.5" data-in="mu1" value="' + esc(v.mu1) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>ค่าเฉลี่ยกลุ่มที่ 2 (μ₂)</label>' +
            '<input type="number" step="0.5" data-in="mu2" value="' + esc(v.mu2) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>SD กลุ่มที่ 1 (σ₁)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="sd1" value="' + esc(v.sd1) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>SD กลุ่มที่ 2 (σ₂)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="sd2" value="' + esc(v.sd2) + '">' +
          '</div>'
        );
      } else if (pid === "paired_mean") {
        html.push(
          '<div class="ep-dss-field">' +
            '<label>ผลต่างค่าเฉลี่ยก่อน–หลังที่คาดหวัง (Δ_d)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="deltaD" value="' + esc(v.deltaD) + '">' +
          '</div>' +
          '<div class="ep-dss-field">' +
            '<label>SD ของผลต่างรายบุคคล (σ_d)</label>' +
            '<input type="number" step="0.5" min="0.1" data-in="sdD" value="' + esc(v.sdD) + '">' +
          '</div>'
        );
      } else if (pid === "correlation") {
        html.push(
          '<div class="ep-dss-field span-2">' +
            '<label>ค่าสหสัมพันธ์ |r| ขั้นต่ำที่ถือว่ามีความหมาย (เช่น 0.30–0.50)</label>' +
            '<input type="number" step="0.05" min="0.05" max="0.95" data-in="corrR" value="' + esc(v.corrR) + '">' +
          '</div>'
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
        outWrap.innerHTML =
          '<div class="ep-dss-pitfall-box">⚠️ ' + esc(calc.error) + '</div>';
        return;
      }

      var methodsTxt = buildMethodsParagraph(pObj, calc);
      outWrap.innerHTML =
        '<div class="ep-dss-readout-pipeline">' +
          '<div class="ep-dss-n-box">' +
            '<span class="ep-dss-n-lbl">① n₀ ทางทฤษฎี</span>' +
            '<span class="ep-dss-n-val">' + calc.n0 + '</span>' +
            '<span class="ep-dss-n-sub">' + esc(calc.groupBreakdown || "ตัวอย่างตั้งต้น") + '</span>' +
          '</div>' +
          '<div class="ep-dss-n-box">' +
            '<span class="ep-dss-n-lbl">② ปรับ FPC (N)</span>' +
            '<span class="ep-dss-n-val">' + calc.nFpc + '</span>' +
            '<span class="ep-dss-n-sub">' + (calc.applyFpc ? "N = " + calc.popN : "ไม่ปรับ FPC") + '</span>' +
          '</div>' +
          '<div class="ep-dss-n-box">' +
            '<span class="ep-dss-n-lbl">③ คูณ DEFF</span>' +
            '<span class="ep-dss-n-val">' + calc.nDeff + '</span>' +
            '<span class="ep-dss-n-sub">DEFF ×' + calc.deff.toFixed(2) + '</span>' +
          '</div>' +
          '<div class="ep-dss-n-box is-final">' +
            '<span class="ep-dss-n-lbl">④ n เก็บจริงสุทธิ</span>' +
            '<span class="ep-dss-n-val">' + calc.nFinal + '</span>' +
            '<span class="ep-dss-n-sub">เผื่อไม่ตอบ ' + calc.dropPct + '%</span>' +
          '</div>' +
        '</div>' +
        '<div class="ep-dss-calc-steps">' +
          '<div><strong>วิธีแทนค่า:</strong> ' + esc(calc.detailLine) + '</div>' +
          (calc.finalGroupNote ? '<div style="margin-top:4px;color:#0f766e;font-weight:700;">📌 ' + esc(calc.finalGroupNote) + '</div>' : '') +
        '</div>' +
        '<div class="ep-dss-calc-steps" style="display:flex;flex-direction:column;gap:8px;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<strong>📝 ร่างย่อหน้าวิธีคำนวณขนาดตัวอย่าง (พร้อมวางในสไลด์ฟอร์ม 4A / โครงร่างวิจัย):</strong>' +
            '<button type="button" class="btn sm teal" id="epDssCopyMethodsBtn">📋 คัดลอกย่อหน้านี้</button>' +
          '</div>' +
          '<p style="margin:0;font-size:12.6px;line-height:1.55;color:var(--muted,#475569);">' + esc(methodsTxt) + '</p>' +
        '</div>';

      var cpBtn = outWrap.querySelector("#epDssCopyMethodsBtn");
      if (cpBtn && navigator.clipboard) {
        cpBtn.addEventListener("click", function () {
          navigator.clipboard.writeText(methodsTxt).then(function () {
            cpBtn.textContent = "✓ คัดลอกย่อหน้าแล้ว";
            setTimeout(function () {
              cpBtn.textContent = "📋 คัดลอกย่อหน้านี้";
            }, 1600);
          });
        });
      }
    }

    function draw() {
      var pObj = PATHWAYS[state.pathId] || PATHWAYS.desc_prop;
      var activePresetObj = PRESETS.find(function (pr) { return pr.id === state.activePreset; });
      var isDescOne = pObj.id === "desc_prop" || pObj.id === "desc_mean";

      var gate2Options = pObj.gate1 === "obs"
        ? [
            { id: "desc_cs", title: "1. Descriptive Survey (1 กลุ่ม)", sub: "ประมาณความชุก P หรือค่าเฉลี่ย μ ในชุมชน" },
            { id: "analytic_cs", title: "2. Analytical Cross-sectional", sub: "วัดปัจจัยเสี่ยง & โรคพร้อมกัน (เทียบ 2 กลุ่ม)" },
            { id: "cohort", title: "3. Cohort Study (E → O)", sub: "คัดคนไม่ป่วย แยกกลุ่มสัมผัส ติดตามโรคใหม่ (RR)" },
            { id: "case_control", title: "4. Case-Control Study (O → E)", sub: "โรคพบน้อย: คัด Case vs Control ย้อนถามประวัติ (OR)" },
            { id: "corr", title: "5. Correlation (X ↔ Y)", sub: "หาความสัมพันธ์เชิงเส้นระหว่างตัวแปรต่อเนื่อง 2 ตัว (r)" }
          ]
        : [
            { id: "rct_parallel", title: "1. Parallel-Group RCT (2 กลุ่มอิสระ)", sub: "สุ่มเข้ากลุ่ม Intervention vs Control" },
            { id: "paired", title: "2. Pre–Post / Crossover (คนเดิม)", sub: "วัดผลก่อนและหลังได้รับสิ่งแทรกแซงในคนเดิม" }
          ];

      var lockGate3 = pObj.gate2 === "case_control" || pObj.gate2 === "corr" || pObj.gate2 === "paired";

      container.innerHTML =
        '<div class="ep-dss-root">' +
          '<div class="ep-dss-hero">' +
            '<div class="ep-dss-hero-top">' +
              '<div>' +
                '<span class="ep-dss-kicker">🧭 SYNTHESIS STUDIO · บูรณาการ RAGE 201 + RAGE 301 + EP4 + EP7 + EP8 + ฟอร์ม 4A</span>' +
                '<h3 class="ep-dss-title">Decision Tree สังเคราะห์การเลือก Study Design ที่นำไปสู่สูตรคำนวณ Sample Size ที่ถูกต้อง</h3>' +
                '<p class="ep-dss-sub">เชื่อมสายคิดตั้งแต่ <strong>คำถามวิจัย → บทบาทผู้วิจัย → ทิศทางเวลาของ Study Design → ชนิดตัวแปรผลลัพธ์ → ตรรกะ Estimation vs Hypothesis Testing → การปรับแก้หน้างานภาคสนาม (FPC · DEFF · Non-response)</strong> เพื่อป้องกันการหยิบสูตรผิดในการทำ Health Survey (ฟอร์ม 4A) และข้อสอบระบาดวิทยา</p>' +
              '</div>' +
            '</div>' +
            '<div class="ep-dss-chain-strip">' +
              '<div class="ep-dss-chain-step"><strong>GATE 01 · Intervention?</strong><span>ผู้วิจัยกำหนดสิ่งแทรกแซงเองหรือไม่</span><small>Observational vs Experimental (EP4/EP8)</small></div>' +
              '<div class="ep-dss-chain-step"><strong>GATE 02 · Goal &amp; Time</strong><span>Estimation 1 กลุ่ม vs เทียบสมมติฐาน</span><small>Cross-sectional · Cohort · Case-Control · RCT</small></div>' +
              '<div class="ep-dss-chain-step"><strong>GATE 03 · Scale ตัวแปรตาม</strong><span>Categorical (p) vs Continuous (μ, σ)</span><small>กำหนดชนิดพารามิเตอร์และสถิติทดสอบ (R301-1/5)</small></div>' +
              '<div class="ep-dss-chain-step"><strong>GATE 04 · สูตรตั้งต้น n₀</strong><span>d (Precision) หรือ α + Power + Effect Size</span><small>แยกสูตร Estimation ออกจาก Hypothesis Test (R301-4)</small></div>' +
              '<div class="ep-dss-chain-step"><strong>GATE 05 · ปรับแก้ภาคสนาม</strong><span>FPC (N) × DEFF ÷ (1 − Non-response)</span><small>ได้จำนวนตัวอย่างเก็บจริงในชุมชน (EP7)</small></div>' +
            '</div>' +
          '</div>' +

          '<div class="ep-dss-modebar">' +
            '<div class="ep-dss-tabs" role="tablist">' +
              '<button type="button" class="ep-dss-tab ' + (state.viewTab === "wizard" ? "is-active" : "") + '" data-dss-tab="wizard">🧭 Interactive Decision Tree + คำนวณ n สด</button>' +
              '<button type="button" class="ep-dss-tab ' + (state.viewTab === "map" ? "is-active" : "") + '" data-dss-tab="map">🌳 ผังภาพรวมครบทั้ง 10 เส้นทาง (Full Tree)</button>' +
              '<button type="button" class="ep-dss-tab ' + (state.viewTab === "matrix" ? "is-active" : "") + '" data-dss-tab="matrix">📋 ตารางเปรียบเทียบ &amp; กฎทองฟอร์ม 4A</button>' +
            '</div>' +
            '<div class="ep-dss-presets">' +
              '<span class="ep-dss-preset-lbl">⚡ โจทย์ตัวอย่าง:</span>' +
              PRESETS.map(function (pr) {
                return '<button type="button" class="ep-dss-preset-chip ' + (state.activePreset === pr.id ? "is-active" : "") + '" data-dss-preset="' + esc(pr.id) + '">' + esc(pr.label) + '</button>';
              }).join("") +
            '</div>' +
          '</div>' +

          (state.viewTab === "map" ? renderVisualMapSection() : "") +

          (state.viewTab === "wizard"
            ? renderVisualMapSection() +
              (activePresetObj
                ? '<div class="ep-dss-pitfall-box" style="background:rgba(13,148,136,0.09);border-color:rgba(13,148,136,0.3);"><strong>📌 โจทย์ตัวอย่างที่เลือก (' + esc(activePresetObj.label) + '):</strong> ' + esc(activePresetObj.note) + '</div>'
                : '') +
              '<div class="ep-dss-workbench" id="epDssWorkbench">' +
                '<div class="ep-dss-gates-card">' +
                  '<div class="ep-dss-gate-box">' +
                    '<div class="ep-dss-gate-lbl">① GATE 1: ผู้วิจัยกำหนดสิ่งแทรกแซง (Intervention / Assigned Exposure) เองหรือไม่?</div>' +
                    '<div class="ep-dss-gate-opts">' +
                      '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate1 === "obs" ? "is-active" : "") + '" data-g1="obs"><strong>🔍 ไม่ได้แทรกแซง (Observational Study)</strong><span>สำรวจหรือสังเกตปัจจัยและโรคตามธรรมชาติในชุมชน/รพ.</span></button>' +
                      '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate1 === "exp" ? "is-active" : "") + '" data-g1="exp"><strong>💊 กำหนดสิ่งแทรกแซงเอง (Experimental Study)</strong><span>ให้ยา วัคซีน หรือโปรแกรมปรับพฤติกรรมเพื่อพิสูจน์ผล</span></button>' +
                    '</div>' +
                  '</div>' +

                  '<div class="ep-dss-gate-box">' +
                    '<div class="ep-dss-gate-lbl">② GATE 2: วัตถุประสงค์และทิศทางเวลาของ Study Design คือแบบใด?</div>' +
                    '<div class="ep-dss-gate-opts">' +
                      gate2Options.map(function (o) {
                        return (
                          '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate2 === o.id ? "is-active" : "") + '" data-g2="' + esc(o.id) + '">' +
                            '<strong>' + esc(o.title) + '</strong>' +
                            '<span>' + esc(o.sub) + '</span>' +
                          '</button>'
                        );
                      }).join("") +
                    '</div>' +
                  '</div>' +

                  '<div class="ep-dss-gate-box">' +
                    '<div class="ep-dss-gate-lbl">③ GATE 3: ชนิดของตัวแปรผลลัพธ์หลัก (Scale of Outcome Variable · R301-1)</div>' +
                    (lockGate3
                      ? '<div style="font-size:12.6px;color:var(--muted,#64748b);">เส้นทางนี้ล็อกชนิดตัวแปรตามโครงสร้างของ Study Design โดยตรง (' + esc(pObj.outcomeScale) + ')</div>'
                      : '<div class="ep-dss-gate-opts">' +
                          '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate3 === "cat" ? "is-active" : "") + '" data-g3="cat"><strong>🏷️ Categorical / Dichotomous (สัดส่วน p)</strong><span>เช่น ป่วย/ไม่ป่วย, คุมโรคได้/ไม่ได้ → รายงาน n (%)</span></button>' +
                          '<button type="button" class="ep-dss-opt-btn ' + (pObj.gate3 === "cont" ? "is-active" : "") + '" data-g3="cont"><strong>📏 Continuous (ค่าเฉลี่ย μ &amp; SD σ)</strong><span>เช่น SBP, HbA1c, น้ำหนัก, คะแนนความรู้ → รายงาน Mean ± SD</span></button>' +
                        '</div>') +
                  '</div>' +

                  '<div class="ep-dss-synth-box">' +
                    '<div class="ep-dss-synth-badges">' +
                      '<span class="ep-dss-pill is-teal">' + esc(pObj.code) + ' · ' + esc(pObj.studyDesign) + '</span>' +
                      '<span class="ep-dss-pill is-blue">' + esc(pObj.statGoal) + '</span>' +
                    '</div>' +
                    '<div style="font-size:13.4px;line-height:1.55;color:var(--ink,#0f172a);">' +
                      '<div><strong>ตัววัดผลลัพธ์/ความสัมพันธ์:</strong> ' + esc(pObj.effectMeasure) + '</div>' +
                      '<div><strong>สถิติที่ใช้คู่กัน (R301-5 / SPSS):</strong> ' + esc(pObj.statTest) + '</div>' +
                      '<div style="margin-top:6px;"><strong>ทำไมจึงต้องใช้สูตร Sample Size นี้:</strong> ' + esc(pObj.whyLeadHere) + '</div>' +
                    '</div>' +
                    '<div class="ep-dss-formula-banner">' + esc(pObj.formulaText) + '</div>' +
                    '<div class="ep-dss-pitfall-box"><strong>⚠️ ข้อควรระวังสำคัญ:</strong> ' + esc(pObj.pitfall) + '</div>' +
                    (onJumpEp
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
                    '<h4 style="margin:0;font-family:var(--font-display);font-size:16.5px;color:var(--ink,#0f172a);">🧮 เครื่องคำนวณ Sample Size ตามเส้นทาง ' + esc(pObj.code) + '</h4>' +
                    '<p style="margin:3px 0 0;font-size:12.8px;color:var(--muted,#64748b);">ปรับค่าพารามิเตอร์ด้านล่างเพื่อดูผลกระทบต่อขนาดตัวอย่างตั้งต้น (n₀) และขนาดตัวอย่างเก็บจริงหลังผ่าน Gate 5</p>' +
                  '</div>' +
                  '<div class="ep-dss-inputs-grid">' +
                    renderInputsHtml(pObj) +
                  '</div>' +

                  '<div class="ep-dss-adj-divider">⑤ GATE 5: ปรับแก้ขนาดตัวอย่างสำหรับการเก็บจริงภาคสนาม (EP7 Adjustments)</div>' +
                  '<div class="ep-dss-inputs-grid">' +
                    (isDescOne
                      ? '<div class="ep-dss-field">' +
                          '<label><input type="checkbox" data-in-chk="useFpc" ' + (state.vals.useFpc ? "checked" : "") + ' style="width:auto;margin-right:6px;">ปรับประชากรจำกัด FPC (ทราบ N)</label>' +
                          '<input type="number" step="50" min="20" data-in="popN" value="' + esc(state.vals.popN) + '" ' + (state.vals.useFpc ? "" : "disabled") + '>' +
                          '<small>n_FPC = n₀ / [1 + (n₀ − 1)/N]</small>' +
                        '</div>'
                      : '<div class="ep-dss-field">' +
                          '<label>Finite Population Correction (FPC)</label>' +
                          '<input type="text" value="ใช้เฉพาะ Descriptive Survey 1 กลุ่ม" disabled>' +
                        '</div>') +
                    '<div class="ep-dss-field">' +
                      '<label>Design Effect (DEFF · กรณีสุ่ม Cluster)</label>' +
                      '<input type="number" step="0.1" min="1.0" max="4.0" data-in="deff" value="' + esc(state.vals.deff) + '">' +
                      '<small>SRS/Systematic = 1.0 · Cluster = 1.5–2.0</small>' +
                    '</div>' +
                    '<div class="ep-dss-field span-2">' +
                      '<label>เผื่อไม่ตอบกลับ / ข้อมูลไม่สมบูรณ์ / ขาดการติดตาม (% Non-response / Dropout)</label>' +
                      '<input type="number" step="5" min="0" max="50" data-in="dropoutPct" value="' + esc(state.vals.dropoutPct) + '">' +
                      '<small>สูตรที่ถูกต้อง: n_final = n / (1 − q) เช่น เผื่อ 10% ต้องหารด้วย 0.90 (ไม่ใช่คูณ 1.10!)</small>' +
                    '</div>' +
                  '</div>' +

                  '<div id="epDssCalcLiveOut" style="display:flex;flex-direction:column;gap:10px;"></div>' +
                '</div>' +
              '</div>'
            : "") +

          (state.viewTab === "matrix"
            ? '<div class="ep-dss-map-card">' +
                '<div class="ep-dss-map-head"><h4>📋 ตารางสังเคราะห์เปรียบเทียบ Study Design → ตัววัด → สถิติ → องค์ประกอบ Sample Size ครบทั้ง 10 เส้นทาง</h4></div>' +
                '<div class="ep-dss-matrix-wrap">' +
                  '<table class="ep-dss-table">' +
                    '<thead>' +
                      '<tr>' +
                        '<th>รหัส / Study Design</th>' +
                        '<th>ชนิดผลลัพธ์ &amp; ตัววัดหลัก</th>' +
                        '<th>สถิติทดสอบ (R301-5)</th>' +
                        '<th>ตัวแปรที่ต้องรู้ก่อนคำนวณ n</th>' +
                        '<th>สูตร Sample Size หลัก</th>' +
                      '</tr>' +
                    '</thead>' +
                    '<tbody>' +
                      Object.keys(PATHWAYS).map(function (k) {
                        var p = PATHWAYS[k];
                        var reqInputs = p.group === "desc"
                          ? (p.gate3 === "cat" ? "α (Z), ความชุกคาดการณ์ P, ความคลาดเคลื่อน d (และ N ถ้าประชากรจำกัด)" : "α (Z), SD (σ), ความคลาดเคลื่อน d (และ N)")
                          : (p.id === "case_control" ? "α, Power (1−β), สัดส่วนสัมผัสใน Control (p₀), OR ที่คาดหวัง, อัตราส่วน r" : p.id === "correlation" ? "α, Power (1−β), ค่าสหสัมพันธ์ |r| เป้าหมาย" : p.gate3 === "cat" ? "α, Power (1−β), p₁ และ p₂ (หรือ p₂ และ RR/ARR), อัตราส่วน r" : "α, Power (1−β), ผลต่างค่าเฉลี่ย Δ (MCID), SD (σ), อัตราส่วน r");
                        return (
                          '<tr>' +
                            '<td><strong>' + esc(p.code) + '</strong><br>' + esc(p.shortTitle) + '</td>' +
                            '<td>' + esc(p.effectMeasure) + '</td>' +
                            '<td>' + esc(p.statTest) + '</td>' +
                            '<td>' + esc(reqInputs) + '</td>' +
                            '<td><code>' + esc(p.formulaText) + '</code></td>' +
                          '</tr>'
                        );
                      }).join("") +
                    '</tbody>' +
                  '</table>' +
                '</div>' +
                '<div class="ep-dss-map-head" style="margin-top:6px;"><h4>🏆 4 กฎทองสำหรับนักศึกษาในการเขียนพาร์ท Sample Size ของรายงานสำรวจชุมชน (ฟอร์ม 4A)</h4></div>' +
                '<div class="ep-dss-golden-grid">' +
                  '<div class="ep-dss-golden-item"><strong>1. แยกให้ขาดระหว่าง Estimation (d) กับ Hypothesis Testing (Power 1 − β)</strong><p>ถ้าคำถามวิจัยถามว่า “ความชุกในชุมชนเป็นเท่าใด” ใช้สูตรความชุกที่มีความคลาดเคลื่อน d แต่ถ้าถามว่า “ปัจจัย X สัมพันธ์กับโรค Y หรือไม่” ต้องคำนวณสูตรเปรียบเทียบ 2 กลุ่มที่มีค่า Power (1 − β) ด้วยเสมอ</p></div>' +
                  '<div class="ep-dss-golden-item"><strong>2. มีหลายวัตถุประสงค์ ต้องคำนวณทุกข้อแล้วเลือกค่า n ที่ใหญ่ที่สุด</strong><p>งานสำรวจชุมชนโรงพยาบาลภาคสนามมักวัดทั้งความชุก (Objective 1) และวิเคราะห์ปัจจัยเสี่ยง (Objective 2) ให้คำนวณทั้งสองสูตรแล้วใช้จำนวนตัวอย่างที่มากกว่าเป็นเกณฑ์เก็บจริง เพื่อไม่ให้เกิด Type II Error ตอนรัน Crosstabs</p></div>' +
                  '<div class="ep-dss-golden-item"><strong>3. วิธีสุ่มตัวอย่าง (Sampling Method) เป็นตัวกำหนดว่าต้องปรับ FPC หรือ DEFF หรือไม่</strong><p>หากสุ่มรายบุคคลจากทะเบียนประชากรในตำบลขนาดเล็ก ใช้ FPC ปรับลดขนาดตัวอย่างได้ แต่หากสุ่มเลือกเป็นคุ้มบ้าน/หมู่บ้าน (Cluster Sampling) ต้องคูณ Design Effect (เช่น 1.5–2.0) เพื่อชดเชยความคล้ายคลึงกันของคนในหมู่บ้านเดียวกัน</p></div>' +
                  '<div class="ep-dss-golden-item"><strong>4. การเผื่อ Non-response ร้อยละ q ต้องหารด้วย (1 − q) และอ้างอิงที่มาของค่าตั้งต้นเสมอ</strong><p>ในการนำเสนอฟอร์ม 4A ควรระบุชัดเจนว่านำค่า P, σ หรือ OR อ้างอิงมาจากงานวิจัยหรือสถิติ รพ.สต. ปีใด และเมื่อเผื่อข้อมูลไม่สมบูรณ์ เช่น 10% ให้คำนวณ n_final = n / 0.90 พร้อมปัดเศษขึ้นเป็นจำนวนเต็มเสมอ</p></div>' +
                '</div>' +
              '</div>'
            : "") +
        '</div>';

      // Bind events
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

      container.querySelectorAll("[data-g1]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextG1 = btn.getAttribute("data-g1");
          var defG2 = nextG1 === "obs" ? "desc_cs" : "rct_parallel";
          selectPathway(resolvePathIdFromGates(nextG1, defG2, pObj.gate3), null, "");
        });
      });

      container.querySelectorAll("[data-g2]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextG2 = btn.getAttribute("data-g2");
          selectPathway(resolvePathIdFromGates(pObj.gate1, nextG2, pObj.gate3), null, "");
        });
      });

      container.querySelectorAll("[data-g3]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var nextG3 = btn.getAttribute("data-g3");
          selectPathway(resolvePathIdFromGates(pObj.gate1, pObj.gate2, nextG3), null, "");
        });
      });

      container.querySelectorAll("[data-in]").forEach(function (inp) {
        inp.addEventListener("input", function () {
          var k = inp.getAttribute("data-in");
          state.vals[k] = inp.tagName.toLowerCase() === "select" ? inp.value : inp.value;
          state.activePreset = "";
          updateCalcReadoutOnly();
        });
      });

      container.querySelectorAll("[data-in-chk]").forEach(function (chk) {
        chk.addEventListener("change", function () {
          var k = chk.getAttribute("data-in-chk");
          state.vals[k] = Boolean(chk.checked);
          state.activePreset = "";
          draw();
        });
      });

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
     Full Standalone Hub: การออกแบบ Study Design for Health Survey (#panel-survey-design)
     ========================================================================== */
  var SAMPLING_METHODS = [
    {
      id: "srs",
      tag: "PROBABILITY 01",
      name: "Simple Random Sampling (SRS)",
      thName: "การสุ่มอย่างง่าย",
      deff: 1.0,
      fpcOk: true,
      formula: "ทุกหน่วยในกรอบรายชื่อ N มีโอกาสถูกเลือกเท่ากัน = n / N (DEFF = 1.00)",
      howToField:
        "ขอทะเบียนรายชื่อประชากรเป้าหมายที่ครบถ้วนและเป็นปัจจุบัน (เช่น ทะเบียนผู้ป่วย HT จาก HOSxP / JHCIS รพ.สต. จำนวน N คน) ให้หมายเลขกำกับ 1 ถึง N แล้วสุ่มเลขด้วยโปรแกรมคอมพิวเตอร์ (Random Number Generator) จนครบ n คน",
      whenBest:
        "เหมาะเมื่อมี Sampling Frame (บัญชีรายชื่อรายบุคคล) ครบถ้วน ประชากรไม่กระจายห่างกันเกินไป และสามารถตามเก็บรายคนที่สุ่มได้จริง",
      sampleSizeImpact:
        "ไม่ต้องคูณ Design Effect (DEFF = 1.0) และหากทราบ N แน่นอนในชุมชนขนาดเล็ก (n₀/N > 0.05) สามารถใช้สูตร Finite Population Correction (FPC) ปรับลดขนาดตัวอย่างได้ถูกต้องตามทฤษฎี",
      biasWarning:
        "หากคนที่สุ่มได้ไม่อยู่บ้านในช่วงเวลากลางวัน ห้ามเปลี่ยนไปเก็บคนข้างบ้านตามใจชอบทันที! ควรนัดหมายซ้ำหรือกำหนดแผนสำรองจากการสุ่มล่วงหน้า เพื่อป้องกัน Selection Bias (Non-response bias)"
    },
    {
      id: "systematic",
      tag: "PROBABILITY 02",
      name: "Systematic Random Sampling",
      thName: "การสุ่มอย่างเป็นระบบ (เว้นช่วง k)",
      deff: 1.0,
      fpcOk: true,
      formula: "คำนวณช่วงการสุ่ม k = N / n · สุ่มจุดเริ่มต้น r ระหว่าง 1 ถึง k แล้วเลือก r, r+k, r+2k, ...",
      howToField:
        "เช่น หมู่บ้านมี 600 หลังคาเรือน (N = 600) ต้องการเก็บ n = 150 หลังคาเรือน → ช่วง k = 600/150 = 4 · สุ่มเลข 1–4 ได้เลข 2 จึงเก็บหลังคาเรือนลำดับที่ 2, 6, 10, 14, ... ไปจนครบทั้งหมู่บ้าน",
      whenBest:
        "สะดวกมากในการเดินสำรวจตามเลขที่บ้าน แผนที่เดินดิน หรือลำดับเวชระเบียนในคลินิก โดยกระจายตัวอย่างครอบคลุมพื้นที่ได้สม่ำเสมอ",
      sampleSizeImpact:
        "ให้ความแม่นยำใกล้เคียง SRS (ใช้ DEFF = 1.0 และใช้ FPC ได้เมื่อทราบ N ของกรอบรายชื่อ)",
      biasWarning:
        "ระวัง Periodic / Cyclical Pattern! เช่น หากรายชื่อเรียงเป็นคู่สามี-ภรรยาสลับกันทุก 2 ลำดับ แล้วช่วง k เป็นเลขคู่ จะได้เฉพาะเพศเดียวทั้งหมด"
    },
    {
      id: "stratified",
      tag: "PROBABILITY 03",
      name: "Stratified Random Sampling",
      thName: "การสุ่มแบบแบ่งชั้นภูมิ",
      deff: 1.0,
      fpcOk: true,
      formula: "แบ่งประชากรเป็น H ชั้นภูมิ (ภายในชั้นคล้ายกัน · ระหว่างชั้นต่างกัน) → สุ่มตามสัดส่วน n_h = (N_h / N) × n",
      howToField:
        "เช่น ความชุกโรคไตเรื้อรังต่างกันมากตามกลุ่มอายุ (40–59 ปี vs ≥60 ปี) หรือเขตเทศบาล vs นอกเขตเทศบาล จึงแบ่งประชากรออกเป็น Stratum ก่อน แล้วทำ SRS หรือ Systematic ภายในแต่ละ Stratum ตามสัดส่วนประชากรจริง",
      whenBest:
        "เมื่อต้องการรับประกันว่าทุกกลุ่มย่อยสำคัญ (เช่น เพศ วัย หมู่บ้านใกล้-ไกล รพ.) มีตัวแทนในสัดส่วนที่ถูกต้องไม่ตกหล่น",
      sampleSizeImpact:
        "ช่วยลดความแปรปรวนของตัวประมาณค่า (ความแม่นยำสูงขึ้น DEFF ≤ 1.0 ในทางปฏิบัติใช้ DEFF = 1.0 เพื่อความปลอดภัย)",
      biasWarning:
        "ต้องทราบจำนวนประชากรย่อย N_h ของแต่ละชั้นภูมิอย่างชัดเจนก่อนเริ่มสุ่ม"
    },
    {
      id: "cluster",
      tag: "PROBABILITY 04",
      name: "Cluster Sampling",
      thName: "การสุ่มแบบกลุ่มก้อน (หมู่บ้าน/คุ้ม/โรงเรียน)",
      deff: 1.5,
      fpcOk: true,
      formula: "สุ่มเลือก ‘กลุ่มก้อน (Cluster)’ มา m แห่งจากทั้งหมด M แห่ง · คูณ DEFF = 1 + (b − 1) × ICC (มักใช้ 1.5–2.0)",
      howToField:
        "เช่น อำเภอมี 48 หมู่บ้าน ไม่สามารถเดินทางไปครบทุกหมู่บ้านใน 4 วัน จึงสุ่มหมู่บ้านมา 8 หมู่บ้าน แล้วเก็บข้อมูลประชากรเป้าหมายในหมู่บ้านที่สุ่มได้ (ไม่มีรายชื่อรายบุคคลทั้งอำเภอก็ทำได้)",
      whenBest:
        "เหมาะมากเมื่อพื้นที่กว้าง ไม่มีบัญชีรายชื่อรายบุคคลครบทั้งอำเภอ และมีข้อจำกัดด้านเวลา/การเดินทางในการลงภาคสนาม",
      sampleSizeImpact:
        "สำคัญมาก! คนในหมู่บ้านเดียวกันมักมีวิถีชีวิตคล้ายกัน (Intracluster Correlation, ICC > 0) ข้อมูลอิสระจึงน้อยกว่า SRS → ต้องคูณ Design Effect (DEFF ≈ 1.5–2.0) เข้ากับขนาดตัวอย่างเสมอ!",
      biasWarning:
        "ห้ามสุ่ม Cluster น้อยแห่งเกินไป (เช่น เลือกมาแค่ 1–2 หมู่บ้านแล้วเหมาเป็นตัวแทนทั้งอำเภอ) ควรสุ่มจำนวน Cluster ให้มากพอและกระจายตัวแทนพื้นที่"
    },
    {
      id: "multistage",
      tag: "PROBABILITY 05",
      name: "Multi-stage Sampling",
      thName: "การสุ่มแบบหลายขั้นตอน (นิยมสูงสุดในชุมชน)",
      deff: 1.5,
      fpcOk: true,
      formula: "ขั้นที่ 1 สุ่มตำบล/หมู่บ้าน (Cluster/Stratified) ➔ ขั้นที่ 2 สุ่มครัวเรือน (Systematic) ➔ ขั้นที่ 3 สุ่มตัวแทนในบ้าน 1 คน",
      howToField:
        "ตัวอย่างมาตรฐานฟอร์ม 4A: ขั้นที่ 1 แบ่งตำบลตามระยะทางจาก รพ. (Stratified) แล้วสุ่มหมู่บ้าน (Cluster) → ขั้นที่ 2 เดินสุ่มครัวเรือนแบบเว้นช่วงทุก k หลัง (Systematic) → ขั้นที่ 3 หากในบ้านมีผู้เข้าเกณฑ์หลายคน ใช้ตาราง Kish Grid หรือจับสลากเลือก 1 คน",
      whenBest:
        "เป็นวิธีมาตรฐานของการสำรวจสุขภาพชุมชนระดับอำเภอ/จังหวัด เพราะสมดุลทั้งความเป็นตัวแทนทางสถิติและความเป็นไปได้จริงหน้างาน",
      sampleSizeImpact:
        "เนื่องจากขั้นต้นมีการสุ่มระดับกลุ่มก้อน (หมู่บ้าน) จึงควรคูณค่า Design Effect (DEFF ≈ 1.3–1.8, นิยมตั้งต้น 1.5) ในการคำนวณขนาดตัวอย่าง",
      biasWarning:
        "ในขั้นที่ 3 ระวังการเลือกแต่ ‘คนที่ว่างมารับหน้าบ้าน’ (เช่น ผู้สูงอายุหรือแม่บ้าน) โดยไม่สุ่มจากสมาชิกที่เข้าเกณฑ์ทั้งหมดในครัวเรือน"
    },
    {
      id: "nonprob",
      tag: "NON-PROBABILITY",
      name: "Convenience / Purposive / Quota",
      thName: "การเลือกตัวอย่างแบบไม่อาศัยความน่าจะเป็น",
      deff: 1.0,
      fpcOk: false,
      formula: "ทราบความน่าจะเป็นของการถูกเลือกไม่ได้ → อ้างอิง 95% CI กลับสู่ประชากรทั้งชุมชนไม่ได้โดยตรง",
      howToField:
        "เช่น ตั้งโต๊ะเก็บแบบสอบถามเฉพาะผู้ที่เดินมาตรวจ OPD โรงพยาบาลชุมชน, ตลาดนัดเช้า หรือศาลาประชาคมเฉพาะคนที่สมัครใจเดินมา",
      whenBest:
        "ใช้เฉพาะกรณี Pilot study (ทดลองเครื่องมือ 30 คน), การสำรวจเร่งด่วนเบื้องต้นที่มีข้อจำกัดรุนแรง หรือกลุ่มประชากรเข้าถึงยาก (Snowball)",
      sampleSizeImpact:
        "แม้จะคำนวณจำนวนตัวอย่างจากสูตรเดียวกันเพื่อให้มีขนาดตัวอย่างเพียงพอต่อการรันสถิติ แต่การเพิ่ม n ไม่สามารถลบล้าง Selection Bias ได้!",
      biasWarning:
        "ต้องอภิปรายข้อจำกัดในสไลด์ฟอร์ม 4A อย่างตรงไปตรงมา! เช่น การเก็บในคลินิก OPD จะเกิด Berkson's / Healthcare-seeking Bias (ความชุกโรคสูงกว่าชุมชนจริง) หรือการเก็บกลางวันวันธรรมดาจะขาดกลุ่มวัยทำงาน (Healthy Worker Effect)"
    }
  ];

  var CHECKLIST_ITEMS = [
    {
      id: "chk_rq",
      text: "1. ตั้งคำถามวิจัยและวัตถุประสงค์ชัดเจน แยกออกว่ามีเฉพาะ Descriptive (ความชุก/ค่าเฉลี่ย) หรือมี Analytical (หาปัจจัยเสี่ยง) ร่วมด้วย"
    },
    {
      id: "chk_n_max",
      text: "2. คำนวณ Sample Size ตรงตาม Study Design & ชนิดตัวแปร (หากมี 2 วัตถุประสงค์ ได้คำนวณทั้งคู่และเลือกค่า n ที่มากกว่าแล้ว)"
    },
    {
      id: "chk_adj",
      text: "3. ระบุที่มาของค่าตั้งต้น (P, σ, OR จากวรรณกรรม/ข้อมูล รพ.สต.) พร้อมปรับ FPC / DEFF ตามวิธีสุ่ม และเผื่อ Non-response ด้วยสูตร n / (1 − q)"
    },
    {
      id: "chk_pop",
      text: "4. นิยาม Target Population, Study Population, Inclusion และ Exclusion Criteria ถูกต้อง (Exclusion ไม่ใช่คำตรงข้ามของ Inclusion)"
    },
    {
      id: "chk_opdef",
      text: "5. กำหนด Operational Definition ของตัวแปรหลักครบถ้วน และเก็บตัวแปรตัวเลขแบบ Continuous ก่อนค่อยจัดกลุ่ม Cut-off ตอนวิเคราะห์"
    },
    {
      id: "chk_tool",
      text: "6. ตรวจสอบคุณภาพเครื่องมือวัด: ความตรงเชิงเนื้อหา (Content Validity / IOC) และความเที่ยง (Cronbach's α หรือ KR-20) หากสร้างข้อคำถามวัดทัศนคติ/ความรู้"
    },
    {
      id: "chk_dummy",
      text: "7. ร่าง Dummy Tables ครบ 3 ตาราง (Table 1 ข้อมูลทั่วไป · Table 2 ความชุก + 95% CI · Table 3 วิเคราะห์ความสัมพันธ์ PR/OR + p-value) ก่อนลงเก็บข้อมูล"
    },
    {
      id: "chk_bias",
      text: "8. เตรียมอภิปรายข้อจำกัดของงานสำรวจ (Selection Bias, Recall/Social Desirability Bias, Confounding และ Reverse Causality ใน Cross-sectional) สำหรับฟอร์ม 4A"
    }
  ];

  function normalizeHubSec(s) {
    var v = String(s || "all").trim().toLowerCase();
    if (v === "tree" || v === "samplesize" || v === "sample-size") return "decision-tree";
    if (["all", "decision-tree", "sampling", "blueprint"].indexOf(v) >= 0) return v;
    return "all";
  }

  function renderSurveyDesignHub(container, opts) {
    if (!container) return;
    var onJumpEp = opts && typeof opts.onJumpEp === "function" ? opts.onJumpEp : null;
    var onSectionChange = opts && typeof opts.onSectionChange === "function" ? opts.onSectionChange : null;
    var onOpenSpssDeck = opts && typeof opts.onOpenSpssDeck === "function" ? opts.onOpenSpssDeck : null;
    var onOpenManual = opts && typeof opts.onOpenManual === "function" ? opts.onOpenManual : null;

    var hubState = {
      sec: normalizeHubSec(opts && opts.activeSection),
      sampId: "multistage",
      treePatch: null,
      treePathId: "desc_prop",
      checks: {}
    };

    try {
      var savedChk = JSON.parse(localStorage.getItem("racm303_hsd_checklist_v1") || "{}");
      if (savedChk && typeof savedChk === "object") hubState.checks = savedChk;
    } catch (_) {}

    function saveChecks() {
      try {
        localStorage.setItem("racm303_hsd_checklist_v1", JSON.stringify(hubState.checks));
      } catch (_) {}
    }

    function setHubSec(nextSec) {
      hubState.sec = normalizeHubSec(nextSec);
      if (onSectionChange) onSectionChange(hubState.sec);
      drawHub();
    }

    function renderSamplingCardHtml() {
      var curS = SAMPLING_METHODS.find(function (m) { return m.id === hubState.sampId; }) || SAMPLING_METHODS[4];
      return (
        '<section class="ep-hsd-card" id="hsdSecSampling">' +
          '<div class="ep-hsd-card-head">' +
            '<div>' +
              '<span class="ep-hsd-card-kicker">STEP 03 · POPULATION HIERARCHY &amp; SAMPLING ARCHITECTURE (EP7 &amp; R301-1)</span>' +
              '<h3 class="ep-hsd-card-title">การนิยามประชากร 4 ระดับ · เกณฑ์คัดเข้า–คัดออก และการเลือกวิธีสุ่มตัวอย่าง 5+1 วิธี</h3>' +
              '<p class="ep-hsd-card-sub">วิธีสุ่มตัวอย่างไม่ได้มีผลแค่ “ความลำบากหน้างาน” แต่เป็นตัวกำหนดโดยตรงว่างานสำรวจของเราอ้างอิงกลับสู่ชุมชนได้หรือไม่ (External Validity) และต้องปรับค่า <strong>FPC</strong> หรือคูณ <strong>Design Effect (DEFF)</strong> ในสูตรขนาดตัวอย่างเท่าไร</p>' +
            '</div>' +
          '</div>' +

          '<div class="ep-hsd-four-col">' +
            '<div class="ep-hsd-info-box is-blue">' +
              '<h5>1. Target Population</h5>' +
              '<p><strong>ประชากรเป้าหมายในอุดมคติ</strong> ที่ต้องการสรุปอ้างอิงผลไปถึง เช่น ผู้ป่วยโรคความดันโลหิตสูงทั้งหมดในอำเภอฝึกภาคสนาม</p>' +
            '</div>' +
            '<div class="ep-hsd-info-box is-blue">' +
              '<h5>2. Study Population</h5>' +
              '<p><strong>ประชากรศึกษาที่เข้าถึงได้จริง</strong> ระบุขอบเขตสถานที่และช่วงเวลาชัดเจน เช่น ผู้ป่วย HT ที่ขึ้นทะเบียนในเขตรับผิดชอบ รพ.สต. บ้าน... ณ ธ.ค. 2569</p>' +
            '</div>' +
            '<div class="ep-hsd-info-box is-teal">' +
              '<h5>3. Sampling Frame</h5>' +
              '<p><strong>กรอบบัญชีรายชื่อ/หน่วยสุ่ม</strong> เช่น แฟ้มเวชระเบียน HOSxP/JHCIS หรือบัญชีหลังคาเรือนของ อสม. (ต้องตรวจสอบข้อมูลซ้ำ/ย้ายออก/เสียชีวิต)</p>' +
            '</div>' +
            '<div class="ep-hsd-info-box is-teal">' +
              '<h5>4. Inclusion vs Exclusion</h5>' +
              '<p><strong>กฎสำคัญ:</strong> Exclusion <em>ไม่ใช่คำตรงข้าม</em> ของ Inclusion! แต่เป็นเงื่อนไขในคนที่ผ่าน Inclusion แล้วแต่เก็บข้อมูลไม่ได้/รบกวนการวัด (เช่น สื่อสารไม่ได้ ป่วยวิกฤต)</p>' +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div style="font-family:var(--font-display);font-size:14.2px;font-weight:700;margin-bottom:8px;color:var(--ink,#0f172a);">🎯 คลิกเปรียบเทียบวิธีการสุ่มตัวอย่าง (Probability Sampling 5 วิธี vs Non-probability) และผลต่อ Sample Size:</div>' +
            '<div class="ep-hsd-samp-tabs" role="tablist">' +
              SAMPLING_METHODS.map(function (m) {
                return (
                  '<button type="button" class="ep-hsd-samp-tab ' + (m.id === curS.id ? "is-active" : "") + '" data-hsd-samp="' + esc(m.id) + '">' +
                    '<small>' + esc(m.tag) + '</small>' +
                    '<strong>' + esc(m.thName) + '</strong>' +
                    '<span style="font-size:11.3px;color:var(--muted,#64748b);">' + esc(m.name) + '</span>' +
                  '</button>'
                );
              }).join("") +
            '</div>' +
          '</div>' +

          '<div class="ep-hsd-samp-detail">' +
            '<div style="display:flex;flex-direction:column;gap:9px;">' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<span class="ep-dss-pill is-teal">' + esc(curS.tag) + ' · ' + esc(curS.name) + '</span>' +
                '<span class="ep-dss-pill is-blue">ค่าแนะนำ DEFF = ' + curS.deff.toFixed(1) + '</span>' +
              '</div>' +
              '<div class="ep-dss-formula-banner" style="font-size:12.4px;">' + esc(curS.formula) + '</div>' +
              '<div style="font-size:13.2px;line-height:1.56;color:var(--ink,#0f172a);">' +
                '<div><strong>🛠️ วิธีปฏิบัติจริงในพื้นที่ภาคสนาม:</strong> ' + esc(curS.howToField) + '</div>' +
                '<div style="margin-top:6px;"><strong>✅ เหมาะสมที่สุดเมื่อ:</strong> ' + esc(curS.whenBest) + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:10px;justify-content:space-between;">' +
              '<div class="ep-hsd-info-box is-teal">' +
                '<h5>📐 ผลต่อการคำนวณ Sample Size (Gate 5)</h5>' +
                '<p>' + esc(curS.sampleSizeImpact) + '</p>' +
              '</div>' +
              '<div class="ep-dss-pitfall-box">' +
                '<strong>⚠️ จุดเสี่ยง Selection Bias ที่ต้องระวัง:</strong> ' + esc(curS.biasWarning) +
              '</div>' +
              '<button type="button" class="btn sm primary" data-apply-samp-deff="' + curS.deff + '" data-apply-samp-fpc="' + (curS.fpcOk ? "1" : "0") + '">⚡ ส่งค่า DEFF = ' + curS.deff.toFixed(1) + ' เข้าเครื่องคำนวณ Sample Size ด้านบน</button>' +
            '</div>' +
          '</div>' +
        '</section>'
      );
    }

    function renderBlueprintCardHtml() {
      var doneCnt = CHECKLIST_ITEMS.filter(function (c) { return Boolean(hubState.checks[c.id]); }).length;
      return (
        '<section class="ep-hsd-card" id="hsdSecBlueprint">' +
          '<div class="ep-hsd-card-head">' +
            '<div>' +
              '<span class="ep-hsd-card-kicker">STEP 04 · VARIABLES · QUESTIONNAIRE QUALITY · DUMMY TABLES &amp; SPSS TO FORM 4A</span>' +
              '<h3 class="ep-hsd-card-title">การออกแบบตัวแปร · คุณภาพเครื่องมือวัด · แม่แบบ Dummy Tables และผังวิเคราะห์ SPSS สู่ฟอร์ม 4A</h3>' +
              '<p class="ep-hsd-card-sub">หลักคิดสำคัญของการทำ Health Survey มืออาชีพ คือ <strong>“ร่างตารางผลลัพธ์เปล่า (Dummy Tables) และแผนสถิติ SPSS ให้เสร็จตั้งแต่วันเขียนโครงร่าง”</strong> เพื่อไม่ให้เก็บตัวแปรตกหล่นหรือเก็บผิดมาตรวัด</p>' +
            '</div>' +
          '</div>' +

          '<div class="ep-hsd-three-col">' +
            '<div class="ep-hsd-info-box is-teal">' +
              '<h5>📏 1. กฎการตั้งนิยามปฏิบัติการ &amp; มาตรวัด (R301-1)</h5>' +
              '<ul>' +
                '<li><strong>เก็บละเอียดไว้ก่อนเสมอ:</strong> ตัวแปรที่มีค่าต่อเนื่อง เช่น อายุ (ปี), SBP (mmHg), รอบเอว (ซม.), คะแนนความรู้ ให้บันทึกเป็น <strong>ตัวเลขจริง (Continuous)</strong> ในแบบสอบถาม</li>' +
                '<li>ค่อยนำมาตัดเกณฑ์แบ่งกลุ่ม (Cut-off เช่น SBP ≥ 140 mmHg) ด้วยคำสั่ง <code>Transform → Recode into Different Variables</code> ใน SPSS ภายหลัง ทำให้วิเคราะห์ได้ทั้ง Mean ± SD และ n (%)</li>' +
              '</ul>' +
            '</div>' +
            '<div class="ep-hsd-info-box is-blue">' +
              '<h5>🛡️ 2. ความตรง &amp; ความเที่ยงของแบบสอบถาม (ลด Information Bias)</h5>' +
              '<ul>' +
                '<li><strong>Validity (ความตรง):</strong> ใช้เครื่องมือมาตรฐานที่มีการแปลไทยแล้ว หรือตรวจ Content Validity โดยผู้เชี่ยวชาญ (ค่า <strong>IOC ≥ 0.50</strong> รายข้อ)</li>' +
                '<li><strong>Reliability (ความเที่ยง):</strong> ทดลองใช้ (Try-out) เช็กความเข้าใจภาษาชาวบ้าน คำนวณ <strong>Cronbach’s α ≥ 0.70</strong> (สำหรับ Likert scale) หรือ <strong>KR-20</strong> (ข้อคำถามถูก/ผิด)</li>' +
              '</ul>' +
            '</div>' +
            '<div class="ep-hsd-info-box is-amber">' +
              '<h5>⚖️ 3. การจัดการตัวกวน (Confounding) ในงานสำรวจ</h5>' +
              '<ul>' +
                '<li>แม้เป็น Cross-sectional Survey ก็เกิด Confounding ได้เสมอ (เช่น อายุและเพศกวนความสัมพันธ์ระหว่างพฤติกรรมกับโรคเรื้อรัง)</li>' +
                '<li><strong>วิธีรับมือ:</strong> เก็บตัวแปรที่คาดว่าเป็น Confounder ไว้ตั้งแต่ต้น เพื่อวิเคราะห์แยกชั้น (Stratified analysis) หรือรัน Multiple Logistic Regression</li>' +
              '</ul>' +
            '</div>' +
          '</div>' +

          '<div class="ep-hsd-two-col">' +
            '<div class="ep-hsd-info-box">' +
              '<h5>📊 แม่แบบ Dummy Table 1 &amp; 2 (Descriptive: ข้อมูลทั่วไป &amp; ความชุกพร้อม 95% CI)</h5>' +
              '<table class="ep-hsd-dummy-tbl">' +
                '<thead><tr><th>ตัวแปรที่ศึกษา (Variables)</th><th>รูปแบบการรายงานผล</th><th>คำสั่ง SPSS ที่ใช้</th></tr></thead>' +
                '<tbody>' +
                  '<tr><td>ข้อมูลกลุ่ม (เพศ, อาชีพ, โรคร่วม)</td><td>จำนวน <strong>n (%)</strong></td><td><code>Descriptive → Frequencies</code></td></tr>' +
                  '<tr><td>ตัวแปรต่อเนื่องแจกแจงปกติ (เช่น อายุ, SBP)</td><td><strong>Mean ± SD</strong> (Min–Max)</td><td><code>Descriptive → Explore</code></td></tr>' +
                  '<tr><td>ตัวแปรต่อเนื่องข้อมูลเบ้ (เช่น รายได้, ระยะเวลาป่วย)</td><td><strong>Median (IQR: Q1–Q3)</strong></td><td><code>Descriptive → Explore</code></td></tr>' +
                  '<tr><td><strong>ผลลัพธ์หลัก (ความชุกโรค/ปัญหาสุขภาพ)</strong></td><td><strong>Prevalence % (95% CI)</strong></td><td><code>Frequencies / Explore / Exact CI</code></td></tr>' +
                '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="ep-hsd-info-box">' +
              '<h5>📈 แม่แบบ Dummy Table 3 (Analytical: ปัจจัยที่มีความสัมพันธ์กับผลลัพธ์สุขภาพ)</h5>' +
              '<table class="ep-hsd-dummy-tbl">' +
                '<thead><tr><th>คู่ตัวแปรต้น (X) × ตัวแปรตาม (Y)</th><th>ขนาดความสัมพันธ์ (Effect)</th><th>สถิติทดสอบ &amp; เมนู SPSS (R301-5)</th></tr></thead>' +
                '<tbody>' +
                  '<tr><td>กลุ่มเสี่ยง vs ไม่เสี่ยง × ป่วย/ไม่ป่วย (2×2)</td><td><strong>PR หรือ POR (95% CI)</strong></td><td><code>Crosstabs → Chi-square + Risk</code> (ถ้า Expected &lt; 5 เกิน 20% อ่านค่า <strong>Fisher’s exact</strong>)</td></tr>' +
                  '<tr><td>2 กลุ่มอิสระ × ตัวแปรตามต่อเนื่อง (ปกติ)</td><td><strong>Mean Diff (95% CI)</strong></td><td><code>Compare Means → Independent-Samples T Test</code> (เช็ก Levene’s test ก่อนอ่านบรรทัด p-value)</td></tr>' +
                  '<tr><td>2 กลุ่มอิสระ × ตัวแปรตามต่อเนื่อง (เบ้)</td><td><strong>Median (IQR) เทียบ 2 กลุ่ม</strong></td><td><code>Nonparametric Tests → Mann-Whitney U</code></td></tr>' +
                  '<tr><td>ต่อเนื่อง × ต่อเนื่อง (เช่น โซเดียม × SBP)</td><td><strong>Pearson r / Spearman r_s</strong></td><td><code>Correlate → Bivariate</code></td></tr>' +
                '</tbody>' +
              '</table>' +
            '</div>' +
          '</div>' +

          '<div style="display:flex;flex-direction:column;gap:10px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
              '<div style="font-family:var(--font-display);font-size:15px;font-weight:700;color:var(--ink,#0f172a);">✅ เช็กลิสต์ตรวจสอบความพร้อมของการออกแบบ Health Survey ก่อนลงชุมชน &amp; นำเสนอฟอร์ม 4A (' + doneCnt + '/' + CHECKLIST_ITEMS.length + ' ข้อ)</div>' +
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
        '</section>'
      );
    }

    function drawHub() {
      var s = hubState.sec;
      var showTree = s === "all" || s === "decision-tree";
      var showSampling = s === "all" || s === "sampling";
      var showBlueprint = s === "all" || s === "blueprint";

      container.innerHTML =
        '<div class="ep-hsd-hub">' +
          '<div class="ep-hsd-nav-shell">' +
            '<div class="ep-hsd-seg-bar" role="tablist" aria-label="หมวดย่อยการออกแบบ Study Design for Health Survey">' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "all" ? "is-active" : "") + '" data-hsd-sec="all">📚 รวมครบทุกขั้นตอน (End-to-End Blueprint)</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "decision-tree" ? "is-active" : "") + '" data-hsd-sec="decision-tree">🧭 1. Decision Tree: Study Design → คำนวณ Sample Size</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "sampling" ? "is-active" : "") + '" data-hsd-sec="sampling">🎯 2. Population &amp; Sampling 5+1 วิธี (FPC / DEFF)</button>' +
              '<button type="button" class="ep-hsd-seg-btn ' + (s === "blueprint" ? "is-active" : "") + '" data-hsd-sec="blueprint">📋 3. ตัวแปร · Dummy Tables &amp; SPSS สู่ฟอร์ม 4A</button>' +
            '</div>' +

            '<div class="ep-hsd-pipeline-grid">' +
              '<div class="ep-hsd-pipe-card"><span class="ep-hsd-pipe-num">STEP 01 · QUESTION</span><strong>ตั้งคำถาม &amp; วัตถุประสงค์</strong><span>แยก Descriptive (ความชุก) กับ Analytical (ปัจจัยเสี่ยง)</span></div>' +
              '<div class="ep-hsd-pipe-card"><span class="ep-hsd-pipe-num">STEP 02 · DESIGN</span><strong>เลือก Study Design</strong><span>Cross-sectional · Cohort · Case-Control · RCT</span></div>' +
              '<div class="ep-hsd-pipe-card"><span class="ep-hsd-pipe-num">STEP 03 · SAMPLE SIZE</span><strong>คำนวณ n₀ + ปรับแก้</strong><span>สูตรตรงตัวแปร → FPC → DEFF → เผื่อไม่ตอบ</span></div>' +
              '<div class="ep-hsd-pipe-card"><span class="ep-hsd-pipe-num">STEP 04 · SAMPLING</span><strong>สุ่มตัวอย่างเข้าถึงชุมชน</strong><span>SRS · Systematic · Stratified · Cluster · Multi-stage</span></div>' +
              '<div class="ep-hsd-pipe-card"><span class="ep-hsd-pipe-num">STEP 05 · MEASUREMENT</span><strong>นิยามตัวแปร &amp; เครื่องมือ</strong><span>Operational Definition · IOC · Cronbach’s α</span></div>' +
              '<div class="ep-hsd-pipe-card"><span class="ep-hsd-pipe-num">STEP 06 · ANALYSIS &amp; 4A</span><strong>Dummy Tables &amp; SPSS</strong><span>95% CI · Chi-square / t-test · อภิปราย Bias</span></div>' +
            '</div>' +

            '<div class="ep-hsd-quicklinks">' +
              '<span class="ep-hsd-quicklinks-lbl">🔗 เชื่อมโยงบทเรียนและวิดีโอที่เกี่ยวข้อง:</span>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="ep7">🎬 คาบ EP7: Health Survey</button>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="ep4">🎬 คาบ EP4: Study Designs</button>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="ep8">🎬 คาบ EP8: Experimental / RCT</button>' +
              '<button type="button" class="btn sm teal" data-hsd-ep="rage301">🎬 ทบทวน RAGE 301 (ครบ 5 คลิป)</button>' +
              '<button type="button" class="btn sm" id="hsdOpenSpssBtn">💻 สไลด์ &amp; ปฏิบัติการ SPSS</button>' +
              '<button type="button" class="btn sm" data-hsd-ep="form-4a">📋 เกณฑ์นำเสนอภาคสนาม (ฟอร์ม 4A)</button>' +
              (onOpenManual ? '<button type="button" class="btn sm" id="hsdOpenManualBtn">📘 คู่มือรายวิชา 2569</button>' : '') +
            '</div>' +
          '</div>' +

          (showTree
            ? '<section class="ep-hsd-card" id="hsdSecDualObj">' +
                '<div class="ep-hsd-card-head">' +
                  '<div>' +
                    '<span class="ep-hsd-card-kicker">STEP 01–02 · RESEARCH QUESTION TO STUDY DESIGN &amp; DUAL-OBJECTIVE RULE</span>' +
                    '<h3 class="ep-hsd-card-title">ทำไมการสำรวจสุขภาพชุมชน (Health Survey) จึงมักต้องคำนวณ Sample Size ทั้ง 2 วัตถุประสงค์ควบคู่กัน?</h3>' +
                  '</div>' +
                '</div>' +
                '<div class="ep-hsd-two-col">' +
                  '<div class="ep-hsd-info-box is-blue">' +
                    '<h5>🎯 วัตถุประสงค์ที่ 1: เพื่อศึกษาขนาดปัญหา/ความชุกในชุมชน (Descriptive Objective)</h5>' +
                    '<p>เช่น <em>“เพื่อศึกษาความชุกของการควบคุมความดันโลหิตไม่ได้ในผู้ป่วยความดันโลหิตสูง ตำบล...”</em> → เป็น <strong>Estimation 1 กลุ่ม</strong> ใช้สูตรความชุก <code>PATH 1A</code> (หรือค่าเฉลี่ย <code>PATH 1B</code>) ที่กำหนดความคลาดเคลื่อนที่ยอมรับได้ <strong>±d</strong> โดยไม่มีค่า Power</p>' +
                  '</div>' +
                  '<div class="ep-hsd-info-box is-teal">' +
                    '<h5>⚖️ วัตถุประสงค์ที่ 2: เพื่อศึกษาปัจจัยที่มีความสัมพันธ์กับปัญหาสุขภาพ (Analytical Objective)</h5>' +
                    '<p>เช่น <em>“เพื่อศึกษาความสัมพันธ์ระหว่างพฤติกรรมบริโภคโซเดียมสูงกับการควบคุมความดันโลหิตไม่ได้”</em> → เป็น <strong>Hypothesis Testing เปรียบเทียบ 2 กลุ่ม</strong> ต้องใช้สูตร <code>PATH 2A</code> (หรือ <code>2D</code>) ที่มีทั้ง <strong>α, Power (1 − β) และค่า p₁ vs p₂</strong> แล้วเปรียบเทียบกับข้อ 1 โดย<strong>เลือกค่า n ที่มากกว่าเป็นจำนวนเก็บจริง!</strong></p>' +
                  '</div>' +
                '</div>' +
              '</section>' +
              '<div id="hsdDecisionTreeMount"></div>'
            : '') +

          (showSampling ? renderSamplingCardHtml() : '') +
          (showBlueprint ? renderBlueprintCardHtml() : '') +
        '</div>';

      var treeHost = container.querySelector("#hsdDecisionTreeMount");
      if (treeHost) {
        renderSynthesisTree(treeHost, {
          onJumpEp: onJumpEp,
          initialPathId: hubState.treePathId,
          initialPatch: hubState.treePatch
        });
      }

      container.querySelectorAll("[data-hsd-sec]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          setHubSec(btn.getAttribute("data-hsd-sec"));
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
          if (hubState.sec === "sampling") {
            hubState.sec = "all";
            if (onSectionChange) onSectionChange("all");
          }
          drawHub();
          var targetEl = container.querySelector("#hsdDecisionTreeMount");
          if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });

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
    samplingMethods: SAMPLING_METHODS
  };
})();

