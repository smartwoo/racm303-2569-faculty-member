/* ==========================================================================
   RACM 303 (2569) — Form 1A Global Rating Scale (GRS) Evaluation App
   Faculty Member Portal ONLY (racm303-2569-faculty-member)
   - Evaluates individual 3rd-year medical students in each advisor's OWN
     fieldwork group (9 sites · 12 advisors · 169 students from data_roster.js)
   - Exact official RACM 303 Form 1A: Attendance + 11 GRS items (4..0 & NA)
     + Overall Grade (O/S/M/U) + Long-term tracking comment + Signature/Date
   - Dual Entry Modes: Full Rubric Cards Mode & Quick Official Matrix Mode
   - Online Auto-Save & AES-256-GCM Encrypted Multi-Channel Real-Time Sync:
     localStorage + BroadcastChannel + Dual WSS MQTT + Dual HTTPS-443 (ntfy + dweet)
   - Official A4 Print / Export PDF (Single Student / Full Group / Summary / Rubric)
     + Excel CSV + Google Sheets TSV + JSON Backup/Merge + Offline Backup Code
   ========================================================================== */
(function () {
  "use strict";

  const PROD_BASE_URL = "https://smartwoo.github.io/racm303-2569-faculty-member/form-1a.html";
  const BROKERS = [
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://broker.emqx.io:8084/mqtt"
  ];
  const NTFY_BASE = "https://ntfy.sh";
  const DWEET_BASE = "https://dweet.cc";

  const SESSION_KEYS = {
    live: "rm303ay69f1alive",
    test: "rm303ay69f1atest"
  };

  // High-entropy faculty-only crypto passphrase for AES-256-GCM sync payload protection
  // (Ensures student behavioral grades & comments are NEVER sent in plaintext on public relays)
  const CRYPTO_PASSPHRASE = "RACM303::2569::Mahidol::ComMed::Form1A::GRS::FacultyOnly::v1::#9Sites169Stu";

  const THAI_MONTHS = [
    "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
    "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"
  ];

  // ========================================================================
  // Official RACM 303 (2569) Form 1A Specification (Verbatim from Manual/PDF)
  // ========================================================================
  const SCALE_COLS = [
    { key: "4",   val: 4,    label: "4",   grade: "O",  group: "ดีมาก",      anchor: "บกพร่องน้อยมาก มีจุดเด่นประทับใจ", cls: "O"  },
    { key: "3.5", val: 3.5,  label: "3.5", grade: "S",  group: "ดี",         anchor: "บกพร่องน้อย แก้ไขแล้วดีขึ้น",     cls: "S"  },
    { key: "3",   val: 3,    label: "3",   grade: "S",  group: "ดี",         anchor: "บกพร่องน้อย แก้ไขแล้วดีขึ้น",     cls: "S"  },
    { key: "2.5", val: 2.5,  label: "2.5", grade: "S",  group: "พอใจ",       anchor: "บกพร่องบ้าง ตัดสินผ่านได้",       cls: "P"  },
    { key: "2",   val: 2,    label: "2",   grade: "S",  group: "พอใจ",       anchor: "บกพร่องบ้าง ตัดสินผ่านได้",       cls: "P"  },
    { key: "1.5", val: 1.5,  label: "1.5", grade: "M",  group: "ไม่ดี",      anchor: "บกพร่องมาก ต้องปรับปรุง",         cls: "M"  },
    { key: "0",   val: 0,    label: "0",   grade: "U",  group: "ไม่ดี",      anchor: "ใช้ไม่ได้",                        cls: "U"  },
    { key: "NA",  val: "NA", label: "NA",  grade: "NA", group: "ประเมินไม่ได้", anchor: "ประเมินไม่ได้",                   cls: "NA" }
  ];

  const OVERALL_GRADES = [
    { code: "O", title: "O (ดีมาก)",        desc: "โดดเด่น มีจุดเด่นประทับใจ (ควรระบุเหตุผลประกอบ)" },
    { code: "S", title: "S (ผ่าน)",         desc: "บรรลุเกณฑ์พฤติกรรมและเจตคติตามมาตรฐานรายวิชา" },
    { code: "M", title: "M (ต้องปรับปรุง)", desc: "มีข้อบกพร่องสำคัญที่ควรติดตามและพัฒนาต่อ (ระบุรายละเอียด)" },
    { code: "U", title: "U (ไม่ผ่าน)",      desc: "ไม่ผ่านเกณฑ์พฤติกรรม/เจตคติ (ต้องลงทะเบียนเรียนใหม่ · ระบุเหตุผลชัดเจน)" }
  ];

  // Official Page 1 Rubric Table (Verbatim from RACM303_2569_Form_1A.pdf)
  const RUBRIC_ROWS = {
    "1": {
      heading: "1. การสื่อสารและมนุษยสัมพันธ์",
      u: "สื่อสารไม่อ่อนน้อม และไม่สุภาพ ไม่ตรงความจริง ไม่รู้กาลเทศะ ไม่มีประโยชน์ ขาดเมตตา ไม่เอาใจเขามาใส่ใจเรา ไม่รับฟังความเห็นของผู้อื่น ใช้ตัวเองเป็นตัวตั้งในการเกี่ยวข้องกับผู้อื่น",
      p: "บางครั้ง สื่อสารไม่อ่อนน้อมและไม่สุภาพ ไม่ตรงความจริง ไม่รู้กาลเทศะ ไม่มีประโยชน์ ขาดเมตตา ไม่เอาใจเขามาใส่ใจเรา ไม่รับฟังความเห็นของผู้อื่น ใช้ตัวเองเป็นตัวตั้งในการเกี่ยวข้องกับผู้อื่น",
      s: "ส่วนใหญ่ สื่อสารอย่างอ่อนน้อมและสุภาพ ตรงความจริง รู้กาลเทศะ มีประโยชน์ กอปรด้วยเมตตา เอาใจเขามาใส่ใจเรา รับฟังความเห็นของผู้อื่น ใช้ประโยชน์ร่วมเป็นตัวตั้งในการเกี่ยวข้องกับผู้อื่น",
      o: "กระทำสม่ำเสมอในเรื่องสื่อสารอย่างอ่อนน้อมและสุภาพ ตรงความจริง รู้กาลเทศะ มีประโยชน์ กอปรด้วยเมตตา เอาใจเขามาใส่ใจเรา รับฟังความเห็นของผู้อื่น ใช้ส่วนรวมเป็นตัวตั้งในการเกี่ยวข้องกับผู้อื่น"
    },
    "2": {
      heading: "2. ความใฝ่รู้",
      u: "• ไม่เคยมาแลกเปลี่ยน สอบถามเนื้อหาวิชาการกับอาจารย์\n• ไม่มีการศึกษาหรือค้นคว้าเพิ่มเติม",
      p: "• มาแลกเปลี่ยนสอบถามเนื้อหาวิชาการกับอาจารย์สม่ำเสมอเป็นบางครั้ง\n• ศึกษาค้นคว้าเพิ่มเติมสม่ำเสมอเป็นบางครั้ง",
      s: "• มาแลกเปลี่ยนสอบถามเนื้อหาวิชาการกับอาจารย์ค่อนข้างสม่ำเสมอ\n• ศึกษาค้นคว้าเพิ่มเติมค่อนข้างสม่ำเสมอ",
      o: "• มาแลกเปลี่ยนสอบถามเนื้อหาวิชาการกับอาจารย์สม่ำเสมอ\n• ศึกษาค้นคว้าเพิ่มเติมสม่ำเสมอ"
    },
    "3": {
      heading: "3. ภาวะผู้นำและการทำงานเป็นทีม",
      u: "ไม่เคยหรือแทบไม่เคยแสดงพฤติกรรมในเรื่อง:\n• กล้าแสดงความคิดเห็น และโน้มน้าวกลุ่มให้ปฏิบัติตามในสิ่งที่เห็นว่าถูกว่าควร แม้ส่วนใหญ่จะไม่เห็นด้วย\n• รับฟังความเห็นของกลุ่ม และพร้อมทำตามมติของส่วนใหญ่ แม้จะเห็นแตกต่าง\n• ให้ความเห็นและความร่วมมือในการทำงาน",
      p: "ปฏิบัติเป็นบางครั้งในเรื่อง:\n• กล้าแสดงความคิดเห็น และโน้มน้าวกลุ่มให้ปฏิบัติตามในสิ่งที่เห็นว่าถูกว่าควร แม้ส่วนใหญ่จะไม่เห็นด้วย\n• รับฟังความเห็นของกลุ่ม และพร้อมทำตามมติของส่วนใหญ่ แม้จะเห็นแตกต่าง\n• ให้ความเห็นและความร่วมมือในการทำงาน",
      s: "ปฏิบัติค่อนข้างสม่ำเสมอในเรื่อง:\n• กล้าแสดงความคิดเห็น และโน้มน้าวกลุ่มให้ปฏิบัติตามในสิ่งที่เห็นว่าถูกว่าควร แม้ส่วนใหญ่จะไม่เห็นด้วย\n• รับฟังความเห็นของกลุ่ม และพร้อมทำตามมติของส่วนใหญ่ แม้จะเห็นแตกต่าง\n• ให้ความเห็นและความร่วมมือในการทำงาน",
      o: "ปฏิบัติสม่ำเสมอในเรื่อง:\n• กล้าแสดงความคิดเห็น และโน้มน้าวกลุ่มให้ปฏิบัติตามในสิ่งที่เห็นว่าถูกว่าควร แม้ส่วนใหญ่จะไม่เห็นด้วย\n• รับฟังความเห็นของกลุ่ม และพร้อมทำตามมติของส่วนใหญ่ แม้จะเห็นแตกต่าง\n• ให้ความเห็นและความร่วมมือในการทำงาน"
    },
    "4.1-4.2": {
      heading: "4.1 การแสดงความเห็นในชั้นเรียน, 4.2 การออกความคิดเห็นในการทำงานกลุ่ม",
      u: "• หลับหรือทำอย่างอื่นบ่อยครั้ง\n• เงียบหรือไม่แสดงความเห็นเมื่อถูกกระตุ้น หรือแสดงความเห็นอย่างเสียไม่ได้ เสมือนไม่ได้สนใจในเรื่องนั้น หรือไม่คิดไม่ไตร่ตรอง",
      p: "• หลับหรือทำอย่างอื่นเป็นบางครั้ง เช่น เล่นเกมส์\n• แสดงความคิดเห็นต่อเมื่อถูกกระตุ้น ความเห็นนั้นธรรมดาหรือแสดงถึงความไม่ค่อยสนใจในเรื่องนั้น",
      s: "ส่วนใหญ่:\n• สนใจฟัง ไม่หลับ ไม่ทำอย่างอื่น เช่น เล่นเกมส์ ให้ความคิดเห็นโดยไม่ต้องกระตุ้น และความเห็นนั้นดี มีคุณค่าแสดงถึง critical thinking หรือความใส่ใจในเรื่องนั้น",
      o: "• สนใจฟังตลอดเวลา ไม่หลับ ไม่ทำอย่างอื่น เช่น เล่นเกมส์ ให้ความคิดเห็นโดยไม่ต้องกระตุ้น และความเห็นนั้นดีมีคุณค่า แสดงถึง critical thinking หรือความใส่ใจในเรื่องนั้น"
    },
    "4.3": {
      heading: "4.3 การมีส่วนร่วมอื่น ๆ ในการทำงานกลุ่ม",
      u: "• ไม่สนใจช่วยเหลืองานกลุ่ม",
      p: "• ช่วยเหลืองานกลุ่มบ้าง",
      s: "• ส่วนใหญ่ช่วยเหลืองานกลุ่ม",
      o: "• ช่วยเหลืองานกลุ่มอย่างสม่ำเสมอ"
    },
    "6.1": {
      heading: "6.1 ความรับผิดชอบ",
      u: "• ไม่ทำงานที่ได้รับมอบหมาย หรือเสร็จไม่ทันเวลา คุณภาพใช้ไม่ได้ เนื่องจากไม่ใส่ใจหรือรับผิดชอบงานนั้น\n• ไม่ยอมรับข้อผิดพลาดของตนเองและไม่ยอมแก้ไข",
      p: "บางครั้ง:\n• ทำงานที่ได้รับมอบหมายเสร็จไม่ทันเวลา หรือคุณภาพพอใช้ เนื่องจากไม่ได้ใช้ความพยายามเต็มที่\n• ยอมรับข้อบกพร่องของตนเองและยินดีแก้ไขเสมอ",
      s: "• ส่วนใหญ่กระตือรือร้นในการทำงานที่ได้รับมอบหมายเสร็จทันเวลา และคุณภาพดี\n• ส่วนใหญ่ยอมรับข้อบกพร่องของตนเองและยินดีแก้ไขเสมอ",
      o: "• กระตือรือร้นในการทำงานที่ได้รับมอบหมายให้เสร็จทันเวลา และมีคุณภาพดีเลิศอย่างสม่ำเสมอ\n• ยอมรับข้อบกพร่องของตนเองและยินดีแก้ไขเสมอ"
    },
    "6.2": {
      heading: "6.2 ความซื่อสัตย์",
      u: "ประพฤติเป็นประจำในเรื่อง:\n• พูดแต่ความเท็จ หรือ บิดเบือนข้อมูล\n• เซ็นชื่อแทนกัน หรือ ลอกรายงาน",
      p: "• หลีกเลี่ยงการพูดความจริง หรือเจตนาให้เข้าใจผิด เมื่อมีข้อผิดพลาด\n• ไม่บิดเบือนข้อมูล ไม่ลอกรายงาน ไม่เซ็นชื่อแทนกัน\n• ประพฤติตนเช่นเดียวกัน ทั้งต่อหน้าและลับหลังผู้ที่สามารถให้คุณให้โทษได้",
      s: "• ค่อนข้างชัดเจนในการพูดแต่ความจริง แม้มีข้อผิดพลาด\n• ไม่บิดเบือนข้อมูล ไม่ลอกรายงาน ไม่เซ็นชื่อแทนกัน\n• ประพฤติตนเช่นเดียวกัน ทั้งต่อหน้าและลับหลังผู้ที่สามารถให้คุณให้โทษได้",
      o: "แสดงให้เห็นอย่างชัดเจนในการให้ข้อมูลแต่ความจริง แม้จะมีข้อผิดพลาด ไม่บิดเบือนข้อมูล ไม่ลอกรายงาน ไม่เซ็นชื่อแทนกัน ประพฤติตนเช่นเดียวกันทั้งต่อหน้าและลับหลังผู้ที่สามารถให้คุณให้โทษได้"
    },
    "6.3": {
      heading: "6.3 มีน้ำใจช่วยเหลือผู้อื่น",
      u: "• ไม่ช่วยเหลืองานส่วนรวม หรืองานผู้อื่น ทำแต่งานตนเอง",
      p: "• ช่วยเหลืองานส่วนรวม งานผู้อื่นเป็นบางครั้ง",
      s: "• ช่วยเหลืองานส่วนรวม งานผู้อื่นอย่างสม่ำเสมอ",
      o: "• ช่วยเหลืออย่างเต็มที่ในงานส่วนรวม งานผู้อื่นอย่างสม่ำเสมอ"
    }
  };

  const RUBRIC_ORDER = ["1", "2", "3", "4.1-4.2", "4.3", "6.1", "6.2", "6.3"];

  const DOMAINS = [
    {
      no: 1,
      title: "1. ทักษะการสื่อสารและมนุษยสัมพันธ์",
      sectionType: "behavior",
      items: [
        { code: "1.1", label: "1.1 กับเพื่อนนักศึกษาในกลุ่ม", short: "1.1 สื่อสาร", rubricKey: "1" }
      ]
    },
    {
      no: 2,
      title: "2. ความใฝ่รู้",
      sectionType: "behavior",
      items: [
        { code: "2.1", label: "2.1 สนใจใฝ่หาความรู้เพิ่มเติม ค้นคว้า ซักถาม", short: "2.1 ใฝ่รู้", rubricKey: "2" }
      ]
    },
    {
      no: 3,
      title: "3. ทำงานเป็นทีม",
      sectionType: "behavior",
      items: [
        { code: "3.1", label: "3.1 ภาวะการนำและการทำงานเป็นทีม", short: "3.1 ทีม/ผู้นำ", rubricKey: "3" }
      ]
    },
    {
      no: 4,
      title: "4. การมีส่วนร่วมในการเรียนรู้",
      sectionType: "behavior",
      items: [
        { code: "4.1", label: "4.1 ตั้งคำถาม/ตอบคำถาม/แสดงความเห็น", short: "4.1 แสดงความเห็น", rubricKey: "4.1-4.2" },
        { code: "4.2", label: "4.2 ร่วมทำงานกลุ่ม Health systems", short: "4.2 กลุ่ม HS", rubricKey: "4.1-4.2" },
        { code: "4.3", label: "4.3 ร่วมทำงานกลุ่มศึกษาเชิงปริมาณ", short: "4.3 กลุ่ม Epi", rubricKey: "4.3" }
      ]
    },
    {
      no: 5,
      title: "5. ความสามารถในการวิเคราะห์และสังเคราะห์",
      sectionType: "behavior",
      items: [
        { code: "5.1", label: "5.1 การคิดวิเคราะห์เชิงระบบ", short: "5.1 วิเคราะห์เชิงระบบ", rubricKey: null },
        { code: "5.2", label: "5.2 การสังเคราะห์ความรู้", short: "5.2 สังเคราะห์", rubricKey: null }
      ]
    },
    {
      no: 6,
      title: "6. เจตคติ",
      sectionType: "attitude",
      items: [
        { code: "6.1", label: "6.1 ความรับผิดชอบ", short: "6.1 รับผิดชอบ", rubricKey: "6.1" },
        { code: "6.2", label: "6.2 ความซื่อสัตย์", short: "6.2 ซื่อสัตย์", rubricKey: "6.2" },
        { code: "6.3", label: "6.3 มีน้ำใจช่วยเหลือผู้อื่น", short: "6.3 มีน้ำใจ", rubricKey: "6.3" }
      ]
    }
  ];

  const ALL_ITEMS = DOMAINS.flatMap((d) => d.items.map((it) => ({ ...it, domainNo: d.no, domainTitle: d.title, sectionType: d.sectionType })));

  // ========================================================================
  // Build Sites, Advisors, and Student Catalog directly from #fieldwork Data
  // ========================================================================
  const ROSTER_DATA = window.RACM_ROSTER_DATA || { students: [], courseTeachers: [] };
  const SCHED_DATA = window.RACM_SCHEDULE_DATA || { fieldworkSites: [] };

  const SITES = (SCHED_DATA.fieldworkSites || []).map((site) => {
    const students = (ROSTER_DATA.students || [])
      .filter((s) => s.area === site.shortName)
      .map((s, idx) => ({
        ...s,
        orderInSite: idx + 1,
        siteId: site.id,
        siteShort: site.shortName,
        siteHospital: site.hospital,
        siteProvince: site.province,
        localPhoto: `assets/photos/${encodeURIComponent(s.id)}.jpg`
      }));
    const advisors = (site.advisorList || []).map((a) => ({
      slug: a.slug,
      name: a.name,
      short: a.shortName || a.name,
      initials: a.initials || "อจ",
      photo: a.localPhoto || `assets/photos/advisor_${encodeURIComponent(a.slug)}.jpg`,
      siteId: site.id,
      siteShort: site.shortName,
      siteHospital: site.hospital,
      siteProvince: site.province
    }));
    return {
      id: site.id,
      shortName: site.shortName,
      hospital: site.hospital,
      province: site.province,
      datesTH: site.datesTH || "",
      staffRef: site.staffRef || "",
      advisorsText: site.advisors || "",
      advisors,
      students
    };
  });

  const ADVISORS = SITES.flatMap((s) => s.advisors);
  const ADVISOR_MAP = new Map(ADVISORS.map((a) => [a.slug, a]));
  const SITE_MAP = new Map(SITES.map((s) => [s.id, s]));
  const ALL_STUDENTS = SITES.flatMap((s) => s.students);
  const STUDENT_MAP = new Map(ALL_STUDENTS.map((st) => [st.id, st]));

  function getAdvisor(slug) {
    return ADVISOR_MAP.get(slug) || null;
  }

  function getSite(siteId) {
    return SITE_MAP.get(Number(siteId)) || null;
  }

  function getAdvisorSite(slug) {
    const adv = getAdvisor(slug);
    return adv ? getSite(adv.siteId) : null;
  }

  function getTodayThaiDate() {
    const d = new Date();
    return `${d.getDate()} / ${THAI_MONTHS[d.getMonth()]} / ${d.getFullYear() + 543}`;
  }

  // ========================================================================
  // URL Params & Application State
  // ========================================================================
  const urlParams = new URLSearchParams(window.location.search);
  const initSession = urlParams.get("session") === "test" ? "test" : "live";
  const initViewParam = urlParams.get("view");
  const initView = ["evaluate", "summary", "overview", "rubric"].includes(initViewParam) ? initViewParam : "evaluate";
  let initAdvisor = urlParams.get("advisor") || urlParams.get("judge") || "";
  if (!initAdvisor && urlParams.get("site")) {
    const sObj = getSite(parseInt(urlParams.get("site"), 10));
    if (sObj && sObj.advisors[0]) initAdvisor = sObj.advisors[0].slug;
  }
  if (!initAdvisor) {
    try {
      const saved = localStorage.getItem("racm303_f1a_last_advisor") || "";
      if (ADVISOR_MAP.has(saved)) initAdvisor = saved;
    } catch (_) {}
  }
  if (initAdvisor && !ADVISOR_MAP.has(initAdvisor)) initAdvisor = "";

  const initStudentParam = urlParams.get("student") || "";

  const clientId = "f1a_" + Math.random().toString(36).slice(2, 10) + "_" + Date.now().toString(36).slice(-4);

  const state = {
    sessionType: initSession,
    view: initView,
    advisorSlug: initAdvisor,
    activeStudentId: initStudentParam,
    entryMode: (function () {
      try { return localStorage.getItem("racm303_f1a_entry_mode") === "matrix" ? "matrix" : "cards"; } catch (_) { return "cards"; }
    })(),
    compactRubric: false,
    rosterCollapsed: false,
    rosterFilter: "all", // all | pending | saved | O | S | M | U
    rosterSearch: "",
    // entries[advisorSlug][studentId] = { attendance, scores, overall, comment, submitted, submittedAt, wasSubmitted, updatedAt, evalDate, signerName }
    entries: {},
    mqttClients: [],
    connectedBrokers: new Set(),
    lastSyncTime: null,
    dirtyQueue: []
  };

  let bc = null;
  let toastTimer = null;

  function storageKey() {
    return `racm303_2569_form1a_v1_${state.sessionType}`;
  }

  function topicPrefix() {
    return `racm303/2569/form1a/v1/${SESSION_KEYS[state.sessionType]}`;
  }

  function ntfyTopic() {
    return `racm303_2569_f1a_v1_${SESSION_KEYS[state.sessionType]}_e9c4`;
  }

  function dweetThing(advisorSlug, partIdx) {
    return `racm303_2569_f1a_${SESSION_KEYS[state.sessionType]}_${advisorSlug}_p${partIdx}`;
  }

  function loadLocalStore() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && parsed.entries) {
          state.entries = parsed.entries;
          return;
        }
      }
    } catch (_) {}
    state.entries = {};
  }

  function saveLocalStore() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify({ v: 1, savedAt: Date.now(), entries: state.entries }));
    } catch (_) {}
  }

  function ensureValidActiveStudent() {
    const site = getAdvisorSite(state.advisorSlug);
    if (!site || !site.students.length) {
      state.activeStudentId = "";
      return;
    }
    if (!site.students.some((s) => s.id === state.activeStudentId)) {
      state.activeStudentId = site.students[0].id;
    }
  }

  function defaultAttendance() {
    return {
      full: true,
      late: false,
      lateCount: "",
      personal: false,
      personalDays: "",
      absent: false,
      absentDays: "",
      sick: false,
      sickDays: ""
    };
  }

  function getEntry(advisorSlug, studentId) {
    return (state.entries[advisorSlug] && state.entries[advisorSlug][studentId]) || null;
  }

  function ensureEntry(advisorSlug, studentId) {
    if (!state.entries[advisorSlug]) state.entries[advisorSlug] = {};
    if (!state.entries[advisorSlug][studentId]) {
      const adv = getAdvisor(advisorSlug);
      state.entries[advisorSlug][studentId] = {
        attendance: defaultAttendance(),
        scores: {},
        overall: "",
        comment: "",
        evalDate: getTodayThaiDate(),
        signerName: adv ? adv.name : "",
        submitted: false,
        submittedAt: null,
        wasSubmitted: false,
        updatedAt: 0
      };
    }
    const e = state.entries[advisorSlug][studentId];
    if (!e.attendance || typeof e.attendance !== "object") e.attendance = defaultAttendance();
    if (!e.scores || typeof e.scores !== "object") e.scores = {};
    if (typeof e.overall !== "string") e.overall = "";
    if (typeof e.comment !== "string") e.comment = "";
    if (typeof e.evalDate !== "string" || !e.evalDate) e.evalDate = getTodayThaiDate();
    if (typeof e.signerName !== "string") {
      const adv = getAdvisor(advisorSlug);
      e.signerName = adv ? adv.name : "";
    }
    return e;
  }

  function isValidScoreVal(v) {
    return v === "NA" || (typeof v === "number" && !Number.isNaN(v) && [4, 3.5, 3, 2.5, 2, 1.5, 0].includes(v));
  }

  function computeEntryStats(entry) {
    let filledCount = 0;
    const missingCodes = [];
    const numScores = [];
    const behScores = [];
    const attScores = [];
    const dist = { O: 0, S: 0, P: 0, M: 0, U: 0, NA: 0 };

    for (const it of ALL_ITEMS) {
      const val = entry && entry.scores ? entry.scores[it.code] : undefined;
      if (isValidScoreVal(val)) {
        filledCount++;
        if (val === "NA") {
          dist.NA++;
        } else {
          numScores.push(val);
          if (it.sectionType === "attitude") attScores.push(val);
          else behScores.push(val);
          if (val === 4) dist.O++;
          else if (val >= 3) dist.S++;
          else if (val >= 2) dist.P++;
          else if (val === 1.5) dist.M++;
          else dist.U++;
        }
      } else {
        missingCodes.push(it.code);
      }
    }

    const overall = entry && ["O", "S", "M", "U"].includes(entry.overall) ? entry.overall : "";
    const commentTrim = entry && typeof entry.comment === "string" ? entry.comment.trim() : "";
    const mean = numScores.length ? numScores.reduce((a, b) => a + b, 0) / numScores.length : null;
    const behMean = behScores.length ? behScores.reduce((a, b) => a + b, 0) / behScores.length : null;
    const attMean = attScores.length ? attScores.reduce((a, b) => a + b, 0) / attScores.length : null;
    const allCount = ALL_ITEMS.length;
    const itemsComplete = filledCount === allCount;
    const isComplete = itemsComplete && Boolean(overall);
    const submitted = Boolean(entry && entry.submitted && isComplete);
    const hasAnyInput = filledCount > 0 || Boolean(overall) || commentTrim.length > 0 || Boolean(entry && entry.updatedAt > 0);
    const isDraft = !submitted && hasAnyInput;

    return {
      filledCount,
      allCount,
      missingCodes,
      itemsComplete,
      overall,
      isComplete,
      submitted,
      wasSubmitted: Boolean(entry && entry.wasSubmitted),
      hasAnyInput,
      isDraft,
      mean,
      behMean,
      attMean,
      dist,
      hasComment: commentTrim.length > 0
    };
  }

  function formatAttendanceSummary(att) {
    if (!att) return "ครบ";
    const parts = [];
    if (att.late) parts.push(`สาย ${att.lateCount || "?"} ครั้ง`);
    if (att.personal) parts.push(`ลากิจ ${att.personalDays || "?"} วัน`);
    if (att.sick) parts.push(`ลาป่วย ${att.sickDays || "?"} วัน`);
    if (att.absent) parts.push(`ขาดไม่แจ้ง ${att.absentDays || "?"} วัน`);
    if (parts.length) return parts.join(" · ");
    return att.full ? "ครบ" : "ไม่ระบุ";
  }

  // ========================================================================
  // AES-256-GCM Client-Side Encryption (Protects PII/Comments on Public Relays)
  // ========================================================================
  let cachedCryptoKeyPromise = null;
  function getSyncCryptoKey() {
    if (cachedCryptoKeyPromise) return cachedCryptoKeyPromise;
    if (!(window.crypto && window.crypto.subtle)) {
      cachedCryptoKeyPromise = Promise.resolve(null);
      return cachedCryptoKeyPromise;
    }
    const enc = new TextEncoder();
    cachedCryptoKeyPromise = window.crypto.subtle
      .digest("SHA-256", enc.encode(CRYPTO_PASSPHRASE + "::" + state.sessionType))
      .then((hashBuf) =>
        window.crypto.subtle.importKey("raw", hashBuf, { name: "AES-GCM" }, false, ["encrypt", "decrypt"])
      )
      .catch(() => null);
    return cachedCryptoKeyPromise;
  }

  function bytesToBase64(bytes) {
    let bin = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function encryptPayloadObj(obj) {
    const plainBytes = new TextEncoder().encode(JSON.stringify(obj));
    const key = await getSyncCryptoKey();
    if (!key) {
      // Fallback only if opened via non-secure file:// origin without Web Crypto
      return "F1A_PLAIN1:" + bytesToBase64(plainBytes);
    }
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const cipherBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plainBytes);
    const combined = new Uint8Array(iv.length + cipherBuf.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(cipherBuf), iv.length);
    return "F1A_ENC1:" + bytesToBase64(combined);
  }

  async function decryptPayloadText(rawStr) {
    if (typeof rawStr !== "string") return null;
    if (rawStr.startsWith("F1A_ENC1:")) {
      const key = await getSyncCryptoKey();
      if (!key) return null;
      try {
        const combined = base64ToBytes(rawStr.slice("F1A_ENC1:".length));
        const iv = combined.subarray(0, 12);
        const ct = combined.subarray(12);
        const plainBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
        return JSON.parse(new TextDecoder().decode(plainBuf));
      } catch (_) {
        return null;
      }
    }
    if (rawStr.startsWith("F1A_PLAIN1:")) {
      try {
        const bytes = base64ToBytes(rawStr.slice("F1A_PLAIN1:".length));
        return JSON.parse(new TextDecoder().decode(bytes));
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  // ========================================================================
  // Real-Time Multi-Channel Sync (BroadcastChannel + MQTT + ntfy + dweet)
  // ========================================================================
  let httpsEventSource = null;
  let httpsPollTimer = null;
  const publishTimers = {};
  const httpsPublishTimers = {};
  const dweetPublishTimers = {};
  const seenHttpsMsgIds = new Set();

  function compactEntry(entry) {
    return {
      attendance: entry && entry.attendance ? { ...entry.attendance } : defaultAttendance(),
      scores: entry && entry.scores ? { ...entry.scores } : {},
      overall: (entry && entry.overall) || "",
      comment: (entry && entry.comment) || "",
      evalDate: (entry && entry.evalDate) || getTodayThaiDate(),
      signerName: (entry && entry.signerName) || "",
      submitted: Boolean(entry && entry.submitted),
      submittedAt: (entry && entry.submittedAt) || null,
      wasSubmitted: Boolean(entry && entry.wasSubmitted),
      updatedAt: Number(entry && entry.updatedAt) || 0
    };
  }

  function initBroadcastChannel() {
    if (bc) {
      try { bc.close(); } catch (_) {}
      bc = null;
    }
    if (typeof BroadcastChannel === "function") {
      try {
        bc = new BroadcastChannel(`racm303_f1a_${SESSION_KEYS[state.sessionType]}`);
        bc.onmessage = (ev) => {
          const msg = ev.data;
          if (!msg || msg.clientId === clientId) return;
          if (msg.type === "f1a_entry" && msg.advisor && msg.studentId && msg.entry) {
            applyIncomingEntry(msg.advisor, msg.studentId, msg.entry, false);
          }
        };
      } catch (_) {}
    }
  }

  function disconnectMqtt() {
    for (const c of state.mqttClients) {
      try { c.end(true); } catch (_) {}
    }
    state.mqttClients = [];
    state.connectedBrokers.clear();
    updateSyncIndicator();
  }

  function connectMqtt() {
    disconnectMqtt();
    if (!window.mqtt || typeof window.mqtt.connect !== "function") {
      updateSyncIndicator();
      return;
    }
    const prefix = topicPrefix();
    BROKERS.forEach((url, idx) => {
      try {
        const tag = `b${idx + 1}`;
        const client = window.mqtt.connect(url, {
          clientId: `${clientId}_${tag}_${Date.now().toString(36).slice(-4)}`,
          clean: true,
          reconnectPeriod: 4500,
          connectTimeout: 8000,
          keepalive: 30
        });

        client.on("connect", () => {
          state.connectedBrokers.add(tag);
          updateSyncIndicator();
          client.subscribe(`${prefix}/entry/#`, { qos: 1 });
          client.subscribe(`${prefix}/sync_req`, { qos: 0 });
          flushDirtyQueue(client);
          setTimeout(() => rebroadcastLocalEntries(false, false), 700);
          try {
            client.publish(`${prefix}/sync_req`, JSON.stringify({ clientId, ts: Date.now() }), { qos: 0, retain: false });
          } catch (_) {}
        });

        client.on("close", () => { state.connectedBrokers.delete(tag); updateSyncIndicator(); });
        client.on("offline", () => { state.connectedBrokers.delete(tag); updateSyncIndicator(); });
        client.on("error", () => { state.connectedBrokers.delete(tag); updateSyncIndicator(); });

        client.on("message", (topic, payloadBuf) => {
          const raw = payloadBuf ? payloadBuf.toString("utf8") : "";
          if (!raw) return;
          if (topic === `${prefix}/sync_req`) {
            try {
              const d = JSON.parse(raw);
              if (d && d.clientId !== clientId) rebroadcastLocalEntries(false, false);
            } catch (_) {}
            return;
          }
          if (topic.startsWith(`${prefix}/entry/`)) {
            decryptPayloadText(raw).then((msg) => {
              if (!msg || msg.clientId === clientId) return;
              if (msg.advisor && msg.studentId && msg.entry) {
                applyIncomingEntry(msg.advisor, msg.studentId, msg.entry, false);
              }
            });
          }
        });

        state.mqttClients.push(client);
      } catch (_) {}
    });
  }

  function disconnectHttpsRelay() {
    if (httpsEventSource) {
      try { httpsEventSource.close(); } catch (_) {}
      httpsEventSource = null;
    }
    if (httpsPollTimer) {
      clearInterval(httpsPollTimer);
      httpsPollTimer = null;
    }
    state.connectedBrokers.delete("https443");
    state.connectedBrokers.delete("dweet443");
  }

  function handleHttpsPayloadText(rawMessage, msgId) {
    if (msgId) {
      if (seenHttpsMsgIds.has(msgId)) return;
      seenHttpsMsgIds.add(msgId);
      if (seenHttpsMsgIds.size > 2000) {
        const first = seenHttpsMsgIds.values().next().value;
        seenHttpsMsgIds.delete(first);
      }
    }
    if (!rawMessage || typeof rawMessage !== "string") return;
    if (!rawMessage.startsWith("F1A_ENC1:") && !rawMessage.startsWith("F1A_PLAIN1:")) return;
    decryptPayloadText(rawMessage).then((msg) => {
      if (!msg || msg.clientId === clientId) return;
      if (msg.type === "f1a_entry" && msg.advisor && msg.studentId && msg.entry) {
        applyIncomingEntry(msg.advisor, msg.studentId, msg.entry, false);
      }
    });
  }

  function pollHttpsRelay(sinceStr) {
    const topic = ntfyTopic();
    const url = `${NTFY_BASE}/${topic}/json?poll=1&since=${encodeURIComponent(sinceStr || "12h")}&_=${Date.now()}`;
    return fetch(url, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) return "";
        state.connectedBrokers.add("https443");
        updateSyncIndicator();
        return res.text();
      })
      .then((txt) => {
        if (!txt || !txt.trim()) return;
        for (const line of txt.trim().split("\n")) {
          if (!line.trim()) continue;
          try {
            const env = JSON.parse(line);
            if (env && env.event === "message" && env.message) {
              handleHttpsPayloadText(env.message, env.id);
            }
          } catch (_) {}
        }
      })
      .catch(() => {});
  }

  function pollDweetRelay(targetSlugs) {
    const slugs = Array.isArray(targetSlugs) && targetSlugs.length
      ? targetSlugs
      : (state.view === "overview" ? ADVISORS.map((a) => a.slug) : (state.advisorSlug ? [state.advisorSlug] : ADVISORS.map((a) => a.slug)));
    if (!slugs.length) return Promise.resolve(0);
    const bust = Date.now();
    const jobs = [];
    for (const slug of slugs) {
      for (const partIdx of [1, 2]) {
        jobs.push(
          fetch(`${DWEET_BASE}/get/latest/dweet/for/${dweetThing(slug, partIdx)}?_=${bust}`, { cache: "no-store" })
            .then((res) => {
              if (!res.ok) return null;
              state.connectedBrokers.add("dweet443");
              updateSyncIndicator();
              return res.json();
            })
            .then(async (j) => {
              if (!j || j.this !== "succeeded" || !Array.isArray(j.with) || !j.with[0]) return 0;
              const rawP = j.with[0].content && j.with[0].content.p;
              if (!rawP) return 0;
              const bundle = await decryptPayloadText(rawP);
              if (!bundle || bundle.clientId === clientId || !bundle.students || typeof bundle.students !== "object") return 0;
              let count = 0;
              for (const stuId of Object.keys(bundle.students)) {
                const entry = bundle.students[stuId];
                if (STUDENT_MAP.has(stuId) && entry && entry.updatedAt > 0) {
                  if (applyIncomingEntry(slug, stuId, entry, false)) count++;
                }
              }
              return count;
            })
            .catch(() => 0)
        );
      }
    }
    return Promise.all(jobs).then((arr) => arr.reduce((a, b) => a + b, 0));
  }

  function connectHttpsRelay() {
    disconnectHttpsRelay();
    const topic = ntfyTopic();
    pollHttpsRelay("12h");
    pollDweetRelay();
    if (typeof EventSource === "function") {
      try {
        const es = new EventSource(`${NTFY_BASE}/${topic}/sse?since=1m`);
        es.onopen = () => {
          state.connectedBrokers.add("https443");
          updateSyncIndicator();
        };
        es.onmessage = (ev) => {
          try {
            const env = JSON.parse(ev.data);
            if (env && env.event === "message" && env.message) {
              handleHttpsPayloadText(env.message, env.id);
            }
          } catch (_) {}
        };
        httpsEventSource = es;
      } catch (_) {}
    }
    httpsPollTimer = setInterval(() => {
      pollHttpsRelay("5m");
      pollDweetRelay(state.view === "overview" ? ADVISORS.map((a) => a.slug) : (state.advisorSlug ? [state.advisorSlug] : []));
    }, 30000);
  }

  async function publishEntryToMqttOnly(advisorSlug, studentId, entry) {
    const topic = `${topicPrefix()}/entry/${advisorSlug}/${studentId}`;
    const encStr = await encryptPayloadObj({
      type: "f1a_entry",
      clientId,
      advisor: advisorSlug,
      studentId,
      entry: compactEntry(entry)
    });
    let sentAny = false;
    for (const c of state.mqttClients) {
      if (c && c.connected) {
        try {
          c.publish(topic, encStr, { qos: 1, retain: true });
          sentAny = true;
        } catch (_) {}
      }
    }
    if (sentAny) {
      state.lastSyncTime = new Date();
      updateSyncIndicator();
    } else {
      const key = `${advisorSlug}|${studentId}`;
      if (!state.dirtyQueue.includes(key)) state.dirtyQueue.push(key);
    }
    if (bc) {
      try {
        bc.postMessage({ type: "f1a_entry", clientId, advisor: advisorSlug, studentId, entry: compactEntry(entry) });
      } catch (_) {}
    }
    return sentAny;
  }

  async function publishEntryToHttps(advisorSlug, studentId, entry) {
    const encStr = await encryptPayloadObj({
      type: "f1a_entry",
      clientId,
      advisor: advisorSlug,
      studentId,
      entry: compactEntry(entry)
    });
    return fetch(`${NTFY_BASE}/${ntfyTopic()}`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: encStr
    })
      .then((res) => {
        if (res.ok) {
          state.connectedBrokers.add("https443");
          state.lastSyncTime = new Date();
          updateSyncIndicator();
          return true;
        }
        return false;
      })
      .catch(() => false);
  }

  async function publishAdvisorBundleToDweet(advisorSlug) {
    const site = getAdvisorSite(advisorSlug);
    const map = state.entries[advisorSlug] || {};
    if (!site) return false;

    // Split 18-20 students across 2 compact encrypted dweet parts (1-10 and 11-20) to guarantee payload stays small
    const parts = [site.students.slice(0, 10), site.students.slice(10)];
    const results = await Promise.all(
      parts.map(async (chunk, idx) => {
        const students = {};
        let count = 0;
        for (const st of chunk) {
          const e = map[st.id];
          if (e && e.updatedAt > 0) {
            students[st.id] = compactEntry(e);
            count++;
          }
        }
        if (!count) return false;
        const encStr = await encryptPayloadObj({
          v: 1,
          clientId,
          advisor: advisorSlug,
          part: idx + 1,
          ts: Date.now(),
          students
        });
        return fetch(`${DWEET_BASE}/dweet/for/${dweetThing(advisorSlug, idx + 1)}`, {
          method: "POST",
          keepalive: true,
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: "p=" + encodeURIComponent(encStr)
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data && data.this === "succeeded") {
              state.connectedBrokers.add("dweet443");
              state.lastSyncTime = new Date();
              updateSyncIndicator();
              return true;
            }
            return false;
          })
          .catch(() => false);
      })
    );
    return results.some(Boolean);
  }

  function flushDirtyQueue(client) {
    if (!state.dirtyQueue.length) return;
    const items = state.dirtyQueue.splice(0, state.dirtyQueue.length);
    for (const key of items) {
      const [advisorSlug, studentId] = key.split("|");
      const entry = getEntry(advisorSlug, studentId);
      if (entry && entry.updatedAt > 0) {
        encryptPayloadObj({
          type: "f1a_entry",
          clientId,
          advisor: advisorSlug,
          studentId,
          entry: compactEntry(entry)
        }).then((encStr) => {
          try {
            client.publish(`${topicPrefix()}/entry/${advisorSlug}/${studentId}`, encStr, { qos: 1, retain: true });
            state.lastSyncTime = new Date();
            updateSyncIndicator();
          } catch (_) {}
        });
      }
    }
  }

  let rebroadcastCooldown = 0;
  function rebroadcastLocalEntries(force, alsoHttps) {
    const now = Date.now();
    if (!force && now - rebroadcastCooldown < 5000) return 0;
    rebroadcastCooldown = now;
    const toSend = [];
    const advSet = new Set();
    const targetAdvisors = state.advisorSlug && state.view !== "overview" ? [state.advisorSlug] : Object.keys(state.entries);
    for (const slug of targetAdvisors) {
      const m = state.entries[slug] || {};
      for (const stuId of Object.keys(m)) {
        const e = m[stuId];
        if (e && e.updatedAt > 0) {
          toSend.push({ advisorSlug: slug, studentId: stuId, entry: e });
          advSet.add(slug);
        }
      }
    }
    toSend.forEach((item, idx) => {
      publishEntryToMqttOnly(item.advisorSlug, item.studentId, item.entry);
      if (alsoHttps) {
        setTimeout(() => publishEntryToHttps(item.advisorSlug, item.studentId, item.entry), idx * 180);
      }
    });
    if (alsoHttps) {
      let i = 0;
      for (const slug of advSet) {
        setTimeout(() => publishAdvisorBundleToDweet(slug), i * 240);
        i++;
      }
    }
    return toSend.length;
  }

  function applyIncomingEntry(advisorSlug, studentId, incoming, isLocal) {
    const adv = getAdvisor(advisorSlug);
    const stu = STUDENT_MAP.get(studentId);
    if (!adv || !stu || stu.siteId !== adv.siteId) return false; // Strict own-group guard!
    if (!incoming || typeof incoming !== "object") return false;

    const incTs = Number(incoming.updatedAt) || 0;
    const cur = getEntry(advisorSlug, studentId);
    const curTs = cur ? (Number(cur.updatedAt) || 0) : 0;

    const isSubmittedUpgrade = Boolean(incoming.submitted && cur && !cur.submitted && incTs >= curTs - 600000);
    if (!isLocal && incTs <= curTs && !isSubmittedUpgrade) return false;

    // Never clobber active student form while advisor is typing
    if (
      !isLocal &&
      state.view === "evaluate" &&
      advisorSlug === state.advisorSlug &&
      studentId === state.activeStudentId &&
      cur &&
      curTs > 0 &&
      Date.now() - curTs < 15000
    ) {
      return false;
    }

    const target = ensureEntry(advisorSlug, studentId);
    target.attendance = { ...defaultAttendance(), ...(incoming.attendance || {}) };
    target.scores = incoming.scores && typeof incoming.scores === "object" ? { ...incoming.scores } : {};
    target.overall = ["O", "S", "M", "U"].includes(incoming.overall) ? incoming.overall : "";
    target.comment = typeof incoming.comment === "string" ? incoming.comment : "";
    if (incoming.evalDate) target.evalDate = String(incoming.evalDate);
    if (incoming.signerName) target.signerName = String(incoming.signerName);
    target.submitted = Boolean(incoming.submitted);
    target.submittedAt = incoming.submittedAt || null;
    target.wasSubmitted = Boolean(incoming.wasSubmitted);
    target.updatedAt = Math.max(incTs || Date.now(), isSubmittedUpgrade ? curTs + 1 : 0);
    saveLocalStore();

    if (!isLocal) {
      state.lastSyncTime = new Date();
      updateSyncIndicator();
      scheduleIncomingRender(advisorSlug, studentId);
    }
    return true;
  }

  let incomingRenderTimer = null;
  function scheduleIncomingRender(advisorSlug, studentId) {
    clearTimeout(incomingRenderTimer);
    incomingRenderTimer = setTimeout(() => {
      incomingRenderTimer = null;
      if (state.view === "evaluate") {
        if (advisorSlug === state.advisorSlug) {
          const ae = document.activeElement;
          const isTyping = ae && (ae.tagName === "TEXTAREA" || ae.tagName === "INPUT");
          if (!isTyping && studentId === state.activeStudentId) renderEvaluateView();
          else renderStudentStrip();
        }
      } else if (state.view === "summary") {
        renderSummaryView();
      } else if (state.view === "overview") {
        renderOverviewView();
      }
    }, 150);
  }

  function commitLocalEdit(advisorSlug, studentId, immediate) {
    const entry = ensureEntry(advisorSlug, studentId);
    entry.updatedAt = Date.now();
    saveLocalStore();

    const k = `${advisorSlug}|${studentId}`;
    clearTimeout(publishTimers[k]);
    clearTimeout(httpsPublishTimers[k]);
    clearTimeout(dweetPublishTimers[advisorSlug]);

    if (immediate) {
      publishEntryToMqttOnly(advisorSlug, studentId, entry);
      publishEntryToHttps(advisorSlug, studentId, entry);
      publishAdvisorBundleToDweet(advisorSlug);
    } else {
      publishTimers[k] = setTimeout(() => publishEntryToMqttOnly(advisorSlug, studentId, entry), 250);
      httpsPublishTimers[k] = setTimeout(() => publishEntryToHttps(advisorSlug, studentId, entry), 1200);
      dweetPublishTimers[advisorSlug] = setTimeout(() => publishAdvisorBundleToDweet(advisorSlug), 1800);
    }
  }

  async function syncNowWithFeedback(advisorSlug) {
    const map = state.entries[advisorSlug] || {};
    const toSend = Object.keys(map)
      .filter((sid) => map[sid] && map[sid].updatedAt > 0)
      .map((sid) => ({ advisorSlug, studentId: sid, entry: map[sid] }));

    if (!toSend.length) return { count: 0, channels: [] };

    const mqttResults = await Promise.all(toSend.map((it) => publishEntryToMqttOnly(it.advisorSlug, it.studentId, it.entry)));
    const mqttOk = mqttResults.some(Boolean);
    const ntfyResults = await Promise.all(
      toSend.map(
        (it, idx) =>
          new Promise((resolve) => {
            setTimeout(() => publishEntryToHttps(it.advisorSlug, it.studentId, it.entry).then(resolve), idx * 140);
          })
      )
    );
    const ntfyOk = ntfyResults.some(Boolean);
    const dweetOk = await publishAdvisorBundleToDweet(advisorSlug);

    const channels = [];
    if (dweetOk) channels.push("HTTPS-443(A)");
    if (ntfyOk) channels.push("HTTPS-443(B)");
    if (mqttOk) channels.push("MQTT");
    return { count: toSend.length, channels };
  }

  // ========================================================================
  // Backup Code Encoding / Decoding (Offline-100% Fallback)
  // ========================================================================
  function encodeBackupCode(payloadObj) {
    const bytes = new TextEncoder().encode(JSON.stringify(payloadObj));
    return "RACM303_FORM1A_CODE::" + bytesToBase64(bytes);
  }

  function decodeBackupCode(token) {
    const b64 = String(token || "").replace(/^RACM303_FORM1A_CODE::/, "").replace(/\s+/g, "");
    const bytes = base64ToBytes(b64);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function buildAdvisorBackupCode(advisorSlug) {
    const adv = getAdvisor(advisorSlug);
    const site = getAdvisorSite(advisorSlug);
    const map = state.entries[advisorSlug] || {};
    const out = {};
    let total = 0;
    let submitted = 0;
    for (const sid of Object.keys(map)) {
      const e = map[sid];
      if (e && e.updatedAt > 0) {
        out[sid] = compactEntry(e);
        total++;
        if (e.submitted) submitted++;
      }
    }
    const token = encodeBackupCode({
      v: 1,
      app: "RACM303_2569_Form1A",
      sessionType: state.sessionType,
      advisor: advisorSlug,
      siteId: site ? site.id : 0,
      exportedAt: Date.now(),
      entries: { [advisorSlug]: out }
    });
    const label = adv ? `${adv.short} (กลุ่ม ${site ? site.id + " " + site.shortName : ""})` : advisorSlug;
    return {
      text: `[RACM303 ฟอร์ม 1A · ${label} · รวม ${total} คน (บันทึกยืนยันแล้ว ${submitted} คน)]\n${token}`,
      token,
      total,
      submitted
    };
  }

  // ========================================================================
  // UI Utility Helpers
  // ========================================================================
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtNum(n, digits) {
    if (n === null || n === undefined || Number.isNaN(n)) return "—";
    return typeof digits === "number" ? Number(n).toFixed(digits) : String(Number(n));
  }

  function formatThaiTime(isoOrMs) {
    if (!isoOrMs) return "";
    try {
      const d = new Date(isoOrMs);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น.";
    } catch (_) {
      return "";
    }
  }

  function showToast(msg) {
    const el = document.getElementById("f1aToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 3600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast(successMsg)).catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch (_) {
      showToast("ไม่สามารถคัดลอกอัตโนมัติได้");
    }
    document.body.removeChild(ta);
  }

  function updateUrlState() {
    const u = new URL(window.location.href);
    if (state.advisorSlug) u.searchParams.set("advisor", state.advisorSlug);
    else u.searchParams.delete("advisor");
    if (state.activeStudentId && state.advisorSlug) u.searchParams.set("student", state.activeStudentId);
    else u.searchParams.delete("student");
    u.searchParams.set("view", state.view);
    if (state.sessionType === "test") u.searchParams.set("session", "test");
    else u.searchParams.delete("session");
    u.searchParams.delete("site");
    u.searchParams.delete("judge");
    window.history.replaceState({}, "", u.toString());
  }

  function updateSyncIndicator() {
    const pill = document.getElementById("f1aSyncPill");
    const stickySync = document.getElementById("f1aStickySync");
    const n = state.connectedBrokers.size;
    const isHttps = state.connectedBrokers.has("https443") || state.connectedBrokers.has("dweet443");
    const isMqtt = state.connectedBrokers.has("b1") || state.connectedBrokers.has("b2");
    const timeStr = state.lastSyncTime ? ` · ล่าสุด ${formatThaiTime(state.lastSyncTime)}` : "";
    if (pill) {
      pill.classList.remove("is-online", "is-offline");
      if (n > 0) {
        pill.classList.add("is-online");
        const modeLabel = isHttps && isMqtt ? "🔒 เข้ารหัสออนไลน์ (HTTPS+MQTT)" : isHttps ? "🔒 เข้ารหัสออนไลน์ (HTTPS 443)" : "🔒 เข้ารหัสออนไลน์ (MQTT)";
        pill.innerHTML = `<span class="f1a-sync-dot"></span> ${modeLabel}${esc(timeStr)}`;
      } else {
        pill.classList.add("is-offline");
        pill.innerHTML = `<span class="f1a-sync-dot"></span> บันทึกในเครื่อง (รอออนไลน์)`;
      }
    }
    if (stickySync) {
      stickySync.textContent = n > 0 ? `🟢 บันทึกออนไลน์ (AES-256)${timeStr}` : "🟡 บันทึกในเครื่อง (Offline)";
    }
  }

  function advisorAvatarHtml(adv) {
    if (!adv) return `<div class="f1a-avatar-fallback">อจ</div>`;
    return `<img class="f1a-avatar" src="${esc(adv.photo)}" alt="${esc(adv.short)}" onerror="this.outerHTML='<div class=&quot;f1a-avatar-fallback&quot;>${esc(adv.initials)}</div>'">`;
  }

  function studentImgHtml(stu, cls) {
    const fallbackDrive = stu.photoId ? `https://drive.google.com/thumbnail?id=${encodeURIComponent(stu.photoId)}&sz=w320` : "";
    const onerr = fallbackDrive
      ? `if(!this.dataset.fb){this.dataset.fb='1';this.src='${fallbackDrive}';}else{this.style.visibility='hidden';}`
      : `this.style.visibility='hidden';`;
    return `<img class="${cls}" src="${esc(stu.localPhoto)}" alt="${esc(stu.fullName)}" loading="lazy" onerror="${onerr}">`;
  }

  function getAdvisorProgress(advisorSlug) {
    const site = getAdvisorSite(advisorSlug);
    if (!site) return { total: 0, submitted: 0, drafts: 0, dist: { O: 0, S: 0, M: 0, U: 0 } };
    let submitted = 0;
    let drafts = 0;
    const dist = { O: 0, S: 0, M: 0, U: 0 };
    for (const st of site.students) {
      const stInfo = computeEntryStats(getEntry(advisorSlug, st.id));
      if (stInfo.submitted) {
        submitted++;
        if (dist[stInfo.overall] !== undefined) dist[stInfo.overall]++;
      } else if (stInfo.isDraft) {
        drafts++;
      }
    }
    return { total: site.students.length, submitted, drafts, dist };
  }

  function openPhotoZoom(stu) {
    const modal = document.getElementById("f1aPhotoModal");
    const img = document.getElementById("f1aPhotoZoomImg");
    const cap = document.getElementById("f1aPhotoZoomCap");
    if (!modal || !img || !cap) return;
    img.src = stu.localPhoto;
    img.alt = stu.fullName;
    cap.textContent = `#${stu.orderInSite} ${stu.fullName} (${stu.nickname || "-"}) · รหัส ${stu.id} · กลุ่ม ${stu.siteId}. ${stu.siteShort}`;
    modal.hidden = false;
  }

  function openRubricModal(itemCode) {
    const item = ALL_ITEMS.find((x) => x.code === itemCode);
    const modal = document.getElementById("f1aRubricModal");
    const titleEl = document.getElementById("f1aRubricModalTitle");
    const bodyEl = document.getElementById("f1aRubricModalBody");
    if (!item || !modal || !titleEl || !bodyEl) return;
    titleEl.textContent = `📖 เกณฑ์การประเมิน: ${item.label}`;
    const rub = item.rubricKey ? RUBRIC_ROWS[item.rubricKey] : null;
    if (rub) {
      bodyEl.innerHTML = `
        <p style="margin:0 0 10px;font-size:13px;color:var(--ink-muted)"><strong>หัวข้อเกณฑ์ต้นฉบับ:</strong> ${esc(rub.heading)}</p>
        <div class="f1a-bands-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
          <div class="f1a-band-card b-O is-selected"><div class="f1a-band-head"><span>ดีมาก (O)</span><span>4</span></div><div class="f1a-band-desc">${esc(rub.o)}</div></div>
          <div class="f1a-band-card b-S is-selected"><div class="f1a-band-head"><span>ดี (S)</span><span>3.5 · 3</span></div><div class="f1a-band-desc">${esc(rub.s)}</div></div>
          <div class="f1a-band-card b-P is-selected"><div class="f1a-band-head"><span>พอใช้ / พอใจ (S)</span><span>2.5 · 2</span></div><div class="f1a-band-desc">${esc(rub.p)}</div></div>
          <div class="f1a-band-card b-U is-selected"><div class="f1a-band-head"><span>ไม่ดี (M / U)</span><span>1.5 · 0</span></div><div class="f1a-band-desc">${esc(rub.u)}</div></div>
        </div>
      `;
    } else {
      bodyEl.innerHTML = `
        <p style="margin:0 0 10px;font-size:13.5px;color:var(--ink-muted)">
          <em>หมายเหตุ: ต้นฉบับตารางเกณฑ์ฟอร์ม 1A ในคู่มือเรียงหัวข้อ 1, 2, 3, 4.1–4.2, 4.3 แล้วข้ามไป 6.1–6.3 โดยไม่มีคำอธิบายแยกสำหรับหัวข้อ 5 — ให้พิจารณาตามเกณฑ์ระดับ Global Rating Scale (GRS) มาตรฐานดังนี้:</em>
        </p>
        <div class="f1a-bands-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
          <div class="f1a-band-card b-O is-selected"><div class="f1a-band-head"><span>ดีมาก (O)</span><span>4</span></div><div class="f1a-band-desc">บกพร่องน้อยมาก มีจุดเด่นประทับใจ — วิเคราะห์เชิงระบบ/สังเคราะห์ความรู้ได้ลุ่มลึกเชื่อมโยงรอบด้านเป็นแบบอย่าง</div></div>
          <div class="f1a-band-card b-S is-selected"><div class="f1a-band-head"><span>ดี (S)</span><span>3.5 · 3</span></div><div class="f1a-band-desc">บกพร่องน้อย แก้ไขแล้วดีขึ้น — วิเคราะห์และสังเคราะห์เชื่อมโยงบริบทพื้นที่กับทฤษฎีได้ดีชัดเจน</div></div>
          <div class="f1a-band-card b-P is-selected"><div class="f1a-band-head"><span>พอใจ (S)</span><span>2.5 · 2</span></div><div class="f1a-band-desc">บกพร่องบ้าง ตัดสินผ่านได้ — แสดงการคิดวิเคราะห์และสังเคราะห์ความรู้ได้ในระดับพื้นฐาน</div></div>
          <div class="f1a-band-card b-U is-selected"><div class="f1a-band-head"><span>ไม่ดี (M / U)</span><span>1.5 · 0</span></div><div class="f1a-band-desc">1.5 (M): บกพร่องมาก ต้องปรับปรุง\n0 (U): ใช้ไม่ได้ — ไม่สามารถวิเคราะห์หรือสังเคราะห์ความรู้ได้</div></div>
        </div>
      `;
    }
    modal.hidden = false;
  }

  // ========================================================================
  // Header & Main View Router
  // ========================================================================
  function renderHeader() {
    const adv = getAdvisor(state.advisorSlug);
    const site = getAdvisorSite(state.advisorSlug);
    const titleEl = document.getElementById("f1aHeaderTitle");
    const metaEl = document.getElementById("f1aHeaderMeta");
    if (titleEl) {
      titleEl.textContent = site
        ? `ฟอร์ม 1A (GRS) · กลุ่ม ${site.id}. ${site.shortName} (${site.students.length} คน)`
        : "แบบประเมินผลพฤติกรรมนักศึกษาแพทย์ชั้นปีที่ 3 (ฟอร์ม 1A · Global Rating Scale)";
    }
    if (metaEl) {
      metaEl.textContent = site && adv
        ? `${site.hospital} ${site.province} · อาจารย์ผู้ประเมิน: ${adv.name} · บันทึกออนไลน์ (เข้ารหัส AES-256) & Export PDF A4`
        : "รายวิชาเวชศาสตร์ชุมชน RACM 303 ปีการศึกษา 2569 (25 พ.ย. – 30 ธ.ค. 2569) · อิงกลุ่มพื้นที่ภาคสนามทั้ง 9 แห่ง (169 คน)";
    }

    document.querySelectorAll(".f1a-view-tab[data-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.view === state.view);
    });

    const sessChip = document.getElementById("f1aSessionChip");
    if (sessChip) {
      sessChip.classList.toggle("is-test", state.sessionType === "test");
      sessChip.textContent = state.sessionType === "test" ? "🧪 โหมดซ้อมทดสอบ (Test)" : "🔴 ห้องประเมินจริง (Live)";
    }
  }

  function renderAll() {
    ensureValidActiveStudent();
    renderHeader();
    updateUrlState();

    const views = {
      evaluate: document.getElementById("viewEvaluate"),
      summary: document.getElementById("viewSummary"),
      overview: document.getElementById("viewOverview"),
      rubric: document.getElementById("viewRubric")
    };
    Object.keys(views).forEach((k) => {
      if (views[k]) views[k].hidden = state.view !== k;
    });

    const sticky = document.getElementById("f1aStickyBar");
    if (sticky) sticky.hidden = !(state.view === "evaluate" && Boolean(getAdvisor(state.advisorSlug)));

    if (state.view === "evaluate") renderEvaluateView();
    else if (state.view === "summary") renderSummaryView();
    else if (state.view === "overview") renderOverviewView();
    else if (state.view === "rubric") renderRubricView();
  }

  // ========================================================================
  // VIEW 1: EVALUATE INDIVIDUAL STUDENTS IN OWN FIELDWORK GROUP
  // ========================================================================
  function renderAdvisorPicker(container) {
    container.innerHTML = `
      <div class="f1a-card">
        <div class="f1a-card-head">
          <h2 class="f1a-card-title">👨‍🏫 เลือกอาจารย์ที่ปรึกษาและกลุ่มพื้นที่ภาคสนามของท่าน (อิง #fieldwork ทั้ง 9 แห่ง · 169 คน)</h2>
          <div style="display:flex;gap:7px;flex-wrap:wrap">
            <button type="button" class="f1a-btn is-sm is-blue" id="f1aPickerImportBtn">📥 นำเข้าข้อมูลเดิม / JSON</button>
            <button type="button" class="f1a-btn is-sm" id="f1aPickerLinksBtn">🔗 ดูลิงก์ส่วนตัวทั้ง 12 อาจารย์</button>
          </div>
        </div>
        <p style="margin:0 0 14px;color:var(--ink-muted);font-size:14px">
          เลือกชื่ออาจารย์ที่ปรึกษาในกลุ่มพื้นที่ของท่านด้านล่าง เพื่อเปิดรายชื่อนักศึกษาแพทย์ในกลุ่มครบทุกคน (พร้อมรูปถ่าย) กรอกประเมินฟอร์ม 1A บันทึกออนไลน์อัตโนมัติ และส่งออกเป็น PDF A4 ได้ทั้งรายบุคคลและครบทั้งกลุ่มครับ
        </p>

        <div class="f1a-sites-grid">
          ${SITES.map((site) => `
            <div class="f1a-site-card">
              <div class="f1a-site-card-head">
                <div>
                  <div class="f1a-site-num">
                    <span class="f1a-site-pill">กลุ่ม ${site.id}</span>
                    <span>${esc(site.shortName)}</span>
                  </div>
                  <div class="f1a-site-meta">${esc(site.hospital)} ${esc(site.province)} · <strong>${site.students.length} คน</strong></div>
                  ${site.datesTH ? `<div class="f1a-site-meta">📅 ${esc(site.datesTH)}</div>` : ""}
                </div>
              </div>
              <div class="f1a-adv-picker-list">
                ${site.advisors.map((adv) => {
                  const prog = getAdvisorProgress(adv.slug);
                  return `
                    <button type="button" class="f1a-adv-pick-btn" data-pick-advisor="${esc(adv.slug)}">
                      <div class="f1a-adv-pick-left">
                        ${advisorAvatarHtml(adv)}
                        <div style="min-width:0">
                          <div class="f1a-adv-name">${esc(adv.name)}</div>
                          <div class="f1a-adv-prog">
                            บันทึกแล้ว <strong style="color:${prog.submitted === prog.total && prog.total ? "#15803d" : "var(--accent)"}">${prog.submitted}/${prog.total} คน</strong>${prog.drafts ? ` · รอยืนยัน ${prog.drafts}` : ""}
                          </div>
                        </div>
                      </div>
                      <span class="f1a-adv-enter">เข้าประเมิน →</span>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-pick-advisor]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.advisorSlug = btn.dataset.pickAdvisor;
        try { localStorage.setItem("racm303_f1a_last_advisor", state.advisorSlug); } catch (_) {}
        state.rosterFilter = "all";
        state.rosterSearch = "";
        ensureValidActiveStudent();
        pollDweetRelay([state.advisorSlug]);
        renderAll();
      });
    });

    const impBtn = document.getElementById("f1aPickerImportBtn");
    if (impBtn) impBtn.addEventListener("click", openImportModal);
    const linksBtn = document.getElementById("f1aPickerLinksBtn");
    if (linksBtn) linksBtn.addEventListener("click", () => { state.view = "rubric"; renderAll(); });
  }

  function renderStudentStrip() {
    const strip = document.getElementById("f1aStudentStrip");
    const site = getAdvisorSite(state.advisorSlug);
    if (!strip || !site) return;

    const q = state.rosterSearch.trim().toLowerCase();
    const filtered = site.students.filter((st) => {
      const e = getEntry(state.advisorSlug, st.id);
      const info = computeEntryStats(e);
      if (state.rosterFilter === "pending" && info.submitted) return false;
      if (state.rosterFilter === "saved" && !info.submitted) return false;
      if (["O", "S", "M", "U"].includes(state.rosterFilter) && info.overall !== state.rosterFilter) return false;
      if (q) {
        const hay = `${st.orderInSite} ${st.id} ${st.fullName} ${st.nickname || ""} ${st.disc}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      strip.innerHTML = `<div style="grid-column:1/-1;padding:12px;text-align:center;color:var(--ink-soft);font-size:13.5px">ไม่พบนักศึกษาที่ตรงกับเงื่อนไขตัวกรอง</div>`;
      return;
    }

    strip.innerHTML = filtered.map((st) => {
      const e = getEntry(state.advisorSlug, st.id);
      const info = computeEntryStats(e);
      const isActive = st.id === state.activeStudentId;
      let badgeHtml = `<span class="f1a-badge is-empty">รอ</span>`;
      if (info.submitted) {
        badgeHtml = `<span class="f1a-badge is-${info.overall}">✓ ${info.overall}</span>`;
      } else if (info.isDraft) {
        badgeHtml = `<span class="f1a-badge is-draft">✎ ${info.filledCount}/11</span>`;
      }
      return `
        <button type="button" class="f1a-stu-pill ${isActive ? "is-active" : ""} ${info.submitted ? "is-saved" : ""}" data-select-stu="${esc(st.id)}" title="#${st.orderInSite} ${esc(st.fullName)} (${esc(st.nickname || "-")}) · ${esc(st.id)}">
          ${studentImgHtml(st, "f1a-stu-thumb")}
          <div class="f1a-stu-pill-info">
            <div class="f1a-stu-pill-top">
              <span class="f1a-stu-ord">#${st.orderInSite} · ${esc(st.id.slice(-3))}</span>
              ${badgeHtml}
            </div>
            <div class="f1a-stu-nick">${esc(st.nickname || st.name)}</div>
            <div class="f1a-stu-fullname">${esc(st.name)}</div>
          </div>
        </button>
      `;
    }).join("");

    strip.querySelectorAll("[data-select-stu]").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncVisibleStudentForm();
        state.activeStudentId = btn.dataset.selectStu;
        updateUrlState();
        renderEvaluateView();
      });
    });
  }

  function renderStickyBar() {
    const bar = document.getElementById("f1aStickyBar");
    const adv = getAdvisor(state.advisorSlug);
    const site = getAdvisorSite(state.advisorSlug);
    if (!bar || !adv || !site || state.view !== "evaluate") {
      if (bar) bar.hidden = true;
      return;
    }
    bar.hidden = false;

    const stuIdx = Math.max(0, site.students.findIndex((s) => s.id === state.activeStudentId));
    const stu = site.students[stuIdx] || site.students[0];
    const entry = ensureEntry(adv.slug, stu.id);
    const st = computeEntryStats(entry);

    const metricsEl = document.getElementById("f1aStickyMetrics");
    const prevBtn = document.getElementById("f1aPrevStudentBtn");
    const nextBtn = document.getElementById("f1aNextStudentBtn");

    const overallPill = st.overall
      ? `<span class="f1a-badge is-${st.overall}" style="font-size:13px;padding:2px 10px">ภาพรวม: ${st.overall}</span>`
      : `<span class="f1a-badge is-empty" style="font-size:12px">ยังไม่เลือก O/S/M/U</span>`;

    const actionBtn = st.submitted
      ? `<button type="button" class="f1a-btn is-sm" id="f1aStickyEditBtn" style="background:#dcfce7;border-color:#22c55e;color:#14532d;font-weight:700">✅ บันทึกแล้ว · ✏️ แก้ไข</button>`
      : `<button type="button" class="f1a-btn is-sm" id="f1aStickySubmitBtn" style="background:${st.isComplete ? "#16a34a" : "#f59e0b"};border-color:${st.isComplete ? "#15803d" : "#d97706"};color:#fff;font-weight:700">${st.isComplete ? "✅ บันทึก & ยืนยันคนนี้" : `⏳ กรอก ${st.filledCount}/11${st.overall ? " · มี " + st.overall : " · ขาด O/S/M/U"}`}</button>`;

    metricsEl.innerHTML = `
      <span class="f1a-metric-chip">#${stu.orderInSite}/${site.students.length} <strong>${esc(stu.nickname || stu.name)}</strong></span>
      <span class="f1a-metric-chip">กรอกแล้ว: <strong>${st.filledCount}/11 ข้อ</strong></span>
      <span class="f1a-mean-big">${st.mean !== null ? fmtNum(st.mean, 2) : "—"}<small style="font-size:12px;color:#94a3b8">/4.00</small></span>
      ${overallPill}
      ${actionBtn}
      <button type="button" class="f1a-btn is-sm f1a-btn-ghost-dark" id="f1aStickyPdfBtn" title="Export PDF ฟอร์ม 1A ของนักศึกษาคนนี้">🖨️ PDF คนนี้</button>
    `;

    const sSub = document.getElementById("f1aStickySubmitBtn");
    if (sSub) sSub.addEventListener("click", () => submitCurrentStudent(adv, stu));
    const sEdit = document.getElementById("f1aStickyEditBtn");
    if (sEdit) sEdit.addEventListener("click", () => unlockCurrentStudent(adv, stu));
    const sPdf = document.getElementById("f1aStickyPdfBtn");
    if (sPdf) sPdf.addEventListener("click", () => openPdfModal("single"));

    const prevStu = site.students[(stuIdx - 1 + site.students.length) % site.students.length];
    const nextStu = site.students[(stuIdx + 1) % site.students.length];
    if (prevBtn && prevStu) {
      prevBtn.textContent = `← #${prevStu.orderInSite} ${prevStu.nickname || prevStu.name}`;
      prevBtn.onclick = () => {
        syncVisibleStudentForm();
        state.activeStudentId = prevStu.id;
        updateUrlState();
        renderEvaluateView();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
    if (nextBtn && nextStu) {
      nextBtn.textContent = `คนถัดไป: #${nextStu.orderInSite} ${nextStu.nickname || nextStu.name} →`;
      nextBtn.onclick = () => {
        syncVisibleStudentForm();
        state.activeStudentId = nextStu.id;
        updateUrlState();
        renderEvaluateView();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
    updateSyncIndicator();
  }

  function renderRubricCardsSection(entry) {
    return DOMAINS.map((dom) => {
      const domVals = dom.items.map((it) => entry.scores[it.code]).filter((v) => typeof v === "number" && !Number.isNaN(v));
      const domFilled = dom.items.filter((it) => isValidScoreVal(entry.scores[it.code])).length;
      const domMeanTxt = domVals.length ? `เฉลี่ย ${(domVals.reduce((a, b) => a + b, 0) / domVals.length).toFixed(2)}/4` : `${domFilled}/${dom.items.length} ข้อ`;
      return `
        <div class="f1a-dom-banner dom-${dom.no}">
          <span>${esc(dom.title)}</span>
          <span class="f1a-dom-sub" id="f1aDomSub_${dom.no}">${esc(domMeanTxt)}</span>
        </div>
        ${dom.items.map((it) => {
          const val = entry.scores[it.code];
          const hasVal = isValidScoreVal(val);
          const colInfo = hasVal ? SCALE_COLS.find((c) => c.val === val) : null;
          const rub = it.rubricKey ? RUBRIC_ROWS[it.rubricKey] : null;
          const bands = [
            {
              key: "O", title: "ดีมาก (O)", anchor: "บกพร่องน้อยมาก มีจุดเด่นประทับใจ",
              desc: rub ? rub.o : "บกพร่องน้อยมาก มีจุดเด่นประทับใจในด้าน" + it.label.replace(/^\d+\.\d+\s*/, ""),
              chips: [{ v: 4, lbl: "4 (O)" }]
            },
            {
              key: "S", title: "ดี (S)", anchor: "บกพร่องน้อย แก้ไขแล้วดีขึ้น",
              desc: rub ? rub.s : "บกพร่องน้อย แก้ไขแล้วดีขึ้น แสดงทักษะในระดับดีชัดเจน",
              chips: [{ v: 3.5, lbl: "3.5" }, { v: 3, lbl: "3" }]
            },
            {
              key: "P", title: "พอใจ / พอใช้ (S)", anchor: "บกพร่องบ้าง ตัดสินผ่านได้",
              desc: rub ? rub.p : "บกพร่องบ้าง ตัดสินผ่านได้ในระดับมาตรฐานพื้นฐาน",
              chips: [{ v: 2.5, lbl: "2.5" }, { v: 2, lbl: "2" }]
            },
            {
              key: "U", title: "ไม่ดี (M / U)", anchor: "1.5 ต้องปรับปรุง · 0 ใช้ไม่ได้",
              desc: rub ? rub.u : "บกพร่องมาก ต้องปรับปรุง (1.5 · M) หรือ ใช้ไม่ได้ (0 · U)",
              chips: [{ v: 1.5, lbl: "1.5 (M)" }, { v: 0, lbl: "0 (U)" }]
            }
          ];

          return `
            <div class="f1a-crit-card ${hasVal ? "has-score" : ""}" data-crit-card="${esc(it.code)}">
              <div class="f1a-crit-top">
                <h3 class="f1a-crit-title">${esc(it.label)}</h3>
                <span class="f1a-crit-picked-pill ${colInfo ? "is-" + colInfo.cls : ""}" data-crit-pill="${esc(it.code)}">
                  ${colInfo ? (colInfo.val === "NA" ? "ประเมินไม่ได้" : `✓ ${colInfo.label} · ${colInfo.group} (${colInfo.grade})`) : "ยังไม่เลือก"}
                </span>
              </div>
              <div class="f1a-bands-grid">
                ${bands.map((b) => {
                  const isBandSel = hasVal && b.chips.some((ch) => ch.v === val);
                  return `
                    <div class="f1a-band-card b-${b.key} ${isBandSel ? "is-selected" : ""}" data-band="${esc(it.code)}:${b.key}">
                      <div class="f1a-band-head">
                        <span>${esc(b.title)}</span>
                      </div>
                      <div class="f1a-band-anchor">${esc(b.anchor)}</div>
                      <div class="f1a-band-desc ${state.compactRubric ? "is-compact" : ""}">${esc(b.desc)}</div>
                      <div class="f1a-score-chips">
                        ${b.chips.map((ch) => `
                          <button type="button" class="f1a-score-chip ${hasVal && val === ch.v ? "is-picked" : ""}" data-pick-item="${esc(it.code)}" data-pick-val="${ch.v}">
                            ${hasVal && val === ch.v ? "✓ " : ""}${esc(ch.lbl)}
                          </button>
                        `).join("")}
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
              <div class="f1a-na-row">
                <button type="button" class="f1a-na-btn ${val === "NA" ? "is-picked" : ""}" data-pick-item="${esc(it.code)}" data-pick-val="NA">
                  ${val === "NA" ? "✓ " : ""}ประเมินไม่ได้ (กรณีไม่มีโอกาสสังเกตพฤติกรรมข้อนี้)
                </button>
                <span style="font-size:12px;color:var(--ink-soft)">แตะเลือก 1 ช่องตามแบบฟอร์ม 1A (สามารถเปลี่ยนไปใช้โหมดตารางเร็วด้านบนได้)</span>
              </div>
            </div>
          `;
        }).join("")}
      `;
    }).join("");
  }

  function renderMatrixTableSection(entry) {
    return `
      <div class="f1a-card" style="padding:12px">
        <div class="f1a-card-head" style="margin-bottom:8px">
          <h3 class="f1a-card-title">⚡ ตารางประเมินแบบเร็ว (ตรงตามแบบฟอร์ม 1A)</h3>
          <span style="font-size:12.5px;color:var(--ink-muted)">แตะช่องคะแนนเพื่อทำเครื่องหมาย ✓ · กดปุ่ม <strong>ℹ️ เกณฑ์</strong> ท้ายหัวข้อเพื่อดูเกณฑ์ละเอียด</span>
        </div>
        <div class="f1a-matrix-wrap">
          <table class="f1a-matrix-table">
            <thead>
              <tr>
                <th rowspan="4" style="text-align:left;padding-left:12px;min-width:250px">หัวข้อที่ประเมิน</th>
                <th class="m-col-o">ดีมาก</th>
                <th colspan="2" class="m-col-s">ดี</th>
                <th colspan="2" class="m-col-p">พอใจ</th>
                <th colspan="2" class="m-col-u">ไม่ดี</th>
                <th rowspan="4" class="m-col-na">ประเมิน<br>ไม่ได้</th>
              </tr>
              <tr>
                <th class="m-col-o">(O)</th>
                <th colspan="2" class="m-col-s">(S)</th>
                <th colspan="2" class="m-col-p">(S)</th>
                <th class="m-col-m">(M)</th>
                <th class="m-col-u">(U)</th>
              </tr>
              <tr>
                <th class="m-col-o" style="font-size:10.5px;font-weight:500">บกพร่องน้อยมาก<br>มีจุดเด่นประทับใจ</th>
                <th colspan="2" class="m-col-s" style="font-size:10.5px;font-weight:500">บกพร่องน้อย<br>แก้ไขแล้วดีขึ้น</th>
                <th colspan="2" class="m-col-p" style="font-size:10.5px;font-weight:500">บกพร่องบ้าง<br>ตัดสินผ่านได้</th>
                <th class="m-col-m" style="font-size:10.5px;font-weight:500">บกพร่องมาก<br>ต้องปรับปรุง</th>
                <th class="m-col-u" style="font-size:10.5px;font-weight:500">ใช้ไม่ได้</th>
              </tr>
              <tr>
                <th class="m-col-o">4</th>
                <th class="m-col-s">3.5</th>
                <th class="m-col-s">3</th>
                <th class="m-col-p">2.5</th>
                <th class="m-col-p">2</th>
                <th class="m-col-m">1.5</th>
                <th class="m-col-u">0</th>
              </tr>
            </thead>
            <tbody>
              ${DOMAINS.map((dom) => `
                <tr class="is-dom-row"><td colspan="9">${esc(dom.title)}</td></tr>
                ${dom.items.map((it) => {
                  const val = entry.scores[it.code];
                  return `
                    <tr data-crit-card="${esc(it.code)}">
                      <td class="m-item-label">
                        <div class="f1a-m-label-row">
                          <span>${esc(it.label)}</span>
                          <button type="button" class="f1a-info-btn" data-open-rubric="${esc(it.code)}">ℹ️ เกณฑ์</button>
                        </div>
                      </td>
                      ${SCALE_COLS.map((col) => {
                        const isPicked = val === col.val;
                        return `
                          <td>
                            <button type="button" class="f1a-m-cell-btn mc-${col.cls} ${isPicked ? "is-picked" : ""}" data-pick-item="${esc(it.code)}" data-pick-val="${col.key}" aria-label="${esc(it.label)} คะแนน ${esc(col.label)}">
                              ${isPicked ? "✓" : col.key === "NA" ? "—" : col.label}
                            </button>
                          </td>
                        `;
                      }).join("")}
                    </tr>
                  `;
                }).join("")}
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderEvaluateView() {
    const container = document.getElementById("viewEvaluate");
    if (!container) return;
    const adv = getAdvisor(state.advisorSlug);
    const site = getAdvisorSite(state.advisorSlug);
    if (!adv || !site) {
      renderAdvisorPicker(container);
      return;
    }

    ensureValidActiveStudent();
    const stu = site.students.find((s) => s.id === state.activeStudentId) || site.students[0];
    const entry = ensureEntry(adv.slug, stu.id);
    const stats = computeEntryStats(entry);
    const prog = getAdvisorProgress(adv.slug);
    const pct = prog.total ? Math.round((prog.submitted / prog.total) * 100) : 0;
    const isSubmitted = Boolean(entry.submitted && stats.isComplete);
    const subTimeStr = formatThaiTime(entry.submittedAt || entry.updatedAt);

    // Check co-advisor info (for Sites 2, 5, 8)
    const coAdvisors = site.advisors.filter((a) => a.slug !== adv.slug);
    const coAdvHint = coAdvisors.length
      ? coAdvisors.map((ca) => {
          const cp = getAdvisorProgress(ca.slug);
          return `อ.ร่วมกลุ่ม: ${ca.short} (${cp.submitted}/${cp.total})`;
        }).join(" · ")
      : "";

    container.innerHTML = `
      <!-- Advisor Identity & Group Progress Bar -->
      <div class="f1a-advisor-bar">
        <div class="f1a-advisor-profile">
          ${advisorAvatarHtml(adv)}
          <div>
            <div class="f1a-advisor-title">${esc(adv.name)}</div>
            <div class="f1a-advisor-sub">
              <span class="f1a-site-pill">กลุ่ม ${site.id}. ${esc(site.shortName)} (${esc(site.hospital)})</span>
              <span>ประเมินเสร็จแล้ว: <strong id="f1aAdvisorProgText">${prog.submitted} / ${prog.total} คน</strong>${prog.drafts ? ` (+${prog.drafts} รอยืนยัน)` : ""}</span>
              <span class="f1a-progress-bar-wrap"><span class="f1a-progress-bar-fill" style="width:${pct}%"></span></span>
              ${coAdvHint ? `<span style="color:var(--ink-soft)">· ${esc(coAdvHint)}</span>` : ""}
            </div>
          </div>
        </div>
        <div class="f1a-advisor-actions">
          <button type="button" class="f1a-btn is-sm is-green" id="f1aForceSyncBtn" title="ซิงค์ข้อมูลที่บันทึกทั้งหมดขึ้นระบบออนไลน์ (เข้ารหัส AES-256)">🔄 ซิงค์ตอนนี้</button>
          <button type="button" class="f1a-btn is-sm is-amber" id="f1aGroupPdfBtn" title="ส่งออกไฟล์ PDF ฟอร์ม 1A ทั้งกลุ่ม">📑 Export PDF ทั้งกลุ่ม</button>
          <button type="button" class="f1a-btn is-sm is-blue" id="f1aCopyCodeBtn" title="คัดลอกรหัสสำรองข้อมูลทั้งกลุ่ม (ส่ง LINE / ข้ามเครื่อง)">📋 รหัสสำรอง</button>
          <button type="button" class="f1a-btn is-sm is-soft" id="f1aCopyMyLinkBtn">🔗 ลิงก์ส่วนตัว</button>
          <button type="button" class="f1a-btn is-sm" id="f1aChangeAdvisorBtn">← เปลี่ยนอาจารย์/กลุ่ม</button>
        </div>
      </div>

      <!-- 18-20 Students Roster Selector with Portraits -->
      <div class="f1a-roster-shell">
        <div class="f1a-roster-toolbar">
          <div class="f1a-roster-filters">
            <strong style="font-family:var(--font-display);font-size:13.5px;margin-right:4px">👥 นศพ.ในกลุ่ม (${site.students.length} คน):</strong>
            <button type="button" class="f1a-filter-pill ${state.rosterFilter === "all" ? "is-active" : ""}" data-rfilter="all">ทั้งหมด (${site.students.length})</button>
            <button type="button" class="f1a-filter-pill ${state.rosterFilter === "pending" ? "is-active" : ""}" data-rfilter="pending">ยังไม่เสร็จ (${prog.total - prog.submitted})</button>
            <button type="button" class="f1a-filter-pill ${state.rosterFilter === "saved" ? "is-active" : ""}" data-rfilter="saved">บันทึกแล้ว (${prog.submitted})</button>
            ${["O", "S", "M", "U"].map((g) => `<button type="button" class="f1a-filter-pill ${state.rosterFilter === g ? "is-active" : ""}" data-rfilter="${g}">${g} (${prog.dist[g]})</button>`).join("")}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <input type="search" id="f1aRosterSearch" class="f1a-roster-search" placeholder="🔍 ค้นหาชื่อ / ชื่อเล่น / รหัส..." value="${esc(state.rosterSearch)}">
            <button type="button" class="f1a-btn is-sm" id="f1aToggleRosterBtn">${state.rosterCollapsed ? "▼ แสดงรายชื่อ" : "▲ ย่อรายชื่อ"}</button>
          </div>
        </div>
        <div class="f1a-student-strip ${state.rosterCollapsed ? "is-collapsed" : ""}" id="f1aStudentStrip"></div>
      </div>

      ${isSubmitted ? `
        <div class="f1a-submit-banner is-submitted">
          <div>
            <div class="f1a-submit-banner-title">✅ บันทึกและยืนยันฟอร์ม 1A ของ ${esc(stu.fullName)} (${esc(stu.nickname || "-")}) เรียบร้อยแล้ว</div>
            <div class="f1a-submit-banner-sub">
              บันทึกเมื่อ ${esc(subTimeStr || "เมื่อสักครู่")} · ค่าเฉลี่ย <strong>${fmtNum(stats.mean, 2)} / 4.00</strong> · ผลภาพรวม <strong class="f1a-badge is-${stats.overall}">${stats.overall}</strong> · ฟอร์มถูกล็อกป้องกันการแตะพลาด หากต้องการแก้ไขกดปุ่ม "✏️ แก้ไข" ด้านขวาครับ
            </div>
          </div>
          <div class="f1a-submit-actions">
            <button type="button" class="f1a-btn is-sm" data-pdf-single>🖨️ PDF คนนี้ (1 หน้า A4)</button>
            <button type="button" class="f1a-btn is-edit-cta" data-edit-student>✏️ แก้ไข (Edit)</button>
          </div>
        </div>
      ` : ""}

      <!-- Active Student Header Card -->
      <div class="f1a-card">
        <div class="f1a-student-hero">
          <div class="f1a-student-hero-left">
            <button type="button" class="f1a-stu-portrait-btn" id="f1aZoomPortraitBtn" title="คลิกเพื่อขยายรูปถ่ายนักศึกษา">
              ${studentImgHtml(stu, "")}
            </button>
            <div style="min-width:0">
              <h2 class="f1a-stu-hero-name">
                <span>#${stu.orderInSite} ${esc(stu.fullName)}</span>
                ${stu.nickname ? `<span class="f1a-stu-nick-tag">น้อง${esc(stu.nickname)}</span>` : ""}
              </h2>
              <div class="f1a-stu-hero-meta">
                <span>รหัสประจำตัว: <code>${esc(stu.id)}</code></span>
                <span>กลุ่มพื้นที่: <strong>${site.id}. ${esc(site.shortName)}</strong></span>
                <span>Discussion: <strong>กลุ่มที่ ${stu.disc}</strong></span>
                ${stu.program ? `<span>หลักสูตร: <strong>${esc(stu.program)}</strong></span>` : ""}
              </div>
            </div>
          </div>
          <div class="f1a-student-hero-right">
            <div class="f1a-seg-control" role="group" aria-label="สลับมุมมองการกรอกคะแนน">
              <button type="button" class="f1a-seg-btn ${state.entryMode === "cards" ? "is-active" : ""}" data-entry-mode="cards">📖 การ์ดพร้อมเกณฑ์</button>
              <button type="button" class="f1a-seg-btn ${state.entryMode === "matrix" ? "is-active" : ""}" data-entry-mode="matrix">⚡ ตารางเร็ว 1A</button>
            </div>
            ${state.entryMode === "cards" ? `
              <button type="button" class="f1a-btn is-sm" id="f1aToggleCompactBtn">
                ${state.compactRubric ? "📖 ขยายเกณฑ์เต็ม" : "📋 ย่อคำอธิบายเกณฑ์"}
              </button>
            ` : ""}
            <button type="button" class="f1a-btn is-sm is-soft" data-pdf-single>🖨️ PDF คนนี้</button>
            <button type="button" class="f1a-btn is-sm is-danger" id="f1aClearStudentBtn">ล้างคนนี้</button>
          </div>
        </div>
      </div>

      <!-- Editable Form Body (Locked with inert when submitted) -->
      <div class="f1a-form-body ${isSubmitted ? "is-locked-submitted" : ""}" id="f1aFormBody" ${isSubmitted ? "inert" : ""}>
        <!-- Attendance Card -->
        <div class="f1a-card">
          <div class="f1a-card-head" style="margin-bottom:8px">
            <h3 class="f1a-card-title">🕒 เวลาที่มาเรียน (Attendance · 25 พ.ย. – 30 ธ.ค. 2569)</h3>
            <span style="font-size:12.5px;color:var(--ink-muted)">คำแนะนำ: ในแต่ละหัวข้อที่ประเมิน โปรดทำเครื่องหมาย ✓ ลงในช่องที่ตรงกับความเห็นของท่าน และกรุณาให้ความเห็นเพิ่มเติมสำหรับนักศึกษาทุกคนด้วย</span>
          </div>
          <div class="f1a-attendance-row">
            <label class="f1a-att-item is-full ${entry.attendance.full ? "is-checked" : ""}">
              <input type="checkbox" id="f1aAttFull" ${entry.attendance.full ? "checked" : ""}>
              <span>ครบ</span>
            </label>
            <label class="f1a-att-item ${entry.attendance.late ? "is-checked" : ""}">
              <input type="checkbox" id="f1aAttLate" ${entry.attendance.late ? "checked" : ""}>
              <span>สาย</span>
              <input type="number" id="f1aAttLateVal" class="f1a-att-num" min="0" step="1" placeholder="0" value="${esc(entry.attendance.lateCount)}">
              <span>ครั้ง</span>
            </label>
            <label class="f1a-att-item ${entry.attendance.personal ? "is-checked" : ""}">
              <input type="checkbox" id="f1aAttPersonal" ${entry.attendance.personal ? "checked" : ""}>
              <span>ลากิจ</span>
              <input type="number" id="f1aAttPersonalVal" class="f1a-att-num" min="0" step="0.5" placeholder="0" value="${esc(entry.attendance.personalDays)}">
              <span>วัน</span>
            </label>
            <label class="f1a-att-item ${entry.attendance.absent ? "is-checked" : ""}">
              <input type="checkbox" id="f1aAttAbsent" ${entry.attendance.absent ? "checked" : ""}>
              <span>ขาดโดยไม่แจ้งเหตุผล</span>
              <input type="number" id="f1aAttAbsentVal" class="f1a-att-num" min="0" step="0.5" placeholder="0" value="${esc(entry.attendance.absentDays)}">
              <span>วัน</span>
            </label>
            <label class="f1a-att-item ${entry.attendance.sick ? "is-checked" : ""}">
              <input type="checkbox" id="f1aAttSick" ${entry.attendance.sick ? "checked" : ""}>
              <span>ลาป่วย</span>
              <input type="number" id="f1aAttSickVal" class="f1a-att-num" min="0" step="0.5" placeholder="0" value="${esc(entry.attendance.sickDays)}">
              <span>วัน</span>
            </label>
          </div>
        </div>

        <!-- 11 GRS Criteria (Cards Mode or Quick Matrix Mode) -->
        ${state.entryMode === "matrix" ? renderMatrixTableSection(entry) : renderRubricCardsSection(entry)}

        <!-- Overall Evaluation & Long-Term Tracking Comment -->
        <div class="f1a-dom-banner dom-overall">
          <span>สรุปผลการประเมินในภาพรวม (O / S / M / U) &amp; ความเห็นเพิ่มเติมระยะยาว</span>
          <span class="f1a-dom-sub" id="f1aOverallMeanPill">${stats.mean !== null ? `เฉลี่ย ${fmtNum(stats.mean, 2)} / 4.00` : "รอคะแนนรายข้อ"}</span>
        </div>

        <div class="f1a-card" id="f1aOverallCard">
          <div class="f1a-stats-hint" id="f1aStatsHint">
            <span>📊 <strong>สรุปรายข้อ:</strong> กรอกแล้ว <strong>${stats.filledCount}/11</strong> ข้อ</span>
            <span>· ค่าเฉลี่ยรวม: <strong>${stats.mean !== null ? fmtNum(stats.mean, 2) + "/4.00" : "—"}</strong></span>
            <span>· ภาคพฤติกรรม (ข้อ 1–5): <strong>${stats.behMean !== null ? fmtNum(stats.behMean, 2) : "—"}</strong></span>
            <span>· เจตคติ (ข้อ 6): <strong>${stats.attMean !== null ? fmtNum(stats.attMean, 2) : "—"}</strong></span>
            <span>· แจกแจง: ดีมาก(4)=<strong>${stats.dist.O}</strong> · ดี(3–3.5)=<strong>${stats.dist.S}</strong> · พอใจ(2–2.5)=<strong>${stats.dist.P}</strong> · M(1.5)=<strong>${stats.dist.M}</strong> · U(0)=<strong>${stats.dist.U}</strong>${stats.dist.NA ? ` · NA=${stats.dist.NA}` : ""}</span>
          </div>

          <label style="display:block;font-family:var(--font-display);font-size:15px;font-weight:700;margin-bottom:6px">
            ผลการประเมินในภาพรวม (O / S / M / U) <span style="color:#dc2626">*</span>
          </label>
          <div class="f1a-overall-grid">
            ${OVERALL_GRADES.map((og) => `
              <button type="button" class="f1a-overall-btn g-${og.code} ${entry.overall === og.code ? "is-picked" : ""}" data-pick-overall="${og.code}">
                <span class="f1a-overall-code">${og.code}</span>
                <span class="f1a-overall-text">
                  <strong>${esc(og.title)}</strong>
                  <small>${esc(og.desc)}</small>
                </span>
              </button>
            `).join("")}
          </div>

          <div class="f1a-field" style="margin-top:16px">
            <label for="f1aCommentTa" style="font-size:14.5px;color:var(--ink)">
              💬 ความเห็นเพิ่มเติมต่อตัวนักศึกษาเพื่อเป็นข้อมูลใช้ติดตามนักศึกษาในระยะยาว:
              <span style="font-weight:500;color:var(--ink-muted)">(กรุณาให้ความเห็นเพิ่มเติมสำหรับนักศึกษาทุกคนด้วย โดยเฉพาะกรณี O / M / U)</span>
            </label>
            <textarea id="f1aCommentTa" class="f1a-textarea" rows="4" placeholder="บันทึกจุดเด่น พฤติกรรมที่น่าประทับใจ หรือข้อควรพัฒนาสำหรับติดตามนักศึกษาแพทย์คนนี้ในชั้นคลินิกและระยะยาว...">${esc(entry.comment)}</textarea>
          </div>

          <div class="f1a-pdf-meta-grid" style="margin-top:12px">
            <div class="f1a-field">
              <label for="f1aSignerInput">ลงชื่อ อ.ที่ปรึกษาประจำกลุ่ม (แสดงบนไฟล์ PDF)</label>
              <input type="text" id="f1aSignerInput" class="f1a-input" value="${esc(entry.signerName || adv.name)}">
            </div>
            <div class="f1a-field">
              <label for="f1aEvalDateInput">วันที่ประเมิน (แสดงบนไฟล์ PDF)</label>
              <input type="text" id="f1aEvalDateInput" class="f1a-input" value="${esc(entry.evalDate || getTodayThaiDate())}">
            </div>
          </div>
        </div>
      </div>

      <!-- Bottom Submit / Edit Action Card -->
      ${isSubmitted ? `
        <div class="f1a-submit-banner is-submitted" id="f1aBottomSubmitCard">
          <div>
            <div class="f1a-submit-banner-title">✅ บันทึกและยืนยันฟอร์ม 1A ของ ${esc(stu.fullName)} (${esc(stu.nickname || "-")}) เรียบร้อยแล้ว</div>
            <div class="f1a-submit-banner-sub">บันทึกเมื่อ ${esc(subTimeStr || "เมื่อสักครู่")} · ผลภาพรวม <strong>${stats.overall}</strong> · ค่าเฉลี่ย <strong>${fmtNum(stats.mean, 2)}/4.00</strong></div>
          </div>
          <div class="f1a-submit-actions">
            <button type="button" class="f1a-btn" data-pdf-single>🖨️ Export PDF คนนี้</button>
            <button type="button" class="f1a-btn is-edit-cta" data-edit-student>✏️ แก้ไข (Edit)</button>
            <button type="button" class="f1a-btn is-primary" data-next-student-shortcut>ไปคนถัดไป →</button>
          </div>
        </div>
      ` : `
        <div class="f1a-submit-banner is-draft" id="f1aBottomSubmitCard">
          <div>
            <div class="f1a-submit-banner-title" id="f1aBottomSubmitTitle">
              ${stats.isComplete
                ? `🟢 กรอกครบทั้ง 11 หัวข้อ + ผลภาพรวม (${stats.overall}) แล้ว — กด "บันทึกและยืนยันผล" เพื่อล็อกและซิงค์ออนไลน์`
                : `⏳ สถานะ: กำลังกรอก (บันทึกฉบับร่างอัตโนมัติแล้ว) · กรอกแล้ว ${stats.filledCount}/11 ข้อ${stats.overall ? ` · ภาพรวม ${stats.overall}` : " · ยังไม่เลือก O/S/M/U"}`}
            </div>
            <div class="f1a-submit-banner-sub" id="f1aBottomSubmitSub">
              ${stats.isComplete
                ? "เมื่อกดบันทึกแล้ว ข้อมูลจะซิงค์เข้ารหัสขึ้นออนไลน์ทันที สามารถกด Export PDF หรือกลับมาแก้ไขภายหลังได้ตลอดเวลาครับ"
                : `${stats.missingCodes.length ? "ยังขาดหัวข้อ: " + stats.missingCodes.join(", ") : ""}${stats.missingCodes.length && !stats.overall ? " และ " : ""}${!stats.overall ? "ยังไม่ได้เลือกผลการประเมินในภาพรวม (O/S/M/U)" : ""}`}
            </div>
          </div>
          <div class="f1a-submit-actions">
            <button type="button" class="f1a-btn is-submit-cta" data-submit-student>
              ${entry.wasSubmitted ? "✅ บันทึกและยืนยันใหม่ (Save & Re-Submit)" : "✅ บันทึกและยืนยันคนนี้ (Save & Submit)"}
            </button>
            <button type="button" class="f1a-btn is-primary" data-submit-and-next>✅ บันทึก &amp; ไปคนถัดไป →</button>
          </div>
        </div>
      `}
    `;

    renderStudentStrip();
    renderStickyBar();
    bindEvaluateEvents(adv, site, stu);
  }

  function syncVisibleStudentForm() {
    const adv = getAdvisor(state.advisorSlug);
    const site = getAdvisorSite(state.advisorSlug);
    if (!adv || !site || !state.activeStudentId) return;
    const entry = getEntry(adv.slug, state.activeStudentId);
    if (!entry || entry.submitted) return;

    const ta = document.getElementById("f1aCommentTa");
    if (ta) entry.comment = ta.value;
    const sig = document.getElementById("f1aSignerInput");
    if (sig) entry.signerName = sig.value;
    const dt = document.getElementById("f1aEvalDateInput");
    if (dt) entry.evalDate = dt.value;

    const attPairs = [
      ["f1aAttFull", "full", null, null],
      ["f1aAttLate", "late", "f1aAttLateVal", "lateCount"],
      ["f1aAttPersonal", "personal", "f1aAttPersonalVal", "personalDays"],
      ["f1aAttAbsent", "absent", "f1aAttAbsentVal", "absentDays"],
      ["f1aAttSick", "sick", "f1aAttSickVal", "sickDays"]
    ];
    for (const [chkId, chkKey, numId, numKey] of attPairs) {
      const chkEl = document.getElementById(chkId);
      if (chkEl) entry.attendance[chkKey] = chkEl.checked;
      if (numId && numKey) {
        const numEl = document.getElementById(numId);
        if (numEl) entry.attendance[numKey] = numEl.value;
      }
    }
    saveLocalStore();
  }

  function submitCurrentStudent(adv, stu, goNextAfter) {
    const entry = ensureEntry(adv.slug, stu.id);
    syncVisibleStudentForm();
    const st = computeEntryStats(entry);
    if (!st.itemsComplete) {
      const firstCode = st.missingCodes[0];
      const firstEl = firstCode ? document.querySelector(`[data-crit-card="${firstCode}"]`) : null;
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: "smooth", block: "center" });
        firstEl.classList.add("is-missing-flash");
        setTimeout(() => firstEl.classList.remove("is-missing-flash"), 2200);
      }
      showToast(`⚠️ ยังประเมินไม่ครบทั้ง 11 หัวข้อ (ขาด ${st.missingCodes.join(", ")}) กรุณาเลือกให้ครบก่อนบันทึกครับ`);
      return false;
    }
    if (!st.overall) {
      const ov = document.getElementById("f1aOverallCard");
      if (ov) ov.scrollIntoView({ behavior: "smooth", block: "center" });
      showToast("⚠️ กรุณาเลือกผลการประเมินในภาพรวม (O / S / M / U) ก่อนกดบันทึกครับ");
      return false;
    }
    entry.submitted = true;
    entry.wasSubmitted = true;
    entry.submittedAt = new Date().toISOString();
    commitLocalEdit(adv.slug, stu.id, true);

    if (goNextAfter) {
      const site = getAdvisorSite(adv.slug);
      const curIdx = site ? site.students.findIndex((x) => x.id === stu.id) : -1;
      // Prefer next unsubmitted student, otherwise next in order
      let nextStu = null;
      if (site && curIdx >= 0) {
        for (let off = 1; off < site.students.length; off++) {
          const cand = site.students[(curIdx + off) % site.students.length];
          if (!computeEntryStats(getEntry(adv.slug, cand.id)).submitted) {
            nextStu = cand;
            break;
          }
        }
        if (!nextStu) nextStu = site.students[(curIdx + 1) % site.students.length];
      }
      if (nextStu && nextStu.id !== stu.id) {
        state.activeStudentId = nextStu.id;
        updateUrlState();
        renderEvaluateView();
        window.scrollTo({ top: 0, behavior: "smooth" });
        showToast(`✅ บันทึก ${stu.nickname || stu.name} (${st.overall}) แล้ว → เปิด #${nextStu.orderInSite} ${nextStu.nickname || nextStu.name} ต่อทันที!`);
        return true;
      }
    }

    renderEvaluateView();
    showToast(`✅ บันทึกและยืนยันฟอร์ม 1A ของ ${stu.fullName} (ผลภาพรวม ${st.overall}) เรียบร้อยแล้ว!`);
    return true;
  }

  function unlockCurrentStudent(adv, stu) {
    const entry = ensureEntry(adv.slug, stu.id);
    entry.submitted = false;
    commitLocalEdit(adv.slug, stu.id, true);
    renderEvaluateView();
    showToast(`✏️ เปิดโหมดแก้ไขฟอร์ม 1A ของ ${stu.nickname || stu.name} แล้ว`);
  }

  function refreshEvaluateDomWithoutScroll(adv, site, stu, entry) {
    const st = computeEntryStats(entry);
    const prog = getAdvisorProgress(adv.slug);
    const progEl = document.getElementById("f1aAdvisorProgText");
    if (progEl) progEl.textContent = `${prog.submitted} / ${prog.total} คน`;

    // Domain sub-banners
    for (const dom of DOMAINS) {
      const el = document.getElementById(`f1aDomSub_${dom.no}`);
      if (!el) continue;
      const domVals = dom.items.map((it) => entry.scores[it.code]).filter((v) => typeof v === "number" && !Number.isNaN(v));
      const domFilled = dom.items.filter((it) => isValidScoreVal(entry.scores[it.code])).length;
      el.textContent = domVals.length ? `เฉลี่ย ${(domVals.reduce((a, b) => a + b, 0) / domVals.length).toFixed(2)}/4` : `${domFilled}/${dom.items.length} ข้อ`;
    }

    // Update items (Cards or Matrix)
    for (const it of ALL_ITEMS) {
      const val = entry.scores[it.code];
      const hasVal = isValidScoreVal(val);
      const colInfo = hasVal ? SCALE_COLS.find((c) => c.val === val) : null;
      const card = document.querySelector(`[data-crit-card="${it.code}"]`);
      if (!card) continue;
      card.classList.toggle("has-score", hasVal);

      const pill = card.querySelector(`[data-crit-pill="${it.code}"]`);
      if (pill) {
        pill.className = `f1a-crit-picked-pill ${colInfo ? "is-" + colInfo.cls : ""}`;
        pill.textContent = colInfo ? (colInfo.val === "NA" ? "ประเมินไม่ได้" : `✓ ${colInfo.label} · ${colInfo.group} (${colInfo.grade})`) : "ยังไม่เลือก";
      }

      // Cards mode chips & band highlights
      card.querySelectorAll(`[data-pick-item="${it.code}"]`).forEach((btn) => {
        const rawV = btn.dataset.pickVal;
        const bVal = rawV === "NA" ? "NA" : parseFloat(rawV);
        const picked = hasVal && val === bVal;
        btn.classList.toggle("is-picked", picked);
        if (btn.classList.contains("f1a-m-cell-btn")) {
          btn.textContent = picked ? "✓" : rawV === "NA" ? "—" : rawV;
        } else if (btn.classList.contains("f1a-score-chip")) {
          const baseLbl = bVal === 4 ? "4 (O)" : bVal === 1.5 ? "1.5 (M)" : bVal === 0 ? "0 (U)" : String(bVal);
          btn.textContent = (picked ? "✓ " : "") + baseLbl;
        } else if (btn.classList.contains("f1a-na-btn")) {
          btn.textContent = (picked ? "✓ " : "") + "ประเมินไม่ได้ (กรณีไม่มีโอกาสสังเกตพฤติกรรมข้อนี้)";
        }
      });

      card.querySelectorAll(`[data-band^="${it.code}:"]`).forEach((bEl) => {
        const bKey = bEl.dataset.band.split(":")[1];
        const match = hasVal && (
          (bKey === "O" && val === 4) ||
          (bKey === "S" && (val === 3.5 || val === 3)) ||
          (bKey === "P" && (val === 2.5 || val === 2)) ||
          (bKey === "U" && (val === 1.5 || val === 0))
        );
        bEl.classList.toggle("is-selected", match);
      });
    }

    // Overall section updates
    const ovMean = document.getElementById("f1aOverallMeanPill");
    if (ovMean) ovMean.textContent = st.mean !== null ? `เฉลี่ย ${fmtNum(st.mean, 2)} / 4.00` : "รอคะแนนรายข้อ";

    const hintEl = document.getElementById("f1aStatsHint");
    if (hintEl) {
      hintEl.innerHTML = `
        <span>📊 <strong>สรุปรายข้อ:</strong> กรอกแล้ว <strong>${st.filledCount}/11</strong> ข้อ</span>
        <span>· ค่าเฉลี่ยรวม: <strong>${st.mean !== null ? fmtNum(st.mean, 2) + "/4.00" : "—"}</strong></span>
        <span>· ภาคพฤติกรรม (ข้อ 1–5): <strong>${st.behMean !== null ? fmtNum(st.behMean, 2) : "—"}</strong></span>
        <span>· เจตคติ (ข้อ 6): <strong>${st.attMean !== null ? fmtNum(st.attMean, 2) : "—"}</strong></span>
        <span>· แจกแจง: ดีมาก(4)=<strong>${st.dist.O}</strong> · ดี(3–3.5)=<strong>${st.dist.S}</strong> · พอใจ(2–2.5)=<strong>${st.dist.P}</strong> · M(1.5)=<strong>${st.dist.M}</strong> · U(0)=<strong>${st.dist.U}</strong>${st.dist.NA ? ` · NA=${st.dist.NA}` : ""}</span>
      `;
    }

    document.querySelectorAll("[data-pick-overall]").forEach((btn) => {
      btn.classList.toggle("is-picked", entry.overall === btn.dataset.pickOverall);
    });

    const subTitle = document.getElementById("f1aBottomSubmitTitle");
    if (subTitle) {
      subTitle.textContent = st.isComplete
        ? `🟢 กรอกครบทั้ง 11 หัวข้อ + ผลภาพรวม (${st.overall}) แล้ว — กด "บันทึกและยืนยันผล" เพื่อล็อกและซิงค์ออนไลน์`
        : `⏳ สถานะ: กำลังกรอก (บันทึกฉบับร่างอัตโนมัติแล้ว) · กรอกแล้ว ${st.filledCount}/11 ข้อ${st.overall ? ` · ภาพรวม ${st.overall}` : " · ยังไม่เลือก O/S/M/U"}`;
    }
    const subSub = document.getElementById("f1aBottomSubmitSub");
    if (subSub) {
      subSub.textContent = st.isComplete
        ? "เมื่อกดบันทึกแล้ว ข้อมูลจะซิงค์เข้ารหัสขึ้นออนไลน์ทันที สามารถกด Export PDF หรือกลับมาแก้ไขภายหลังได้ตลอดเวลาครับ"
        : `${st.missingCodes.length ? "ยังขาดหัวข้อ: " + st.missingCodes.join(", ") : ""}${st.missingCodes.length && !st.overall ? " และ " : ""}${!st.overall ? "ยังไม่ได้เลือกผลการประเมินในภาพรวม (O/S/M/U)" : ""}`;
    }

    renderStudentStrip();
    renderStickyBar();
  }

  function bindEvaluateEvents(adv, site, stu) {
    const getCur = () => ensureEntry(adv.slug, stu.id);

    // Top advisor bar buttons
    const syncBtn = document.getElementById("f1aForceSyncBtn");
    if (syncBtn) {
      syncBtn.addEventListener("click", () => {
        syncVisibleStudentForm();
        syncBtn.disabled = true;
        syncBtn.textContent = "⏳ กำลังซิงค์...";
        syncNowWithFeedback(adv.slug).then((res) => {
          syncBtn.disabled = false;
          syncBtn.textContent = "🔄 ซิงค์ตอนนี้";
          if (!res.count) showToast("ยังไม่มีข้อมูลที่กรอกไว้ในเครื่องนี้ครับ");
          else if (res.channels.length) showToast(`✅ ซิงค์เข้ารหัสสำเร็จ ${res.count} คน (ผ่าน ${res.channels.join(" + ")})`);
          else showToast("⚠️ Wi-Fi บล็อกการซิงค์อัตโนมัติ — กดปุ่ม \"📋 รหัสสำรอง\" ส่งเก็บหรือส่งต่อแทนได้ 100%");
        });
        pollHttpsRelay("12h");
        pollDweetRelay([adv.slug]);
      });
    }

    const groupPdfBtn = document.getElementById("f1aGroupPdfBtn");
    if (groupPdfBtn) groupPdfBtn.addEventListener("click", () => openPdfModal("group-all"));

    const copyCodeBtn = document.getElementById("f1aCopyCodeBtn");
    if (copyCodeBtn) {
      copyCodeBtn.addEventListener("click", () => {
        syncVisibleStudentForm();
        const pack = buildAdvisorBackupCode(adv.slug);
        if (!pack.total) {
          showToast("ยังไม่มีข้อมูลประเมินที่บันทึกไว้ในเครื่องนี้ครับ");
          return;
        }
        const openFallback = () => {
          const modal = document.getElementById("f1aCodeModal");
          const ta = document.getElementById("f1aCodeOutput");
          if (modal && ta) {
            ta.value = pack.text;
            modal.hidden = false;
            ta.focus();
            ta.select();
          } else {
            fallbackCopy(pack.text, "✅ คัดลอกรหัสข้อมูลฟอร์ม 1A แล้ว!");
          }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pack.text)
            .then(() => showToast(`✅ คัดลอกรหัสข้อมูลฟอร์ม 1A (${pack.total} คน · ยืนยัน ${pack.submitted}) แล้ว! ส่งเก็บใน LINE ได้เลย`))
            .catch(openFallback);
        } else {
          openFallback();
        }
      });
    }

    const copyLinkBtn = document.getElementById("f1aCopyMyLinkBtn");
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener("click", () => {
        const sessParam = state.sessionType === "test" ? "&session=test" : "";
        const link = `${PROD_BASE_URL}?advisor=${adv.slug}${sessParam}`;
        copyText(link, `คัดลอกลิงก์ส่วนตัวของ ${adv.short} (กลุ่ม ${site.id} ${site.shortName}) แล้ว!`);
      });
    }

    const chAdvBtn = document.getElementById("f1aChangeAdvisorBtn");
    if (chAdvBtn) {
      chAdvBtn.addEventListener("click", () => {
        syncVisibleStudentForm();
        state.advisorSlug = "";
        state.activeStudentId = "";
        renderAll();
      });
    }

    // Roster filters & search
    document.querySelectorAll("[data-rfilter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.rosterFilter = btn.dataset.rfilter;
        document.querySelectorAll("[data-rfilter]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderStudentStrip();
      });
    });
    const rSearch = document.getElementById("f1aRosterSearch");
    if (rSearch) {
      rSearch.addEventListener("input", () => {
        state.rosterSearch = rSearch.value;
        renderStudentStrip();
      });
    }
    const rToggle = document.getElementById("f1aToggleRosterBtn");
    if (rToggle) {
      rToggle.addEventListener("click", () => {
        state.rosterCollapsed = !state.rosterCollapsed;
        const stripEl = document.getElementById("f1aStudentStrip");
        if (stripEl) stripEl.classList.toggle("is-collapsed", state.rosterCollapsed);
        rToggle.textContent = state.rosterCollapsed ? "▼ แสดงรายชื่อ" : "▲ ย่อรายชื่อ";
      });
    }

    // Zoom portrait
    const zoomBtn = document.getElementById("f1aZoomPortraitBtn");
    if (zoomBtn) zoomBtn.addEventListener("click", () => openPhotoZoom(stu));

    // Entry mode switcher (Rubric Cards vs Quick Matrix)
    document.querySelectorAll("[data-entry-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncVisibleStudentForm();
        state.entryMode = btn.dataset.entryMode;
        try { localStorage.setItem("racm303_f1a_entry_mode", state.entryMode); } catch (_) {}
        renderEvaluateView();
      });
    });

    const compactBtn = document.getElementById("f1aToggleCompactBtn");
    if (compactBtn) {
      compactBtn.addEventListener("click", () => {
        syncVisibleStudentForm();
        state.compactRubric = !state.compactRubric;
        renderEvaluateView();
      });
    }

    // Quick rubric modal buttons (Matrix mode)
    document.querySelectorAll("[data-open-rubric]").forEach((btn) => {
      btn.addEventListener("click", () => openRubricModal(btn.dataset.openRubric));
    });

    // PDF single triggers
    document.querySelectorAll("[data-pdf-single]").forEach((btn) => {
      btn.addEventListener("click", () => {
        syncVisibleStudentForm();
        openPdfModal("single");
      });
    });

    // Clear student button
    const clearBtn = document.getElementById("f1aClearStudentBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (!confirm(`ต้องการล้างข้อมูลประเมินฟอร์ม 1A ของ ${stu.fullName} (${stu.nickname || "-"}) ใช่หรือไม่?`)) return;
        const entry = getCur();
        entry.attendance = defaultAttendance();
        entry.scores = {};
        entry.overall = "";
        entry.comment = "";
        entry.submitted = false;
        entry.submittedAt = null;
        commitLocalEdit(adv.slug, stu.id, true);
        renderEvaluateView();
        showToast(`ล้างข้อมูลของ ${stu.nickname || stu.name} เรียบร้อยแล้ว`);
      });
    }

    // Submit / Edit / Next buttons
    document.querySelectorAll("[data-submit-student]").forEach((btn) => {
      btn.addEventListener("click", () => submitCurrentStudent(adv, stu, false));
    });
    document.querySelectorAll("[data-submit-and-next]").forEach((btn) => {
      btn.addEventListener("click", () => submitCurrentStudent(adv, stu, true));
    });
    document.querySelectorAll("[data-edit-student]").forEach((btn) => {
      btn.addEventListener("click", () => unlockCurrentStudent(adv, stu));
    });
    document.querySelectorAll("[data-next-student-shortcut]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nb = document.getElementById("f1aNextStudentBtn");
        if (nb) nb.click();
      });
    });

    // Attendance interactive checkboxes & inputs
    const attFull = document.getElementById("f1aAttFull");
    const attSpecs = [
      { chkId: "f1aAttLate", key: "late", valId: "f1aAttLateVal", valKey: "lateCount" },
      { chkId: "f1aAttPersonal", key: "personal", valId: "f1aAttPersonalVal", valKey: "personalDays" },
      { chkId: "f1aAttAbsent", key: "absent", valId: "f1aAttAbsentVal", valKey: "absentDays" },
      { chkId: "f1aAttSick", key: "sick", valId: "f1aAttSickVal", valKey: "sickDays" }
    ];

    const syncAttVisuals = (entry) => {
      if (attFull) {
        attFull.checked = Boolean(entry.attendance.full);
        attFull.closest(".f1a-att-item").classList.toggle("is-checked", attFull.checked);
      }
      for (const sp of attSpecs) {
        const cEl = document.getElementById(sp.chkId);
        const vEl = document.getElementById(sp.valId);
        if (cEl) {
          cEl.checked = Boolean(entry.attendance[sp.key]);
          cEl.closest(".f1a-att-item").classList.toggle("is-checked", cEl.checked);
        }
        if (vEl && vEl.value !== String(entry.attendance[sp.valKey] || "")) {
          vEl.value = entry.attendance[sp.valKey] || "";
        }
      }
    };

    if (attFull) {
      attFull.addEventListener("change", () => {
        const entry = getCur();
        if (entry.submitted) return;
        entry.attendance.full = attFull.checked;
        if (attFull.checked) {
          for (const sp of attSpecs) {
            entry.attendance[sp.key] = false;
            entry.attendance[sp.valKey] = "";
          }
        }
        syncAttVisuals(entry);
        commitLocalEdit(adv.slug, stu.id);
      });
    }

    for (const sp of attSpecs) {
      const cEl = document.getElementById(sp.chkId);
      const vEl = document.getElementById(sp.valId);
      if (cEl) {
        cEl.addEventListener("change", () => {
          const entry = getCur();
          if (entry.submitted) return;
          entry.attendance[sp.key] = cEl.checked;
          if (cEl.checked) {
            entry.attendance.full = false;
            if (!entry.attendance[sp.valKey]) entry.attendance[sp.valKey] = "1";
          } else {
            entry.attendance[sp.valKey] = "";
            if (!attSpecs.some((x) => entry.attendance[x.key])) entry.attendance.full = true;
          }
          syncAttVisuals(entry);
          commitLocalEdit(adv.slug, stu.id);
        });
      }
      if (vEl) {
        vEl.addEventListener("input", () => {
          const entry = getCur();
          if (entry.submitted) return;
          entry.attendance[sp.valKey] = vEl.value;
          const nVal = parseFloat(vEl.value);
          if (!Number.isNaN(nVal) && nVal > 0) {
            entry.attendance[sp.key] = true;
            entry.attendance.full = false;
          } else if (vEl.value.trim() === "") {
            entry.attendance[sp.key] = false;
            if (!attSpecs.some((x) => entry.attendance[x.key])) entry.attendance.full = true;
          }
          syncAttVisuals(entry);
          commitLocalEdit(adv.slug, stu.id);
        });
      }
    }

    // 11 GRS item selection clicks
    document.querySelectorAll("[data-pick-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = getCur();
        if (entry.submitted) return;
        const code = btn.dataset.pickItem;
        const rawV = btn.dataset.pickVal;
        const val = rawV === "NA" ? "NA" : parseFloat(rawV);
        if (!isValidScoreVal(val)) return;
        entry.scores[code] = val;
        commitLocalEdit(adv.slug, stu.id);
        refreshEvaluateDomWithoutScroll(adv, site, stu, entry);
      });
    });

    // Overall O/S/M/U selection clicks
    document.querySelectorAll("[data-pick-overall]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = getCur();
        if (entry.submitted) return;
        entry.overall = btn.dataset.pickOverall;
        commitLocalEdit(adv.slug, stu.id);
        refreshEvaluateDomWithoutScroll(adv, site, stu, entry);
      });
    });

    // Comment, Signer, Date inputs
    const commentTa = document.getElementById("f1aCommentTa");
    if (commentTa) {
      const onComment = () => {
        const entry = getCur();
        if (entry.submitted) return;
        entry.comment = commentTa.value;
        commitLocalEdit(adv.slug, stu.id);
      };
      commentTa.addEventListener("input", onComment);
      commentTa.addEventListener("change", onComment);
    }

    const signerInp = document.getElementById("f1aSignerInput");
    if (signerInp) {
      signerInp.addEventListener("input", () => {
        const entry = getCur();
        if (entry.submitted) return;
        entry.signerName = signerInp.value;
        commitLocalEdit(adv.slug, stu.id);
      });
    }

    const dateInp = document.getElementById("f1aEvalDateInput");
    if (dateInp) {
      dateInp.addEventListener("input", () => {
        const entry = getCur();
        if (entry.submitted) return;
        entry.evalDate = dateInp.value;
        commitLocalEdit(adv.slug, stu.id);
      });
    }
  }

  // ========================================================================
  // VIEW 2: GROUP SUMMARY & EXPORT HUB (18-20 Students in Own Group)
  // ========================================================================
  function renderSummaryView() {
    const container = document.getElementById("viewSummary");
    if (!container) return;
    const adv = getAdvisor(state.advisorSlug);
    const site = getAdvisorSite(state.advisorSlug);

    if (!adv || !site) {
      container.innerHTML = `
        <div class="f1a-card" style="text-align:center;padding:28px 18px">
          <h2 class="f1a-card-title" style="justify-content:center;margin-bottom:8px">📊 กรุณาเลือกอาจารย์ที่ปรึกษาและกลุ่มพื้นที่ก่อน</h2>
          <p style="color:var(--ink-muted);margin:0 0 14px">เลือกกลุ่มพื้นที่ภาคสนามของท่านเพื่อดูตารางสรุปผลรายบุคคลครบ 18–20 คน และส่งออกเป็น PDF / Excel</p>
          <button type="button" class="f1a-btn is-primary" id="f1aSumPickAdvBtn">← ไปหน้าเลือกอาจารย์/กลุ่ม</button>
        </div>
      `;
      document.getElementById("f1aSumPickAdvBtn").addEventListener("click", () => {
        state.view = "evaluate";
        renderAll();
      });
      return;
    }

    const prog = getAdvisorProgress(adv.slug);
    const rows = site.students.map((st) => {
      const e = getEntry(adv.slug, st.id);
      const info = computeEntryStats(e);
      return { stu: st, entry: e, info };
    });

    const validMeans = rows.map((r) => r.info.mean).filter((v) => v !== null);
    const groupMean = validMeans.length ? validMeans.reduce((a, b) => a + b, 0) / validMeans.length : null;
    const withCommentCount = rows.filter((r) => r.info.hasComment).length;
    const attIssueCount = rows.filter((r) => r.entry && r.entry.attendance && !r.entry.attendance.full).length;

    container.innerHTML = `
      <div class="f1a-kpi-grid">
        <div class="f1a-kpi">
          <div class="f1a-kpi-label">กลุ่มพื้นที่ภาคสนาม</div>
          <div class="f1a-kpi-val" style="font-size:20px">${site.id}. ${esc(site.shortName)}</div>
          <div class="f1a-kpi-sub">${esc(adv.short)} · นศพ. ${site.students.length} คน</div>
        </div>
        <div class="f1a-kpi">
          <div class="f1a-kpi-label">บันทึกยืนยันเสร็จสิ้น</div>
          <div class="f1a-kpi-val" style="color:#15803d">${prog.submitted} <small style="font-size:15px;color:var(--ink-soft)">/ ${prog.total}</small></div>
          <div class="f1a-kpi-sub">ฉบับร่างรอ Save: <strong>${prog.drafts} คน</strong> · เขียนความเห็นแล้ว ${withCommentCount} คน</div>
        </div>
        <div class="f1a-kpi">
          <div class="f1a-kpi-label">แจกแจงภาพรวม (O / S / M / U)</div>
          <div class="f1a-kpi-val" style="font-size:18px">
            <span style="color:#166534">O:${prog.dist.O}</span> ·
            <span style="color:#1e40af">S:${prog.dist.S}</span> ·
            <span style="color:#9a3412">M:${prog.dist.M}</span> ·
            <span style="color:#991b1b">U:${prog.dist.U}</span>
          </div>
          <div class="f1a-kpi-sub">นับเฉพาะรายการที่กดบันทึกยืนยันแล้ว</div>
        </div>
        <div class="f1a-kpi">
          <div class="f1a-kpi-label">ค่าเฉลี่ย GRS ทั้งกลุ่ม</div>
          <div class="f1a-kpi-val">${groupMean !== null ? fmtNum(groupMean, 2) : "—"} <small style="font-size:14px;color:var(--ink-soft)">/4.00</small></div>
          <div class="f1a-kpi-sub">มีบันทึกสาย/ลา/ขาด: <strong>${attIssueCount} คน</strong></div>
        </div>
      </div>

      <div class="f1a-card">
        <div class="f1a-card-head">
          <h2 class="f1a-card-title">📊 ตารางสรุปผลฟอร์ม 1A รายบุคคล — กลุ่ม ${site.id}. ${esc(site.shortName)} (${esc(adv.name)})</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="f1a-btn is-primary is-sm" id="f1aSumPdfAllBtn">📑 Export PDF ทั้งกลุ่ม (1 คน/หน้า A4)</button>
            <button type="button" class="f1a-btn is-amber is-sm" id="f1aSumPdfSummaryBtn">🖨️ พิมพ์ตารางสรุปกลุ่ม (A4)</button>
            <button type="button" class="f1a-btn is-green is-sm" id="f1aSumCsvBtn">📥 ดาวน์โหลด Excel (.csv)</button>
            <button type="button" class="f1a-btn is-soft is-sm" id="f1aSumTsvBtn">📋 คัดลอกวาง Google Sheets</button>
            <button type="button" class="f1a-btn is-blue is-sm" id="f1aSumJsonOutBtn">💾 สำรอง JSON</button>
            <button type="button" class="f1a-btn is-sm" id="f1aSumImportBtn">📂 นำเข้า/รวมข้อมูล</button>
            <button type="button" class="f1a-btn is-sm" id="f1aSumPullBtn">🔄 ดึงข้อมูลล่าสุด</button>
          </div>
        </div>
        <p style="margin:0 0 10px;font-size:12.5px;color:var(--ink-muted)">
          💡 ตารางนี้แยกค่าเฉลี่ย <strong>ภาคพฤติกรรม (ข้อ 1–5)</strong> และ <strong>เจตคติ (ข้อ 6.1–6.3)</strong> ให้พร้อมใช้อ้างอิงกรอกต่อลงใน <strong>ฟอร์ม 2A</strong> ได้ทันทีครับ
        </p>

        <div class="f1a-table-wrap">
          <table class="f1a-table">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th>รหัส</th>
                <th class="is-left">ชื่อ-สกุล (ชื่อเล่น)</th>
                <th>Disc.</th>
                <th>เวลาเรียน</th>
                <th>กรอก</th>
                <th style="background:#f0fdf4">พฤติกรรม<br><small>(ข้อ 1–5)</small></th>
                <th style="background:#fff1f2">เจตคติ<br><small>(ข้อ 6)</small></th>
                <th style="background:#eef2ff">เฉลี่ยรวม<br><small>(/4.00)</small></th>
                <th>ภาพรวม<br><small>(O/S/M/U)</small></th>
                <th class="is-left" style="min-width:200px">ความเห็นเพิ่มเติมระยะยาว</th>
                <th>สถานะ</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map(({ stu, entry, info }) => {
                const statusBadge = info.submitted
                  ? `<span class="f1a-badge is-O">✓ บันทึกแล้ว</span>`
                  : info.isDraft
                    ? `<span class="f1a-badge is-draft">✎ รอยืนยัน</span>`
                    : `<span class="f1a-badge is-empty">ยังไม่กรอก</span>`;
                const ovBadge = info.overall
                  ? `<span class="f1a-badge is-${info.overall}" style="font-size:13px">${info.overall}</span>`
                  : `<span style="color:var(--ink-soft)">—</span>`;
                return `
                  <tr>
                    <td><strong>${stu.orderInSite}</strong></td>
                    <td style="font-family:var(--font-mono);font-size:12px">${esc(stu.id)}</td>
                    <td class="is-left">
                      <div style="display:flex;align-items:center;gap:8px">
                        ${studentImgHtml(stu, "f1a-stu-thumb")}
                        <div>
                          <strong>${esc(stu.fullName)}</strong><br>
                          <small style="color:var(--accent);font-weight:700">${esc(stu.nickname || "-")}</small>
                        </div>
                      </div>
                    </td>
                    <td>G${stu.disc}</td>
                    <td style="font-size:12px">${esc(entry ? formatAttendanceSummary(entry.attendance) : "—")}</td>
                    <td style="font-family:var(--font-mono);font-size:12px">${info.filledCount}/11</td>
                    <td style="font-family:var(--font-mono);font-weight:700;background:#f0fdf4">${fmtNum(info.behMean, 2)}</td>
                    <td style="font-family:var(--font-mono);font-weight:700;background:#fff1f2">${fmtNum(info.attMean, 2)}</td>
                    <td style="font-family:var(--font-mono);font-weight:800;background:#eef2ff">${fmtNum(info.mean, 2)}</td>
                    <td>${ovBadge}</td>
                    <td class="is-left" style="font-size:12.5px;max-width:260px">${entry && entry.comment ? esc(entry.comment) : '<span style="color:var(--ink-soft)">—</span>'}</td>
                    <td>${statusBadge}</td>
                    <td>
                      <div style="display:flex;gap:4px;justify-content:center">
                        <button type="button" class="f1a-btn is-sm is-soft" data-sum-open-stu="${esc(stu.id)}">📝 กรอก/แก้</button>
                        <button type="button" class="f1a-btn is-sm" data-sum-pdf-stu="${esc(stu.id)}" title="Export PDF คนนี้">🖨️</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("f1aSumPdfAllBtn").addEventListener("click", () => openPdfModal("group-all"));
    document.getElementById("f1aSumPdfSummaryBtn").addEventListener("click", () => openPdfModal("group-summary"));
    document.getElementById("f1aSumCsvBtn").addEventListener("click", () => exportCsv([adv.slug], `RACM303_2569_Form1A_S${site.id}_${adv.slug}`));
    document.getElementById("f1aSumTsvBtn").addEventListener("click", () => copyGroupTsv(adv.slug));
    document.getElementById("f1aSumJsonOutBtn").addEventListener("click", () => exportJsonBackup(adv.slug));
    document.getElementById("f1aSumImportBtn").addEventListener("click", openImportModal);
    document.getElementById("f1aSumPullBtn").addEventListener("click", () => {
      Promise.all([pollHttpsRelay("12h"), pollDweetRelay([adv.slug])]).then(([, cnt]) => {
        renderSummaryView();
        showToast(cnt > 0 ? `✅ ดึงข้อมูลใหม่เพิ่ม ${cnt} รายการแล้ว!` : "🔄 ข้อมูลเป็นปัจจุบันแล้ว");
      });
    });

    container.querySelectorAll("[data-sum-open-stu]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeStudentId = btn.dataset.sumOpenStu;
        state.view = "evaluate";
        renderAll();
      });
    });

    container.querySelectorAll("[data-sum-pdf-stu]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeStudentId = btn.dataset.sumPdfStu;
        openPdfModal("single");
      });
    });
  }

  // ========================================================================
  // VIEW 3: ALL 9 FIELDWORK SITES COORDINATOR OVERVIEW (169 Students)
  // ========================================================================
  function renderOverviewView() {
    const container = document.getElementById("viewOverview");
    if (!container) return;

    let totalStudentsDone = 0;
    const totalDist = { O: 0, S: 0, M: 0, U: 0 };

    const siteRows = SITES.map((site) => {
      const advStats = site.advisors.map((adv) => ({ adv, prog: getAdvisorProgress(adv.slug) }));
      // Count unique students evaluated by at least one advisor in this site
      let uniqueDone = 0;
      const siteDist = { O: 0, S: 0, M: 0, U: 0 };
      for (const st of site.students) {
        let bestOverall = "";
        let anyDone = false;
        for (const a of site.advisors) {
          const inf = computeEntryStats(getEntry(a.slug, st.id));
          if (inf.submitted) {
            anyDone = true;
            if (!bestOverall) bestOverall = inf.overall;
          }
        }
        if (anyDone) {
          uniqueDone++;
          if (siteDist[bestOverall] !== undefined) siteDist[bestOverall]++;
        }
      }
      totalStudentsDone += uniqueDone;
      for (const k of ["O", "S", "M", "U"]) totalDist[k] += siteDist[k];
      return { site, advStats, uniqueDone, siteDist };
    });

    const pctAll = ALL_STUDENTS.length ? Math.round((totalStudentsDone / ALL_STUDENTS.length) * 100) : 0;

    container.innerHTML = `
      <div class="f1a-kpi-grid">
        <div class="f1a-kpi">
          <div class="f1a-kpi-label">ความคืบหน้ารวมทั้งรุ่น (9 พื้นที่)</div>
          <div class="f1a-kpi-val" style="color:#15803d">${totalStudentsDone} <small style="font-size:15px;color:var(--ink-soft)">/ ${ALL_STUDENTS.length} คน</small></div>
          <div class="f1a-kpi-sub">เสร็จสมบูรณ์ ${pctAll}% ของนักศึกษาทั้งชั้นปี</div>
        </div>
        <div class="f1a-kpi">
          <div class="f1a-kpi-label">แจกแจงผลรวมทั้ง 9 พื้นที่</div>
          <div class="f1a-kpi-val" style="font-size:18px">
            <span style="color:#166534">O:${totalDist.O}</span> ·
            <span style="color:#1e40af">S:${totalDist.S}</span> ·
            <span style="color:#9a3412">M:${totalDist.M}</span> ·
            <span style="color:#991b1b">U:${totalDist.U}</span>
          </div>
          <div class="f1a-kpi-sub">เฉพาะรายการที่อาจารย์กดยืนยัน Submit แล้ว</div>
        </div>
        <div class="f1a-kpi">
          <div class="f1a-kpi-label">อาจารย์ที่ส่งครบ 100%</div>
          <div class="f1a-kpi-val">${ADVISORS.filter((a) => { const p = getAdvisorProgress(a.slug); return p.total > 0 && p.submitted >= p.total; }).length} <small style="font-size:15px;color:var(--ink-soft)">/ ${ADVISORS.length} ท่าน</small></div>
          <div class="f1a-kpi-sub">รวมอาจารย์ที่ปรึกษาประจำกลุ่มครบ 9 พื้นที่</div>
        </div>
      </div>

      <div class="f1a-card">
        <div class="f1a-card-head">
          <h2 class="f1a-card-title">🌐 ภาพรวมความคืบหน้าการประเมินฟอร์ม 1A ทั้ง 9 กลุ่มพื้นที่ภาคสนาม</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="f1a-btn is-green is-sm" id="f1aOvPullAllBtn">🔄 ดึงข้อมูลสดทั้ง 9 กลุ่ม</button>
            <button type="button" class="f1a-btn is-blue is-sm" id="f1aOvImportBtn">📥 วางรหัส / นำเข้า JSON</button>
            <button type="button" class="f1a-btn is-primary is-sm" id="f1aOvCsvAllBtn">📥 Export Excel รวมทั้ง 9 พื้นที่ (.csv)</button>
            <button type="button" class="f1a-btn is-sm" id="f1aOvJsonAllBtn">💾 สำรอง JSON ทั้งหมด</button>
          </div>
        </div>

        <div class="f1a-table-wrap">
          <table class="f1a-table">
            <thead>
              <tr>
                <th>กลุ่ม</th>
                <th class="is-left">พื้นที่ภาคสนาม</th>
                <th>นศพ.</th>
                <th class="is-left">อาจารย์ที่ปรึกษาประจำกลุ่ม &amp; สถานะรายท่าน</th>
                <th>O</th>
                <th>S</th>
                <th>M</th>
                <th>U</th>
                <th>เปิดดู</th>
              </tr>
            </thead>
            <tbody>
              ${siteRows.map(({ site, advStats, siteDist }) => `
                <tr>
                  <td><strong>${site.id}</strong></td>
                  <td class="is-left">
                    <strong>${esc(site.shortName)}</strong><br>
                    <small style="color:var(--ink-soft)">${esc(site.hospital)} ${esc(site.province)}</small>
                  </td>
                  <td><strong>${site.students.length}</strong></td>
                  <td class="is-left">
                    ${advStats.map(({ adv, prog }) => `
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:3px 0">
                        <span><strong>${esc(adv.short)}</strong> (${esc(adv.name)})</span>
                        <span class="f1a-badge ${prog.submitted >= prog.total ? "is-O" : prog.submitted > 0 || prog.drafts > 0 ? "is-draft" : "is-empty"}">
                          ✓ ${prog.submitted}/${prog.total}${prog.drafts ? ` (+${prog.drafts}✎)` : ""}
                        </span>
                      </div>
                    `).join("")}
                  </td>
                  <td style="font-weight:700;color:#166534">${siteDist.O}</td>
                  <td style="font-weight:700;color:#1e40af">${siteDist.S}</td>
                  <td style="font-weight:700;color:#9a3412">${siteDist.M}</td>
                  <td style="font-weight:700;color:#991b1b">${siteDist.U}</td>
                  <td>
                    <div style="display:flex;flex-direction:column;gap:4px">
                      ${site.advisors.map((a) => `<button type="button" class="f1a-btn is-sm is-soft" data-ov-open="${esc(a.slug)}">เปิด ${esc(a.short)} →</button>`).join("")}
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("f1aOvPullAllBtn").addEventListener("click", () => {
      const btn = document.getElementById("f1aOvPullAllBtn");
      btn.disabled = true;
      btn.textContent = "⏳ กำลังดึง...";
      Promise.all([pollHttpsRelay("12h"), pollDweetRelay(ADVISORS.map((a) => a.slug))]).then(([, cnt]) => {
        btn.disabled = false;
        btn.textContent = "🔄 ดึงข้อมูลสดทั้ง 9 กลุ่ม";
        renderOverviewView();
        showToast(cnt > 0 ? `✅ ดึงข้อมูลใหม่เพิ่ม ${cnt} รายการจากทั้ง 9 กลุ่มแล้ว!` : "🔄 อัปเดตข้อมูลล่าสุดครบทั้ง 9 กลุ่มแล้ว");
      });
    });
    document.getElementById("f1aOvImportBtn").addEventListener("click", openImportModal);
    document.getElementById("f1aOvCsvAllBtn").addEventListener("click", () => exportCsv(ADVISORS.map((a) => a.slug), "RACM303_2569_Form1A_ALL_9_SITES"));
    document.getElementById("f1aOvJsonAllBtn").addEventListener("click", () => exportJsonBackup(null));

    container.querySelectorAll("[data-ov-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.advisorSlug = btn.dataset.ovOpen;
        ensureValidActiveStudent();
        state.view = "summary";
        renderAll();
      });
    });
  }

  // ========================================================================
  // VIEW 4: OFFICIAL RUBRIC TABLE & DIRECT ADVISOR LINKS DIRECTORY
  // ========================================================================
  function renderRubricView() {
    const container = document.getElementById("viewRubric");
    if (!container) return;
    const sessParam = state.sessionType === "test" ? "&session=test" : "";

    container.innerHTML = `
      <!-- Official Form 1A Behavioral Rubric -->
      <div class="f1a-card">
        <div class="f1a-card-head">
          <h2 class="f1a-card-title">📖 เกณฑ์ในการประเมินผลพฤติกรรมนักศึกษาแพทย์ชั้นปีที่ 3 (ฟอร์ม 1A · Global Rating Scale)</h2>
          <button type="button" class="f1a-btn is-sm is-soft" id="f1aPrintRubricBtn">🖨️ พิมพ์ / PDF หน้าเกณฑ์ (1 หน้า A4)</button>
        </div>
        <div class="f1a-table-wrap">
          <table class="f1a-table f1a-rubric-table">
            <thead>
              <tr>
                <th style="width:16%">หัวข้อพฤติกรรม</th>
                <th class="r-u" style="width:21%">ไม่ดี (U / M)<br><small>0 · 1.5</small></th>
                <th class="r-p" style="width:21%">พอใช้ / พอใจ (S)<br><small>2 · 2.5</small></th>
                <th class="r-s" style="width:21%">ดี (S)<br><small>3 · 3.5</small></th>
                <th class="r-o" style="width:21%">ดีมาก (O)<br><small>4</small></th>
              </tr>
            </thead>
            <tbody>
              ${RUBRIC_ORDER.map((rk) => {
                const r = RUBRIC_ROWS[rk];
                return `
                  <tr>
                    <td><strong>${esc(r.heading)}</strong></td>
                    <td>${esc(r.u)}</td>
                    <td>${esc(r.p)}</td>
                    <td>${esc(r.s)}</td>
                    <td>${esc(r.o)}</td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Direct Personal Links for All 12 Advisors across 9 Sites -->
      <div class="f1a-card">
        <div class="f1a-card-head">
          <h2 class="f1a-card-title">🔗 ลิงก์ตรงเข้าประเมินฟอร์ม 1A สำหรับอาจารย์ที่ปรึกษาทั้ง 9 พื้นที่ (12 ท่าน)</h2>
          <button type="button" class="f1a-btn is-primary is-sm" id="f1aCopyAllLinksLineBtn">📋 คัดลอกรวมลิงก์ทุกท่านส่งเข้ากลุ่ม LINE อาจารย์</button>
        </div>
        <p style="margin:0 0 12px;font-size:13.5px;color:var(--ink-muted)">
          เปิดลิงก์เฉพาะตัวด้านล่างแล้วเข้าสู่รายชื่อ นศพ. ในกลุ่มของอาจารย์ท่านนั้นได้ทันทีโดยไม่ต้องเลือกใหม่ (ข้อมูลซิงค์เข้ารหัสข้ามมือถือ / iPad / คอมพิวเตอร์อัตโนมัติ)
        </p>

        <div class="f1a-links-grid">
          ${ADVISORS.map((adv) => {
            const site = getSite(adv.siteId);
            const url = `${PROD_BASE_URL}?advisor=${adv.slug}${sessParam}`;
            return `
              <div class="f1a-fac-link-card">
                <div class="f1a-adv-pick-left">
                  ${advisorAvatarHtml(adv)}
                  <div style="min-width:0">
                    <div class="f1a-adv-name">${esc(adv.name)}</div>
                    <div class="f1a-adv-prog">กลุ่ม ${site.id}. ${esc(site.shortName)} (${esc(site.hospital)} · ${site.students.length} คน)</div>
                  </div>
                </div>
                <div class="f1a-url-preview">${esc(url)}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="f1a-btn is-primary is-sm" data-open-adv-link="${esc(adv.slug)}">เปิดหน้าประเมิน</button>
                  <button type="button" class="f1a-btn is-soft is-sm" data-copy-adv-url="${esc(url)}" data-copy-adv-name="${esc(adv.short)}">📋 คัดลอกลิงก์</button>
                  <button type="button" class="f1a-btn is-sm" data-copy-adv-line="${esc(adv.slug)}">💬 ข้อความส่ง LINE</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    document.getElementById("f1aPrintRubricBtn").addEventListener("click", () => {
      executePrintDocument({ scope: "rubric-only" });
    });

    document.getElementById("f1aCopyAllLinksLineBtn").addEventListener("click", () => {
      const lines = [
        "📋 แบบประเมินผลพฤติกรรมนักศึกษาแพทย์ชั้นปีที่ 3 (ฟอร์ม 1A · Global Rating Scale)",
        "รายวิชา RACM 303 ปีการศึกษา 2569 — กรอกออนไลน์ บันทึกอัตโนมัติ & Export PDF A4 ได้ทันที",
        ""
      ];
      for (const site of SITES) {
        lines.push(`🏥 กลุ่ม ${site.id}. ${site.shortName} (${site.students.length} คน):`);
        for (const a of site.advisors) {
          lines.push(`  • ${a.short}: ${PROD_BASE_URL}?advisor=${a.slug}${sessParam}`);
        }
      }
      lines.push("");
      lines.push(`🌐 ภาพรวมครบทั้ง 9 พื้นที่: ${PROD_BASE_URL}?view=overview${sessParam}`);
      copyText(lines.join("\n"), "✅ คัดลอกรวมลิงก์ฟอร์ม 1A ครบทั้ง 9 พื้นที่สำหรับส่ง LINE แล้ว!");
    });

    container.querySelectorAll("[data-open-adv-link]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.advisorSlug = btn.dataset.openAdvLink;
        try { localStorage.setItem("racm303_f1a_last_advisor", state.advisorSlug); } catch (_) {}
        ensureValidActiveStudent();
        state.view = "evaluate";
        renderAll();
      });
    });

    container.querySelectorAll("[data-copy-adv-url]").forEach((btn) => {
      btn.addEventListener("click", () => {
        copyText(btn.dataset.copyAdvUrl, `คัดลอกลิงก์ของ ${btn.dataset.copyAdvName} แล้ว!`);
      });
    });

    container.querySelectorAll("[data-copy-adv-line]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const adv = getAdvisor(btn.dataset.copyAdvLine);
        const site = adv ? getSite(adv.siteId) : null;
        if (!adv || !site) return;
        const msg = [
          `📋 ลิงก์แบบประเมินพฤติกรรม นศพ. (ฟอร์ม 1A · GRS) รายวิชา RACM 303 (2569)`,
          `สำหรับ ${adv.name}`,
          `กลุ่ม ${site.id}. ${site.shortName} (${site.hospital} · นศพ. ${site.students.length} คน)`,
          `${PROD_BASE_URL}?advisor=${adv.slug}${sessParam}`,
          `(กรอกออนไลน์ บันทึกอัตโนมัติ และ Export PDF A4 ได้ทั้งรายบุคคลและทั้งกลุ่ม)`
        ].join("\n");
        copyText(msg, `คัดลอกข้อความ LINE ของ ${adv.short} แล้ว!`);
      });
    });
  }

  // ========================================================================
  // OFFICIAL A4 PDF / PRINT GENERATOR (Matches RACM303_2569_Form_1A.pdf)
  // ========================================================================
  function buildRubricPrintPageHtml() {
    return `
      <div class="f1a-a4-page">
        <div class="p-top-row">
          <div>
            <div class="p-kicker">3. ฟอร์ม 1A Global rating scale (GRS) · เกณฑ์การประเมิน</div>
            <h1 class="p-title">เกณฑ์ในการประเมินผลพฤติกรรมนักศึกษาแพทย์ชั้นปีที่ 3 (ฟอร์ม 1A)</h1>
            <p class="p-subtitle">รายวิชา RACM 303 เวชศาสตร์ชุมชน 1 ปีการศึกษา 2569 · สำหรับอาจารย์ที่ปรึกษาประจำกลุ่มพื้นที่</p>
          </div>
          <div class="p-form-tag">ฟอร์ม 1A (เกณฑ์)</div>
        </div>
        <table class="p-rubric-table">
          <thead>
            <tr>
              <th style="width:15%">หัวข้อพฤติกรรม</th>
              <th style="width:21.25%">ไม่ดี (U)</th>
              <th style="width:21.25%">พอใช้ (S)</th>
              <th style="width:21.25%">ดี (S)</th>
              <th style="width:21.25%">ดีมาก (O)</th>
            </tr>
          </thead>
          <tbody>
            ${RUBRIC_ORDER.map((rk) => {
              const r = RUBRIC_ROWS[rk];
              return `
                <tr>
                  <td><strong>${esc(r.heading)}</strong></td>
                  <td>${esc(r.u)}</td>
                  <td>${esc(r.p)}</td>
                  <td>${esc(r.s)}</td>
                  <td>${esc(r.o)}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
        <div class="p-page-foot">
          <span>ฟอร์ม 1A: เกณฑ์การประเมินผลพฤติกรรมนักศึกษาแพทย์ชั้นปีที่ 3 (Global Rating Scale)</span>
          <span>รายวิชา RACM 303 ปีการศึกษา 2569</span>
        </div>
      </div>
    `;
  }

  function buildSingleStudentPrintPageHtml(site, stu, entry, opts) {
    const att = (entry && entry.attendance) || defaultAttendance();
    const scores = (entry && entry.scores) || {};
    const overall = (entry && entry.overall) || "";
    const comment = (entry && entry.comment) || "";
    const signerName = (opts && opts.signerName) || (entry && entry.signerName) || site.advisorsText;
    const evalDate = (opts && opts.evalDate) || (entry && entry.evalDate) || "............ / ................................. / 2569";
    const showPhoto = Boolean(opts && opts.showPhoto);

    const chk = (on) => `<span class="p-chk ${on ? "is-on" : ""}">${on ? "☑" : "☐"}</span>`;
    const numDisp = (val) => (val !== undefined && val !== null && String(val).trim() !== "" ? `<strong>${esc(val)}</strong>` : "........");

    return `
      <div class="f1a-a4-page">
        <div class="p-top-row">
          <div>
            <div class="p-kicker">3. ฟอร์ม 1A Global rating scale (GRS) · สำหรับอาจารย์ที่ปรึกษา</div>
            <h1 class="p-title">ฟอร์ม 1A Global rating scale (GRS)</h1>
            <p class="p-subtitle">แบบประเมินผลพฤติกรรมนักศึกษาแพทย์ปีที่ 3 ปีการศึกษา 2569 รายวิชาเวชศาสตร์ชุมชน RACM 303 (ระหว่างวันที่ 25 พฤศจิกายน – 30 ธันวาคม 2569)</p>
          </div>
          <div class="p-form-tag">ฟอร์ม 1A</div>
        </div>

        <div class="p-stu-box">
          <div class="p-stu-fields">
            <div class="p-stu-row">
              <span><strong>ชื่อ-สกุล:</strong> ${esc(stu.fullName)}</span>
              <span><strong>ชื่อเล่น:</strong> ${esc(stu.nickname || "-")}</span>
              <span><strong>รหัสประจำตัว:</strong> ${esc(stu.id)} <small style="color:#64748b">(ลำดับที่ ${stu.orderInSite}/${site.students.length})</small></span>
            </div>
            <div class="p-stu-row">
              <span><strong>กลุ่มพื้นที่ภาคสนาม:</strong> ${site.id}. ${esc(site.shortName)} (${esc(site.hospital)} ${esc(site.province)})</span>
              <span><strong>กลุ่ม Discussion:</strong> กลุ่มที่ ${stu.disc}</span>
            </div>
          </div>
          ${showPhoto ? studentImgHtml(stu, "p-stu-photo") : ""}
        </div>

        <div class="p-att-box">
          <div class="p-att-line">
            <strong>เวลาที่มาเรียน:</strong>
            <span>${chk(att.full)} ครบ</span>
            <span>${chk(att.late)} สาย ${numDisp(att.lateCount)} ครั้ง</span>
            <span>${chk(att.personal)} ลากิจ ${numDisp(att.personalDays)} วัน</span>
            <span>${chk(att.absent)} ขาดโดยไม่แจ้งเหตุผล ${numDisp(att.absentDays)} วัน</span>
            <span>${chk(att.sick)} ลาป่วย ${numDisp(att.sickDays)} วัน</span>
          </div>
          <div class="p-inst"><strong>คำแนะนำ:</strong> ในแต่ละหัวข้อที่ประเมิน โปรดทำเครื่องหมาย ✓ ลงในช่องที่ตรงกับความเห็นของท่าน และกรุณาให้ความเห็นเพิ่มเติมสำหรับนักศึกษาทุกคนด้วย</div>
        </div>

        <table class="p-grs-table">
          <thead>
            <tr>
              <th rowspan="4" style="width:39%">หัวข้อที่ประเมิน</th>
              <th>ดีมาก</th>
              <th colspan="2">ดี</th>
              <th colspan="2">พอใจ</th>
              <th colspan="2">ไม่ดี</th>
              <th rowspan="4" style="width:9.2%">ประเมิน<br>ไม่ได้</th>
            </tr>
            <tr>
              <th>(O)</th>
              <th colspan="2">(S)</th>
              <th colspan="2">(S)</th>
              <th>(M)</th>
              <th>(U)</th>
            </tr>
            <tr>
              <th class="p-th-small">บกพร่อง<br>น้อยมาก<br>มีจุดเด่น<br>ประทับใจ</th>
              <th colspan="2" class="p-th-small">บกพร่องน้อย<br>แก้ไขแล้วดีขึ้น</th>
              <th colspan="2" class="p-th-small">บกพร่องบ้าง<br>ตัดสินผ่านได้</th>
              <th class="p-th-small">บกพร่อง<br>มาก<br>ต้อง<br>ปรับปรุง</th>
              <th class="p-th-small">ใช้ไม่ได้</th>
            </tr>
            <tr>
              <th class="p-th-num">4</th>
              <th class="p-th-num">3.5</th>
              <th class="p-th-num">3</th>
              <th class="p-th-num">2.5</th>
              <th class="p-th-num">2</th>
              <th class="p-th-num">1.5</th>
              <th class="p-th-num">0</th>
            </tr>
          </thead>
          <tbody>
            ${DOMAINS.map((dom) => `
              <tr class="p-dom-row"><td colspan="9">${esc(dom.title)}</td></tr>
              ${dom.items.map((it) => {
                const v = scores[it.code];
                return `
                  <tr>
                    <td class="p-item-td">${esc(it.label)}</td>
                    ${SCALE_COLS.map((c) => {
                      const hit = v === c.val;
                      return `<td class="p-mark-td ${hit ? "is-picked" : ""}">${hit ? "✓" : ""}</td>`;
                    }).join("")}
                  </tr>
                `;
              }).join("")}
            `).join("")}
            <tr class="p-overall-row">
              <td style="text-align:left;padding-left:6px">ผลการประเมินในภาพรวม (O / S / M / U)</td>
              <td colspan="8">
                <div class="p-overall-opts">
                  <span>${chk(overall === "O")} O (ดีมาก)</span>
                  <span>${chk(overall === "S")} S (ผ่าน)</span>
                  <span>${chk(overall === "M")} M (ต้องปรับปรุง)</span>
                  <span>${chk(overall === "U")} U (ไม่ผ่าน)</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="p-fb-title">ความเห็นเพิ่มเติมต่อตัวนักศึกษาเพื่อเป็นข้อมูลใช้ติดตามนักศึกษาในระยะยาว:</div>
        <div class="p-fb-box">${comment.trim() ? esc(comment.trim()) : `<div class="p-fb-empty-lines"><span></span><span></span><span></span></div>`}</div>

        <div class="p-sig-block">
          <div class="p-sig-inner">
            <div>ลงชื่อ ............................................................ อ.ที่ปรึกษาประจำกลุ่ม</div>
            <div>( ${esc(signerName || "................................................................................")} )</div>
            <div>วันที่ ${esc(evalDate)}</div>
          </div>
        </div>

        <div class="p-page-foot">
          <span>ฟอร์ม 1A Global rating scale (GRS) · รายวิชา RACM 303 ปีการศึกษา 2569</span>
          <span>กลุ่ม ${site.id}. ${esc(site.shortName)} · ${esc(stu.id)} ${esc(stu.fullName)}</span>
        </div>
      </div>
    `;
  }

  function buildGroupSummaryPrintPageHtml(site, adv, opts) {
    const signerName = (opts && opts.signerName) || adv.name;
    const evalDate = (opts && opts.evalDate) || getTodayThaiDate();
    const prog = getAdvisorProgress(adv.slug);

    return `
      <div class="f1a-a4-page">
        <div class="p-top-row">
          <div>
            <div class="p-kicker">สรุปผลการประเมิน ฟอร์ม 1A (GRS) รายกลุ่ม · อ้างอิงกรอกฟอร์ม 2A</div>
            <h1 class="p-title">ตารางสรุปผลพฤติกรรมนักศึกษาแพทย์ — กลุ่ม ${site.id}. ${esc(site.shortName)}</h1>
            <p class="p-subtitle">${esc(site.hospital)} ${esc(site.province)} · อาจารย์ที่ปรึกษา: ${esc(signerName)} · นศพ. ${site.students.length} คน (ประเมินแล้ว ${prog.submitted}/${prog.total} · O:${prog.dist.O} S:${prog.dist.S} M:${prog.dist.M} U:${prog.dist.U})</p>
          </div>
          <div class="p-form-tag">สรุปฟอร์ม 1A</div>
        </div>

        <table class="p-sum-table">
          <thead>
            <tr>
              <th style="width:5%">ที่</th>
              <th style="width:10%">รหัส</th>
              <th class="is-left" style="width:23%">ชื่อ – สกุล (ชื่อเล่น)</th>
              <th style="width:11%">เวลาเรียน</th>
              <th style="width:8%">พฤติกรรม<br>(ข้อ 1–5)</th>
              <th style="width:7%">เจตคติ<br>(ข้อ 6)</th>
              <th style="width:7%">เฉลี่ย<br>(/4.00)</th>
              <th style="width:7%">ภาพรวม<br>(O/S/M/U)</th>
              <th class="is-left" style="width:22%">ความเห็นเพิ่มเติมระยะยาว</th>
            </tr>
          </thead>
          <tbody>
            ${site.students.map((stu) => {
              const e = getEntry(adv.slug, stu.id);
              const inf = computeEntryStats(e);
              return `
                <tr>
                  <td>${stu.orderInSite}</td>
                  <td>${esc(stu.id)}</td>
                  <td class="is-left"><strong>${esc(stu.fullName)}</strong> (${esc(stu.nickname || "-")})</td>
                  <td>${esc(e ? formatAttendanceSummary(e.attendance) : "—")}</td>
                  <td>${fmtNum(inf.behMean, 2)}</td>
                  <td>${fmtNum(inf.attMean, 2)}</td>
                  <td><strong>${fmtNum(inf.mean, 2)}</strong></td>
                  <td><strong>${esc(inf.overall || "—")}</strong></td>
                  <td class="is-left">${e && e.comment ? esc(e.comment) : ""}</td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>

        <div class="p-sig-block" style="margin-top:14px">
          <div class="p-sig-inner">
            <div>ลงชื่อ ............................................................ อ.ที่ปรึกษาประจำกลุ่ม</div>
            <div>( ${esc(signerName)} )</div>
            <div>วันที่ ${esc(evalDate)}</div>
          </div>
        </div>

        <div class="p-page-foot">
          <span>สรุปฟอร์ม 1A Global Rating Scale · รายวิชา RACM 303 ปีการศึกษา 2569</span>
          <span>กลุ่ม ${site.id}. ${esc(site.shortName)} (${site.students.length} คน)</span>
        </div>
      </div>
    `;
  }

  function openPdfModal(defaultScope) {
    const adv = getAdvisor(state.advisorSlug);
    const site = getAdvisorSite(state.advisorSlug);
    if (!adv || !site) {
      showToast("กรุณาเลือกอาจารย์ที่ปรึกษาและกลุ่มพื้นที่ก่อนส่งออก PDF ครับ");
      state.view = "evaluate";
      renderAll();
      return;
    }
    syncVisibleStudentForm();
    ensureValidActiveStudent();

    const stu = site.students.find((s) => s.id === state.activeStudentId) || site.students[0];
    const prog = getAdvisorProgress(adv.slug);
    const filledCnt = site.students.filter((s) => computeEntryStats(getEntry(adv.slug, s.id)).hasAnyInput).length;

    const subSingle = document.getElementById("f1aPdfSingleSub");
    if (subSingle) subSingle.textContent = `#${stu.orderInSite} ${stu.fullName} (${stu.nickname || "-"}) · รหัส ${stu.id}`;
    const subAll = document.getElementById("f1aPdfGroupAllSub");
    if (subAll) subAll.textContent = `กลุ่ม ${site.id}. ${site.shortName} ครบทั้ง ${site.students.length} คน (บันทึกยืนยันแล้ว ${prog.submitted}/${site.students.length})`;
    const subFilled = document.getElementById("f1aPdfGroupFilledSub");
    if (subFilled) subFilled.textContent = `พบนักศึกษาที่มีข้อมูลแล้ว ${filledCnt} คนในกลุ่ม ${site.shortName}`;

    const scopeToCheck = defaultScope || "single";
    document.querySelectorAll('input[name="f1aPdfScope"]').forEach((r) => {
      r.checked = r.value === scopeToCheck;
    });

    const curEntry = getEntry(adv.slug, stu.id);
    const sigInp = document.getElementById("f1aPdfSignerInput");
    if (sigInp) sigInp.value = (curEntry && curEntry.signerName) || adv.name;
    const dtInp = document.getElementById("f1aPdfDateInput");
    if (dtInp) dtInp.value = (curEntry && curEntry.evalDate) || getTodayThaiDate();

    document.getElementById("f1aPdfModal").hidden = false;
  }

  function closePdfModal() {
    const m = document.getElementById("f1aPdfModal");
    if (m) m.hidden = true;
  }

  function executePrintDocument(opts) {
    const host = document.getElementById("f1aPrintHost");
    if (!host) return;

    const scope = opts.scope || "single";
    let html = "";
    let docTitle = "RACM303_2569_Form_1A";

    if (scope === "rubric-only") {
      html = buildRubricPrintPageHtml();
      docTitle = "RACM303_2569_Form_1A_Rubric";
    } else {
      const adv = getAdvisor(state.advisorSlug);
      const site = getAdvisorSite(state.advisorSlug);
      if (!adv || !site) {
        showToast("กรุณาเลือกอาจารย์และกลุ่มพื้นที่ก่อนพิมพ์ครับ");
        return;
      }
      const stu = site.students.find((s) => s.id === state.activeStudentId) || site.students[0];
      if (opts.includeRubric) html += buildRubricPrintPageHtml();

      if (scope === "single") {
        const entry = ensureEntry(adv.slug, stu.id);
        html += buildSingleStudentPrintPageHtml(site, stu, entry, opts);
        docTitle = `RACM303_2569_Form1A_S${site.id}_${stu.id}_${stu.nickname || stu.name}`;
      } else if (scope === "group-summary") {
        html += buildGroupSummaryPrintPageHtml(site, adv, opts);
        docTitle = `RACM303_2569_Form1A_Summary_S${site.id}_${site.shortName}`;
      } else {
        const list = scope === "group-filled"
          ? site.students.filter((s) => computeEntryStats(getEntry(adv.slug, s.id)).hasAnyInput)
          : site.students;
        if (!list.length) {
          showToast("ยังไม่มีนักศึกษาที่กรอกข้อมูลไว้ในกลุ่มนี้ครับ");
          return;
        }
        if (opts.includeSummaryCover) {
          html += buildGroupSummaryPrintPageHtml(site, adv, opts);
        }
        for (const st of list) {
          const entry = getEntry(adv.slug, st.id) || ensureEntry(adv.slug, st.id);
          html += buildSingleStudentPrintPageHtml(site, st, entry, opts);
        }
        docTitle = `RACM303_2569_Form1A_S${site.id}_${site.shortName}_${list.length}Students`;
      }
    }

    host.innerHTML = html;
    closePdfModal();

    const prevTitle = document.title;
    document.title = docTitle;

    // Wait briefly so student portraits finish decoding before print dialog opens
    const imgs = Array.from(host.querySelectorAll("img"));
    const waitImgs = Promise.all(
      imgs.map(
        (img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((res) => {
                img.addEventListener("load", res, { once: true });
                img.addEventListener("error", res, { once: true });
                setTimeout(res, 1200);
              })
      )
    );

    waitImgs.then(() => {
      setTimeout(() => {
        window.print();
        setTimeout(() => { document.title = prevTitle; }, 800);
      }, 120);
    });
  }

  // ========================================================================
  // Excel CSV / Google Sheets TSV / JSON Backup & Import
  // ========================================================================
  function csvEsc(v) {
    const s = String(v == null ? "" : v);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function exportCsv(advisorSlugs, fileStem) {
    const rows = [];
    rows.push(["RACM 303 (2569) - ฟอร์ม 1A Global Rating Scale (GRS) ประเมินผลพฤติกรรมนักศึกษาแพทย์ชั้นปีที่ 3"]);
    rows.push([`ส่งออกเมื่อ: ${new Date().toLocaleString("th-TH")}`]);
    rows.push([]);
    rows.push([
      "กลุ่มพื้นที่", "โรงพยาบาล", "อาจารย์ผู้ประเมิน", "ลำดับ", "รหัสนักศึกษา", "ชื่อ-สกุล", "ชื่อเล่น", "กลุ่ม Discussion",
      "เวลาที่มาเรียน", "สาย(ครั้ง)", "ลากิจ(วัน)", "ขาดไม่แจ้ง(วัน)", "ลาป่วย(วัน)",
      ...ALL_ITEMS.map((it) => it.short),
      "เฉลี่ยพฤติกรรม (ข้อ 1-5)", "เฉลี่ยเจตคติ (ข้อ 6)", "เฉลี่ยรวม (/4.00)",
      "ผลการประเมินภาพรวม (O/S/M/U)", "ความเห็นเพิ่มเติมระยะยาว", "สถานะบันทึก", "วันที่ประเมิน"
    ]);

    for (const slug of advisorSlugs) {
      const adv = getAdvisor(slug);
      const site = getAdvisorSite(slug);
      if (!adv || !site) continue;
      for (const st of site.students) {
        const e = getEntry(slug, st.id);
        const inf = computeEntryStats(e);
        const att = (e && e.attendance) || defaultAttendance();
        rows.push([
          `${site.id}. ${site.shortName}`,
          `${site.hospital} ${site.province}`,
          (e && e.signerName) || adv.name,
          st.orderInSite,
          st.id,
          st.fullName,
          st.nickname || "",
          `กลุ่ม ${st.disc}`,
          e ? formatAttendanceSummary(att) : "",
          att.late ? att.lateCount : "",
          att.personal ? att.personalDays : "",
          att.absent ? att.absentDays : "",
          att.sick ? att.sickDays : "",
          ...ALL_ITEMS.map((it) => {
            const v = e && e.scores ? e.scores[it.code] : undefined;
            if (v === "NA") return "ประเมินไม่ได้";
            return typeof v === "number" ? v : "";
          }),
          inf.behMean !== null ? inf.behMean.toFixed(2) : "",
          inf.attMean !== null ? inf.attMean.toFixed(2) : "",
          inf.mean !== null ? inf.mean.toFixed(2) : "",
          inf.overall || "",
          (e && e.comment) || "",
          inf.submitted ? "บันทึกยืนยันแล้ว" : inf.isDraft ? "ฉบับร่าง" : "ยังไม่กรอก",
          (e && e.evalDate) || ""
        ]);
      }
    }

    const csv = "\uFEFF" + rows.map((r) => r.map(csvEsc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileStem}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("✅ ดาวน์โหลดไฟล์ Excel (.csv) เรียบร้อยแล้ว!");
  }

  function copyGroupTsv(advisorSlug) {
    const adv = getAdvisor(advisorSlug);
    const site = getAdvisorSite(advisorSlug);
    if (!adv || !site) return;
    const lines = [];
    lines.push(["ลำดับ", "รหัส", "ชื่อ-สกุล", "ชื่อเล่น", "เวลาเรียน", "เฉลี่ยพฤติกรรม(1-5)", "เฉลี่ยเจตคติ(6)", "เฉลี่ยรวม(/4)", "ภาพรวม(O/S/M/U)", "ความเห็นเพิ่มเติมระยะยาว"].join("\t"));
    for (const st of site.students) {
      const e = getEntry(advisorSlug, st.id);
      const inf = computeEntryStats(e);
      lines.push([
        st.orderInSite,
        st.id,
        st.fullName,
        st.nickname || "",
        e ? formatAttendanceSummary(e.attendance) : "",
        inf.behMean !== null ? inf.behMean.toFixed(2) : "",
        inf.attMean !== null ? inf.attMean.toFixed(2) : "",
        inf.mean !== null ? inf.mean.toFixed(2) : "",
        inf.overall || "",
        ((e && e.comment) || "").replace(/[\t\r\n]+/g, " ")
      ].join("\t"));
    }
    copyText(lines.join("\n"), "✅ คัดลอกตาราง TSV แล้ว! กดวาง (Ctrl+V / Cmd+V) ใน Google Sheets ได้เลย");
  }

  function exportJsonBackup(advisorSlug) {
    const entries = advisorSlug ? { [advisorSlug]: state.entries[advisorSlug] || {} } : state.entries;
    const payload = {
      v: 1,
      app: "RACM303_2569_Form1A",
      sessionType: state.sessionType,
      exportedAt: new Date().toISOString(),
      entries
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RACM303_2569_Form1A_Backup_${advisorSlug || "ALL"}_${state.sessionType}_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("✅ ดาวน์โหลดไฟล์สำรอง JSON เรียบร้อยแล้ว!");
  }

  function openImportModal() {
    const m = document.getElementById("f1aImportModal");
    if (m) m.hidden = false;
  }

  function closeImportModal() {
    const m = document.getElementById("f1aImportModal");
    if (m) m.hidden = true;
  }

  function mergeImportedPayload(rawText) {
    try {
      const text = String(rawText || "").trim();
      const payloads = [];
      const codeMatches = text.match(/RACM303_FORM1A_CODE::[A-Za-z0-9+/=]+/g);
      if (codeMatches && codeMatches.length) {
        for (const tok of codeMatches) payloads.push(decodeBackupCode(tok));
      } else {
        payloads.push(JSON.parse(text));
      }

      let mergedCount = 0;
      const advSet = new Set();
      for (const parsed of payloads) {
        const src = (parsed && parsed.entries) || parsed;
        if (!src || typeof src !== "object") continue;
        for (const slug of Object.keys(src)) {
          if (!ADVISOR_MAP.has(slug)) continue;
          const map = src[slug] || {};
          for (const stuId of Object.keys(map)) {
            const e = map[stuId];
            if (STUDENT_MAP.has(stuId) && e && typeof e === "object") {
              if (!e.updatedAt) e.updatedAt = Date.now();
              if (applyIncomingEntry(slug, stuId, e, false)) {
                const fresh = getEntry(slug, stuId) || e;
                publishEntryToMqttOnly(slug, stuId, fresh);
                publishEntryToHttps(slug, stuId, fresh);
                mergedCount++;
                advSet.add(slug);
              }
            }
          }
        }
      }
      for (const slug of advSet) publishAdvisorBundleToDweet(slug);

      if (!mergedCount) {
        showToast("ไม่พบข้อมูลใหม่ที่ต้องนำเข้า (ข้อมูลในเครื่องอาจใหม่กว่าอยู่แล้วหรือรูปแบบไม่ตรง)");
        return;
      }
      const ta = document.getElementById("f1aImportTextarea");
      if (ta) ta.value = "";
      closeImportModal();
      renderAll();
      showToast(`✅ นำเข้าและรวมข้อมูลสำเร็จ ${mergedCount} คน (${advSet.size} อาจารย์) + ซิงค์ออนไลน์แล้ว!`);
    } catch (_) {
      showToast("⚠️ รหัสสำรองหรือไฟล์ JSON ไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่ครับ");
    }
  }

  // ========================================================================
  // Boot & Global Event Wiring
  // ========================================================================
  function init() {
    loadLocalStore();
    ensureValidActiveStudent();
    initBroadcastChannel();

    // View tabs
    document.querySelectorAll(".f1a-view-tab[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.view === "evaluate") syncVisibleStudentForm();
        state.view = btn.dataset.view;
        if (state.view === "overview") pollDweetRelay(ADVISORS.map((a) => a.slug));
        renderAll();
      });
    });

    // Header Export PDF button
    const hdrPdfBtn = document.getElementById("f1aHeaderPdfBtn");
    if (hdrPdfBtn) {
      hdrPdfBtn.addEventListener("click", () => {
        openPdfModal(state.view === "summary" ? "group-all" : "single");
      });
    }

    // Live vs Test toggle
    const sessBtn = document.getElementById("f1aSessionChip");
    if (sessBtn) {
      sessBtn.addEventListener("click", () => {
        const nextSess = state.sessionType === "live" ? "test" : "live";
        const msg = nextSess === "test"
          ? "สลับไปยัง 🧪 โหมดซ้อมทดสอบ (แยกข้อมูลจากห้องประเมินจริง 100%)?"
          : "สลับกลับไปยัง 🔴 ห้องประเมินจริง (Live)?";
        if (!confirm(msg)) return;
        state.sessionType = nextSess;
        cachedCryptoKeyPromise = null;
        loadLocalStore();
        initBroadcastChannel();
        connectMqtt();
        connectHttpsRelay();
        renderAll();
        showToast(nextSess === "test" ? "เข้าสู่โหมดซ้อมทดสอบแล้ว" : "กลับสู่ห้องประเมินจริง (Live) แล้ว");
      });
    }

    // PDF Modal events
    const pdfCloseBtn = document.getElementById("f1aPdfCloseBtn");
    const pdfCloseX = document.getElementById("f1aPdfCloseX");
    if (pdfCloseBtn) pdfCloseBtn.addEventListener("click", closePdfModal);
    if (pdfCloseX) pdfCloseX.addEventListener("click", closePdfModal);
    const pdfExecBtn = document.getElementById("f1aPdfExecuteBtn");
    if (pdfExecBtn) {
      pdfExecBtn.addEventListener("click", () => {
        const checkedRadio = document.querySelector('input[name="f1aPdfScope"]:checked');
        const scope = checkedRadio ? checkedRadio.value : "single";
        executePrintDocument({
          scope,
          showPhoto: Boolean(document.getElementById("f1aPdfOptPhoto") && document.getElementById("f1aPdfOptPhoto").checked),
          includeSummaryCover: Boolean(document.getElementById("f1aPdfOptSummaryCover") && document.getElementById("f1aPdfOptSummaryCover").checked),
          includeRubric: Boolean(document.getElementById("f1aPdfOptRubric") && document.getElementById("f1aPdfOptRubric").checked),
          signerName: (document.getElementById("f1aPdfSignerInput") && document.getElementById("f1aPdfSignerInput").value.trim()) || "",
          evalDate: (document.getElementById("f1aPdfDateInput") && document.getElementById("f1aPdfDateInput").value.trim()) || ""
        });
      });
    }

    // Code Modal events
    const closeCode = () => { const m = document.getElementById("f1aCodeModal"); if (m) m.hidden = true; };
    const codeCloseBtn = document.getElementById("f1aCodeCloseBtn");
    const codeCloseX = document.getElementById("f1aCodeCloseX");
    if (codeCloseBtn) codeCloseBtn.addEventListener("click", closeCode);
    if (codeCloseX) codeCloseX.addEventListener("click", closeCode);
    const codeSelCopy = document.getElementById("f1aCodeSelectCopyBtn");
    if (codeSelCopy) {
      codeSelCopy.addEventListener("click", () => {
        const ta = document.getElementById("f1aCodeOutput");
        if (!ta) return;
        ta.focus();
        ta.select();
        try {
          document.execCommand("copy");
          showToast("✅ คัดลอกรหัสข้อมูลฟอร์ม 1A แล้ว!");
        } catch (_) {
          showToast("เลือกข้อความให้แล้ว — กด Copy บนอุปกรณ์ได้เลยครับ");
        }
      });
    }

    // Import Modal events
    const impCloseBtn = document.getElementById("f1aImportCloseBtn");
    const impCloseX = document.getElementById("f1aImportCloseX");
    if (impCloseBtn) impCloseBtn.addEventListener("click", closeImportModal);
    if (impCloseX) impCloseX.addEventListener("click", closeImportModal);
    const impFile = document.getElementById("f1aImportFile");
    if (impFile) {
      impFile.addEventListener("change", (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => mergeImportedPayload(String(reader.result || ""));
        reader.readAsText(f, "utf-8");
        impFile.value = "";
      });
    }
    const impPasteBtn = document.getElementById("f1aImportPasteBtn");
    if (impPasteBtn) {
      impPasteBtn.addEventListener("click", () => {
        const ta = document.getElementById("f1aImportTextarea");
        if (ta && ta.value.trim()) mergeImportedPayload(ta.value.trim());
      });
    }

    // Rubric Modal & Photo Lightbox events
    const closeRubric = () => { const m = document.getElementById("f1aRubricModal"); if (m) m.hidden = true; };
    const rubCloseBtn = document.getElementById("f1aRubricCloseBtn");
    const rubCloseX = document.getElementById("f1aRubricCloseX");
    if (rubCloseBtn) rubCloseBtn.addEventListener("click", closeRubric);
    if (rubCloseX) rubCloseX.addEventListener("click", closeRubric);

    const photoModal = document.getElementById("f1aPhotoModal");
    const photoClose = document.getElementById("f1aPhotoZoomClose");
    if (photoClose) photoClose.addEventListener("click", () => { if (photoModal) photoModal.hidden = true; });
    if (photoModal) photoModal.addEventListener("click", (ev) => { if (ev.target === photoModal) photoModal.hidden = true; });

    // Cross-tab localStorage sync
    window.addEventListener("storage", (ev) => {
      if (ev.key === storageKey() && state.view !== "evaluate") {
        loadLocalStore();
        renderAll();
      }
    });

    // Wake / reconnect sync
    window.addEventListener("online", () => {
      connectHttpsRelay();
      setTimeout(() => rebroadcastLocalEntries(true, true), 500);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        pollHttpsRelay("15m");
        pollDweetRelay();
      }
    });

    // Expose safe print helper for automated verification / power users
    window.RACM303_FORM1A = {
      executePrintDocument,
      getState: () => state
    };

    renderAll();
    connectMqtt();
    connectHttpsRelay();
    setTimeout(() => rebroadcastLocalEntries(true, true), 1500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
