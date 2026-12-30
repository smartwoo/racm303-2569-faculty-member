/* ==========================================================================
   RACM 303 (2569) — Real-Time Oral Presentation Scoring & Live Dashboard
   Faculty Member Portal ONLY (racm303-2569-faculty-member)
   - Form 3A: Health Systems (29 Dec 2569 · 7 criteria · 65:20:15 · 100 pts)
   - Form 4A: Epidemiology (30 Dec 2569 · 8 criteria · 70:20:10 · 100 pts)
   - Multi-Broker Retained WSS MQTT + BroadcastChannel + localStorage + JSON/CSV
   - Strictly enforces Cross-Group Evaluation (own group locked & excluded)
   ========================================================================== */
(function () {
  "use strict";

  const PROD_BASE_URL = "https://smartwoo.github.io/racm303-2569-faculty-member/present-score.html";
  const PROD_RESULT_URL = "https://smartwoo.github.io/racm303-2569-faculty-member/present-result.html";
  const PROD_DASHBOARD_URL = "https://smartwoo.github.io/racm303-2569-faculty-member/present-dashboard.html";
  const IS_RESULT_PAGE = Boolean(document.body && document.body.dataset && document.body.dataset.page === "result");
  const IS_DASHBOARD_PAGE = Boolean(document.body && document.body.dataset && document.body.dataset.page === "dashboard");
  const GSHEET_URLS = {
    hs: "https://docs.google.com/spreadsheets/d/1uqmTvMWkl3NbLOm9zorMbCNdn1n4oovSNfGIISp6Np4/edit",
    epi: "https://docs.google.com/spreadsheets/d/16l6Q5HUS6seIrEFRx5t546FLr4UhIb9hCj2wtWWu6iw/edit"
  };

  const BROKERS = [
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://broker.emqx.io:8084/mqtt"
  ];
  const NTFY_BASE = "https://ntfy.sh";
  const DWEET_BASE = "https://dweet.cc";

  const SESSION_KEYS = {
    live: "rm303ay69live",
    test: "rm303ay69test"
  };

  const GROUPS = [
    {
      id: 1, hsOrder: 9, epiOrder: 7, short: "กุฉินารายณ์", area: "รพร.กุฉินารายณ์ จ.กาฬสินธุ์",
      advisors: "อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์", hsTime: "14.40–15.15", epiTime: "11.15–11.40", students: 20,
      hsTopic: "Chained by Design: Home Containment as the Emergence Psychiatric Capacity of Kuchinarai's Primary Care"
    },
    {
      id: 2, hsOrder: 1, epiOrder: 9, short: "ด่านซ้าย", area: "รพร.ด่านซ้าย จ.เลย",
      advisors: "ผศ. พญ.ฉัฐญาณ์ / อ. พญ.วริษา", hsTime: "08.30–09.05", epiTime: "12.05–12.30", students: 19,
      hsTopic: "Analyzing interconnected components of health risks associated with pesticide and insecticide use within Ban Thung Thoeng Moo 11"
    },
    {
      id: 3, hsOrder: 6, epiOrder: 6, short: "ตะกั่วป่า", area: "รพ.ตะกั่วป่า จ.พังงา",
      advisors: "อ. นพ.ฉัตรชัย อิ่มอารมย์", hsTime: "11.25–12.00", epiTime: "10.50–11.15", students: 18,
      hsTopic: "Connecting DCS Care Across the Andaman"
    },
    {
      id: 4, hsOrder: 2, epiOrder: 5, short: "ท่าวังผา", area: "รพ.ท่าวังผา จ.น่าน",
      advisors: "อ. นพ.จักรกฤษณ์ เอื้อสุนทรวัฒนา", hsTime: "09.05–09.40", epiTime: "10.10–10.35", students: 18,
      hsTopic: "การป้องกัน รักษา และดูแลโรค Stroke ของชุมชนบ้านฝายมูล ม.1 ต.ป่าคา อ.ท่าวังผา จ.น่าน"
    },
    {
      id: 5, hsOrder: 7, epiOrder: 1, short: "เพชรบูรณ์ 1", area: "รพ.เพชรบูรณ์ (กลุ่ม 1) จ.เพชรบูรณ์",
      advisors: "ผศ. นพ.สัมฤทธิ์ / นพ.พีรสิชฌ์", hsTime: "13.30–14.05", epiTime: "08.30–08.55", students: 18,
      hsTopic: "ฟืนคื้นชีพผู้ป่วยจิตรเวช"
    },
    {
      id: 6, hsOrder: 8, epiOrder: 2, short: "เพชรบูรณ์ 2", area: "รพ.เพชรบูรณ์ (กลุ่ม 2) จ.เพชรบูรณ์",
      advisors: "อ. นพ.ปวินท์ ศรีวิเชียร", hsTime: "14.05–14.40", epiTime: "08.55–09.20", students: 18,
      hsTopic: "THE DM.238 หวานเจี๊ยบ"
    },
    {
      id: 7, hsOrder: 3, epiOrder: 8, short: "อุบลรัตน์", area: "รพ.อุบลรัตน์ จ.ขอนแก่น",
      advisors: "อ. นพ.ภูษิต ประคองสาย", hsTime: "09.40–10.15", epiTime: "11.40–12.05", students: 18,
      hsTopic: "บทบาท ภาระงาน และการสนับสนุนจากระบบสุขภาพต่ออาสาสมัครสาธารณสุขประจำหมู่บ้าน"
    },
    {
      id: 8, hsOrder: 5, epiOrder: 3, short: "ท่าสองยาง", area: "รพ.ท่าสองยาง จ.ตาก",
      advisors: "ผศ. นพ.วิชช์ / นพ.ภรัณยู", hsTime: "10.50–11.25", epiTime: "09.20–09.45", students: 20,
      hsTopic: "One Hospital Many world"
    },
    {
      id: 9, hsOrder: 4, epiOrder: 4, short: "อุ้มผาง", area: "รพ.อุ้มผาง จ.ตาก",
      advisors: "รศ. พญ.เริงฤดี ปธานวนิช", hsTime: "10.15–10.50", epiTime: "09.45–10.10", students: 20,
      hsTopic: "From Context to Actions: Understanding Border Community Hospitals actions toward Border Health Issues"
    }
  ];

  const FACULTY = [
    { slug: "nuttawut", short: "อ.ณัฐวุฒิ", full: "อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์ (ประธานรายวิชา)", initials: "ณว", photo: "assets/photos/advisor_nuttawut.jpg", ownGroups: [1], ownLabel: "กลุ่มกุฉินารายณ์" },
    { slug: "chathaya", short: "ผศ.ฉัฐญาณ์", full: "ผศ. พญ.ฉัฐญาณ์ วงศ์รัฐนันท์", initials: "ฉญ", photo: "assets/photos/advisor_chathaya.jpg", ownGroups: [2], ownLabel: "กลุ่มด่านซ้าย" },
    { slug: "warisa", short: "อ.วริษา", full: "อ. พญ.วริษา สุนทรวินิต", initials: "วร", photo: "assets/photos/advisor_warisa.jpg", ownGroups: [2], ownLabel: "กลุ่มด่านซ้าย" },
    { slug: "chatchai", short: "อ.ฉัตรชัย", full: "อ. นพ.ฉัตรชัย อิ่มอารมย์", initials: "ฉช", photo: "assets/photos/advisor_chatchai.jpg", ownGroups: [3], ownLabel: "กลุ่มตะกั่วป่า" },
    { slug: "jakkrit", short: "อ.จักรกฤษณ์", full: "อ. นพ.จักรกฤษณ์ เอื้อสุนทรวัฒนา", initials: "จก", photo: "assets/photos/advisor_jakkrit.jpg", ownGroups: [4], ownLabel: "กลุ่มท่าวังผา" },
    { slug: "samrit", short: "ผศ.สัมฤทธิ์", full: "ผศ. นพ.สัมฤทธิ์ ศรีธำรงสวัสดิ์", initials: "สร", photo: "assets/photos/advisor_samrit.jpg", ownGroups: [5], ownLabel: "กลุ่มเพชรบูรณ์ 1" },
    { slug: "peerasit", short: "นพ.พีรสิชฌ์", full: "นพ.พีรสิชฌ์ สิทธิรัตน์", initials: "พร", photo: "assets/photos/advisor_peerasit.jpg", ownGroups: [5], ownLabel: "กลุ่มเพชรบูรณ์ 1" },
    { slug: "pawin", short: "อ.ปวินท์", full: "อ. นพ.ปวินท์ ศรีวิเชียร", initials: "ปว", photo: "assets/photos/advisor_pawin.jpg", ownGroups: [6], ownLabel: "กลุ่มเพชรบูรณ์ 2" },
    { slug: "phusit", short: "อ.ภูษิต", full: "อ. นพ.ภูษิต ประคองสาย", initials: "ภษ", photo: "assets/photos/advisor_phusit.jpg", ownGroups: [7], ownLabel: "กลุ่มอุบลรัตน์" },
    { slug: "wich", short: "ผศ.วิชช์", full: "ผศ. นพ.วิชช์ เกษมทรัพย์", initials: "วช", photo: "assets/photos/advisor_wich.jpg", ownGroups: [8], ownLabel: "กลุ่มท่าสองยาง" },
    { slug: "pharanyu", short: "นพ.ภรัณยู", full: "นพ.ภรัณยู โอสถธนากร", initials: "ภร", photo: "assets/photos/advisor_pharanyu.jpg", ownGroups: [8], ownLabel: "กลุ่มท่าสองยาง" },
    { slug: "roengrudee", short: "รศ.เริงฤดี", full: "รศ. พญ.เริงฤดี ปธานวนิช", initials: "รร", photo: "assets/photos/advisor_roengrudee.jpg", ownGroups: [9], ownLabel: "กลุ่มอุ้มผาง" },
    { slug: "sawanee", short: "อ.สวนีย์", full: "อ. พญ.สวนีย์ ศรีเจริญธรรม", initials: "สว", photo: "assets/photos/advisor_sawanee.jpg", ownGroups: [], ownLabel: "ไม่ประจำกลุ่มพื้นที่ (ประเมินครบ 9 กลุ่ม)" },
    { slug: "guest", short: "กรรมการท่านอื่น", full: "กรรมการผู้ประเมินเพิ่มเติม / วิทยากร", initials: "กม", photo: "", ownGroups: [], ownLabel: "ไม่ประจำกลุ่มพื้นที่ (ประเมินครบ 9 กลุ่ม)" }
  ];

  // Deterministic blinded evaluator ordering for anonymized Real-Time Summary Dashboard
  // Prevents identifying evaluators by presentation/advisor order
  const ANON_FACULTY_LIST = [...FACULTY].sort((a, b) => {
    const hash = (s) => {
      let h = 2166136261;
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    };
    return hash("racm303_2569_" + a.slug) - hash("racm303_2569_" + b.slug);
  });
  const ANON_JUDGE_LABELS = {};
  ANON_FACULTY_LIST.forEach((f, idx) => {
    ANON_JUDGE_LABELS[f.slug] = `กรรมการ ${idx + 1}`;
  });

  const LEVEL_NAMES = [
    { lv: 1, th: "ควรพัฒนาเพิ่มเติม", en: "Emerging" },
    { lv: 2, th: "บรรลุเกณฑ์บางส่วน", en: "Developing" },
    { lv: 3, th: "บรรลุตามเกณฑ์", en: "Competent" },
    { lv: 4, th: "ต่อยอดอย่างรอบด้าน", en: "Proficient" },
    { lv: 5, th: "โดดเด่นเป็นแบบอย่าง", en: "Exemplary" }
  ];

  const MODES = {
    hs: {
      id: "hs",
      formName: "ฟอร์ม 3A",
      title: "ระบบสุขภาพ (Health Systems)",
      subtitle: "วันอังคารที่ 29 ธันวาคม 2569 · เวลา 08.30–15.30 น. · ห้อง 2C2-03 · กลุ่มละ 35 นาที (นำเสนอ ≤12 + Q&A 20 + สลับกลุ่ม 3 นาที)",
      weights: "โครงสร้างน้ำหนัก 65 : 20 : 15 (7 หัวข้อ · เต็ม 100 คะแนน)",
      presentLimitMin: 12,
      warnMin: 10,
      partMax: { 1: 65, 2: 20, 3: 15 },
      partTitles: {
        1: "ส่วนที่ 1: เนื้อหาและการเรียนรู้ระบบสุขภาพ (Content & Systems Learning · 65 คะแนน)",
        2: "ส่วนที่ 2: การตอบคำถามและแลกเปลี่ยนเรียนรู้ช่วง Q&A 20 นาที (Quality of Response · 4Cs · 20 คะแนน)",
        3: "ส่วนที่ 3: การออกแบบการนำเสนอและการบริหารเวลา 12 นาที (Delivery & Time Management · 15 คะแนน)"
      },
      topicLabel: "ประเด็นที่นำเสนอ",
      topicPlaceholder: "เช่น ระบบการดูแลผู้ป่วยโรคเรื้อรัง / กลไกส่งต่อ รพช.–รพ.สต.",
      aiOptions: [
        "มี (ระบุส่วนที่ใช้และไม่ได้ใช้)",
        "มี (ยืนยันไม่ได้ใช้ AI)",
        "ไม่มี"
      ],
      coreChecklist: ["Determinants of Health", "Health Systems / Services", "Health Promotion"],
      crossChecklist: ["บทบาทแพทย์", "ศักยภาพชุมชน", "HSS อื่นๆ"],
      signals: "นาทีที่ 10 (เหลือ 2 นาที): กดกริ่ง 1 ครั้ง · นาทีที่ 12 (หมดเวลานำเสนอ): กดกริ่ง 2 ครั้ง · นาทีที่ 32 (ครบ Q&A 20 นาที): ยกป้าย+กดกริ่ง 2 ครั้ง · พักกลางวัน 12.00–13.30 น. (หลังลำดับที่ 6 ตะกั่วป่า) · สรุปและประกาศผล 15.15–15.30 น.",
      aiNote: "การใช้หรือไม่ใช้ AI ไม่ได้นำมาคิดคะแนนแยกต่างหาก แต่เป็นข้อกำหนดด้านความโปร่งใสที่ทุกกลุ่มต้องระบุ และกรรมการสามารถชวนคุยตรวจสอบร่องรอยการคิดในวง Q&A 20 นาทีได้",
      criteria: [
        {
          code: "1.1", part: 1, max: 10, short: "1.1 ครบถ้วน",
          title: "1.1 ความครบถ้วนของเนื้อหาภาคสนาม (Quantity)",
          subtitle: "ครอบคลุม ≥ 1 Core Domain + ≥ 1 Cross-cutting Domain และขับเคลื่อนด้วยกรณีศึกษาจริงจากพื้นที่ (Real-world case study)",
          bands: [
            { range: [1, 2], desc: "ไม่ครบทั้ง 2 หมวดและนำเสนอเฉพาะหลักการตามตำรา ยังขาดข้อมูลหรือกรณีศึกษาจริงจากพื้นที่มาประกอบ" },
            { range: [3, 4], desc: "ไม่ครบทั้ง 2 หมวด (สะท้อนเพียงหมวดเดียว) แต่เริ่มนำข้อมูลหรือกรณีศึกษาจากพื้นที่จริงมาประกอบอยู่บ้าง" },
            { range: [5, 6], desc: "ครบทั้ง 2 หมวด (≥ 1 ข้อต่อหมวด) มีตัวอย่างจากพื้นที่จริงประกอบ แต่แกนหลักของการเล่าเรื่องยังอิงตามกรอบตำรา" },
            { range: [7, 8], desc: "ครบทั้ง 2 หมวดชัดเจน โดยใช้กรณีศึกษาจากพื้นที่จริงเป็นแกนหลักในการเดินเรื่องมากกว่าบรรยายทฤษฎี เห็นบริบทหน้างานชัดเจน" },
            { range: [9, 10], desc: "ครบทั้ง 2 หมวดอย่างรอบด้าน ถ่ายทอดกรณีศึกษาพื้นที่ได้อย่างมีมิติและมีชีวิตชีวา คัดสรรข้อมูลสำคัญมาร้อยเรียงได้อย่างลงตัวและสร้างสรรค์" }
          ]
        },
        {
          code: "1.2", part: 1, max: 15, short: "1.2 เข้าใจระบบ",
          title: "1.2 ความเข้าใจระบบสุขภาพจากเหตุการณ์ในพื้นที่ (Core Knowledge Depth · Quality)",
          subtitle: "ความลุ่มลึกในการใช้ความรู้ระบบสุขภาพ (Core Domain) อธิบายกลไกหน้างาน วิเคราะห์บริบท และถอดบทเรียนจากเหตุการณ์จริง",
          bands: [
            { range: [1, 3], desc: "มีเฉพาะหลักการตามตำรา โดยยังขาดข้อมูลเหตุการณ์จริงจากพื้นที่มารองรับ หรือยังเข้าใจหลักการสำคัญคลาดเคลื่อน" },
            { range: [4, 6], desc: "มีทั้งหลักการและเหตุการณ์จริงจากพื้นที่แต่ยังเล่าแยกส่วนกัน ยังไม่ได้เชื่อมโยงอธิบายเข้าด้วยกัน" },
            { range: [7, 9], desc: "เชื่อมโยงความรู้ระบบสุขภาพอธิบายกลไกของเหตุการณ์จริงในพื้นที่ได้ชัดเจน สอดคล้องสมเหตุสมผลว่าสถานการณ์หน้างานและกลไกทำงานอย่างไร" },
            { range: [10, 12], desc: "วิเคราะห์ลึกถึงเหตุปัจจัย เงื่อนไขบริบท และต้นทุนศักยภาพเฉพาะพื้นที่ อธิบายได้ว่าทำไมบริบทนี้จึงเป็นเช่นนั้นพร้อมข้อมูลจริงรองรับ" },
            { range: [13, 15], desc: "สังเคราะห์ข้อมูลและบริบทพื้นที่จนตกผลึกเป็นบทเรียนสำคัญหรือข้อค้นพบที่มีคุณค่า ขยายมุมมองความเข้าใจระบบสุขภาพและโอกาสเชิงสร้างสรรค์" }
          ]
        },
        {
          code: "1.3", part: 1, max: 20, short: "1.3 คิดเชิงระบบ",
          title: "1.3 การคิดเชิงระบบและความลุ่มลึกของการมองความเชื่อมโยง (Systems Thinking & Interconnectedness)",
          subtitle: "ขบคิดเชื่อมโยง Core Domain และ Cross-cutting Domain ท่ามกลางบริบทพื้นที่จริง สู่ความสัมพันธ์พึ่งพากันและภาพรวมเชิงพลวัต",
          bands: [
            { range: [1, 4], desc: "นำเสนอแต่ละองค์ประกอบแยกจากกันเป็นส่วนๆ โดยยังไม่ได้แสดงให้เห็นว่าแต่ละส่วนมีความเกี่ยวข้องหรือส่งผลต่อกันอย่างไร" },
            { range: [5, 8], desc: "เริ่มเชื่อมโยงความเกี่ยวข้องเป็นคู่ๆ ว่าปัจจัยหนึ่งส่งผลต่ออีกเรื่องหนึ่งโดยตรง แต่ยังไม่ขยายสู่มุมมองหลายปัจจัยข้ามหมวด" },
            { range: [9, 12], desc: "เชื่อมโยงหลายปัจจัยข้ามหมวดความรู้ (Core และ Cross-cutting) ที่สอดประสาน พึ่งพาอาศัย และส่งผลร่วมกันอย่างเป็นเหตุเป็นผล" },
            { range: [13, 16], desc: "เข้าใจการส่งผลสะท้อนไปมาซึ่งกันและกัน (feedback) และผลต่อเนื่องเป็นทอดๆ ข้ามส่วนต่างๆ ของระบบและบริบทชุมชนตามเงื่อนไขและเวลา" },
            { range: [17, 20], desc: "ถักทอความเชื่อมโยงเชิงพลวัตเป็น 'ภาพรวมของระบบที่มีชีวิต' ชี้รูปแบบความสัมพันธ์หลักและพลวัตเบื้องหลังที่ปรับตัวเกื้อกูลกันได้อย่างลุ่มลึก" }
          ]
        },
        {
          code: "1.4", part: 1, max: 20, short: "1.4 สะท้อนคิด",
          title: "1.4 การสะท้อนคิดและการเรียนรู้ร่วมกันของกลุ่มจากประสบการณ์ภาคสนาม (Reflection, Learning & Becoming)",
          subtitle: "ความลุ่มลึกของการสะท้อนคิด การทบทวนมุมมองตั้งต้น และการเติบโตทางความคิดต่อมิติ Systems Practice & Engagement",
          bands: [
            { range: [1, 4], desc: "กล่าวถึงตามนิยามหรือข้อมูลทั่วไปจากมุมผู้สังเกตการณ์ภายนอก โดยยังไม่เห็นการสะท้อนการเรียนรู้ของกลุ่มจากประสบการณ์ในพื้นที่" },
            { range: [5, 8], desc: "สะท้อนความรู้สึก ความประทับใจ หรือข้อสังเกตเบื้องต้น แต่ยังเป็นการรับรู้ระดับผิวเผิน ยังไม่ได้ขบคิดสำรวจถึงเหตุผลและความหมาย" },
            { range: [9, 12], desc: "สะท้อนบทเรียนจากประสบการณ์จริง เชื่อมโยงเป็นความเข้าใจร่วมกันของกลุ่มอย่างมีความหมายและมีประสบการณ์จริงรองรับ" },
            { range: [13, 16], desc: "ทบทวนความเข้าใจ มุมมองตั้งต้น หรือข้อสันนิษฐานก่อนลงพื้นที่เทียบกับความเป็นจริงหน้างาน สะท้อนกระบวนการขบคิดคลี่คลายมุมมองอย่างตรงไปตรงมา" },
            { range: [17, 20], desc: "เห็นที่มาและพัฒนาการทางความคิดของกลุ่มชัดเจน (Process of Becoming) ขยายมุมมองหรือจุดประกายคำถามใหม่สู่การเป็นแพทย์และทำงานร่วมกับสังคมอย่างลุ่มลึก" }
          ]
        },
        {
          code: "2", part: 2, max: 20, short: "2. Q&A 4Cs",
          title: "2. คุณภาพการตอบคำถามและแลกเปลี่ยนเรียนรู้อย่างเป็นระบบ (Quality of Response · 4Cs · Q&A 20 นาที)",
          subtitle: "Clarifications (ความเข้าใจ) · Concerns (ข้อกังวล/ความเสี่ยง) · Considerations (ข้อเสนอทบทวน/เพิ่มเติม) · Contributions (การมีส่วนร่วมต่อยอด)",
          bands: [
            { range: [1, 4], desc: "เริ่มต้นรับฟังประเด็น แต่ยังขยายความและร่วมแลกเปลี่ยนไม่ชัดเจน ข้อมูลคลาดเคลื่อนหรือรับฟังข้อกังวล/ข้อเสนอไว้โดยยังไม่ต่อยอดเข้าบทสนทนา" },
            { range: [5, 8], desc: "ตอบคำถามและขยายความได้บางส่วน แต่อิงความเห็นส่วนตัวหรือแยกส่วนจากบริบทพื้นที่จริง ยังไม่ได้ขบคิดเทียบเคียงกับงานของกลุ่ม" },
            { range: [9, 12], desc: "ตอบคำถามชัดเจนบนฐานข้อมูลพื้นที่และหลักวิชาการ ชี้แจงข้อกังวลสอดคล้องหน้างาน เปิดใจรับฟังข้อเสนอและการมีส่วนร่วมอย่างสร้างสรรค์" },
            { range: [13, 16], desc: "ตอบคำถามและแลกเปลี่ยนอย่างเป็นระบบ เชื่อมโยงข้อมูล-บริบทกระจ่าง วิเคราะห์ข้อกังวลรอบด้าน ขบคิดเทียบเคียงสิ่งที่ขาดและต่อยอดเป็นรูปธรรม" },
            { range: [17, 20], desc: "อธิบายและแลกเปลี่ยนเรียนรู้เชิงระบบอย่างลุ่มลึก เปิดมุมมองใหม่ สังเคราะห์มุมมองต่างเพื่อทบทวนมุมมองตั้งต้น และเปิดโอกาสพัฒนาระยะถัดไปร่วมกัน" }
          ]
        },
        {
          code: "3.1", part: 3, max: 10, short: "3.1 วิธี/สื่อ",
          title: "3.1 การเลือกใช้วิธีการนำเสนอ รูปแบบ สื่อ และความคิดสร้างสรรค์เพื่อสื่อสารและขับประเด็น",
          subtitle: "ผลลัพธ์ของวิธี รูปแบบ สื่อ และความคิดสร้างสรรค์ในการหนุนเสริมสาระสำคัญ นำทางให้ผู้ฟังติดตาม และขับเน้นประเด็นสำคัญอย่างมีเป้าหมาย",
          bands: [
            { range: [1, 2], desc: "วิธีและรูปแบบที่เลือกใช้ยังไม่สอดรับกับแก่นเรื่อง (หรือเน้นลูกเล่นภายนอกมากกว่าสาระสำคัญ) ยังไม่ช่วยนำทางให้จับประเด็นหลักได้ชัดเจน" },
            { range: [3, 4], desc: "วิธีและรูปแบบช่วยสื่อสารเนื้อหาพื้นฐานได้เป็นช่วงๆ แต่ยังสอดประสานกับแก่นเรื่องไม่สม่ำเสมอ การชูประเด็นสำคัญยังไม่ต่อเนื่อง" },
            { range: [5, 6], desc: "วิธีและรูปแบบสอดคล้องกับเนื้อหาและบริบทเรื่องราว จัดลำดับการสื่อสารเป็นขั้นเป็นตอนและชี้ประเด็นหลักได้ชัดเจนตามมาตรฐาน" },
            { range: [7, 8], desc: "ประยุกต์วิธี รูปแบบ สื่อ และความคิดสร้างสรรค์อย่างมีเป้าหมายเพื่อหนุนเสริมสาระสำคัญ ดึงดูดการติดตามและเห็นความเชื่อมโยงกระจ่างชัดขึ้น" },
            { range: [9, 10], desc: "สร้างสรรค์อย่างมีเป้าหมายและทรงพลัง กลมกลืนกับบริบทพื้นที่ คลี่คลายเรื่องราวหลากมิติได้คมชัด กระจ่าง มีชีวิตชีวาและน่าจดจำ" }
          ]
        },
        {
          code: "3.2", part: 3, max: 5, short: "3.2 เวลา/จังหวะ",
          title: "3.2 การบริหารจัดการเวลา จังหวะการเล่าเรื่อง และความน่าติดตาม (≤ 12 นาที)",
          subtitle: "ควบคุมเวลาไม่เกิน 12 นาที การจัดสรรสัดส่วน จังหวะการเล่าเรื่อง การส่งต่อ และความน่าติดตามตลอดการนำเสนอ",
          bands: [
            { range: [1, 1], desc: "เกินเวลา 12 นาทีอย่างชัดเจน (หรือยังนำเสนอต่อหลังสัญญาณเตือน) แบ่งช่วงเวลาไม่สมดุล จังหวะสะดุด ดึงความสนใจได้จำกัด" },
            { range: [2, 2], desc: "คุมเวลาคลาดเคลื่อนเล็กน้อย หรือต้องเร่งตัดจบช่วงท้ายให้ทัน 12 นาที สัดส่วนเวลาไม่สมดุล จังหวะส่งต่อยังไม่ราบรื่น" },
            { range: [3, 3], desc: "รักษาเวลาได้ตามกำหนด (≤ 12 นาที) ครอบคลุมเนื้อหาหลักครบถ้วนโดยไม่ต้องเร่งรัด จังหวะการเล่าเรื่องและการส่งต่อราบรื่นชวนติดตาม" },
            { range: [4, 4], desc: "จัดสรรเวลาได้สมดุลลงตัว สอดคล้องน้ำหนักประเด็นสำคัญ คุมจังหวะและการเน้นย้ำได้ดี ทำให้การนำเสนอน่าติดตามอย่างต่อเนื่อง" },
            { range: [5, 5], desc: "ควบคุมเวลา 12 นาทีแม่นยำเป็นธรรมชาติ จังหวะลื่นไหล การเน้นย้ำและการส่งต่อระหว่างสมาชิกลงตัว จบลงอย่างทรงพลังพอดีเวลา" }
          ]
        }
      ]
    },
    epi: {
      id: "epi",
      formName: "ฟอร์ม 4A",
      title: "ระบาดวิทยา (Epidemiology · Quantitative Study)",
      subtitle: "วันพุธที่ 30 ธันวาคม 2569 · เวลา 08.30–12.30 น. · ห้อง 2C2-03 · กลุ่มละ 25 นาที (นำเสนอ ≤7 + อภิปราย Q&A และสลับกลุ่ม 18 นาที)",
      weights: "โครงสร้างน้ำหนัก 70 : 20 : 10 (8 หัวข้อย่อย · เต็ม 100 คะแนน)",
      presentLimitMin: 7,
      warnMin: 6,
      partMax: { 1: 70, 2: 20, 3: 10 },
      partTitles: {
        1: "ส่วนที่ 1: เนื้อหา วิธีวิทยา การวิเคราะห์ และการสังเคราะห์งานวิจัยเชิงปริมาณ (70 คะแนน)",
        2: "ส่วนที่ 2: การตอบคำถามและแลกเปลี่ยนเรียนรู้ช่วงอภิปราย Q&A 18 นาที (Quality of Response · 3Cs · 20 คะแนน)",
        3: "ส่วนที่ 3: การออกแบบการนำเสนอ การสื่อสารข้อมูล และเวลา 7 นาที (Delivery & Time Management · 10 คะแนน)"
      },
      topicLabel: "หัวข้อวิจัย (Quantitative Study)",
      topicPlaceholder: "เช่น ความชุกและปัจจัยที่สัมพันธ์กับ...",
      aiOptions: [
        "มี (ระบุส่วนที่ใช้และไม่ได้ใช้ + ไม่ป้อนข้อมูลระบุตัวตน)",
        "มี (ไม่ได้ใช้ AI)",
        "ไม่มี"
      ],
      outlineChecklist: [
        "1. คำถามวิจัย",
        "2. ที่มาและความสำคัญ",
        "3. วัตถุประสงค์",
        "4. ระเบียบวิธีวิจัย",
        "5. ผลการวิจัย",
        "6. อภิปรายผล",
        "7. สรุปผล",
        "8. การนำไปใช้ประโยชน์"
      ],
      signals: "ครบ 7 นาที (หมดเวลานำเสนอ): กดกริ่ง 1 ครั้ง · นาทีที่ 23 (เตรียมสลับกลุ่ม 2 นาที): ยกป้ายเตือน · หมดเวลา 25 นาที: ยกป้าย+กดกริ่ง 2 ครั้ง · พักเบรก 10.35–10.50 น. (หลังลำดับที่ 5 ท่าวังผา)",
      aiNote: "การใช้หรือไม่ใช้ AI ไม่ได้นำมาคิดคะแนนแยกต่างหาก แต่ทุกกลุ่มต้องระบุอย่างโปร่งใสพร้อมยืนยันว่าไม่ป้อนข้อมูลระบุตัวตนผู้เข้าร่วมวิจัยเข้าสู่ระบบ AI สาธารณะ และกรรมการสามารถซักถามตรวจสอบกระบวนการคิดในวง Q&A 18 นาทีได้",
      criteria: [
        {
          code: "1.1", part: 1, max: 10, short: "1.1 ที่มา/โจทย์",
          title: "1.1 ความชัดเจนของที่มา ความสำคัญของปัญหา คำถามวิจัย และวัตถุประสงค์",
          subtitle: "ความชัดเจนของโจทย์วิจัย ข้อมูลสนับสนุนที่ผ่านการวิพากษ์ และการเทียบเคียงบริบทหรือกลุ่มอ้างอิง",
          bands: [
            { range: [1, 2], desc: "ชี้แจงที่มาและความสำคัญไม่ได้หรือไม่ชัดเจน ขาดข้อมูลสนับสนุน หรือคำถามวิจัยและวัตถุประสงค์ไม่สอดรับกับปัญหา" },
            { range: [3, 4], desc: "ระบุที่มาและความสำคัญได้บางส่วน แต่ข้อมูลสนับสนุนยังไม่เพียงพอ หรือคำถามวิจัยกับวัตถุประสงค์ยังเชื่อมโยงกันไม่แน่น" },
            { range: [5, 6], desc: "ระบุที่มา ความสำคัญ คำถามวิจัย และวัตถุประสงค์ได้ชัดเจน มีข้อมูลสนับสนุนจากพื้นที่และหลักฐานวิชาการสอดคล้องเป็นเหตุเป็นผล" },
            { range: [7, 8], desc: "ชี้แจงที่มาอย่างมีน้ำหนัก คัดกรองข้อมูลที่น่าเชื่อถือมาชี้ให้เห็นความสำคัญของปัญหาและช่องว่างความรู้ (Knowledge Gap) ในพื้นที่ชัดเจน" },
            { range: [9, 10], desc: "ระบุที่มาและความสำคัญได้อย่างแหลมคม วิพากษ์หลักฐานสนับสนุนและเปรียบเทียบกับกลุ่มอ้างอิงหรือบริบทที่กว้างขึ้น สะท้อนคุณค่าอย่างมีพลัง" }
          ]
        },
        {
          code: "1.2", part: 1, max: 20, short: "1.2 วิธีวิทยา/อคติ",
          title: "1.2 ความถูกต้องของกรอบแนวคิด ระเบียบวิธีการศึกษา และการจัดการอคติ",
          subtitle: "ความสอดคล้องของกรอบแนวคิด ความถูกต้องรัดกุมของระเบียบวิธีวิจัย และการลดอคติ (Bias) และปัจจัยกวน (Confounding)",
          bands: [
            { range: [1, 4], desc: "ไม่มีกรอบแนวคิดหรือระเบียบวิธีวิจัยที่ชัดเจน ระบุแบบแผนหรือขั้นตอนไม่ได้ หรือคลาดเคลื่อนจากข้อเท็จจริงและกระบวนการที่ปฏิบัติจริง" },
            { range: [5, 8], desc: "มีกรอบแนวคิดและระเบียบวิธีวิจัยเบื้องต้น อธิบายได้บางส่วนแต่ยังไม่สอดรับกับวัตถุประสงค์ทั้งหมด หรือยังมีช่องโหว่สำคัญทางวิธีวิทยา" },
            { range: [9, 12], desc: "กรอบแนวคิดสอดคล้องกับปัญหา อธิบายแบบแผน ประชากร กลุ่มตัวอย่าง นิยามตัวแปร เครื่องมือ และขั้นตอนเก็บข้อมูลถูกต้องตามหลักวิชาการ" },
            { range: [13, 16], desc: "กรอบแนวคิดชัดเจนรอบด้าน อธิบายเหตุผลการเลือกแบบแผน ขนาดตัวอย่าง และวิธีเก็บข้อมูลได้ดี พร้อมชี้แนวทางควบคุมอคติ (Bias) หน้างาน" },
            { range: [17, 20], desc: "กรอบแนวคิดแหลมคม บูรณาการความรู้ได้ดี ออกแบบการศึกษาประณีตสอดรับพื้นที่จริง วางมาตรการลด Bias และจัดการ Confounding รอบด้านและทำได้จริง" }
          ]
        },
        {
          code: "1.3", part: 1, max: 10, short: "1.3 ผล/สถิติ",
          title: "1.3 ผลการศึกษา การเลือกใช้สถิติวิเคราะห์ และการนำเสนอข้อมูล",
          subtitle: "ความเหมาะสมและความถูกต้องของการเลือกใช้สถิติวิเคราะห์ การอธิบายเหตุผลเปรียบเทียบ และการนำเสนอผล",
          bands: [
            { range: [1, 2], desc: "เลือกสถิติไม่สอดคล้องกับวัตถุประสงค์/ชนิดตัวแปร ขั้นตอนวิเคราะห์ผิดพลาด หรือแสดงตัวเลข/ผลลัพธ์คลาดเคลื่อนจากข้อมูลจริง" },
            { range: [3, 4], desc: "เลือกใช้สถิติพื้นฐานได้บางส่วน แต่ยังมีจุดคลาดเคลื่อน การตีความค่าทางสถิติยังไม่แม่นยำ หรือตาราง/แผนภาพสื่อสารสับสน" },
            { range: [5, 6], desc: "เลือกสถิติพรรณนาและ/หรืออนุมานเหมาะสมกับข้อมูลและวัตถุประสงค์ วิเคราะห์ถูกต้อง และนำเสนอผลชัดเจนตามมาตรฐาน" },
            { range: [7, 8], desc: "วิเคราะห์สถิติถูกต้องแม่นยำโดยตลอด อธิบายความหมายค่าทางสถิติควบคู่กับ Effect Size หรือความหมายทางสาธารณสุขได้ชัดเจนเข้าใจง่าย" },
            { range: [9, 10], desc: "เลือกและวิเคราะห์สถิติถูกต้องเหมาะสมโดยตลอด ชี้แจงเหตุผล/เงื่อนไขหรือเปรียบเทียบวิธีวิเคราะห์ทางเลือกได้แม่นยำ ถ่ายทอดคมชัดไม่บิดเบือน" }
          ]
        },
        {
          code: "1.4", part: 1, max: 20, short: "1.4 อภิปราย/จำกัด",
          title: "1.4 สรุปและอภิปรายผล การสังเคราะห์ (Synthesis) และความตระหนักต่อข้อจำกัดข้อมูล (Critical)",
          subtitle: "ความสอดคล้องของข้อสรุป การสังเคราะห์เชื่อมโยงหลักฐานภายนอกและบริบทพื้นที่ และความรอบด้านในการประเมินข้อจำกัดข้อมูล",
          bands: [
            { range: [1, 4], desc: "ไม่สามารถสรุปหรือสังเคราะห์ข้อค้นพบได้ อภิปรายคลาดเคลื่อนจากข้อมูลตนเอง สรุปเกินขอบเขตหลักฐานมาก หรือไม่เชื่อมกับวัตถุประสงค์" },
            { range: [5, 8], desc: "เล่าทวนผลซ้ำได้บ้าง แต่ยังขาดการสังเคราะห์อธิบายเหตุผล การเชื่อมโยงหลักฐานภายนอก หรือการชี้ข้อจำกัดของข้อมูลอย่างเป็นระบบ" },
            { range: [9, 12], desc: "ได้ข้อสรุปและสังเคราะห์ตรงตามข้อมูลและวัตถุประสงค์ เริ่มอภิปรายเทียบเคียงกับหลักวิชาการหรือบริบทพื้นที่ และระบุข้อจำกัดเบื้องต้นได้" },
            { range: [13, 16], desc: "ระบุข้อค้นพบชัดเจน สังเคราะห์เชื่อมโยงวรรณกรรมและบริบทพื้นที่อย่างมีเหตุผล พร้อมชี้ข้อจำกัด (Bias, Confounding, Sample/Measurement) ชัดเจน" },
            { range: [17, 20], desc: "สังเคราะห์ข้อค้นพบอย่างลุ่มลึกเชื่อมโยงหลักฐานภายนอกและบริบทพื้นที่จริงเฉียบคม วิพากษ์ Internal & External Validity รอบด้าน ไม่สรุปเกินข้อมูล" }
          ]
        },
        {
          code: "1.5", part: 1, max: 10, short: "1.5 ประโยชน์",
          title: "1.5 ประโยชน์ที่ได้จากงานวิจัย การนำไปใช้จริง และการสะท้อนคุณค่าต่อชุมชนและสังคม",
          subtitle: "ความชัดเจนและความเป็นไปได้ของประโยชน์ต่อชุมชนและสังคม พร้อมการสะท้อนคุณค่าการเรียนรู้ของกลุ่ม",
          bands: [
            { range: [1, 2], desc: "ไม่สามารถระบุประโยชน์จากการศึกษาของตนเองได้ ไม่ได้กล่าวถึงการนำไปใช้ หรือกล่าวเพียงข้อความทั่วไปที่ไม่เชื่อมโยงกับผลการศึกษา" },
            { range: [3, 4], desc: "ระบุประโยชน์ได้ในเชิงแนวคิดกว้างๆ แต่ยังไม่สอดรับกับข้อค้นพบจริงหรือบริบทของชุมชนและหน่วยบริการในพื้นที่" },
            { range: [5, 6], desc: "ระบุประโยชน์และเสนอแนวทางการนำผลการศึกษาไปใช้ประโยชน์ได้ชัดเจนและสอดคล้องกับข้อค้นพบและวัตถุประสงค์" },
            { range: [7, 8], desc: "เสนอแนวทางการนำไปใช้ประโยชน์ที่ปฏิบัติได้จริง สอดรับบริบทชุมชน/หน่วยบริการ พร้อมสะท้อนการเรียนรู้ของกลุ่มต่อคุณค่าของหลักฐานเชิงประจักษ์" },
            { range: [9, 10], desc: "เกิดประโยชน์ต่อชุมชนและสังคมชัดเจน นำไปต่อยอดสู่ระบบบริการหรือนโยบายพื้นที่ได้จริง พร้อมสะท้อนพัฒนาการทางความคิดต่อบทบาทแพทย์เพื่อสังคม" }
          ]
        },
        {
          code: "2", part: 2, max: 20, short: "2. Q&A 3Cs",
          title: "2. คุณภาพการตอบคำถามและแลกเปลี่ยนเรียนรู้อย่างเป็นระบบ (Quality of Response · 3Cs · Q&A 18 นาที)",
          subtitle: "Clarifications (ข้อมูล/นิยาม/สถิติ) · Considerations (ทบทวน/ความเสี่ยง/อคติ/ความตรง) · Contributions (การมีส่วนร่วมและชั่งน้ำหนักความเป็นไปได้ในพื้นที่)",
          bands: [
            { range: [1, 4], desc: "ตอบคำถามไม่เป็นระบบ คลาดเคลื่อนจากหลักวิชาการหรือไม่ใช้ข้อมูลจริงประกอบ รับฟังข้อกังวลและข้อเสนอไว้โดยยังไม่เชื่อมเข้าสู่บทสนทนา" },
            { range: [5, 8], desc: "ตอบคำถามได้บางส่วนแต่อ้อมค้อม/อิงความเห็น ตอบข้อกังวลเบื้องต้นได้แต่แยกส่วนจากวิธีวิจัย ยังไม่เชื่อมโยงสู่ความเป็นไปได้ในพื้นที่จริง" },
            { range: [9, 12], desc: "ตอบคำถามโดยใช้หลักวิชาการถูกต้องเป็นส่วนใหญ่ อ้างอิงข้อมูลเหมาะสม ชี้แจงข้อกังวลด้านอคติ/ข้อจำกัดสอดคล้องหน้างาน เปิดรับแลกเปลี่ยนสร้างสรรค์" },
            { range: [13, 16], desc: "ตอบตรงประเด็นเป็นระบบบนฐานหลักฐานและสถิติชัดเจน วิเคราะห์เทียบเคียงตัวแปรที่ขาด อคติ และความตรงรอบด้าน เชื่อมโยงข้อเสนอสู่แนวทางปฏิบัติชัดเจน" },
            { range: [17, 20], desc: "แลกเปลี่ยนเรียนรู้ทางระบาดวิทยาอย่างลุ่มลึก กระชับแม่นยำ สังเคราะห์มุมมองทางเลือกและข้อจำกัดอย่างมีวิจารณญาณ ต่อยอดเปิดโอกาสใช้ประโยชน์ร่วมกัน" }
          ]
        },
        {
          code: "3.1", part: 3, max: 5, short: "3.1 สื่อ/Data Viz",
          title: "3.1 การเลือกใช้วิธีการนำเสนอ รูปแบบ สื่อ (Data Visualization) และความคิดสร้างสรรค์",
          subtitle: "ความเหมาะสมของวิธี รูปแบบ สื่อ ตาราง/กราฟ และความคิดสร้างสรรค์ในการหนุนเสริมสาระสำคัญและสื่อสารข้อมูลให้กระจ่างชัด",
          bands: [
            { range: [1, 1], desc: "รูปแบบและสื่อไม่เหมาะสม ตาราง/กราฟอ่านยาก ซับซ้อน บิดเบือนข้อมูล ทำให้ผู้ฟังจับประเด็นหลักได้ยาก" },
            { range: [2, 2], desc: "ช่วยสื่อสารเนื้อหาพื้นฐานได้เป็นช่วงๆ แต่การจัดวางสื่อหรือแผนภาพยังไม่สม่ำเสมอ การชูข้อค้นพบสำคัญยังไม่ต่อเนื่อง" },
            { range: [3, 3], desc: "นำเสนอได้น่าสนใจ รูปแบบและสื่อ Data Visualization สอดคล้องกับเนื้อหา เข้าใจได้ง่ายตามมาตรฐาน" },
            { range: [4, 4], desc: "ออกแบบรูปแบบ สื่อ ตาราง และกราฟได้สะอาดตา ถูกต้อง และขับเน้นข้อค้นพบสำคัญให้กระจ่างชัด ดึงดูดการติดตามต่อเนื่อง" },
            { range: [5, 5], desc: "การนำเสนอและ Data Visualization โดดเด่น สร้างสรรค์อย่างมีเป้าหมาย กลมกลืนกับเนื้อหา คลี่คลายข้อมูลเชิงปริมาณได้คมชัดและน่าจดจำ" }
          ]
        },
        {
          code: "3.2", part: 3, max: 5, short: "3.2 เวลา/จังหวะ",
          title: "3.2 การบริหารจัดการเวลา จังหวะการเล่าเรื่อง และความน่าติดตาม (≤ 7 นาที)",
          subtitle: "การควบคุมเวลาไม่เกิน 7 นาที การจัดสรรสัดส่วนให้ครบ 8 องค์ประกอบ จังหวะการเล่าเรื่อง และการส่งต่อ",
          bands: [
            { range: [1, 1], desc: "ไม่รักษาเวลา เกิน 7 นาทีมาก (หรือยังนำเสนอต่อแม้กดกริ่งเตือนแล้ว) จัดสรรเวลาไม่สมดุลจนขาดองค์ประกอบสำคัญ" },
            { range: [2, 2], desc: "คุมเวลาคลาดเคลื่อนเล็กน้อย หรือต้องเร่งตัดจบช่วงอภิปรายผล/สรุปให้ทัน 7 นาที จังหวะการส่งต่อยังไม่ราบรื่น" },
            { range: [3, 3], desc: "รักษาเวลาได้ดี (≤ 7 นาที) ครบ 8 องค์ประกอบ แบ่งเวลาครอบคลุมเนื้อหาหลักครบถ้วน จังหวะและการส่งต่อราบรื่นชวนติดตาม" },
            { range: [4, 4], desc: "จัดสรรเวลาได้สมดุลและตรงต่อเวลา ให้น้ำหนักเวลาสอดคล้องสาระสำคัญของแต่ละองค์ประกอบ คุมจังหวะและการส่งต่อต่อเนื่อง" },
            { range: [5, 5], desc: "ควบคุมเวลา 7 นาทีแม่นยำเป็นธรรมชาติ จัดสรรสัดส่วนทั้ง 8 องค์ประกอบลงตัว เน้นย้ำข้อค้นพบสำคัญและจบอย่างทรงพลังพอดีเวลา" }
          ]
        }
      ]
    }
  };

  // ========================================================================
  // State
  // ========================================================================
  const clientId = "ps_" + Math.random().toString(36).slice(2, 10);
  const urlParams = new URLSearchParams(window.location.search);

  function defaultModeByDate() {
    const now = new Date();
    // On Dec 30 (day 30 of Dec), default to epi; otherwise hs
    if (now.getMonth() === 11 && now.getDate() === 30) return "epi";
    return "hs";
  }

  const initialMode = (urlParams.get("mode") || "").toLowerCase();
  const initialJudge = (urlParams.get("judge") || "").toLowerCase();
  const initialView = (urlParams.get("view") || "").toLowerCase();
  const initialGroup = parseInt(urlParams.get("group") || "0", 10);
  const initialSession = (urlParams.get("session") || "live").toLowerCase() === "test" ? "test" : "live";
  const initialDemo = urlParams.get("demo") === "1";

  const resolvedInitialMode = initialMode === "epi" || initialMode === "hs" ? initialMode : defaultModeByDate();

  function getOrderedGroups(modeId) {
    const m = modeId || (typeof state !== "undefined" ? state.mode : resolvedInitialMode);
    return [...GROUPS].sort((a, b) => (m === "hs" ? a.hsOrder - b.hsOrder : a.epiOrder - b.epiOrder));
  }

  function getDisplayOrder(g, modeId) {
    const m = modeId || state.mode;
    return m === "hs" ? g.hsOrder : g.epiOrder;
  }

  function getGroupSlotLabel(g, modeId) {
    const m = modeId || state.mode;
    return `ลำดับ ${m === "hs" ? g.hsOrder : g.epiOrder}`;
  }

  function getGroupSlotLong(g, modeId) {
    const m = modeId || state.mode;
    return `ลำดับที่ ${m === "hs" ? g.hsOrder : g.epiOrder}`;
  }

  function getDefaultTopic(g, modeId) {
    const m = modeId || state.mode;
    return m === "hs" ? (g.hsTopic || "") : "";
  }

  // Redirect legacy ?view=reveal to present-result.html and ?view=dashboard or ?view=links to present-dashboard.html
  if (!IS_RESULT_PAGE && !IS_DASHBOARD_PAGE) {
    if (initialView === "reveal") {
      try {
        const target = new URL("present-result.html", window.location.href);
        if (initialMode) target.searchParams.set("mode", initialMode);
        if (initialSession === "test") target.searchParams.set("session", "test");
        if (initialDemo) target.searchParams.set("demo", "1");
        window.location.replace(target.toString());
      } catch (_) {}
    } else if (initialView === "dashboard" || initialView === "links") {
      try {
        const target = new URL("present-dashboard.html", window.location.href);
        if (initialMode) target.searchParams.set("mode", initialMode);
        if (initialView === "links") target.searchParams.set("view", "links");
        if (initialSession === "test") target.searchParams.set("session", "test");
        window.location.replace(target.toString());
      } catch (_) {}
    }
  }

  const state = {
    sessionType: initialSession,
    mode: resolvedInitialMode,
    // Always show "เลือกชื่ออาจารย์ตัวเอง" first unless ?judge=<slug> is explicitly in the URL!
    judgeSlug: (IS_RESULT_PAGE || IS_DASHBOARD_PAGE)
      ? ""
      : (FACULTY.some((f) => f.slug === initialJudge) ? initialJudge : ""),
    view: IS_RESULT_PAGE
      ? "reveal"
      : (IS_DASHBOARD_PAGE
        ? (initialView === "links" ? "links" : "dashboard")
        : (["score", "rubric"].includes(initialView) ? initialView : "score")),
    activeGroup: (initialGroup >= 1 && initialGroup <= 9) ? initialGroup : getOrderedGroups(resolvedInitialMode)[0].id,
    compactRubric: false,
    feedbackFilterGroup: 0, // 0 = all groups
    anonymizeDashboard: true, // Default ON: hide faculty names as กรรมการ 1..14 on Live Summary Dashboard!
    // Award Reveal Stage (Highest Part 1/2/3 -> 7-9 Together + Each Group FB -> 4-6 Together + Each Group FB -> Overall 1-3 -> Finale)
    revealStep: 0,
    revealDemo: IS_RESULT_PAGE ? initialDemo : false,
    revealShowTop3Score: true,
    revealShow4to9Score: false,
    revealShowJudgeNames: false,
    bgmMuted: false,
    bgmVolume: (() => {
      try {
        const v = parseFloat(localStorage.getItem("racm303_stage_bgm_vol"));
        if (!Number.isNaN(v) && v >= 0 && v <= 1) return v;
      } catch (_e) {}
      return 0.78;
    })(),
    bgmLastNonZeroVol: 0.78,
    dualFbFocus: 1,
    demoRows: { hs: null, epi: null },
    // Store: entries[mode][judgeSlug][groupId] = { scores, meta, feedback, total, updatedAt }
    entries: { hs: {}, epi: {} },
    // Online presence: presence[judgeSlug] = { mode, activeGroup, ts }
    presence: {},
    connectedBrokers: new Set(),
    mqttClients: [],
    dirtyQueue: [],
    lastSyncTime: null,
    // Timer per active group
    timerRunning: false,
    timerStartMs: 0,
    timerElapsedSec: 0,
    timerInterval: null
  };

  // Pick first non-own group in presentation order if judge is set and activeGroup is their own group
  function ensureValidActiveGroup() {
    const fac = getFaculty(state.judgeSlug);
    if (fac && fac.ownGroups.includes(state.activeGroup)) {
      const next = getOrderedGroups(state.mode).find((g) => !fac.ownGroups.includes(g.id));
      if (next) state.activeGroup = next.id;
    }
  }

  function getFaculty(slug) {
    return FACULTY.find((f) => f.slug === slug) || null;
  }

  function getModeObj(modeId) {
    return MODES[modeId || state.mode] || MODES.hs;
  }

  function storageKey() {
    return `racm303_present_score_store_v1_${state.sessionType}`;
  }

  function topicPrefix() {
    return `racm303/2569/present-score/v1/${SESSION_KEYS[state.sessionType]}`;
  }

  // ========================================================================
  // Persistence & Scoring Math
  // ========================================================================
  function loadLocalStore() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          state.entries = {
            hs: parsed.hs && typeof parsed.hs === "object" ? parsed.hs : {},
            epi: parsed.epi && typeof parsed.epi === "object" ? parsed.epi : {}
          };
          return;
        }
      }
    } catch (_) {}
    state.entries = { hs: {}, epi: {} };
  }

  function saveLocalStore() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify(state.entries));
    } catch (_) {}
  }

  function getEntry(modeId, judgeSlug, groupId) {
    const m = state.entries[modeId] || {};
    const j = m[judgeSlug] || {};
    return j[String(groupId)] || null;
  }

  function ensureEntry(modeId, judgeSlug, groupId) {
    if (!state.entries[modeId]) state.entries[modeId] = {};
    if (!state.entries[modeId][judgeSlug]) state.entries[modeId][judgeSlug] = {};
    const gk = String(groupId);
    if (!state.entries[modeId][judgeSlug][gk]) {
      state.entries[modeId][judgeSlug][gk] = {
        scores: {},
        meta: {
          topic: "",
          core: [],
          cross: [],
          outline: [],
          actualTime: "",
          aiDeclaration: ""
        },
        feedback: { good: "", gap: "", next: "" },
        submitted: false,
        submittedAt: null,
        wasSubmitted: false,
        updatedAt: 0
      };
    }
    return state.entries[modeId][judgeSlug][gk];
  }

  function computeEntryStats(modeId, entry) {
    const mObj = getModeObj(modeId);
    const partSum = { 1: 0, 2: 0, 3: 0 };
    const partCount = { 1: 0, 2: 0, 3: 0 };
    const missingCodes = [];
    let total = 0;
    let filledCount = 0;

    for (const c of mObj.criteria) {
      const v = entry && entry.scores ? entry.scores[c.code] : undefined;
      if (typeof v === "number" && !Number.isNaN(v)) {
        partSum[c.part] += v;
        partCount[c.part] += 1;
        total += v;
        filledCount += 1;
      } else {
        missingCodes.push(c.code);
      }
    }
    const allCount = mObj.criteria.length;
    const hasFeedback = Boolean(
      entry && entry.feedback && (
        (entry.feedback.good && entry.feedback.good.trim()) ||
        (entry.feedback.gap && entry.feedback.gap.trim()) ||
        (entry.feedback.next && entry.feedback.next.trim())
      )
    );
    const submitted = Boolean(entry && entry.submitted);
    const isDraft = !submitted && (filledCount > 0 || hasFeedback);
    return {
      partSum,
      partCount,
      total: filledCount > 0 ? round2(total) : null,
      filledCount,
      allCount,
      missingCodes,
      isComplete: filledCount === allCount,
      hasFeedback,
      submitted,
      submittedAt: (entry && entry.submittedAt) || null,
      wasSubmitted: Boolean(entry && entry.wasSubmitted),
      isDraft,
      level: filledCount > 0 ? getOverallLevel(total) : null
    };
  }

  function getOverallLevel(total) {
    if (total === null || total === undefined || Number.isNaN(total)) return null;
    if (total <= 20) return LEVEL_NAMES[0];
    if (total <= 40) return LEVEL_NAMES[1];
    if (total <= 60) return LEVEL_NAMES[2];
    if (total <= 80) return LEVEL_NAMES[3];
    return LEVEL_NAMES[4];
  }

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function fmtNum(n, digits) {
    if (n === null || n === undefined || Number.isNaN(n)) return "—";
    if (digits === 0) return String(Math.round(n));
    if (digits === undefined) {
      return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "");
    }
    return n.toFixed(digits);
  }

  function calcMean(arr) {
    if (!arr.length) return null;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
  }

  function calcSD(arr) {
    if (arr.length < 2) return null;
    const mean = calcMean(arr);
    const sumSq = arr.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0);
    return Math.sqrt(sumSq / (arr.length - 1));
  }

  function aggregateDashboard(modeId) {
    const mObj = getModeObj(modeId);
    const groupRows = [];
    const judgeStats = {};
    for (const f of FACULTY) {
      judgeStats[f.slug] = { totals: [], graded: 0, submitted: 0, drafting: 0, expected: 9 - f.ownGroups.length };
    }

    for (const g of getOrderedGroups(modeId)) {
      const critBuckets = {};
      for (const c of mObj.criteria) critBuckets[c.code] = [];
      const pBuckets = { 1: [], 2: [], 3: [] };
      const totalBucket = [];
      const byJudge = {};
      const feedbackList = { good: [], gap: [], next: [] };
      const submittedFeedbackList = { good: [], gap: [], next: [] };
      let submittedCount = 0;
      let draftCount = 0;

      for (const f of FACULTY) {
        if (f.ownGroups.includes(g.id)) {
          byJudge[f.slug] = { own: true, total: null, complete: false, submitted: false, drafting: false };
          continue;
        }
        const entry = getEntry(modeId, f.slug, g.id);
        const st = computeEntryStats(modeId, entry);
        byJudge[f.slug] = {
          own: false,
          total: st.total,
          complete: st.isComplete,
          filled: st.filledCount,
          submitted: st.submitted,
          submittedAt: st.submittedAt,
          drafting: st.isDraft,
          hasFeedback: st.hasFeedback
        };

        // STRICT RULE: Official averages, rankings, and Result stage count ONLY saved/submitted entries!
        // Unsubmitted live-typing drafts remain visible in Section B matrix & tracker, but are NOT averaged or ranked.
        if (st.submitted) {
          judgeStats[f.slug].submitted += 1;
          submittedCount += 1;
          if (st.total !== null) {
            totalBucket.push(st.total);
            judgeStats[f.slug].totals.push(st.total);
            judgeStats[f.slug].graded += 1;
          }
          if (entry && entry.scores) {
            for (const c of mObj.criteria) {
              const v = entry.scores[c.code];
              if (typeof v === "number" && !Number.isNaN(v)) critBuckets[c.code].push(v);
            }
            for (const p of [1, 2, 3]) {
              if (st.partCount[p] > 0) pBuckets[p].push(st.partSum[p]);
            }
          }
        } else if (st.isDraft) {
          judgeStats[f.slug].drafting += 1;
          draftCount += 1;
        }

        if (entry && entry.feedback) {
          if (entry.feedback.good && entry.feedback.good.trim()) {
            const item = { slug: f.slug, judge: f.short, text: entry.feedback.good.trim(), submitted: st.submitted };
            feedbackList.good.push(item);
            if (st.submitted) submittedFeedbackList.good.push(item);
          }
          if (entry.feedback.gap && entry.feedback.gap.trim()) {
            const item = { slug: f.slug, judge: f.short, text: entry.feedback.gap.trim(), submitted: st.submitted };
            feedbackList.gap.push(item);
            if (st.submitted) submittedFeedbackList.gap.push(item);
          }
          if (entry.feedback.next && entry.feedback.next.trim()) {
            const item = { slug: f.slug, judge: f.short, text: entry.feedback.next.trim(), submitted: st.submitted };
            feedbackList.next.push(item);
            if (st.submitted) submittedFeedbackList.next.push(item);
          }
        }
      }

      const critAvg = {};
      for (const c of mObj.criteria) critAvg[c.code] = calcMean(critBuckets[c.code]);
      const mean = calcMean(totalBucket);
      groupRows.push({
        group: g,
        n: totalBucket.length,
        submittedCount,
        draftCount,
        critAvg,
        partAvg: { 1: calcMean(pBuckets[1]), 2: calcMean(pBuckets[2]), 3: calcMean(pBuckets[3]) },
        mean,
        sd: calcSD(totalBucket),
        min: totalBucket.length ? Math.min(...totalBucket) : null,
        max: totalBucket.length ? Math.max(...totalBucket) : null,
        level: getOverallLevel(mean),
        rank: null,
        byJudge,
        feedbackList,
        submittedFeedbackList
      });
    }

    // Compute ranks (1 = highest mean, strictly from saved/submitted scores only)
    const rankedMeans = groupRows
      .filter((r) => r.mean !== null)
      .map((r) => r.mean)
      .sort((a, b) => b - a);
    for (const r of groupRows) {
      if (r.mean !== null) {
        r.rank = rankedMeans.indexOf(r.mean) + 1;
      }
    }

    const allGroupMeans = groupRows.filter((r) => r.mean !== null).map((r) => r.mean);
    const totalSubmitted = FACULTY.reduce((a, f) => a + judgeStats[f.slug].submitted, 0);
    const totalSubmissions = totalSubmitted;
    const totalDrafts = FACULTY.reduce((a, f) => a + judgeStats[f.slug].drafting, 0);
    const totalExpectedSubmissions = FACULTY.reduce((a, f) => a + judgeStats[f.slug].expected, 0);
    const judgesCompletedCount = FACULTY.filter((f) => judgeStats[f.slug].submitted >= judgeStats[f.slug].expected).length;
    const gradedGroupsCount = allGroupMeans.length;

    return {
      groupRows,
      judgeStats,
      classMean: calcMean(allGroupMeans),
      totalSubmissions,
      totalSubmitted,
      totalDrafts,
      totalExpectedSubmissions,
      judgesCompletedCount,
      gradedGroupsCount
    };
  }

  // ========================================================================
  // Real-Time Multi-Broker MQTT + BroadcastChannel Sync
  // ========================================================================
  let bc = null;
  function initBroadcastChannel() {
    if (bc) {
      try { bc.close(); } catch (_) {}
      bc = null;
    }
    if (typeof BroadcastChannel === "function") {
      try {
        bc = new BroadcastChannel("racm303_present_score_bc_" + state.sessionType);
        bc.onmessage = (ev) => {
          const msg = ev.data;
          if (!msg || msg.clientId === clientId) return;
          if (msg.type === "score") {
            applyIncomingEntry(msg.mode, msg.judge, msg.groupId, msg.entry, false);
          } else if (msg.type === "presence") {
            applyIncomingPresence(msg.judge, msg.payload);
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
          reconnectPeriod: 4000,
          connectTimeout: 8000,
          keepalive: 30
        });

        client.on("connect", () => {
          state.connectedBrokers.add(tag);
          updateSyncIndicator();
          client.subscribe(`${prefix}/score/#`, { qos: 1 });
          client.subscribe(`${prefix}/presence/#`, { qos: 0 });
          client.subscribe(`${prefix}/sync_req`, { qos: 0 });
          // Flush queued offline edits, rebroadcast saved local scores, & ask online peers to rebroadcast
          flushDirtyQueue(client);
          if (!IS_DASHBOARD_PAGE && !IS_RESULT_PAGE) {
            setTimeout(() => rebroadcastLocalEntriesToMqtt(false, false), 600);
          }
          publishPresence();
          try {
            client.publish(`${prefix}/sync_req`, JSON.stringify({ clientId, ts: Date.now() }), { qos: 0, retain: false });
          } catch (_) {}
        });

        client.on("close", () => {
          state.connectedBrokers.delete(tag);
          updateSyncIndicator();
        });

        client.on("offline", () => {
          state.connectedBrokers.delete(tag);
          updateSyncIndicator();
        });

        client.on("error", () => {
          state.connectedBrokers.delete(tag);
          updateSyncIndicator();
        });

        client.on("message", (topic, payloadBuf) => {
          try {
            const raw = payloadBuf ? payloadBuf.toString("utf8") : "";
            if (!raw) return;
            const data = JSON.parse(raw);

            if (topic === `${prefix}/sync_req`) {
              if (data.clientId !== clientId) {
                rebroadcastLocalEntriesToMqtt();
              }
              return;
            }
            if (topic.startsWith(`${prefix}/presence/`)) {
              const judgeSlug = topic.slice(`${prefix}/presence/`.length);
              applyIncomingPresence(judgeSlug, data);
              return;
            }
            if (topic.startsWith(`${prefix}/score/`)) {
              if (data.clientId && data.clientId === clientId) return;
              const rest = topic.slice(`${prefix}/score/`.length).split("/");
              if (rest.length >= 3) {
                const [modeId, judgeSlug, gStr] = rest;
                const groupId = parseInt(gStr, 10);
                if ((modeId === "hs" || modeId === "epi") && groupId >= 1 && groupId <= 9) {
                  const applied = applyIncomingEntry(modeId, judgeSlug, groupId, data, false);
                  // Bi-directional bridge: Dashboard mirrors MQTT-only scores onto dweet.cc (Port 443)
                  // so present-result.html on Faculty Wi-Fi is always 100% identical to Dashboard!
                  if (applied && (IS_DASHBOARD_PAGE || state.view === "dashboard")) {
                    const dk = `${modeId}|${judgeSlug}`;
                    clearTimeout(dweetPublishTimers[dk]);
                    dweetPublishTimers[dk] = setTimeout(() => {
                      publishJudgeBundleToDweet(modeId, judgeSlug);
                    }, 700);
                  }
                }
              }
            }
          } catch (_) {}
        });

        state.mqttClients.push(client);
      } catch (_) {}
    });
  }

  // ========================================================================
  // Port-443 HTTPS Real-Time Sync Relays (ntfy.sh SSE/REST + dweet.cc REST)
  // Dual independent domains over standard HTTPS Port 443 to penetrate strict hospital/university Wi-Fi!
  // ========================================================================
  let httpsEventSource = null;
  let httpsPollTimer = null;
  const httpsPublishTimers = {};
  const dweetPublishTimers = {};
  const seenHttpsMsgIds = new Set();

  function ntfyTopic() {
    return `racm303_2569_ps_v1_${SESSION_KEYS[state.sessionType]}`;
  }

  function dweetThing(modeId, judgeSlug) {
    return `racm303_2569_${SESSION_KEYS[state.sessionType]}_${modeId}_${judgeSlug}`;
  }

  function compactEntryForRelay(entry) {
    return {
      scores: entry && entry.scores && typeof entry.scores === "object" ? { ...entry.scores } : {},
      feedback: {
        good: (entry && entry.feedback && entry.feedback.good) || "",
        gap: (entry && entry.feedback && entry.feedback.gap) || "",
        next: (entry && entry.feedback && entry.feedback.next) || ""
      },
      submitted: Boolean(entry && entry.submitted),
      submittedAt: (entry && entry.submittedAt) || null,
      wasSubmitted: Boolean(entry && entry.wasSubmitted),
      updatedAt: Number(entry && entry.updatedAt) || 0
    };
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
    if (!rawMessage || typeof rawMessage !== "string" || !rawMessage.startsWith("RACM303:")) return;
    try {
      const msg = JSON.parse(rawMessage.slice("RACM303:".length));
      if (!msg || msg.clientId === clientId) return;
      if (msg.type === "score" && (msg.mode === "hs" || msg.mode === "epi") && msg.judge && msg.groupId >= 1 && msg.groupId <= 9 && msg.entry) {
        const applied = applyIncomingEntry(msg.mode, msg.judge, parseInt(msg.groupId, 10), msg.entry, false);
        // Bridge Port-443 HTTPS entries onto MQTT + dweet.cc from Dashboard so every screen stays 100% synced!
        if (applied && (IS_DASHBOARD_PAGE || state.view === "dashboard")) {
          const fresh = getEntry(msg.mode, msg.judge, parseInt(msg.groupId, 10));
          if (fresh) {
            publishEntryToMqttOnly(msg.mode, msg.judge, parseInt(msg.groupId, 10), fresh);
            const dk = `${msg.mode}|${msg.judge}`;
            clearTimeout(dweetPublishTimers[dk]);
            dweetPublishTimers[dk] = setTimeout(() => {
              publishJudgeBundleToDweet(msg.mode, msg.judge);
            }, 700);
          }
        }
      } else if (msg.type === "presence" && msg.judge && msg.payload) {
        applyIncomingPresence(msg.judge, msg.payload);
      }
    } catch (_) {}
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
        const lines = txt.trim().split("\n");
        for (const line of lines) {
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

  function pollDweetRelay(modeId) {
    const m = modeId || state.mode;
    const slugs = (IS_DASHBOARD_PAGE || IS_RESULT_PAGE)
      ? FACULTY.map((f) => f.slug)
      : (state.judgeSlug ? [state.judgeSlug] : []);
    if (!slugs.length) return Promise.resolve(0);
    const bust = Date.now();

    return Promise.all(
      slugs.map((slug) =>
        fetch(`${DWEET_BASE}/get/latest/dweet/for/${dweetThing(m, slug)}?_=${bust}`, { cache: "no-store" })
          .then((res) => {
            if (!res.ok) return null;
            state.connectedBrokers.add("dweet443");
            updateSyncIndicator();
            return res.json();
          })
          .then((j) => {
            if (!j || j.this !== "succeeded" || !Array.isArray(j.with) || !j.with[0]) return 0;
            const rawP = j.with[0].content && j.with[0].content.p;
            if (!rawP) return 0;
            const bundle = JSON.parse(rawP);
            if (!bundle || bundle.clientId === clientId || !bundle.groups || typeof bundle.groups !== "object") return 0;
            let count = 0;
            for (const gKey of Object.keys(bundle.groups)) {
              const gid = parseInt(gKey, 10);
              const entry = bundle.groups[gKey];
              if (gid >= 1 && gid <= 9 && entry && entry.updatedAt > 0) {
                const applied = applyIncomingEntry(m, slug, gid, entry, false);
                if (applied) {
                  count++;
                  if (IS_DASHBOARD_PAGE || state.view === "dashboard") {
                    const fresh = getEntry(m, slug, gid);
                    if (fresh) {
                      publishEntryToMqttOnly(m, slug, gid, fresh);
                      publishEntryToHttps(m, slug, gid, fresh);
                    }
                  }
                }
              }
            }
            return count;
          })
          .catch(() => 0)
      )
    ).then((counts) => counts.reduce((a, b) => a + b, 0));
  }

  function connectHttpsRelay() {
    disconnectHttpsRelay();
    const topic = ntfyTopic();
    // 1. Immediate catch-up over BOTH independent Port-443 HTTPS relays (ntfy.sh + dweet.cc)
    pollHttpsRelay("12h");
    pollDweetRelay(state.mode);
    // 2. Live SSE stream over standard HTTPS Port 443 (ntfy.sh)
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
        es.onerror = () => {
          // EventSource auto-reconnects; keep https443 active if REST polls succeed
        };
        httpsEventSource = es;
      } catch (_) {}
    }
    // 3. Fast 10s live catch-up poll on Dashboard & Result Stage (45s on score tabs)
    const intervalMs = (IS_DASHBOARD_PAGE || IS_RESULT_PAGE) ? 10000 : 45000;
    httpsPollTimer = setInterval(() => {
      pollHttpsRelay("5m");
      pollDweetRelay(state.mode);
      if (IS_DASHBOARD_PAGE || IS_RESULT_PAGE) {
        const prefix = topicPrefix();
        for (const c of state.mqttClients) {
          if (c && c.connected) {
            try { c.publish(`${prefix}/sync_req`, JSON.stringify({ clientId, ts: Date.now() }), { qos: 0, retain: false }); } catch (_) {}
          }
        }
      }
    }, intervalMs);
  }

  function publishEntryToHttps(modeId, judgeSlug, groupId, entry) {
    const topic = ntfyTopic();
    const body = "RACM303:" + JSON.stringify({
      type: "score",
      clientId,
      mode: modeId,
      judge: judgeSlug,
      groupId,
      entry: compactEntryForRelay(entry)
    });
    return fetch(`${NTFY_BASE}/${topic}`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body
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

  function publishJudgeBundleToDweet(modeId, judgeSlug) {
    const m = state.entries[modeId] || {};
    const j = m[judgeSlug] || {};
    const groups = {};
    let count = 0;
    for (const gKey of Object.keys(j)) {
      const gid = parseInt(gKey, 10);
      const entry = j[gKey];
      if (gid >= 1 && gid <= 9 && entry && entry.updatedAt > 0) {
        groups[String(gid)] = compactEntryForRelay(entry);
        count++;
      }
    }
    if (!count) return Promise.resolve(false);
    const payload = JSON.stringify({
      v: 1,
      clientId,
      mode: modeId,
      judge: judgeSlug,
      ts: Date.now(),
      groups
    });
    return fetch(`${DWEET_BASE}/dweet/for/${dweetThing(modeId, judgeSlug)}`, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "p=" + encodeURIComponent(payload)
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
  }

  let rebroadcastCooldown = 0;
  function rebroadcastLocalEntriesToMqtt(force, alsoHttps) {
    const now = Date.now();
    if (!force && now - rebroadcastCooldown < 4000) return 0;
    rebroadcastCooldown = now;
    const toSend = [];
    const judgeModes = new Set();
    // Only re-publish entries edited by this browser's selected judge (or all if on dashboard)
    for (const modeId of ["hs", "epi"]) {
      const m = state.entries[modeId] || {};
      for (const judgeSlug of Object.keys(m)) {
        if (state.judgeSlug && judgeSlug !== state.judgeSlug && state.view !== "dashboard") continue;
        const j = m[judgeSlug] || {};
        for (const gKey of Object.keys(j)) {
          const entry = j[gKey];
          if (entry && entry.updatedAt > 0) {
            toSend.push({ modeId, judgeSlug, groupId: parseInt(gKey, 10), entry });
            judgeModes.add(`${modeId}|${judgeSlug}`);
          }
        }
      }
    }
    toSend.forEach((item, idx) => {
      publishEntryToMqttOnly(item.modeId, item.judgeSlug, item.groupId, item.entry);
      if (alsoHttps) {
        setTimeout(() => {
          publishEntryToHttps(item.modeId, item.judgeSlug, item.groupId, item.entry);
        }, idx * 240);
      }
    });
    if (alsoHttps) {
      let dIdx = 0;
      for (const jm of judgeModes) {
        const [modeId, judgeSlug] = jm.split("|");
        setTimeout(() => {
          publishJudgeBundleToDweet(modeId, judgeSlug);
        }, dIdx * 200);
        dIdx++;
      }
    }
    return toSend.length;
  }

  function publishEntryToMqttOnly(modeId, judgeSlug, groupId, entry) {
    const topic = `${topicPrefix()}/score/${modeId}/${judgeSlug}/${groupId}`;
    const payload = JSON.stringify({ ...entry, clientId });
    let sentAny = false;
    for (const c of state.mqttClients) {
      if (c && c.connected) {
        try {
          c.publish(topic, payload, { qos: 1, retain: true });
          sentAny = true;
        } catch (_) {}
      }
    }
    if (sentAny) {
      state.lastSyncTime = new Date();
      updateSyncIndicator();
    } else {
      const key = `${modeId}|${judgeSlug}|${groupId}`;
      if (!state.dirtyQueue.includes(key)) state.dirtyQueue.push(key);
    }
    if (bc) {
      try {
        bc.postMessage({ type: "score", clientId, mode: modeId, judge: judgeSlug, groupId, entry });
      } catch (_) {}
    }
    return sentAny;
  }

  function publishEntryToMqtt(modeId, judgeSlug, groupId, entry) {
    publishEntryToMqttOnly(modeId, judgeSlug, groupId, entry);
    publishEntryToHttps(modeId, judgeSlug, groupId, entry);
    publishJudgeBundleToDweet(modeId, judgeSlug);
  }

  function flushDirtyQueue(client) {
    if (!state.dirtyQueue.length) return;
    const items = state.dirtyQueue.splice(0, state.dirtyQueue.length);
    for (const key of items) {
      const [modeId, judgeSlug, gStr] = key.split("|");
      const entry = getEntry(modeId, judgeSlug, parseInt(gStr, 10));
      if (entry && entry.updatedAt > 0) {
        const topic = `${topicPrefix()}/score/${modeId}/${judgeSlug}/${gStr}`;
        try {
          client.publish(topic, JSON.stringify({ ...entry, clientId }), { qos: 1, retain: true });
          state.lastSyncTime = new Date();
        } catch (_) {}
      }
    }
    updateSyncIndicator();
  }

  function publishPresence() {
    if (!state.judgeSlug) return;
    const payload = {
      judge: state.judgeSlug,
      mode: state.mode,
      activeGroup: state.activeGroup,
      ts: Date.now(),
      clientId
    };
    state.presence[state.judgeSlug] = payload;
    const topic = `${topicPrefix()}/presence/${state.judgeSlug}`;
    const raw = JSON.stringify(payload);
    for (const c of state.mqttClients) {
      if (c && c.connected) {
        try {
          c.publish(topic, raw, { qos: 0, retain: false });
        } catch (_) {}
      }
    }
    if (bc) {
      try {
        bc.postMessage({ type: "presence", clientId, judge: state.judgeSlug, payload });
      } catch (_) {}
    }
  }

  function applyIncomingPresence(judgeSlug, payload) {
    if (!judgeSlug || !payload || !payload.ts) return;
    const prev = state.presence[judgeSlug];
    if (!prev || payload.ts > prev.ts) {
      state.presence[judgeSlug] = payload;
      if (state.view === "dashboard") renderDashboardView();
    }
  }

  function applyIncomingEntry(modeId, judgeSlug, groupId, incoming, isLocal) {
    const fac = getFaculty(judgeSlug);
    if (!fac || fac.ownGroups.includes(groupId)) return false; // Strict cross-group guard
    if (!incoming || typeof incoming !== "object") return false;
    const incTs = Number(incoming.updatedAt) || 0;
    const cur = getEntry(modeId, judgeSlug, groupId);
    const curTs = cur ? (Number(cur.updatedAt) || 0) : 0;

    // Allow a confirmed submitted entry to upgrade an unsubmitted draft even with up to 10-min device clock skew!
    const isSubmittedUpgrade = Boolean(incoming.submitted && cur && !cur.submitted && incTs >= curTs - 600000);
    if (!isLocal && incTs <= curTs && !isSubmittedUpgrade) return false;
    // Never overwrite the active group's in-progress local edits while this instructor is actively scoring on this tab
    if (
      !isLocal &&
      state.view === "score" &&
      modeId === state.mode &&
      judgeSlug === state.judgeSlug &&
      groupId === state.activeGroup &&
      cur &&
      curTs > 0 &&
      (Date.now() - curTs < 15000)
    ) {
      return false;
    }

    const target = ensureEntry(modeId, judgeSlug, groupId);
    target.scores = incoming.scores && typeof incoming.scores === "object" ? { ...incoming.scores } : {};
    target.meta = {
      topic: (incoming.meta && incoming.meta.topic) || "",
      core: Array.isArray(incoming.meta && incoming.meta.core) ? [...incoming.meta.core] : [],
      cross: Array.isArray(incoming.meta && incoming.meta.cross) ? [...incoming.meta.cross] : [],
      outline: Array.isArray(incoming.meta && incoming.meta.outline) ? [...incoming.meta.outline] : [],
      actualTime: (incoming.meta && incoming.meta.actualTime) || "",
      aiDeclaration: (incoming.meta && incoming.meta.aiDeclaration) || ""
    };
    target.feedback = {
      good: (incoming.feedback && incoming.feedback.good) || "",
      gap: (incoming.feedback && incoming.feedback.gap) || "",
      next: (incoming.feedback && incoming.feedback.next) || ""
    };
    target.submitted = Boolean(incoming.submitted);
    target.submittedAt = incoming.submittedAt || null;
    target.wasSubmitted = Boolean(incoming.wasSubmitted);
    target.updatedAt = Math.max(incTs || Date.now(), isSubmittedUpgrade ? curTs + 1 : 0);
    saveLocalStore();

    if (!isLocal) {
      state.lastSyncTime = new Date();
      updateSyncIndicator();
      scheduleIncomingRender(modeId, judgeSlug, groupId);
    }
    return true;
  }

  let incomingRenderTimer = null;
  function scheduleIncomingRender(modeId, judgeSlug, groupId) {
    if (state.view === "score") {
      if (modeId === state.mode && judgeSlug === state.judgeSlug) {
        const ae = document.activeElement;
        const isTyping = ae && (ae.tagName === "TEXTAREA" || ae.tagName === "INPUT");
        if (!isTyping && groupId !== state.activeGroup) renderGroupStrip();
        else if (!isTyping) renderScoreView();
        else renderGroupStrip();
      }
      return;
    }
    clearTimeout(incomingRenderTimer);
    incomingRenderTimer = setTimeout(() => {
      incomingRenderTimer = null;
      if (state.view === "dashboard") {
        renderDashboardView();
      } else if (state.view === "reveal" && !state.revealDemo) {
        renderRevealView(false);
      }
    }, 120);
  }

  const publishTimers = {};
  function commitLocalEdit(modeId, judgeSlug, groupId, immediate) {
    const entry = ensureEntry(modeId, judgeSlug, groupId);
    entry.updatedAt = Date.now();
    saveLocalStore();

    const k = `${modeId}|${judgeSlug}|${groupId}`;
    const dk = `${modeId}|${judgeSlug}`;
    clearTimeout(publishTimers[k]);
    clearTimeout(httpsPublishTimers[k]);
    clearTimeout(dweetPublishTimers[dk]);
    if (immediate) {
      publishEntryToMqttOnly(modeId, judgeSlug, groupId, entry);
      publishEntryToHttps(modeId, judgeSlug, groupId, entry);
      publishJudgeBundleToDweet(modeId, judgeSlug);
    } else {
      publishTimers[k] = setTimeout(() => {
        publishEntryToMqttOnly(modeId, judgeSlug, groupId, entry);
      }, 220);
      // Polite 1.2s/1.6s debounce on dual Port-443 HTTPS relays while typing; instant 0ms on Save & Submit!
      httpsPublishTimers[k] = setTimeout(() => {
        publishEntryToHttps(modeId, judgeSlug, groupId, entry);
      }, 1200);
      dweetPublishTimers[dk] = setTimeout(() => {
        publishJudgeBundleToDweet(modeId, judgeSlug);
      }, 1600);
    }
  }

  function encodeScoreCode(payloadObj) {
    const json = JSON.stringify(payloadObj);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "RACM303_SCORE_CODE::" + btoa(bin);
  }

  function decodeScoreCode(token) {
    const b64 = String(token || "").replace(/^RACM303_SCORE_CODE::/, "").replace(/\s+/g, "");
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  function buildFacultyScoreCode(judgeSlug) {
    const fac = getFaculty(judgeSlug);
    const outEntries = { hs: {}, epi: {} };
    let totalGroups = 0;
    let submittedGroups = 0;
    for (const modeId of ["hs", "epi"]) {
      const m = state.entries[modeId] || {};
      const j = m[judgeSlug] || {};
      const grpMap = {};
      for (const gKey of Object.keys(j)) {
        const gid = parseInt(gKey, 10);
        const entry = j[gKey];
        if (gid >= 1 && gid <= 9 && entry && entry.updatedAt > 0) {
          grpMap[String(gid)] = compactEntryForRelay(entry);
          totalGroups++;
          if (entry.submitted) submittedGroups++;
        }
      }
      if (Object.keys(grpMap).length) {
        outEntries[modeId][judgeSlug] = grpMap;
      }
    }
    const token = encodeScoreCode({
      v: 1,
      app: "RACM303_2569_PresentScore",
      sessionType: state.sessionType,
      judge: judgeSlug,
      exportedAt: Date.now(),
      entries: outEntries
    });
    const label = fac ? fac.short : judgeSlug;
    const header = `[RACM303 คะแนน ${label} · รวม ${totalGroups} กลุ่ม (ยืนยันแล้ว ${submittedGroups} กลุ่ม)]`;
    return {
      text: `${header}\n${token}`,
      token,
      totalGroups,
      submittedGroups
    };
  }

  function syncNowWithFeedback(judgeSlug) {
    const toSend = [];
    const judgeModes = new Set();
    for (const modeId of ["hs", "epi"]) {
      const m = state.entries[modeId] || {};
      const j = m[judgeSlug] || {};
      for (const gKey of Object.keys(j)) {
        const entry = j[gKey];
        if (entry && entry.updatedAt > 0) {
          toSend.push({ modeId, judgeSlug, groupId: parseInt(gKey, 10), entry });
          judgeModes.add(`${modeId}|${judgeSlug}`);
        }
      }
    }
    if (!toSend.length) {
      return Promise.resolve({ count: 0, channels: [] });
    }
    let mqttOk = false;
    toSend.forEach((item) => {
      if (publishEntryToMqttOnly(item.modeId, item.judgeSlug, item.groupId, item.entry)) {
        mqttOk = true;
      }
    });
    const ntfyPromises = toSend.map((item, idx) =>
      new Promise((resolve) => {
        setTimeout(() => {
          publishEntryToHttps(item.modeId, item.judgeSlug, item.groupId, item.entry).then(resolve);
        }, idx * 180);
      })
    );
    const dweetPromises = Array.from(judgeModes).map((jm) => {
      const [modeId, slug] = jm.split("|");
      return publishJudgeBundleToDweet(modeId, slug);
    });
    return Promise.all([
      Promise.all(ntfyPromises).then((arr) => arr.some(Boolean)),
      Promise.all(dweetPromises).then((arr) => arr.some(Boolean))
    ]).then(([ntfyOk, dweetOk]) => {
      const channels = [];
      if (dweetOk) channels.push("HTTPS-443(A)");
      if (ntfyOk) channels.push("HTTPS-443(B)");
      if (mqttOk) channels.push("MQTT");
      return { count: toSend.length, channels };
    });
  }

  // ========================================================================
  // UI Helpers & Rendering
  // ========================================================================
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("psToast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-show"), 2600);
  }

  function buildResultPageHref(opts) {
    const o = opts || {};
    const m = o.mode || state.mode;
    const sess = o.session || state.sessionType;
    const params = new URLSearchParams();
    params.set("mode", m);
    if (sess === "test") params.set("session", "test");
    if (o.demo) params.set("demo", "1");
    return `present-result.html?${params.toString()}`;
  }

  function updateUrlState() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("mode", state.mode);
      if (IS_RESULT_PAGE) {
        u.searchParams.delete("view");
        u.searchParams.delete("judge");
        u.searchParams.delete("group");
        if (state.revealDemo) u.searchParams.set("demo", "1");
        else u.searchParams.delete("demo");
      } else if (IS_DASHBOARD_PAGE) {
        if (state.view === "links") u.searchParams.set("view", "links");
        else u.searchParams.delete("view");
        u.searchParams.delete("judge");
        u.searchParams.delete("group");
        u.searchParams.delete("demo");
      } else {
        u.searchParams.set("view", state.view);
        if (state.judgeSlug) u.searchParams.set("judge", state.judgeSlug);
        else u.searchParams.delete("judge");
        if (state.view === "score" && state.judgeSlug) u.searchParams.set("group", String(state.activeGroup));
        else u.searchParams.delete("group");
        u.searchParams.delete("demo");
      }
      if (state.sessionType === "test") u.searchParams.set("session", "test");
      else u.searchParams.delete("session");
      window.history.replaceState({}, "", u.toString());
    } catch (_) {}
  }

  function updateSyncIndicator() {
    const pill = document.getElementById("psSyncPill");
    const stickySync = document.getElementById("psStickySync");
    const n = state.connectedBrokers.size;
    const timeStr = state.lastSyncTime
      ? state.lastSyncTime.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      : "";

    if (pill) {
      pill.classList.toggle("is-online", n > 0);
      pill.classList.toggle("is-offline", n === 0);
      pill.innerHTML = n > 0
        ? `<span class="ps-sync-dot"></span> Real-Time ออนไลน์ (${n} ช่องทาง${timeStr ? " · " + timeStr : ""})`
        : `<span class="ps-sync-dot"></span> บันทึกในเครื่อง (รอเชื่อมเน็ต)`;
    }
    if (stickySync) {
      stickySync.textContent = n > 0
        ? (timeStr ? `🟢 ซิงค์สดแล้ว ${timeStr}` : `🟢 พร้อมซิงค์ Real-Time`)
        : `🟠 บันทึกออฟไลน์ในเครื่องแล้ว`;
    }
  }

  function avatarHtml(fac, sizeClass) {
    if (fac.photo) {
      return `<img class="ps-avatar ${sizeClass || ""}" src="${esc(fac.photo)}" alt="${esc(fac.short)}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><div class="ps-avatar-fallback" style="display:none">${esc(fac.initials)}</div>`;
    }
    return `<div class="ps-avatar-fallback">${esc(fac.initials)}</div>`;
  }

  function renderHeader() {
    const mObj = getModeObj();
    document.body.classList.toggle("mode-hs", state.mode === "hs");
    document.body.classList.toggle("mode-epi", state.mode === "epi");

    const titleEl = document.getElementById("psHeaderTitle");
    const metaEl = document.getElementById("psHeaderMeta");
    if (titleEl) {
      titleEl.textContent = IS_RESULT_PAGE
        ? `🏆 เวทีประกาศผลและสะท้อนคิดการนำเสนอ — ${mObj.title}`
        : IS_DASHBOARD_PAGE
          ? (state.view === "links"
              ? `🔗 ลิงก์ให้คะแนนสำหรับอาจารย์แต่ละท่าน — ${mObj.title} (${mObj.formName})`
              : `📊 ตารางสรุปคะแนน Real-Time ${state.anonymizeDashboard ? "(Anonymized)" : ""} — ${mObj.title} (${mObj.formName})`)
          : `ตารางให้คะแนนนำเสนอ ${mObj.title} (${mObj.formName})`;
    }
    if (metaEl) {
      metaEl.textContent = IS_RESULT_PAGE
        ? `${mObj.subtitle}`
        : `${mObj.subtitle} · ${mObj.weights}`;
    }

    document.querySelectorAll(".ps-mode-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
    });
    document.querySelectorAll(".ps-view-tab[data-view]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.view === state.view);
    });

    const sessParam = state.sessionType === "test" ? "&session=test" : "";
    const openResTab = document.getElementById("psOpenResultPageTab");
    if (openResTab) openResTab.href = buildResultPageHref();
    const openResLink = document.getElementById("psOpenResultPageLink");
    if (openResLink) openResLink.href = buildResultPageHref();
    const openDashLink = document.getElementById("psOpenDashPageLink");
    if (openDashLink) openDashLink.href = `present-dashboard.html?mode=${state.mode}${sessParam}`;
    const backScoreLink = document.getElementById("psBackToScoringLink");
    if (backScoreLink) backScoreLink.href = `present-score.html?mode=${state.mode}${sessParam}`;

    const sessBtn = document.getElementById("psSessionChip");
    if (sessBtn) {
      sessBtn.classList.toggle("is-test", state.sessionType === "test");
      sessBtn.textContent = state.sessionType === "test"
        ? "🧪 โหมดซ้อมทดสอบ (สลับเป็นห้องจริง)"
        : "🔴 ห้องประเมินจริง (Live)";
    }
  }

  function renderAll() {
    renderHeader();
    updateUrlState();
    const scoreSec = document.getElementById("viewScore");
    const dashSec = document.getElementById("viewDashboard");
    const revSec = document.getElementById("viewReveal");
    const rubSec = document.getElementById("viewRubric");
    const linksSec = document.getElementById("viewLinks");
    const stickyBar = document.getElementById("psStickyBar");

    if (scoreSec) scoreSec.hidden = state.view !== "score";
    if (dashSec) dashSec.hidden = state.view !== "dashboard";
    if (revSec) revSec.hidden = state.view !== "reveal";
    if (rubSec) rubSec.hidden = state.view !== "rubric";
    if (linksSec) linksSec.hidden = state.view !== "links";
    if (stickyBar) stickyBar.hidden = !(state.view === "score" && state.judgeSlug);

    if (state.view === "score" && scoreSec) renderScoreView();
    if (state.view === "dashboard" && dashSec) renderDashboardView();
    if (state.view === "reveal" && revSec) renderRevealView();
    if (state.view === "rubric" && rubSec) renderRubricView();
    if (state.view === "links" && linksSec) renderLinksView();
  }

  // ========================================================================
  // VIEW 1: PER-FACULTY SCORING SHEET
  // ========================================================================
  function formatThaiTime(isoOrMs) {
    if (!isoOrMs) return "";
    try {
      return new Date(isoOrMs).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch (_) {
      return "";
    }
  }

  function renderGroupStrip() {
    const container = document.getElementById("psGroupStrip");
    if (!container) return;
    const fac = getFaculty(state.judgeSlug);
    const orderedGroups = getOrderedGroups(state.mode);

    container.innerHTML = orderedGroups.map((g) => {
      const isOwn = fac ? fac.ownGroups.includes(g.id) : false;
      const isActive = state.activeGroup === g.id;
      const slot = state.mode === "hs" ? g.hsTime : g.epiTime;
      const slotLabel = getGroupSlotLabel(g, state.mode);
      const topicAttr = getDefaultTopic(g, state.mode);
      let badgeHtml = `<span class="ps-gp-score">ยังไม่กรอก</span>`;
      let pillStateCls = "";
      if (isOwn) {
        badgeHtml = `<span class="ps-gp-score is-own">งดประเมิน</span>`;
      } else if (fac) {
        const st = computeEntryStats(state.mode, getEntry(state.mode, fac.slug, g.id));
        if (st.submitted) {
          pillStateCls = "is-submitted";
          badgeHtml = `<span class="ps-gp-score is-submitted">${fmtNum(st.total)} ✓ Save แล้ว</span>`;
        } else if (st.isComplete) {
          pillStateCls = "is-draft-ready";
          badgeHtml = `<span class="ps-gp-score is-draft-ready">${fmtNum(st.total)} · รอ Save/Submit</span>`;
        } else if (st.total !== null) {
          badgeHtml = `<span class="ps-gp-score is-partial">${fmtNum(st.total)} (${st.filledCount}/${st.allCount})</span>`;
        } else if (st.hasFeedback) {
          badgeHtml = `<span class="ps-gp-score is-partial">✎ พิมพ์สด</span>`;
        }
      }
      return `
        <button type="button" class="ps-group-pill ${isActive ? "is-active" : ""} ${isOwn ? "is-own" : ""} ${pillStateCls}" data-group-id="${g.id}" ${topicAttr ? `title="${esc(topicAttr)}"` : ""}>
          <div class="ps-gp-top">
            <span class="ps-gp-num">${esc(slotLabel)}</span>
            ${badgeHtml}
          </div>
          <div class="ps-gp-name">${esc(g.short)}</div>
          <div class="ps-gp-time">${esc(slot)}</div>
        </button>
      `;
    }).join("");

    container.querySelectorAll(".ps-group-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTimer();
        state.activeGroup = parseInt(btn.dataset.groupId, 10);
        updateUrlState();
        publishPresence();
        renderScoreView();
      });
    });
  }

  function parseScoreValue(rawStr, maxVal) {
    if (rawStr === null || rawStr === undefined) return null;
    const normalized = String(rawStr)
      .trim()
      .replace(/[๐-๙]/g, (d) => String("๐๑๒๓๔๕๖๗๘๙".indexOf(d)))
      .replace(/,/g, ".");
    if (!normalized) return null;
    let num = parseFloat(normalized);
    if (Number.isNaN(num)) return null;
    if (num < 0) num = 0;
    if (typeof maxVal === "number" && num > maxVal) num = maxVal;
    return num;
  }

  function syncVisibleFormIntoEntry(modeId, entry) {
    if (!entry) return;
    const mObj = getModeObj(modeId);
    if (!entry.scores || typeof entry.scores !== "object") entry.scores = {};
    if (!entry.feedback || typeof entry.feedback !== "object") entry.feedback = { good: "", gap: "", next: "" };
    document.querySelectorAll("[data-score-input]").forEach((inp) => {
      const code = inp.dataset.scoreInput;
      const crit = mObj.criteria.find((c) => c.code === code);
      const parsed = parseScoreValue(inp.value, crit ? crit.max : 100);
      if (parsed !== null) {
        entry.scores[code] = parsed;
      }
    });
    [["psFbGood", "good"], ["psFbGap", "gap"], ["psFbNext", "next"]].forEach(([id, key]) => {
      const ta = document.getElementById(id);
      if (ta && typeof ta.value === "string") {
        entry.feedback[key] = ta.value;
      }
    });
  }

  function submitCurrentGroup(fac, g) {
    const entry = ensureEntry(state.mode, fac.slug, g.id);
    // Guarantee everything visible in the form inputs & textareas is captured into entry before validating!
    syncVisibleFormIntoEntry(state.mode, entry);
    const st = computeEntryStats(state.mode, entry);
    if (!st.isComplete) {
      const firstCode = st.missingCodes[0];
      const firstCard = firstCode ? document.querySelector(`[data-crit-card="${firstCode}"]`) : null;
      if (firstCard) {
        firstCard.scrollIntoView({ behavior: "smooth", block: "center" });
        firstCard.classList.add("is-missing-flash");
        setTimeout(() => firstCard.classList.remove("is-missing-flash"), 2200);
      }
      showToast(`⚠️ ยังกรอกคะแนนไม่ครบ (${st.filledCount}/${st.allCount} หัวข้อ — ขาด ${st.missingCodes.join(", ")}) กรุณากรอกให้ครบก่อนกด Save / Submit`);
      return;
    }
    entry.submitted = true;
    entry.wasSubmitted = true;
    entry.submittedAt = new Date().toISOString();
    commitLocalEdit(state.mode, fac.slug, g.id, true);
    renderScoreView();
    showToast(`✅ Save & Submit คะแนน ${getGroupSlotLabel(g)} (${g.short}) เรียบร้อยแล้ว! คะแนนถูกนำไปรวมผลทันที (หากต้องการแก้ กด ✏️ Edit ได้ทุกเมื่อ)`);
  }

  function unlockCurrentGroupForEdit(fac, g) {
    const entry = ensureEntry(state.mode, fac.slug, g.id);
    entry.submitted = false;
    commitLocalEdit(state.mode, fac.slug, g.id, true);
    renderScoreView();
    showToast(`✏️ เปิดโหมดแก้ไขคะแนน ${getGroupSlotLabel(g)} (${g.short}) แล้ว — ปรับแก้เสร็จกรุณากด Save & Submit ใหม่เพื่อรวมคะแนนครับ`);
  }

  function renderStickyBar() {
    const fac = getFaculty(state.judgeSlug);
    const bar = document.getElementById("psStickyBar");
    if (!fac || state.view !== "score") {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const mObj = getModeObj();
    const orderedGroups = getOrderedGroups(state.mode);
    const g = GROUPS.find((x) => x.id === state.activeGroup) || orderedGroups[0];
    const isOwn = fac.ownGroups.includes(g.id);

    const metricsEl = document.getElementById("psStickyMetrics");
    const nextBtn = document.getElementById("psNextGroupBtn");

    if (isOwn) {
      metricsEl.innerHTML = `<span class="ps-metric-chip">${esc(getGroupSlotLong(g))} (${esc(g.short)}) — <strong>งดประเมิน (อาจารย์ประจำกลุ่ม)</strong></span>`;
    } else {
      const entry = getEntry(state.mode, fac.slug, g.id);
      const st = computeEntryStats(state.mode, entry);
      const lvClass = st.level ? `lv-${st.level.lv}` : "lv-0";
      const lvLabel = st.level ? `ระดับ ${st.level.lv} (${st.level.en})` : "ยังไม่กรอกคะแนน";
      const subBadge = st.submitted
        ? `<button type="button" class="ps-btn is-sm" id="psStickyEditBtn" style="background:#dcfce7;border-color:#22c55e;color:#14532d;font-weight:700">✅ Save แล้ว · ✏️ แก้ไข (Edit)</button>`
        : `<button type="button" class="ps-btn is-sm" id="psStickySubmitBtn" style="background:${st.isComplete ? "#16a34a" : "#f59e0b"};border-color:${st.isComplete ? "#15803d" : "#d97706"};color:#ffffff;font-weight:700">${st.isComplete ? (st.wasSubmitted ? "✅ Save & Submit ใหม่" : "✅ Save & Submit กลุ่มนี้") : `⏳ กรอกแล้ว ${st.filledCount}/${st.allCount} (Save/Submit)`}</button>`;
      metricsEl.innerHTML = `
        <span class="ps-metric-chip">${esc(getGroupSlotLabel(g))} ${esc(g.short)}</span>
        <span class="ps-metric-chip">ส่วน 1: <strong>${st.partCount[1] ? fmtNum(st.partSum[1]) : "—"}/${mObj.partMax[1]}</strong></span>
        <span class="ps-metric-chip">ส่วน 2: <strong>${st.partCount[2] ? fmtNum(st.partSum[2]) : "—"}/${mObj.partMax[2]}</strong></span>
        <span class="ps-metric-chip">ส่วน 3: <strong>${st.partCount[3] ? fmtNum(st.partSum[3]) : "—"}/${mObj.partMax[3]}</strong></span>
        <span class="ps-total-big">${st.total !== null ? fmtNum(st.total) : "—"}<small style="font-size:13px;color:#94a3b8">/100</small></span>
        <span class="ps-level-pill ${lvClass}">${esc(lvLabel)}</span>
        ${subBadge}
      `;
      const stickySub = document.getElementById("psStickySubmitBtn");
      if (stickySub) stickySub.addEventListener("click", () => submitCurrentGroup(fac, g));
      const stickyEdit = document.getElementById("psStickyEditBtn");
      if (stickyEdit) stickyEdit.addEventListener("click", () => unlockCurrentGroupForEdit(fac, g));
    }

    // Find next non-own group in presentation order
    const curIdx = Math.max(0, orderedGroups.findIndex((x) => x.id === g.id));
    let nextG = null;
    for (let offset = 1; offset <= orderedGroups.length; offset++) {
      const cand = orderedGroups[(curIdx + offset) % orderedGroups.length];
      if (!fac.ownGroups.includes(cand.id)) {
        nextG = cand;
        break;
      }
    }
    if (nextG) {
      nextBtn.textContent = `กลุ่มถัดไป: ${getGroupSlotLabel(nextG)} (${nextG.short}) →`;
      nextBtn.onclick = () => {
        stopTimer();
        state.activeGroup = nextG.id;
        updateUrlState();
        publishPresence();
        renderScoreView();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
    updateSyncIndicator();
  }

  function renderScoreView() {
    const container = document.getElementById("viewScore");
    const fac = getFaculty(state.judgeSlug);
    const mObj = getModeObj();

    // If no judge selected yet, show clean Faculty Selector Grid!
    if (!fac) {
      container.innerHTML = `
        <div class="ps-card">
          <div class="ps-card-head">
            <h2 class="ps-card-title">👨‍🏫 เลือกชื่ออาจารย์ผู้ประเมิน เพื่อเข้าสู่หน้าลงคะแนน (${esc(mObj.formName)})</h2>
          </div>
          <p style="margin:0 0 14px;color:var(--ink-muted);font-size:14px;">
            เลือกชื่อของท่านด้านล่าง หรือเปิดผ่านลิงก์เฉพาะตัวของอาจารย์แต่ละท่าน — ระบบจะล็อกกลุ่มที่ท่านเป็นที่ปรึกษาให้อัตโนมัติตามหลักการประเมินข้ามกลุ่ม
          </p>
          <div class="ps-links-grid">
            ${FACULTY.map((f) => {
              const exp = 9 - f.ownGroups.length;
              let subCount = 0;
              let draftCount = 0;
              for (const g of GROUPS) {
                if (f.ownGroups.includes(g.id)) continue;
                const st = computeEntryStats(state.mode, getEntry(state.mode, f.slug, g.id));
                if (st.submitted) subCount++;
                else if (st.isDraft) draftCount++;
              }
              return `
                <div class="ps-fac-link-card" style="cursor:pointer" data-pick-judge="${f.slug}">
                  <div class="ps-fac-card-top">
                    ${avatarHtml(f)}
                    <div style="min-width:0;flex:1">
                      <div class="ps-judge-name" style="font-size:15px">${esc(f.full)}</div>
                      <div class="ps-judge-sub">
                        <span class="${f.ownGroups.length ? "ps-own-badge" : "ps-all-badge"}">${esc(f.ownLabel)}</span>
                        <span>ส่งแล้ว ${subCount}/${exp} กลุ่ม${draftCount ? ` (รอ Submit ${draftCount})` : ""}</span>
                      </div>
                    </div>
                  </div>
                  <button type="button" class="ps-btn is-primary" style="width:100%">เข้าลงคะแนนในชื่อ ${esc(f.short)} →</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
      container.querySelectorAll("[data-pick-judge]").forEach((el) => {
        el.addEventListener("click", () => {
          state.judgeSlug = el.dataset.pickJudge;
          localStorage.setItem("racm303_ps_last_judge", state.judgeSlug);
          ensureValidActiveGroup();
          publishPresence();
          renderAll();
          setTimeout(() => rebroadcastLocalEntriesToMqtt(true, true), 400);
        });
      });
      return;
    }

    const orderedGroups = getOrderedGroups(state.mode);
    const g = GROUPS.find((x) => x.id === state.activeGroup) || orderedGroups[0];
    const isOwn = fac.ownGroups.includes(g.id);
    const entry = isOwn ? null : ensureEntry(state.mode, fac.slug, g.id);
    const stats = isOwn ? null : computeEntryStats(state.mode, entry);
    const expectedN = 9 - fac.ownGroups.length;
    let mySubmittedCount = 0;
    let myDraftCount = 0;
    for (const grp of GROUPS) {
      if (fac.ownGroups.includes(grp.id)) continue;
      const gst = computeEntryStats(state.mode, getEntry(state.mode, fac.slug, grp.id));
      if (gst.submitted) mySubmittedCount++;
      else if (gst.isDraft) myDraftCount++;
    }
    const defaultTopic = getDefaultTopic(g, state.mode);
    const slotLong = getGroupSlotLong(g, state.mode);

    // Build Judge Bar + 9-Group Strip + Form Body
    let bodyHtml = `
      <div class="ps-judge-bar">
        <div class="ps-judge-profile">
          ${avatarHtml(fac)}
          <div>
            <div class="ps-judge-name">${esc(fac.full)}</div>
            <div class="ps-judge-sub">
              ${fac.ownGroups.length
                ? `<span class="ps-own-badge">⚠️ ประเมินข้ามกลุ่ม: งดประเมิน${esc(fac.ownLabel)}</span>`
                : `<span class="ps-all-badge">✓ ประเมินได้ครบทั้ง 9 กลุ่มพื้นที่</span>`}
              <span>ส่งคะแนนแล้ว: <strong id="psMyProgressText">${mySubmittedCount} / ${expectedN} กลุ่ม${myDraftCount ? ` (+${myDraftCount} รอ Submit)` : ""}</strong></span>
            </div>
          </div>
        </div>
        <div class="ps-judge-actions">
          <button type="button" class="ps-btn is-sm" id="psForceSyncBtn" style="background:#ecfdf5;border-color:#10b981;color:#065f46;font-weight:700" title="ส่งคะแนนทั้งหมดที่กรอกไว้ขึ้นระบบซ้ำผ่าน HTTPS 443 (2 ช่องทาง) + MQTT">🔄 ซิงค์คะแนนตอนนี้</button>
          <button type="button" class="ps-btn is-sm" id="psCopyScoreCodeBtn" style="background:#eff6ff;border-color:#3b82f6;color:#1d4ed8;font-weight:700" title="คัดลอกรหัสคะแนนทั้งหมดส่งในแชทให้ประธาน (ใช้ได้ 100% แม้ Wi-Fi บล็อกเน็ต)">📋 คัดลอกรหัสส่งให้ประธาน</button>
          <button type="button" class="ps-btn is-sm" id="psChangeJudgeBtn">← เปลี่ยนชื่ออาจารย์</button>
          <button type="button" class="ps-btn is-sm" id="psToggleCompactBtn">
            ${state.compactRubric ? "📖 ขยายคำอธิบายเกณฑ์เต็ม" : "📋 ย่อเกณฑ์แบบกะทัดรัด"}
          </button>
          <button type="button" class="ps-btn is-soft is-sm" id="psCopyMyLinkBtn">🔗 คัดลอกลิงก์ส่วนตัว</button>
        </div>
      </div>

      <div class="ps-group-strip" id="psGroupStrip"></div>
    `;

    if (isOwn) {
      bodyHtml += `
        <div class="ps-own-lockout">
          <h3>🔒 ${esc(slotLong)}: ${esc(g.short)} — ${esc(g.area)} (กลุ่มที่ท่านเป็นที่ปรึกษา)</h3>
          ${defaultTopic ? `<p style="margin:0 0 10px;font-weight:600;color:#7f1d1d">📌 หัวข้อนำเสนอ: ${esc(defaultTopic)}</p>` : ""}
          <p>
            ตามหลักการประเมินข้ามกลุ่มพื้นที่ของรายวิชา RACM 303: <strong>อาจารย์ประจำกลุ่มไม่ได้ประเมินกลุ่มของตนเอง</strong>
            เพื่อความเป็นกลางและเปิดมุมมองแลกเปลี่ยนเรียนรู้ข้ามพื้นที่ กรุณาเลือกประเมินกลุ่มพื้นที่อื่นอีก 8 กลุ่มด้านบนครับ
          </p>
          <button type="button" class="ps-btn is-primary" id="psJumpOtherGroupBtn">ไปกลุ่มถัดไปที่ต้องประเมิน →</button>
        </div>
      `;
    } else {
      const slot = state.mode === "hs" ? g.hsTime : g.epiTime;
      const meta = entry.meta || {};
      const fb = entry.feedback || {};
      const isSubmitted = Boolean(entry.submitted);
      const subTimeStr = formatThaiTime(entry.submittedAt || entry.updatedAt);

      if (isSubmitted) {
        bodyHtml += `
          <div class="ps-submit-banner is-submitted">
            <div class="ps-submit-banner-info">
              <div class="ps-submit-banner-title">✅ บันทึกและส่งคะแนน${esc(slotLong)} (${esc(g.short)}) เรียบร้อยแล้ว (Saved & Submitted)</div>
              <div class="ps-submit-banner-sub">
                บันทึกเมื่อ ${esc(subTimeStr || "เมื่อสักครู่")} · คะแนนรวม <strong>${fmtNum(stats.total)} / 100</strong>${stats.level ? ` (ระดับ ${stats.level.lv} ${stats.level.en})` : ""} · <strong>นับรวมในคะแนนผลลัพธ์แล้ว</strong> · ฟอร์มถูกล็อก หากต้องการปรับแก้กรุณากดปุ่ม Edit ด้านขวาแล้ว Save ใหม่
              </div>
            </div>
            <div class="ps-submit-actions">
              <button type="button" class="ps-btn is-edit-cta" data-edit-group>✏️ แก้ไขคะแนน (Edit)</button>
            </div>
          </div>
        `;
      }

      bodyHtml += `<div class="ps-form-body ${isSubmitted ? "is-locked-submitted" : ""}" id="psFormBody" ${isSubmitted ? "inert" : ""}>`;

      bodyHtml += `
        <div class="ps-card">
          <div class="ps-card-head">
            <h2 class="ps-card-title">🏥 ${esc(slotLong)}: ${esc(g.short)} <span style="font-size:13px;font-weight:500;color:var(--ink-muted)">(${esc(g.area)} · ${g.students} คน · เวลา ${esc(slot)} น. · อ.ประจำกลุ่ม: ${esc(g.advisors)})</span></h2>
            <button type="button" class="ps-btn is-danger is-sm" id="psClearGroupBtn">ล้างคะแนนกลุ่มนี้</button>
          </div>
          ${defaultTopic ? `<div class="ps-topic-banner" style="margin-bottom:0">📌 <strong>หัวข้อนำเสนอ:</strong> ${esc(defaultTopic)}</div>` : ""}
        </div>
      `;

      // Criteria grouped by Part 1, 2, 3
      for (const partNo of [1, 2, 3]) {
        const partCrits = mObj.criteria.filter((c) => c.part === partNo);
        bodyHtml += `
          <div class="ps-part-banner part-${partNo}">
            <span>${esc(mObj.partTitles[partNo])}</span>
            <span class="ps-part-subscore" id="psPartSub_${partNo}">${stats.partCount[partNo] ? fmtNum(stats.partSum[partNo]) : "—"} / ${mObj.partMax[partNo]} คะแนน</span>
          </div>
        `;
        for (const c of partCrits) {
          const curVal = entry.scores[c.code];
          const hasVal = typeof curVal === "number" && !Number.isNaN(curVal);
          bodyHtml += `
            <div class="ps-crit-card ${hasVal ? "has-score" : ""}" data-crit-card="${c.code}">
              <div class="ps-crit-top">
                <div class="ps-crit-info">
                  <h3 class="ps-crit-title">${esc(c.title)}</h3>
                  <p class="ps-crit-sub">${esc(c.subtitle)}</p>
                </div>
                <div class="ps-crit-score-box">
                  <button type="button" class="ps-step-half-btn" data-step-score="${c.code}" data-delta="-0.5" title="ลด 0.5 คะแนน">−0.5</button>
                  <input type="number" class="ps-score-input" data-score-input="${c.code}" min="0" max="${c.max}" step="0.5" value="${hasVal ? curVal : ""}" placeholder="—" aria-label="คะแนนข้อ ${c.code}">
                  <button type="button" class="ps-step-half-btn" data-step-score="${c.code}" data-delta="0.5" title="เพิ่ม 0.5 คะแนน">+0.5</button>
                  <span class="ps-score-max">/ ${c.max}</span>
                </div>
              </div>
              <div class="ps-bands-grid">
                ${c.bands.map((b, bIdx) => {
                  const lv = bIdx + 1;
                  const lvInfo = LEVEL_NAMES[bIdx];
                  const prevMax = bIdx === 0 ? 0 : c.bands[bIdx - 1].range[1];
                  const isSel = hasVal && curVal > prevMax && curVal <= b.range[1];
                  const chips = [];
                  for (let v = prevMax + 0.5; v <= b.range[1] + 0.001; v += 0.5) {
                    const n = Math.round(v * 2) / 2;
                    const isHalf = !Number.isInteger(n);
                    chips.push(`<button type="button" class="ps-score-chip ${isHalf ? "is-half" : ""} ${hasVal && Math.abs(curVal - n) < 0.001 ? "is-picked" : ""}" data-pick-score="${c.code}" data-val="${n}">${n}</button>`);
                  }
                  const rangeLabel = b.range[0] === b.range[1] ? `${b.range[0]} คะแนน` : `${b.range[0]}–${b.range[1]} คะแนน`;
                  return `
                    <div class="ps-band-card lv-${lv} ${isSel ? "is-selected" : ""}">
                      <div class="ps-band-head">
                        <span>ระดับ ${lv} ${esc(lvInfo.th)}</span>
                        <span>${rangeLabel}</span>
                      </div>
                      <div class="ps-band-desc ${state.compactRubric ? "is-compact" : ""}">${esc(b.desc)}</div>
                      <div class="ps-score-chips">${chips.join("")}</div>
                    </div>
                  `;
                }).join("")}
              </div>
              <div class="ps-zero-row">
                <button type="button" class="ps-zero-btn ${hasVal && curVal === 0 ? "is-picked" : ""}" data-pick-score="${c.code}" data-val="0">
                  ให้ 0 คะแนน (กรณีไม่ปรากฏองค์ประกอบในหัวข้อนี้เลย)
                </button>
                <span style="font-size:12px;color:var(--ink-soft)">แตะเลือกคะแนนเต็มหรือ .5 ได้ทันที (หรือกด −0.5 / +0.5 / พิมพ์เองด้านขวาบน)</span>
              </div>
            </div>
          `;
        }
      }

      // Overall Feedback Section
      bodyHtml += `
        <div class="ps-part-banner part-fb">
          <span>ข้อเสนอแนะเชิงสร้างสรรค์ภาพรวมสำหรับ${esc(slotLong)} (${esc(g.short)}) — Overall Feedback</span>
          <span class="ps-part-subscore">ส่งเข้าแท็บรวม & เวทีประกาศผลอัตโนมัติ</span>
        </div>
        <div class="ps-card">
          <div class="ps-fb-grid">
            <div class="ps-field">
              <label style="color:#166534">✅ สิ่งที่ทำได้ดี (What went well?)</label>
              <textarea class="ps-textarea" id="psFbGood" placeholder="จุดแข็งที่โดดเด่นของกลุ่มนี้...">${esc(fb.good || "")}</textarea>
            </div>
            <div class="ps-field">
              <label style="color:#92400E">⚠️ สิ่งที่อาจยังทำได้ไม่ดีมากนัก (What didn't go so well?)</label>
              <textarea class="ps-textarea" id="psFbGap" placeholder="จุดที่ยังมีข้อจำกัดหรือควรระวัง...">${esc(fb.gap || "")}</textarea>
            </div>
            <div class="ps-field">
              <label style="color:#1E40AF">🚀 สิ่งที่สามารถพัฒนาต่อยอดได้ (What could be improved?)</label>
              <textarea class="ps-textarea" id="psFbNext" placeholder="ข้อเสนอแนะเพื่อต่อยอดในพื้นที่หรือการเรียนครั้งถัดไป...">${esc(fb.next || "")}</textarea>
            </div>
          </div>
        </div>
      </div>

      ${isSubmitted ? `
        <div class="ps-submit-banner is-submitted" id="psBottomSubmitCard">
          <div class="ps-submit-banner-info">
            <div class="ps-submit-banner-title">✅ บันทึกและส่งคะแนน${esc(slotLong)} (${esc(g.short)}) เรียบร้อยแล้ว (Saved & Submitted)</div>
            <div class="ps-submit-banner-sub">
              บันทึกเมื่อ ${esc(subTimeStr || "เมื่อสักครู่")} · คะแนนรวม <strong>${fmtNum(stats.total)} / 100</strong> · นับรวมในคะแนนผลลัพธ์แล้ว หากต้องการแก้ไขต้องกดปุ่ม Edit แล้วกด Save ใหม่ครับ
            </div>
          </div>
          <div class="ps-submit-actions">
            <button type="button" class="ps-btn is-edit-cta" data-edit-group>✏️ แก้ไขคะแนน (Edit)</button>
            <button type="button" class="ps-btn is-primary" data-next-group-shortcut>ไปกลุ่มถัดไป →</button>
          </div>
        </div>
      ` : `
        <div class="ps-submit-banner is-draft" id="psBottomSubmitCard">
          <div class="ps-submit-banner-info">
            <div class="ps-submit-banner-title" id="psBottomSubmitTitle">
              ${stats.isComplete
                ? `🟢 กรอกคะแนนครบทั้ง ${stats.allCount} หัวข้อแล้ว (${fmtNum(stats.total)} / 100) — กรุณากด Save & Submit เพื่อรวมคะแนน`
                : `⏳ สถานะ: กำลังกรอกสด (ยังไม่นับรวมคะแนนผลลัพธ์) · กรอกแล้ว ${stats.filledCount} / ${stats.allCount} หัวข้อ`}
            </div>
            <div class="ps-submit-banner-sub" id="psBottomSubmitSub">
              ${stats.isComplete
                ? `${entry.wasSubmitted ? "กำลังแก้ไขคะแนนที่เคย Save ไว้ · " : ""}คะแนนจะถูกนำไปรวมในตารางสรุปและเวทีประกาศผลเมื่อท่านกด Save & Submit ด้านขวา (และสามารถกลับมากด ✏️ Edit แล้ว Save ใหม่ได้)`
                : `ยังขาดคะแนนหัวข้อ: ${esc(stats.missingCodes.join(", "))} · แดชบอร์ดจะเห็นสถานะกำลังพิมพ์สด แต่จะยังไม่นับมารวมคะแนนจนกว่าจะกด Save & Submit`}
            </div>
          </div>
          <div class="ps-submit-actions">
            <button type="button" class="ps-btn is-submit-cta" data-submit-group>
              ${entry.wasSubmitted ? "✅ บันทึกและส่งคะแนนใหม่ (Save & Re-Submit)" : "✅ บันทึกและส่งคะแนนกลุ่มนี้ (Save & Submit)"}
            </button>
          </div>
        </div>
      `}
      `;
    }

    container.innerHTML = bodyHtml;
    renderGroupStrip();
    renderStickyBar();
    bindScoreEvents(fac, g, isOwn);
  }

  function bindScoreEvents(fac, g, isOwn) {
    const forceSyncBtn = document.getElementById("psForceSyncBtn");
    if (forceSyncBtn) {
      forceSyncBtn.addEventListener("click", () => {
        if (!isOwn) {
          const curE = ensureEntry(state.mode, fac.slug, g.id);
          if (!curE.submitted) syncVisibleFormIntoEntry(state.mode, curE);
          saveLocalStore();
        }
        forceSyncBtn.disabled = true;
        forceSyncBtn.textContent = "⏳ กำลังซิงค์...";
        syncNowWithFeedback(fac.slug).then((res) => {
          forceSyncBtn.disabled = false;
          forceSyncBtn.textContent = "🔄 ซิงค์คะแนนตอนนี้";
          if (!res.count) {
            showToast("ยังไม่มีคะแนนที่บันทึกไว้ในเครื่องนี้ครับ");
          } else if (res.channels.length) {
            showToast(`✅ ซิงค์สำเร็จ ${res.count} กลุ่ม (ผ่าน ${res.channels.join(" + ")})`);
          } else {
            showToast("⚠️ Wi-Fi บล็อกการส่งอัตโนมัติ — กดปุ่ม \"📋 คัดลอกรหัสส่งให้ประธาน\" ข้างๆ ส่งในแชทแทนได้ทันที!");
          }
        });
        pollHttpsRelay("12h");
        pollDweetRelay(state.mode);
      });
    }

    const copyCodeBtn = document.getElementById("psCopyScoreCodeBtn");
    if (copyCodeBtn) {
      copyCodeBtn.addEventListener("click", () => {
        if (!isOwn) {
          const curE = ensureEntry(state.mode, fac.slug, g.id);
          if (!curE.submitted) syncVisibleFormIntoEntry(state.mode, curE);
          saveLocalStore();
        }
        const pack = buildFacultyScoreCode(fac.slug);
        if (!pack.totalGroups) {
          showToast("ยังไม่มีคะแนนที่กรอกไว้ในเครื่องนี้ครับ");
          return;
        }
        const okMsg = `✅ คัดลอกรหัสคะแนนของ ${fac.short} (${pack.totalGroups} กลุ่ม · ยืนยัน ${pack.submittedGroups}) แล้ว! นำไปวางส่งในแชทให้ประธานได้เลย`;
        const openCodeFallback = () => {
          const modal = document.getElementById("psCodeModal");
          const ta = document.getElementById("psCodeOutput");
          if (modal && ta) {
            ta.value = pack.text;
            modal.hidden = false;
            ta.focus();
            ta.select();
          } else {
            fallbackCopy(pack.text, okMsg);
          }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(pack.text)
            .then(() => showToast(okMsg))
            .catch(() => openCodeFallback());
        } else {
          openCodeFallback();
        }
      });
    }

    const chBtn = document.getElementById("psChangeJudgeBtn");
    if (chBtn) {
      chBtn.addEventListener("click", () => {
        state.judgeSlug = "";
        renderAll();
      });
    }

    const compactBtn = document.getElementById("psToggleCompactBtn");
    if (compactBtn) {
      compactBtn.addEventListener("click", () => {
        state.compactRubric = !state.compactRubric;
        renderScoreView();
      });
    }

    const copyLinkBtn = document.getElementById("psCopyMyLinkBtn");
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener("click", () => {
        const sessParam = state.sessionType === "test" ? "&session=test" : "";
        const link = `${PROD_BASE_URL}?mode=${state.mode}&judge=${fac.slug}&group=${g.id}${sessParam}`;
        copyText(link, `คัดลอกลิงก์ของ ${fac.short} (กลุ่ม ${g.id} ${g.short}) แล้ว!`);
      });
    }

    if (isOwn) {
      const jumpBtn = document.getElementById("psJumpOtherGroupBtn");
      if (jumpBtn) {
        jumpBtn.addEventListener("click", () => {
          ensureValidActiveGroup();
          publishPresence();
          renderScoreView();
        });
      }
      return;
    }

    const getCurEntry = () => ensureEntry(state.mode, fac.slug, g.id);
    const mObj = getModeObj();

    // Submit & Edit buttons
    document.querySelectorAll("[data-submit-group]").forEach((btn) => {
      btn.addEventListener("click", () => submitCurrentGroup(fac, g));
    });
    document.querySelectorAll("[data-edit-group]").forEach((btn) => {
      btn.addEventListener("click", () => unlockCurrentGroupForEdit(fac, g));
    });
    document.querySelectorAll("[data-next-group-shortcut]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextBtn = document.getElementById("psNextGroupBtn");
        if (nextBtn) nextBtn.click();
      });
    });

    // Score chips (integers & .5)
    document.querySelectorAll("[data-pick-score]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = getCurEntry();
        if (entry.submitted) return;
        const code = btn.dataset.pickScore;
        const val = parseFloat(btn.dataset.val);
        if (Number.isNaN(val)) return;
        entry.scores[code] = val;
        commitLocalEdit(state.mode, fac.slug, g.id);
        refreshScoreDomWithoutScroll(fac, g, entry);
      });
    });

    // ±0.5 stepper buttons
    document.querySelectorAll("[data-step-score]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const entry = getCurEntry();
        if (entry.submitted) return;
        const code = btn.dataset.stepScore;
        const delta = parseFloat(btn.dataset.delta);
        const crit = mObj.criteria.find((c) => c.code === code);
        const maxVal = crit ? crit.max : 100;
        const cur = typeof entry.scores[code] === "number" && !Number.isNaN(entry.scores[code]) ? entry.scores[code] : 0;
        let next = Math.round((cur + delta) * 2) / 2;
        if (next < 0) next = 0;
        if (next > maxVal) next = maxVal;
        entry.scores[code] = next;
        commitLocalEdit(state.mode, fac.slug, g.id);
        refreshScoreDomWithoutScroll(fac, g, entry);
      });
    });

    // Direct numeric inputs (listen to both input & change for iOS/Safari/desktop reliability)
    document.querySelectorAll("[data-score-input]").forEach((inp) => {
      const handleNumericInput = () => {
        const entry = getCurEntry();
        if (entry.submitted) return;
        const code = inp.dataset.scoreInput;
        const crit = mObj.criteria.find((c) => c.code === code);
        const raw = inp.value.trim();
        if (raw === "") {
          delete entry.scores[code];
        } else {
          const num = parseScoreValue(raw, crit ? crit.max : 100);
          if (num === null) return;
          if (crit && parseFloat(raw) > crit.max) {
            inp.value = String(num);
          }
          entry.scores[code] = num;
        }
        commitLocalEdit(state.mode, fac.slug, g.id);
        refreshScoreDomWithoutScroll(fac, g, entry, code);
      };
      inp.addEventListener("input", handleNumericInput);
      inp.addEventListener("change", handleNumericInput);
    });

    // Metadata inputs
    const topicEl = document.getElementById("psMetaTopic");
    if (topicEl) {
      topicEl.addEventListener("input", () => {
        const entry = getCurEntry();
        if (entry.submitted) return;
        entry.meta.topic = topicEl.value;
        commitLocalEdit(state.mode, fac.slug, g.id);
      });
    }
    const timeEl = document.getElementById("psMetaTime");
    if (timeEl) {
      timeEl.addEventListener("input", () => {
        const entry = getCurEntry();
        if (entry.submitted) return;
        entry.meta.actualTime = timeEl.value;
        commitLocalEdit(state.mode, fac.slug, g.id);
      });
    }

    // AI Declaration chips
    document.querySelectorAll("[data-ai-opt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const entry = getCurEntry();
        if (entry.submitted) return;
        const val = chip.dataset.aiOpt;
        entry.meta.aiDeclaration = entry.meta.aiDeclaration === val ? "" : val;
        commitLocalEdit(state.mode, fac.slug, g.id);
        renderScoreView();
      });
    });

    // Checklists (Core/Cross or Outline 8)
    document.querySelectorAll("[data-chk-group]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const entry = getCurEntry();
        if (entry.submitted) return;
        const grp = chip.dataset.chkGroup;
        const val = chip.dataset.chkVal;
        if (!Array.isArray(entry.meta[grp])) entry.meta[grp] = [];
        const idx = entry.meta[grp].indexOf(val);
        if (idx >= 0) entry.meta[grp].splice(idx, 1);
        else entry.meta[grp].push(val);
        commitLocalEdit(state.mode, fac.slug, g.id);
        renderScoreView();
      });
    });

    // Feedback textareas
    [["psFbGood", "good"], ["psFbGap", "gap"], ["psFbNext", "next"]].forEach(([id, key]) => {
      const ta = document.getElementById(id);
      if (ta) {
        const handleFb = () => {
          const entry = getCurEntry();
          if (entry.submitted) return;
          entry.feedback[key] = ta.value;
          commitLocalEdit(state.mode, fac.slug, g.id);
        };
        ta.addEventListener("input", handleFb);
        ta.addEventListener("change", handleFb);
      }
    });

    // Clear group button
    const clearBtn = document.getElementById("psClearGroupBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        const entry = getCurEntry();
        if (!confirm(`ต้องการล้างคะแนนและบันทึกของกลุ่มที่ ${g.id} (${g.short}) ในชื่อ ${fac.short} ใช่หรือไม่?`)) return;
        entry.scores = {};
        entry.meta = { topic: "", core: [], cross: [], outline: [], actualTime: "", aiDeclaration: "" };
        entry.feedback = { good: "", gap: "", next: "" };
        entry.submitted = false;
        entry.submittedAt = null;
        commitLocalEdit(state.mode, fac.slug, g.id, true);
        renderScoreView();
        showToast(`ล้างข้อมูลกลุ่มที่ ${g.id} เรียบร้อยแล้ว`);
      });
    }

    // Inline Timer buttons
    const toggleTimerBtn = document.getElementById("psTimerToggleBtn");
    const resetTimerBtn = document.getElementById("psTimerResetBtn");
    const stampTimerBtn = document.getElementById("psTimerStampBtn");
    if (toggleTimerBtn) {
      toggleTimerBtn.addEventListener("click", () => {
        if (state.timerRunning) stopTimer();
        else startTimer();
        toggleTimerBtn.textContent = state.timerRunning ? "⏸ หยุด" : "▶ จับเวลา";
      });
    }
    if (resetTimerBtn) {
      resetTimerBtn.addEventListener("click", () => {
        stopTimer();
        state.timerElapsedSec = 0;
        updateTimerDisplay();
        if (toggleTimerBtn) toggleTimerBtn.textContent = "▶ จับเวลา";
      });
    }
    if (stampTimerBtn) {
      stampTimerBtn.addEventListener("click", () => {
        const entry = getCurEntry();
        const txt = formatTimer(state.timerElapsedSec);
        entry.meta.actualTime = txt;
        if (timeEl) timeEl.value = txt;
        commitLocalEdit(state.mode, fac.slug, g.id);
        showToast(`บันทึกเวลานำเสนอ ${txt} นาทีแล้ว`);
      });
    }
    updateTimerDisplay();
  }

  function refreshScoreDomWithoutScroll(fac, g, entry, skipInputCode) {
    const mObj = getModeObj();
    const st = computeEntryStats(state.mode, entry);

    for (const partNo of [1, 2, 3]) {
      const el = document.getElementById(`psPartSub_${partNo}`);
      if (el) el.textContent = `${st.partCount[partNo] ? fmtNum(st.partSum[partNo]) : "—"} / ${mObj.partMax[partNo]} คะแนน`;
    }

    const progEl = document.getElementById("psMyProgressText");
    if (progEl) {
      const exp = 9 - fac.ownGroups.length;
      let subCnt = 0;
      let draftCnt = 0;
      for (const grp of GROUPS) {
        if (fac.ownGroups.includes(grp.id)) continue;
        const gst = computeEntryStats(state.mode, getEntry(state.mode, fac.slug, grp.id));
        if (gst.submitted) subCnt++;
        else if (gst.isDraft) draftCnt++;
      }
      progEl.textContent = `${subCnt} / ${exp} กลุ่ม${draftCnt ? ` (+${draftCnt} รอ Submit)` : ""}`;
    }

    const subTitleEl = document.getElementById("psBottomSubmitTitle");
    if (subTitleEl) {
      subTitleEl.textContent = st.isComplete
        ? `🟢 กรอกคะแนนครบทั้ง ${st.allCount} หัวข้อแล้ว (${fmtNum(st.total)} / 100) — กรุณากด Save & Submit เพื่อรวมคะแนน`
        : `⏳ สถานะ: กำลังกรอกสด (ยังไม่นับรวมคะแนนผลลัพธ์) · กรอกแล้ว ${st.filledCount} / ${st.allCount} หัวข้อ`;
    }
    const subSubEl = document.getElementById("psBottomSubmitSub");
    if (subSubEl) {
      subSubEl.textContent = st.isComplete
        ? `${entry.wasSubmitted ? "กำลังแก้ไขคะแนนที่เคย Save ไว้ · " : ""}คะแนนจะถูกนำไปรวมในตารางสรุปและเวทีประกาศผลเมื่อท่านกด Save & Submit ด้านขวา (และสามารถกลับมากด ✏️ Edit แล้ว Save ใหม่ได้)`
        : `ยังขาดคะแนนหัวข้อ: ${st.missingCodes.join(", ")} · แดชบอร์ดจะเห็นสถานะกำลังพิมพ์สด แต่จะยังไม่นับมารวมคะแนนจนกว่าจะกด Save & Submit`;
    }

    for (const c of mObj.criteria) {
      const val = entry.scores[c.code];
      const hasVal = typeof val === "number" && !Number.isNaN(val);
      const card = document.querySelector(`[data-crit-card="${c.code}"]`);
      if (!card) continue;
      card.classList.toggle("has-score", hasVal);

      if (c.code !== skipInputCode) {
        const inp = card.querySelector(`[data-score-input="${c.code}"]`);
        if (inp) inp.value = hasVal ? String(val) : "";
      }

      card.querySelectorAll(`[data-pick-score="${c.code}"]`).forEach((btn) => {
        const bv = parseFloat(btn.dataset.val);
        btn.classList.toggle("is-picked", hasVal && Math.abs(val - bv) < 0.001);
      });

      const bandEls = card.querySelectorAll(".ps-band-card");
      c.bands.forEach((b, idx) => {
        if (bandEls[idx]) {
          const prevMax = idx === 0 ? 0 : c.bands[idx - 1].range[1];
          bandEls[idx].classList.toggle("is-selected", hasVal && val > prevMax && val <= b.range[1]);
        }
      });
    }

    renderGroupStrip();
    renderStickyBar();
  }

  // Timer helpers
  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function updateTimerDisplay() {
    const el = document.getElementById("psTimerDisplay");
    if (!el) return;
    const mObj = getModeObj();
    el.textContent = formatTimer(state.timerElapsedSec);
    el.classList.toggle("is-warn", state.timerElapsedSec >= mObj.warnMin * 60 && state.timerElapsedSec <= mObj.presentLimitMin * 60);
    el.classList.toggle("is-over", state.timerElapsedSec > mObj.presentLimitMin * 60);
  }

  function startTimer() {
    if (state.timerRunning) return;
    state.timerRunning = true;
    state.timerStartMs = Date.now() - state.timerElapsedSec * 1000;
    state.timerInterval = setInterval(() => {
      state.timerElapsedSec = Math.floor((Date.now() - state.timerStartMs) / 1000);
      updateTimerDisplay();
    }, 300);
  }

  function stopTimer() {
    state.timerRunning = false;
    if (state.timerInterval) {
      clearInterval(state.timerInterval);
      state.timerInterval = null;
    }
  }

  // ========================================================================
  // VIEW 2: LIVE REAL-TIME AGGREGATED DASHBOARD
  // ========================================================================
  function isJudgeOnline(slug) {
    const p = state.presence[slug];
    return Boolean(p && Date.now() - p.ts < 65000);
  }

  function renderDashboardView() {
    const container = document.getElementById("viewDashboard");
    if (!container) return;
    const mObj = getModeObj();
    const agg = aggregateDashboard(state.mode);
    const onlineJudges = FACULTY.filter((f) => isJudgeOnline(f.slug));
    const isAnon = Boolean(state.anonymizeDashboard);
    const judgeCols = isAnon ? ANON_FACULTY_LIST : FACULTY;
    const judgeDispName = (f) => (isAnon ? (ANON_JUDGE_LABELS[f.slug] || "กรรมการ") : f.short);
    const fbJudgeDisp = (item) => (isAnon ? (ANON_JUDGE_LABELS[item.slug] || "กรรมการ") : item.judge);

    const completedJudges = judgeCols.filter((f) => agg.judgeStats[f.slug].submitted >= agg.judgeStats[f.slug].expected);
    const incompleteJudges = judgeCols.filter((f) => agg.judgeStats[f.slug].submitted < agg.judgeStats[f.slug].expected);

    const critCols = mObj.criteria;
    const p1Crits = critCols.filter((c) => c.part === 1);
    const p2Crits = critCols.filter((c) => c.part === 2);
    const p3Crits = critCols.filter((c) => c.part === 3);

    container.innerHTML = `
      <div class="ps-kpi-grid">
        <div class="ps-kpi">
          <div class="ps-kpi-label">ใบคะแนนที่ยืนยัน Submit แล้ว</div>
          <div class="ps-kpi-val" style="color:#15803d">${agg.totalSubmitted} <small style="font-size:15px;color:var(--ink-soft)">/ ${agg.totalExpectedSubmissions}</small></div>
          <div class="ps-kpi-sub">กำลังกรอกสด (รอ Submit): <strong>${agg.totalDrafts} ใบ</strong> · ซิงค์ Live</div>
        </div>
        <div class="ps-kpi">
          <div class="ps-kpi-label">กรรมการที่ Submit ครบทุกกลุ่ม</div>
          <div class="ps-kpi-val">${completedJudges.length} <small style="font-size:15px;color:var(--ink-soft)">/ ${FACULTY.length} ท่าน</small></div>
          <div class="ps-kpi-sub">ยังส่งไม่ครบ <strong>${incompleteJudges.length} ท่าน</strong> · ออนไลน์ ${onlineJudges.length} ท่าน</div>
        </div>
        <div class="ps-kpi">
          <div class="ps-kpi-label">กลุ่มที่มีคะแนน Save/Submit แล้ว</div>
          <div class="ps-kpi-val">${agg.gradedGroupsCount} / 9</div>
          <div class="ps-kpi-sub">นับรวมเฉพาะใบที่กด Save/Submit เท่านั้น</div>
        </div>
        <div class="ps-kpi">
          <div class="ps-kpi-label">คะแนนเฉลี่ยทั้ง 9 กลุ่ม</div>
          <div class="ps-kpi-val">${agg.classMean !== null ? fmtNum(agg.classMean, 2) : "—"}</div>
          <div class="ps-kpi-sub">${isAnon ? "🔒 โหมดปกปิดชื่อกรรมการ (Anonymized)" : `เต็ม 100 คะแนน (${esc(mObj.formName)})`}</div>
        </div>
      </div>

      <div class="ps-card">
        <div class="ps-card-head">
          <h2 class="ps-card-title">📊 ส่วน ก. สรุปคะแนนเฉลี่ยรายกลุ่มพื้นที่ — ${esc(mObj.title)} (${esc(mObj.formName)})</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap" class="ps-no-print">
            <button type="button" class="ps-btn is-sm ${isAnon ? "is-primary" : ""}" id="psToggleAnonDashBtn" title="สลับโหมดปกปิดชื่ออาจารย์/คณะกรรมการ">
              ${isAnon ? "🔒 ปกปิดชื่อกรรมการอยู่ (Anonymized)" : "🔓 แสดงชื่อกรรมการอยู่ (กดเพื่อปกปิด)"}
            </button>
            <button type="button" class="ps-btn is-sm" id="psOpenRevealFromDashBtn" style="background:#fef08a;color:#713f12;border-color:#eab308;font-weight:700">🏆 เปิดเวทีประกาศผลจริง (Live) ↗</button>
            <button type="button" class="ps-btn is-primary is-sm" id="psExportCsvBtn">📥 ดาวน์โหลด Excel (.csv)</button>
            <button type="button" class="ps-btn is-soft is-sm" id="psCopyTsvBtn">📋 คัดลอกวาง Google Sheets</button>
            <button type="button" class="ps-btn is-sm" id="psPullSyncNowBtn" style="background:#ecfdf5;border-color:#10b981;color:#065f46;font-weight:700" title="ดึงคะแนนล่าสุดจากช่องทาง HTTPS 443 (ntfy + dweet) และ MQTT ทันที">🔄 ดึงคะแนนล่าสุด</button>
            <button type="button" class="ps-btn is-sm" id="psPasteCodeBtn" style="background:#eff6ff;border-color:#3b82f6;color:#1d4ed8;font-weight:700" title="วางรหัสคะแนนที่อาจารย์คัดลอกส่งมาใน LINE/แชท เพื่อรวมเข้าตารางและขึ้นจอประกาศผลทันที">📥 วางรหัสคะแนนอาจารย์</button>
            <button type="button" class="ps-btn is-sm" id="psExportJsonBtn">💾 สำรอง JSON</button>
            <button type="button" class="ps-btn is-sm" id="psImportJsonBtn">📂 นำเข้า/รวม JSON</button>
            <a class="ps-btn is-sm" href="${GSHEET_URLS[state.mode]}" target="_blank" rel="noopener">📗 เปิด Google Sheet สำรอง ↗</a>
            <button type="button" class="ps-btn is-sm" onclick="window.print()">🖨️ พิมพ์ / PDF</button>
          </div>
        </div>
        <p style="margin:0 0 10px;font-size:12.5px;color:var(--ink-muted)">
          ✅ <strong>เกณฑ์การรวมคะแนน:</strong> ตารางสรุปเฉลี่ย อันดับ และหน้าเวทีประกาศผล (Result) นับรวมเฉพาะใบคะแนนที่กด <strong>Save &amp; Submit</strong> ยืนยันแล้วเท่านั้น (สถานะ <span style="color:#b45309;font-weight:700">✎ กำลังพิมพ์สด</span> จะเห็นเรียลไทม์ในส่วน ข. แต่ยังไม่ถูกนำมารวมคะแนน)
        </p>

        <div class="ps-table-wrap">
          <table class="ps-table">
            <thead>
              <tr>
                <th>${state.mode === "hs" ? "ลำดับ" : "กลุ่ม"}</th>
                <th class="is-left">พื้นที่ภาคสนาม${state.mode === "hs" ? " & หัวข้อนำเสนอ" : ""}</th>
                <th>N<br><small>(✓ Save แล้ว)</small></th>
                ${p1Crits.map((c) => `<th>${esc(c.short)}<br><small>(/${c.max})</small></th>`).join("")}
                <th style="background:#ecfdf5">รวมส่วน 1<br><small>(/${mObj.partMax[1]})</small></th>
                ${p2Crits.map((c) => `<th style="background:#ecfeff">${esc(c.short)}<br><small>(/${c.max})</small></th>`).join("")}
                ${p3Crits.map((c) => `<th>${esc(c.short)}<br><small>(/${c.max})</small></th>`).join("")}
                <th style="background:#fff7ed">รวมส่วน 3<br><small>(/${mObj.partMax[3]})</small></th>
                <th style="background:#e0e7ff">เฉลี่ยรวม<br><small>(/100)</small></th>
                <th>SD</th>
                <th>Min–Max</th>
                <th>ระดับภาพรวม</th>
                <th>อันดับ</th>
              </tr>
            </thead>
            <tbody>
              ${agg.groupRows.map((r) => {
                const lvBadge = r.level
                  ? `<span class="ps-level-pill lv-${r.level.lv}">ระดับ ${r.level.lv} (${r.level.en})</span>`
                  : `<span style="color:var(--ink-soft)">—</span>`;
                const barW = r.mean !== null ? Math.min(100, Math.max(0, r.mean)) : 0;
                const ord = getDisplayOrder(r.group, state.mode);
                const defTopic = getDefaultTopic(r.group, state.mode);
                return `
                  <tr>
                    <td><strong>${ord}</strong></td>
                    <td class="is-left" ${defTopic ? `title="${esc(defTopic)}"` : ""}>
                      <strong>${esc(r.group.short)}</strong>
                      ${!isAnon ? `<br><small style="color:var(--ink-soft)">${esc(r.group.advisors)}</small>` : ""}
                      ${defTopic ? `<br><small style="color:var(--accent);display:inline-block;max-width:240px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(defTopic)}</small>` : ""}
                    </td>
                    <td>
                      <strong style="color:${r.n > 0 ? "#15803d" : "var(--ink-soft)"}">${r.n}</strong>
                      ${r.draftCount > 0 ? `<br><small style="color:#b45309">✎${r.draftCount} รอ Save</small>` : ""}
                    </td>
                    ${p1Crits.map((c) => `<td>${fmtNum(r.critAvg[c.code], 2)}</td>`).join("")}
                    <td style="font-weight:700;background:#f0fdf4">${fmtNum(r.partAvg[1], 2)}</td>
                    ${p2Crits.map((c) => `<td style="font-weight:700;background:#ecfeff">${fmtNum(r.critAvg[c.code], 2)}</td>`).join("")}
                    ${p3Crits.map((c) => `<td>${fmtNum(r.critAvg[c.code], 2)}</td>`).join("")}
                    <td style="font-weight:700;background:#fff7ed">${fmtNum(r.partAvg[3], 2)}</td>
                    <td class="is-total-col">
                      ${r.mean !== null ? fmtNum(r.mean, 2) : "—"}
                      ${r.mean !== null ? `<div class="ps-bar-track"><div class="ps-bar-fill" style="width:${barW}%"></div></div>` : ""}
                    </td>
                    <td>${fmtNum(r.sd, 2)}</td>
                    <td>${r.min !== null ? `${fmtNum(r.min)}–${fmtNum(r.max)}` : "—"}</td>
                    <td>${lvBadge}</td>
                    <td><strong>${r.rank !== null ? "#" + r.rank : "—"}</strong></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" class="is-left">ค่าเฉลี่ยภาพรวมทั้ง 9 กลุ่ม</td>
                <td>${fmtNum(calcMean(agg.groupRows.map((r) => r.n)), 1)}</td>
                ${p1Crits.map((c) => `<td>${fmtNum(calcMean(agg.groupRows.map((r) => r.critAvg[c.code]).filter((v) => v !== null)), 2)}</td>`).join("")}
                <td>${fmtNum(calcMean(agg.groupRows.map((r) => r.partAvg[1]).filter((v) => v !== null)), 2)}</td>
                ${p2Crits.map((c) => `<td>${fmtNum(calcMean(agg.groupRows.map((r) => r.critAvg[c.code]).filter((v) => v !== null)), 2)}</td>`).join("")}
                ${p3Crits.map((c) => `<td>${fmtNum(calcMean(agg.groupRows.map((r) => r.critAvg[c.code]).filter((v) => v !== null)), 2)}</td>`).join("")}
                <td>${fmtNum(calcMean(agg.groupRows.map((r) => r.partAvg[3]).filter((v) => v !== null)), 2)}</td>
                <td>${fmtNum(agg.classMean, 2)}</td>
                <td colspan="4">${agg.classMean !== null ? `ระดับ ${getOverallLevel(agg.classMean).lv} (${getOverallLevel(agg.classMean).en})` : "รอคะแนนจากกรรมการ"}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="ps-card">
        <div class="ps-card-head">
          <h2 class="ps-card-title">⚖️ ส่วน ข. ตารางคะแนนรวมแยกรายกรรมการ & สถานะการ Submit ${isAnon ? "(Anonymized · เต็ม 100)" : "(Cross-Evaluator Matrix · เต็ม 100)"}</h2>
          <span style="font-size:12.5px;color:var(--ink-muted)">
            <strong style="color:#15803d">✓ เขียว</strong> = Submit แล้ว · <strong style="color:#b45309">✎ เหลือง</strong> = กำลังพิมพ์สด (Live · ยังไม่ Submit) · 🟢 = ออนไลน์อยู่
          </span>
        </div>

        <div class="ps-sub-tracker" id="psSubTracker">
          <div class="ps-sub-tracker-row">
            <span class="ps-sub-tracker-label">✅ Submit ครบแล้ว (${completedJudges.length}/${FACULTY.length}):</span>
            ${completedJudges.length
              ? completedJudges.map((f) => `<span class="ps-sub-chip is-complete">${isJudgeOnline(f.slug) ? '<span class="ps-online-dot"></span>' : ""}✓ ${esc(judgeDispName(f))}</span>`).join("")
              : `<span style="font-size:12.5px;color:var(--ink-soft)">ยังไม่มีท่านที่ Submit ครบทุกกลุ่ม</span>`}
          </div>
          <div class="ps-sub-tracker-row">
            <span class="ps-sub-tracker-label">⏳ ยัง Submit ไม่ครบ (${incompleteJudges.length}/${FACULTY.length}):</span>
            ${incompleteJudges.length
              ? incompleteJudges.map((f) => {
                  const st = agg.judgeStats[f.slug];
                  const isLive = isJudgeOnline(f.slug);
                  const cls = st.drafting > 0 ? "is-typing" : "is-incomplete";
                  const progressTxt = isAnon
                    ? `ส่ง ${st.submitted} กลุ่ม${st.drafting ? ` · ✎ กำลังกรอก ${st.drafting}` : ""}`
                    : `ส่ง ${st.submitted}/${st.expected}${st.drafting ? ` · ✎ กำลังกรอก ${st.drafting}` : ""}`;
                  return `<span class="ps-sub-chip ${cls}">${isLive ? '<span class="ps-online-dot"></span>' : ""}${esc(judgeDispName(f))} (${esc(progressTxt)})</span>`;
                }).join("")
              : `<span class="ps-sub-chip is-complete">🎉 คณะกรรมการทุกท่าน Submit ครบทุกกลุ่มแล้ว!</span>`}
          </div>
        </div>

        <div class="ps-table-wrap">
          <table class="ps-table">
            <thead>
              <tr>
                <th>${state.mode === "hs" ? "ลำดับ" : "กลุ่ม"}</th>
                <th class="is-left">พื้นที่</th>
                ${judgeCols.map((f) => `
                  <th ${isAnon ? "" : `title="${esc(f.full)}"`}>
                    ${isJudgeOnline(f.slug) ? '<span class="ps-online-dot"></span>' : ""}${esc(judgeDispName(f))}
                  </th>
                `).join("")}
                <th style="background:#e0e7ff">เฉลี่ย</th>
              </tr>
            </thead>
            <tbody>
              ${agg.groupRows.map((r) => `
                <tr>
                  <td><strong>${getDisplayOrder(r.group, state.mode)}</strong></td>
                  <td class="is-left"><strong>${esc(r.group.short)}</strong></td>
                  ${judgeCols.map((f) => {
                    const cell = r.byJudge[f.slug];
                    if (cell.own) return isAnon ? `<td style="color:#cbd5e1">—</td>` : `<td class="is-own-cell">งดประเมิน</td>`;
                    if (cell.submitted) {
                      const tStr = formatThaiTime(cell.submittedAt);
                      return `<td class="is-cell-submitted" title="ยืนยัน Submit แล้ว${tStr ? " เมื่อ " + tStr : ""}">${fmtNum(cell.total)} ✓</td>`;
                    }
                    if (cell.total !== null) {
                      return `<td class="is-cell-draft" title="กำลังกรอกสด (Live · ${cell.filled} ข้อ) ยังไม่ได้กด Submit">${fmtNum(cell.total)} ✎</td>`;
                    }
                    if (cell.hasFeedback) {
                      return `<td class="is-cell-draft" title="กำลังพิมพ์ข้อเสนอแนะสด (ยังไม่ได้กรอกคะแนน / ยังไม่ Submit)">✎ พิมพ์สด</td>`;
                    }
                    return `<td style="color:#cbd5e1">—</td>`;
                  }).join("")}
                  <td class="is-total-col">${r.mean !== null ? fmtNum(r.mean, 2) : "—"}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" class="is-left">สถานะ Submit (กลุ่ม)</td>
                ${judgeCols.map((f) => {
                  const st = agg.judgeStats[f.slug];
                  const doneAll = st.submitted >= st.expected;
                  const lbl = isAnon
                    ? `✓${st.submitted}${st.drafting ? ` <small style="color:#b45309">(+${st.drafting}✎)</small>` : ""}`
                    : `✓${st.submitted}/${st.expected}${st.drafting ? ` <small style="color:#b45309">(+${st.drafting}✎)</small>` : ""}`;
                  return `<td style="color:${doneAll ? "#15803d" : "#92400e"};font-weight:700">${lbl}</td>`;
                }).join("")}
                <td>✓${agg.totalSubmitted} ใบ${agg.totalDrafts ? ` (+${agg.totalDrafts}✎)` : ""}</td>
              </tr>
              <tr>
                <td colspan="2" class="is-left">ค่าเฉลี่ยที่แต่ละท่านให้</td>
                ${judgeCols.map((f) => `<td>${fmtNum(calcMean(agg.judgeStats[f.slug].totals), 1)}</td>`).join("")}
                <td>${fmtNum(agg.classMean, 2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="ps-card">
        <div class="ps-card-head">
          <h2 class="ps-card-title">💬 ส่วน ค. รวมข้อเสนอแนะเชิงสร้างสรรค์รายกลุ่ม ${isAnon ? "(Anonymized · Live Sync)" : "(Compiled Overall Feedback · Live Sync)"}</h2>
          <select class="ps-select" id="psFbFilterSelect">
            <option value="0" ${state.feedbackFilterGroup === 0 ? "selected" : ""}>แสดงครบทั้ง 9 กลุ่ม</option>
            ${getOrderedGroups(state.mode).map((g) => `<option value="${g.id}" ${state.feedbackFilterGroup === g.id ? "selected" : ""}>เฉพาะ${esc(getGroupSlotLong(g))}: ${esc(g.short)}</option>`).join("")}
          </select>
        </div>
        ${agg.groupRows
          .filter((r) => state.feedbackFilterGroup === 0 || r.group.id === state.feedbackFilterGroup)
          .map((r) => {
            const hasAny = r.feedbackList.good.length || r.feedbackList.gap.length || r.feedbackList.next.length;
            const defTopic = getDefaultTopic(r.group, state.mode);
            const draftBadge = (x) => (!x.submitted ? `<span class="ps-live-draft-pill">✎ กำลังพิมพ์สด · รอ Submit</span>` : "");
            return `
              <div class="ps-fb-comp-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <div>
                    <strong>${esc(getGroupSlotLong(r.group))}: ${esc(r.group.short)} (${esc(r.group.area)})</strong>
                    <span style="font-size:12.5px;color:var(--ink-soft);margin-left:8px">คะแนนเฉลี่ย: ${r.mean !== null ? fmtNum(r.mean, 2) + "/100" : "ยังไม่ประเมิน"}</span>
                    ${defTopic ? `<div style="font-size:12.5px;color:var(--accent);margin-top:2px">📌 ${esc(defTopic)}</div>` : ""}
                  </div>
                  ${hasAny ? `<button type="button" class="ps-btn is-sm ps-no-print" data-copy-fb="${r.group.id}">📋 คัดลอกข้อเสนอแนะกลุ่มนี้</button>` : ""}
                </div>
                ${hasAny ? `
                  <div class="ps-fb-comp-grid">
                    <div class="ps-fb-col is-good">
                      <h4>✅ สิ่งที่ทำได้ดี (What went well?)</h4>
                      ${r.feedbackList.good.length ? r.feedbackList.good.map((x) => `<div class="ps-fb-item">• <strong>${esc(fbJudgeDisp(x))}:</strong> ${esc(x.text)}${draftBadge(x)}</div>`).join("") : '<div style="color:var(--ink-soft)">—</div>'}
                    </div>
                    <div class="ps-fb-col is-gap">
                      <h4>⚠️ สิ่งที่อาจยังทำได้ไม่ดีมากนัก (What didn't go so well?)</h4>
                      ${r.feedbackList.gap.length ? r.feedbackList.gap.map((x) => `<div class="ps-fb-item">• <strong>${esc(fbJudgeDisp(x))}:</strong> ${esc(x.text)}${draftBadge(x)}</div>`).join("") : '<div style="color:var(--ink-soft)">—</div>'}
                    </div>
                    <div class="ps-fb-col is-next">
                      <h4>🚀 สิ่งที่สามารถพัฒนาต่อยอดได้ (What could be improved?)</h4>
                      ${r.feedbackList.next.length ? r.feedbackList.next.map((x) => `<div class="ps-fb-item">• <strong>${esc(fbJudgeDisp(x))}:</strong> ${esc(x.text)}${draftBadge(x)}</div>`).join("") : '<div style="color:var(--ink-soft)">—</div>'}
                    </div>
                  </div>
                ` : `<p style="margin:6px 0 0;font-size:13px;color:var(--ink-soft)">ยังไม่มีข้อเสนอแนะจากกรรมการ</p>`}
              </div>
            `;
          }).join("")}
      </div>
    `;

    // Bind Dashboard actions
    const toggleAnonBtn = document.getElementById("psToggleAnonDashBtn");
    if (toggleAnonBtn) {
      toggleAnonBtn.addEventListener("click", () => {
        state.anonymizeDashboard = !state.anonymizeDashboard;
        renderHeader();
        renderDashboardView();
        showToast(state.anonymizeDashboard ? "🔒 เปิดโหมดปกปิดชื่อกรรมการ (Anonymized) แล้ว" : "🔓 แสดงชื่อกรรมการจริงบนหน้าตารางแล้ว");
      });
    }
    const openRevBtn = document.getElementById("psOpenRevealFromDashBtn");
    if (openRevBtn) {
      openRevBtn.addEventListener("click", () => {
        window.open(buildResultPageHref(), "_blank", "noopener");
      });
    }
    document.getElementById("psExportCsvBtn").addEventListener("click", () => exportDashboardCsv(state.mode));
    document.getElementById("psCopyTsvBtn").addEventListener("click", () => copyDashboardTsv(state.mode));
    const pullBtn = document.getElementById("psPullSyncNowBtn");
    if (pullBtn) {
      pullBtn.addEventListener("click", () => {
        pullBtn.disabled = true;
        pullBtn.textContent = "⏳ กำลังดึง...";
        const prefix = topicPrefix();
        for (const c of state.mqttClients) {
          if (c && c.connected) {
            try { c.publish(`${prefix}/sync_req`, JSON.stringify({ clientId, ts: Date.now() }), { qos: 0, retain: false }); } catch (_) {}
          }
        }
        Promise.all([pollHttpsRelay("12h"), pollDweetRelay(state.mode)]).then(([, dweetCount]) => {
          // Also mirror all local Dashboard entries onto dweet.cc + MQTT so present-result.html matches 100%
          rebroadcastLocalEntriesToMqtt(true, true);
          pullBtn.disabled = false;
          pullBtn.textContent = "🔄 ดึงคะแนนล่าสุด";
          renderDashboardView();
          showToast(dweetCount > 0 ? `✅ ดึงข้อมูลใหม่เพิ่ม ${dweetCount} รายการ และซิงค์ขึ้นเวทีประกาศผลแล้ว!` : "🔄 อัปเดตจากทุกช่องทางและซิงค์ขึ้นเวทีประกาศผลแล้ว");
        });
      });
    }
    const pasteCodeBtn = document.getElementById("psPasteCodeBtn");
    if (pasteCodeBtn) {
      pasteCodeBtn.addEventListener("click", () => {
        openImportModal();
        const ta = document.getElementById("psImportTextarea");
        if (ta) setTimeout(() => ta.focus(), 50);
      });
    }
    document.getElementById("psExportJsonBtn").addEventListener("click", exportJsonBackup);
    document.getElementById("psImportJsonBtn").addEventListener("click", openImportModal);

    const fbSel = document.getElementById("psFbFilterSelect");
    if (fbSel) {
      fbSel.addEventListener("change", () => {
        state.feedbackFilterGroup = parseInt(fbSel.value, 10) || 0;
        renderDashboardView();
      });
    }

    container.querySelectorAll("[data-copy-fb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = parseInt(btn.dataset.copyFb, 10);
        const row = agg.groupRows.find((r) => r.group.id === gid);
        if (!row) return;
        const defTopic = getDefaultTopic(row.group, state.mode);
        const lines = [
          `ข้อเสนอแนะการนำเสนอ ${mObj.title} (${mObj.formName}) — ${getGroupSlotLong(row.group)}: ${row.group.short} (${row.group.area})`,
          ...(defTopic ? [`หัวข้อ: ${defTopic}`] : []),
          "",
          "✅ สิ่งที่ทำได้ดี (What went well?):",
          ...(row.feedbackList.good.length ? row.feedbackList.good.map((x) => `- ${x.text}`) : ["-"]),
          "",
          "⚠️ สิ่งที่อาจยังทำได้ไม่ดีมากนัก (What didn't go so well?):",
          ...(row.feedbackList.gap.length ? row.feedbackList.gap.map((x) => `- ${x.text}`) : ["-"]),
          "",
          "🚀 สิ่งที่สามารถพัฒนาต่อยอดได้ (What could be improved?):",
          ...(row.feedbackList.next.length ? row.feedbackList.next.map((x) => `- ${x.text}`) : ["-"])
        ];
        copyText(lines.join("\n"), `คัดลอกข้อเสนอแนะ ${row.group.short} แล้ว!`);
      });
    });
  }

  // ========================================================================
  // VIEW 2.5: DEDICATED RESULT & AWARD REVEAL STAGE
  // Slide-by-Slide: Intro -> 4–9 (1 group/slide + Feedback) -> Finalists
  // -> Rank 3 (Score -> Name+Feedback) -> Rank 2 (Score -> Name+Feedback)
  // -> Rank 1 (Score -> Name+Feedback) -> Grand Finale Podium
  // ========================================================================
  const DEMO_FB_TEMPLATES = {
    hs: {
      good: [
        "นำเสนอกรณีศึกษาจากพื้นที่จริงได้มีชีวิตชีวา เชื่อมโยงบริบทชุมชนกับระบบบริการสุขภาพได้ชัดเจน",
        "มองความเชื่อมโยงเชิงระบบ (Systems Thinking) ครบทั้งมิติผู้ป่วย ครอบครัว ชุมชน และทีมสหวิชาชีพ",
        "ช่วง Q&A ตอบคำถามอย่างมีสติ อ้างอิงหลักฐานหน้างานและรับฟังข้อแลกเปลี่ยนอย่างเปิดกว้าง",
        "ออกแบบสไลด์และแผนภาพระบบเข้าใจง่าย สื่อสารประเด็นสำคัญได้ตรงจุดภายในเวลา 12 นาที",
        "สะท้อนบทบาทของแพทย์ในฐานะส่วนหนึ่งของระบบสุขภาพและการทำงานร่วมกับ อสม./ท้องถิ่นได้ดีมาก"
      ],
      gap: [
        "บางช่วงยังเน้นเล่าขั้นตอนกิจกรรมมากกว่าการวิเคราะห์กลไกเชิงโครงสร้างว่าทำไมระบบจึงทำงานเช่นนั้น",
        "ข้อมูลเชิงปริมาณและเสียงสะท้อนจากผู้มีส่วนได้ส่วนเสียบางกลุ่มในพื้นที่ยังสามารถเติมเต็มให้ชัดขึ้นได้",
        "การบริหารเวลาในช่วงกลางสไลด์ค่อนข้างเร่ง ทำให้ประเด็นข้อเสนอแนะเชิงระบบท้ายเรื่องมีเวลาขยายความน้อย",
        "ความเชื่อมโยงระหว่างปัจจัยกำหนดสุขภาพทางสังคม (SDH) กับกลไกการจัดบริการในโรงพยาบาลยังแตะไม่ลึกพอ",
        "การแบ่งจังหวะการตอบคำถามของสมาชิกในกลุ่มยังกระจุกตัวอยู่ที่ผู้ตอบหลักเพียงไม่กี่คน"
      ],
      next: [
        "ลองเชื่อมโยงข้อค้นพบกับกลไกงบประมาณ/กองทุนสุขภาพตำบล (กปท.) เพื่อให้แนวทางพัฒนาเกิดความยั่งยืน",
        "สามารถนำแผนภาพความเชื่อมโยงของระบบ (System Map) กลับไปแลกเปลี่ยนกับทีม รพช. และ รพ.สต. ในพื้นที่ได้จริง",
        "ลองตั้งคำถามต่อยอดเรื่องจุดคานงัด (Leverage Point) ที่จะช่วยลดภาระงานหน้างานควบคู่กับการเพิ่มคุณภาพดูแล",
        "เพิ่มเติมมุมมองเรื่องความเปราะบางของกลุ่มเข้าถึงบริการยาก เพื่อให้ข้อเสนอครอบคลุมความเท่าเทียมทางสุขภาพยิ่งขึ้น",
        "สรุปบทเรียนสำคัญ 3 ข้อที่แพทย์จบใหม่สามารถนำไปปรับใช้ได้จริงเมื่อต้องออกปฏิบัติงานใน รพช."
      ]
    },
    epi: {
      good: [
        "กำหนดคำถามวิจัย ตัวชี้วัด และคำนิยามปฏิบัติการ (Operational Definition) ได้ชัดเจนและสอดคล้องกับพื้นที่",
        "เลือกใช้สถิติวิเคราะห์และนำเสนอตาราง/กราฟได้อ่านง่าย ตีความผลลัพธ์ตรงประเด็น",
        "ตอบคำถามเชิงระเบียบวิธีวิจัยเรื่อง Bias และ Confounding ในช่วง Q&A ได้อย่างมีเหตุผล",
        "ออกแบบการเก็บข้อมูลภาคสนามอย่างเป็นระบบและคำนึงถึงจริยธรรมการวิจัยในชุมชน"
      ],
      gap: [
        "ควรอธิบายข้อจำกัดด้านขนาดตัวอย่าง (Sample Size) และเกณฑ์การสุ่มตัวอย่างให้ชัดเจนขึ้นอีกเล็กน้อย",
        "การแปลผลช่วงความเชื่อมั่น (95% CI) และความสำคัญทางคลินิก/สาธารณสุขยังควรเน้นเพิ่มเติมจากค่า p-value",
        "สไลด์ตารางบางหน้ามีตัวเลขค่อนข้างหนาแน่น ทำให้ผู้ฟังต้องใช้เวลาเพ่งอ่าน"
      ],
      next: [
        "ต่อยอดผลการวิเคราะห์เพื่อจัดทำข้อเสนอแนะเชิงมาตรการควบคุมป้องกันโรคที่จำเพาะต่อกลุ่มเสี่ยงในพื้นที่",
        "ทดลองวิเคราะห์แบบ Stratified หรือ Multivariable เพิ่มเติมเพื่อควบคุมตัวแปรกวนสำคัญ",
        "สื่อสารผลการศึกษาคืนกลับให้ชุมชนและ รพ.สต. ในรูปแบบอินโฟกราฟิกที่เข้าใจง่าย"
      ]
    }
  };

  function generateDemoRows(modeId) {
    // Generate realistic sample scores (with distinct strengths across Parts 1, 2, 3) + 3-column feedback for all 9 groups
    const mObj = getModeObj(modeId);
    const max1 = mObj.partMax[1];
    const max2 = mObj.partMax[2];
    const max3 = mObj.partMax[3];
    // Presets with varied part winners so Highest Part 1, Part 2, Part 3, and Overall #1 feel authentic
    const presets = modeId === "epi"
      ? [
          [63.2, 17.8, 8.6],  // 89.6 (Overall #1 & Highest Part 1)
          [58.4, 19.1, 8.9],  // 86.4 (Overall #2 & Highest Part 2 Q&A)
          [56.8, 17.4, 9.5],  // 83.7 (Overall #3 & Highest Part 3 Delivery)
          [56.2, 16.5, 8.4],  // 81.1
          [54.9, 16.2, 8.3],  // 79.4
          [53.4, 15.8, 8.2],  // 77.4
          [51.8, 15.6, 7.9],  // 75.3
          [50.2, 15.1, 7.7],  // 73.0
          [48.5, 14.6, 7.4]   // 70.5
        ]
      : [
          [59.4, 17.6, 12.8], // 89.8 (Overall #1 & Highest Part 1)
          [54.6, 19.2, 13.1], // 86.9 (Overall #2 & Highest Part 2 Q&A)
          [52.5, 17.3, 14.4], // 84.2 (Overall #3 & Highest Part 3 Delivery)
          [52.1, 16.4, 12.6], // 81.1
          [51.0, 16.0, 12.4], // 79.4
          [49.8, 15.7, 12.1], // 77.6
          [48.2, 15.2, 11.9], // 75.3
          [46.8, 14.8, 11.4], // 73.0
          [45.1, 14.2, 11.1]  // 70.4
        ];

    const tpl = DEMO_FB_TEMPLATES[modeId] || DEMO_FB_TEMPLATES.hs;
    const sampleJudges = ["อ.กรรมการ ก.", "อ.กรรมการ ข.", "อ.กรรมการ ค."];
    const shuffledGroups = [...GROUPS].sort(() => Math.random() - 0.5);
    return shuffledGroups.map((g, idx) => {
      const [b1, b2, b3] = presets[idx] || presets[presets.length - 1];
      const p1 = Math.min(max1, round2(b1 + (Math.random() - 0.5) * 0.6));
      const p2 = Math.min(max2, round2(b2 + (Math.random() - 0.5) * 0.4));
      const p3 = Math.min(max3, round2(b3 + (Math.random() - 0.5) * 0.3));
      const mean = round2(p1 + p2 + p3);
      return {
        group: g,
        n: 10,
        mean,
        partAvg: { 1: p1, 2: p2, 3: p3 },
        sd: round2(2.1 + Math.random() * 2.5),
        level: getOverallLevel(mean),
        feedbackList: {
          good: [
            { judge: sampleJudges[0], text: tpl.good[idx % tpl.good.length] },
            { judge: sampleJudges[1], text: tpl.good[(idx + 2) % tpl.good.length] }
          ],
          gap: [
            { judge: sampleJudges[1], text: tpl.gap[idx % tpl.gap.length] },
            { judge: sampleJudges[2], text: tpl.gap[(idx + 1) % tpl.gap.length] }
          ],
          next: [
            { judge: sampleJudges[0], text: tpl.next[idx % tpl.next.length] },
            { judge: sampleJudges[2], text: tpl.next[(idx + 2) % tpl.next.length] }
          ]
        }
      };
    });
  }

  function getRevealDataset(modeId) {
    const mObj = getModeObj(modeId);
    const agg = aggregateDashboard(modeId);
    const liveGraded = agg.groupRows.filter((r) => r.mean !== null);
    const useDemo = state.revealDemo;

    let rows;
    if (useDemo) {
      if (!state.demoRows[modeId]) state.demoRows[modeId] = generateDemoRows(modeId);
      rows = [...state.demoRows[modeId]];
    } else {
      // STRICT RULE: Live Award Ceremony counts ONLY saved/submitted scores and saved/submitted feedback!
      const liveSource = liveGraded.length >= 4 ? liveGraded : agg.groupRows;
      rows = liveSource.map((r) => ({
        ...r,
        feedbackList: r.submittedFeedbackList || { good: [], gap: [], next: [] }
      }));
    }

    // Sort by mean descending (tie-breaker: Part 1 -> Part 2 -> presentation order)
    const sorted = [...rows].sort((a, b) => {
      const ma = a.mean !== null ? a.mean : -1;
      const mb = b.mean !== null ? b.mean : -1;
      if (mb !== ma) return mb - ma;
      const p1a = (a.partAvg && a.partAvg[1]) || 0;
      const p1b = (b.partAvg && b.partAvg[1]) || 0;
      if (p1b !== p1a) return p1b - p1a;
      const p2a = (a.partAvg && a.partAvg[2]) || 0;
      const p2b = (b.partAvg && b.partAvg[2]) || 0;
      if (p2b !== p2a) return p2b - p2a;
      return getDisplayOrder(a.group, modeId) - getDisplayOrder(b.group, modeId);
    });

    // Compute Highest Part 1, Part 2, Part 3 awards (handles ties cleanly)
    const catMeta = modeId === "epi"
      ? {
          1: {
            icon: "📊", short: "Highest เนื้อหา & ระเบียบวิธีวิจัย",
            th: "Highest เนื้อหาและระเบียบวิธีวิจัยทางระบาดวิทยา",
            en: "(Epidemiological Content & Methods)",
            full: "Highest เนื้อหาและระเบียบวิธีวิจัยทางระบาดวิทยา (Epidemiological Content & Methods)",
            max: mObj.partMax[1]
          },
          2: {
            icon: "💬", short: "Highest Q&A 18 นาที (3Cs)",
            th: "Highest การตอบคำถามและแลกเปลี่ยนเรียนรู้ช่วง Q&A 18 นาที",
            en: "(Quality of Response · 3Cs)",
            full: "Highest การตอบคำถามและแลกเปลี่ยนเรียนรู้ช่วง Q&A 18 นาที (Quality of Response · 3Cs)",
            max: mObj.partMax[2]
          },
          3: {
            icon: "🎬", short: "Highest นำเสนอ & เวลา",
            th: "Highest การออกแบบการนำเสนอและการบริหารเวลา 7 นาที",
            en: "(Delivery & Time Management)",
            full: "Highest การออกแบบการนำเสนอและการบริหารเวลา 7 นาที (Delivery & Time Management)",
            max: mObj.partMax[3]
          }
        }
      : {
          1: {
            icon: "📚", short: "Highest เนื้อหาระบบสุขภาพ",
            th: "Highest เนื้อหาและการเรียนรู้ระบบสุขภาพ",
            en: "(Content & Systems Learning)",
            full: "Highest เนื้อหาและการเรียนรู้ระบบสุขภาพ (Content & Systems Learning)",
            max: mObj.partMax[1]
          },
          2: {
            icon: "💬", short: "Highest Q&A 20 นาที",
            th: "Highest การตอบคำถามและแลกเปลี่ยนเรียนรู้ช่วง Q&A 20 นาที",
            en: "(Quality of Response · 4Cs)",
            full: "Highest การตอบคำถามและแลกเปลี่ยนเรียนรู้ช่วง Q&A 20 นาที (Quality of Response · 4Cs)",
            max: mObj.partMax[2]
          },
          3: {
            icon: "🎬", short: "Highest ออกแบบนำเสนอ & เวลา",
            th: "Highest การออกแบบการนำเสนอและการบริหารเวลา 12 นาที",
            en: "(Delivery & Time Management)",
            full: "Highest การออกแบบการนำเสนอและการบริหารเวลา 12 นาที (Delivery & Time Management)",
            max: mObj.partMax[3]
          }
        };

    const partWinners = {};
    for (const partNo of [1, 2, 3]) {
      const valid = rows.filter((r) => r.partAvg && r.partAvg[partNo] !== null && !Number.isNaN(r.partAvg[partNo]));
      let bestScore = null;
      let winners = [];
      if (valid.length) {
        bestScore = Math.max(...valid.map((r) => r.partAvg[partNo]));
        winners = valid
          .filter((r) => Math.abs(r.partAvg[partNo] - bestScore) < 0.005)
          .sort((a, b) => getDisplayOrder(a.group, modeId) - getDisplayOrder(b.group, modeId));
      }
      partWinners[partNo] = {
        partNo,
        icon: catMeta[partNo].icon,
        short: catMeta[partNo].short,
        th: catMeta[partNo].th,
        en: catMeta[partNo].en,
        full: catMeta[partNo].full,
        max: catMeta[partNo].max,
        score: bestScore,
        winners
      };
    }

    const ready = useDemo || liveGraded.length >= 4;
    const top3 = sorted.slice(0, 3); // [rank1, rank2, rank3]
    // Ranks 4-6 shown TOGETHER simultaneously, sorted NEUTRALLY so NO ONE knows who is 4th, 5th, or 6th!
    const mid4to6 = sorted.slice(3, 6).sort((a, b) => getDisplayOrder(a.group, modeId) - getDisplayOrder(b.group, modeId));
    // Ranks 7-9 shown TOGETHER simultaneously, sorted NEUTRALLY so NO ONE knows who is 7th, 8th, or 9th!
    const bottom7to9 = sorted.slice(6).sort((a, b) => getDisplayOrder(a.group, modeId) - getDisplayOrder(b.group, modeId));
    const rankMap = {};
    sorted.forEach((row, idx) => { rankMap[idx + 1] = row; });
    const rest4to9 = sorted.slice(3).sort((a, b) => getDisplayOrder(a.group, modeId) - getDisplayOrder(b.group, modeId));
    // Top 3 & Top 2 finalists displayed neutrally before revealing
    const finalistsNeutral = [...top3].sort((a, b) => getDisplayOrder(a.group, modeId) - getDisplayOrder(b.group, modeId));
    const top2Neutral = sorted.slice(0, 2).sort((a, b) => getDisplayOrder(a.group, modeId) - getDisplayOrder(b.group, modeId));

    const activeJudgesCount = FACULTY.filter((f) => agg.judgeStats[f.slug] && agg.judgeStats[f.slug].submitted > 0).length;

    return {
      ready,
      useDemo,
      liveGradedCount: liveGraded.length,
      totalSubmissions: agg.totalSubmissions,
      activeJudgesCount,
      partWinners,
      sorted,
      rankMap,
      top3,
      mid4to6,
      bottom7to9,
      rest4to9,
      finalistsNeutral,
      top2Neutral
    };
  }

  function buildRevealSlides(data) {
    const slides = [{ kind: "intro", phase: "intro" }];

    // Epidemiology (Form 4A): Streamlined 5-slide ceremony!
    // 1. Intro -> 2. Show scores of Ranks 9–4 (anonymous, no group names) -> 3. Show scores of Ranks 3, 2, 1 (/100) -> 4. Reveal Rank 3 -> 5. Reveal Ranks 1 & 2 simultaneously!
    if (state.mode === "epi") {
      slides.push({ kind: "epi_ranks9to4_scores", phase: "epi_9to4" });
      slides.push({ kind: "epi_top3_scores", phase: "epi_scores" });
      slides.push({ kind: "epi_rank3_reveal", phase: "epi_r3" });
      slides.push({ kind: "epi_dual21_reveal", phase: "epi_r12" });
      return slides;
    }

    // Parts 1, 2, 3: Category Highest Awards (2-click: Score first -> Winner Reveal)
    for (const partNo of [1, 2, 3]) {
      const pw = data.partWinners[partNo];
      slides.push({ kind: "cat_score", phase: `cat${partNo}`, partNo, award: pw });
      slides.push({ kind: "cat_reveal", phase: `cat${partNo}`, partNo, award: pw });
    }

    // Part 4: Overall Ranks 7–9 — ขึ้น 3 แผ่นป้ายพร้อมกัน (ไม่ระบุลำดับ 7–9) แล้วค่อยไล่ข้อเสนอแนะ 3 ด้านทีละกลุ่ม!
    if (data.bottom7to9.length > 0) {
      slides.push({ kind: "bottom7to9_show", phase: "b7to9" });
      data.bottom7to9.forEach((row, gIdx) => {
        slides.push({
          kind: "bottom7to9_fb",
          phase: "b7to9",
          groupIdx: gIdx,
          totalInTier: data.bottom7to9.length,
          row
        });
      });
    }

    // Part 5: Overall Ranks 4–6 — ขึ้น 3 แผ่นป้ายพร้อมกัน (ไม่ระบุลำดับ 4–6) แล้วค่อยไล่ข้อเสนอแนะ 3 ด้านทีละกลุ่ม!
    if (data.mid4to6.length > 0) {
      slides.push({ kind: "mid4to6_show", phase: "m4to6" });
      data.mid4to6.forEach((row, gIdx) => {
        slides.push({
          kind: "mid4to6_fb",
          phase: "m4to6",
          groupIdx: gIdx,
          totalInTier: data.mid4to6.length,
          row
        });
      });
    }

    // Part 6: Overall Rank 3 — Same-Slide Progressive Reveal (Score /100 -> Group Name + Feedback!)
    if (data.rankMap[3]) {
      slides.push({ kind: "rank3_score", phase: "rank3", row: data.rankMap[3] });
      slides.push({ kind: "rank3_reveal", phase: "rank3", row: data.rankMap[3] });
    }

    // Part 7: Overall Rank 2 & Rank 1 — แต้มขึ้นพร้อมกัน -> Next click เฉลยชื่อกลุ่มทั้ง 2 อันดับพร้อมกัน!
    slides.push({ kind: "dual21_scores", phase: "rank21" });
    slides.push({ kind: "dual21_reveal", phase: "rank21" });

    // Finale: Complete Summary
    slides.push({ kind: "finale", phase: "finale" });
    return slides;
  }

  function renderStageFeedbackBoard(feedbackList) {
    const fb = feedbackList || { good: [], gap: [], next: [] };
    const showNames = state.revealShowJudgeNames;
    function renderItems(arr) {
      if (!arr || !arr.length) {
        return `<div class="ps-stage-fb-empty">ยังไม่มีข้อเสนอแนะเพิ่มเติมในหัวข้อนี้</div>`;
      }
      return arr.map((x) => `
        <div class="ps-stage-fb-item">
          • ${showNames && x.judge ? `<span class="ps-stage-fb-judge">[${esc(x.judge)}]</span>` : ""}${esc(x.text)}
        </div>
      `).join("");
    }
    return `
      <div class="ps-stage-fb-grid">
        <div class="ps-stage-fb-col is-good">
          <h3 class="ps-stage-fb-head">✅ สิ่งที่ทำได้ดี<br><small style="font-weight:500;opacity:0.85">(What went well?)</small></h3>
          <div class="ps-stage-fb-list">${renderItems(fb.good)}</div>
        </div>
        <div class="ps-stage-fb-col is-gap">
          <h3 class="ps-stage-fb-head">⚠️ สิ่งที่อาจยังทำได้ไม่ดีมากนัก<br><small style="font-weight:500;opacity:0.85">(What didn't go so well?)</small></h3>
          <div class="ps-stage-fb-list">${renderItems(fb.gap)}</div>
        </div>
        <div class="ps-stage-fb-col is-next">
          <h3 class="ps-stage-fb-head">🚀 สิ่งที่สามารถพัฒนาต่อยอดได้<br><small style="font-weight:500;opacity:0.85">(What could be improved?)</small></h3>
          <div class="ps-stage-fb-list">${renderItems(fb.next)}</div>
        </div>
      </div>
    `;
  }

  const scoreAnimIds = new Map();
  function animateScoreCount(el, targetVal) {
    if (!el || targetVal === null || targetVal === undefined || Number.isNaN(targetVal)) return;
    const prevId = scoreAnimIds.get(el);
    if (prevId) cancelAnimationFrame(prevId);
    const startTs = performance.now();
    const duration = 760;
    function step(now) {
      const t = Math.min(1, (now - startTs) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = targetVal * eased;
      el.textContent = cur.toFixed(2);
      if (t < 1) {
        scoreAnimIds.set(el, requestAnimationFrame(step));
      } else {
        el.textContent = targetVal.toFixed(2);
        scoreAnimIds.delete(el);
      }
    }
    scoreAnimIds.set(el, requestAnimationFrame(step));
  }

  let confettiAnimId = null;
  function launchConfetti(intensity) {
    const canvas = document.getElementById("psConfettiCanvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width || 1000;
    canvas.height = rect.height || 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (confettiAnimId) cancelAnimationFrame(confettiAnimId);

    const palettes = {
      gold: ["#facc15", "#fde047", "#f59e0b", "#ffffff", "#38bdf8", "#4ade80"],
      silver: ["#e2e8f0", "#cbd5e1", "#93c5fd", "#ffffff", "#fde047"],
      bronze: ["#f59e0b", "#fdba74", "#fed7aa", "#ffffff"],
      cat1: ["#34d399", "#6ee7b7", "#10b981", "#ffffff", "#fde047"],
      cat2: ["#38bdf8", "#7dd3fc", "#0ea5e9", "#ffffff", "#fde047"],
      cat3: ["#fb923c", "#fdba74", "#f59e0b", "#ffffff", "#fde047"]
    };
    const colors = palettes[intensity] || palettes.bronze;
    const count = intensity === "gold" ? 180 : 75;
    const particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 140,
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 5,
        vx: (Math.random() - 0.5) * 4.2,
        vy: 2.2 + Math.random() * 3.8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        life: 1
      });
    }

    let frames = 0;
    function tick() {
      frames++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.rot += p.vrot;
        if (frames > 95) p.life -= 0.015;
        if (p.life > 0 && p.y < canvas.height + 30) {
          alive++;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }
      if (alive > 0 && frames < 195) {
        confettiAnimId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    confettiAnimId = requestAnimationFrame(tick);
  }

  // Persistent Background Soundtracks (Autoplay + Infinite Loop, Play/Pause + Volume Slider, Zero Restart across consecutive slides of the same track)
  // - Intro & Category Awards (ส.1, Q&A, ส.3): Native HTML5 MP3 (assets/audio/bgm_intro_award.mp3)
  // - Overall Ranks 7–9 & 4–6: Native HTML5 MP3 (assets/audio/bgm_mid_7to4.mp3)
  // - Rank 3 -> 1–2 scores (before final name reveal): Native HTML5 MP3 (assets/audio/bgm_crown_top3.mp3)
  // - Rank 1–2 name reveal -> Finale: Native HTML5 MP3 (assets/audio/bgm_winner_celebration.mp3) — starts at 0:14 on first play, loops from 0:00 thereafter!
  const STAGE_BGM_TRACKS = {
    intro: {
      type: "local",
      src: "assets/audio/bgm_intro_award.mp3",
      startAt: 0,
      label: "เพลงเปิดพิธี & รางวัลรายด้าน"
    },
    mid: {
      type: "local",
      src: "assets/audio/bgm_mid_7to4.mp3",
      startAt: 0,
      label: "เพลงประกาศอันดับ 7–9 & 4–6"
    },
    crown: {
      type: "local",
      src: "assets/audio/bgm_crown_top3.mp3",
      startAt: 0,
      label: "เพลงชิงอันดับ 1–3 (อันดับ 3 & แต้ม 1–2)"
    },
    winner: {
      type: "local",
      src: "assets/audio/bgm_winner_celebration.mp3",
      startAt: 14,
      label: "เพลงฉลองชนะเลิศ อันดับ 1–2"
    }
  };
  function getStageBgmTrackKey(slideKind) {
    if (["intro", "cat_score", "cat_reveal"].includes(slideKind)) return "intro";
    if (["bottom7to9_show", "bottom7to9_fb", "mid4to6_show", "mid4to6_fb", "epi_ranks9to4_scores", "epi_top3_scores", "epi_rank3_reveal"].includes(slideKind)) return "mid";
    if (["rank3_score", "rank3_reveal", "dual21_scores"].includes(slideKind)) return "crown";
    if (["dual21_reveal", "epi_dual21_reveal", "finale"].includes(slideKind)) return "winner";
    return "";
  }
  let activeBgmKey = "";
  let desiredBgmKind = "";
  let bgmNeedsGesture = false;
  let pendingBgmSeekHandler = null;

  function getVolumeIcon(vol) {
    const pct = Math.round((vol || 0) * 100);
    if (pct <= 0) return "🔇";
    if (pct <= 35) return "🔈";
    if (pct <= 70) return "🔉";
    return "🔊";
  }

  function sendYtCommand(func, args) {
    const frame = document.getElementById("psStageBgmFrame");
    if (!frame || !frame.contentWindow) return;
    try {
      frame.contentWindow.postMessage(JSON.stringify({ event: "command", func, args: args || [] }), "*");
    } catch (_e) { /* ignore cross-origin postMessage errors */ }
  }

  function applyBgmVolume() {
    const vol = Math.max(0, Math.min(1, state.bgmVolume));
    const pct = Math.round(vol * 100);
    const localAudio = document.getElementById("psLocalBgmAudio");
    if (localAudio) {
      localAudio.volume = vol;
      localAudio.muted = (pct === 0);
    }
    if (pct === 0) {
      sendYtCommand("mute", []);
      sendYtCommand("setVolume", [0]);
    } else {
      sendYtCommand("unMute", []);
      sendYtCommand("setVolume", [pct]);
    }
  }

  function setBgmVolumePct(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    state.bgmVolume = clamped / 100;
    if (clamped > 0) state.bgmLastNonZeroVol = state.bgmVolume;
    try { localStorage.setItem("racm303_stage_bgm_vol", String(state.bgmVolume)); } catch (_e) {}
    applyBgmVolume();
    updateBgmControlsUi();
  }

  function getBgmUiSnapshot(slideKind) {
    const tk = getStageBgmTrackKey(slideKind);
    const track = tk ? STAGE_BGM_TRACKS[tk] : null;
    const isPlaying = Boolean(track && !state.bgmMuted && !bgmNeedsGesture);
    const needsClick = Boolean(track && !state.bgmMuted && bgmNeedsGesture);
    const playBtnLabel = !track
      ? "🎵 ไม่มีเพลงช่วงนี้"
      : (isPlaying ? "⏸ หยุดเพลง" : "▶ เล่นเพลง");
    const trackText = !track
      ? "พักเสียง (ช่วงเฉลย/สรุป)"
      : (needsClick
        ? `แตะเพื่อเริ่ม: ${track.label}`
        : `${track.label} (Loop)`);
    return { tk, track, isPlaying, needsClick, playBtnLabel, trackText };
  }

  function renderBgmBarHtml(slideKind, isFooter) {
    const info = getBgmUiSnapshot(slideKind);
    const pct = Math.round(state.bgmVolume * 100);
    const barCls = `ps-bgm-bar${info.isPlaying ? " is-playing" : ""}${info.needsClick ? " is-needs-click" : ""}`;
    return `
      <div class="${barCls}" data-bgm-bar="${isFooter ? "footer" : "top"}" title="ควบคุมเพลงประกาศผล (เล่น/หยุด และปรับระดับเสียง · วนซ้ำ Loop อัตโนมัติ)">
        <button type="button" class="ps-bgm-play-btn" ${isFooter ? "" : 'id="psToggleBgmBtn"'} data-bgm-playpause ${!info.track ? "disabled" : ""}>
          ${info.playBtnLabel}
        </button>
        <span class="ps-bgm-track-lbl" data-bgm-track-lbl>${esc(info.trackText)}</span>
        <div class="ps-bgm-vol-wrap">
          <button type="button" class="ps-bgm-vol-btn" data-bgm-vol-icon title="ปิด/เปิดเสียงลำโพง">${getVolumeIcon(state.bgmVolume)}</button>
          <input type="range" class="ps-bgm-vol-slider" data-bgm-vol-slider min="0" max="100" step="5" value="${pct}" aria-label="ปรับระดับเสียงเพลงประกาศผล">
          <span class="ps-bgm-vol-pct" data-bgm-vol-pct>${pct}%</span>
        </div>
      </div>
    `;
  }

  function updateBgmControlsUi() {
    const info = getBgmUiSnapshot(desiredBgmKind);
    const pct = Math.round(state.bgmVolume * 100);
    const volIcon = getVolumeIcon(state.bgmVolume);
    document.querySelectorAll("[data-bgm-bar]").forEach((bar) => {
      bar.classList.toggle("is-playing", info.isPlaying);
      bar.classList.toggle("is-needs-click", info.needsClick);
      const btn = bar.querySelector("[data-bgm-playpause]");
      if (btn) {
        btn.textContent = info.playBtnLabel;
        btn.disabled = !info.track;
      }
      const lbl = bar.querySelector("[data-bgm-track-lbl]");
      if (lbl) lbl.textContent = info.trackText;
      const ico = bar.querySelector("[data-bgm-vol-icon]");
      if (ico) ico.textContent = volIcon;
      const slider = bar.querySelector("[data-bgm-vol-slider]");
      if (slider && Number(slider.value) !== pct) slider.value = String(pct);
      const pctEl = bar.querySelector("[data-bgm-vol-pct]");
      if (pctEl) pctEl.textContent = `${pct}%`;
    });
    const unlockPill = document.getElementById("psBgmUnlockPill");
    if (unlockPill) {
      unlockPill.hidden = !info.needsClick;
    }
  }

  function playLocalBgmAudio(localAudio) {
    if (!localAudio) return;
    localAudio.loop = true;
    localAudio.volume = Math.max(0, Math.min(1, state.bgmVolume));
    localAudio.muted = (Math.round(state.bgmVolume * 100) === 0);
    const playPromise = localAudio.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          bgmNeedsGesture = false;
          updateBgmControlsUi();
        })
        .catch(() => {
          bgmNeedsGesture = true;
          updateBgmControlsUi();
        });
    } else {
      bgmNeedsGesture = false;
      updateBgmControlsUi();
    }
  }

  function stopLocalBgmAudio(localAudio, resetTime) {
    if (!localAudio) return;
    try {
      localAudio.pause();
      if (resetTime !== false) localAudio.currentTime = 0;
    } catch (_e) { /* ignore */ }
  }

  function unlockBgmOnUserGesture(ev) {
    if (ev && ev.target && ev.target.closest && ev.target.closest("[data-bgm-bar]")) return;
    if (state.bgmMuted || state.view !== "reveal") return;
    const tk = getStageBgmTrackKey(desiredBgmKind);
    if (!tk || !STAGE_BGM_TRACKS[tk]) return;
    if (STAGE_BGM_TRACKS[tk].type === "local") {
      const localAudio = document.getElementById("psLocalBgmAudio");
      if (localAudio && (bgmNeedsGesture || localAudio.paused)) {
        playLocalBgmAudio(localAudio);
      }
    }
  }

  function toggleBgmPlayPause() {
    const tk = getStageBgmTrackKey(desiredBgmKind);
    if (!tk || !STAGE_BGM_TRACKS[tk]) return;
    const track = STAGE_BGM_TRACKS[tk];
    // If waiting for first gesture, start playing immediately instead of pausing
    if (!state.bgmMuted && bgmNeedsGesture) {
      if (state.bgmVolume <= 0) setBgmVolumePct(Math.round((state.bgmLastNonZeroVol || 0.78) * 100));
      syncStageBgm(desiredBgmKind);
      showToast(`▶ กำลังเล่น: ${track.label}`);
      return;
    }
    state.bgmMuted = !state.bgmMuted;
    if (!state.bgmMuted && state.bgmVolume <= 0) {
      setBgmVolumePct(Math.round((state.bgmLastNonZeroVol || 0.78) * 100));
    }
    syncStageBgm(desiredBgmKind);
    showToast(state.bgmMuted ? "⏸ หยุดเพลงชั่วคราวแล้ว" : `▶ เล่นเพลงต่อ: ${track.label}`);
  }

  function bindBgmBarEvents(container) {
    container.querySelectorAll("[data-bgm-playpause]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        toggleBgmPlayPause();
      });
    });
    container.querySelectorAll("[data-bgm-vol-slider]").forEach((slider) => {
      slider.addEventListener("input", (ev) => {
        setBgmVolumePct(ev.target.value);
      });
    });
    container.querySelectorAll("[data-bgm-vol-icon]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (state.bgmVolume > 0) {
          state.bgmLastNonZeroVol = state.bgmVolume;
          setBgmVolumePct(0);
          showToast("🔇 ปิดระดับเสียงชั่วคราว (0%)");
        } else {
          const restore = Math.round((state.bgmLastNonZeroVol || 0.78) * 100);
          setBgmVolumePct(restore);
          showToast(`🔊 เปิดเสียงระดับ ${restore}%`);
        }
      });
    });
  }

  function syncStageBgm(slideKind) {
    desiredBgmKind = slideKind || "";
    const host = document.getElementById("psStageAudioHost");
    const localAudio = document.getElementById("psLocalBgmAudio");
    const trackKey = (state.view === "reveal") ? getStageBgmTrackKey(slideKind) : "";
    const track = trackKey ? STAGE_BGM_TRACKS[trackKey] : null;

    // Silent slide or left reveal view: stop & clean up completely
    if (!track) {
      activeBgmKey = "";
      bgmNeedsGesture = false;
      stopLocalBgmAudio(localAudio, true);
      if (host) {
        host.innerHTML = "";
        host.hidden = true;
      }
      updateBgmControlsUi();
      return;
    }

    // Local HTML5 MP3 track (Intro/Cat 1–3, Ranks 7–9 & 4–6, Rank 3 & 1–2 Scores, Winner Celebration 1–2 -> Finale)
    if (track.type === "local") {
      if (host) {
        host.innerHTML = "";
        host.hidden = true;
      }
      if (localAudio) {
        const startSec = Number(track.startAt) || 0;
        const preloadedSame = !localAudio.dataset.bgmSrc && localAudio.getAttribute("src") === track.src && startSec === 0;
        const needSwitch = !preloadedSame && (activeBgmKey !== trackKey || localAudio.dataset.bgmSrc !== track.src);
        activeBgmKey = trackKey;
        if (preloadedSame) {
          localAudio.dataset.bgmSrc = track.src;
          localAudio.loop = true;
        } else if (needSwitch) {
          if (pendingBgmSeekHandler) {
            localAudio.removeEventListener("loadedmetadata", pendingBgmSeekHandler);
            localAudio.removeEventListener("canplay", pendingBgmSeekHandler);
            pendingBgmSeekHandler = null;
          }
          localAudio.dataset.bgmSrc = track.src;
          localAudio.src = track.src;
          localAudio.loop = true;
          if (startSec > 0) {
            let seekApplied = false;
            pendingBgmSeekHandler = () => {
              if (seekApplied || localAudio.dataset.bgmSrc !== track.src) return;
              seekApplied = true;
              localAudio.removeEventListener("loadedmetadata", pendingBgmSeekHandler);
              localAudio.removeEventListener("canplay", pendingBgmSeekHandler);
              pendingBgmSeekHandler = null;
              try {
                if (!localAudio.duration || startSec < localAudio.duration) {
                  localAudio.currentTime = startSec;
                }
              } catch (_e) { /* ignore */ }
            };
            localAudio.addEventListener("loadedmetadata", pendingBgmSeekHandler);
            localAudio.addEventListener("canplay", pendingBgmSeekHandler);
            localAudio.load();
            if (localAudio.readyState >= 1 && pendingBgmSeekHandler) pendingBgmSeekHandler();
          } else {
            localAudio.currentTime = 0;
            localAudio.load();
          }
        }
        if (state.bgmMuted) {
          // Pause in place so clicking Play resumes smoothly without resetting!
          bgmNeedsGesture = false;
          stopLocalBgmAudio(localAudio, false);
        } else if (needSwitch || preloadedSame || localAudio.paused || bgmNeedsGesture) {
          playLocalBgmAudio(localAudio);
        } else {
          applyBgmVolume();
        }
      }
      updateBgmControlsUi();
      return;
    }

    // YouTube mini-dock track (e.g., Crowning Moment on Rank 3 -> Rank 1–2 Scores)
    stopLocalBgmAudio(localAudio, true);
    bgmNeedsGesture = false;
    const existingFrame = host && host.querySelector(`#psStageBgmFrame[data-bgm-track="${trackKey}"]`);
    if (trackKey === activeBgmKey && existingFrame) {
      host.hidden = false;
      if (state.bgmMuted) {
        sendYtCommand("pauseVideo", []);
      } else {
        applyBgmVolume();
        sendYtCommand("playVideo", []);
      }
      updateBgmControlsUi();
      return;
    }

    activeBgmKey = trackKey;
    if (!host) return;
    if (state.bgmMuted) {
      host.innerHTML = "";
      host.hidden = true;
      updateBgmControlsUi();
      return;
    }

    const ytId = track.id;
    const originParam = (window.location && window.location.origin && window.location.origin !== "null")
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : "";
    const src = `https://www.youtube.com/embed/${ytId}?autoplay=1&loop=1&playlist=${ytId}&controls=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1${originParam}`;
    host.hidden = false;
    host.innerHTML = `
      <div class="ps-bgm-dock-lbl">
        <span>🎵 ${esc(track.label)} (Loop)</span>
        <button type="button" id="psBgmDockMuteBtn" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:12px;padding:0 2px;line-height:1" title="หยุดเพลงชั่วคราว">⏸</button>
      </div>
      <iframe id="psStageBgmFrame" data-bgm-track="${trackKey}" width="196" height="110" src="${src}" title="Award Announcement Soundtrack (${esc(track.label)})" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" frameborder="0"></iframe>
    `;
    const dockMute = document.getElementById("psBgmDockMuteBtn");
    if (dockMute) {
      dockMute.addEventListener("click", () => {
        toggleBgmPlayPause();
      });
    }
    const frame = document.getElementById("psStageBgmFrame");
    if (frame) {
      const sendYtPlay = () => {
        applyBgmVolume();
        if (!state.bgmMuted) sendYtCommand("playVideo", []);
      };
      frame.addEventListener("load", () => {
        sendYtPlay();
        setTimeout(sendYtPlay, 450);
      });
    }
    updateBgmControlsUi();
  }

  // Auto-fit stage content cleanly inside the #panel-6bb-matched upper ~76vh fullscreen viewport (zero clip, zero scroll)
  function fitFullscreenStage() {
    const viewport = document.getElementById("psRevealViewport");
    const inner = document.getElementById("psRevealInner");
    if (!viewport || !inner) return;
    const isFs = Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.body.classList.contains("is-stage-fullscreen")
    );
    // Reset inline transform first
    inner.style.transform = "";
    inner.style.width = "";
    if (!isFs) return;

    const availH = viewport.clientHeight;
    if (!availH || availH < 120) return;

    const natH = inner.scrollHeight;
    if (natH <= availH) return;

    // Pass 1 scale
    let scale = Math.max(0.52, Math.min(1, (availH - 4) / natH));
    inner.style.width = `${(100 / scale).toFixed(3)}%`;
    inner.style.transform = `scale(${scale.toFixed(4)})`;

    // Pass 2 refinement (widening inner often reduces line wrapping, allowing a slightly larger, crisper scale!)
    const h2 = inner.scrollHeight;
    if (h2 > 0) {
      const refined = Math.max(0.52, Math.min(1, (availH - 4) / h2));
      if (Math.abs(refined - scale) > 0.015) {
        scale = refined;
        inner.style.width = `${(100 / scale).toFixed(3)}%`;
        inner.style.transform = `scale(${scale.toFixed(4)})`;
      }
      // Safety check: ensure final rendered height never exceeds availH
      const h3 = inner.scrollHeight;
      if (h3 * scale > availH - 2) {
        scale = Math.max(0.48, (availH - 4) / h3);
        inner.style.width = `${(100 / scale).toFixed(3)}%`;
        inner.style.transform = `scale(${scale.toFixed(4)})`;
      }
    }
  }

  function renderRevealView(triggerFx) {
    const container = document.getElementById("viewReveal");
    if (!container) return;
    const mObj = getModeObj();
    const data = getRevealDataset(state.mode);
    const slides = buildRevealSlides(data);
    const maxStep = slides.length - 1;
    if (state.revealStep > maxStep) state.revealStep = maxStep;
    if (state.revealStep < 0) state.revealStep = 0;
    const step = state.revealStep;
    const curSlide = slides[step] || slides[0];
    const nextSlide = slides[step + 1] || null;

    if (curSlide.kind === "dual21_reveal" && triggerFx) {
      state.dualFbFocus = 1;
    }

    // Clean Phase Progress Pills at the top
    const phaseDefs = [
      { id: "intro", label: "เริ่ม" },
      { id: "epi_9to4", label: "📊 คะแนน 9–4" },
      { id: "epi_scores", label: "🏆 คะแนน 3–2–1" },
      { id: "epi_r3", label: "🥉 เฉลยอันดับ 3" },
      { id: "epi_r12", label: "🥈🥇 เฉลยอันดับ 1–2" },
      { id: "cat1", label: `📚 ส.1 (/${mObj.partMax[1]})` },
      { id: "cat2", label: `💬 Q&A (/${mObj.partMax[2]})` },
      { id: "cat3", label: `🎬 ส.3 (/${mObj.partMax[3]})` },
      { id: "b7to9", label: "🌟 อันดับ 7–9" },
      { id: "m4to6", label: "✨ อันดับ 4–6" },
      { id: "rank3", label: "🥉 อันดับ 3" },
      { id: "rank21", label: "🥈🥇 อันดับ 2–1" },
      { id: "finale", label: "🏆 สรุป" }
    ].filter((p) => slides.some((s) => s.phase === p.id));
    const phaseOrder = phaseDefs.map((p) => p.id);
    const curPhaseIdx = phaseOrder.indexOf(curSlide.phase);

    const modeTitleSplit = state.mode === "epi"
      ? { th: "ระบาดวิทยา", en: "(Epidemiology)" }
      : { th: "ระบบสุขภาพ", en: "(Health Systems)" };

    // Headline + Next CTA copy tailored to each slide
    let headTitleHtml = "";
    let headSub = "";
    let nextCta = "🏆 ประกาศผลครบทุกรางวัลแล้ว!";

    if (curSlide.kind === "intro") {
      headTitleHtml = state.mode === "epi"
        ? `🏆 พิธีประกาศผลการนำเสนอภาคสนาม — ${esc(modeTitleSplit.th)}<br><span class="ps-title-en">${esc(modeTitleSplit.en)}</span>`
        : `🏆 พิธีประกาศผลและสะท้อนคิดการนำเสนอภาคสนาม — ${esc(modeTitleSplit.th)}<br><span class="ps-title-en">${esc(modeTitleSplit.en)}</span>`;
      headSub = !data.ready
        ? `🔴 Live Sync จากหน้าลงคะแนนอาจารย์ (ได้รับคะแนนที่ Save/Submit แล้ว ${data.liveGradedCount} / 9 กลุ่ม · ${data.totalSubmissions} ใบคะแนน) — กด → / ← หรือคลิกซ้าย/ขวาเพื่อซ้อมเลื่อนสไลด์และทดสอบเพลงได้ทันที`
        : (state.mode === "epi"
          ? `① โชว์คะแนนอันดับ 9–4 (ไม่บอกชื่อกลุ่ม) → ② โชว์คะแนนอันดับ 3, 2, 1 (/100) → ③ เฉลยอันดับ 3 → ④ เฉลยอันดับ 1 และ 2 พร้อมกัน!`
          : `① Highest ส.1 (/${mObj.partMax[1]}) → ② Highest Q&A (/${mObj.partMax[2]}) → ③ Highest ส.3 (/${mObj.partMax[3]}) → ④ อันดับ 7–9 (ขึ้น 3 แผ่นป้ายพร้อมกัน + ไล่ข้อเสนอแนะ) → ⑤ อันดับ 4–6 (ขึ้น 3 แผ่นป้ายพร้อมกัน + ไล่ข้อเสนอแนะ) → ⑥ อันดับ 1–3!`);
    } else if (curSlide.kind === "epi_ranks9to4_scores") {
      headTitleHtml = `📊 คะแนนเฉลี่ยรวม อันดับที่ 9 – 4 (ไม่ระบุชื่อกลุ่ม) — ${esc(modeTitleSplit.th)}<br><span class="ps-title-en">${esc(modeTitleSplit.en)}</span>`;
      headSub = `แสดงช่วงคะแนนเฉลี่ยรวม /100 ของอันดับที่ 9 ถึง 4 โดยไม่เปิดเผยชื่อกลุ่ม · กดถัดไปเพื่อเข้าสู่รอบคะแนน 3 อันดับสูงสุด!`;
    } else if (curSlide.kind === "epi_top3_scores") {
      headTitleHtml = `🏆 คะแนนสูงสุด 3 อันดับแรก (อันดับ 3 · 2 · 1) — ${esc(modeTitleSplit.th)}<br><span class="ps-title-en">${esc(modeTitleSplit.en)}</span>`;
      headSub = `เปิดเผยคะแนนเฉลี่ยรวม /100 ของทั้ง 3 อันดับแรกพร้อมกันก่อน · กดถัดไปเพื่อเฉลยชื่อกลุ่มอันดับที่ 3!`;
    } else if (curSlide.kind === "epi_rank3_reveal") {
      headTitleHtml = esc(`🥉 ขอแสดงความยินดีกับ อันดับที่ 3!`);
      headSub = `เหลือเพียง 2 กลุ่มสุดท้ายสำหรับรอบชิงชนะเลิศ อันดับที่ 1 และ อันดับที่ 2 — กดถัดไปเพื่อเฉลยพร้อมกันทั้งคู่!`;
    } else if (curSlide.kind === "epi_dual21_reveal") {
      headTitleHtml = esc(`🏆 ขอแสดงความยินดีกับผู้ชนะเลิศ อันดับที่ 1 และรองชนะเลิศ อันดับที่ 2!`);
      headSub = `เฉลยชื่อกลุ่มอันดับที่ 1 และอันดับที่ 2 พร้อมกัน! ครบทั้ง 3 อันดับสูงสุดของ${modeTitleSplit.th} (${mObj.formName})`;
    } else if (curSlide.kind === "cat_score") {
      headTitleHtml = `${curSlide.award.icon} รางวัลที่ ${curSlide.partNo}: ${esc(curSlide.award.th)}<br><span class="ps-title-en">${esc(curSlide.award.en)}</span>`;
      headSub = `เปิดเผยคะแนนเฉลี่ยสูงสุดในส่วนที่ ${curSlide.partNo} (เต็ม ${curSlide.award.max} คะแนน) ก่อน · กดอีกครั้งเพื่อเฉลยชื่อกลุ่มเจ้าของรางวัล!`;
    } else if (curSlide.kind === "cat_reveal") {
      headTitleHtml = `${curSlide.award.icon} ขอแสดงความยินดี! ${esc(curSlide.award.th)}<br><span class="ps-title-en">${esc(curSlide.award.en)}</span>`;
      headSub = `คะแนนเฉลี่ยสูงสุดในส่วนที่ ${curSlide.partNo} จากคณะกรรมการทุกท่าน (${curSlide.award.score !== null ? fmtNum(curSlide.award.score, 2) : "—"} / ${curSlide.award.max} คะแนน)`;
    } else if (curSlide.kind === "bottom7to9_show") {
      headTitleHtml = esc(`🌟 ขอชื่นชม 3 กลุ่มผลงานภาคสนามยอดเยี่ยม (Overall อันดับ 7–9)`);
      headSub = `ขึ้นพร้อมกันทั้ง 3 แผ่นป้ายโดยไม่ระบุว่ากลุ่มใดได้อันดับ 7, 8 หรือ 9 · กดถัดไปเพื่อไล่ดูข้อเสนอแนะ 3 ด้านทีละกลุ่ม`;
    } else if (curSlide.kind === "bottom7to9_fb") {
      headTitleHtml = esc(`💬 สะท้อนคิดเชิงสร้างสรรค์ — ${curSlide.row.group.short} (อันดับ 7–9 · ${curSlide.groupIdx + 1}/${curSlide.totalInTier})`);
      headSub = `กลุ่มผลงานภาคสนามยอดเยี่ยม (ไม่ระบุลำดับ 7–9) · กดถัดไปเพื่อไล่ข้อเสนอแนะกลุ่มถัดไป หรือคลิกแผ่นป้ายด้านบนเพื่อสลับกลุ่ม`;
    } else if (curSlide.kind === "mid4to6_show") {
      headTitleHtml = esc(`✨ ขอชื่นชม 3 กลุ่มผลงานดีเด่น (Overall อันดับ 4–6)`);
      headSub = `ขึ้นพร้อมกันทั้ง 3 แผ่นป้ายโดยไม่ระบุว่ากลุ่มใดได้อันดับ 4, 5 หรือ 6 · กดถัดไปเพื่อไล่ดูข้อเสนอแนะ 3 ด้านทีละกลุ่ม`;
    } else if (curSlide.kind === "mid4to6_fb") {
      headTitleHtml = esc(`💬 สะท้อนคิดเชิงสร้างสรรค์ — ${curSlide.row.group.short} (อันดับ 4–6 · ${curSlide.groupIdx + 1}/${curSlide.totalInTier})`);
      headSub = curSlide.groupIdx + 1 < curSlide.totalInTier
        ? `กลุ่มผลงานดีเด่น (ไม่ระบุลำดับ 4–6) · กดถัดไปเพื่อดูข้อเสนอแนะกลุ่มถัดไป หรือคลิกแผ่นป้ายด้านบนเพื่อสลับกลุ่ม`
        : `กลุ่มผลงานดีเด่น (ไม่ระบุลำดับ 4–6) · เหลือ 3 กลุ่มสุดท้ายที่จะเข้าสู่รอบชิงอันดับ 1–3!`;
    } else if (curSlide.kind === "rank3_score") {
      headTitleHtml = esc(`🥉 Overall อันดับที่ 3`);
      headSub = `เปิดเผยคะแนนเฉลี่ยรวม /100 ของอันดับที่ 3 ก่อน · กดอีกครั้งเพื่อเฉลยชื่อกลุ่มพร้อมข้อเสนอแนะบนสไลด์นี้!`;
    } else if (curSlide.kind === "rank3_reveal") {
      headTitleHtml = esc(`🥉 ขอแสดงความยินดีกับ Overall อันดับที่ 3!`);
      headSub = `เหลือเพียง 2 กลุ่มสุดท้ายสำหรับรอบชิงชนะเลิศ อันดับ 2 และ อันดับ 1!`;
    } else if (curSlide.kind === "dual21_scores") {
      headTitleHtml = esc(`🥈 🥇 รอบชิงชนะเลิศ — Overall อันดับที่ 2 และ อันดับที่ 1`);
      headSub = `เปิดคะแนนเฉลี่ยรวม /100 ของทั้ง 2 อันดับสุดท้ายพร้อมกัน! กดคลิกเดียวเพื่อเฉลยชื่อกลุ่มทั้งอันดับ 2 และอันดับ 1 พร้อมกัน!`;
    } else if (curSlide.kind === "dual21_reveal") {
      headTitleHtml = esc(`🏆 ขอแสดงความยินดีกับผู้ชนะเลิศ อันดับที่ 1 และรองชนะเลิศ อันดับที่ 2!`);
      headSub = `เฉลยชื่อกลุ่มทั้ง 2 อันดับสูงสุดพร้อมกัน · คลิกสลับดูข้อเสนอแนะเชิงสร้างสรรค์ทั้ง 3 ด้านของทั้ง 2 กลุ่มด้านล่าง`;
    } else if (curSlide.kind === "finale") {
      headTitleHtml = `🏆 สรุปทุกรางวัลการนำเสนอภาคสนาม — ${esc(modeTitleSplit.th)}<br><span class="ps-title-en">${esc(modeTitleSplit.en)}</span>`;
      headSub = `ครบทั้ง 3 รางวัลรายด้าน (ส่วนที่ 1–3) และ Overall ทั้ง 9 กลุ่มพื้นที่ · คลิกการ์ดใดก็ได้เพื่อย้อนดูสไลด์ข้อเสนอแนะ`;
    }

    // Dynamic Next CTA button text (always active so presenter can click Next/Back anytime)
    if (nextSlide) {
      if (nextSlide.kind === "epi_ranks9to4_scores") {
        nextCta = `📊 โชว์คะแนนอันดับ 9–4 (ไม่บอกชื่อกลุ่ม) →`;
      } else if (nextSlide.kind === "epi_top3_scores") {
        nextCta = `🏆 โชว์คะแนนอันดับ 3 · 2 · 1 พร้อมกัน (/100) →`;
      } else if (nextSlide.kind === "epi_rank3_reveal") {
        nextCta = `🥉 กดเพื่อเฉลยชื่อกลุ่ม อันดับที่ 3 →`;
      } else if (nextSlide.kind === "epi_dual21_reveal") {
        nextCta = `🏆 กดคลิกเดียว เฉลยชื่อกลุ่มอันดับ 1 และอันดับ 2 พร้อมกัน!! →`;
      } else if (nextSlide.kind === "cat_score") {
        nextCta = `${nextSlide.award.icon} รางวัลที่ ${nextSlide.partNo}: โชว์คะแนน ${nextSlide.award.short} (/${nextSlide.award.max}) →`;
      } else if (nextSlide.kind === "cat_reveal") {
        nextCta = `🎉 กดเพื่อเฉลยชื่อกลุ่ม ${nextSlide.award.short} →`;
      } else if (nextSlide.kind === "bottom7to9_show") {
        nextCta = `🌟 เปิด 3 แผ่นป้ายพร้อมกัน: อันดับ 7–9 (ไม่ระบุลำดับ) →`;
      } else if (nextSlide.kind === "bottom7to9_fb") {
        nextCta = `💬 ข้อเสนอแนะ (${nextSlide.groupIdx + 1}/${nextSlide.totalInTier}): ${nextSlide.row.group.short} →`;
      } else if (nextSlide.kind === "mid4to6_show") {
        nextCta = `✨ เปิด 3 แผ่นป้ายพร้อมกัน: อันดับ 4–6 (ไม่ระบุลำดับ) →`;
      } else if (nextSlide.kind === "mid4to6_fb") {
        nextCta = `💬 ข้อเสนอแนะ (${nextSlide.groupIdx + 1}/${nextSlide.totalInTier}): ${nextSlide.row.group.short} →`;
      } else if (nextSlide.kind === "rank3_score") {
        nextCta = `🥉 เข้าสู่รอบชิงอันดับ 1–3: โชว์คะแนนอันดับที่ 3 (/100) →`;
      } else if (nextSlide.kind === "rank3_reveal") {
        nextCta = `🎉 กดเพื่อเฉลยชื่อกลุ่ม อันดับที่ 3 + ข้อเสนอแนะ →`;
      } else if (nextSlide.kind === "dual21_scores") {
        nextCta = `🥈🥇 เข้าสู่รอบชิง 2–1: โชว์แต้มทั้ง 2 อันดับพร้อมกัน (/100) →`;
      } else if (nextSlide.kind === "dual21_reveal") {
        nextCta = `🏆 กดคลิกเดียว เฉลยชื่อกลุ่มอันดับ 2 และอันดับ 1 พร้อมกัน!! →`;
      } else if (nextSlide.kind === "finale") {
        nextCta = `🏆 สรุปทุกรางวัลและโพเดียมครบทั้ง 9 กลุ่ม →`;
      }
    }

    function tierFbSlideIdx(kindName, gIdx) {
      return slides.findIndex((s) => s.kind === kindName && s.groupIdx === gIdx);
    }

    function podiumSlotHtml(rankIdx, slideIdxForJump) {
      const rankNum = rankIdx + 1;
      const medals = ["🥇", "🥈", "🥉"];
      const rankTitles = ["ชนะเลิศ · อันดับที่ 1", "รองชนะเลิศ · อันดับที่ 2", "อันดับที่ 3"];
      const row = data.top3[rankIdx];
      if (!row) return "";
      const defTopic = getDefaultTopic(row.group, state.mode);
      return `
        <div class="ps-podium-slot slot-${rankNum} is-revealed" style="cursor:pointer" data-jump-step="${slideIdxForJump}" title="คลิกเพื่อดูสไลด์ข้อเสนอแนะของกลุ่มนี้">
          <div class="ps-medal">${medals[rankIdx]}</div>
          <div class="ps-podium-rank">${rankTitles[rankIdx]}</div>
          <div class="ps-podium-group" style="font-size:24px">${esc(row.group.short)}</div>
          <div class="ps-podium-area">${esc(row.group.area)}</div>
          ${defTopic ? `<div class="ps-podium-topic">📌 ${esc(defTopic)}</div>` : ""}
          <div style="font-size:12px;color:#cbd5e1;margin-top:4px">อ.ที่ปรึกษา: ${esc(row.group.advisors)}</div>
          ${row.mean !== null ? `<div class="ps-podium-score-tag">${fmtNum(row.mean, 2)} / 100 คะแนน${row.level ? ` · ระดับ ${row.level.lv}` : ""}</div>` : ""}
        </div>
      `;
    }

    // Build slide body
    let stageBodyHtml = "";
    if (curSlide.kind === "intro") {
      const liveWaitBanner = !data.ready ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 16px;margin-bottom:14px;background:rgba(250,204,21,0.1);border:1px solid rgba(250,204,21,0.4);border-radius:12px">
          <span style="font-size:13.5px;color:#fef08a;font-weight:600">
            📡 กำลังรอซิงค์คะแนน Save/Submit จริงจากอาจารย์ (${data.liveGradedCount}/9 กลุ่ม · ${data.totalSubmissions} ใบคะแนน) — กดคลิกซ้าย/ขวา หรือ → / ← เพื่อเลื่อนดูสไลด์ได้ทันที
          </span>
          <button type="button" class="ps-btn is-sm is-primary" id="psEnableDemoCta">🧪 ทดลองโหมด Prototype (ข้อมูลจำลอง 9 กลุ่ม)</button>
        </div>
      ` : "";
      stageBodyHtml = `
        ${liveWaitBanner}
        <div class="ps-mystery-grid">
          ${getOrderedGroups(state.mode).map((g, idx) => `
            <div class="ps-mystery-card" style="animation-delay:${idx * 0.04}s">
              <div class="g-name" style="font-size:22px">${esc(g.short)}</div>
              <div class="g-adv" style="margin-top:4px">${esc(g.advisors)}</div>
            </div>
          `).join("")}
        </div>
      `;
    } else if (curSlide.kind === "cat_score") {
      const aw = curSlide.award;
      stageBodyHtml = `
        <div class="ps-score-first-card tier-cat-${curSlide.partNo}">
          <div class="ps-score-first-medal">${aw.icon}</div>
          <div class="ps-score-first-rank">${esc(aw.th)}<br><span class="ps-title-en">${esc(aw.en)}</span></div>

          <div class="ps-score-hero-box">
            <div class="ps-score-hero-label">คะแนนเฉลี่ยสูงสุดของส่วนที่ ${curSlide.partNo} (เต็ม ${aw.max} คะแนน)</div>
            <div class="ps-score-hero-num" id="psHeroScoreVal" data-target-score="${aw.score !== null ? aw.score : ""}">
              ${aw.score !== null ? fmtNum(aw.score, 2) : "—"}
            </div>
            <div class="ps-score-hero-sub">จากคะแนนเต็ม ${aw.max} คะแนน (${aw.score !== null ? fmtNum((aw.score / aw.max) * 100, 1) + "%" : "—"})</div>
          </div>

          <div class="ps-mystery-name-box">
            <div class="ps-mystery-name-q">? ? ?</div>
            <div class="ps-mystery-name-hint">
              กด <strong>Space / →</strong> หรือปุ่มสีทองด้านล่าง เพื่อเฉลยชื่อกลุ่มเจ้าของรางวัล ${esc(aw.short)}!
            </div>
          </div>
        </div>
      `;
    } else if (curSlide.kind === "cat_reveal") {
      const aw = curSlide.award;
      const winners = aw.winners || [];
      stageBodyHtml = `
        <div class="ps-spotlight-slide tier-cat-${curSlide.partNo}">
          <div class="ps-cat-winner-hero">
            <div class="ps-spot-badge tier-cat-${curSlide.partNo}" style="font-size:14.5px;padding:6px 18px">
              ${aw.icon} รางวัลที่ ${curSlide.partNo} · ${esc(aw.th)} ${esc(aw.en)}
            </div>
            ${winners.length ? winners.map((row) => {
              const defTopic = getDefaultTopic(row.group, state.mode);
              return `
                <div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;${winners.length > 1 ? "padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,0.12)" : ""}">
                  ${winners.length > 1 ? `<div style="font-size:13px;color:#fde68a;font-weight:700">✨ คะแนนสูงสุดร่วมกัน (${winners.length} กลุ่ม)</div>` : ""}
                  <h3 class="ps-winner-hero-name">${esc(row.group.short)}</h3>
                  <div class="ps-spot-area" style="font-size:16px">${esc(row.group.area)} · อ.ที่ปรึกษา: ${esc(row.group.advisors)}</div>
                  ${defTopic ? `<div class="ps-spot-topic" style="border-left:none;border:1px solid rgba(250,204,21,0.35);max-width:860px">📌 ${esc(defTopic)}</div>` : ""}
                </div>
              `;
            }).join("") : `
              <div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;padding:8px 0">
                <h3 class="ps-winner-hero-name" style="opacity:0.6;font-size:clamp(28px,4.5vw,50px)">⏳ รอคะแนน Save/Submit</h3>
                <div class="ps-spot-area" style="font-size:15px">เมื่ออาจารย์กด Save/Submit คะแนนแล้ว ชื่อกลุ่มเจ้าของรางวัลจะอัปเดตขึ้นอัตโนมัติ</div>
              </div>
            `}
            <div class="ps-spot-score-inline" style="margin-top:8px;padding:12px 28px">
              <span class="sub">คะแนนเฉลี่ยส่วนที่ ${curSlide.partNo}:</span>
              <span class="val" style="font-size:clamp(30px,4vw,42px)">${aw.score !== null ? fmtNum(aw.score, 2) : "—"}</span>
              <span class="sub">/ ${aw.max} คะแนน (${aw.score !== null ? fmtNum((aw.score / aw.max) * 100, 1) + "%" : "—"})</span>
            </div>
          </div>
        </div>
      `;
    } else if (curSlide.kind === "bottom7to9_show" || curSlide.kind === "bottom7to9_fb") {
      // Overall Ranks 7–9: ขึ้น 3 แผ่นป้ายพร้อมกัน แล้วค่อยไล่ข้อเสนอแนะ 3 ด้านทีละกลุ่ม!
      const showFb = curSlide.kind === "bottom7to9_fb";
      const focusIdx = showFb ? curSlide.groupIdx : -1;
      const focusedRow = showFb ? curSlide.row : null;
      stageBodyHtml = `
        <div class="ps-spotlight-slide tier-honoree">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px">
            <span class="ps-spot-badge tier-honoree" style="margin-bottom:0">
              🌟 กลุ่มผลงานภาคสนามยอดเยี่ยม — Overall อันดับ 7–9 (${data.bottom7to9.length} แผ่นป้ายพร้อมกัน · ไม่ระบุลำดับ 7, 8 หรือ 9)
            </span>
            <button type="button" class="ps-btn is-sm" data-toggle-4to9-score style="${state.revealShow4to9Score ? "background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.28);color:#e2e8f0" : "background:rgba(250,204,21,0.16);border-color:rgba(250,204,21,0.5);color:#fef08a;font-weight:700"}">
              ${state.revealShow4to9Score ? "🙈 ซ่อนคะแนน" : "👁️ กดแสดงคะแนน (Unhide)"}
            </button>
          </div>

          <div class="ps-tile-board" style="margin-bottom:${showFb ? "14px" : "0"}">
            ${data.bottom7to9.map((r, i) => {
              const defTopic = getDefaultTopic(r.group, state.mode);
              const isFocus = showFb && i === focusIdx;
              const jumpIdx = tierFbSlideIdx("bottom7to9_fb", i);
              return `
                <div class="ps-tile-card is-filled ${isFocus ? "is-just-filled" : ""}" style="min-height:${showFb ? "104px" : "178px"};padding:${showFb ? "14px 14px" : "20px 18px"};${showFb && !isFocus ? "opacity:0.55" : ""}" data-jump-step="${jumpIdx}" title="คลิกเพื่อดูข้อเสนอแนะของกลุ่ม ${esc(r.group.short)}">
                  <span class="ps-honoree-badge">🌟 ผลงานยอดเยี่ยม (อันดับ 7–9)</span>
                  <div class="ps-tile-name" style="font-size:${showFb ? "clamp(22px,2.5vw,30px)" : "clamp(26px,3.2vw,36px)"}">${esc(r.group.short)}</div>
                  <div class="ps-tile-area">${esc(r.group.area)}</div>
                  ${!showFb && defTopic ? `<div class="ps-podium-topic" style="margin-top:6px">📌 ${esc(defTopic)}</div>` : ""}
                  ${state.revealShow4to9Score && r.mean !== null ? `<span class="ps-honoree-score-tag">${fmtNum(r.mean, 2)} / 100 คะแนน</span>` : ""}
                </div>
              `;
            }).join("")}
          </div>

          ${showFb && focusedRow ? `
            <div class="ps-fb-reveal-wrap">
              <div style="text-align:center;margin-bottom:10px;font-family:var(--font-display);font-size:18px;font-weight:800;color:#fef08a">
                💬 ข้อเสนอแนะเชิงสร้างสรรค์ — ${esc(focusedRow.group.short)} (${esc(focusedRow.group.area)})
              </div>
              ${renderStageFeedbackBoard(focusedRow.feedbackList)}
            </div>
          ` : ""}
        </div>
      `;
    } else if (curSlide.kind === "mid4to6_show" || curSlide.kind === "mid4to6_fb") {
      // Overall Ranks 4–6: ขึ้น 3 แผ่นป้ายพร้อมกัน แล้วค่อยไล่ข้อเสนอแนะ 3 ด้านทีละกลุ่ม!
      const showFb = curSlide.kind === "mid4to6_fb";
      const focusIdx = showFb ? curSlide.groupIdx : -1;
      const focusedRow = showFb ? curSlide.row : null;
      stageBodyHtml = `
        <div class="ps-spotlight-slide tier-mid46">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px">
            <span class="ps-spot-badge tier-mid46" style="margin-bottom:0">
              ✨ กลุ่มผลงานดีเด่น — Overall อันดับ 4–6 (${data.mid4to6.length} แผ่นป้ายพร้อมกัน · ไม่ระบุลำดับ 4, 5 หรือ 6)
            </span>
            <button type="button" class="ps-btn is-sm" data-toggle-4to9-score style="${state.revealShow4to9Score ? "background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.28);color:#e2e8f0" : "background:rgba(250,204,21,0.16);border-color:rgba(250,204,21,0.5);color:#fef08a;font-weight:700"}">
              ${state.revealShow4to9Score ? "🙈 ซ่อนคะแนน" : "👁️ กดแสดงคะแนน (Unhide)"}
            </button>
          </div>

          <div class="ps-tile-board" style="margin-bottom:${showFb ? "14px" : "0"}">
            ${data.mid4to6.map((r, i) => {
              const defTopic = getDefaultTopic(r.group, state.mode);
              const isFocus = showFb && i === focusIdx;
              const jumpIdx = tierFbSlideIdx("mid4to6_fb", i);
              return `
                <div class="ps-tile-card is-filled ${isFocus ? "is-just-filled" : ""}" style="min-height:${showFb ? "104px" : "178px"};padding:${showFb ? "14px 14px" : "20px 18px"};border-color:${isFocus ? "#fde047" : "rgba(45,212,191,0.55)"};${showFb && !isFocus ? "opacity:0.55" : ""}" data-jump-step="${jumpIdx}" title="คลิกเพื่อดูข้อเสนอแนะของกลุ่ม ${esc(r.group.short)}">
                  <span class="ps-honoree-badge" style="color:#99f6e4">✨ ผลงานดีเด่น (อันดับ 4–6)</span>
                  <div class="ps-tile-name" style="font-size:${showFb ? "clamp(22px,2.5vw,30px)" : "clamp(26px,3.2vw,36px)"}">${esc(r.group.short)}</div>
                  <div class="ps-tile-area">${esc(r.group.area)}</div>
                  ${!showFb && defTopic ? `<div class="ps-podium-topic" style="margin-top:6px">📌 ${esc(defTopic)}</div>` : ""}
                  ${state.revealShow4to9Score && r.mean !== null ? `<span class="ps-honoree-score-tag">${fmtNum(r.mean, 2)} / 100 คะแนน</span>` : ""}
                </div>
              `;
            }).join("")}
          </div>

          ${showFb && focusedRow ? `
            <div class="ps-fb-reveal-wrap">
              <div style="text-align:center;margin-bottom:10px;font-family:var(--font-display);font-size:18px;font-weight:800;color:#99f6e4">
                💬 ข้อเสนอแนะเชิงสร้างสรรค์ — ${esc(focusedRow.group.short)} (${esc(focusedRow.group.area)})
              </div>
              ${renderStageFeedbackBoard(focusedRow.feedbackList)}
            </div>
          ` : ""}
        </div>
      `;
    } else if (curSlide.kind === "rank3_score" || curSlide.kind === "rank3_reveal") {
      // Overall Rank 3 — Same-Slide Progressive Bronze Reveal
      const row = curSlide.row;
      const isRev = curSlide.kind === "rank3_reveal";
      const defTopic = row ? getDefaultTopic(row.group, state.mode) : "";
      stageBodyHtml = `
        <div class="ps-spotlight-slide tier-3">
          ${!isRev ? `
            <div style="text-align:center;margin-bottom:14px">
              <div style="font-size:12.5px;color:#fed7aa;margin-bottom:8px;font-weight:700">🔥 3 กลุ่มสุดท้ายที่ผ่านเข้าสู่รอบชิงอันดับ 1–3:</div>
              <div class="ps-finalist-chips">
                ${data.finalistsNeutral.map((r) => `<span class="ps-finalist-chip">✨ ${esc(r.group.short)}</span>`).join("")}
              </div>
            </div>
          ` : ""}
          <div class="ps-spot-head is-centered" style="${!isRev ? "border-bottom:none;margin-bottom:0;padding-bottom:6px" : ""}">
            <div class="ps-spot-left">
              <div class="ps-spot-badge tier-3" style="font-size:15px;padding:6px 18px">🥉 Overall อันดับที่ 3</div>
              ${isRev ? `
                <h3 class="ps-spot-group-title">${esc(row.group.short)}</h3>
                <div class="ps-spot-area">${esc(row.group.area)} · อ.ที่ปรึกษา: ${esc(row.group.advisors)}</div>
                ${defTopic ? `<div class="ps-spot-topic">📌 ${esc(defTopic)}</div>` : ""}
                <div class="ps-spot-score-inline" style="margin-top:6px">
                  <span class="sub">คะแนนเฉลี่ยรวม:</span>
                  <span class="val">${row && row.mean !== null ? fmtNum(row.mean, 2) : "—"}</span>
                  <span class="sub">/ 100 คะแนน${row && row.level ? ` · ระดับ ${row.level.lv}` : ""}</span>
                </div>
              ` : `
                <div class="ps-score-hero-box" style="margin:14px auto 16px">
                  <div class="ps-score-hero-label">คะแนนเฉลี่ยรวม Overall อันดับที่ 3 (เต็ม 100)</div>
                  <div class="ps-score-hero-num" id="psHeroScoreVal" data-target-score="${row && row.mean !== null ? row.mean : ""}">
                    ${row && row.mean !== null ? fmtNum(row.mean, 2) : "—"}
                  </div>
                  <div class="ps-score-hero-sub">
                    / 100 คะแนน${row && row.level ? ` · ระดับ ${row.level.lv} (${row.level.en})` : ""}
                  </div>
                </div>
                <div class="ps-mystery-name-box" style="width:100%">
                  <div class="ps-mystery-name-q">? ? ?</div>
                  <div class="ps-mystery-name-hint">กด <strong>Space / →</strong> หรือปุ่มสีทอง เพื่อเฉลยชื่อกลุ่มเจ้าของรางวัล Overall อันดับที่ 3!</div>
                </div>
              `}
            </div>
          </div>
          ${isRev && row ? `<div class="ps-fb-reveal-wrap">${renderStageFeedbackBoard(row.feedbackList)}</div>` : ""}
        </div>
      `;
    } else if (curSlide.kind === "dual21_scores" || curSlide.kind === "dual21_reveal") {
      // แต้มขึ้นพร้อมกัน -> Next click ชื่อกลุ่มก็ขึ้นพร้อมกัน!
      const r2 = data.top3[1];
      const r1 = data.top3[0];
      const isRev = curSlide.kind === "dual21_reveal";
      const r2Topic = r2 ? getDefaultTopic(r2.group, state.mode) : "";
      const r1Topic = r1 ? getDefaultTopic(r1.group, state.mode) : "";

      const r2CardHtml = `
        <div class="ps-dual-card is-silver is-active-spotlight">
          <div class="ps-spot-badge tier-2" style="font-size:15px;padding:6px 18px">🥈 รองชนะเลิศ · อันดับที่ 2</div>
          ${isRev && r2 ? `
            <h3 class="ps-dual-name">${esc(r2.group.short)}</h3>
            <div class="ps-spot-area" style="font-size:14.5px">${esc(r2.group.area)}</div>
            ${r2Topic ? `<div class="ps-podium-topic" style="max-width:460px">📌 ${esc(r2Topic)}</div>` : ""}
            <div class="ps-spot-score-inline" style="margin-top:6px;padding:8px 20px">
              <span class="val" style="font-size:30px">${r2.mean !== null ? fmtNum(r2.mean, 2) : "—"}</span>
              <span class="sub">/ 100 คะแนน</span>
            </div>
          ` : `
            <div class="ps-score-hero-label" style="margin-top:8px">คะแนนเฉลี่ยรวม อันดับที่ 2 (เต็ม 100)</div>
            <div class="ps-dual-score-big" id="psHeroScoreVal2" data-target-score="${r2 && r2.mean !== null ? r2.mean : ""}">
              ${r2 && r2.mean !== null ? fmtNum(r2.mean, 2) : "—"}
            </div>
            <div class="ps-mystery-name-box" style="margin-top:10px;padding:12px 18px;width:100%">
              <div class="ps-mystery-name-q" style="font-size:24px">? ? ?</div>
            </div>
          `}
        </div>
      `;

      const r1CardHtml = `
        <div class="ps-dual-card is-gold is-active-spotlight">
          <div class="ps-spot-badge tier-1" style="font-size:15px;padding:6px 18px">🥇 ชนะเลิศ · อันดับที่ 1</div>
          ${isRev && r1 ? `
            <h3 class="ps-dual-name" style="color:#fef08a">${esc(r1.group.short)}</h3>
            <div class="ps-spot-area" style="font-size:14.5px">${esc(r1.group.area)}</div>
            ${r1Topic ? `<div class="ps-podium-topic" style="max-width:460px">📌 ${esc(r1Topic)}</div>` : ""}
            <div class="ps-spot-score-inline" style="margin-top:6px;padding:8px 20px">
              <span class="val" style="font-size:30px">${r1.mean !== null ? fmtNum(r1.mean, 2) : "—"}</span>
              <span class="sub">/ 100 คะแนน</span>
            </div>
          ` : `
            <div class="ps-score-hero-label" style="margin-top:8px">คะแนนเฉลี่ยรวม ชนะเลิศ อันดับที่ 1 (เต็ม 100)</div>
            <div class="ps-dual-score-big" id="psHeroScoreVal1" data-target-score="${r1 && r1.mean !== null ? r1.mean : ""}">
              ${r1 && r1.mean !== null ? fmtNum(r1.mean, 2) : "—"}
            </div>
            <div class="ps-mystery-name-box" style="margin-top:10px;padding:12px 18px;width:100%">
              <div class="ps-mystery-name-q" style="font-size:24px">? ? ?</div>
            </div>
          `}
        </div>
      `;

      const activeRow = state.dualFbFocus === 2 ? r2 : r1;
      stageBodyHtml = `
        ${!isRev ? `
          <div style="text-align:center;margin-bottom:14px">
            <div style="font-size:13px;color:#fde68a;margin-bottom:8px;font-weight:700">🔥 2 กลุ่มสุดท้ายที่ชิงอันดับ 2 และชนะเลิศอันดับ 1 — กดคลิกเดียวเพื่อเฉลยชื่อกลุ่มพร้อมกันทั้งคู่!</div>
            <div class="ps-finalist-chips">
              ${data.top2Neutral.map((r) => `<span class="ps-finalist-chip" style="font-size:16px;padding:6px 18px">✨ ${esc(r.group.short)}</span>`).join("")}
            </div>
          </div>
        ` : ""}
        <div class="ps-dual-grid">
          ${r2CardHtml}
          ${r1CardHtml}
        </div>
        ${isRev && r1 && r2 ? `
          <div class="ps-fb-reveal-wrap">
            <div class="ps-dual-fb-tabs ps-no-print">
              <button type="button" class="ps-slide-dot ${state.dualFbFocus === 1 ? "is-current" : ""}" data-dual-fb="1">
                🥇 ข้อเสนอแนะ ชนะเลิศ อันดับที่ 1: ${esc(r1.group.short)}
              </button>
              <button type="button" class="ps-slide-dot ${state.dualFbFocus === 2 ? "is-current" : ""}" data-dual-fb="2">
                🥈 ข้อเสนอแนะ รองชนะเลิศ อันดับที่ 2: ${esc(r2.group.short)}
              </button>
            </div>
            ${renderStageFeedbackBoard(activeRow.feedbackList)}
          </div>
        ` : ""}
      `;
    } else if (curSlide.kind === "finale") {
      const idxR12 = slides.findIndex((s) => s.kind === "dual21_reveal");
      const idxR3 = slides.findIndex((s) => s.kind === "rank3_reveal");

      stageBodyHtml = `
        <div class="ps-cat-summary-grid">
          ${[1, 2, 3].map((pNo) => {
            const aw = data.partWinners[pNo];
            const jumpIdx = slides.findIndex((s) => s.kind === "cat_reveal" && s.partNo === pNo);
            const winText = aw.winners.length
              ? aw.winners.map((w) => w.group.short).join(" & ")
              : "—";
            return `
              <div class="ps-cat-summary-card is-cat-${pNo}" data-jump-step="${jumpIdx}">
                <div class="ps-cat-sum-title">${aw.icon} ${esc(aw.short)}</div>
                <div class="ps-cat-sum-winner">${esc(winText)}</div>
                <div class="ps-cat-sum-score">${aw.score !== null ? fmtNum(aw.score, 2) : "—"} / ${aw.max} คะแนน</div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="ps-podium-grid">
          ${podiumSlotHtml(1, idxR12)}
          ${podiumSlotHtml(0, idxR12)}
          ${podiumSlotHtml(2, idxR3)}
        </div>

        ${data.mid4to6.length ? `
          <div class="ps-honoree-box" style="margin-bottom:12px">
            <div class="ps-honoree-title">
              <span>✨ กลุ่มผลงานดีเด่น — อันดับ 4–6 (${data.mid4to6.length} กลุ่ม · ไม่ระบุลำดับ)</span>
              <span style="font-size:12px;color:#99f6e4;font-weight:600">คลิกการ์ดเพื่อเปิดสไลด์ข้อเสนอแนะ</span>
            </div>
            <div class="ps-honoree-grid">
              ${data.mid4to6.map((r, i) => `
                <div class="ps-honoree-card" style="cursor:pointer;border-color:rgba(45,212,191,0.4)" data-jump-step="${tierFbSlideIdx("mid4to6_fb", i)}">
                  <span class="ps-honoree-badge" style="color:#99f6e4">✨ ผลงานดีเด่น (4–6)</span>
                  <span class="ps-honoree-name">${esc(r.group.short)}</span>
                  <span class="ps-honoree-adv">${esc(r.group.area)}</span>
                  ${state.revealShow4to9Score && r.mean !== null ? `<span class="ps-honoree-score-tag">${fmtNum(r.mean, 2)} / 100 คะแนน</span>` : ""}
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}

        ${data.bottom7to9.length ? `
          <div class="ps-honoree-box">
            <div class="ps-honoree-title">
              <span>🌟 กลุ่มผลงานภาคสนามยอดเยี่ยม — อันดับ 7–9 (${data.bottom7to9.length} กลุ่ม · ไม่ระบุลำดับ)</span>
              <span style="font-size:12px;color:#93c5fd;font-weight:600">คลิกการ์ดเพื่อเปิดสไลด์ข้อเสนอแนะ</span>
            </div>
            <div class="ps-honoree-grid">
              ${data.bottom7to9.map((r, i) => `
                <div class="ps-honoree-card" style="cursor:pointer" data-jump-step="${tierFbSlideIdx("bottom7to9_fb", i)}">
                  <span class="ps-honoree-badge">🌟 ผลงานยอดเยี่ยม (7–9)</span>
                  <span class="ps-honoree-name">${esc(r.group.short)}</span>
                  <span class="ps-honoree-adv">${esc(r.group.area)}</span>
                  ${state.revealShow4to9Score && r.mean !== null ? `<span class="ps-honoree-score-tag">${fmtNum(r.mean, 2)} / 100 คะแนน</span>` : ""}
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      `;
    } else if (curSlide.kind === "epi_ranks9to4_scores") {
      // Epidemiology: Show scores for Ranks 9 down to 4 WITHOUT revealing any group names!
      const rankList = [9, 8, 7, 6, 5, 4];
      stageBodyHtml = `
        <div class="ps-epi-9to4-grid">
          ${rankList.map((rk) => {
            const row = data.rankMap[rk] || null;
            const isMid = rk <= 6;
            const val = row && row.mean !== null ? row.mean : null;
            return `
              <div class="ps-epi-9to4-card ${isMid ? "is-tier-mid" : ""}">
                <span class="ps-epi-9to4-rank">${isMid ? "✨" : "🌟"} อันดับที่ ${rk}</span>
                <div class="ps-epi-9to4-score" id="psHeroScoreVal${rk}" data-target-score="${val !== null ? val : ""}">
                  ${val !== null ? fmtNum(val, 2) : "—"}
                </div>
                <div class="ps-epi-9to4-sub">/ 100 คะแนน · ไม่ระบุชื่อกลุ่ม</div>
              </div>
            `;
          }).join("")}
        </div>
        <div style="text-align:center;font-size:13.5px;color:#cbd5e1;margin-top:4px">
          🔒 แสดงเฉพาะคะแนนเฉลี่ยรวมของอันดับที่ 9–4 โดยไม่เปิดเผยชื่อกลุ่ม · กด <strong>Space / →</strong> เพื่อดูคะแนน 3 อันดับสูงสุด (3 · 2 · 1)
        </div>
      `;
    } else if (curSlide.kind === "epi_top3_scores" || curSlide.kind === "epi_rank3_reveal" || curSlide.kind === "epi_dual21_reveal") {
      // Epidemiology Stepped Olympic Podium (2 left | 1 center tallest | 3 right shortest):
      // Step 1 (epi_top3_scores): Show scores of Ranks 3, 2, 1 first (/100) on stepped 2-1-3 podium with ? ? ? names
      // Step 2 (epi_rank3_reveal): Reveal Rank 3 first on right bronze podium (2 & 1 stay ? ? ?)
      // Step 3 (epi_dual21_reveal): Reveal Rank 1 & Rank 2 simultaneously on center gold & left silver podiums!
      const r1 = data.top3[0];
      const r2 = data.top3[1];
      const r3 = data.top3[2];
      const rev3 = curSlide.kind === "epi_rank3_reveal" || curSlide.kind === "epi_dual21_reveal";
      const rev12 = curSlide.kind === "epi_dual21_reveal";

      const renderPodiumCol = (rankNum, row, isRevealed, isSpotlight, isDimmed) => {
        const meta = rankNum === 1
          ? { cls: "is-gold", badgeCls: "tier-1", badge: "🥇 ชนะเลิศ · อันดับที่ 1", scoreId: "psHeroScoreVal1", nameColor: "color:#fef08a" }
          : rankNum === 2
            ? { cls: "is-silver", badgeCls: "tier-2", badge: "🥈 รองชนะเลิศ · อันดับที่ 2", scoreId: "psHeroScoreVal2", nameColor: "" }
            : { cls: "is-bronze", badgeCls: "tier-3", badge: "🥉 อันดับที่ 3", scoreId: "psHeroScoreVal3", nameColor: "color:#fed7aa" };
        const topic = row ? getDefaultTopic(row.group, state.mode) : "";
        return `
          <div class="ps-epi-podium-col is-col-${rankNum}">
            <div class="ps-dual-card ${meta.cls} ${isSpotlight ? "is-active-spotlight" : ""} ${isDimmed ? "is-dimmed-done" : ""}">
              <div class="ps-spot-badge ${meta.badgeCls}" style="font-size:14.5px;padding:5px 16px">${meta.badge}</div>
              ${isRevealed && row ? `
                <h3 class="ps-dual-name" style="${meta.nameColor}">${esc(row.group.short)}</h3>
                <div class="ps-spot-area" style="font-size:13.5px">${esc(row.group.area)}</div>
                ${topic ? `<div class="ps-podium-topic" style="max-width:320px">📌 ${esc(topic)}</div>` : ""}
                <div class="ps-spot-score-inline" style="margin-top:6px;padding:6px 18px">
                  <span class="val" style="font-size:28px">${row.mean !== null ? fmtNum(row.mean, 2) : "—"}</span>
                  <span class="sub">/ 100 คะแนน</span>
                </div>
              ` : `
                <div class="ps-score-hero-label" style="margin-top:6px">คะแนนเฉลี่ยรวม อันดับที่ ${rankNum} (เต็ม 100)</div>
                <div class="ps-dual-score-big" id="${meta.scoreId}" data-target-score="${row && row.mean !== null ? row.mean : ""}">
                  ${row && row.mean !== null ? fmtNum(row.mean, 2) : "—"}
                </div>
                <div class="ps-score-hero-sub">/ 100 คะแนน</div>
                <div class="ps-mystery-name-box" style="margin-top:8px;padding:10px 14px;width:100%">
                  <div class="ps-mystery-name-q" style="font-size:22px">? ? ?</div>
                </div>
              `}
            </div>
            <div class="ps-epi-pedestal is-ped-${rankNum}" aria-hidden="true">${rankNum}</div>
          </div>
        `;
      };

      // Olympic Podium order left-to-right: 2 (mid height) | 1 (tallest center!) | 3 (shortest right)
      stageBodyHtml = `
        <div class="ps-epi-podium-grid">
          ${renderPodiumCol(2, r2, rev12, rev12, false)}
          ${renderPodiumCol(1, r1, rev12, rev12, false)}
          ${renderPodiumCol(3, r3, rev3, curSlide.kind === "epi_rank3_reveal", rev12)}
        </div>
      `;
    }

    const isStageFsNow = Boolean(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.body.classList.contains("is-stage-fullscreen")
    );

    container.innerHTML = `
      <div class="ps-reveal-controls ps-no-print">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          ${!state.revealDemo ? `
            <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(52,211,153,0.45);color:#6ee7b7;font-size:12.5px;font-weight:700">
              🟢 ซิงค์จริง: ${data.liveGradedCount}/9 กลุ่ม · ${data.totalSubmissions} ใบ (${data.activeJudgesCount} กรรมการ)
            </span>
            <button type="button" class="ps-btn is-sm" id="psResultPullSyncBtn" style="background:#ecfdf5;border-color:#10b981;color:#065f46;font-weight:700" title="ดึงคะแนนล่าสุดจาก Dashboard และทุกช่องทาง (HTTPS 443 + MQTT) ทันที">🔄 ซิงค์คะแนนสดตอนนี้</button>
          ` : ""}
          <button type="button" class="ps-btn is-sm ${state.revealDemo ? "is-primary" : ""}" id="psToggleDemoBtn">
            ${state.revealDemo ? "🧪 กำลังใช้ข้อมูลจำลอง (กดเพื่อกลับคะแนนจริง)" : "🧪 ทดลองโหมด Prototype (ข้อมูลจำลอง 9 กลุ่ม)"}
          </button>
          ${state.revealDemo ? `<button type="button" class="ps-btn is-sm" id="psRerollDemoBtn">🎲 สุ่มข้อมูลตัวอย่างใหม่</button>` : ""}
          ${state.mode !== "epi" ? `
            <button type="button" class="ps-btn is-sm ${state.revealShow4to9Score ? "is-primary" : ""}" data-toggle-4to9-score>
              ${state.revealShow4to9Score ? "👁️ แสดงคะแนนกลุ่ม 4–9 อยู่ (กดเพื่อซ่อน)" : "🙈 ซ่อนคะแนนกลุ่ม 4–9 อยู่ (กด Unhide)"}
            </button>
            <button type="button" class="ps-btn is-sm" id="psToggleJudgeNameBtn">
              ${state.revealShowJudgeNames ? "👁️ แสดงชื่อกรรมการอยู่ (กดเพื่อซ่อน)" : "🙈 ซ่อนชื่อกรรมการบนจอ"}
            </button>
          ` : ""}
          ${renderBgmBarHtml(curSlide.kind, false)}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="font-size:12.5px;color:#94a3b8">ควบคุมสไลด์: <strong style="color:#f8fafc">คลิกขวา/→/Space</strong> ถัดไป · <strong style="color:#f8fafc">คลิกซ้าย/←</strong> ย้อนกลับ</span>
          <button type="button" class="ps-btn is-soft is-sm" id="psFullscreenBtn">
            ${isStageFsNow ? "✕ ออกจากเต็มจอ (Esc)" : "⛶ เต็มจอ (ขึ้นโปรเจกเตอร์)"}
          </button>
        </div>
      </div>

      <div class="ps-reveal-stage" id="psRevealStage">
        <canvas class="ps-confetti-canvas" id="psConfettiCanvas"></canvas>
        <button type="button" class="ps-stage-side-nav is-prev ps-no-print" id="psStagePrevSideBtn" ${step === 0 ? "disabled" : ""} title="สไลด์ก่อนหน้า (← / คลิกฝั่งซ้าย)" aria-label="สไลด์ก่อนหน้า">‹</button>
        <button type="button" class="ps-stage-side-nav is-next ps-no-print" id="psStageNextSideBtn" ${step >= maxStep ? "disabled" : ""} title="สไลด์ถัดไป (→ / Space / คลิกฝั่งขวา)" aria-label="สไลด์ถัดไป">›</button>
        <div class="ps-reveal-viewport" id="psRevealViewport">
          <div class="ps-reveal-inner" id="psRevealInner">
            <div class="ps-slide-bar ps-no-print">
              <span class="ps-slide-counter">สไลด์ ${step + 1} / ${slides.length}</span>
              <div class="ps-slide-dots">
                ${phaseDefs.map((p, pIdx) => {
                  const targetIdx = slides.findIndex((s) => s.phase === p.id);
                  const isCur = p.id === curSlide.phase;
                  const isDone = pIdx < curPhaseIdx;
                  return `
                    <button type="button" class="ps-slide-dot ${isCur ? "is-current" : (isDone ? "is-done" : "")}" data-jump-step="${targetIdx}">
                      ${esc(p.label)}
                    </button>
                  `;
                }).join("")}
              </div>
            </div>

            <div class="ps-reveal-header">
              <div class="ps-reveal-kicker">
                ${state.revealDemo ? "🧪 PROTOTYPE DEMO" : "🔴 LIVE SYNCED WITH SCORING APP"} · RACM 303 (2569) · ${esc(mObj.formName)}
              </div>
              <h2 class="ps-reveal-title">${headTitleHtml}</h2>
              <p class="ps-reveal-sub">${esc(headSub)}</p>
              <button type="button" class="ps-bgm-unlock-pill ps-no-print" id="psBgmUnlockPill" ${bgmNeedsGesture && !state.bgmMuted ? "" : "hidden"}>
                🔊 คลิกที่หน้าจอ หรือกด → / Space เพื่อเริ่มเสียงเพลงอัตโนมัติ
              </button>
            </div>

            ${stageBodyHtml}
          </div>
        </div>

        <div class="ps-stage-footer ps-no-print">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ps-stage-btn" id="psRevResetBtn" ${step === 0 ? "disabled" : ""}>↺ เริ่มใหม่</button>
            <button type="button" class="ps-stage-btn" id="psRevPrevBtn" ${step === 0 ? "disabled" : ""}>← สไลด์ก่อนหน้า</button>
          </div>
          ${renderBgmBarHtml(curSlide.kind, true)}
          <button type="button" class="ps-stage-btn is-cta" id="psRevNextBtn" ${step >= maxStep ? "disabled" : ""}>
            ${esc(nextCta)}
          </button>
        </div>
      </div>
    `;

    // Sync Stage Soundtracks (Autoplay + Loop + Play/Pause + Volume: 4 native MP3 tracks)
    syncStageBgm(curSlide.kind);

    // Bind controls
    const resPullBtn = document.getElementById("psResultPullSyncBtn");
    if (resPullBtn) {
      resPullBtn.addEventListener("click", () => {
        resPullBtn.disabled = true;
        resPullBtn.textContent = "⏳ กำลังซิงค์...";
        const prefix = topicPrefix();
        for (const c of state.mqttClients) {
          if (c && c.connected) {
            try { c.publish(`${prefix}/sync_req`, JSON.stringify({ clientId, ts: Date.now() }), { qos: 0, retain: false }); } catch (_) {}
          }
        }
        Promise.all([pollHttpsRelay("12h"), pollDweetRelay(state.mode)]).then(([, dweetCount]) => {
          const fresh = getRevealDataset(state.mode);
          renderRevealView(false);
          showToast(
            dweetCount > 0
              ? `✅ อัปเดตคะแนนใหม่ ${dweetCount} รายการ! รวม ${fresh.liveGradedCount}/9 กลุ่ม (${fresh.totalSubmissions} ใบจาก ${fresh.activeJudgesCount} กรรมการ)`
              : `🟢 ซิงค์ตรงล่าสุดแล้ว: ${fresh.liveGradedCount}/9 กลุ่ม (${fresh.totalSubmissions} ใบจาก ${fresh.activeJudgesCount} กรรมการ)`
          );
        });
      });
    }

    const enableDemoCta = document.getElementById("psEnableDemoCta");
    if (enableDemoCta) {
      enableDemoCta.addEventListener("click", () => {
        state.revealDemo = true;
        state.revealStep = 0;
        if (!state.demoRows[state.mode]) state.demoRows[state.mode] = generateDemoRows(state.mode);
        updateUrlState();
        renderRevealView();
        showToast("โหลดคะแนนและข้อเสนอแนะจำลอง 9 กลุ่มเรียบร้อย — กด Space หรือปุ่มสีทองเพื่อไล่สไลด์!");
      });
    }

    const toggleDemoBtn = document.getElementById("psToggleDemoBtn");
    if (toggleDemoBtn) {
      toggleDemoBtn.addEventListener("click", () => {
        state.revealDemo = !state.revealDemo;
        state.revealStep = 0;
        if (state.revealDemo && !state.demoRows[state.mode]) {
          state.demoRows[state.mode] = generateDemoRows(state.mode);
        }
        updateUrlState();
        renderRevealView();
      });
    }

    const rerollBtn = document.getElementById("psRerollDemoBtn");
    if (rerollBtn) {
      rerollBtn.addEventListener("click", () => {
        state.demoRows[state.mode] = generateDemoRows(state.mode);
        state.revealStep = 0;
        renderRevealView();
        showToast("สุ่มข้อมูลตัวอย่างชุดใหม่แล้ว!");
      });
    }

    container.querySelectorAll("[data-toggle-4to9-score]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.revealShow4to9Score = !state.revealShow4to9Score;
        renderRevealView(false);
        showToast(state.revealShow4to9Score ? "👁️ แสดงคะแนนกลุ่มอันดับ 4–9 แล้ว" : "🙈 ซ่อนคะแนนกลุ่มอันดับ 4–9 แล้ว");
      });
    });

    container.querySelectorAll("[data-dual-fb]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.dualFbFocus = parseInt(btn.dataset.dualFb, 10) || 1;
        renderRevealView(false);
      });
    });

    const toggleJudgeNameBtn = document.getElementById("psToggleJudgeNameBtn");
    if (toggleJudgeNameBtn) {
      toggleJudgeNameBtn.addEventListener("click", () => {
        state.revealShowJudgeNames = !state.revealShowJudgeNames;
        renderRevealView(false);
      });
    }

    bindBgmBarEvents(container);

    const unlockPillBtn = document.getElementById("psBgmUnlockPill");
    if (unlockPillBtn) {
      unlockPillBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.bgmMuted = false;
        syncStageBgm(curSlide.kind);
      });
    }

    const fsBtn = document.getElementById("psFullscreenBtn");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => {
        const fsTarget = document.documentElement;
        const activeFs = document.fullscreenElement || document.webkitFullscreenElement;
        const isStageClass = document.body.classList.contains("is-stage-fullscreen");
        if (activeFs || isStageClass) {
          document.body.classList.remove("is-stage-fullscreen");
          if (activeFs) {
            if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
          }
          fsBtn.textContent = "⛶ เต็มจอ (ขึ้นโปรเจกเตอร์)";
          requestAnimationFrame(() => fitFullscreenStage());
        } else {
          document.body.classList.add("is-stage-fullscreen");
          fsBtn.textContent = "✕ ออกจากเต็มจอ (Esc)";
          if (fsTarget.requestFullscreen) {
            fsTarget.requestFullscreen().catch(() => {});
          } else if (fsTarget.webkitRequestFullscreen) {
            fsTarget.webkitRequestFullscreen();
          }
          requestAnimationFrame(() => {
            fitFullscreenStage();
            setTimeout(fitFullscreenStage, 120);
          });
        }
      });
    }

    const goNextSlide = () => {
      if (state.revealStep < maxStep) {
        state.revealStep++;
        renderRevealView(true);
      }
    };
    const goPrevSlide = () => {
      if (state.revealStep > 0) {
        state.revealStep--;
        renderRevealView(false);
      }
    };

    container.querySelectorAll("[data-jump-step]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const target = parseInt(btn.dataset.jumpStep, 10);
        if (Number.isNaN(target) || target < 0) return;
        const fx = target > state.revealStep;
        state.revealStep = Math.max(0, Math.min(maxStep, target));
        renderRevealView(fx);
      });
    });

    const resetBtn = document.getElementById("psRevResetBtn");
    if (resetBtn) resetBtn.addEventListener("click", () => { state.revealStep = 0; renderRevealView(false); });
    const prevBtn = document.getElementById("psRevPrevBtn");
    if (prevBtn) prevBtn.addEventListener("click", goPrevSlide);
    const nextBtn = document.getElementById("psRevNextBtn");
    if (nextBtn) nextBtn.addEventListener("click", goNextSlide);
    const sidePrevBtn = document.getElementById("psStagePrevSideBtn");
    if (sidePrevBtn) sidePrevBtn.addEventListener("click", (ev) => { ev.stopPropagation(); goPrevSlide(); });
    const sideNextBtn = document.getElementById("psStageNextSideBtn");
    if (sideNextBtn) sideNextBtn.addEventListener("click", (ev) => { ev.stopPropagation(); goNextSlide(); });

    // Click right side of stage background -> Next slide; Click left side (<=30%) or Right-click -> Back slide
    const stageEl = document.getElementById("psRevealStage");
    if (stageEl) {
      stageEl.addEventListener("click", (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest("button, a, input, textarea, select, [data-jump-step], [data-bgm-bar], [data-dual-fb], [data-toggle-4to9-score], .ps-stage-footer")) {
          return;
        }
        const rect = stageEl.getBoundingClientRect();
        const relX = rect.width > 0 ? (ev.clientX - rect.left) / rect.width : 0.5;
        if (relX <= 0.3) {
          goPrevSlide();
        } else {
          goNextSlide();
        }
      });
      stageEl.addEventListener("contextmenu", (ev) => {
        if (ev.target && ev.target.closest && ev.target.closest("input, textarea, select")) return;
        ev.preventDefault();
        goPrevSlide();
      });
    }

    // Fit stage cleanly into the #panel-6bb-matched upper ~76vh fullscreen projection area
    requestAnimationFrame(() => fitFullscreenStage());

    // Trigger animations on forward transitions
    if (triggerFx) {
      if (curSlide.kind === "epi_ranks9to4_scores") {
        for (const rk of [9, 8, 7, 6, 5, 4]) {
          const row = data.rankMap[rk];
          if (row && row.mean !== null) {
            animateScoreCount(document.getElementById(`psHeroScoreVal${rk}`), row.mean);
          }
        }
      } else if (curSlide.kind === "epi_top3_scores") {
        if (data.top3[2] && data.top3[2].mean !== null) {
          animateScoreCount(document.getElementById("psHeroScoreVal3"), data.top3[2].mean);
        }
        if (data.top3[1] && data.top3[1].mean !== null) {
          animateScoreCount(document.getElementById("psHeroScoreVal2"), data.top3[1].mean);
        }
        if (data.top3[0] && data.top3[0].mean !== null) {
          animateScoreCount(document.getElementById("psHeroScoreVal1"), data.top3[0].mean);
        }
      } else if (curSlide.kind === "epi_rank3_reveal") {
        launchConfetti("bronze");
      } else if (curSlide.kind === "epi_dual21_reveal") {
        launchConfetti("gold");
      } else if (curSlide.kind === "cat_score" && curSlide.award && curSlide.award.score !== null) {
        animateScoreCount(document.getElementById("psHeroScoreVal"), curSlide.award.score);
      } else if (curSlide.kind === "cat_reveal") {
        launchConfetti(`cat${curSlide.partNo}`);
      } else if (curSlide.kind === "rank3_score" && curSlide.row && curSlide.row.mean !== null) {
        animateScoreCount(document.getElementById("psHeroScoreVal"), curSlide.row.mean);
      } else if (curSlide.kind === "rank3_reveal") {
        launchConfetti("bronze");
      } else if (curSlide.kind === "dual21_scores") {
        if (data.top3[1] && data.top3[1].mean !== null) {
          animateScoreCount(document.getElementById("psHeroScoreVal2"), data.top3[1].mean);
        }
        if (data.top3[0] && data.top3[0].mean !== null) {
          animateScoreCount(document.getElementById("psHeroScoreVal1"), data.top3[0].mean);
        }
      } else if (curSlide.kind === "dual21_reveal") {
        launchConfetti("gold");
      }
    }
  }

  // ========================================================================
  // VIEW 3: FULL 5-LEVEL RUBRIC & SCHEDULE REFERENCE
  // ========================================================================
  function renderRubricView() {
    const container = document.getElementById("viewRubric");
    const mObj = getModeObj();

    container.innerHTML = `
      <div class="ps-card">
        <div class="ps-card-head">
          <h2 class="ps-card-title">📖 เกณฑ์การประเมินฉบับเต็ม 5 ระดับ — ${esc(mObj.title)} (${esc(mObj.formName)})</h2>
          <span style="font-size:13px;font-weight:700;color:var(--accent)">${esc(mObj.weights)}</span>
        </div>
        <p style="margin:0 0 12px;font-size:13.5px;color:var(--ink-muted)">
          อ้างอิงเอกสารฉบับปรับปรุง <strong>NI Revised - 26.12.2026</strong> · กรณีไม่ปรากฏองค์ประกอบในหัวข้อใดเลยสามารถพิจารณาให้ <strong>0 คะแนน</strong> เป็นกรณีพิเศษได้
        </p>
        <div class="ps-table-wrap">
          <table class="ps-table ps-rubric-table">
            <thead>
              <tr>
                <th style="min-width:210px">หัวข้อการประเมิน</th>
                <th style="width:60px;text-align:center">เต็ม</th>
                <th style="background:var(--lv1-bg);color:var(--lv1-fg);min-width:170px">ระดับ 1<br>Emerging</th>
                <th style="background:var(--lv2-bg);color:var(--lv2-fg);min-width:170px">ระดับ 2<br>Developing</th>
                <th style="background:var(--lv3-bg);color:var(--lv3-fg);min-width:170px">ระดับ 3<br>Competent</th>
                <th style="background:var(--lv4-bg);color:var(--lv4-fg);min-width:170px">ระดับ 4<br>Proficient</th>
                <th style="background:var(--lv5-bg);color:var(--lv5-fg);min-width:170px">ระดับ 5<br>Exemplary</th>
              </tr>
            </thead>
            <tbody>
              ${mObj.criteria.map((c) => `
                <tr>
                  <td><strong>${esc(c.title)}</strong><br><small style="color:var(--ink-soft)">${esc(c.subtitle)}</small></td>
                  <td style="text-align:center"><strong>${c.max}</strong></td>
                  ${c.bands.map((b) => `<td><strong>[${b.range[0] === b.range[1] ? b.range[0] : `${b.range[0]}–${b.range[1]}`}]</strong> ${esc(b.desc)}</td>`).join("")}
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr>
                <td>รวมคะแนนทั้งหมด (ระดับภาพรวม)</td>
                <td style="text-align:center">100</td>
                <td>ระดับ 1: ≤ 20</td>
                <td>ระดับ 2: 21–40</td>
                <td>ระดับ 3: 41–60</td>
                <td>ระดับ 4: 61–80</td>
                <td>ระดับ 5: 81–100</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="ps-card">
        <h3 class="ps-card-title" style="margin-bottom:10px">⏱️ กำหนดการนำเสนอ 9 กลุ่มพื้นที่ & สัญญาณเตือนเวลา</h3>
        <p style="margin:0 0 10px;padding:10px 12px;border-radius:8px;background:#f0f9ff;color:#0c4a6e;font-weight:600;font-size:13.5px">${esc(mObj.signals)}</p>
        <p style="margin:0 0 12px;padding:10px 12px;border-radius:8px;background:#fefce8;color:#713f12;font-weight:600;font-size:13.5px">🤖 AI Declaration: ${esc(mObj.aiNote)}</p>
        <div class="ps-table-wrap">
          <table class="ps-table">
            <thead>
              <tr>
                <th>ลำดับ</th>
                <th class="is-left">พื้นที่ภาคสนาม</th>
                ${state.mode === "hs" ? `<th class="is-left">หัวข้อนำเสนอ (ระบบสุขภาพ · 29 ธ.ค. 69)</th>` : ""}
                <th class="is-left">อาจารย์ที่ปรึกษาประจำกลุ่ม</th>
                <th>เวลา (${esc(mObj.formName)})</th>
              </tr>
            </thead>
            <tbody>
              ${getOrderedGroups(state.mode).map((g) => {
                const ord = getDisplayOrder(g, state.mode);
                const rowHtml = `
                  <tr>
                    <td><strong>ลำดับที่ ${ord}</strong></td>
                    <td class="is-left"><strong>${esc(g.short)}</strong><br><small style="color:var(--ink-soft)">${esc(g.area)} (${g.students} คน)</small></td>
                    ${state.mode === "hs" ? `<td class="is-left" style="max-width:360px">${esc(g.hsTopic || "—")}</td>` : ""}
                    <td class="is-left">${esc(g.advisors)}</td>
                    <td style="font-family:var(--font-mono);font-weight:700;white-space:nowrap">${esc(state.mode === "hs" ? g.hsTime : g.epiTime)} น.</td>
                  </tr>
                `;
                if (state.mode === "hs" && g.hsOrder === 6) {
                  return rowHtml + `<tr class="ps-lunch-row"><td colspan="5">🍽️ พักรับประทานอาหารกลางวัน · 12.00–13.30 น.</td></tr>`;
                }
                if (state.mode === "epi" && g.epiOrder === 5) {
                  return rowHtml + `<tr class="ps-lunch-row"><td colspan="4">☕ พักเบรก · 10.35–10.50 น.</td></tr>`;
                }
                return rowHtml;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ========================================================================
  // VIEW 4: PER-FACULTY & PER-GROUP DIRECT GITHUB LINKS DIRECTORY
  // ========================================================================
  function renderLinksView() {
    const container = document.getElementById("viewLinks");
    const mObj = getModeObj();
    const orderedGroups = getOrderedGroups(state.mode);
    const sessParam = state.sessionType === "test" ? "&session=test" : "";
    const dashHsUrl = `${PROD_DASHBOARD_URL}?mode=hs${sessParam}`;
    const dashEpiUrl = `${PROD_DASHBOARD_URL}?mode=epi${sessParam}`;
    const resultUrl = `${PROD_RESULT_URL}?mode=${state.mode}${sessParam}`;

    container.innerHTML = `
      <div class="ps-card">
        <div class="ps-card-head">
          <h2 class="ps-card-title">🔗 ลิงก์ให้คะแนนรายอาจารย์ &amp; แยกรายกลุ่ม — ${esc(mObj.title)} (${esc(mObj.formName)})</h2>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ps-btn is-primary" id="psCopyAllLineBtn">📋 คัดลอกรวมลิงก์ทุกท่านส่ง LINE</button>
            <button type="button" class="ps-btn is-soft" id="psCopyDashLinkBtn">📊 คัดลอกลิงก์สรุปคะแนนสด</button>
          </div>
        </div>
        <p style="margin:0 0 12px;font-size:14px;color:var(--ink-muted)">
          อาจารย์แต่ละท่านมีทั้ง <strong>ลิงก์รวมส่วนตัว</strong> และ <strong>ลิงก์ตรงแยกสำหรับแต่ละกลุ่ม (เรียงตามลำดับขึ้นนำเสนอจริง)</strong> — กดสลับหมวด <strong>ระบบสุขภาพ (3A) / ระบาดวิทยา (4A)</strong> ที่แถบด้านบนเพื่อสลับชุดลิงก์ได้ทันทีครับ
        </p>

        <div style="padding:12px 14px;border-radius:10px;background:var(--accent-soft);border:1px solid var(--accent-border);margin-bottom:14px">
          <div style="font-weight:700;color:var(--accent);font-size:13.5px">📣 ส่งลิงก์รายกลุ่มเข้ากลุ่ม LINE อาจารย์ (เรียงตามลำดับขึ้นนำเสนอ · กดปุ่มกลุ่มที่กำลังจะขึ้นนำเสนอ → คัดลอกลิงก์ครบทุกกรรมการทันที):</div>
          <div class="ps-broadcast-strip">
            ${orderedGroups.map((g) => {
              const ord = getDisplayOrder(g, state.mode);
              const topicAttr = getDefaultTopic(g, state.mode);
              return `
                <button type="button" class="ps-btn is-sm" data-copy-group-broadcast="${g.id}" ${topicAttr ? `title="${esc(topicAttr)}"` : ""}>
                  📋 ${ord}. ${esc(g.short)} (${esc(state.mode === "hs" ? g.hsTime : g.epiTime)})
                </button>
              `;
            }).join("")}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-bottom:16px">
          <div style="padding:10px 14px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0">
            <div style="font-weight:700;color:#1b4332;font-size:13px;margin-bottom:3px">📊 สรุปคะแนนสด (หน้าอาจารย์) — ระบบสุขภาพ (3A)</div>
            <div class="ps-fac-url-preview">${esc(dashHsUrl)}</div>
          </div>
          <div style="padding:10px 14px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe">
            <div style="font-weight:700;color:#1e3a5f;font-size:13px;margin-bottom:3px">📊 สรุปคะแนนสด (หน้าอาจารย์) — ระบาดวิทยา (4A)</div>
            <div class="ps-fac-url-preview">${esc(dashEpiUrl)}</div>
          </div>
          <div style="padding:10px 14px;border-radius:10px;background:#fefce8;border:1px solid #fde047">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:3px">
              <span style="font-weight:700;color:#854d0e;font-size:13px">🏆 หน้าจอประกาศผลแยก (ขึ้นโปรเจกเตอร์ · ซิงค์สด)</span>
              <a href="${esc(buildResultPageHref())}" target="_blank" rel="noopener" style="font-size:12px;font-weight:700;color:#a16207">เปิด ↗</a>
            </div>
            <div class="ps-fac-url-preview">${esc(resultUrl)}</div>
          </div>
        </div>

        <div class="ps-links-grid">
          ${FACULTY.map((f) => {
            return `
              <div class="ps-fac-link-card">
                <div class="ps-fac-card-top">
                  ${avatarHtml(f)}
                  <div style="min-width:0;flex:1">
                    <div class="ps-judge-name" style="font-size:15px">${esc(f.full)}</div>
                    <div class="ps-judge-sub">
                      <span class="${f.ownGroups.length ? "ps-own-badge" : "ps-all-badge"}">${esc(f.ownLabel)}</span>
                    </div>
                  </div>
                </div>

                <div style="font-size:12px;font-weight:700;color:var(--ink-muted)">ลิงก์ให้คะแนนรายกลุ่ม (${esc(mObj.formName)} · เรียงตามลำดับนำเสนอ) — กดเปิดหรือกด 📋:</div>
                <div class="ps-group-link-grid">
                  ${orderedGroups.map((g) => {
                    const ord = getDisplayOrder(g, state.mode);
                    const isOwn = f.ownGroups.includes(g.id);
                    if (isOwn) {
                      return `<div class="ps-gl-item is-own" title="อาจารย์ประจำกลุ่ม — งดประเมินกลุ่มตนเอง">${ord}. งดประเมิน</div>`;
                    }
                    const gUrl = `${PROD_BASE_URL}?mode=${state.mode}&judge=${f.slug}&group=${g.id}${sessParam}`;
                    return `
                      <div class="ps-gl-item">
                        <a class="ps-gl-a" href="${esc(gUrl)}" data-jump-fac="${f.slug}" data-jump-group="${g.id}" title="เปิดหน้าลงคะแนน ${esc(f.short)} · ${esc(getGroupSlotLong(g))} ${esc(g.short)}">${ord}. ${esc(g.short)}</a>
                        <button type="button" class="ps-gl-copy" data-copy-single-url="${esc(gUrl)}" data-copy-label="${esc(f.short)} · ${esc(getGroupSlotLabel(g))} (${esc(g.short)})" title="คัดลอกลิงก์${esc(getGroupSlotLong(g))}">📋</button>
                      </div>
                    `;
                  }).join("")}
                </div>

                <div class="ps-fac-card-btns">
                  <button type="button" class="ps-btn is-primary is-sm" data-open-fac="${f.slug}">เปิดหน้าลงคะแนน</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-jump-fac]").forEach((a) => {
      a.addEventListener("click", (ev) => {
        if (IS_RESULT_PAGE || IS_DASHBOARD_PAGE) {
          ev.preventDefault();
          const gid = parseInt(a.dataset.jumpGroup, 10) || orderedGroups[0].id;
          window.open(`present-score.html?mode=${state.mode}&judge=${a.dataset.jumpFac}&group=${gid}${sessParam}`, "_blank", "noopener");
          return;
        }
        ev.preventDefault();
        state.judgeSlug = a.dataset.jumpFac;
        state.activeGroup = parseInt(a.dataset.jumpGroup, 10) || orderedGroups[0].id;
        state.view = "score";
        publishPresence();
        renderAll();
      });
    });

    container.querySelectorAll("[data-copy-single-url]").forEach((btn) => {
      btn.addEventListener("click", () => {
        copyText(btn.dataset.copySingleUrl, `คัดลอกลิงก์ ${btn.dataset.copyLabel} แล้ว!`);
      });
    });

    container.querySelectorAll("[data-open-fac]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (IS_RESULT_PAGE || IS_DASHBOARD_PAGE) {
          window.open(`present-score.html?mode=${state.mode}&judge=${btn.dataset.openFac}${sessParam}`, "_blank", "noopener");
          return;
        }
        state.judgeSlug = btn.dataset.openFac;
        ensureValidActiveGroup();
        state.view = "score";
        publishPresence();
        renderAll();
      });
    });

    container.querySelectorAll("[data-copy-fac-groups]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = getFaculty(btn.dataset.copyFacGroups);
        if (!f) return;
        const lines = [
          `📋 ลิงก์ให้คะแนนนำเสนอ ${mObj.title} (${mObj.formName}) — แยกรายกลุ่ม (เรียงตามลำดับนำเสนอ)`,
          `สำหรับ ${f.full}`,
          `(${f.ownGroups.length ? "ประเมินข้ามกลุ่ม: งดประเมิน" + f.ownLabel : "ประเมินครบทั้ง 9 กลุ่มพื้นที่"})`,
          ``
        ];
        for (const g of orderedGroups) {
          const ord = getDisplayOrder(g, state.mode);
          const defTopic = getDefaultTopic(g, state.mode);
          if (f.ownGroups.includes(g.id)) {
            lines.push(`${ord}. ${g.short}: งดประเมิน (กลุ่มของตนเอง)`);
          } else {
            const t = state.mode === "hs" ? g.hsTime : g.epiTime;
            lines.push(`${ord}. ${g.short} (${t} น.)${defTopic ? ` — ${defTopic}` : ""}`);
            lines.push(`   ${PROD_BASE_URL}?mode=${state.mode}&judge=${f.slug}&group=${g.id}${sessParam}`);
          }
        }
        copyText(lines.join("\n"), `คัดลอกลิงก์ครบทุกกลุ่มของ ${f.short} (${mObj.formName}) แล้ว!`);
      });
    });

    container.querySelectorAll("[data-copy-fac-line]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = getFaculty(btn.dataset.copyFacLine);
        if (!f) return;
        const msg = [
          `📋 ลิงก์ลงคะแนนนำเสนอภาคสนาม RACM 303 (Real-Time)`,
          `สำหรับ ${f.full}`,
          `(${f.ownGroups.length ? "ระบบประเมินข้ามกลุ่ม: งดประเมิน" + f.ownLabel : "ประเมินครบทั้ง 9 กลุ่มพื้นที่"})`,
          ``,
          `🏥 ระบบสุขภาพ (ฟอร์ม 3A · อ. 29 ธ.ค. · 08.30–15.30 น.):`,
          `${PROD_BASE_URL}?mode=hs&judge=${f.slug}${sessParam}`,
          ``,
          `📊 ระบาดวิทยา (ฟอร์ม 4A · พ. 30 ธ.ค.):`,
          `${PROD_BASE_URL}?mode=epi&judge=${f.slug}${sessParam}`
        ].join("\n");
        copyText(msg, `คัดลอกข้อความ LINE ของ ${f.short} แล้ว!`);
      });
    });

    container.querySelectorAll("[data-copy-group-broadcast]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const gid = parseInt(btn.dataset.copyGroupBroadcast, 10);
        const g = GROUPS.find((x) => x.id === gid);
        if (!g) return;
        const t = state.mode === "hs" ? g.hsTime : g.epiTime;
        const defTopic = getDefaultTopic(g, state.mode);
        const lines = [
          `🎯 ลิงก์ลงคะแนน — ${getGroupSlotLong(g)}: ${g.short} (${g.area} · ${t} น.)`,
          ...(defTopic ? [`📌 หัวข้อ: ${defTopic}`] : []),
          `หมวด ${mObj.title} (${mObj.formName}) · อาจารย์ประจำกลุ่ม: ${g.advisors} (งดประเมิน)`,
          ``
        ];
        for (const f of FACULTY) {
          if (f.ownGroups.includes(gid)) continue;
          lines.push(`• ${f.short}: ${PROD_BASE_URL}?mode=${state.mode}&judge=${f.slug}&group=${gid}${sessParam}`);
        }
        copyText(lines.join("\n"), `คัดลอกลิงก์ ${getGroupSlotLabel(g)} (${g.short}) ครบทุกกรรมการสำหรับส่ง LINE แล้ว!`);
      });
    });

    document.getElementById("psCopyDashLinkBtn").addEventListener("click", () => {
      copyText(state.mode === "hs" ? dashHsUrl : dashEpiUrl, `คัดลอกลิงก์หน้าสรุปคะแนน (${mObj.formName}) แล้ว!`);
    });

    document.getElementById("psCopyAllLineBtn").addEventListener("click", () => {
      const lines = [
        `📋 ลิงก์ให้คะแนนนำเสนอภาคสนาม RACM 303 (2569) — คิดคะแนน Real-Time`,
        `(${mObj.title} · ${mObj.formName})`,
        `⚠️ ระบบล็อกกลุ่มที่อาจารย์เป็นที่ปรึกษาให้อัตโนมัติ (ประเมินข้ามกลุ่ม)`,
        ``
      ];
      for (const f of FACULTY) {
        lines.push(`• ${f.short}: ${PROD_BASE_URL}?mode=${state.mode}&judge=${f.slug}${sessParam}`);
      }
      lines.push(``);
      lines.push(`📊 ตารางสรุปคะแนนสด (Anonymized · Real-Time):`);
      lines.push(`${PROD_DASHBOARD_URL}?mode=${state.mode}${sessParam}`);
      lines.push(`🏆 เวทีประกาศผลคะแนน (Live):`);
      lines.push(`${PROD_RESULT_URL}?mode=${state.mode}${sessParam}`);
      copyText(lines.join("\n"), `คัดลอกรวมลิงก์ทุกท่าน (${mObj.formName}) สำหรับส่ง LINE แล้ว!`);
    });
  }

  // ========================================================================
  // Export / Import / Clipboard
  // ========================================================================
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
    try { document.execCommand("copy"); showToast(successMsg); } catch (_) { showToast("ไม่สามารถคัดลอกอัตโนมัติได้"); }
    document.body.removeChild(ta);
  }

  function csvEsc(v) {
    const s = String(v == null ? "" : v);
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function exportDashboardCsv(modeId) {
    const mObj = getModeObj(modeId);
    const agg = aggregateDashboard(modeId);
    const p1 = mObj.criteria.filter((c) => c.part === 1);
    const p2 = mObj.criteria.filter((c) => c.part === 2);
    const p3 = mObj.criteria.filter((c) => c.part === 3);

    const rows = [];
    rows.push([`RACM 303 (2569) - สรุปคะแนนนำเสนอ ${mObj.title} (${mObj.formName})`]);
    rows.push([`ส่งออกเมื่อ: ${new Date().toLocaleString("th-TH")}`]);
    rows.push([]);
    rows.push([
      modeId === "hs" ? "ลำดับนำเสนอ" : "กลุ่ม", "พื้นที่ภาคสนาม",
      ...(modeId === "hs" ? ["หัวข้อนำเสนอ"] : []),
      "อาจารย์ประจำกลุ่ม", "จำนวนผู้ประเมิน (N)",
      ...p1.map((c) => `${c.short} (/${c.max})`), `รวมส่วน 1 (/${mObj.partMax[1]})`,
      ...p2.map((c) => `${c.short} (/${c.max})`),
      ...p3.map((c) => `${c.short} (/${c.max})`), `รวมส่วน 3 (/${mObj.partMax[3]})`,
      "เฉลี่ยรวม (/100)", "SD", "Min", "Max", "ระดับภาพรวม", "อันดับ"
    ]);
    for (const r of agg.groupRows) {
      rows.push([
        getDisplayOrder(r.group, modeId), r.group.area,
        ...(modeId === "hs" ? [r.group.hsTopic || ""] : []),
        r.group.advisors, r.n,
        ...p1.map((c) => r.critAvg[c.code] !== null ? r.critAvg[c.code].toFixed(2) : ""),
        r.partAvg[1] !== null ? r.partAvg[1].toFixed(2) : "",
        ...p2.map((c) => r.critAvg[c.code] !== null ? r.critAvg[c.code].toFixed(2) : ""),
        ...p3.map((c) => r.critAvg[c.code] !== null ? r.critAvg[c.code].toFixed(2) : ""),
        r.partAvg[3] !== null ? r.partAvg[3].toFixed(2) : "",
        r.mean !== null ? r.mean.toFixed(2) : "",
        r.sd !== null ? r.sd.toFixed(2) : "",
        r.min !== null ? fmtNum(r.min) : "",
        r.max !== null ? fmtNum(r.max) : "",
        r.level ? `ระดับ ${r.level.lv} (${r.level.en})` : "",
        r.rank !== null ? r.rank : ""
      ]);
    }
    const isAnon = Boolean(state.anonymizeDashboard);
    const exportJudges = isAnon ? ANON_FACULTY_LIST : FACULTY;
    const jLbl = (f) => (isAnon ? (ANON_JUDGE_LABELS[f.slug] || "กรรมการ") : f.short);
    const fbLbl = (x) => (isAnon ? (ANON_JUDGE_LABELS[x.slug] || "กรรมการ") : x.judge);
    rows.push([]);
    rows.push([isAnon ? "ตารางคะแนนรวมรายกรรมการ (Anonymized)" : "ตารางคะแนนรวมรายกรรมการ (Cross-Evaluator Matrix)"]);
    rows.push([modeId === "hs" ? "ลำดับนำเสนอ" : "กลุ่ม", "พื้นที่", ...exportJudges.map(jLbl), "เฉลี่ยกลุ่ม"]);
    for (const r of agg.groupRows) {
      rows.push([
        getDisplayOrder(r.group, modeId), r.group.short,
        ...exportJudges.map((f) => r.byJudge[f.slug].own ? (isAnon ? "" : "งดประเมิน") : (r.byJudge[f.slug].total !== null ? fmtNum(r.byJudge[f.slug].total) : "")),
        r.mean !== null ? r.mean.toFixed(2) : ""
      ]);
    }
    rows.push([]);
    rows.push(["รวมข้อเสนอแนะเชิงสร้างสรรค์"]);
    rows.push([modeId === "hs" ? "ลำดับนำเสนอ" : "กลุ่ม", "พื้นที่", "สิ่งที่ทำได้ดี", "สิ่งที่อาจยังทำได้ไม่ดีมากนัก", "สิ่งที่สามารถพัฒนาต่อยอดได้"]);
    for (const r of agg.groupRows) {
      rows.push([
        getDisplayOrder(r.group, modeId), r.group.area,
        r.feedbackList.good.map((x) => `• ${fbLbl(x)}: ${x.text}`).join("\n"),
        r.feedbackList.gap.map((x) => `• ${fbLbl(x)}: ${x.text}`).join("\n"),
        r.feedbackList.next.map((x) => `• ${fbLbl(x)}: ${x.text}`).join("\n")
      ]);
    }

    const csv = "\uFEFF" + rows.map((r) => r.map(csvEsc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RACM303_2569_PresentScore_${modeId.toUpperCase()}_${isAnon ? "ANON_" : ""}${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(isAnon ? "ดาวน์โหลดไฟล์ CSV (ปกปิดชื่อกรรมการ) เรียบร้อย!" : "ดาวน์โหลดไฟล์ CSV (เปิดใน Excel ได้ทันที) เรียบร้อย!");
  }

  function copyDashboardTsv(modeId) {
    const agg = aggregateDashboard(modeId);
    const isAnon = Boolean(state.anonymizeDashboard);
    const exportJudges = isAnon ? ANON_FACULTY_LIST : FACULTY;
    const jLbl = (f) => (isAnon ? (ANON_JUDGE_LABELS[f.slug] || "กรรมการ") : f.short);
    const lines = [];
    lines.push([modeId === "hs" ? "ลำดับนำเสนอ" : "กลุ่ม", "พื้นที่", ...exportJudges.map(jLbl), "เฉลี่ย (/100)", "SD", "ระดับ"].join("\t"));
    for (const r of agg.groupRows) {
      lines.push([
        getDisplayOrder(r.group, modeId), r.group.short,
        ...exportJudges.map((f) => r.byJudge[f.slug].own ? (isAnon ? "" : "งดประเมิน") : (r.byJudge[f.slug].total !== null ? fmtNum(r.byJudge[f.slug].total) : "")),
        r.mean !== null ? r.mean.toFixed(2) : "",
        r.sd !== null ? r.sd.toFixed(2) : "",
        r.level ? `ระดับ ${r.level.lv} (${r.level.en})` : ""
      ].join("\t"));
    }
    copyText(lines.join("\n"), isAnon ? "คัดลอกตาราง TSV (ปกปิดชื่อกรรมการ) แล้ว! วางใน Google Sheets ได้เลย" : "คัดลอกตาราง TSV แล้ว! กดวาง (Ctrl+V) ใน Google Sheets ได้เลย");
  }

  function exportJsonBackup() {
    const payload = {
      app: "RACM303_2569_PresentScore",
      sessionType: state.sessionType,
      exportedAt: new Date().toISOString(),
      entries: state.entries
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RACM303_PresentScore_Backup_${state.sessionType}_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("ดาวน์โหลดไฟล์สำรอง JSON เรียบร้อย!");
  }

  function openImportModal() {
    const modal = document.getElementById("psImportModal");
    if (modal) modal.hidden = false;
  }

  function closeImportModal() {
    const modal = document.getElementById("psImportModal");
    if (modal) modal.hidden = true;
  }

  function mergeImportedPayload(rawText) {
    try {
      const text = String(rawText || "").trim();
      const payloads = [];
      const codeMatches = text.match(/RACM303_SCORE_CODE::[A-Za-z0-9+/=]+/g);
      if (codeMatches && codeMatches.length) {
        for (const tok of codeMatches) {
          payloads.push(decodeScoreCode(tok));
        }
      } else {
        payloads.push(JSON.parse(text));
      }

      let mergedCount = 0;
      const mergedJudges = new Set();
      const judgeModes = new Set();
      for (const parsed of payloads) {
        const src = (parsed && parsed.entries) || parsed;
        if (!src || typeof src !== "object") continue;
        for (const modeId of ["hs", "epi"]) {
          const m = src[modeId] || {};
          for (const judgeSlug of Object.keys(m)) {
            const j = m[judgeSlug] || {};
            for (const gKey of Object.keys(j)) {
              const gId = parseInt(gKey, 10);
              const entry = j[gKey];
              if (gId >= 1 && gId <= 9 && entry && entry.updatedAt) {
                applyIncomingEntry(modeId, judgeSlug, gId, entry, false);
                const fresh = getEntry(modeId, judgeSlug, gId) || entry;
                publishEntryToMqttOnly(modeId, judgeSlug, gId, fresh);
                publishEntryToHttps(modeId, judgeSlug, gId, fresh);
                mergedCount++;
                mergedJudges.add(judgeSlug);
                judgeModes.add(`${modeId}|${judgeSlug}`);
              }
            }
          }
        }
      }
      for (const jm of judgeModes) {
        const [modeId, judgeSlug] = jm.split("|");
        publishJudgeBundleToDweet(modeId, judgeSlug);
      }
      if (!mergedCount) {
        showToast("ไม่พบรายการคะแนนในข้อความที่วาง กรุณาตรวจสอบอีกครั้ง");
        return;
      }
      const ta = document.getElementById("psImportTextarea");
      if (ta) ta.value = "";
      showToast(`✅ รวมคะแนนสำเร็จ ${mergedJudges.size} ท่าน (${mergedCount} กลุ่ม) และซิงค์ขึ้นทุกจอแล้ว!`);
      closeImportModal();
      renderAll();
    } catch (err) {
      showToast("รหัสคะแนนหรือไฟล์ JSON ไม่ถูกต้อง กรุณาวางให้ครบทั้งข้อความแล้วลองใหม่ครับ");
    }
  }

  // ========================================================================
  // Boot
  // ========================================================================
  function init() {
    loadLocalStore();
    ensureValidActiveGroup();
    initBroadcastChannel();

    // Header buttons
    document.querySelectorAll(".ps-mode-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopTimer();
        state.mode = btn.dataset.mode;
        state.revealStep = 0;
        const firstOrdered = getOrderedGroups(state.mode)[0];
        if (firstOrdered) state.activeGroup = firstOrdered.id;
        ensureValidActiveGroup();
        publishPresence();
        pollDweetRelay(state.mode);
        renderAll();
      });
    });

    document.addEventListener("keydown", (ev) => {
      if (state.view !== "reveal") return;
      const ae = document.activeElement;
      if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT")) return;
      if (ev.key === "ArrowRight" || ev.key === " " || ev.key === "PageDown") {
        const data = getRevealDataset(state.mode);
        const slides = buildRevealSlides(data);
        if (state.revealStep < slides.length - 1) {
          ev.preventDefault();
          state.revealStep++;
          renderRevealView(true);
        }
      } else if (ev.key === "ArrowLeft" || ev.key === "PageUp") {
        if (state.revealStep > 0) {
          ev.preventDefault();
          state.revealStep--;
          renderRevealView(false);
        }
      } else if (ev.key === "Escape" && document.body.classList.contains("is-stage-fullscreen")) {
        document.body.classList.remove("is-stage-fullscreen");
        const btn = document.getElementById("psFullscreenBtn");
        if (btn) btn.textContent = "⛶ เต็มจอ (ขึ้นโปรเจกเตอร์)";
        requestAnimationFrame(() => fitFullscreenStage());
      }
    });

    // Cross-tab localStorage sync fallback for dashboard and result tabs (NEVER overwrite active score-entry tab!)
    window.addEventListener("storage", (ev) => {
      if (ev.key === storageKey() && state.view !== "score") {
        loadLocalStore();
        state.lastSyncTime = new Date();
        updateSyncIndicator();
        if (state.view === "dashboard") renderDashboardView();
        else if (state.view === "reveal" && !state.revealDemo) renderRevealView(false);
      }
    });

    // Update fullscreen class, button label, and upper-3/4 auto-fit scale cleanly when entering/exiting fullscreen
    let nativeFsActive = false;
    let nativeFsEnteredAt = 0;
    const onFsChange = () => {
      const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      if (isFs) {
        nativeFsActive = true;
        nativeFsEnteredAt = Date.now();
        document.body.classList.add("is-stage-fullscreen");
      } else if (nativeFsActive) {
        nativeFsActive = false;
        // Only clear Cinema Fullscreen if user actually spent >350ms in native fullscreen (ignores immediate webview bounce-out)
        if (Date.now() - nativeFsEnteredAt > 350) {
          document.body.classList.remove("is-stage-fullscreen");
        }
      }
      const effectiveFs = isFs || document.body.classList.contains("is-stage-fullscreen");
      const btn = document.getElementById("psFullscreenBtn");
      if (btn) {
        btn.textContent = effectiveFs ? "✕ ออกจากเต็มจอ (Esc)" : "⛶ เต็มจอ (ขึ้นโปรเจกเตอร์)";
      }
      requestAnimationFrame(() => {
        fitFullscreenStage();
        setTimeout(fitFullscreenStage, 120);
      });
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    window.addEventListener("resize", () => requestAnimationFrame(fitFullscreenStage));

    document.querySelectorAll(".ps-view-tab[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.view = btn.dataset.view;
        renderAll();
      });
    });

    const sessBtn = document.getElementById("psSessionChip");
    if (sessBtn) {
      sessBtn.addEventListener("click", () => {
        const nextSess = state.sessionType === "live" ? "test" : "live";
        const label = nextSess === "test"
          ? "สลับไปยัง 🧪 โหมดซ้อมทดสอบ (แยกข้อมูลจากห้องจริง 100%)?"
          : "สลับกลับไปยัง 🔴 ห้องประเมินจริง (Live)?";
        if (!confirm(label)) return;
        state.sessionType = nextSess;
        loadLocalStore();
        initBroadcastChannel();
        connectMqtt();
        connectHttpsRelay();
        renderAll();
        showToast(nextSess === "test" ? "เข้าสู่โหมดซ้อมทดสอบแล้ว" : "กลับสู่ห้องประเมินจริง (Live) แล้ว");
      });
    }

    // Import modal events (Dashboard)
    const closeBtn = document.getElementById("psImportCloseBtn");
    if (closeBtn) closeBtn.addEventListener("click", closeImportModal);
    const fileInp = document.getElementById("psImportFile");
    if (fileInp) {
      fileInp.addEventListener("change", (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => mergeImportedPayload(String(reader.result || ""));
        reader.readAsText(f, "utf-8");
        fileInp.value = "";
      });
    }
    const pasteBtn = document.getElementById("psImportPasteBtn");
    if (pasteBtn) {
      pasteBtn.addEventListener("click", () => {
        const ta = document.getElementById("psImportTextarea");
        if (ta && ta.value.trim()) mergeImportedPayload(ta.value.trim());
      });
    }

    // Score-code fallback modal events (Faculty Score Page — for iOS/Safari manual copy)
    const codeCloseBtn = document.getElementById("psCodeCloseBtn");
    if (codeCloseBtn) {
      codeCloseBtn.addEventListener("click", () => {
        const modal = document.getElementById("psCodeModal");
        if (modal) modal.hidden = true;
      });
    }
    const codeSelectCopyBtn = document.getElementById("psCodeSelectCopyBtn");
    if (codeSelectCopyBtn) {
      codeSelectCopyBtn.addEventListener("click", () => {
        const ta = document.getElementById("psCodeOutput");
        if (!ta) return;
        ta.focus();
        ta.select();
        try {
          document.execCommand("copy");
          showToast("✅ คัดลอกรหัสคะแนนเรียบร้อย! นำไปวางส่งในแชทให้ประธานได้เลย");
        } catch (_) {
          showToast("เลือกข้อความทั้งหมดให้แล้ว — กด Copy/คัดลอก บนมือถือแล้วส่งให้ประธานได้เลยครับ");
        }
      });
    }

    // Auto-unlock local HTML5 BGM on the very first click/touch/keypress if browser autoplay policy deferred Slide 1
    if (IS_RESULT_PAGE) {
      document.addEventListener("pointerdown", unlockBgmOnUserGesture, { capture: true });
      document.addEventListener("click", unlockBgmOnUserGesture, { capture: true });
      document.addEventListener("touchend", unlockBgmOnUserGesture, { capture: true });
      document.addEventListener("keydown", unlockBgmOnUserGesture, { capture: true });
      try {
        const warmMid = new Audio(STAGE_BGM_TRACKS.mid.src);
        warmMid.preload = "auto";
        const warmCrown = new Audio(STAGE_BGM_TRACKS.crown.src);
        warmCrown.preload = "auto";
        const warmWinner = new Audio(STAGE_BGM_TRACKS.winner.src);
        warmWinner.preload = "metadata";
      } catch (_e) { /* ignore */ }
    }

    // Auto-rebroadcast saved local scores whenever a phone/laptop wakes up or regains internet!
    window.addEventListener("online", () => {
      connectHttpsRelay();
      if (!IS_DASHBOARD_PAGE && !IS_RESULT_PAGE) {
        setTimeout(() => rebroadcastLocalEntriesToMqtt(true, true), 500);
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        pollHttpsRelay("15m");
        pollDweetRelay(state.mode);
        if (!IS_DASHBOARD_PAGE && !IS_RESULT_PAGE) {
          setTimeout(() => rebroadcastLocalEntriesToMqtt(false, true), 400);
        }
      }
    });

    renderAll();
    connectMqtt();
    connectHttpsRelay();
    // On faculty scoring tabs, automatically push any previously saved localStorage scores over dual Port-443 HTTPS + MQTT on load!
    if (!IS_DASHBOARD_PAGE && !IS_RESULT_PAGE) {
      setTimeout(() => rebroadcastLocalEntriesToMqtt(true, true), 1500);
    }
    setInterval(publishPresence, 20000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
