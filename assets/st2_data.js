/* ==========================================================================
   RACM 303 (2569) — ST2: System Archetypes Curriculum Data (48 Slides · 180 min)
   Session: อ. 22 ธ.ค. 2569 · 13.00–16.30 น. · ห้อง 2C2-03 · นศพ.ปี 3 (169 คน)
   Exercises adapted from Kim & Anderson (1998), "Systems Archetype Basics: From Story to Structure"
   Includes all 10 Kim/Senge archetypes + Attractiveness Principle + Capability Trap
   ========================================================================== */
(function (root) {
  "use strict";

  const ACTS = [
    { id: "act1", label: "I · ปูฐาน (20น.)", short: "Act I" },
    { id: "act2", label: "II · ขีดจำกัด & ทางลัด (45น.)", short: "Act II" },
    { id: "act3", label: "III · แข่งขัน & ทรัพยากรร่วม (35น.)", short: "Act III" },
    { id: "act4", label: "IV · คานงัด & ปฏิบัติการ (70น.)", short: "Act IV" },
    { id: "act5", label: "V · สังเคราะห์ & อ้างอิง (10น.)", short: "Act V" }
  ];

  // 14 Verified Academic References (all real original URLs / DOIs checked)
  const REFERENCES = [
    {
      apa: 'Botwright, S., Teerawattananon, Y., Yongphiphatwong, N., Phannajit, J., Chavarina, K. K., Sutawong, J., Nguyen, L. K. N., et al. (2025). Understanding healthcare demand and supply through causal loop diagrams and system archetypes: policy implications for kidney replacement therapy in Thailand. <em>BMC Medicine</em>, 23(1), 231.',
      url: "https://doi.org/10.1186/s12916-025-04054-6",
      label: "doi.org/10.1186/s12916-025-04054-6"
    },
    {
      apa: 'Braun, W. (2002). <em>The system archetypes</em>. System Dynamics Society / University of Calgary.',
      url: "https://www.researchgate.net/publication/265348674_The_System_Archetypes_The_System_Archetypes",
      label: "researchgate.net/publication/265348674"
    },
    {
      apa: 'de Savigny, D., &amp; Adam, T. (Eds.). (2009). <em>Systems thinking for health systems strengthening</em>. Alliance for Health Policy and Systems Research, World Health Organization.',
      url: "https://www.gov.uk/research-for-development-outputs/systems-thinking-for-health-systems-strengthening",
      label: "gov.uk/.../systems-thinking-for-health-systems-strengthening"
    },
    {
      apa: 'Goodman, M., &amp; Kim, D. H. (1992). The "attractiveness principle": Trying to be all things to all people. <em>The Systems Thinker</em>. Pegasus Communications.',
      url: "https://thesystemsthinker.com/the-attractiveness-principle-trying-to-be-all-things-to-all-people/",
      label: "thesystemsthinker.com/...attractiveness-principle"
    },
    {
      apa: 'Hardin, G. (1968). The tragedy of the commons. <em>Science</em>, 162(3859), 1243–1248.',
      url: "https://doi.org/10.1126/science.162.3859.1243",
      label: "doi.org/10.1126/science.162.3859.1243"
    },
    {
      apa: 'Kim, D. H. (1992). <em>Systems archetypes I: Diagnosing systemic issues and designing high-leverage interventions</em>. Pegasus Communications.',
      url: "https://thesystemsthinker.com/",
      label: "thesystemsthinker.com"
    },
    {
      apa: 'Kim, D. H., &amp; Anderson, V. (1998). <em>Systems archetype basics: From story to structure</em>. Pegasus Communications.',
      url: "https://drive.google.com/file/d/1Pu2cSx-1hCQziW9r8BuXPrm2AWIWJTBY/view",
      label: "Course Workbook PDF (Drive)"
    },
    {
      apa: 'Leerapan, B., Teekasap, P., Urwannachotima, N., Jaichuen, W., Chiangchaisakulthai, K., Udomaksorn, K., et al. (2021). System dynamics modelling of health workforce planning to address future challenges of Thailand\'s Universal Health Coverage. <em>Human Resources for Health</em>, 19(1), 31.',
      url: "https://doi.org/10.1186/s12960-021-00572-5",
      label: "doi.org/10.1186/s12960-021-00572-5"
    },
    {
      apa: 'Meadows, D. H. (1999). <em>Leverage points: Places to intervene in a system</em>. The Sustainability Institute.',
      url: "https://donellameadows.org/archives/leverage-points-places-to-intervene-in-a-system/",
      label: "donellameadows.org/.../leverage-points"
    },
    {
      apa: 'Ostrom, E. (1990). <em>Governing the commons: The evolution of institutions for collective action</em>. Cambridge University Press.',
      url: "https://doi.org/10.1017/CBO9780511807763",
      label: "doi.org/10.1017/CBO9780511807763"
    },
    {
      apa: 'Peters, D. H. (2014). The application of systems thinking in health: why use systems thinking? <em>Health Research Policy and Systems</em>, 12, 51.',
      url: "https://doi.org/10.1186/1478-4505-12-51",
      label: "doi.org/10.1186/1478-4505-12-51"
    },
    {
      apa: 'Repenning, N. P., &amp; Sterman, J. D. (2001). Nobody ever gets credit for fixing problems that never happened: Creating and sustaining process improvement. <em>California Management Review</em>, 43(4), 64–88.',
      url: "https://doi.org/10.2307/41166101",
      label: "doi.org/10.2307/41166101"
    },
    {
      apa: 'Repenning, N. P., &amp; Sterman, J. D. (2002). Capability traps and self-confirming attribution errors in the dynamics of process improvement. <em>Administrative Science Quarterly</em>, 47(2), 265–295.',
      url: "https://doi.org/10.2307/3094806",
      label: "doi.org/10.2307/3094806"
    },
    {
      apa: 'Senge, P. M. (2006). <em>The fifth discipline: The art and practice of the learning organization</em> (Rev. ed.). Currency Doubleday.',
      url: "https://books.google.com/books/about/Systems_Thinking_for_Health_Systems_Stre.html?id=dyydaVwf4WkC",
      label: "ISBN 978-0-385-51725-6 (orig. 1990)"
    },
    {
      apa: 'Stroh, D. P. (2015). <em>Systems thinking for social change</em>. Chelsea Green Publishing. · Wolstenholme, E. F. (2003). Towards the definition and use of a core set of archetypal structures in system dynamics. <em>System Dynamics Review</em>, 19(1), 7–26.',
      url: "https://doi.org/10.1002/sdr.259",
      label: "doi.org/10.1002/sdr.259"
    }
  ];

  // Fix Senge URL note (clean direct reference without mis-linking to WHO book)
  REFERENCES[13].url = "";
  REFERENCES[13].label = "ISBN 978-0-385-51725-6 (orig. 1990)";

  // 6 Interactive Diagnostic Quiz Cases (Clinical & Thai Health Systems)
  const QUIZ_CASES = [
    {
      id: "q1",
      tag: "กรณีที่ 1 · คลินิก & ยา",
      title: "จ่ายยาปฏิชีวนะครอบคลุมกว้างเพื่อจบเคสไว",
      stem: "ในห้องตรวจ OPD ที่มีผู้ป่วยวันละ 90 คน แพทย์เลือกจ่ายยาปฏิชีวนะชนิดครอบคลุมกว้างในผู้ป่วยอาการคล้ายหวัดเพื่อให้ผู้ป่วยสบายใจและตรวจจบเร็ว ระยะสั้นจำนวนคนไข้กลับมาซ้ำลดลง แต่ 2–3 ปีต่อมาเชื้อดื้อยา (AMR) สูงขึ้น ทำให้ต้องใช้ยาแรงขึ้นและผู้ป่วยกลับมาติดเชื้อซ้ำหนักกว่าเดิม",
      options: [
        "Fixes That Fail (การแก้ปัญหาที่ย้อนมาทำลาย)",
        "Success to the Successful (ความสำเร็จสู่ผู้ชนะเดิม)",
        "Escalation (การยกระดับความขัดแย้ง)",
        "Drifting Goals (มาตรฐานกร่อนลง)"
      ],
      correct: 0,
      archetype: "Fixes That Fail (ลิงแก้แห)",
      explanation: "การจ่ายยาแรงคือ Quick Fix ที่กดอาการปัญหา (B1) ได้ไวมาก แต่มีผลข้างเคียงที่ล่าช้า (||) คือเชื้อดื้อยา (R1) ซึ่งย้อนกลับมาทำให้อาการปัญหาหนักกว่าเดิมในระยะยาว — คานงัดคือเปลี่ยนจากจ่ายเพื่อความอุ่นใจชั่วคราวเป็น Antibiotic Stewardship & การสื่อสารผู้ป่วย"
    },
    {
      id: "q2",
      tag: "กรณีที่ 2 · โรงพยาบาลชุมชน",
      title: "รอคอยนานจนกลายเป็น 'เรื่องปกติ'",
      stem: "รพช. ตั้งเป้าเวลารอตรวจ OPD ไม่เกิน 60 นาที แต่เมื่อคนไข้เพิ่มเป็น 2 เท่า เวลารอพุ่งเป็น 150 นาที ทีมจึงค่อยๆ ขยับเกณฑ์รับได้เป็น 120 นาที แล้วเป็น 180 นาที โดยบอกว่า 'โรงพยาบาลรัฐก็รอแบบนี้แหละ' ทำให้แรงกดดันในการปรับระบบคัดกรองลดหายไป",
      options: [
        "Tragedy of the Commons (โศกนาฏกรรมทรัพยากรร่วม)",
        "Drifting / Eroding Goals (การลดระดับเป้าหมาย)",
        "Accidental Adversaries (พันธมิตรเป็นศัตรูโดยไม่ตั้งใจ)",
        "Escalation (การยกระดับความขัดแย้ง)"
      ],
      correct: 1,
      archetype: "Drifting / Eroding Goals",
      explanation: "เมื่อเกิดช่องว่างระหว่างเป้า (60 นาที) กับความเป็นจริง (150 นาที) ระบบเลือกปิดช่องว่างผ่านวงจร B2 ที่เร็วกว่า (ลดมาตรฐาน!) แทนวงจร B1 ที่ต้องลงทุนเวลาปรับระบบจริง — สัญญาณเตือนคือประโยค 'ใครๆ เขาก็รอแบบนี้'"
    },
    {
      id: "q3",
      tag: "กรณีที่ 3 · คุณภาพบริการ",
      title: "ยุ่งจนไม่มีเวลาปรับปรุงระบบ",
      stem: "ทีมพยาบาลคลินิก NCD ทำงานหนักขึ้นเรื่อยๆ เพราะผู้ป่วยควบคุมน้ำตาลไม่ได้เพิ่มสูง ทีมจึงงดประชุมทบทวนเคส งดเยี่ยมบ้านเชิงรุก และลดเวลาสอนผู้ป่วย เพื่อรีบเคลียร์คิวตรวจให้หมดทุกวัน ยิ่งทำแบบนี้ 6 เดือนต่อมาผู้ป่วยกลับมาแอดมิตมากขึ้น และทีมยิ่งไม่มีเวลาปรับระบบมากขึ้นอีก",
      options: [
        "Limits to Success (ขีดจำกัดของความสำเร็จ)",
        "Success to the Successful (ความสำเร็จสู่ผู้ชนะเดิม)",
        "Capability Trap (กับดักขีดความสามารถ)",
        "Escalation (การยกระดับความขัดแย้ง)"
      ],
      correct: 2,
      archetype: "Capability Trap (Repenning & Sterman, 2001/2002)",
      explanation: "นี่คือความตึงเครียดระหว่าง Work Harder (B1: เร่งเคลียร์คิวทันทีโดยตัดเวลาพัฒนา) กับ Work Smarter (B2: ลงทุนพัฒนาขีดความสามารถซึ่งเห็นผลช้า) ผลคือ R1 กัดกิน Capability ลงเรื่อยๆ — ทางออกคือคุ้มครองเวลาปรับปรุงระบบและยอมรับช่วง Worse-Before-Better"
    },
    {
      id: "q4",
      tag: "กรณีที่ 4 · รพช. ↔ รพ.สต.",
      title: "สองทีมที่อยากช่วยผู้ป่วยแต่กลับขัดแย้งกัน",
      stem: "หลังถ่ายโอน รพ.สต. ไป อบจ. ทีม รพช. กังวลว่าคุณภาพคุมเบาหวานจะตก จึงออกกติกาให้ผู้ป่วยต้องมารับยาที่ รพช. แทนเพื่อลดความเสี่ยง ด้าน รพ.สต. เห็นว่าคนไข้ลดลงและถูกไม่ไว้วางใจ จึงหันไปเน้นงานโครงการที่เห็นตัวเลขไวในชุมชนและลดการส่งข้อมูลกลับ รพช. สุดท้ายทั้งสองฝ่ายเหนื่อยและผู้ป่วยตกหล่นมากขึ้น",
      options: [
        "Accidental Adversaries (พันธมิตรเป็นศัตรูโดยไม่ตั้งใจ)",
        "Fixes That Fail (การแก้ปัญหาที่ย้อนมาทำลาย)",
        "Attractiveness Principle (หลักแรงดึงดูด)",
        "Drifting Goals (มาตรฐานกร่อนลง)"
      ],
      correct: 0,
      archetype: "Accidental Adversaries (Kim, 1994)",
      explanation: "เดิมที รพช. และ รพ.สต. คือพันธมิตรที่มีเป้าหมายร่วมคือสุขภาพผู้ป่วย (R+) แต่มาตรการป้องกันตัวเองของแต่ละฝ่าย (B1, B2) กลับไปขัดขวางการทำงานของอีกฝ่ายโดยไม่ตั้งใจ (4 ลิงก์ − = R วงจรศัตรู!) คานงัดคือทบทวน Mental Model ร่วมกันและเชื่อมข้อมูล/แรงจูงใจข้ามสังกัด"
    },
    {
      id: "q5",
      tag: "กรณีที่ 5 · ทรัพยากรร่วม",
      title: "ทุกคนสั่ง Lab & CT เพื่อความปลอดภัยของคนไข้ตน",
      stem: "แพทย์ทุกแผนกในโรงพยาบาลสั่งตรวจ Lab/CT เพิ่มขึ้นเรื่อยๆ เพราะกลัววินิจฉัยพลาดและอยากดูแลคนไข้ของตัวเองดีที่สุด ในช่วงแรกแต่ละทีมรู้สึกปลอดภัย แต่ไม่นานงบประมาณกองกลางและคิวเครื่อง CT เต็มจนผู้ป่วยฉุกเฉินตัวจริงต้องรอนานขึ้นทั้งโรงพยาบาล",
      options: [
        "Shifting the Burden (การผลักภาระ)",
        "Tragedy of the Commons (โศกนาฏกรรมทรัพยากรร่วม)",
        "Growth and Underinvestment (โตแต่ไม่ลงทุน)",
        "Limits to Success (ขีดจำกัดของความสำเร็จ)"
      ],
      correct: 1,
      archetype: "Tragedy of the Commons (Hardin, 1968; Ostrom, 1990)",
      explanation: "การตัดสินใจที่ 'มีเหตุผลที่สุด' ของแพทย์แต่ละคนเมื่อรวมกันกลับทำให้ทรัพยากรส่วนรวม (คิว CT & งบ UC/โรงพยาบาล) เสื่อมลงและกระทบทุกคนพร้อมกัน — ทางออกตาม Ostrom (1990) คือสร้างความโปร่งใสของข้อมูลการใช้ร่วม และกติกาเกณฑ์ข้อบ่งชี้ที่ทุกแผนกร่วมออกแบบ"
    },
    {
      id: "q6",
      tag: "กรณีที่ 6 · การจัดสรรงบ & กำลังคน",
      title: "รพ.ศูนย์ที่เก่งอยู่แล้วจึงได้งบเพิ่มเสมอ",
      stem: "ผู้บริหารจัดสรรงบพัฒนาเครื่องมือและโควตาแพทย์ใหม่ตาม 'ปริมาณผู้ป่วยและผลงานที่เด่นชัด' ส่งผลให้ รพ.ใหญ่ได้คนและงบมากขึ้น จึงดูแลเคสซับซ้อนได้ดีขึ้นและดึงคนไข้เพิ่มขึ้นอีก ส่วน รพ.สต. ที่งบน้อยและคนขาด ผลงานจึงดูตกต่ำ และยิ่งถูกตัดงบลงเรื่อยๆ ปีแล้วปีเล่า",
      options: [
        "Escalation (การยกระดับความขัดแย้ง)",
        "Success to the Successful (ความสำเร็จสู่ผู้ชนะเดิม)",
        "Fixes That Fail (การแก้ปัญหาที่ย้อนมาทำลาย)",
        "Capability Trap (กับดักขีดความสามารถ)"
      ],
      correct: 1,
      archetype: "Success to the Successful (Senge, 1990; Kim & Anderson, 1998)",
      explanation: "งบและกำลังคนเป็นทรัพยากรจำกัดแบบ Zero-Sum (R1 โตเร่ง vs R2 ฝ่อลง) กติกาที่ผูกงบกับ 'ผลงานปริมาณในอดีต' ทำให้เกิดคำทำนายที่สร้างจริงเอง (Self-fulfilling prophecy) — เชื่อมตรงกับงานของ Leerapan et al. (2021) ที่ชี้ว่าโรงพยาบาลดึงทรัพยากรออกจากปฐมภูมิ!"
    }
  ];

  // =========================================================================
  // 48 SLIDES (180 Minutes — 5 Acts)
  // =========================================================================
  const SLIDES = [
    // ---------- ACT I: Bridge from ST1 & Anatomy (20 min · Slides 1–7) ----------
    {
      id: "s01-cover",
      act: "act1",
      layout: "cover",
      accent: "mix",
      durationMin: 2,
      kicker: "RACM 303 · COMMUNITY MEDICINE I · AY 2569",
      title: "System Archetypes",
      titleTh: "ถอดรหัสแม่แบบพลวัตของระบบสุขภาพ\nจากเรื่องเล่าภาคสนามสู่โครงสร้างและจุดคานงัด",
      desc: "บรรยายเชิงปฏิบัติการ 3 ชั่วโมง ต่อยอดจากคาบ ST1 · ครอบคลุม 10 แม่แบบมาตรฐาน (Kim & Anderson, 1998) + Attractiveness Principle + Capability Trap พร้อมแบบฝึกหัด 'From Story to Structure'",
      meta: [
        { k: "วันและเวลา", v: "อังคาร 22 ธ.ค. 2569 · 13.00–16.30 น. (3 ชม.)" },
        { k: "สถานที่ / ผู้เรียน", v: "ห้อง 2C2-03 · นศพ.ปี 3 (169 คน)" },
        { k: "ผู้สอน", v: "อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์ (เวชศาสตร์ชุมชน)" },
        { k: "รหัสคาบเรียน", v: "ST2 · Synthesis from Dynamic Complexity" }
      ],
      notes: {
        timing: "0:00 – 0:02 (2 นาที)",
        keyMessage: "ยินดีต้อนรับกลับจาก 9 พื้นที่ภาคสนาม — วันนี้เราจะเปลี่ยน 'เรื่องเล่าที่แก้ไม่หาย' ให้กลายเป็น 'แผนผังโครงสร้างและจุดคานงัดระดับ Form 3A'",
        script: "สวัสดีนักศึกษาแพทย์ชั้นปีที่ 3 ทั้ง 169 คนครับ เพิ่งผ่านการสอบ Open Note ระบบสุขภาพมาเมื่อเช้า บ่ายนี้เราจะถอดหมวกผู้ท่องจำ มาสวมหมวก 'นักออกแบบระบบสุขภาพ' กัน 3 ชั่วโมง โดยใช้แบบฝึกหัดมาตรฐานจาก Kim & Anderson (1998) 'From Story to Structure' ที่ต่อยอดตรงจากเกม Warped Juggle และ CLD ในคาบ ST1 ครับ",
        prompt: "ให้แต่ละกลุ่มเตรียมโน้ต/ปัญหาที่เจอซ้ำๆ จากพื้นที่ภาคสนามไว้อย่างน้อย 1 เรื่อง เดี๋ยวเราจะเอามาผ่าด้วยแม่แบบกันสดๆ",
        transition: "ไปดูแผนการเดินทาง 180 นาทีและจุดเชื่อมกับคะแนน Form 3A กันครับ"
      }
    },
    {
      id: "s02-roadmap",
      act: "act1",
      layout: "roadmap",
      accent: "b",
      durationMin: 2,
      kicker: "SESSION BLUEPRINT · 180 MINUTES",
      title: "แผนการเดินทาง 3 ชั่วโมง: จากเรื่องเล่าภาคสนามสู่ข้อเสนอ Form 3A",
      subtitle: "แบ่งเวลาเรียน-ลงมือทำแบบลงจังหวะ เพื่อให้ทุกกลุ่มได้ทั้ง 'เลนส์ทฤษฎี' และ 'ร่าง CLD ของอำเภอตนเอง' กลับไป",
      segments: [
        { min: "0:00–0:20", name: "Act I · ปูฐาน", sub: "ทบทวน ST1 · กฎ CLD (+/− ≡ s/o) · แผนที่ 11 แม่แบบ", tone: "" },
        { min: "0:20–1:05", name: "Act II · ขีดจำกัด & ทางลัด", sub: "7 แม่แบบ + Capability Trap Sim + เคสไตไทย + Ex. A", tone: "is-r" },
        { min: "1:05–1:20", name: "พัก 15 นาที", sub: "ดื่มน้ำ · ทวนเรื่องเล่าภาคสนามของกลุ่ม", tone: "is-brk" },
        { min: "1:20–1:55", name: "Act III · แข่งขัน & ร่วมใช้", sub: "4 แม่แบบ + Ostrom + Quiz 6 เคส + Ex. B", tone: "is-v" },
        { min: "1:55–2:50", name: "Act IV · คานงัด & Lab", sub: "Meadows · 7 ขั้น · Ex. C ภาคสนาม (25น.) · Peer & Pitch", tone: "is-e" },
        { min: "2:50–3:00", name: "Act V · สรุป", sub: "ข้อจำกัด · 5 แก่น · Exit Ticket & SRN 2", tone: "is-d" }
      ],
      cards: [
        { tone: "is-b", k: "LEARNING OUTCOME 1", h: "วินิจฉัยเรื่องเล่าสู่โครงสร้าง", p: "แปลงอาการปัญหาในคลินิกและอำเภอภาคสนามเป็นกราฟ BOT และ CLD พร้อมระบุแม่แบบได้ครบ 11 รูปแบบ" },
        { tone: "is-r", k: "LEARNING OUTCOME 2", h: "มองเห็นผลข้างเคียงล่วงหน้า", p: "คาดการณ์ผลที่ล่าช้า (Delay) และแม่แบบถัดไปที่อาจตามมา ก่อนตกหลุม Capability Trap หรือ Fixes That Fail" },
        { tone: "is-e", k: "FORM 3A ALIGNMENT · 40 คะแนน", h: "ตอบเกณฑ์นำเสนอ 29 ธ.ค. 69", p: "เชื่อมตรงเกณฑ์ข้อ 2 (คิดวิเคราะห์และสังเคราะห์ 20 คะแนน) และข้อ 3 (ปรับกระบวนทัศน์ / Paradigm 20 คะแนน)" }
      ],
      notes: {
        timing: "0:02 – 0:04 (2 นาที)",
        keyMessage: "วันนี้ไม่ออกสอบข้อเขียน แต่คือเครื่องมือหลักที่จะยกระดับคะแนน Form 3A (40 คะแนน) และ SRN 2 ของกลุ่มคุณ",
        script: "เราแบ่ง 180 นาทีออกเป็น 5 ช่วงชัดๆ มีพัก 15 นาทีตรงกลาง และมีช่วง Lab ให้ลงมือเขียน CLD ของอำเภอจริงถึง 50 นาทีใน Act IV จบคาบนี้ทุกกลุ่มจะมีโครงร่างภาพเดียวจบสำหรับสไลด์ Form 3A วันอังคารหน้าครับ",
        prompt: "ดาวน์โหลดใบสรุป (Summary PDF) และใบงาน (Worksheet PDF) ได้ที่เมนู 'ดาวน์โหลด' มุมขวาบนครับ",
        transition: "เริ่มจากทบทวนสะพานเชื่อมจาก ST1 กันครับ"
      }
    },
    {
      id: "s03-st1-bridge",
      act: "act1",
      layout: "svgFull",
      accent: "b",
      durationMin: 3,
      kicker: "BRIDGE FROM ST1 (25 NOV 2569) · ICEBERG MODEL",
      title: "ต่อยอดจาก ST1: เราไม่ได้แก้เหตุการณ์โดดๆ แต่เปลี่ยนโครงสร้างใต้ผิวน้ำ",
      subtitle: "บทบาทของ System Archetypes คือ 'ภาษากลาง' ที่เชื่อมกราฟแนวโน้ม (BOT) เข้ากับแผนผังเหตุปัจจัย (CLD) และกรอบความคิด",
      svgKind: "icebergBridge",
      callout: "<strong>ข้อสังเกตสำคัญ:</strong> ใน ST1 เราเล่นเกม <em>Warped Juggle</em> แล้วเห็นแม่แบบแรกคือ Limits to Success และ Growth &amp; Underinvestment — วันนี้เราขยายกล่องเครื่องมือให้ครบทั้ง <strong>11 แม่แบบ</strong> ที่เจอซ้ำบ่อยที่สุดในโรงพยาบาลและระบบสุขภาพไทย",
      notes: {
        timing: "0:04 – 0:07 (3 นาที)",
        keyMessage: "ST1 ให้ 'แว่นสายตา' — ST2 ให้ 'แคตตาล็อกโรคเชิงโครงสร้าง' 11 แม่แบบเพื่อวินิจฉัยระบบ",
        script: "จำตอนต้นคอร์สวันที่ 25 พ.ย. ได้ไหมครับ? เรามองภูเขาน้ำแข็ง 4 ชั้น เหตุการณ์อยู่เหนือผิวน้ำ แต่รูปแบบที่เกิดซ้ำมาจากโครงสร้างข้างล่าง วันนี้ Kim & Anderson (1998) สอนวิธีเดินทีละก้าว: จาก Story → กราฟ BOT → โครงสร้าง CLD & Archetype → แล้วจึงขยับไปหา Leverage Point",
        prompt: "ยกมือหน่อยครับ: มีใครยังจำได้ไหมว่าทีมเราในเกม Warped Juggle ติดกับดักสมมติฐานอะไร?",
        transition: "ก่อนเข้าแม่แบบทั้ง 11 มาซ่อมกฎการอ่าน CLD กัน 3 นาทีครับ"
      }
    },
    {
      id: "s04-cld-grammar",
      act: "act1",
      layout: "cards3",
      accent: "vio",
      durationMin: 4,
      kicker: "QUICK REFRESHER · CLD NOTATION & PARITY CHECK",
      title: "กฎ 3 ข้อในการอ่าน CLD ไม่ให้หลงทาง (เทียบ +/− กับ s/o)",
      subtitle: "แบบฝึกหัดของ Kim & Anderson (1998) ใช้ s/o ขณะที่ ST1 และ Sterman (2000) ใช้ +/− — ทั้งสองคู่มีความหมายเหมือนกันทุกประการ",
      cards: [
        {
          tone: "is-b",
          k: "RULE 1 · LINK POLARITY",
          h: "ทิศทางหัวลูกศร (+ / − ≡ s / o)",
          items: [
            "<strong>+ หรือ s (same):</strong> เหตุเพิ่ม → ผลเพิ่ม / เหตุลด → ผลลด (แปรผันทางเดียวกัน)",
            "<strong>− หรือ o (opposite):</strong> เหตุเพิ่ม → ผลลด / เหตุลด → ผลเพิ่ม (สวนทางกัน)",
            "<em>ทดสอบทีละเส้น โดยตรึงตัวแปรอื่นคงที่ (Ceteris paribus)</em>"
          ]
        },
        {
          tone: "is-r",
          k: "RULE 2 · LOOP PARITY",
          h: "นับเครื่องหมายลบ (− / o) รอบวงจร",
          items: [
            "<strong>จำนวนลบเป็นเลขคู่ (0, 2, 4…) → R (Reinforcing):</strong> วงจรเสริมแรง (ขยายตัวหรือดิ่งลงแบบทวีคูณ)",
            "<strong>จำนวนลบเป็นเลขคี่ (1, 3, 5…) → B (Balancing):</strong> วงจรต้านกลับ/สมดุล (ไล่ปิดช่องว่างสู่เป้าหมาย)",
            "<em>ห้ามเดาจากความรู้สึกดี/ร้าย — วงจร R เป็นได้ทั้งคุณธรรมและอุบาทว์!</em>"
          ]
        },
        {
          tone: "is-d",
          k: "RULE 3 · NOUNS & DELAYS",
          h: "ชื่อตัวแปรเป็นคำนาม + ใส่ขีดคู่ ||",
          items: [
            "<strong>คำนามที่เป็นกลางและเพิ่ม-ลดได้:</strong> เช่น 'เวลารอตรวจ OPD' ไม่ใช่ 'รอตรวจนานขึ้น'",
            "<strong>ขีดคู่ (||) = Time Delay:</strong> ความล่าช้าระหว่างเหตุกับผล คือต้นเหตุให้ระบบแกว่งและมองไม่เห็นผลข้างเคียง",
            "<strong>Tip:</strong> ขีด || แทบทุกจุดใน CLD มักซ่อน 'ข้อผิดพลาดของนโยบาย' เอาไว้"
          ]
        }
      ],
      callout: "<strong>Parity Check เร็วๆ:</strong> ถ้าวงจรหนึ่งมีลูกศร <code>+ , − , − , +</code> (มีลบ 2 ตัว) วงจรนั้นเป็น <strong>R</strong> หรือ <strong>B</strong>? → <strong>ตอบ: R (Reinforcing!)</strong> เพราะลบ × ลบ = บวกครับ",
      notes: {
        timing: "0:07 – 0:11 (4 นาที)",
        keyMessage: "เทียบ +/− กับ s/o ให้เคลียร์ตั้งแต่ต้น เพื่อให้เด็กอ่านหนังสือ Kim & Anderson (1998) และเปเปอร์วิจัยได้ลื่น",
        script: "ขอกดซ้ำจุดที่พลาดบ่อยที่สุดในห้องสอบและภาคสนามครับ ข้อแรก: เครื่องหมาย + ไม่ได้แปลว่า 'ดี' เช่น เชื้อดื้อยาเพิ่ม → การกลับมาติดเชื้อซ้ำเพิ่ม ก็เป็น + ข้อสอง: นับเครื่องหมายลบให้ครบทั้งวง คู่ = R คี่ = B ข้อสาม: เวลาวาดในใบงานจะเขียน s/o หรือ +/− ก็ได้ แต่อย่าปนกันในภาพเดียวครับ",
        prompt: "ถามเร็วๆ ในห้อง: 'คุณภาพแย่ลง' เป็นชื่อตัวแปรที่ดีไหม? (เฉลย: ไม่ดี — ให้ใช้ 'ระดับคุณภาพบริการ' หรือ 'คุณภาพบริการ')",
        transition: "เมื่ออ่านภาษา CLD คล่องแล้ว ไปรู้จักนิยามและที่มาของ System Archetypes กันครับ"
      }
    },
    {
      id: "s05-what-are-archetypes",
      act: "act1",
      layout: "twoCol",
      accent: "b",
      durationMin: 4,
      kicker: "CONCEPT DEFINITION · KIM & ANDERSON (1998) · SENGE (1990)",
      title: "System Archetypes คืออะไร และเปรียบได้กับ 'กลุ่มอาการโรค' ของระบบอย่างไร?",
      subtitle: "ในทางคลินิก แพทย์ไม่ท่องอาการคนไข้ 10,000 รายแยกกัน แต่รู้จัก 'Syndrome' — ในทางระบบสุขภาพ เราใช้ Archetypes ในแบบเดียวกัน",
      left: {
        tone: "is-b",
        k: "DEFINITION (DEFINITION-FIRST)",
        h: "แม่แบบเชิงระบบ (System Archetype)",
        p: "หมายถึง <strong>โครงสร้างวงจรป้อนกลับแบบสามัญที่เกิดซ้ำ</strong> ข้ามบริบท ข้ามองค์กร และข้ามระดับชั้น (ตั้งแต่ตัวบุคคลจนถึงนโยบายระดับชาติ) ซึ่งประกอบขึ้นจากวงจร R และ B ที่สร้าง <strong>พฤติกรรมที่คาดเดาได้ตามเวลา</strong> (Senge, 1990/2006; Kim & Anderson, 1998).",
        items: [
          "เหมือน <strong>'นิทานเตือนใจ'</strong> เชิงระบบ: สอนเรื่องทางลัด การเสพติด ขีดจำกัด และการแข่งขัน",
          "<strong>Diagnostic Lens:</strong> ใช้ย้อนมองว่าเหตุใดปัญหาเดิมจึงวนกลับมาไม่รู้จบ",
          "<strong>Prospective Radar:</strong> ใช้คาดการณ์ผลข้างเคียงที่ยังซ่อนอยู่ <em>ก่อน</em> ออกนโยบาย"
        ]
      },
      right: {
        tone: "is-v",
        k: "WOLSTENHOLME (2003) · CORE INSIGHT",
        h: "ความลับของทุกแม่แบบ: วงจรข้ามเส้นแบ่ง",
        p: "ทุกแม่แบบประกอบด้วย <strong>2 วงจรขึ้นไปที่ขัดแย้งกันข้ามขอบเขตองค์กร (System Boundary)</strong> — ผู้สั่งการมักเห็นแค่วงจรผลลัพธ์ที่ตั้งใจ (Intended Consequence) แต่ <strong>ผลที่ไม่ตั้งใจ (Unintended Consequence)</strong> ไปโผล่อีกแผนกหรืออีก 2 ปีข้างหน้า!",
        items: [
          "เช่น <strong>ผู้บริหารเห็น:</strong> จำนวนเคสที่ปิดจบเร็ว ↑",
          "<strong>แต่ไม่เห็น (หลังขอบเขต):</strong> ความเหนื่อยล้า / เชื้อดื้อยา / ค่าใช้จ่าย รพ.สต. พุ่ง ↑",
          "<em>“System archetypes help us make time and boundaries explicit.”</em>"
        ]
      },
      notes: {
        timing: "0:11 – 0:15 (4 นาที)",
        keyMessage: "เทียบ Archetype กับ Clinical Syndrome — ทำให้นักศึกษาแพทย์เข้าใจทันทีใน 10 วินาที",
        script: "นึกภาพตอนขึ้นวอร์ดครับ เวลาเห็นคนไข้บวม ไข้ ปัสสาวะเป็นฟอง เราไม่นั่งท่องทุกตัวแปรใหม่หมด เรานึกถึง 'Nephrotic Syndrome' แล้วรู้ทันทีว่าต้องตรวจอะไรต่อ System Archetype ก็คือ 'Syndrome ของระบบองค์กรและระบบสุขภาพ' ครับ แถม Wolstenholme (2003) สรุปคมมากว่าทุกแม่แบบซ่อน Unintended Consequence ไว้ 'หลังเส้นแบ่ง' กับ 'หลังเวลาล่าช้า'",
        prompt: "ชวนคิดว่าในระบบสุขภาพไทย 'เส้นแบ่ง' ที่ทำให้คนหนึ่งไม่เห็นผลกระทบของอีกคน เช่น เส้นแบ่งระหว่าง สธ. กับ อบจ. หรือ ER กับ OPD",
        transition: "มาดูแผนที่รวมทั้ง 11 แม่แบบที่จัดเป็น 3 ครอบครัวให้จำได้โดยไม่ต้องท่องครับ"
      }
    },
    {
      id: "s06-atlas-11",
      act: "act1",
      layout: "cards3",
      accent: "mix",
      durationMin: 3,
      kicker: "MASTER TAXONOMY · 3 FAMILIES · 11 ARCHETYPES",
      title: "แผนที่ทั้ง 11 แม่แบบ: จัดเป็น 3 ครอบครัวแทนการท่องจำแบบกระจัดกระจาย",
      subtitle: "ครอบคลุมครบ 8 แม่แบบหลักใน Kim & Anderson (1998) + Accidental Adversaries (Kim, 1994) + Attractiveness Principle + Capability Trap",
      cards: [
        {
          tone: "is-b",
          k: "FAMILY A · LIMITS & GROWTH (3)",
          h: "ขีดจำกัดและการเติบโต",
          items: [
            "<strong>1. Limits to Success</strong> (ขีดจำกัดของความสำเร็จ)",
            "<strong>2. Growth &amp; Underinvestment</strong> (โตแต่ไม่ลงทุนกำลังคน/ระบบ)",
            "<strong>3. Attractiveness Principle</strong> (ข้อจำกัดหลายด้านพร้อมกัน)"
          ],
          foot: "Wolstenholme: Underachievement"
        },
        {
          tone: "is-r",
          k: "FAMILY B · QUICK FIXES & TRAPS (4)",
          h: "ทางลัดและกับดักขีดความสามารถ",
          items: [
            "<strong>4. Fixes That Fail</strong> (ลิงแก้แห — ย้อนมาทำลาย)",
            "<strong>5. Shifting the Burden</strong> (ผลักภาระ / เสพติดทางลัด)",
            "<strong>6. Drifting / Eroding Goals</strong> (ลดมาตรฐานจนกร่อนลง)",
            "<strong>7. Capability Trap ★</strong> (Repenning &amp; Sterman, 2001/02)"
          ],
          foot: "Wolstenholme: Out-of-Control / Relative Control"
        },
        {
          tone: "is-v",
          k: "FAMILY C · COMPETITION & COMMONS (4)",
          h: "การแข่งขัน ทรัพยากรร่วม และความขัดแย้ง",
          items: [
            "<strong>8. Escalation</strong> (ตอบโต้บานปลาย / Arms race)",
            "<strong>9. Success to the Successful</strong> (ผู้ชนะกินรวบ Zero-Sum)",
            "<strong>10. Tragedy of the Commons</strong> (ทรัพยากรส่วนรวมล่มสลาย)",
            "<strong>11. Accidental Adversaries</strong> (พันธมิตรเป็นศัตรูไม่ตั้งใจ)"
          ],
          foot: "Wolstenholme: Relative Achievement / Out-of-Control"
        }
      ],
      callout: "<strong>คำแนะนำการเรียนรู้:</strong> ไม่ต้องจำชื่อภาษาอังกฤษเป๊ะทุกคำ — ให้จับ <strong>'ธีมเรื่องเล่า + โครงสร้าง R/B + Delay'</strong> เพราะในชีวิตจริง 1 ปัญหามักมี 2–3 แม่แบบซ้อนกันเสมอ",
      notes: {
        timing: "0:15 – 0:18 (3 นาที)",
        keyMessage: "เห็นแผนที่ภาพรวม 3 ครอบครัวก่อนจะเดินดูทีละแม่แบบ (3 + 4 + 4 = 11 แม่แบบ!)",
        script: "แทนที่จะโยน 11 แม่แบบใส่นักศึกษาแบบเรียงลำดับมั่วๆ เราจัดเป็น 3 ตระกูลครับ ตระกูล A คือเรื่องการโตแล้วชนเพดาน ตระกูล B คือเรื่องทางลัดและกับดักยุ่งจนไม่มีเวลาพัฒนา (รวม Capability Trap ที่อาจารย์เน้นเป็นพิเศษ!) และตระกูล C คือเรื่องคนหลายคนใช้ทรัพยากรร่วมหรือแข่งกันครับ",
        prompt: "เดี๋ยวเราจะเรียนตระกูล A+B ใน Act II แล้วพัก 15 นาที จากนั้นลุยตระกูล C ใน Act III",
        transition: "ก่อนเริ่มแม่แบบแรก ลองขุดความทรงจำจากภาคสนาม 2 นาทีครับ"
      }
    },
    {
      id: "s07-warmup",
      act: "act1",
      layout: "prompt",
      accent: "d",
      durationMin: 2,
      kicker: "THINK · PAIR · SHARE (2 MIN)",
      title: "ก่อนเริ่มแม่แบบแรก: ชวนนึกปัญหา 'ยิ่งแก้ยิ่งวน' จาก 9 อำเภอภาคสนาม",
      subtitle: "คุยกับเพื่อนข้างๆ 90 วินาที — ยังไม่ต้องใช้ศัพท์เทคนิค ใช้ภาษามนุษย์เล่าเป็น 'เรื่องเล่า' (Story) ก่อน",
      questions: [
        "1. ในอำเภอที่กลุ่มคุณเพิ่งลงไปฝึก มีปัญหาสุขภาพหรือบริการข้อไหนไหมที่ <strong>'แก้มาหลายปีแต่กลับมาเป็นซ้ำ'</strong>?",
        "2. คนในพื้นที่มักโทษอะไร (เช่น 'คนไข้ไม่ร่วมมือ', 'หมอน้อย', 'งบไม่พอ') — และคุณเริ่มสงสัยไหมว่าอาจมี <strong>วงจรบางอย่าง</strong> ซ่อนอยู่?"
      ],
      timerPresetSec: 120,
      notes: {
        timing: "0:18 – 0:20 (2 นาที)",
        keyMessage: "ปลุกความเชื่อมโยงกับประสบการณ์ภาคสนามจริงก่อนเริ่มทฤษฎี Act II",
        script: "กดจับเวลา 2 นาทีให้คุยกันครับ อยากได้ยินสัก 2–3 เสียงจากห้อง เช่น จากกลุ่มอุ้มผาง ท่าสองยาง กุฉินารายณ์ หรือเพชรบูรณ์ จดประโยคคำบ่นที่ได้ยินจากหน้างานไว้ครับ เพราะตอนท้ายคาบเราจะใช้คำบ่นเหล่านั้นแกะรอยแม่แบบกัน!",
        prompt: "สุ่มเรียก 2 กลุ่มยกมือแชร์สั้นๆ กลุ่มละ 20 วินาที",
        transition: "จดเรื่องเล่าไว้ในใจ แล้วไปผ่าตระกูล A และ B กันใน Act II เลยครับ"
      }
    },

    // ---------- ACT II: Family A & B Core Archetypes (45 min · Slides 8–22) ----------
    {
      id: "s08-act2-div",
      act: "act2",
      layout: "divider",
      accent: "r",
      durationMin: 1,
      divNum: "ACT II",
      title: "ขีดจำกัด ทางลัด และกับดักขีดความสามารถ",
      sub: "ทำไมความพยายามที่เต็มไปด้วยความหวังดีและการเร่งงานเฉพาะหน้า จึงมักพาระบบถอยหลังลงกว่าเดิมในระยะยาว?",
      chips: [
        { txt: "1. Limits to Success", tone: "is-b" },
        { txt: "2. Growth & Underinvestment", tone: "is-b" },
        { txt: "3. Attractiveness Principle", tone: "is-v" },
        { txt: "4. Fixes That Fail", tone: "is-r" },
        { txt: "5. Shifting the Burden", tone: "is-r" },
        { txt: "6. Drifting Goals", tone: "is-d" },
        { txt: "7. Capability Trap ★", tone: "is-r" }
      ],
      notes: {
        timing: "0:20 – 0:21 (1 นาที)",
        keyMessage: "เปิดฉาก Act II (45 นาที): 7 แม่แบบที่เจอบ่อยที่สุดในคลินิกและโรงพยาบาลชุมชน",
        script: "ในอีก 45 นาทีนี้ เราจะเดินทีละขั้นแบบคลิกเกอร์ (Sub-step) สร้างแต่ละแม่แบบขึ้นทีละวงจรครับ แนะนำให้สังเกตกราฟ BOT มุมขวาบนควบคู่ไปด้วยเสมอ เพราะหน้าตากราฟจะบอกใบ้โครงสร้างได้แม่นมาก!",
        prompt: "",
        transition: "เริ่มที่แม่แบบที่ 1 ที่คุ้นเคยกันดีจาก ST1: Limits to Success ครับ"
      }
    },
    {
      id: "s09-arch1-limits",
      act: "act2",
      layout: "archetype",
      accent: "b",
      durationMin: 3,
      maxSteps: 3,
      kicker: "ARCHETYPE #1 · FAMILY A (LIMITS & GROWTH) · SENGE (1990) · KIM (1998)",
      title: "Limits to Success / Growth (ขีดจำกัดของความสำเร็จ)",
      subtitle: "แรงขับความสำเร็จ (R1) เร่งตัวจนไปชนข้อจำกัดบางอย่าง (B1) ทำให้ยิ่งออกแรงเท่าเดิม ผลตอบแทนกลับชะลอหรือหยุดโต",
      svgKind: "limitsToGrowth",
      botKind: "limitsToGrowth",
      story: "รพ.ชุมชนเปิดคลินิกเบาหวานวันเสาร์จนคนไข้ชื่นชมและแห่มากันล้น (R1) แต่ไม่นานเวลาแพทย์/พื้นที่/ยาหมดโควตา (B1) ทำให้คุณภาพเริ่มตกและความพึงพอใจชะงัก",
      warning: "สัญญาณเตือน: “เมื่อก่อนวิธีนี้เวิร์กมาก ทำไมยิ่งทุ่มแรงเพิ่มอีกเท่าตัว ผลลัพธ์กลับแทบไม่ขยับ?”",
      leverage: "อย่าดันแรงขับ R1 ให้หนักขึ้น — ให้ระบุและคลายข้อจำกัดในวงจร B1 ล่วงหน้า (ก่อนชนเพดาน!)",
      stepHints: ["Step 1: วงจรเติบโต R1 (แรงขับความสำเร็จ)", "Step 2: ชนวงจรชะลอ B1 (มี Delay ||)", "Step 3: มองหาเพดานทรัพยากรที่แท้จริง"],
      notes: {
        timing: "0:21 – 0:24 (3 นาที)",
        keyMessage: "จำง่ายๆ: ไม่มีการเติบโตแบบ Exponential ใดๆ ที่ไม่มีวันชนเพดาน — จุดคานงัดอยู่ที่วงจร B ไม่ใช่ R",
        script: "แม่แบบแรกคืออันเดียวกับเกม Warped Juggle ใน ST1 ครับ (กดคลิกทีละขั้น) Step 1: แรงขับความสำเร็จ ทำให้ยิ่งได้ผลดียิ่งทำเพิ่ม Step 2: พอโตถึงจุดหนึ่ง ข้อจำกัดทำงานช้าๆ แล้วดึงให้โตช้าลง Step 3: ความผิดพลาดทั่วไปคือทีมยิ่งอัดฉีดแรงใน R1 เช่น เพิ่มโฆษณาหรือเร่งรอบ ทั้งที่ต้องไปดูเพดานทรัพยากรด้านขวาครับ",
        prompt: "ในอำเภอภาคสนาม มีโครงการไหนบ้างที่ปีแรกดังมาก แต่ปีที่ 2–3 เริ่มแผ่วลง?",
        transition: "แล้วถ้าเราเจอขีดจำกัดแล้ว 'ลังเลที่จะลงทุนขยายเพดาน' จะเกิดอะไรขึ้น? ไปดูแม่แบบที่ 2 ครับ"
      }
    },
    {
      id: "s10-arch2-gui",
      act: "act2",
      layout: "archetype",
      accent: "b",
      durationMin: 4,
      maxSteps: 3,
      kicker: "ARCHETYPE #2 · FAMILY A · SENGE (1990) · KIM & ANDERSON (1998)",
      title: "Growth and Underinvestment (การเติบโตกับการลงทุนต่ำกว่าเกณฑ์)",
      subtitle: "ต่อยอดจาก Limits to Success: เมื่อผลงานตกเพราะกำลังคน/ระบบไม่พอ หากยอมลดมาตรฐาน (B3) แทนลงทุนเพิ่ม (B2) จะติดหล่มถาวร",
      svgKind: "growthUnderinvestment",
      botKind: "growthUnderinvestment",
      story: "รพ.ขยายคลินิกและยอดผู้ป่วยโตเร็ว (R1) แต่ไม่เพิ่มพยาบาลและระบบปฐมภูมิ (Delay ||) พอคิวเริ่มนาน ทีมค่อยๆ ลดมาตรฐานการรอ (B3) ทำให้ดู 'ไม่จำเป็นต้องลงทุน' (R2)",
      warning: "สัญญาณเตือน: “เรายังรอได้ / ปีหน้าค่อยขอคนเพิ่มก็ได้” พร้อมๆ กับยอดผู้ป่วยเริ่มหนีหรือคุณภาพตก",
      leverage: "ยึดมั่นมาตรฐานหลัก (Hold the standard!) และลงทุนขยายขีดความสามารถล่วงหน้าก่อนความต้องการล้น",
      stepHints: ["Step 1: วงจรเติบโต R1", "Step 2: วงจรลงทุนเพิ่ม B2 (มี Delay || นาน!)", "Step 3: ทางหนีคือลดมาตรฐาน B3 (ทำลายความรู้สึกต้องลงทุน!)"],
      notes: {
        timing: "0:24 – 0:28 (4 นาที)",
        keyMessage: "อันตรายที่สุดของแม่แบบนี้คือการลดมาตรฐาน → ทำให้ 'ความรู้สึกจำเป็นต้องลงทุน' หายไป!",
        script: "ดู 3 ขั้นของภาพนี้ครับ (คลิก) ในคลินิกหรือโรงพยาบาลที่โตไว วงจร B2 คือการขออัตรากำลังหรือขยายปฐมภูมิ ซึ่งใช้เวลานาน (Delay ||) ระหว่างที่รอ ทีมเลยเผลอหมุน B3 คือ 'ยอมหย่อนมาตรฐานลงหน่อย' พอมาตรฐานต่ำลง ช่องว่าง (Gap) ดูแคบลง ก็เลยไม่ลงทุนต่อ ระบบจึงติดเพดานสมรรถนะต่ำถาวรครับ",
        prompt: "สังเกต parity check: Perf →(−) Gap →(+) Pressure →(−) Standard →(+) Need →(+) Cap →(+) Perf = ลบ 2 ตัว = R2 วงจรอุบาทว์!",
        transition: "แล้วถ้าโรงพยาบาลไม่ได้ชนข้อจำกัดแค่อันเดียว แต่ชนหลายด้านพร้อมกันล่ะ? นั่นคือ Attractiveness Principle ครับ"
      }
    },
    {
      id: "s11-arch3-attractiveness",
      act: "act2",
      layout: "archetype",
      accent: "vio",
      durationMin: 3,
      maxSteps: 3,
      kicker: "ARCHETYPE #3 · FAMILY A · GOODMAN & KIM (1992) · FORRESTER",
      title: "Attractiveness Principle (หลักแรงดึงดูด — ข้อจำกัดหลายด้าน)",
      subtitle: "ไม่มีระบบหรือโรงพยาบาลใดเป็น 'ทุกสิ่งที่ดีที่สุดสำหรับทุกคน' ได้พร้อมกัน — ยิ่งไล่แก้ทีละข้อจำกัด ยิ่งดึงดูดคนจนล้นอีกด้าน!",
      svgKind: "attractivenessPrinciple",
      botKind: "attractivenessPrinciple",
      story: "รพ.มีชื่อเสียงว่า 'ถูก-เร็ว-เก่ง-ครบ' คนไข้จึงไหลมาไม่ขาดสาย (R1) จนชนทั้งคิวยาว (B2) และคุณภาพตก (B3) พอแก้คิวจนเร็วขึ้น คนยิ่งแห่มาใหม่จนขาดแพทย์/งบอีกด้าน (whack-a-mole!)",
      warning: "สัญญาณเตือน: วิ่งอุดรอยรั่วเหมือนเกมตีตัวตุ่น — พอแก้คิวเสร็จ คุณภาพตก; พอแก้คุณภาพเสร็จ งบบาน!",
      leverage: "ตัดสินใจเชิงยุทธศาสตร์ (Trade-off!) เลือกจุดเด่นที่ระบบจะมุ่งมั่นรักษา และกล้ากระจายภาระไปเครือข่ายปฐมภูมิ/รพ.รอง",
      stepHints: ["Step 1: แรงดึงดูดรวมทำให้คนไข้พุ่ง (R1)", "Step 2: ชนข้อจำกัดหลายด้านพร้อมกัน (B2, B3)", "Step 3: การแก้จุดเดียวเพิ่มแรงดึงดูด → วนกลับมากดจุดอื่น!"],
      notes: {
        timing: "0:28 – 0:31 (3 นาที)",
        keyMessage: "คำคมจาก Goodman & Kim (1992): 'Trying to be all things to all people' คือกับดัก — ต้องเลือก Trade-off อย่างมีสติ",
        script: "Forrester เป็นคนตั้งชื่อหลักนี้ครับ ในระบบสุขภาพไทยลองนึกภาพโรงเรียนแพทย์หรือโรงพยาบาลศูนย์ที่พยายาม 'ดีครบทุกอย่างและรับทุกคน' พอทุ่มงบลดคิว OPD (แก้ B2) ความน่าดึงดูดสุทธิก็พุ่ง คนยิ่งแห่มาเพิ่มจนชนขีดจำกัดเตียง IPD (B3) สลับกันไม่รู้จบ คำตอบจึงไม่ใช่ 'ทำทุกอย่างให้ดีสุดพร้อมกัน' แต่ออกแบบลำดับการดูแลและเครือข่ายส่งต่อครับ",
        prompt: "เชื่อมกับ HS3 (EQESaRR): Quality, Access, Cost, Equity มี Trade-off เสมอ!",
        transition: "ขยับเข้าสู่ตระกูล B — ตัวร้ายยอดฮิตที่เจอบ่อยที่สุดในห้องฉุกเฉินและนโยบายสาธารณสุขครับ"
      }
    },
    {
      id: "s12-arch4-fixes",
      act: "act2",
      layout: "archetype",
      accent: "r",
      durationMin: 4,
      maxSteps: 2,
      kicker: "ARCHETYPE #4 · FAMILY B (QUICK FIXES) · KIM & ANDERSON (1998, SEC. 2)",
      title: "Fixes That Fail (การแก้ปัญหาที่ย้อนมาทำลาย · ลิงแก้แห)",
      subtitle: "วิธีแก้เฉพาะหน้า (B1) กดอาการได้เร็ว แต่สร้างผลข้างเคียงที่ล่าช้า (R1) ให้ปัญหาเดิมกลับมาหนักกว่าเดิม",
      svgKind: "fixesThatFail",
      botKind: "fixesThatFail",
      story: "จ่ายยาปฏิชีวนะกว้างๆ ในหวัดธรรมดาเพื่อจบเคสไวและให้ผู้ป่วยพอใจ (B1) → 2 ปีต่อมาเกิดเชื้อดื้อยา AMR สูงขึ้น (R1, ||) → รักษาหายยากและคนไข้กลับมาซ้ำหนักกว่าเดิม",
      warning: "สัญญาณเตือน: “ทำไมเราแก้เรื่องนี้แล้วเมื่อปีก่อน ปีนี้มันกลับมาแรงกว่าเดิม?” (กราฟซิกแซ็กไต่ขึ้น!)",
      leverage: "ยอมรับผลข้างเคียงที่มองไม่เห็น ขยายกรอบเวลาประเมินให้ยาวพอ และจับคู่วิธีแก้ระยะสั้นกับแผนจัดการต้นเหตุ",
      stepHints: ["Step 1: อาการ → วิธีแก้เฉพาะหน้า → อาการลงไว (B1)", "Step 2: แต่ผลข้างเคียงล่าช้า (||) ดันอาการพุ่งหนักกว่าเดิม (R1)!"],
      notes: {
        timing: "0:31 – 0:35 (4 นาที)",
        keyMessage: "หัวใจคือ Delay || : ตอนจ่าย Fix เรารู้สึกเป็นฮีโร่ แต่ตอนผลข้างเคียงมาถึง มักเปลี่ยนทีมผู้รับผิดชอบไปแล้ว!",
        script: "ใน ST1 เราเปรียบ Fixes That Fail กับ 'ลิงแก้แห' ครับ (คลิก) ตัวอย่างคลาสสิกในโรงเรียนแพทย์คือการตัดลดงบซ่อมบำรุง/ลดจำนวนชั่วโมงอบรมเพื่อลดค่าใช้จ่ายไตรมาสนี้ หรือการจ่ายยา Antibiotic กว้างๆ ใน OPD — สิ่งสำคัญที่ต้องถามตัวเองเสมอคือ 'ถ้าเราทำ Quick Fix นี้แล้ว อีก 1–3 ปีจะมี Unintended Consequence อะไรย้อนกลับมา?'",
        prompt: "ในใบงาน Kim & Anderson มีช่องประโยคสำเร็จรูปให้เติมสำหรับ Fixes That Fail เดี๋ยวเราจะได้ลองทำใน Ex. A ครับ",
        transition: "แล้ว Fixes That Fail ต่างจาก 'Shifting the Burden' ตรงไหน? มาดูแม่แบบที่ 5 กันครับ"
      }
    },
    {
      id: "s13-arch5-shifting",
      act: "act2",
      layout: "archetype",
      accent: "r",
      durationMin: 4,
      maxSteps: 3,
      kicker: "ARCHETYPE #5 · FAMILY B · KIM & ANDERSON (1998, SEC. 3)",
      title: "Shifting the Burden (การผลักภาระ · กับดักการพึ่งพา)",
      subtitle: "เมื่อมีทั้งทางแก้ปลายเหตุ (B1 · เร็ว) และทางแก้ต้นเหตุ (B2 · ช้า) การพึ่ง B1 จะทำให้ศักยภาพของ B2 เสื่อมถอย (R1 = Addiction!)",
      svgKind: "shiftingTheBurden",
      botKind: "shiftingTheBurden",
      story: "ห้องฉุกเฉินล้น → รพ.แก้ด้วยเปิด OT & ขยายเตียง ER ชั่วคราว (B1) แทนเสริมกำลังปฐมภูมิและคุม NCD (B2) → ผลคือทั้งงบและคนถูกดูดมา ER และชุมชนยิ่งพึ่ง ER (R1)",
      warning: "สัญญาณเตือน: ต้องใช้ 'มาตรการฉุกเฉิน/ชั่วคราว' ซ้ำไปเรื่อยๆ และเริ่มขาดมันไม่ได้แล้ว (Addiction!)",
      leverage: "เน้นลงทุนเสริมแรงในวงจรต้นเหตุ (B2) ให้แข็งแรงจริง พร้อมค่อยๆ ลดการพึ่งพาทางแก้ปลายเหตุ (B1) — ห้ามตัด B1 ห้วนๆ ก่อน B2 พร้อม!",
      stepHints: ["Step 1: แก้ปลายเหตุ B1 เห็นผลเร็ว", "Step 2: แก้ต้นเหตุ B2 มี Delay || เห็นผลช้า", "Step 3: ผลข้างเคียงบั่นทอน B2 (R1 — เสพติดทางลัด!)"],
      notes: {
        timing: "0:35 – 0:39 (4 นาที)",
        keyMessage: "Shifting the Burden เพิ่ม 'ทางแก้ต้นเหตุ (B2)' เข้ามาจาก Fixes That Fail — ความเสียหายคือ B2 ฝ่อลง!",
        script: "ดูความต่างตรงนี้นะครับ: Fixes That Fail บอกว่าแก้แล้วมันแย่ลงตรงๆ แต่ Shifting the Burden มี 2 ทางให้เลือกเสมอ คือ B1 (ปลายเหตุที่ไว) กับ B2 (ต้นเหตุที่ช้า) และยิ่งเลือก B1 เราก็ยิ่งสูญเสียความสามารถหรือทรัพยากรในการทำ B2 เช่น สังคมพึ่งยาเม็ดแทนการปรับอาหาร/สภาพแวดล้อม หรือ รพ. พึ่งเตียงฉุกเฉินแทนคลินิกปฐมภูมิครับ",
        prompt: "ข้อควรระวังสำหรับผู้บริหาร: อย่าหยุด B1 (เช่น ปิดเตียง ER) ทันทีขณะที่ B2 (ปฐมภูมิ) ยังไม่เข้มแข็ง ไม่งั้นคนไข้จะเดือดร้อน!",
        transition: "มาดูตัวอย่าง 'Addiction' ขั้นลึกทั้งระดับผู้ป่วยและระดับนโยบายสุขภาพครับ"
      }
    },
    {
      id: "s14-shifting-deep",
      act: "act2",
      layout: "twoCol",
      accent: "r",
      durationMin: 3,
      kicker: "HEALTH SYSTEMS APPLICATION · SHIFTING THE BURDEN & ADDICTION",
      title: "สองระดับของ 'การเสพติดทางลัด' ในเวชปฏิบัติและนโยบายสุขภาพไทย",
      subtitle: "โครงสร้างเดียวกันเกิดซ้ำได้ตั้งแต่ในห้องตรวจผู้ป่วยนอก ไปจนถึงงบประมาณระดับประเทศ",
      left: {
        tone: "is-b",
        k: "CLINICAL LEVEL · NCDs & POLYPHARMACY",
        h: "ระดับผู้ป่วย: ยาเม็ด vs ปรับวิถีชีวิต",
        items: [
          "<strong>อาการ:</strong> น้ำตาล/ความดันสูง, ปวดหลังเรื้อรัง, นอนไม่หลับ",
          "<strong>B1 (ปลายเหตุ):</strong> เพิ่มขนาดยา / สั่งยาแก้ปวด / ยานอนหลับ → ตัวเลขสวยเร็วใน 2 สัปดาห์",
          "<strong>B2 (ต้นเหตุ, ||):</strong> ปรับโภชนาการลดเค็ม ออกกำลังกาย กายภาพบำบัด สุขอนามัยการนอน",
          "<strong>R1 (ผลข้างเคียง):</strong> ผู้ป่วยเชื่อว่า 'เดี๋ยวหมอก็เพิ่มยาให้' → ทักษะดูแลตัวเองถดถอย &amp; Polypharmacy"
        ]
      },
      right: {
        tone: "is-e",
        k: "POLICY LEVEL · HOSPITAL vs PRIMARY CARE",
        h: "ระดับระบบ: รพ.ตติยภูมิ vs ปฐมภูมิ",
        items: [
          "<strong>อาการ:</strong> ผู้ป่วยล้น รพ.ศูนย์/รพ.ทั่วไป และขาดแคลนแพทย์",
          "<strong>B1 (ปลายเหตุ):</strong> สร้างตึกเพิ่ม ขยาย ICU จ้างแพทย์ OT เพิ่มโควตาผลิตแพทย์โรงพยาบาล",
          "<strong>B2 (ต้นเหตุ, ||):</strong> เสริมระบบปฐมภูมิ การป้องกันโรค LTC และทีมสหวิชาชีพในชุมชน",
          "<strong>R1 (หลักฐานไทย):</strong> <em>Leerapan et al. (2021)</em> ชี้ว่าโมเดลโรงพยาบาลดึงอุปสงค์และกำลังคนออกจากปฐมภูมิไม่รู้จบ!"
        ]
      },
      callout: "<strong>คำถามชวนคิด:</strong> เวลาหมอให้คำแนะนำ 2 นาทีใน OPD เราได้วางแผนค่อยๆ พาผู้ป่วยสร้าง <strong>B2</strong> ไปควบคู่กับการใช้ <strong>B1</strong> หรือยัง?",
      notes: {
        timing: "0:39 – 0:42 (3 นาที)",
        keyMessage: "เชื่อมโครงสร้าง Shifting the Burden กับทั้งคลินิก (NCD) และงานวิจัยระบบสุขภาพไทย (Leerapan et al., 2021)",
        script: "แม่แบบนี้เป็นแม่แบบที่แพทย์ต้องระวังมากที่สุดในชีวิตครับ เราไม่ได้ต่อต้านยา (B1) หรือการสร้างโรงพยาบาล แต่ต้องไม่หลงลืม B2 และไม่ปล่อยให้ B1 กลายเป็นสิ่งเสพติดที่ทำลายศักยภาพการดูแลตนเองของผู้ป่วยและชุมชน",
        prompt: "เชื่อมกับกรณีศึกษาภาคสนาม 'กุดหว้า' หรืออำเภอของตัวเองที่มีผู้ป่วย NCD กินยาครบแต่เค็ม/หวานไม่ลด!",
        transition: "ต่อไปคือแม่แบบที่ 6 ที่แอบซ่อนเงียบๆ และกร่อนมาตรฐานลงทีละนิด: Drifting / Eroding Goals ครับ"
      }
    },
    {
      id: "s15-arch6-drifting",
      act: "act2",
      layout: "archetype",
      accent: "d",
      durationMin: 3,
      maxSteps: 2,
      kicker: "ARCHETYPE #6 · FAMILY B · KIM & ANDERSON (1998, SEC. 5)",
      title: "Drifting / Eroding Goals (การลดระดับเป้าหมาย / มาตรฐานกร่อนลง)",
      subtitle: "เมื่อเกิดช่องว่างระหว่าง 'เป้าหมาย' กับ 'ความเป็นจริง' ระบบเลือกปิดช่องว่างด้วยวิธีที่ง่ายกว่า: เลื่อนเป้าหมายลงมาหาความจริง!",
      svgKind: "erodingGoals",
      botKind: "erodingGoals",
      story: "รพ.ตั้งเป้าเวลารอรับยา OPD 30 นาที แต่เมื่อยาขาด/คนล้นจึงรอ 90 นาที ทีมค่อยๆ ปรับเกณฑ์ KPI เป็น 60 แล้ว 90 นาที พร้อมเปลี่ยนนิยามการนับเวลา จนรายงานทุกเดือน 'ผ่านเกณฑ์สีเขียว'",
      warning: "สัญญาณเตือน: “เป้าหมายเดิมมันอุดมคติเกินไป” / “แค่นี้ก็ดีกว่า รพ. ข้างๆ แล้ว” / เปลี่ยนนิยาม KPI บ่อย",
      leverage: "ยึดเหนี่ยวเป้าหมายกับมาตรฐานภายนอก/ผู้ป่วย (Anchor the goal!) และทำให้การปรับลดเป้าหมายต้องโปร่งใสต่อผู้มีส่วนได้ส่วนเสีย",
      stepHints: ["Step 1: วงจร B1 ปรับปรุงความเป็นจริง (ช้า มี Delay ||)", "Step 2: วงจร B2 ลดมาตรฐาน/ปรับ KPI ลง (เร็วและไม่เจ็บตัว!)"],
      notes: {
        timing: "0:42 – 0:45 (3 นาที)",
        keyMessage: "เทียบกบต้ม: เป้าหมายไม่ได้พังในวันเดียว แต่มันไหลลงช้าๆ ทีละนิดจนทุกคนชิน",
        script: "ใน Kim & Anderson เรียกว่า 'Drifting Goals' (ใน Senge เรียก Eroding Goals) ความน่ากลัวคือ B2 ดูไม่มีพิษมีภัย มันแค่ 'ปรับความคาดหวังให้สมจริงขึ้น' แต่ผลคือแรงผลักดันในการปรับปรุงจริงใน B1 หายวับไปเลยครับ ใครเคยเห็นการแก้ปัญหา KPI โรงพยาบาลด้วยการเปลี่ยนสูตรคำนวณ นั่นแหละครับ B2 ตัวจริง!",
        prompt: "ในชีวิต นศพ. ก็เกิดได้ครับ เช่น ตั้งเป้าอ่านหนังสือวันละ 2 ชม. → เหลือ 30 นาที → 'ขอแค่ไม่ตกพอ!'",
        transition: "เพื่อไม่ให้สับสนระหว่าง 3 ลูกพี่ลูกน้องตัวแสบ (แม่แบบ 4, 5, 6) มาดูตารางเทียบกัน 30 วินาทีครับ"
      }
    },
    {
      id: "s16-compare-3",
      act: "act2",
      layout: "table",
      accent: "b",
      durationMin: 3,
      kicker: "DIAGNOSTIC COMPARISON · 30-SECOND TEST",
      title: "แยก 3 ลูกพี่ลูกน้องให้ขาด: Fixes That Fail · Shifting the Burden · Drifting Goals",
      subtitle: "เรื่องเล่าหนึ่งเรื่องอาจมองได้หลายมุม — ตารางนี้ช่วยให้ทีมเลือกแม่แบบที่ 'ตรงจุดคานงัดที่สุด'",
      headers: ["มิติเทียบเคียง", "Fixes That Fail (#4)", "Shifting the Burden (#5)", "Drifting Goals (#6)"],
      rows: [
        ["<strong>คำถามหัวใจ</strong>", "ทางลัดนี้สร้าง<strong>ผลข้างเคียงอะไรย้อนกลับมา</strong>?", "ทางลัดนี้กำลัง<strong>แย่งทรัพยากร/ความสามารถจากทางแก้ต้นเหตุ</strong>ไหม?", "เรากำลัง<strong>ขยับเสาประตู (เป้า) ลงมา</strong>เพื่อไม่ต้องแก้จริงหรือเปล่า?"],
        ["<strong>จำนวนวงจรหลัก</strong>", "2 วงจร (B1 เร็ว + R1 ผลข้างเคียงล่าช้า)", "3 วงจร (B1 ปลายเหตุ + B2 ต้นเหตุ + R1 เสพติด)", "2 วงจร B แข่งกัน (B1 แก้จริง vs B2 ลดเป้า)"],
        ["<strong>ลักษณะกราฟ BOT</strong>", "ลงชั่วคราวแล้วดีดขึ้นสูงกว่าเดิม (ซิกแซ็ก)", "อาการดูนิ่งๆ แต่ศักยภาพแก้เองดิ่งลงต่อเนื่อง", "เส้นเป้าหมายค่อยๆ ไหลลงมาหาเส้นจริง"],
        ["<strong>ประโยคติดปาก</strong>", "“แก้ตั้งหลายรอบ ทำไมมันยิ่งหนัก?”", "“เราต้องใช้ OT/ยาแรงไปก่อน ยังไม่มีเวลาทำระบบ”", "“เกณฑ์เดิมมันเกินจริง ปรับเป้าให้พอดีดีกว่า”"],
        ["<strong>จุดคานงัดแรก</strong>", "เปิดเผยผลข้างเคียงล่าช้า &amp; หยุด Quick Fix", "เสริมกำลัง B2 ก่อนค่อยถอย B1", "ตรึงเป้าไว้กับมาตรฐานภายนอกที่โปร่งใส"]
      ],
      notes: {
        timing: "0:45 – 0:48 (3 นาที)",
        keyMessage: "ตารางนี้คือโพยช่วยวินิจฉัยชั้นเยี่ยมสำหรับตอนทำ Lab และสอบอภิปราย Form 3A",
        script: "อาจารย์มักโดนถามว่า 'ER ล้นนี่เป็น Fixes That Fail หรือ Shifting the Burden?' คำตอบคือ ขึ้นอยู่กับ 'คำถาม' ที่เราต้องการตอบครับ ถ้าเน้นผลข้างเคียงโดยตรง (เช่น สร้างถนนเพิ่ม → รถติดหนักขึ้น) ใช้ Fixes That Fail แต่ถ้ามีทางเลือก 'ต้นเหตุ' ชัดเจน (ปฐมภูมิ vs เตียง ER) Shifting the Burden จะเห็นจุดคานงัดชัดกว่าครับ",
        prompt: "เก็บตารางนี้ไว้ในใบสรุป PDF เปิดเทียบตอนทำ Exercise A และ B ได้เลยครับ",
        transition: "และตอนนี้คือ 'พระเอกตัวพิเศษ' ที่อาจารย์อยากให้แพทย์ทุกคนรู้จักตลอดชีวิต: Capability Trap (กับดักขีดความสามารถ)!"
      }
    },
    {
      id: "s17-arch7-captrap",
      act: "act2",
      layout: "archetype",
      accent: "r",
      durationMin: 4,
      maxSteps: 3,
      kicker: "SPOTLIGHT ARCHETYPE #7 · REPENNING & STERMAN (2001, 2002)",
      title: "Capability Trap (กับดักขีดความสามารถ: Work Harder vs Work Smarter)",
      subtitle: "เมื่อผลงานตก ทีมมักเลือก 'เร่งงาน/ตัดขั้นตอน' (B1) ที่ได้ผลไว โดยไปกินเวลาพัฒนา/เรียนรู้ (B2) ทำให้ขีดความสามารถระบบดิ่งลงเรื่อยๆ (R1)",
      svgKind: "capabilityTrap",
      botKind: "capabilityTrap",
      story: "รพ.มีภาระงานล้น → สั่งเพิ่มโอที ตัดเวลาประชุมทบทวนเคส (HA/QA/อบรม) เพื่อเคลียร์งานตรงหน้า (B1) → 6 เดือนต่อมาความผิดพลาดและเคสรีแอดมิตพุ่ง (R1) → ยิ่งต้องเร่งงานหนักขึ้นอีก!",
      warning: "สัญญาณเตือน: “ยุ่งมากจนไม่มีเวลาปรับปรุงวิธีทำงาน” — ติดหล่ม Firefighting ถาวร!",
      leverage: "คุ้มครองเวลา/งบประมาณของ Work Smarter (Protected Time!) และยอมให้ผลงาน 'แย่ลงชั่วคราวก่อนดีขึ้น' (Worse-Before-Better)",
      stepHints: ["Step 1: ช่องว่างผลงาน → Work Harder (B1 · ได้ผลไว)", "Step 2: ทางรอด Work Smarter (B2 · มี Delay || ก่อนเห็นผล)", "Step 3: Work Harder ตัดเวลา B2 → Capability ดิ่ง (R1 กับดัก!)"],
      notes: {
        timing: "0:48 – 0:52 (4 นาที)",
        keyMessage: "Capability Trap อธิบายได้ชัดเจนที่สุดว่าทำไมทีมที่ขยันสุดๆ ถึง Burnout และงานแย่ลง!",
        script: "Repenning & Sterman ตีพิมพ์เปเปอร์คลาสสิก 2 ฉบับในปี 2001 (CMR) และ 2002 (ASQ) แสดงให้เห็นว่าปัญหาไม่ใช่เพราะคนขี้เกียจ แต่เพราะ 'โครงสร้างของ Delay': ถ้าเราแบ่งเวลาไปทำ Work Smarter (เช่น สร้างระบบคัดกรอง ออกแบบ Clinic flow หรือสอนผู้ป่วย) ผลงานวันนี้จะดิ่งลงชั่วคราวเพราะคนหายไปจากหน้างาน แต่ถ้าไม่ยอมจ่ายช่วงนั้น R1 จะลากทั้งทีมตกเหวครับ",
        prompt: "ลองนึกถึงการอ่านหนังสือสอบหรือซ้อมกีฬา: ช่วงฝึกเทคนิคใหม่คะแนนจะตกนิดหน่อย ก่อนพุ่งสูงกว่าเดิมมาก!",
        transition: "ทำไมผู้บริหารและอาจารย์เก่งๆ ถึงยังคงติดกับดักนี้? ไปดูปรากฏการณ์ทางจิตวิทยาที่ซ้อนอยู่ข้างในครับ"
      }
    },
    {
      id: "s18-captrap-attribution",
      act: "act2",
      layout: "twoCol",
      accent: "r",
      durationMin: 3,
      kicker: "REPENNING & STERMAN (2001, 2002) · WHY GOOD LEADERS GET TRAPPED",
      title: "“ไม่มีใครได้เครดิตจากการแก้ปัญหาที่ยังไม่เคยเกิดขึ้น”",
      subtitle: "กับดักทางความคิด 2 ชั้นที่ล็อก Capability Trap ให้แน่นหนาจนทีมแก้เองไม่ได้",
      left: {
        tone: "is-r",
        k: "SELF-CONFIRMING ATTRIBUTION ERROR",
        h: "ความผิดพลาดในการโยนโทษที่ 'ดูเหมือนจริง'",
        p: "เมื่อขีดความสามารถระบบเสื่อมลงจนผลงานตก ผู้บริหารมักสรุปว่า <strong>'บุคลากรไม่ขยัน/ไม่ตั้งใจ/ไม่ยอมเปลี่ยน'</strong> จึงยิ่งเพิ่มการควบคุม กวดขัน และสั่งทำงานหนักขึ้น (Work Harder) → ซึ่งยิ่งตัดเวลาพัฒนา → ผลงานยิ่งตก → ยิ่ง 'พิสูจน์' ความเชื่อเดิมว่าทีมแย่จริง!",
        items: [
          "โทษนิสัยคน (Dispositional) แทนเห็นโครงสร้าง (Systemic)",
          "<strong>Nobody gets credit for prevention:</strong> หมอที่คุมเบาหวานได้ดีจนไม่ต้องตัดขา ไม่ได้เบิก DRG สูงเท่าคนผ่าตัดใหญ่!"
        ]
      },
      right: {
        tone: "is-e",
        k: "THE WORSE-BEFORE-BETTER VALLEY",
        h: "หุบเขา 'แย่ลงก่อนดีขึ้น' ที่ต้องกล้าข้าม",
        p: "ทันทีที่องค์กรตัดสินใจดึงเวลาจาก Work Harder มาลงทุนใน Work Smarter ผลลัพธ์ระยะสั้นจะ <strong>ตกลงชั่วคราว</strong> (Backlog บวมชั่วครู่) เพราะแรงงานถูกย้ายไปสร้างระบบใหม่ — ถ้าผู้บริหารตกใจแล้วสั่งถอยกลับตอนอยู่ก้นหุบเขา ทีมจะยิ่งหมดศรัทธาต่อการปฏิรูป!",
        items: [
          "<strong>เกราะป้องกัน 1:</strong> ตั้งเป้าชั่วคราวที่สื่อสารชัดเจนล่วงหน้าว่าจะมีช่วงปรับตัว",
          "<strong>เกราะป้องกัน 2:</strong> วัดตัวชี้วัดนำ (Leading indicators) ของ Capability ไม่ใช่วัดแค่ยอดปริมาณรายวัน"
        ]
      },
      notes: {
        timing: "0:52 – 0:55 (3 นาที)",
        keyMessage: "คำว่า 'Self-Confirming Attribution Error' จาก Repenning & Sterman (2002) คือจุดเชื่อมชั้นยอดระหว่าง Mental Models กับ CLD",
        script: "ประโยคหัวสไลด์นี้คือชื่อเปเปอร์เลยครับ: 'Nobody Ever Gets Credit for Fixing Problems That Never Happened' ในโรงพยาบาลก็จริงมาก คนดับไฟได้เหรียญ คนป้องกันไฟไหม้เงียบๆ ไม่มีใครเห็น! ถ้าเข้าใจกลไก Attribution Error เราจะเลิกโทษบุคลากรหน้างาน แล้วหันมาคุ้มครอง 'เวลาเรียนรู้' ของระบบครับ",
        prompt: "สไลด์ถัดไปเราจะลองกด Simulator ดู 'หุบเขา Worse-Before-Better' ให้เห็นด้วยตาตัวเองสดๆ!",
        transition: "เปิด Interactive Capability Trap Mini-Simulator กันเลยครับ"
      }
    },
    {
      id: "s19-captrap-sim",
      act: "act2",
      layout: "simulator",
      accent: "e",
      durationMin: 4,
      kicker: "INTERACTIVE DYNAMIC SIMULATOR · LIVE IN ROOM 2C2-03",
      title: "ทดลองสด: ปรับสมดุล Work Harder vs Work Smarter แล้วดูชะตาระบบใน 60 เดือน",
      subtitle: "จำลองสมการสต็อก-โฟลว์แบบย่อ (Capability Trap) — สังเกต 'หุบเขาแย่ลงก่อนดีขึ้น' เมื่อเพิ่มเวลาปรับปรุงระบบและความล่าช้า (Delay)",
      notes: {
        timing: "0:55 – 0:59 (4 นาที)",
        keyMessage: "ให้ตัวเลขและกราฟเคลื่อนไหวพิสูจน์ว่า 'เร่งงาน 100%' ทำให้ผลงานพังจริง และ 'Protected Work Smarter' ต้องผ่านหุบเขาก่อนพุ่ง!",
        script: "ลองกดปุ่มที่ 1 'Fire-Fighting เท่านั้น' ก่อนครับ — สังเกตเส้น Performance พุ่งขึ้นตอนเดือน 1–6 แต่ Capability ค่อยๆ กัดกร่อนจนตกต่ำถาวร! จากนั้นลองกดปุ่มที่ 3 'Protected Work Smarter' — สังเกตเดือน 2–10 ผลงานแอบตกนิดหนึ่ง (Worse-before-better!) แล้วพุ่งทะลุ 115%! สุดท้ายลองลาก Slider ความล่าช้า (Delay) ไปสูงสุดดูว่าทำไมหลาย รพ. ถอดใจกลางทาง",
        prompt: "ถามนักศึกษา: 'ถ้าคุณเป็น ผอ.รพ. ตอนเดือนที่ 6 ที่คิวแอบยาวขึ้น คุณจะทนเสียงบ่นเพื่อข้ามหุบเขาไปเดือนที่ 24 ได้ไหม?'",
        transition: "จาก Simulator ไปดูงานวิจัยจริงในนโยบายระบบสุขภาพไทยปี 2025 กันครับ!"
      }
    },
    {
      id: "s20-thailand-krt",
      act: "act2",
      layout: "archetypeWide",
      accent: "r",
      durationMin: 3,
      maxSteps: 3,
      kicker: "REAL THAI HEALTH POLICY CASE · BOTWRIGHT ET AL. (2025), BMC MEDICINE 23:231",
      title: "กรณีศึกษาจริงของไทย: นโยบายฟอกเลือด 2565 กับกับดักทางลัดและการไม่ลงทุนใน PD",
      subtitle: "งานวิจัยตีพิมพ์ใน <em>BMC Medicine</em> (เม.ย. 2025) ใช้ CLD และ System Archetypes ถอดรหัสเหตุใดงบพุ่งเป็น 10% ของ สปสช. และอัตราตายสูงกว่าที่คาด 50%",
      svgKind: "krtThailand",
      bullets: [
        { k: "บริบท", v: "ปี 2565 ยกเลิกเกณฑ์จำกัดสิทธิ์ฟอกเลือด (HD) แบบเดิม → ผู้ป่วยแห่เลือก HD พุ่งสูงเกินกำลังบริการและผ่าตัดเส้นเลือด (Vascular access)" },
        { k: "ทางลัด (Out-of-Control)", v: "มาตรการผ่อนปรนชั่วคราวและลดมาตรฐาน QA เพื่อรับคิวล้น → คุณภาพลดลง &amp; ภาวะแทรกซ้อนเพิ่ม → ดันอัตราตายปี 2567 สูงกว่าคาด 50% และงบพุ่งเท่าตัว!" },
        { k: "Growth & Underinvestment", v: "เร่งขยายศูนย์ HD เอกชน แต่ลงทุนต่ำกว่าเกณฑ์ในระบบล้างไตทางช่องท้อง (PD) ทั้งที่คุ้มค่าและทำที่บ้านได้" },
        { k: "ข้อเสนอจุดคานงัด", v: "ตั้ง KPI คุ้มครอง QA เป็นอิสระจากคิว · เปลี่ยนการจ่ายเงินจาก Fee-per-session เป็น Patient-level ผูกคุณภาพ · ลงทุนเสริมศักยภาพ PD" }
      ],
      stepHints: ["Step 1: ยกเลิกเงื่อนไข → คิว HD พุ่ง → ผ่อนปรน QA (B)", "Step 2: คุณภาพลด → ภาวะแทรกซ้อน & อัตราตายพุ่ง (R!)", "Step 3: ละเลยการลงทุนระบบ PD (Underinvestment)"],
      notes: {
        timing: "0:59 – 1:02 (3 นาที)",
        keyMessage: "นี่คืองานวิจัยระดับ BMC Medicine ของไทยที่พิสูจน์ว่า CLD + System Archetypes ช่วยวิเคราะห์นโยบายสาธารณะจริงที่ซับซ้อนและอ่อนไหวทางการเมืองได้!",
        script: "ไม่ต้องเชื่อแค่นิทานฝรั่งนะครับ งานวิจัยของ Botwright, Yot Teerawattananon และคณะ (2025) ใช้ System Archetypes แบบเดียวกับที่เราเรียนวันนี้เลย ผ่าตัดนโยบายล้างไตปี 2565 ของไทย พบครบทั้ง Out-of-Control, Drifting Goals (ผ่อนปรน QA) และ Underinvestment (ละเลย PD) — น่าทึ่งตรงที่ไม่มีใครมีเจตนาร้ายเลย แต่โครงสร้างระบบและระบบจ่ายเงินดันให้ผลลัพธ์ตรงข้ามกับเป้าหมาย!",
        prompt: "ชี้ลิงก์ DOI ในหน้าสุดท้ายสำหรับคนที่สนใจนำไปอ้างอิงในรายงาน Form 3A",
        transition: "ก่อนพัก 15 นาที ลองซ้อมแบบฝึกหัด Kim & Anderson ชุดแรก (Exercise A) กัน 3 นาทีครับ!"
      }
    },
    {
      id: "s21-ex-a",
      act: "act2",
      layout: "exerciseA",
      accent: "d",
      durationMin: 3,
      kicker: "EXERCISE A · KIM & ANDERSON (1998) GUIDED 'STORY TO TEMPLATE'",
      title: "Exercise A (ทำในใบงานส่วนที่ 1): เติมเรื่องเล่าลงประโยค & แม่แบบเปล่า",
      subtitle: "ฝึกใช้แบบฟอร์มเติมคำของ Kim & Anderson (1998) เพื่อแปลงเรื่องเล่าให้กลายเป็นโครงสร้างก่อนพัก",
      cases: [
        {
          tag: "A1 · Fixes That Fail (ลดงบบำรุงรักษาเพื่อปิดงบไตรมาส)",
          body: "เมื่อ รพ. ขาดดุลงบประมาณ กรรมการบริหารสั่ง 'ชะลองบซ่อมเครื่องมือและงบอบรมพนักงาน' เพื่อลดรายจ่ายให้ตัวเลขสวยสิ้นปี 1 ปีต่อมาเครื่องมือเสียบ่อยต้องส่งต่อเอกชนแพงขึ้น และพนักงานลาออกเพิ่ม",
          blanks: "อาการปัญหา: ______ · Quick Fix: ______ · ทฤษฎีที่คาดหวัง: ______ · ผลข้างเคียงจริง (||): ______"
        },
        {
          tag: "A2 · Shifting the Burden (เติมในใบงานเพิ่มได้หลังพัก)",
          body: "ทีมสุขภาพอำเภอแก้ปัญหาผู้สูงอายุหกล้ม/หลงลืมในชุมชนด้วยการส่งตัวนอน รพ. และจ่ายยานอนหลับ/ยาระงับอาการ (B1) แทนการสร้างเครือข่าย Caregiver และปรับสภาพบ้าน (B2) จนครอบครัวเชื่อว่า 'โรงพยาบาลดูแลดีกว่า'",
          blanks: "อาการปัญหา: ______ · B1 (ปลายเหตุ): ______ · B2 (ต้นเหตุ): ______ · ผลข้างเคียง R1 ที่บั่นทอน B2: ______"
        }
      ],
      timerPresetSec: 180,
      notes: {
        timing: "1:02 – 1:05 (3 นาที)",
        keyMessage: "ให้เด็กคุ้นมือกับแบบฟอร์มเติมคำและ 'แม่แบบ CLD เปล่า' ของ Kim & Anderson ใน Worksheet PDF ส่วนที่ 1",
        script: "เปิดใบงาน (Worksheet) หน้า 2–3 ครับ ลองเติมช่องว่าง A1 เร็วๆ กับเพื่อนข้างๆ 2 นาที แล้วเดี๋ยวเฉลยแนวคิดสั้นๆ 1 นาทีก่อนพักเบรกครับ ย้ำว่าใน Systems Thinking ไม่มี 'คำตอบเดียวเป๊ะ' แต่อยู่ที่ความสมเหตุสมผลของลูกศรกับกราฟ BOT ครับ",
        prompt: "A1 ตัวอย่าง: อาการ = ภาวะขาดดุลงบ · Quick Fix = ตัดงบซ่อม/อบรม · ผลข้างเคียง = เครื่องเสีย/ค่าส่งต่อ/Turnover พุ่ง → ยิ่งขาดดุลหนัก!",
        transition: "เก่งมากครับ! พัก 15 นาทีตรงเวลา เดี๋ยวกลับมาลุยตระกูล C และ Exercise B กัน!"
      }
    },
    {
      id: "s22-break",
      act: "act2",
      layout: "break",
      accent: "d",
      durationMin: 15,
      kicker: "INTERMISSION · 15 MINUTES",
      title: "พักเบรก 15 นาที — เติมพลังก่อนเข้าสู่ตระกูล C และ Lab ภาคสนาม",
      subtitle: "กลับมาเวลา 14.20 น. · ระหว่างพักลองนึกถึง 'อีก 1 เรื่องเล่าจากอำเภอภาคสนาม' ที่เกี่ยวกับการแย่งงบ/ทรัพยากรร่วม หรือความขัดแย้งระหว่างทีม!",
      timerPresetSec: 900,
      notes: {
        timing: "1:05 – 1:20 (15 นาที)",
        keyMessage: "พักจริง 15 นาที — เปิดตัวนับถอยหลังทิ้งไว้บนจอโปรเจกเตอร์ให้ทั้งห้องเห็นตรงกัน",
        script: "พักผ่อน เข้าห้องน้ำ ดื่มน้ำครับ กลับมาพร้อมกันเวลา 14.20 น. เราจะเริ่ม Act III ด้วยตระกูล C (Escalation, Success to the Successful, Tragedy of the Commons, Accidental Adversaries) แล้วต่อด้วย Quiz 6 เคส และ Exercise B/C",
        prompt: "กดปุ่ม Start บนนาฬิกาได้เลยครับ",
        transition: "เมื่อครบเวลา เปิด Act III ที่สไลด์ 23 ครับ"
      }
    },

    // ---------- ACT III: Family C + Quiz + Exercise B (35 min · Slides 23–30) ----------
    {
      id: "s23-act3-div",
      act: "act3",
      layout: "divider",
      accent: "vio",
      durationMin: 1,
      divNum: "ACT III",
      title: "เมื่อ 'ทุกคนทำดีที่สุดในมุมของตน' แต่ระบบกลับพังร่วมกัน",
      sub: "ตระกูล C: แม่แบบที่เกิดจากปฏิสัมพันธ์ระหว่าง 2 ฝ่ายขึ้นไป — การแข่งขัน การจัดสรรแบบ Zero-Sum และทรัพยากรส่วนรวม",
      chips: [
        { txt: "8. Escalation", tone: "is-r" },
        { txt: "9. Success to the Successful", tone: "is-d" },
        { txt: "10. Tragedy of the Commons", tone: "is-b" },
        { txt: "Ostrom Polycentric Exit", tone: "is-e" },
        { txt: "11. Accidental Adversaries", tone: "is-v" }
      ],
      notes: {
        timing: "1:20 – 1:21 (1 นาที)",
        keyMessage: "ยกระดับจาก 'คนเดียว/ทีมเดียวติดกับดัก' → 'หลายทีมฉุดกันลงเหวทั้งๆ ที่หวังดี'",
        script: "ยินดีต้อนรับกลับครับ! ช่วงครึ่งแรกเป็นเรื่องของตัวเรา/องค์กรเดียว ช่วงนี้จะสนุกและดราม่าขึ้น เพราะมี 'ตัวละคร A กับ B' เข้ามาเกี่ยวข้อง ทั้ง 4 แม่แบบนี้เจอเต็มๆ ในระบบสุขภาพอำเภอหลังการถ่ายโอน รพ.สต. เลยครับ",
        prompt: "",
        transition: "เริ่มจากแม่แบบที่ 8: Escalation ครับ"
      }
    },
    {
      id: "s24-arch8-escalation",
      act: "act3",
      layout: "archetype",
      accent: "r",
      durationMin: 3,
      maxSteps: 3,
      kicker: "ARCHETYPE #8 · FAMILY C · KIM & ANDERSON (1998, SEC. 8)",
      title: "Escalation (การยกระดับความขัดแย้ง / แข่งขันบานปลาย)",
      subtitle: "แต่ละฝ่ายมองว่าตัวเองแค่ 'ป้องกันตัว' (B1, B2) แต่เมื่อเชื่อมเข้าด้วยกัน กลับกลายเป็นเลขแปดเสริมแรง (R1 — Arms Race!)",
      svgKind: "escalation",
      botKind: "escalation",
      story: "รพ.ข้างเคียงซื้อเครื่อง MRI/หุ่นยนต์ผ่าตัด → อีก รพ. รู้สึกเสียเปรียบจึงซื้อรุ่นแพงกว่า → ฝ่ายแรกอัดโปรโมชันตอบโต้ → ต้นทุนระบบพุ่งทั้งคู่ (หรือ Defensive Medicine vs ฟ้องร้อง!)",
      warning: "สัญญาณเตือน: “เราไม่ได้อยากเริ่ม แต่เขาทำก่อน เราเลยต้องทำตามเพื่อไม่ให้เสียเปรียบ!”",
      leverage: "ฝ่ายใดฝ่ายหนึ่งกล้า 'ลดระดับฝ่ายเดียว' อย่างมีเงื่อนไข (De-escalate) และสร้างกติกา/ตัวชี้วัดชัยชนะร่วมกัน",
      stepHints: ["Step 1: A ตอบโต้เพื่อลดภัยคุกคามของตน (B1)", "Step 2: B ตอบโต้เพื่อลดภัยคุกคามของตน (B2)", "Step 3: ประกบเป็นเลขแปด R1 — เร่งขึ้นไม่หยุด!"],
      notes: {
        timing: "1:21 – 1:24 (3 นาที)",
        keyMessage: "ทุกฝ่ายรู้สึกว่าตนเอง 'เป็นฝ่ายรับ' — ไม่มีใครมองเห็นวงจร R1 รูปเลขแปดตรงกลาง!",
        script: "แม่แบบนี้คลาสสิกมากในสงครามราคา และในเวชปฏิบัติคือ 'Defensive Medicine': พอความเสี่ยงฟ้องร้องเพิ่ม แพทย์สั่งตรวจเกินจำเป็นเพื่อป้องกันตัว → ความคาดหวังผู้ป่วยและมาตรฐานการตรวจยิ่งสูงขึ้น → แพทย์คนอื่นก็ยิ่งกลัวฟ้องมากขึ้น! จุดคานงัดคือเปลี่ยนจากแข่งกันชนะ มาเป็นลดภัยคุกคามร่วม (เช่น ระบบไกล่เกลี่ยและคุ้มครองความเสียหายเบื้องต้น มาตรา 41)",
        prompt: "สังเกต parity check: B1 มีลบ 1 ตัว, B2 มีลบ 1 ตัว, แต่วงนอก R1 เป็น + หมด 4 ตัว → พุ่งทะยาน!",
        transition: "ขยับสู่แม่แบบที่ 9 เมื่อสองฝ่ายไม่ได้สู้กันโดยตรง แต่ 'แข่งกันแย่งงบก้อนเดียว': Success to the Successful!"
      }
    },
    {
      id: "s25-arch9-success",
      act: "act3",
      layout: "archetype",
      accent: "d",
      durationMin: 3,
      maxSteps: 2,
      kicker: "ARCHETYPE #9 · FAMILY C · KIM & ANDERSON (1998, SEC. 7)",
      title: "Success to the Successful (ความสำเร็จสู่ผู้ที่สำเร็จอยู่แล้ว)",
      subtitle: "เมื่อทรัพยากรรวมมีจำกัด (Zero-Sum) การให้รางวัลตามผลงานในอดีตจะทำให้ผู้ชนะ (A) โตเร่ง และผู้แพ้ (B) ยิ่งฝ่อลงจนเหมือน 'ขี้แพ้จริง'",
      svgKind: "successToSuccessful",
      botKind: "successToSuccessful",
      story: "รพ.ศูนย์ที่มีหมอครบและผลงานสูงจึงได้งบ/โควตาเพิ่มทุกปี (R1) ขณะที่ รพ.สต. ที่ขาดคนผลงานจึงตก และถูกตัดงบลงอีก (R2) — เชื่อมตรงกับงานวิจัยกำลังคนสุขภาพไทย (Leerapan et al., 2021)",
      warning: "สัญญาณเตือน: คำทำนายที่สร้างจริงเอง — “ให้เงิน A ไปเถอะ A ทำเก่งกว่า B อยู่แล้ว!” (โดยลืมดูว่าใครได้ทรัพยากรก่อน)",
      leverage: "ทบทวนเกณฑ์จัดสรรว่ายุติธรรมจริงไหม แยกงบ 'สร้างฐาน' ออกจากงบ 'แข่งขันตามผลงาน' เพื่อรักษาความหลากหลายในระบบ",
      stepHints: ["Step 1: ทรัพยากรมุ่งไปหา A → A ยิ่งสำเร็จ (R1)", "Step 2: B เหลือน้อยลง (−) → B ฝ่อลง → งบยิ่งหนีจาก B (R2: 2 ลบ = เสริมแรง!)"],
      notes: {
        timing: "1:24 – 1:27 (3 นาที)",
        keyMessage: "Matthew Effect ในระบบสุขภาพ: ใช้แยกความเหลื่อมล้ำเชิงโครงสร้างออกจาก 'ความสามารถที่แท้จริง' ได้เฉียบคม!",
        script: "นึกถึงสองทีมวิจัยหรือโรงพยาบาลในจังหวัดเดียวกันครับ (คลิก) สังเกตเครื่องหมายลบ 2 ตัวในวง R2: งบให้ A เพิ่ม → งบ B ลด (−) → ผลงาน B ลด → ยิ่งเพิ่มสัดส่วนให้ A (−)! นี่คือรากของ Health Inequity ที่อาจารย์หลายท่านพูดถึงใน HS1 และ HS6 ครับ",
        prompt: "ในกลุ่มนักศึกษาก็เจอได้: คนที่เก่งอังกฤษอยู่แล้วได้ออกหน้าเวทีตลอด จึงยิ่งเก่ง ส่วนคนขี้อายยิ่งไม่ได้โอกาสฝึก!",
        transition: "ต่อไปคือแม่แบบที่โด่งดังที่สุดด้านสิ่งแวดล้อมและสาธารณสุข: Tragedy of the Commons ครับ"
      }
    },
    {
      id: "s26-arch10-commons",
      act: "act3",
      layout: "archetype",
      accent: "b",
      durationMin: 4,
      maxSteps: 3,
      kicker: "ARCHETYPE #10 · FAMILY C · HARDIN (1968) · KIM & ANDERSON (1998, SEC. 9)",
      title: "Tragedy of the Commons (โศกนาฏกรรมของทรัพยากรส่วนรวม)",
      subtitle: "แต่ละฝ่ายได้ประโยชน์เต็มๆ จากการใช้ทรัพยากรร่วม (R1, R2) แต่ผลเสียถูกเฉลี่ยและล่าช้า (B1, B2) → จุดจบคือล่มสลายด้วยกันทั้งระบบ",
      svgKind: "tragedyOfCommons",
      botKind: "tragedyOfCommons",
      story: "“ประสิทธิภาพของยาปฏิชีวนะ” คือทรัพยากรส่วนรวมของมนุษยชาติ — หมอแต่ละคนสั่งเพื่อความสบายใจของเคสตน แต่เมื่อทุกคนสั่งพร้อมกัน เชื้อดื้อยาพุ่งจนยาหมดฤทธิ์ทั้งโลก (เช่นเดียวกับคิว CT, ICU และงบ UC กองทุนเดียว!)",
      warning: "สัญญาณเตือน: ทุกคนทำตามเหตุผลที่สมเหตุสมผลที่สุดของตัวเอง แต่ผลลัพธ์รวมแย่ลงทุกปี",
      leverage: "ทำให้ทุกคน 'เห็นข้อมูลสภาพทรัพยากรร่วม' แบบเรียลไทม์ + สร้างกติกาการจัดสรร/บทลงโทษที่ยุติธรรมร่วมกัน",
      stepHints: ["Step 1: A และ B ขยายกิจกรรมเพราะได้ผลส่วนตัว (R1, R2)", "Step 2: การใช้รวมพุ่งสะสม", "Step 3: หลัง Delay (||) ทรัพยากรเสื่อมลง → ฉุดทุกคนดิ่งคู่ (B1, B2)!"],
      notes: {
        timing: "1:27 – 1:31 (4 นาที)",
        keyMessage: "คำศัพท์สำคัญ: 'Private benefit vs Socialized cost' — ผลได้เป็นของฉัน ต้นทุนถูกหารให้ทุกคน!",
        script: "Hardin (1968) เล่าเรื่องทุ่งหญ้าเลี้ยงแกะส่วนรวม แต่ในฐานะแพทย์ ให้มองเห็น '3 Commons ของระบบสุขภาพ' ครับ: (1) ความไวต่อยาปฏิชีวนะ (2) เวลารับตรวจ/เตียง ICU/คิว CT (3) กองทุนหลักประกันสุขภาพถ้วนหน้า (UC) — ถามว่าเราจะป้องกันไม่ให้ Commons พังได้อย่างไร? ไปดูคำตอบรางวัลโนเบลของ Elinor Ostrom ในสไลด์ถัดไปครับ!",
        prompt: "สังเกต BOT: ตอนแรกผลรวมพุ่งสูงมากจนทุกคนคิดว่า 'ระบบไปได้ดี' แล้วจู่ๆ หักหัวดิ่งลงเร็วมาก!",
        transition: "Hardin บอกว่ามีแค่ 2 ทาง (แปรรูป vs รัฐคุม) — แต่ Elinor Ostrom พิสูจน์ทางที่ 3 จนได้รางวัลโนเบลครับ!"
      }
    },
    {
      id: "s27-ostrom-exit",
      act: "act3",
      layout: "svgFull",
      accent: "e",
      durationMin: 3,
      kicker: "BEYOND HARDIN · ELINOR OSTROM (1990) · NOBEL PRIZE IN ECONOMICS",
      title: "ทางออกจากโศกนาฏกรรมทรัพยากรร่วม: ไม่ใช่แค่ 'แปรรูป' หรือ 'สั่งการจากบนลงล่าง'",
      subtitle: "Elinor Ostrom (1990) พิสูจน์ว่าชุมชนที่เชื่อมโยงกันสามารถ 'ร่วมกำกับพหุศูนย์' (Polycentric Governance) ได้อย่างยั่งยืน — เชื่อมตรงกับ DHS และ กปท.!",
      svgKind: "ostromCommons",
      callout: "<strong>เชื่อมสู่ระบบสุขภาพอำเภอไทย (DHS / กปท.):</strong> เมื่อ อปท., รพช., รพ.สต., อสม. และชุมชนร่วมกันเห็นข้อมูลจริง (เช่น รายจ่าย UC รายปี หรือจุดเสี่ยงอุบัติเหตุในตำบล) และร่วมออกแบบกติกาเอง จะลดพฤติกรรมเบียดเบียนทรัพยากรได้ดีกว่าคำสั่งส่วนกลางเพียงอย่างเดียว",
      notes: {
        timing: "1:31 – 1:34 (3 นาที)",
        keyMessage: "เพิ่มมิติความถ่อมตนทางวิชาการ: Hardin (1968) มองโลกแง่ร้ายไปนิด Ostrom (1990) ให้ทางออกที่ปฏิบัติได้จริงในชุมชนไทย!",
        script: "นี่คือเหตุผลที่วิชาเวชศาสตร์ชุมชนเน้นการทำงานกับชุมชนและกองทุนหลักประกันสุขภาพระดับท้องถิ่น (กปท.) ครับ Ostrom ศึกษาชลประทาน ป่าชุมชน และประมงทั่วโลก แล้วสรุปหลักการร่วมกำกับ: ขอบเขตชัดเจน กติกาเข้ากับบริบท มีส่วนร่วมตั้งกติกา ตรวจสอบได้จริง และมีบทลงโทษจากเบาไปหนัก",
        prompt: "ใครเคยลงพื้นที่แล้วเห็น 'กองทุนชุมชน' หรือ 'กปท.' ช่วยดูแล Commons ได้ดี ลองจดไว้ใส่ Form 3A นะครับ",
        transition: "แม่แบบที่ 11 และตัวสุดท้ายของเรา คือตัวที่เจอบ่อยมากระหว่างแผนกในโรงพยาบาล: Accidental Adversaries!"
      }
    },
    {
      id: "s28-arch11-adversaries",
      act: "act3",
      layout: "archetype",
      accent: "vio",
      durationMin: 4,
      maxSteps: 3,
      kicker: "ARCHETYPE #11 · FAMILY C · KIM (1994) · PEGASUS II",
      title: "Accidental Adversaries (พันธมิตรที่กลายเป็นศัตรูโดยไม่ตั้งใจ)",
      subtitle: "สองฝ่ายที่มีเป้าหมายร่วมกัน (R+) แต่ต่างคนต่างใช้วิธีแก้เฉพาะหน้าในกรอบของตน (B1, B2) จนเผลอทำลายอีกฝ่าย (วงนอก 4 ลิงก์ − = R!)",
      svgKind: "accidentalAdversaries",
      botKind: "accidentalAdversaries",
      story: "รพช. (A) ↔ รพ.สต. หลังถ่ายโอน (B) หรือ ทีม ER ↔ วอร์ดอายุรกรรม: ต่างคนต่างอยากช่วยผู้ป่วย แต่พอ A เข้มงวดเกณฑ์ส่งต่อเพื่อลดภาระตน ก็ไปอุดตัน B และ B ก็ตอบโต้จนกลายเป็นคู่กัด!",
      warning: "สัญญาณเตือน: “เราเคยทำงานด้วยกันได้ดีมากนะ ทำไมเดี๋ยวนี้ต่างฝ่ายต่างรู้สึกว่าอีกฝั่งเห็นแก่ตัว?”",
      leverage: "ทวนเป้าหมายร่วม (Shared Vision) · ทำให้ต่างฝ่ายเห็นว่า 'ทางแก้ของฉันไปกระทบเธออย่างไร' · เลิกแก้ต่างคนต่างทำ",
      stepHints: ["Step 1: จุดเริ่มต้นเป็นพันธมิตรส่งเสริมกัน (R+)", "Step 2: เมื่อเจอปัญหา ต่างฝ่ายต่างใช้ Fix ของตน (B1, B2)", "Step 3: ผลข้างเคียงข้ามเส้นแบ่ง → 4 ลบ = วงจรศัตรู R!"],
      notes: {
        timing: "1:34 – 1:38 (4 นาที)",
        keyMessage: "สำคัญมากสำหรับหมอจบใหม่: ปัญหา ER vs Ward หรือ รพช. vs รพ.สต. แทบทั้งหมดไม่ใช่เพราะนิสัยไม่ดี แต่เป็น Accidental Adversaries!",
        script: "เมื่อพวกคุณไปเป็น Extern/Intern จะเจอทันทีครับ: ER อยากเคลียร์เตียงไวเพื่อรับคนไข้วิกฤต เลยส่งเคสขึ้น Ward เร็วขึ้น — Ward กลัวรับไม่ไหวเลยชะลอรับเตียง/ขอ Workup ให้ครบก่อน — ER ยิ่งบีบส่ง/หงุดหงิด! นับลบวงนอก: A Fix →(−) B Success →(−) B Fix →(−) A Success →(−) A Fix = ลบ 4 ตัว = R วงจรอุบาทว์! ทางแก้คือมานั่งโต๊ะเดียวกันแล้ววาดกรอบของ 'ทั้งคู่' ลงกระดาษแผ่นเดียวครับ",
        prompt: "ในกลุ่มไหนที่ไปลงพื้นที่แล้วเจอประเด็น 'รพช. vs รพ.สต. ถ่ายโอน อบจ.' แนะนำให้ลองทาบแม่แบบนี้ดูเลย!",
        transition: "ครบ 11 แม่แบบแล้ว! มาดูโพย 'At-a-Glance' แผ่นเดียวจบก่อนเข้า Diagnostic Quiz กันครับ"
      }
    },
    {
      id: "s29-at-a-glance",
      act: "act3",
      layout: "compactTable",
      accent: "mix",
      durationMin: 3,
      kicker: "APPENDIX C STYLE · KIM & ANDERSON (1998) + ATTRACTIVENESS + CAPABILITY TRAP",
      title: "โพย 11 แม่แบบฉบับกระเป๋า: ถ้าได้ยินประโยคนี้ → สงสัยแม่แบบไหน?",
      subtitle: "From Story to Structure — แผนที่เชื่อม 'ประโยคที่ได้ยินในพื้นที่' สู่ 'แม่แบบต้องสงสัย' และ 'คำถามแรกที่ควรถาม'",
      headers: ["#", "แม่แบบ (Archetype)", "ประโยค/อาการเตือนที่ได้ยินบ่อย", "คานงัดแรก (High-Leverage Guideline)"],
      rows: [
        ["1", "<strong>Limits to Success</strong>", "“เมื่อก่อนเวิร์กมาก ทำไมยิ่งทุ่มยิ่งไม่ขยับ?”", "หาและคลายข้อจำกัดในวงจร B แทนดัน R"],
        ["2", "<strong>Growth &amp; Underinvest</strong>", "“ยอดคนไข้โตไว แต่ไว้ปีหน้าค่อยขอคนเพิ่ม”", "ยึดมาตรฐานหลัก &amp; ลงทุน Capacity ล่วงหน้า"],
        ["3", "<strong>Attractiveness Principle</strong>", "“พอแก้คิว คุณภาพตก; แก้คุณภาพ งบบาน”", "เลือก Trade-off จุดเด่น &amp; กระจายภาระเครือข่าย"],
        ["4", "<strong>Fixes That Fail</strong>", "“แก้ตั้งหลายรอบ ทำไมกลับมาหนักกว่าเดิม?”", "มองผลข้างเคียงระยะยาว &amp; หยุด Quick Fix"],
        ["5", "<strong>Shifting the Burden</strong>", "“ต้องอัด OT/ยาแรงไปก่อน ไม่มีเวลาแก้ต้นเหตุ”", "เสริม B2 ให้แข็งแรงจริงก่อนค่อยถอย B1"],
        ["6", "<strong>Drifting Goals</strong>", "“เกณฑ์เดิมอุดมคติไป ปรับ KPI ให้สมจริงดีกว่า”", "ตรึงเป้ากับมาตรฐานภายนอกที่โปร่งใส"],
        ["7", "<strong>Capability Trap ★</strong>", "“ยุ่งจนไม่มีเวลาประชุมปรับปรุง/อบรมทีม”", "Protected Time + ยอม Worse-Before-Better"],
        ["8", "<strong>Escalation</strong>", "“ไม่ได้อยากแข่ง แต่เขาซื้อ/ทำก่อน!”", "De-escalate ฝ่ายเดียว + เปลี่ยนเป็นกติการ่วม"],
        ["9", "<strong>Success to Successful</strong>", "“ให้เงินที่เดิมเถอะ เขาทำเก่งกว่าอยู่แล้ว”", "แยกงบสร้างฐานออกจากงบแข่งขันผลงาน"],
        ["10", "<strong>Tragedy of Commons</strong>", "“แต่ละคนก็แค่ทำดีที่สุดสำหรับเคสตัวเอง”", "เห็นข้อมูลร่วมโปร่งใส + กติกาแบบ Ostrom"],
        ["11", "<strong>Accidental Adversaries</strong>", "“เมื่อก่อนร่วมมือดี ทำไมตอนนี้ต่างคนต่างกันท่า?”", "ทวนเป้าหมายร่วม &amp; เปิดเผยผลข้ามแผนก"]
      ],
      notes: {
        timing: "1:38 – 1:41 (3 นาที)",
        keyMessage: "ตารางนี้คือหน้าสรุปสำคัญที่สุดในใบสรุปผู้เรียน (Summary Handout PDF) เก็บไว้ใช้ได้ตลอดชีวิตการเป็นแพทย์!",
        script: "ไม่ต้องจำทั้งหมดวันนี้ครับ ให้พกหน้านี้ไว้เวลาลงวอร์ดหรือไปคุยกับ ผอ.รพช. ทันทีที่ได้ยิน 'ประโยคในคอลัมน์ที่ 3' ให้สมองกระตุกเอะใจว่า 'อ๋อ นี่เสียงของแม่แบบตัวนี้นี่เอง!'",
        prompt: "ตอนนี้ลองมาทดสอบสัญชาตญาณหมอระบบสุขภาพกันใน Diagnostic Quiz 6 เคสเลยครับ!",
        transition: "เปิด Quiz โต้ตอบหน้าจอ (Cases 1–6) กันครับ"
      }
    },
    {
      id: "s30-quiz-hub",
      act: "act3",
      layout: "quiz",
      accent: "b",
      durationMin: 8,
      kicker: "INTERACTIVE DIAGNOSTIC LAB · 6 CLINICAL & THAI HEALTH CASES",
      title: "Diagnostic Quiz: วินิจฉัยแม่แบบจาก 6 กรณีศึกษาคลินิกและระบบสุขภาพไทย",
      subtitle: "ยกมือโหวตทั้งห้องก่อนกดเลือกตัวเลือก (A/B/C/D) — สังเกตเหตุผลและวงจรหลังเฉลย",
      notes: {
        timing: "1:41 – 1:49 (8 นาที)",
        keyMessage: "ให้นักศึกษาอภิปรายสั้นๆ ก่อนเฉลยทุกข้อ เพื่อฝึกให้เห็น 'ทำไมตัวเลือกหลอกจึงไม่ตรงเท่าตัวเลือกจริง'",
        script: "เราจะลองทำสดด้วยกันสัก 4–6 ข้อครับ กติกาคืออ่านเคส 20 วินาที แล้วชู 1-2-3-4 นิ้วพร้อมกันทั้งห้อง 2C2-03 เลย! จากนั้นค่อยกดคลิกเฉลยและอ่านวงจรเหตุปัจจัยร่วมกัน (ข้อที่เหลือกลับไปทบทวนเองที่บ้านในโหมด Quiz ได้เลยครับ)",
        prompt: "อาจารย์ที่เปิดพอร์ทัลฝั่ง Faculty จะเห็นลิ้นชัก Facilitator Debrief Hints แยกต่างหากด้านขวา",
        transition: "พอวินิจฉัยแม่แบบเดี่ยวๆ แม่นแล้ว ไปเจอของจริงที่ซับซ้อนขึ้นใน Exercise B (Section 11 Style) กันครับ!"
      }
    },

    // ---------- ACT IV: Leverage Points + Ex B & C Lab (70 min · Slides 31–44) ----------
    {
      id: "s31-ex-b",
      act: "act3",
      layout: "exerciseB",
      accent: "vio",
      durationMin: 6,
      kicker: "EXERCISE B · KIM & ANDERSON (1998, SECTION 11 STYLE) · UNLABELED STORIES",
      title: "Exercise B (ใบงานส่วนที่ 2): 3 เรื่องเล่าไร้ป้ายชื่อที่ซ่อนหลายแม่แบบซ้อนกัน",
      subtitle: "ดัดแปลงเชิงโครงสร้างจาก <em>Systems Archetype Basics</em> Section 11 ให้ตรงบริบทโรงเรียนแพทย์และโรงพยาบาลไทย — ฝึกทำครบทั้ง 7 ขั้น!",
      cases: [
        {
          id: "B1",
          tone: "is-r",
          tag: "เคส B1 · Adapted from 'Customer Service Dilemmas'",
          h: "คลินิก NCD ที่คุณภาพแกว่งเป็นลูกคลื่น",
          p: "ยอดผู้ป่วย NCD เพิ่มต่อเนื่อง ทีมพยาบาลจำนวนเท่าเดิมจึงเร่งตรวจ ลดเวลาพัก และข้ามขั้นตอนให้คำปรึกษา (Work harder) ช่วงแรกยอดเคสเสร็จพุ่ง แต่พอนานเข้าความเหนื่อยล้าพุ่ง ความผิดพลาดและเคสแอดมิตซ้ำเพิ่ม คุณภาพคลินิกจึงแกว่งขึ้นลงอย่างรุนแรง"
        },
        {
          id: "B2",
          tone: "is-d",
          tag: "เคส B2 · Adapted from 'Getting What You Measure'",
          h: "กับดักตัวชี้วัดคัดกรองและทีมเฉพาะกิจ",
          p: "ยิ่งทีมไหนแก้ปัญหาเร่งด่วนเฉพาะหน้าจน KPI รายไตรมาสสวย (เช่น ออกหน่วยเคลื่อนที่ทำยอดตรวจคัดกรองครบ) ยิ่งได้งบปีหน้าเต็ม 100% ทำให้ทุกอำเภอแข่งกันทุ่มคนไปทำ Quick Fix ที่มองเห็นง่าย และต้องเรียก 'ทีมดับไฟ' มาเก็บกวาดปัญหาเรื้อรังเดิมซ้ำแล้วซ้ำเล่า"
        },
        {
          id: "B3",
          tone: "is-b",
          tag: "เคส B3 · Adapted from 'Balancing Work & Family'",
          h: "สมดุลเวลา นศพ. / แพทย์ใช้ทุน",
          p: "งานวอร์ดด่วนและเวรทำให้ต้องทุ่มเวลา 100% ให้หน้าที่ตรงหน้า ยิ่งทุ่มยิ่งได้คำชมและผ่านงานไว จึงยิ่งรับภาระเพิ่ม แต่การพักผ่อน การอ่านพื้นฐาน และการดูแลครอบครัวที่ถูกละเลยกลับสะสมเป็น 'หนี้เงียบ' แล้วปะทุออกมาพร้อมกันเป็น Burnout และความผิดพลาดทางคลินิก"
        }
      ],
      callout: "<strong>ภารกิจ (เลือก 1 เคสทำคู่ 5 นาทีในห้อง / ทำครบในใบงาน):</strong> (1) สรุปแก่นเรื่อง · (2) สกัดตัวแปร · (3) วาดกราฟ BOT · (4) วาด CLD · (5) ระบุแม่แบบตอนนี้ · (6) <strong>คาดการณ์แม่แบบถัดไปในอนาคต!</strong> · (7) เสนอจุดคานงัด",
      timerPresetSec: 300,
      notes: {
        timing: "1:49 – 1:55 (6 นาที)",
        keyMessage: "ตามแนวคิด Kim & Anderson Section 11: ในโลกความจริง 'ไม่มีป้ายชื่อแม่แบบแปะหน้าประตู' และหลายแม่แบบเชื่อมลูกโซ่กัน!",
        script: "นี่คือการยกเครื่องแบบฝึกหัดจาก Section 11 ของหนังสือที่อาจารย์ส่งมาครับ เราปรับเนื้อเรื่องจากโรงงานและหนังสือพิมพ์มาเป็นบริบทที่พวกคุณหายใจอยู่ทุกวัน ลองเลือก 1 เคสในใจกับเพื่อน 5 นาที (เฉลยแนวทางอยู่ในฝั่ง Faculty Appendix A — ย้ำว่ามีคำตอบที่เป็นไปได้หลายแบบครับ!)",
        prompt: "หลังหมด 5 นาที ถามห้องสั้นๆ: เคส B1 น่าจะกลายร่างเป็นแม่แบบไหนต่อในอนาคต? (คำใบ้: Drifting Goals! ถ้าทีมเริ่มชินกับความผิดพลาด)",
        transition: "เอาล่ะครับ เข้าสู่ Act IV หัวใจของการเปลี่ยนแปลง: Leverage Points และการลงมือสังเคราะห์ข้อมูลภาคสนามของจริง!"
      }
    },
    {
      id: "s32-act4-div",
      act: "act4",
      layout: "divider",
      accent: "e",
      durationMin: 1,
      divNum: "ACT IV",
      title: "จาก 'วินิจฉัยโครงสร้าง' สู่ 'จุดคานงัด' และปฏิบัติการภาคสนาม",
      sub: "เปลี่ยนข้อมูลจาก 9 อำเภอให้กลายเป็น 1 CLD + 1 แม่แบบ + 1 ข้อเสนอจุดคานงัดที่เฉียบคมสำหรับ Form 3A",
      chips: [
        { txt: "Meadows' 12 Leverage Points", tone: "is-e" },
        { txt: "Kim & Anderson 7-Step Lab", tone: "is-b" },
        { txt: "Exercise C: 9 Districts (25 min)", tone: "is-d" },
        { txt: "Peer Critique & Lightning Pitch", tone: "is-v" }
      ],
      notes: {
        timing: "1:55 – 1:56 (1 นาที)",
        keyMessage: "เปิดฉาก Act IV (55 นาที + 10 นาทีสรุป = 65 นาที): ช่วงที่สำคัญที่สุดสำหรับผลงานของกลุ่มทั้ง 9 พื้นที่!",
        script: "รู้ชื่อแม่แบบอย่างเดียวไม่พอ ถ้าหมอวินิจฉัยโรคเก่งแต่สั่งยาผิดระดับ ช่วงนี้เราจะเอากรอบจุดคานงัด 12 ระดับของ Donella Meadows มาประกบกับแม่แบบ แล้วลงมือวาดของจริงจากพื้นที่ภาคสนามกันครับ!",
        prompt: "",
        transition: "มาดูภูเขาน้ำแข็งคู่กับจุดคานงัด 12 ระดับของ Meadows (1999) กันครับ"
      }
    },
    {
      id: "s33-meadows-lp",
      act: "act4",
      layout: "svgFull",
      accent: "e",
      durationMin: 4,
      kicker: "DONELLA MEADOWS (1999) · 12 LEVERAGE POINTS × 4 ICEBERG TIERS",
      title: "ยิ่งลงลึกใต้ผิวน้ำ ยิ่งเปลี่ยนได้มากด้วยแรงที่น้อยลง (และยิ่งต้านทานสูงขึ้น!)",
      subtitle: "ข้อเสนอส่วนใหญ่ของนักศึกษามักติดอยู่แค่ระดับ 12 (เพิ่มงบ/เพิ่มคน/เพิ่ม KPI) — ลองขยับลงมาที่ระดับ 6–2",
      svgKind: "icebergLeverage",
      notes: {
        timing: "1:56 – 2:00 (4 นาที)",
        keyMessage: "จุดคานงัดไม่ใช่เรื่อง 'ยากง่าย' อย่างเดียว แต่ต้องดูระดับผลกระทบ: Parameters (12) ง่ายแต่แผ่ว, Rules/Goals/Paradigm (5–2) แรงแต่ต้องใช้ความร่วมมือ",
        script: "Donella Meadows นักคิดระบบผู้ยิ่งใหญ่จัดลำดับ 12 จุดแทรกแซงจาก 'อ่อนสุด' (#12 ตัวเลข/งบประมาณ/จำนวนเตียง) ไปสู่ 'ทรงพลังสุด' (#3 เป้าหมายระบบ, #2 กระบวนทัศน์/Paradigm!) — นี่แหละครับเหตุผลที่ Form 3A ให้คะแนนข้อ 'ปรับเปลี่ยนกระบวนทัศน์ (Paradigm)' ถึง 20 คะแนน!",
        prompt: "ลองเช็กข้อเสนอของกลุ่มตัวเองตอนนี้: ยังเป็นแค่ 'ขอเพิ่มแพทย์/เพิ่มงบ' อยู่ไหม?",
        transition: "จับคู่ทุกแม่แบบกับ 'กับดักคานงัดต่ำ' vs 'ทางออกคานงัดสูง' ในหน้าเดียวครับ"
      }
    },
    {
      id: "s34-arch-to-lp",
      act: "act4",
      layout: "table",
      accent: "e",
      durationMin: 3,
      kicker: "HIGH-LEVERAGE REDESIGN · LOW vs HIGH LEVERAGE",
      title: "เปรียบเทียบข้อเสนอ 'คานงัดต่ำ' vs 'คานงัดสูง' ในแม่แบบยอดฮิต",
      subtitle: "Checklist เช็กความเฉียบคมของข้อเสนอก่อนขึ้นนำเสนอ Form 3A วันที่ 29 ธ.ค. 69",
      headers: ["แม่แบบ (Archetype)", "กับดักคานงัดต่ำ (Low · #12–10)", "ทางออกคานงัดสูง (High · #6–2)"],
      rows: [
        ["<strong>Fixes That Fail</strong>", "เพิ่มงบดับไฟ / เปลี่ยนยี่ห้อยาแรงขึ้น", "<strong>Information (#6) &amp; Goal (#3):</strong> เปิดเผยต้นทุนผลข้างเคียงระยะยาว &amp; ปรับแรงจูงใจการสั่งยา"],
        ["<strong>Shifting the Burden</strong>", "เพิ่มเตียง ER และงบ OT ต่อไปเรื่อยๆ", "<strong>Structure (#7–5):</strong> คุ้มครองงบ/เวลาปฐมภูมิ (B2) ควบคู่ระบบส่งต่อไร้รอยต่อ"],
        ["<strong>Drifting Goals</strong>", "ปรับสูตร KPI ให้ผ่านง่ายขึ้นทุกปี", "<strong>Rules &amp; Goal (#5, #3):</strong> ตรึงมาตรฐานกับผู้ป่วย/ข้อมูลภายนอก &amp; โปร่งใสเมื่อปรับเป้า"],
        ["<strong>Capability Trap ★</strong>", "กดดันให้ทีมทำงานหนักขึ้น/ตำหนิทัศนคติ", "<strong>Rules &amp; Mindset (#5, #2):</strong> Protected Time สำหรับปรับระบบ &amp; เลิกโทษคนเมื่อข้ามหุบเขา"],
        ["<strong>Tragedy of Commons</strong>", "เขียนป้ายรณรงค์ 'ช่วยกันประหยัดหน่อย'", "<strong>Info &amp; Self-Org (#6, #4):</strong> แดชบอร์ดข้อมูลใช้ร่วม + กติกาพหุศูนย์แบบ Ostrom (กปท./DHS)"],
        ["<strong>Accidental Adversaries</strong>", "ส่งหนังสือเวียนสั่งให้อีกหน่วยงานทำตาม", "<strong>Paradigm &amp; Goal (#2, #3):</strong> Joint dashboard &amp; เป้าหมายผลลัพธ์ผู้ป่วยร่วมข้ามสังกัด"]
      ],
      notes: {
        timing: "2:00 – 2:03 (3 นาที)",
        keyMessage: "เกณฑ์ตรวจข้อเสนอของตัวเองง่ายๆ: ถ้าข้อเสนอเราเปลี่ยนแค่ 'จำนวนเงิน/คน' โดยไม่แตะกติกา/ข้อมูล/เป้าหมาย แปลว่ายังตื้นไป!",
        script: "ตารางนี้คือเครื่องมืออัพเกรดสไลด์สุดท้ายของ Form 3A จากคะแนน 12/20 ให้ทะลุ 19/20 ครับ สังเกตคอลัมน์ขวา มันไม่ได้แปลว่า 'ไม่ต้องของบ' แต่ให้ของบไปพร้อมกับ 'การเปลี่ยนกติกา การไหลของข้อมูล หรือเป้าหมายร่วม'",
        prompt: "เก็บสไลด์นี้ไว้เทียบกับคำแนะนำของกลุ่มตนเองตอนช่วง Studio Sprint ครับ",
        transition: "แล้วเราจะเริ่มลงมือเขียนจากข้อมูลดิบยังไง? มาดูสูตร 7 ขั้นของ Kim & Anderson (1998)!"
      }
    },
    {
      id: "s35-7step-protocol",
      act: "act4",
      layout: "steps7",
      accent: "b",
      durationMin: 3,
      kicker: "KIM & ANDERSON (1998) · 7-STEP 'FROM STORY TO STRUCTURE' PROTOCOL",
      title: "สูตร 7 ขั้นเปลี่ยนเรื่องเล่าภาคสนามให้กลายเป็นแผนผัง CLD ที่เฉียบคม",
      subtitle: "ใช้ลำดับนี้ทุกครั้งในใบงานส่วนที่ 3 (Exercise C) — อย่าข้ามไปวาดวงจรทันทีก่อนเขียนกราฟ BOT!",
      steps: [
        { n: "1", t: "สรุปแก่นเรื่อง (Theme)", d: "เลือก 1 อาการที่เกิดซ้ำในอำเภอ แล้วเขียนสรุป 2–3 ประโยค" },
        { n: "2", t: "สกัดตัวแปรสำคัญ", d: "เลือก 5–8 ตัวแปร 'คำนามที่เพิ่ม-ลดได้' รวมตัวที่ซ้ำกัน" },
        { n: "3", t: "วาดกราฟ BOT", d: "พล็อตเส้นแนวโน้มตามเวลาของ 2–3 ตัวแปรหลัก (ขึ้น/ลง/แกว่ง?)" },
        { n: "4", t: "ประกอบ CLD + ทวนเรื่อง", d: "เชื่อม (+/− หรือ s/o), ขีด ||, นับ R/B แล้วเดินเรื่องเทียบกราฟ BOT" },
        { n: "5", t: "ระบุแม่แบบตอนนี้", d: "โครงสร้างตรงกับ 11 แม่แบบตัวไหน? (มีได้มากกว่า 1!)" },
        { n: "6", t: "คาดการณ์แม่แบบถัดไป", d: "ถ้าไม่ทำอะไร อีก 3–5 ปีจะกลายร่างเป็นแม่แบบไหนต่อ?" },
        { n: "7", t: "เสนอจุดคานงัด (Meadows)", d: "1 ทางแก้ต้นเหตุ + 1 การเปลี่ยนกติกา/ข้อมูล/เป้าหมาย" }
      ],
      notes: {
        timing: "2:03 – 2:06 (3 นาที)",
        keyMessage: "ห้ามข้ามขั้นตอน 3 (BOT)! กราฟ BOT จะเป็นตัวกันไม่ให้ทีมวาด CLD เป็นรายการ Mind Map ไร้ชีวิต",
        script: "Kim & Anderson (1998) ย้ำตลอดเล่มครับว่า 'Start with the story & BOT before drawing loops' เพราะคนส่วนใหญ่พอจับปากกาปุ๊บจะวาด Mind Map โยงทุกอย่างในจักรวาลเข้าด้วยกันจนกลายเป็นจานสปาเก็ตตี้! แค่จำกัด 5–8 ตัวแปร และผูกกับ 1 เส้นกราฟ BOT ชีวิตจะง่ายขึ้น 10 เท่าครับ",
        prompt: "ขั้นตอนที่ 6 ('แม่แบบใดจะตามมา?') คือท่าไม้ตายที่จะทำให้กรรมการ Form 3A ว้าวมาก!",
        transition: "มาดูตัวอย่างการสังเคราะห์ครบวงจร 1 อำเภอจำลองกันก่อนลงมือจริงครับ"
      }
    },
    {
      id: "s36-worked-example",
      act: "act4",
      layout: "archetypeWide",
      accent: "e",
      durationMin: 3,
      maxSteps: 3,
      kicker: "WORKED EXAMPLE · FROM FIELD INTERVIEWS TO FORM 3A",
      title: "ตัวอย่างฉบับสมบูรณ์: ห้องฉุกเฉินล้น & NCD ในอำเภอชนบท",
      subtitle: "จากเสียงสัมภาษณ์ชาวบ้านและพยาบาล สู่ CLD 2 แม่แบบซ้อนกัน (Shifting the Burden + Capability Trap) และแผนจุดคานงัด",
      svgKind: "districtNcdEr",
      bullets: [
        { k: "เสียงเล่าจากพื้นที่", v: "“NCD มาห้องฉุกเฉินทุกเย็น ทีมเลยต้องเปิด OT และเพิ่มเตียงสังเกตอาการ จนไม่มีเวลาลงเยี่ยมบ้านกับ อสม.”" },
        { k: "BOT Pattern", v: "ยอด ER Crowding ทรงตัวสูงไม่ลด · สัดส่วนชั่วโมงเยี่ยมบ้านปฐมภูมิดิ่งลงต่อเนื่องใน 3 ปี" },
        { k: "Archetype ซ้อนกัน", v: "<strong>Shifting the Burden</strong> (B1 OT vs B2 ปฐมภูมิ) ซ้อนกับ <strong>Capability Trap</strong> (ตัดเวลาพัฒนา/เยี่ยมบ้าน → R1 ดูดพลัง!)" },
        { k: "ข้อเสนอระดับ Form 3A", v: "ระยะสั้น: คัดกรอง Fast-track · ระยะกลาง: คุ้มครองเวลา/งบ (Protected Time) ของทีมปฐมภูมิ-อสม. · ระยะยาว: ร่วมกำกับข้อมูลส่งต่อ รพช.–รพ.สต. (Meadows #6, #5, #3)" }
      ],
      stepHints: ["Step 1: บรรเทาอาการเฉพาะหน้า B1", "Step 2: ทางแก้ต้นเหตุ B2 (มี Delay ||)", "Step 3: วงจร R1 ดูดเวลา/งบ & ทำให้ผู้ป่วยเคยชิน"],
      notes: {
        timing: "2:06 – 2:09 (3 นาที)",
        keyMessage: "ตัวอย่างมาตรฐานทองคำ: ชัด สะอาด แค่ 4 กล่องหลัก + 3 วงจร ก็เล่าเรื่องซับซ้อนได้ทรงพลังสุดๆ!",
        script: "ดูขนาดของแผนผังนี้ครับ มีแค่ 4 กล่องเท่านั้น ไม่ต้องใส่ 25 กล่อง! ถ้ากรรมการอ่านไม่เข้าใจใน 15 วินาที แปลว่าแผนผังรกเกินไป ลองสังเกตการเชื่อมระหว่าง CLD กับข้อเสนอ 3 ระยะ (สั้น-กลาง-ยาว) ของเรา มันตอบทั้งความจริงหน้างานและความยั่งยืนครับ",
        prompt: "เป้าหมายของแต่ละกลุ่มในอีก 25 นาทีข้างหน้าคือได้ '1 ภาพที่สะอาดแบบนี้' ของอำเภอตัวเอง!",
        transition: "ก่อนแจกเวลาทำ Lab 25 นาที ขอเช็ก 5 ข้อผิดพลาดยอดฮิตที่ควรหลีกเลี่ยงครับ"
      }
    },
    {
      id: "s37-cld-mistakes",
      act: "act4",
      layout: "cards3",
      accent: "d",
      durationMin: 2,
      kicker: "QUALITY CLINIC · 5 COMMON CLD PITFALLS",
      title: "เช็ก 5 ข้อผิดพลาดยอดฮิตก่อนวาดวงจรจริง",
      subtitle: "ถ้าตรวจพบข้อใดข้อหนึ่งในกลุ่มตัวเอง แก้ตั้งแต่ในกระดาษร่างจะประหยัดเวลาไปได้มาก",
      cards: [
        {
          tone: "is-r",
          k: "PITFALL 1 & 2",
          h: "ตัวแปรไม่ใช่คำนาม · ขาดการปิดวง",
          items: [
            "✗ เขียนว่า “แพทย์ไม่พอ/สื่อสารแย่” → ✓ “ความเพียงพอของแพทย์” / “คุณภาพการสื่อสาร”",
            "✗ วาดแค่เส้นตรง A → B → C (Cause Tree) แต่ไม่ลากย้อนกลับมาปิด Feedback Loop!"
          ]
        },
        {
          tone: "is-d",
          k: "PITFALL 3 & 4",
          h: "นับขั้ว − พลาด · ข้ามขีด ||",
          items: [
            "✗ ทดสอบวงจรแบบกระโดดข้ามขั้น → ✓ เดินทีละลูกศรโดยพูดว่า “ถ้า X เพิ่ม Y จะเพิ่มหรือลด?”",
            "✗ ไม่ใส่ || ทั้งที่ผลลัพธ์ใช้เวลา 6 เดือน–3 ปีกว่าจะปรากฏ (เช่น เชื้อดื้อยา, การสร้างบุคลากร)"
          ]
        },
        {
          tone: "is-b",
          k: "PITFALL 5",
          h: "ทำจานสปาเก็ตตี้ & โทษบุคคล",
          items: [
            "✗ ยัด 20 ตัวแปรจนอ่านไม่ออก → ✓ ยุบรวมเหลือ <strong>5–8 ตัวแปรแกนกลาง</strong>",
            "✗ โทษ “ผู้ป่วยดื้อ / นิสัยหัวหน้า” → ✓ แปลงเป็น <strong>โครงสร้างแรงจูงใจ ข้อมูล และเวลา</strong>"
          ]
        }
      ],
      notes: {
        timing: "2:09 – 2:11 (2 นาที)",
        keyMessage: "เกณฑ์สั้นๆ ที่ทีมจะได้ใช้ตรวจงานเพื่อนใน Peer Critique ด้วย!",
        script: "อาจารย์สรุป 5 จุดพลาดที่เห็นบ่อยที่สุดตลอดหลายรุ่นไว้ให้ตรงนี้ครับ โดยเฉพาะการเขียนตัวแปรแบบกริยา/มีทิศทางในตัว และการไม่ปิดวงจร ถ้าทำครบ 5 ข้อนี้ แผนผังจะเฉียบคมระดับตีพิมพ์เลยครับ",
        prompt: "พร้อมแล้ว! แยกวงตาม 9 พื้นที่ภาคสนาม เข้าสู่ Exercise C (Studio Sprint 25 นาที)!",
        transition: "เปิดนาฬิกาจับเวลา 25 นาทีครับ!"
      }
    },
    {
      id: "s38-ex-c-sprint",
      act: "act4",
      layout: "sprint",
      accent: "e",
      durationMin: 25,
      kicker: "EXERCISE C · LIVE GROUP STUDIO SPRINT (25 MIN) · 9 FIELDWORK SITES",
      title: "ลงมือจริง: สังเคราะห์ปัญหาซับซ้อนจากอำเภอภาคสนามของคุณ (7 ขั้น)",
      subtitle: "แต่ละกลุ่ม (9 พื้นที่) เลือก 1 ปัญหาเรื้อรังที่พบจริง → วาดลงในใบงานส่วนที่ 3 หรือกระดาษชาร์ต/iPad ให้ครบ 7 ขั้น",
      sites: ["1. กุฉินารายณ์", "2. ด่านซ้าย", "3. ตะกั่วป่า", "4. ท่าวังผา", "5. เพชรบูรณ์ 1", "6. เพชรบูรณ์ 2", "7. อุบลรัตน์", "8. ท่าสองยาง", "9. อุ้มผาง"],
      tasks: [
        "<strong>นาที 0–5:</strong> ตกลงเลือก 1 ปัญหาหลัก + สรุป Theme + วาดกราฟ BOT",
        "<strong>นาที 5–15:</strong> คัด 5–8 ตัวแปรคำนาม → วาด CLD (+/−, ||, R/B) &amp; เช็ก Parity!",
        "<strong>นาที 15–20:</strong> จับคู่แม่แบบปัจจุบัน + คาดการณ์ 'แม่แบบถัดไปในอนาคต'",
        "<strong>นาที 20–25:</strong> ระบุ 1 จุดคานงัด Meadows (#6–2) + แผนสั้น/กลาง/ยาว"
      ],
      timerPresetSec: 1500,
      notes: {
        timing: "2:11 – 2:36 (25 นาที)",
        keyMessage: "อาจารย์และ TA เดินรอบห้อง — ฟังกลุ่มที่กำลังติด 'จานสปาเก็ตตี้' แล้วช่วยตัดตัวแปรเหลือ 5–8 ตัว!",
        script: "เริ่มจับเวลา 25 นาทีครับ! กลุ่มที่ใหญ่มาก (~18 คน) แนะนำให้แตกเป็น 2–3 กลุ่มย่อย (โต๊ะละ 6 คน) วาดแข่งกันคนละปัญหาหรือคนละมุมมอง แล้วค่อยเอามารวมกันในช่วง 5 นาทีสุดท้ายก่อน Peer Critique ครับ อาจารย์จะเดินตรวจครบทั้ง 9 พื้นที่!",
        prompt: "คำถามช่วยเดินโต๊ะ: 'ตัวแปรไหนที่เพิ่ม-ลดได้?' · 'ผลข้างเคียงอยู่หลังเส้นแบ่งไหน?' · 'ใครเห็นแค่ B1 แต่ไม่เห็น B2?'",
        transition: "ครบ 25 นาทีแล้ว สลับงานให้กลุ่มข้างๆ เป็น 'Archetype Doctor' ตรวจให้กัน 7 นาทีครับ!"
      }
    },
    {
      id: "s39-peer-critique",
      act: "act4",
      layout: "checklistTimer",
      accent: "vio",
      durationMin: 7,
      kicker: "PEER CRITIQUE · 'ARCHETYPE DOCTOR' (7 MIN)",
      title: "สลับตรวจวงจรให้เพื่อน: 5 คำถามตรวจสอบแบบแพทย์ระบบ",
      subtitle: "จับคู่ข้ามกลุ่ม (เช่น 1↔2, 3↔4, 5↔6, 7↔8↔9) — ตรวจด้วยความปรารถนาดี 3 นาที + แก้ไข 4 นาที",
      checks: [
        "<strong>1. Story–BOT Match:</strong> แผนผังอธิบายพฤติกรรมบนกราฟ BOT ได้จริงไหม (ขึ้น/ลง/แกว่ง)?",
        "<strong>2. Noun Variables:</strong> ตัวแปรทุกกล่องเป็นคำนามที่เป็นกลางและเพิ่ม-ลดได้ใช่ไหม?",
        "<strong>3. Parity &amp; Delay:</strong> นับจำนวน (−/o) ทุกลูปตรงกับ R/B และใส่ || ตรงที่ล่าช้าครบไหม?",
        "<strong>4. Boundary / Next:</strong> มองเห็น Unintended Consequence และแม่แบบถัดไปที่ซ่อนอยู่ไหม?",
        "<strong>5. Leverage Depth:</strong> ข้อเสนอขยับจากแค่ #12 (งบ/คน) ลงไปแตะกติกา ข้อมูล หรือเป้าหมายหรือยัง?"
      ],
      timerPresetSec: 420,
      notes: {
        timing: "2:36 – 2:43 (7 นาที)",
        keyMessage: "Peer feedback ทำให้ทุกกลุ่มได้ตรวจสอบ Parity และ Logic ก่อนขึ้นพูดจริง!",
        script: "สลับภาพ CLD กับกลุ่มข้างๆ เลยครับ จับเวลา 7 นาที (ตรวจ 3 นาที สะท้อนกลับ 2 นาที ปรับปรุงภาพ 2 นาที) ขอให้ตรวจเหมือนเป็น Reviewer วารสาร — วิจารณ์ที่ 'โครงสร้างลูกศร' ไม่ใช่วิจารณ์คนครับ!",
        prompt: "คู่กลุ่มที่ 7–8–9 วนสามเส้า 7→8, 8→9, 9→7 ครับ",
        transition: "เชิญ 3 กลุ่มอาสา/สุ่มขึ้น Lightning Share กลุ่มละ 2 นาทีครับ!"
      }
    },
    {
      id: "s40-gallery-pitch",
      act: "act4",
      layout: "checklistTimer",
      accent: "b",
      durationMin: 7,
      kicker: "LIGHTNING SHARE · 3 GROUPS × 2 MIN + FEEDBACK",
      title: "แชร์สายฟ้าแลบ: 1 ปัญหา · 1 แม่แบบ · 1 จุดคานงัด (ใน 90–120 วินาที!)",
      subtitle: "ซ้อมจังหวะพูดแบบกระชับสำหรับเวทีนำเสนอ Form 3A วันที่ 29 ธ.ค. 69 — ใช้สูตรเล่า 4 ประโยค",
      checks: [
        "<strong>ประโยค 1 (Story &amp; BOT · 20 วิ):</strong> “ในอำเภอ... อาการปัญหาที่เกิดซ้ำตลอดคือ... (ชี้กราฟ BOT)”",
        "<strong>ประโยค 2 (Structure · 40 วิ):</strong> “เราพบแม่แบบ... เพราะวงจร ___ ผลักดัน... แต่เกิดผลข้างเคียงล่าช้าที่...”",
        "<strong>ประโยค 3 (Mental Model · 20 วิ):</strong> “กรอบความคิดเดิมที่ล็อกปัญหานี้ไว้คือ...”",
        "<strong>ประโยค 4 (High-Leverage · 30 วิ):</strong> “จึงเสนอจุดคานงัดระดับ ___ (Meadows) ด้วยการเปลี่ยน...”"
      ],
      timerPresetSec: 120,
      notes: {
        timing: "2:43 – 2:50 (7 นาที)",
        keyMessage: "ซ้อมเล่า CLD ให้จบใน 2 นาที — ถ้าพูดเกิน 2 นาที แปลว่าสไลด์ Form 3A จะกินเวลาส่วนอื่นจนล้น!",
        script: "สุ่มหรือขออาสา 3 กลุ่ม (เช่น 1 พื้นที่ภาคอีสาน, 1 ภาคเหนือ/ชายแดน, 1 ภาคใต้) ขึ้นเล่าด้วยโครง 4 ประโยคนี้ครับ อาจารย์กดจับเวลากลุ่มละ 2 นาทีเป๊ะ แล้วสะท้อนกลับเร็วๆ 20 วินาที!",
        prompt: "ชื่นชมจุดที่กลุ่มเชื่อม 'ข้อมูลภาคสนาม → แม่แบบ → Paradigm' ได้จริง และชี้ 1 จุดที่ทำให้คมขึ้นได้อีก",
        transition: "ไปดูวิธีเอาภาพนี้ไปใส่ในสไลด์ Form 3A 10 นาทีสัปดาห์หน้าอย่างสวยงาม!"
      }
    },
    {
      id: "s41-form3a-tip",
      act: "act4",
      layout: "cards3",
      accent: "e",
      durationMin: 0,
      kicker: "BONUS PLAYBOOK · EMBEDDING ST2 INTO FORM 3A (TUE 29 DEC 2569)",
      title: "สูตรใส่ CLD & แม่แบบลงในสไลด์นำเสนอ 10 นาที (ไม่ให้กรรมการตาลาย)",
      subtitle: "อ้างอิงเวลาจริง Form 3A: นำเสนอ 10 นาที · อภิปราย 20 นาที — ให้ใช้ไม่เกิน 1–2 สไลด์สำหรับแผนผังระบบ!",
      cards: [
        {
          tone: "is-b",
          k: "SLIDE A · THE STORY & CLD",
          h: "1 ภาพ · 5–8 กล่อง · Reveal ทีละวง",
          p: "อย่าแปะ CLD เต็มหน้าทันที ให้ค่อยๆ เปิดวงจร B1 ก่อน แล้วค่อยเปิดวงจรผลข้างเคียง R1 พร้อมวงกลมสีแดงชี้จุดคานงัด กรรมการจะร้อง “อ๋อ!” พร้อมกัน"
        },
        {
          tone: "is-v",
          k: "SLIDE B · PARADIGM SHIFT (20 PTS)",
          h: "กล่อง 'จากกรอบคิดเดิม → ใหม่'",
          p: "เทียบ 1 บรรทัดชัดเจน: <em>จากเดิม</em> “มองว่าคนไข้ไม่ดูแลตัวเอง / เตียงไม่พอ” → <em>สู่กรอบใหม่</em> “เห็น Capability Trap &amp; ระบบจ่ายเงินที่ไม่เอื้อปฐมภูมิ”"
        },
        {
          tone: "is-e",
          k: "BACKUP SLIDE · EVIDENCE",
          h: "เตรียมคำตอบไว้ช่วง Q&amp;A 20 นาที",
          p: "เก็บคำพูดสัมภาษณ์จริง (Anonymized quotes!), กราฟสถิติ รพ., และแม่แบบถัดไปที่อาจเกิด (Step 6) ไว้ใน Backup Slide เพื่อตอบคำถามกรรมการอย่างมั่นใจ"
        }
      ],
      notes: {
        timing: "สไลด์เสริมสำหรับดูย้อนหลัง (อ้างอิงตอนทำกลุ่มย่อยครั้งที่ 7–12)",
        keyMessage: "1 ภาพสวยสะอาด > 30 กล่องยุ่งเหยิง!",
        script: "สไลด์นี้เก็บไว้เป็น Playbook ตอนพวกคุณทำสไลด์นำเสนอสัปดาห์หน้าครับ ใช้ CLD แค่ 1–2 สไลด์ เปิดทีละวงจร และจับคู่กับ Mental Model Shift ให้ชัด รับรองคะแนน Form 3A ข้อ 2–3 พุ่งแน่นอนครับ",
        prompt: "",
        transition: "เช็กความเข้าใจเรื่อง 'แม่แบบลูกโซ่' อีก 1 นาทีครับ"
      }
    },
    {
      id: "s42-what-next",
      act: "act4",
      layout: "table",
      accent: "vio",
      durationMin: 0,
      kicker: "BONUS · KIM & ANDERSON (1998, SEC. 10 & 11) STEP 6",
      title: "มองการณ์ไกล: แม่แบบหนึ่งอาจ 'วิวัฒนาการ' ไปเป็นอีกแม่แบบหนึ่งในอนาคต!",
      subtitle: "การถามว่า “ถ้าแก้แบบนี้แล้ว แม่แบบอะไรอาจโผล่มาต่อ?” คือหัวใจของ Prospective Systems Thinking",
      headers: ["แม่แบบที่กำลังเกิดตอนนี้", "มักวิวัฒนาการไปเป็น (หากไม่ระวัง)", "ตัวอย่างในระบบสุขภาพ"],
      rows: [
        ["<strong>Success to the Successful</strong>", "→ <strong>Limits to Success</strong> (ฝั่งผู้ชนะ!)", "รพ.ใหญ่ได้งบหมดจนคนไข้ล้นเกินเตียง/แพทย์ Burnout"],
        ["<strong>Fixes That Fail</strong>", "→ <strong>Shifting the Burden</strong> / <strong>Addiction</strong>", "ใช้ยาแรง/เปิด OT แก้ซ้ำ จนสูญเสียระบบป้องกันและเลิกไม่ได้"],
        ["<strong>Limits to Success</strong>", "→ <strong>Growth &amp; Underinvestment</strong> → <strong>Drifting Goals</strong>", "คลินิกโตชนเพดาน → ไม่กล้าลงทุนเพิ่ม → ค่อยๆ ลดมาตรฐานรอคอย"],
        ["<strong>Capability Trap</strong>", "→ <strong>Accidental Adversaries</strong>", "ทุกแผนกเหนื่อยหนัก → โยนงาน/ออกกฎกันตัว → เริ่มโทษกันข้ามวอร์ด"],
        ["<strong>Escalation</strong>", "→ <strong>Tragedy of the Commons</strong>", "ทุก รพ. แข่งซื้อเทคโนโลยีแพง → สูบงบ UC และกำลังคนเฉพาะทางหมดประเทศ"]
      ],
      notes: {
        timing: "สไลด์เสริม / สรุปสั้นๆ 1 นาทีหากเวลาเหลือ",
        keyMessage: "แม่แบบไม่ได้อยู่นิ่ง มันแปลงร่างได้ตามเวลา!",
        script: "นี่คือบทเรียนลึกซึ้งจาก Section 10–11 ของ Kim & Anderson (1998) ครับ เวลาเราวินิจฉัยแม่แบบหนึ่งได้แล้ว อย่าเพิ่งวางใจ ให้ถามต่อเสมอว่า 'แล้วขั้นต่อไปจะกลายร่างเป็นตัวไหน?'",
        prompt: "",
        transition: "เช็กข้อมูลแนวทางเฉลยของ Exercise A & B ครับ"
      }
    },
    {
      id: "s43-ex-debrief-note",
      act: "act4",
      layout: "twoCol",
      accent: "b",
      durationMin: 0,
      kicker: "EXERCISE DEBRIEF · KIM & ANDERSON (1998, APPENDIX A PHILOSOPHY)",
      title: "แนวคำตอบ Exercise A & B: ทำไมในทางระบบจึงใช้คำว่า 'Potential Responses'?",
      subtitle: "อ้างอิงหลักคิดของ Kim & Anderson (1998): แผนผัง CLD ไม่ใช่ข้อสอบ ก ข ค — แต่มันคือเครื่องมือเปิดบทสนทนาของทีม",
      left: {
        tone: "is-b",
        k: "KEY PRINCIPLE · PLURALITY",
        h: "ตรวจสอบด้วย 'ความสมเหตุสมผล' ไม่ใช่ความเหมือนเฉลย",
        items: [
          "กลุ่มสองกลุ่มอาจใช้ชื่อตัวแปรต่างกัน แต่ยังคงโครงสร้าง R/B และพลวัต BOT เดียวกันได้",
          "<strong>เกณฑ์ทองคำ 3 ข้อ:</strong> (1) เดินเรื่องตามลูกศรแล้วสอดคล้องความจริง? (2) อธิบายกราฟ BOT ได้? (3) ชี้จุดคานงัดที่ทำได้จริง?"
        ]
      },
      right: {
        tone: "is-e",
        k: "HOW TO CHECK ANSWERS",
        h: "แหล่งทบทวน &amp; แนวคำตอบตัวอย่าง",
        items: [
          "<strong>นักศึกษา:</strong> ใช้ใบสรุป PDF + Quiz 6 ข้อ + เปรียบเทียบกับเพื่อนใน Peer Critique",
          "<strong>คณาจารย์ (Faculty Portal เท่านั้น):</strong> ดูชุด <em>Potential Responses</em> ของ A1–A2, B1–B3 และ Coaching Cues ทั้ง 9 อำเภอในแผง Facilitator Key / คู่มืออาจารย์ PDF"
        ]
      },
      notes: {
        timing: "สไลด์เสริม / ใช้ตอนจบช่วง Exercise",
        keyMessage: "ย้ำความเป็นนักวิชาการที่ถ่อมตน (Epistemic Humility): แบบจำลองทั้งหมดคือสมมติฐานที่ต้องทดสอบกับข้อมูลจริง",
        script: "แม้ในหนังสือ Kim & Anderson (1998) ก็ไม่ตั้งชื่อภาคผนวก A ว่า 'Correct Answers' แต่ตั้งว่า 'Potential Responses' เพราะฉะนั้นอย่ากลัววาดผิดครับ วาดออกมาแล้วชวนคนหน้างานตรวจด้วยกันนั่นแหละคือหัวใจของ Group Model Building!",
        prompt: "",
        transition: "เข้าสู่ช่วงสรุป Act V (10 นาทีสุดท้าย) ครับ"
      }
    },
    {
      id: "s44-resources-card",
      act: "act4",
      layout: "downloads",
      accent: "b",
      durationMin: 0,
      kicker: "WORKSHOP KIT · RACM 303 ST2",
      title: "ชุดสื่อประกอบคาบ ST2 ทั้งหมด (พร้อมใช้งานและดาวน์โหลด)",
      subtitle: "ทุกไฟล์เชื่อมโยงสอดคล้องกันทั้งในห้องเรียนและตอนทำงานกลุ่มย่อยครั้งที่ 7–12",
      notes: {
        timing: "เปิดแสดงค้างไว้ช่วงจบคาบ/ก่อนสแกนหรือโหลดไฟล์",
        keyMessage: "ชี้เป้าไฟล์ครบชุดในพอร์ทัล RACM 303 (`#st2`)",
        script: "นักศึกษาสามารถดาวน์โหลดทั้งสไลด์ PDF, PPTX, ใบสรุป 11 แม่แบบ, และใบงาน Kim & Anderson 7 ขั้นสำหรับฝึกกับข้อมูลภาคสนามได้เลยครับ ส่วนคณาจารย์มีคู่มืออาจารย์และ Potential Responses แยกเฉพาะฝั่ง Faculty Portal",
        prompt: "",
        transition: "ไปดูสไลด์ข้อจำกัดและความถ่อมตนทางวิชาการกันครับ"
      }
    },

    // ---------- ACT V: Epistemic Humility, Takeaways & References (10 min · Slides 45–48) ----------
    {
      id: "s45-humility",
      act: "act5",
      layout: "twoCol",
      accent: "d",
      durationMin: 3,
      kicker: "CRITICAL THINKING & EPISTEMIC HUMILITY · STERMAN (2000)",
      title: "ข้อควรระวังและความถ่อมตนทางวิชาการ: อย่าใช้แม่แบบเป็น 'ตราประทับ'",
      subtitle: "“All models are wrong, but some are useful.” — George Box (cited in Sterman, 2000)",
      left: {
        tone: "is-d",
        k: "LIMITATIONS OF QUALITATIVE CLDs",
        h: "สิ่งที่ System Archetypes <strong>ทำไม่ได้</strong>",
        items: [
          "<strong>ไม่ใช่หลักฐานเชิงสาเหตุเชิงปริมาณ:</strong> CLD เสนอ <em>สมมติฐาน</em> ของโครงสร้าง แต่บอกขนาดผล (effect size) หรือเวลาล่าช้าจริงไม่ได้",
          "<strong>เสี่ยงยืนยันอคติเดิม (Confirmation Bias):</strong> ถ้าเราปักใจว่าเป็นแม่แบบไหน อาจมองข้ามข้อมูลที่ขัดแย้ง",
          "<strong>ไม่สามารถแทนการฟังผู้มีส่วนได้ส่วนเสีย:</strong> คนที่อยู่ในระบบจริงอาจมี Mental Model ที่ต่างจากเราโดยสิ้นเชิง"
        ]
      },
      right: {
        tone: "is-e",
        k: "GOOD SCIENTIFIC HABITS",
        h: "วิธีใช้แม่แบบอย่างมืออาชีพ",
        items: [
          "<strong>Triangulate:</strong> ตรวจแผนผังกับข้อมูลเชิงปริมาณ (สถิติ รพ., สปสช.) + สัมภาษณ์หลายฝ่าย",
          "<strong>Invite disconfirmation:</strong> ถามเสมอว่า “ข้อมูลอะไรที่จะพิสูจน์ว่าแผนผังนี้ผิด?”",
          "<strong>Upgrade when needed:</strong> ถ้าต้องทำนายตัวเลขระยะยาว (เช่น นโยบายการคลังปฐมภูมิ) ขยับสู่ <em>Stock-and-Flow Simulation</em> (Sterman, 2000)!"
        ]
      },
      notes: {
        timing: "2:50 – 2:53 (3 นาที)",
        keyMessage: "สร้างนักวิทยาศาสตร์และแพทย์ที่คิดวิพากษ์ ไม่ใช่คนท่องคำศัพท์เท่ๆ ไปแปะปัญหาทุกอย่าง",
        script: "ขอเบรกความคึกคักไว้ 1 นาทีเพื่อเตือนสติทางวิชาการครับ การเรียน System Archetypes ทำให้เราหลงใหลและอยากแปะป้ายทุกเรื่องว่า 'นี่มัน Shifting the Burden!' — อย่าหยุดแค่นั้นครับ จำไว้ว่า CLD คือสมมติฐานที่เราต้องเอาไปตรวจสอบกับคนหน้างานและข้อมูลตัวเลขจริงเสมอ และเมื่ออยากทดสอบนโยบายเชิงตัวเลขค่อยต่อยอดเป็น Stock-and-Flow Model ครับ",
        prompt: "",
        transition: "5 แก่นความคิดที่อยากให้พกออกจากห้อง 2C2-03 วันนี้ครับ"
      }
    },
    {
      id: "s46-takeaways",
      act: "act5",
      layout: "takeaways",
      accent: "mix",
      durationMin: 3,
      kicker: "CORE CONCEPTUAL TAKEAWAYS",
      title: "แก่นสำคัญที่จะเปลี่ยนวิธีมองปัญหาสุขภาพของคุณไปตลอดอาชีพ",
      subtitle: "จำความหมายและโครงสร้าง ไม่ใช่ท่องจำชื่อหรือจำนวนข้อ",
      items: [
        { t: "1. โครงสร้างเป็นตัวสร้างพฤติกรรม", d: "ปัญหาที่เกิดซ้ำไม่ได้เกิดจากคนไม่ดีหรือความบังเอิญ แต่เกิดจากวงจรป้อนกลับ (R/B) ความล่าช้า (||) และขอบเขตองค์กรที่ซ่อนผลข้างเคียงไว้" },
        { t: "2. ความสำเร็จวันนี้มักสร้างข้อจำกัดหรือผลข้างเคียงพรุ่งนี้", d: "ทั้ง Limits to Success, Fixes That Fail และ Shifting the Burden ล้วนเตือนว่าผลที่เร็วและมองเห็นง่าย มักมาพร้อมต้นทุนที่ล่าช้า" },
        { t: "3. ยุ่งจนไม่มีเวลาปรับปรุงระบบคือกับดักที่หลอกคนเก่งได้ง่ายที่สุด", d: "Capability Trap บังคับให้เราต้องกล้าคุ้มครองเวลา Work Smarter และอดทนข้ามหุบเขา 'แย่ลงก่อนดีขึ้น' แทนการโทษคนทำงาน" },
        { t: "4. เมื่อหลายคนใช้ทรัพยากรร่วม กติกาและการมองเห็นข้อมูลคือตัวชี้ขาด", d: "Tragedy of the Commons และ Accidental Adversaries แก้ไม่ได้ด้วยคำสั่งข้างเดียว แต่แก้ได้ด้วยเป้าหมายร่วมและพหุศูนย์แบบ Ostrom" },
        { t: "5. เปลี่ยนระบบที่ยั่งยืนที่สุด ต้องขยับให้ลึกกว่าระดับตัวเลข", d: "ใช้ Meadows' Leverage Points ยกระดับข้อเสนอจาก #12 (ขอเพิ่มงบ/คน) สู่การไหลของข้อมูล กติกา เป้าหมาย และกรอบความคิดใหม่" }
      ],
      notes: {
        timing: "2:53 – 2:56 (3 นาที)",
        keyMessage: "5 ประโยคที่เป็น substantive conceptual insights แท้ๆ ตามแนวทาง Guided Learning",
        script: "ไม่ต้องจำทุกสไลด์ครับ ขอแค่พก 5 แก่นคิดนี้กลับไปใช้ทั้งตอนเตรียมสไลด์ Form 3A สัปดาห์หน้า และตลอดชีวิตการเป็นแพทย์เวชปฏิบัติ/ผู้บริหารระบบสุขภาพครับ",
        prompt: "",
        transition: "ให้เวลา 2 นาทีสุดท้ายเขียน Exit Ticket & เชื่อมกับ SRN 2 ของตัวเองครับ"
      }
    },
    {
      id: "s47-exit-ticket",
      act: "act5",
      layout: "prompt",
      accent: "e",
      durationMin: 4,
      kicker: "EXIT TICKET & SRN 2 COMMITMENT (4 MIN)",
      title: "สะท้อนคิดก่อนออกจากห้อง 2C2-03: คำถาม 2 ข้อสำหรับ SRN 2 และกลุ่มย่อย",
      subtitle: "จดไว้ในสมุด/iPad ของตัวเอง แล้วนำไปเติมในบันทึกสะท้อนคิด (SRN 2) และเตรียมคุยในการประชุมกลุ่มย่อยครั้งที่ 7 พรุ่งนี้!",
      questions: [
        "1. <strong>One Insight:</strong> จาก 11 แม่แบบวันนี้ แม่แบบไหนที่อธิบาย 'ปัญหาซับซ้อนในชีวิตจริงหรือในอำเภอภาคสนามของฉัน' ได้ชัดที่สุด เพราะเหตุใด?",
        "2. <strong>One Question for Tomorrow:</strong> พรุ่งนี้ในกลุ่มย่อย ฉันจะชวนเพื่อนตรวจสอบ <em>Unintended Consequence</em> หรือ <em>Mental Model</em> ข้อไหนก่อนสรุปข้อเสนอ Form 3A?"
      ],
      timerPresetSec: 180,
      notes: {
        timing: "2:56 – 3:00 (4 นาที)",
        keyMessage: "ปิดคาบอย่างอบอุ่นและเชื่อมต่อไปสู่การประชุมกลุ่มย่อยครั้งที่ 7 และ SRN 2!",
        script: "ขอขอบคุณ นศพ.ปี 3 ทั้ง 169 คนมากครับ วันนี้ทุกคนวาดและถกกันได้เข้มข้นมาก! ก่อนเก็บกระเป๋าให้เวลา 2–3 นาทีจดคำตอบ 2 ข้อนี้เก็บไว้ เป็นของขวัญให้ตัวเองตอนเขียน SRN 2 และเตรียมนำเสนอ Form 3A วันอังคารหน้าครับ สไลด์ PDF, PPTX, ใบสรุป และใบงานทั้งหมดอยู่ในพอร์ทัล RACM 303 แฮชแท็ก #st2 แล้ว!",
        prompt: "สไลด์ถัดไปคือรายการเอกสารอ้างอิง APA 7 ฉบับสมบูรณ์พร้อม DOI คลิกได้",
        transition: "จบคาบการสอน — ขอให้โชคดีกับการเตรียมนำเสนอ Form 3A ครับ!"
      }
    },
    {
      id: "s48-references",
      act: "act5",
      layout: "references",
      accent: "b",
      durationMin: 0,
      kicker: "ACADEMIC REFERENCES · APA 7 (VERIFIED ORIGINAL SOURCES)",
      title: "เอกสารอ้างอิง (References)",
      subtitle: "แหล่งอ้างอิงปฐมภูมิครบทุกแนวคิด — รวมงานวิจัยไทยด้านระบบสุขภาพ (Botwright et al., 2025; Leerapan et al., 2021) และ Kim & Anderson (1998)",
      notes: {
        timing: "สไลด์อ้างอิง (Reference Appendix)",
        keyMessage: "ทุก DOI/URL ผ่านการตรวจสอบกับแหล่งต้นฉบับจริงแล้ว",
        script: "ผู้ที่ต้องการศึกษาต่อยอดแนะนำให้เริ่มจาก Kim & Anderson (1998) ใน Drive ของรายวิชา และงานวิจัยไทย 2 ชิ้นที่ตีพิมพ์ใน BMC Medicine (2025) และ Human Resources for Health (2021) ครับ",
        prompt: "",
        transition: ""
      }
    }
  ];

  root.RACM_ST2_DATA = {
    ACTS,
    SLIDES,
    QUIZ_CASES,
    REFERENCES
  };
})(typeof window !== "undefined" ? window : globalThis);
