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
  const GSHEET_URLS = {
    hs: "https://docs.google.com/spreadsheets/d/1uqmTvMWkl3NbLOm9zorMbCNdn1n4oovSNfGIISp6Np4/edit",
    epi: "https://docs.google.com/spreadsheets/d/16l6Q5HUS6seIrEFRx5t546FLr4UhIb9hCj2wtWWu6iw/edit"
  };

  const BROKERS = [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://mqtt.eclipseprojects.io:443/mqtt"
  ];

  const SESSION_KEYS = {
    live: "rm303ay69live",
    test: "rm303ay69test"
  };

  const GROUPS = [
    { id: 1, short: "กุฉินารายณ์", area: "รพร.กุฉินารายณ์ จ.กาฬสินธุ์", advisors: "อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์", hsTime: "08.30–09.05", epiTime: "08.30–08.55", students: 20 },
    { id: 2, short: "ด่านซ้าย", area: "รพร.ด่านซ้าย จ.เลย", advisors: "ผศ. พญ.ฉัฐญาณ์ / อ. พญ.วริษา", hsTime: "09.05–09.40", epiTime: "08.55–09.20", students: 19 },
    { id: 3, short: "ตะกั่วป่า", area: "รพ.ตะกั่วป่า จ.พังงา", advisors: "อ. นพ.ฉัตรชัย อิ่มอารมย์", hsTime: "09.40–10.15", epiTime: "09.20–09.45", students: 18 },
    { id: 4, short: "ท่าวังผา", area: "รพ.ท่าวังผา จ.น่าน", advisors: "อ. นพ.จักรกฤษณ์ เอื้อสุนทรวัฒนา", hsTime: "10.15–10.50", epiTime: "09.45–10.10", students: 18 },
    { id: 5, short: "เพชรบูรณ์ 1", area: "รพ.เพชรบูรณ์ (กลุ่ม 1) จ.เพชรบูรณ์", advisors: "ผศ. นพ.สัมฤทธิ์ / นพ.พีรสิชฌ์", hsTime: "10.50–11.25", epiTime: "10.10–10.35", students: 18 },
    { id: 6, short: "เพชรบูรณ์ 2", area: "รพ.เพชรบูรณ์ (กลุ่ม 2) จ.เพชรบูรณ์", advisors: "อ. นพ.ปวินท์ ศรีวิเชียร", hsTime: "11.25–12.00", epiTime: "10.50–11.15", students: 18 },
    { id: 7, short: "อุบลรัตน์", area: "รพ.อุบลรัตน์ จ.ขอนแก่น", advisors: "อ. นพ.ภูษิต ประคองสาย", hsTime: "13.00–13.35", epiTime: "11.15–11.40", students: 18 },
    { id: 8, short: "ท่าสองยาง", area: "รพ.ท่าสองยาง จ.ตาก", advisors: "ผศ. นพ.วิชช์ / นพ.ภรัณยู", hsTime: "13.35–14.10", epiTime: "11.40–12.05", students: 20 },
    { id: 9, short: "อุ้มผาง", area: "รพ.อุ้มผาง จ.ตาก", advisors: "รศ. พญ.เริงฤดี ปธานวนิช", hsTime: "14.10–14.45", epiTime: "12.05–12.30", students: 20 }
  ];

  const FACULTY = [
    { slug: "nuttawut", short: "อ.ณัฐวุฒิ", full: "อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์ (ประธานรายวิชา)", initials: "ณว", photo: "assets/photos/advisor_nuttawut.jpg", ownGroups: [1], ownLabel: "กลุ่มที่ 1 (กุฉินารายณ์)" },
    { slug: "chathaya", short: "ผศ.ฉัฐญาณ์", full: "ผศ. พญ.ฉัฐญาณ์ วงศ์รัฐนันท์", initials: "ฉญ", photo: "assets/photos/advisor_chathaya.jpg", ownGroups: [2], ownLabel: "กลุ่มที่ 2 (ด่านซ้าย)" },
    { slug: "warisa", short: "อ.วริษา", full: "อ. พญ.วริษา สุนทรวินิต", initials: "วร", photo: "assets/photos/advisor_warisa.jpg", ownGroups: [2], ownLabel: "กลุ่มที่ 2 (ด่านซ้าย)" },
    { slug: "chatchai", short: "อ.ฉัตรชัย", full: "อ. นพ.ฉัตรชัย อิ่มอารมย์", initials: "ฉช", photo: "assets/photos/advisor_chatchai.jpg", ownGroups: [3], ownLabel: "กลุ่มที่ 3 (ตะกั่วป่า)" },
    { slug: "jakkrit", short: "อ.จักรกฤษณ์", full: "อ. นพ.จักรกฤษณ์ เอื้อสุนทรวัฒนา", initials: "จก", photo: "assets/photos/advisor_jakkrit.jpg", ownGroups: [4], ownLabel: "กลุ่มที่ 4 (ท่าวังผา)" },
    { slug: "samrit", short: "ผศ.สัมฤทธิ์", full: "ผศ. นพ.สัมฤทธิ์ ศรีธำรงสวัสดิ์", initials: "สร", photo: "assets/photos/advisor_samrit.jpg", ownGroups: [5], ownLabel: "กลุ่มที่ 5 (เพชรบูรณ์ 1)" },
    { slug: "peerasit", short: "นพ.พีรสิชฌ์", full: "นพ.พีรสิชฌ์ สิทธิรัตน์", initials: "พร", photo: "assets/photos/advisor_peerasit.jpg", ownGroups: [5], ownLabel: "กลุ่มที่ 5 (เพชรบูรณ์ 1)" },
    { slug: "pawin", short: "อ.ปวินท์", full: "อ. นพ.ปวินท์ ศรีวิเชียร", initials: "ปว", photo: "assets/photos/advisor_pawin.jpg", ownGroups: [6], ownLabel: "กลุ่มที่ 6 (เพชรบูรณ์ 2)" },
    { slug: "phusit", short: "อ.ภูษิต", full: "อ. นพ.ภูษิต ประคองสาย", initials: "ภษ", photo: "assets/photos/advisor_phusit.jpg", ownGroups: [7], ownLabel: "กลุ่มที่ 7 (อุบลรัตน์)" },
    { slug: "wich", short: "ผศ.วิชช์", full: "ผศ. นพ.วิชช์ เกษมทรัพย์", initials: "วช", photo: "assets/photos/advisor_wich.jpg", ownGroups: [8], ownLabel: "กลุ่มที่ 8 (ท่าสองยาง)" },
    { slug: "pharanyu", short: "นพ.ภรัณยู", full: "นพ.ภรัณยู โอสถธนากร", initials: "ภร", photo: "assets/photos/advisor_pharanyu.jpg", ownGroups: [8], ownLabel: "กลุ่มที่ 8 (ท่าสองยาง)" },
    { slug: "roengrudee", short: "รศ.เริงฤดี", full: "รศ. พญ.เริงฤดี ปธานวนิช", initials: "รร", photo: "assets/photos/advisor_roengrudee.jpg", ownGroups: [9], ownLabel: "กลุ่มที่ 9 (อุ้มผาง)" },
    { slug: "sawanee", short: "อ.สวนีย์", full: "อ. พญ.สวนีย์ ศรีเจริญธรรม", initials: "สว", photo: "assets/photos/advisor_sawanee.jpg", ownGroups: [], ownLabel: "ไม่ประจำกลุ่มพื้นที่ (ประเมินครบ 9 กลุ่ม)" },
    { slug: "wichai", short: "ศ.วิชัย", full: "ศ. นพ.วิชัย เอกพลากร (อาจารย์อาวุโส)", initials: "วช", photo: "assets/photos/advisor_wichai.jpg", ownGroups: [], ownLabel: "ไม่ประจำกลุ่มพื้นที่ (ประเมินครบ 9 กลุ่ม)" },
    { slug: "guest", short: "กรรมการท่านอื่น", full: "กรรมการผู้ประเมินเพิ่มเติม / วิทยากร", initials: "กม", photo: "", ownGroups: [], ownLabel: "ไม่ประจำกลุ่มพื้นที่ (ประเมินครบ 9 กลุ่ม)" }
  ];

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
      subtitle: "วันอังคารที่ 29 ธันวาคม 2569 · เวลา 08.30–14.45 น. · ห้อง 2C2-03 · กลุ่มละ 35 นาที (นำเสนอ ≤12 + Q&A 20 + สลับกลุ่ม 3 นาที)",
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
      signals: "นาทีที่ 10 (เหลือ 2 นาที): กดกริ่ง 1 ครั้ง · นาทีที่ 12 (หมดเวลานำเสนอ): กดกริ่ง 2 ครั้ง · นาทีที่ 32 (ครบ Q&A 20 นาที): ยกป้าย+กดกริ่ง 2 ครั้ง · พักกลางวัน 12.00–13.00 น. (หลังกลุ่ม 6)",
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
      signals: "ครบ 7 นาที (หมดเวลานำเสนอ): กดกริ่ง 1 ครั้ง · นาทีที่ 23 (เตรียมสลับกลุ่ม 2 นาที): ยกป้ายเตือน · หมดเวลา 25 นาที: ยกป้าย+กดกริ่ง 2 ครั้ง · พักเบรก 10.35–10.50 น. (หลังกลุ่ม 5)",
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

  const state = {
    sessionType: initialSession,
    mode: initialMode === "epi" || initialMode === "hs" ? initialMode : defaultModeByDate(),
    judgeSlug: FACULTY.some((f) => f.slug === initialJudge) ? initialJudge : (localStorage.getItem("racm303_ps_last_judge") || ""),
    view: ["score", "dashboard", "reveal", "rubric", "links"].includes(initialView)
      ? initialView
      : (initialJudge ? "score" : "dashboard"),
    activeGroup: (initialGroup >= 1 && initialGroup <= 9) ? initialGroup : 1,
    compactRubric: false,
    feedbackFilterGroup: 0, // 0 = all groups
    // Award Reveal Stage (Prototype & Live Ceremony)
    revealStep: 0, // 0: Ready | 1: Ranks 4-9 (unranked) | 2: Bronze #3 | 3: Silver #2 | 4: Gold #1 Finale
    revealDemo: initialDemo,
    revealShowTop3Score: false,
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

  // Pick first non-own group if judge is set and activeGroup is their own group
  function ensureValidActiveGroup() {
    const fac = getFaculty(state.judgeSlug);
    if (fac && fac.ownGroups.includes(state.activeGroup)) {
      const next = GROUPS.find((g) => !fac.ownGroups.includes(g.id));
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
        updatedAt: 0
      };
    }
    return state.entries[modeId][judgeSlug][gk];
  }

  function computeEntryStats(modeId, entry) {
    const mObj = getModeObj(modeId);
    const partSum = { 1: 0, 2: 0, 3: 0 };
    const partCount = { 1: 0, 2: 0, 3: 0 };
    let total = 0;
    let filledCount = 0;

    if (entry && entry.scores) {
      for (const c of mObj.criteria) {
        const v = entry.scores[c.code];
        if (typeof v === "number" && !Number.isNaN(v)) {
          partSum[c.part] += v;
          partCount[c.part] += 1;
          total += v;
          filledCount += 1;
        }
      }
    }
    const allCount = mObj.criteria.length;
    return {
      partSum,
      partCount,
      total: filledCount > 0 ? round2(total) : null,
      filledCount,
      allCount,
      isComplete: filledCount === allCount,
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
      judgeStats[f.slug] = { totals: [], graded: 0, expected: 9 - f.ownGroups.length };
    }

    for (const g of GROUPS) {
      const critBuckets = {};
      for (const c of mObj.criteria) critBuckets[c.code] = [];
      const pBuckets = { 1: [], 2: [], 3: [] };
      const totalBucket = [];
      const byJudge = {};
      const feedbackList = { good: [], gap: [], next: [] };

      for (const f of FACULTY) {
        if (f.ownGroups.includes(g.id)) {
          byJudge[f.slug] = { own: true, total: null, complete: false };
          continue;
        }
        const entry = getEntry(modeId, f.slug, g.id);
        const st = computeEntryStats(modeId, entry);
        byJudge[f.slug] = { own: false, total: st.total, complete: st.isComplete, filled: st.filledCount };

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
        if (entry && entry.feedback) {
          if (entry.feedback.good && entry.feedback.good.trim()) {
            feedbackList.good.push({ judge: f.short, text: entry.feedback.good.trim() });
          }
          if (entry.feedback.gap && entry.feedback.gap.trim()) {
            feedbackList.gap.push({ judge: f.short, text: entry.feedback.gap.trim() });
          }
          if (entry.feedback.next && entry.feedback.next.trim()) {
            feedbackList.next.push({ judge: f.short, text: entry.feedback.next.trim() });
          }
        }
      }

      const critAvg = {};
      for (const c of mObj.criteria) critAvg[c.code] = calcMean(critBuckets[c.code]);
      const mean = calcMean(totalBucket);
      groupRows.push({
        group: g,
        n: totalBucket.length,
        critAvg,
        partAvg: { 1: calcMean(pBuckets[1]), 2: calcMean(pBuckets[2]), 3: calcMean(pBuckets[3]) },
        mean,
        sd: calcSD(totalBucket),
        min: totalBucket.length ? Math.min(...totalBucket) : null,
        max: totalBucket.length ? Math.max(...totalBucket) : null,
        level: getOverallLevel(mean),
        rank: null,
        byJudge,
        feedbackList
      });
    }

    // Compute ranks (1 = highest mean)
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
    const totalSubmissions = groupRows.reduce((a, r) => a + r.n, 0);
    const gradedGroupsCount = allGroupMeans.length;

    return {
      groupRows,
      judgeStats,
      classMean: calcMean(allGroupMeans),
      totalSubmissions,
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
          // Flush queued offline edits & ask online peers to rebroadcast if needed
          flushDirtyQueue(client);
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
              const rest = topic.slice(`${prefix}/score/`.length).split("/");
              if (rest.length >= 3) {
                const [modeId, judgeSlug, gStr] = rest;
                const groupId = parseInt(gStr, 10);
                if ((modeId === "hs" || modeId === "epi") && groupId >= 1 && groupId <= 9) {
                  applyIncomingEntry(modeId, judgeSlug, groupId, data, false);
                }
              }
            }
          } catch (_) {}
        });

        state.mqttClients.push(client);
      } catch (_) {}
    });
  }

  let rebroadcastCooldown = 0;
  function rebroadcastLocalEntriesToMqtt() {
    const now = Date.now();
    if (now - rebroadcastCooldown < 4000) return;
    rebroadcastCooldown = now;
    // Only re-publish entries edited by this browser's selected judge (or all if on dashboard)
    for (const modeId of ["hs", "epi"]) {
      const m = state.entries[modeId] || {};
      for (const judgeSlug of Object.keys(m)) {
        if (state.judgeSlug && judgeSlug !== state.judgeSlug && state.view !== "dashboard") continue;
        const j = m[judgeSlug] || {};
        for (const gKey of Object.keys(j)) {
          const entry = j[gKey];
          if (entry && entry.updatedAt > 0) {
            publishEntryToMqtt(modeId, judgeSlug, parseInt(gKey, 10), entry);
          }
        }
      }
    }
  }

  function publishEntryToMqtt(modeId, judgeSlug, groupId, entry) {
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
    if (!fac || fac.ownGroups.includes(groupId)) return; // Strict cross-group guard
    if (!incoming || typeof incoming !== "object") return;
    const incTs = Number(incoming.updatedAt) || 0;
    const cur = getEntry(modeId, judgeSlug, groupId);
    const curTs = cur ? (Number(cur.updatedAt) || 0) : 0;

    if (!isLocal && incTs <= curTs) return;

    const cleanEntry = {
      scores: incoming.scores && typeof incoming.scores === "object" ? { ...incoming.scores } : {},
      meta: {
        topic: (incoming.meta && incoming.meta.topic) || "",
        core: Array.isArray(incoming.meta && incoming.meta.core) ? [...incoming.meta.core] : [],
        cross: Array.isArray(incoming.meta && incoming.meta.cross) ? [...incoming.meta.cross] : [],
        outline: Array.isArray(incoming.meta && incoming.meta.outline) ? [...incoming.meta.outline] : [],
        actualTime: (incoming.meta && incoming.meta.actualTime) || "",
        aiDeclaration: (incoming.meta && incoming.meta.aiDeclaration) || ""
      },
      feedback: {
        good: (incoming.feedback && incoming.feedback.good) || "",
        gap: (incoming.feedback && incoming.feedback.gap) || "",
        next: (incoming.feedback && incoming.feedback.next) || ""
      },
      updatedAt: incTs || Date.now()
    };

    if (!state.entries[modeId]) state.entries[modeId] = {};
    if (!state.entries[modeId][judgeSlug]) state.entries[modeId][judgeSlug] = {};
    state.entries[modeId][judgeSlug][String(groupId)] = cleanEntry;
    saveLocalStore();

    if (!isLocal) {
      state.lastSyncTime = new Date();
      updateSyncIndicator();
      if (state.view === "dashboard") {
        renderDashboardView();
      } else if (state.view === "score" && modeId === state.mode && judgeSlug === state.judgeSlug) {
        // Only re-render if user is not currently typing in a textarea/input
        const ae = document.activeElement;
        const isTyping = ae && (ae.tagName === "TEXTAREA" || ae.tagName === "INPUT");
        if (!isTyping) renderScoreView();
        else renderGroupStrip();
      }
    }
  }

  const publishTimers = {};
  function commitLocalEdit(modeId, judgeSlug, groupId) {
    const entry = ensureEntry(modeId, judgeSlug, groupId);
    entry.updatedAt = Date.now();
    saveLocalStore();

    const k = `${modeId}|${judgeSlug}|${groupId}`;
    clearTimeout(publishTimers[k]);
    publishTimers[k] = setTimeout(() => {
      publishEntryToMqtt(modeId, judgeSlug, groupId, entry);
    }, 220);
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

  function updateUrlState() {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("mode", state.mode);
      u.searchParams.set("view", state.view);
      if (state.judgeSlug) u.searchParams.set("judge", state.judgeSlug);
      else u.searchParams.delete("judge");
      if (state.view === "score" && state.judgeSlug) u.searchParams.set("group", String(state.activeGroup));
      else u.searchParams.delete("group");
      if (state.sessionType === "test") u.searchParams.set("session", "test");
      else u.searchParams.delete("session");
      if (state.view === "reveal" && state.revealDemo) u.searchParams.set("demo", "1");
      else u.searchParams.delete("demo");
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

    document.getElementById("psHeaderTitle").textContent = `ตารางให้คะแนนนำเสนอ ${mObj.title} (${mObj.formName})`;
    document.getElementById("psHeaderMeta").textContent = `${mObj.subtitle} · ${mObj.weights}`;

    document.querySelectorAll(".ps-mode-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.mode === state.mode);
    });
    document.querySelectorAll(".ps-view-tab").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.view === state.view);
    });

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

    scoreSec.hidden = state.view !== "score";
    dashSec.hidden = state.view !== "dashboard";
    if (revSec) revSec.hidden = state.view !== "reveal";
    rubSec.hidden = state.view !== "rubric";
    linksSec.hidden = state.view !== "links";
    stickyBar.hidden = !(state.view === "score" && state.judgeSlug);

    if (state.view === "score") renderScoreView();
    if (state.view === "dashboard") renderDashboardView();
    if (state.view === "reveal") renderRevealView();
    if (state.view === "rubric") renderRubricView();
    if (state.view === "links") renderLinksView();
  }

  // ========================================================================
  // VIEW 1: PER-FACULTY SCORING SHEET
  // ========================================================================
  function renderGroupStrip() {
    const container = document.getElementById("psGroupStrip");
    if (!container) return;
    const fac = getFaculty(state.judgeSlug);
    const mObj = getModeObj();

    container.innerHTML = GROUPS.map((g) => {
      const isOwn = fac ? fac.ownGroups.includes(g.id) : false;
      const isActive = state.activeGroup === g.id;
      const slot = state.mode === "hs" ? g.hsTime : g.epiTime;
      let badgeHtml = `<span class="ps-gp-score">ยังไม่กรอก</span>`;
      if (isOwn) {
        badgeHtml = `<span class="ps-gp-score is-own">งดประเมิน</span>`;
      } else if (fac) {
        const st = computeEntryStats(state.mode, getEntry(state.mode, fac.slug, g.id));
        if (st.isComplete) {
          badgeHtml = `<span class="ps-gp-score is-done">${fmtNum(st.total)}/100 ✓</span>`;
        } else if (st.total !== null) {
          badgeHtml = `<span class="ps-gp-score is-partial">${fmtNum(st.total)} (${st.filledCount}/${st.allCount})</span>`;
        }
      }
      return `
        <button type="button" class="ps-group-pill ${isActive ? "is-active" : ""} ${isOwn ? "is-own" : ""}" data-group-id="${g.id}">
          <div class="ps-gp-top">
            <span class="ps-gp-num">กลุ่ม ${g.id}</span>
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

  function renderStickyBar() {
    const fac = getFaculty(state.judgeSlug);
    const bar = document.getElementById("psStickyBar");
    if (!fac || state.view !== "score") {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const mObj = getModeObj();
    const g = GROUPS.find((x) => x.id === state.activeGroup) || GROUPS[0];
    const isOwn = fac.ownGroups.includes(g.id);

    const metricsEl = document.getElementById("psStickyMetrics");
    const nextBtn = document.getElementById("psNextGroupBtn");

    if (isOwn) {
      metricsEl.innerHTML = `<span class="ps-metric-chip">กลุ่มที่ ${g.id} (${esc(g.short)}) — <strong>งดประเมิน (อาจารย์ประจำกลุ่ม)</strong></span>`;
    } else {
      const entry = getEntry(state.mode, fac.slug, g.id);
      const st = computeEntryStats(state.mode, entry);
      const lvClass = st.level ? `lv-${st.level.lv}` : "lv-0";
      const lvLabel = st.level ? `ระดับ ${st.level.lv} (${st.level.en})` : "ยังไม่กรอกคะแนน";
      metricsEl.innerHTML = `
        <span class="ps-metric-chip">กลุ่ม ${g.id} ${esc(g.short)}</span>
        <span class="ps-metric-chip">ส่วน 1: <strong>${st.partCount[1] ? fmtNum(st.partSum[1]) : "—"}/${mObj.partMax[1]}</strong></span>
        <span class="ps-metric-chip">ส่วน 2: <strong>${st.partCount[2] ? fmtNum(st.partSum[2]) : "—"}/${mObj.partMax[2]}</strong></span>
        <span class="ps-metric-chip">ส่วน 3: <strong>${st.partCount[3] ? fmtNum(st.partSum[3]) : "—"}/${mObj.partMax[3]}</strong></span>
        <span class="ps-total-big">${st.total !== null ? fmtNum(st.total) : "—"}<small style="font-size:13px;color:#94a3b8">/100</small></span>
        <span class="ps-level-pill ${lvClass}">${esc(lvLabel)}</span>
      `;
    }

    // Find next non-own group
    let nextG = null;
    for (let offset = 1; offset <= 9; offset++) {
      const cand = ((g.id - 1 + offset) % 9) + 1;
      if (!fac.ownGroups.includes(cand)) {
        nextG = GROUPS.find((x) => x.id === cand);
        break;
      }
    }
    if (nextG) {
      nextBtn.textContent = `กลุ่มถัดไป: กลุ่ม ${nextG.id} (${nextG.short}) →`;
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
            <button type="button" class="ps-btn is-soft" id="psGoDashBtn">📊 ดูตารางสรุปคะแนนสด (Dashboard)</button>
          </div>
          <p style="margin:0 0 14px;color:var(--ink-muted);font-size:14px;">
            เลือกชื่อของท่านด้านล่าง หรือเปิดผ่านลิงก์เฉพาะตัวของอาจารย์แต่ละท่าน — ระบบจะล็อกกลุ่มที่ท่านเป็นที่ปรึกษาให้อัตโนมัติตามหลักการประเมินข้ามกลุ่ม
          </p>
          <div class="ps-links-grid">
            ${FACULTY.map((f) => {
              const exp = 9 - f.ownGroups.length;
              let done = 0;
              for (const g of GROUPS) {
                if (f.ownGroups.includes(g.id)) continue;
                const st = computeEntryStats(state.mode, getEntry(state.mode, f.slug, g.id));
                if (st.total !== null) done++;
              }
              return `
                <div class="ps-fac-link-card" style="cursor:pointer" data-pick-judge="${f.slug}">
                  <div class="ps-fac-card-top">
                    ${avatarHtml(f)}
                    <div style="min-width:0;flex:1">
                      <div class="ps-judge-name" style="font-size:15px">${esc(f.full)}</div>
                      <div class="ps-judge-sub">
                        <span class="${f.ownGroups.length ? "ps-own-badge" : "ps-all-badge"}">${esc(f.ownLabel)}</span>
                        <span>ลงคะแนนแล้ว ${done}/${exp} กลุ่ม</span>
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
        });
      });
      const goDash = document.getElementById("psGoDashBtn");
      if (goDash) goDash.addEventListener("click", () => { state.view = "dashboard"; renderAll(); });
      return;
    }

    const g = GROUPS.find((x) => x.id === state.activeGroup) || GROUPS[0];
    const isOwn = fac.ownGroups.includes(g.id);
    const entry = isOwn ? null : ensureEntry(state.mode, fac.slug, g.id);
    const stats = isOwn ? null : computeEntryStats(state.mode, entry);
    const expectedN = 9 - fac.ownGroups.length;
    let myDoneCount = 0;
    for (const grp of GROUPS) {
      if (fac.ownGroups.includes(grp.id)) continue;
      if (computeEntryStats(state.mode, getEntry(state.mode, fac.slug, grp.id)).total !== null) myDoneCount++;
    }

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
              <span>ความคืบหน้า: <strong id="psMyProgressText">${myDoneCount} / ${expectedN} กลุ่ม</strong></span>
            </div>
          </div>
        </div>
        <div class="ps-judge-actions">
          <select class="ps-select" id="psJudgeSwitcher" aria-label="สลับชื่ออาจารย์">
            ${FACULTY.map((f) => `<option value="${f.slug}" ${f.slug === fac.slug ? "selected" : ""}>${esc(f.short)} — ${esc(f.ownGroups.length ? "งดกลุ่ม " + f.ownGroups[0] : "ครบ 9 กลุ่ม")}</option>`).join("")}
          </select>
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
          <h3>🔒 กลุ่มที่ ${g.id} — ${esc(g.area)} (กลุ่มที่ท่านเป็นที่ปรึกษา)</h3>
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

      // Checklist HTML
      let checklistHtml = "";
      if (state.mode === "hs") {
        const coreSel = Array.isArray(meta.core) ? meta.core : [];
        const crossSel = Array.isArray(meta.cross) ? meta.cross : [];
        const bothOk = coreSel.length >= 1 && crossSel.length >= 1;
        checklistHtml = `
          <div class="ps-field">
            <label>ความครบถ้วน 2 หมวด (≥1 Core + ≥1 Cross-cutting) ${bothOk ? '<span style="color:#166534">✓ ครบ 2 หมวด</span>' : '<span style="color:#b45309">• ยังไม่ครบ</span>'}</label>
            <div class="ps-check-chips" style="margin-bottom:6px">
              ${mObj.coreChecklist.map((item) => `
                <span class="ps-check-chip ${coreSel.includes(item) ? "is-checked" : ""}" data-chk-group="core" data-chk-val="${esc(item)}">
                  ${coreSel.includes(item) ? "☑" : "☐"} Core: ${esc(item)}
                </span>
              `).join("")}
            </div>
            <div class="ps-check-chips">
              ${mObj.crossChecklist.map((item) => `
                <span class="ps-check-chip ${crossSel.includes(item) ? "is-checked" : ""}" data-chk-group="cross" data-chk-val="${esc(item)}">
                  ${crossSel.includes(item) ? "☑" : "☐"} Cross: ${esc(item)}
                </span>
              `).join("")}
            </div>
          </div>
        `;
      } else {
        const outSel = Array.isArray(meta.outline) ? meta.outline : [];
        checklistHtml = `
          <div class="ps-field">
            <label>Outline ครบ 8 องค์ประกอบ (${outSel.length}/8 ข้อ)</label>
            <div class="ps-check-chips">
              ${mObj.outlineChecklist.map((item) => `
                <span class="ps-check-chip ${outSel.includes(item) ? "is-checked" : ""}" data-chk-group="outline" data-chk-val="${esc(item)}">
                  ${outSel.includes(item) ? "☑" : "☐"} ${esc(item)}
                </span>
              `).join("")}
            </div>
          </div>
        `;
      }

      bodyHtml += `
        <div class="ps-card">
          <div class="ps-card-head">
            <h2 class="ps-card-title">🏥 กลุ่มที่ ${g.id}: ${esc(g.area)} <span style="font-size:13px;font-weight:500;color:var(--ink-muted)">(${g.students} คน · เวลา ${esc(slot)} น. · อ.ประจำกลุ่ม: ${esc(g.advisors)})</span></h2>
            <button type="button" class="ps-btn is-danger is-sm" id="psClearGroupBtn">ล้างคะแนนกลุ่มนี้</button>
          </div>
          <div class="ps-meta-grid">
            <div class="ps-field">
              <label>${esc(mObj.topicLabel)} (บันทึกประกอบ · ไม่คิดคะแนน)</label>
              <input type="text" class="ps-input" id="psMetaTopic" value="${esc(meta.topic || "")}" placeholder="${esc(mObj.topicPlaceholder)}">
            </div>
            <div class="ps-field">
              <label>เวลานำเสนอจริง (เกณฑ์ ≤ ${mObj.presentLimitMin} นาที) & ตัวจับเวลาหน้างาน</label>
              <div class="ps-timer-box" style="gap:6px">
                <input type="text" class="ps-input" id="psMetaTime" style="width:76px;text-align:center;font-family:var(--font-mono);padding:6px" value="${esc(meta.actualTime || "")}" placeholder="${mObj.presentLimitMin - 1}:30">
                <span class="ps-timer-display" id="psTimerDisplay">${formatTimer(state.timerElapsedSec)}</span>
                <button type="button" class="ps-btn is-sm" id="psTimerToggleBtn">${state.timerRunning ? "⏸ หยุด" : "▶ จับเวลา"}</button>
                <button type="button" class="ps-btn is-sm" id="psTimerStampBtn" title="คัดลอกเวลาที่จับได้ใส่ช่องเวลานำเสนอจริง">📥 ใส่</button>
                <button type="button" class="ps-btn is-sm" id="psTimerResetBtn" title="รีเซ็ตตัวจับเวลา">↺</button>
              </div>
            </div>
            <div class="ps-field">
              <label>AI Declaration (ไม่คิดคะแนน · ใช้ชวนคุยในวง Q&A)</label>
              <div class="ps-check-chips">
                ${mObj.aiOptions.map((opt) => `
                  <span class="ps-check-chip ${meta.aiDeclaration === opt ? "is-checked" : ""}" data-ai-opt="${esc(opt)}">
                    ${meta.aiDeclaration === opt ? "◉" : "○"} ${esc(opt)}
                  </span>
                `).join("")}
              </div>
            </div>
          </div>
          <div style="margin-top:12px">${checklistHtml}</div>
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
          <span>ข้อเสนอแนะเชิงสร้างสรรค์ภาพรวมสำหรับกลุ่มที่ ${g.id} (${esc(g.short)}) — Overall Feedback</span>
          <span class="ps-part-subscore">ส่งเข้าแท็บรวมอัตโนมัติ</span>
        </div>
        <div class="ps-card">
          <div class="ps-fb-grid">
            <div class="ps-field">
              <label style="color:#166534">✅ สิ่งที่ทำได้ดี (What went well?)</label>
              <textarea class="ps-textarea" id="psFbGood" placeholder="จุดแข็งที่โดดเด่นของกลุ่มนี้...">${esc(fb.good || "")}</textarea>
            </div>
            <div class="ps-field">
              <label style="color:#92400E">⚠️ สิ่งที่อาจยังไม่ราบรื่นนัก (What didn't go so well?)</label>
              <textarea class="ps-textarea" id="psFbGap" placeholder="จุดที่ยังมีข้อจำกัดหรือควรระวัง...">${esc(fb.gap || "")}</textarea>
            </div>
            <div class="ps-field">
              <label style="color:#1E40AF">🚀 สิ่งที่สามารถพัฒนาต่อยอดได้ (What could be improved?)</label>
              <textarea class="ps-textarea" id="psFbNext" placeholder="ข้อเสนอแนะเพื่อต่อยอดในพื้นที่หรือการเรียนครั้งถัดไป...">${esc(fb.next || "")}</textarea>
            </div>
          </div>
        </div>
      `;
    }

    container.innerHTML = bodyHtml;
    renderGroupStrip();
    renderStickyBar();
    bindScoreEvents(fac, g, isOwn);
  }

  function bindScoreEvents(fac, g, isOwn) {
    const sw = document.getElementById("psJudgeSwitcher");
    if (sw) {
      sw.addEventListener("change", () => {
        state.judgeSlug = sw.value;
        localStorage.setItem("racm303_ps_last_judge", state.judgeSlug);
        ensureValidActiveGroup();
        publishPresence();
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

    const entry = ensureEntry(state.mode, fac.slug, g.id);
    const mObj = getModeObj();

    // Score chips (integers & .5)
    document.querySelectorAll("[data-pick-score]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const code = btn.dataset.pickScore;
        const val = parseFloat(btn.dataset.val);
        entry.scores[code] = val;
        commitLocalEdit(state.mode, fac.slug, g.id);
        refreshScoreDomWithoutScroll(fac, g, entry);
      });
    });

    // ±0.5 stepper buttons
    document.querySelectorAll("[data-step-score]").forEach((btn) => {
      btn.addEventListener("click", () => {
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

    // Direct numeric inputs
    document.querySelectorAll("[data-score-input]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const code = inp.dataset.scoreInput;
        const crit = mObj.criteria.find((c) => c.code === code);
        const raw = inp.value.trim();
        if (raw === "") {
          delete entry.scores[code];
        } else {
          let num = parseFloat(raw);
          if (Number.isNaN(num)) return;
          if (num < 0) num = 0;
          if (crit && num > crit.max) {
            num = crit.max;
            inp.value = String(num);
          }
          entry.scores[code] = num;
        }
        commitLocalEdit(state.mode, fac.slug, g.id);
        refreshScoreDomWithoutScroll(fac, g, entry, code);
      });
    });

    // Metadata inputs
    const topicEl = document.getElementById("psMetaTopic");
    if (topicEl) {
      topicEl.addEventListener("input", () => {
        entry.meta.topic = topicEl.value;
        commitLocalEdit(state.mode, fac.slug, g.id);
      });
    }
    const timeEl = document.getElementById("psMetaTime");
    if (timeEl) {
      timeEl.addEventListener("input", () => {
        entry.meta.actualTime = timeEl.value;
        commitLocalEdit(state.mode, fac.slug, g.id);
      });
    }

    // AI Declaration chips
    document.querySelectorAll("[data-ai-opt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const val = chip.dataset.aiOpt;
        entry.meta.aiDeclaration = entry.meta.aiDeclaration === val ? "" : val;
        commitLocalEdit(state.mode, fac.slug, g.id);
        renderScoreView();
      });
    });

    // Checklists (Core/Cross or Outline 8)
    document.querySelectorAll("[data-chk-group]").forEach((chip) => {
      chip.addEventListener("click", () => {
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
        ta.addEventListener("input", () => {
          entry.feedback[key] = ta.value;
          commitLocalEdit(state.mode, fac.slug, g.id);
        });
      }
    });

    // Clear group button
    const clearBtn = document.getElementById("psClearGroupBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        if (!confirm(`ต้องการล้างคะแนนและบันทึกของกลุ่มที่ ${g.id} (${g.short}) ในชื่อ ${fac.short} ใช่หรือไม่?`)) return;
        entry.scores = {};
        entry.meta = { topic: "", core: [], cross: [], outline: [], actualTime: "", aiDeclaration: "" };
        entry.feedback = { good: "", gap: "", next: "" };
        commitLocalEdit(state.mode, fac.slug, g.id);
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
      let done = 0;
      for (const grp of GROUPS) {
        if (fac.ownGroups.includes(grp.id)) continue;
        if (computeEntryStats(state.mode, getEntry(state.mode, fac.slug, grp.id)).total !== null) done++;
      }
      progEl.textContent = `${done} / ${exp} กลุ่ม`;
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
    const mObj = getModeObj();
    const agg = aggregateDashboard(state.mode);
    const onlineJudges = FACULTY.filter((f) => isJudgeOnline(f.slug));

    const critCols = mObj.criteria;
    const p1Crits = critCols.filter((c) => c.part === 1);
    const p2Crits = critCols.filter((c) => c.part === 2);
    const p3Crits = critCols.filter((c) => c.part === 3);

    container.innerHTML = `
      <div class="ps-kpi-grid">
        <div class="ps-kpi">
          <div class="ps-kpi-label">กลุ่มที่มีคะแนนแล้ว</div>
          <div class="ps-kpi-val">${agg.gradedGroupsCount} / 9</div>
          <div class="ps-kpi-sub">อัปเดตสดแบบ Real-Time</div>
        </div>
        <div class="ps-kpi">
          <div class="ps-kpi-label">ใบคะแนนที่ส่งเข้ามาแล้ว</div>
          <div class="ps-kpi-val">${agg.totalSubmissions}</div>
          <div class="ps-kpi-sub">นับเฉพาะกรรมการต่างกลุ่มพื้นที่</div>
        </div>
        <div class="ps-kpi">
          <div class="ps-kpi-label">คะแนนเฉลี่ยทั้ง 9 กลุ่ม</div>
          <div class="ps-kpi-val">${agg.classMean !== null ? fmtNum(agg.classMean, 2) : "—"}</div>
          <div class="ps-kpi-sub">เต็ม 100 คะแนน (${esc(mObj.formName)})</div>
        </div>
        <div class="ps-kpi">
          <div class="ps-kpi-label">อาจารย์ออนไลน์ขณะนี้</div>
          <div class="ps-kpi-val">${onlineJudges.length} ท่าน</div>
          <div class="ps-kpi-sub">${onlineJudges.length ? onlineJudges.map((x) => x.short).slice(0, 4).join(", ") + (onlineJudges.length > 4 ? "…" : "") : "เปิดแท็บอาจารย์เพื่อเริ่มซิงค์"}</div>
        </div>
      </div>

      <div class="ps-card">
        <div class="ps-card-head">
          <h2 class="ps-card-title">📊 ส่วน ก. สรุปคะแนนเฉลี่ยรายกลุ่มพื้นที่ — ${esc(mObj.title)} (${esc(mObj.formName)})</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap" class="ps-no-print">
            <button type="button" class="ps-btn is-sm" id="psOpenRevealFromDashBtn" style="background:#fef08a;color:#713f12;border-color:#eab308;font-weight:700">🏆 เปิดเวทีประกาศผล (4–9 → 3-2-1)</button>
            <button type="button" class="ps-btn is-primary is-sm" id="psExportCsvBtn">📥 ดาวน์โหลด Excel (.csv)</button>
            <button type="button" class="ps-btn is-soft is-sm" id="psCopyTsvBtn">📋 คัดลอกวาง Google Sheets</button>
            <button type="button" class="ps-btn is-sm" id="psExportJsonBtn">💾 สำรอง JSON</button>
            <button type="button" class="ps-btn is-sm" id="psImportJsonBtn">📂 นำเข้า/รวม JSON</button>
            <a class="ps-btn is-sm" href="${GSHEET_URLS[state.mode]}" target="_blank" rel="noopener">📗 เปิด Google Sheet สำรอง ↗</a>
            <button type="button" class="ps-btn is-sm" onclick="window.print()">🖨️ พิมพ์ / PDF</button>
          </div>
        </div>

        <div class="ps-table-wrap">
          <table class="ps-table">
            <thead>
              <tr>
                <th>กลุ่ม</th>
                <th class="is-left">พื้นที่ภาคสนาม</th>
                <th>N</th>
                ${p1Crits.map((c) => `<th>${esc(c.short)}<br><small>(/${c.max})</small></th>`).join("")}
                <th style="background:#ecfdf5">รวมส่วน 1<br><small>(/${mObj.partMax[1]})</small></th>
                ${p2Crits.map((c) => `<th style="background:#ecfeff">${esc(c.short)}<br><small>(/${c.max})</small></th>`).join("")}
                ${p3Crits.map((c) => `<th>${esc(c.short)}<br><small>(/${c.max})</small></th>`).join("")}
                <th style="background:#fff7ed">รวมส่วน 3<br><small>(/${mObj.partMax[3]})</small></th>
                <th style="background:#e0e7ff">เฉลี่ยรวม<br><small>(/100)</small></th>
                <th>SD</th>
                <th>Min–Max</th>
                <th>ระดับภาพรวม</th>
                <th>ลำดับ</th>
              </tr>
            </thead>
            <tbody>
              ${agg.groupRows.map((r) => {
                const lvBadge = r.level
                  ? `<span class="ps-level-pill lv-${r.level.lv}">ระดับ ${r.level.lv} (${r.level.en})</span>`
                  : `<span style="color:var(--ink-soft)">—</span>`;
                const barW = r.mean !== null ? Math.min(100, Math.max(0, r.mean)) : 0;
                return `
                  <tr>
                    <td><strong>${r.group.id}</strong></td>
                    <td class="is-left"><strong>${esc(r.group.short)}</strong><br><small style="color:var(--ink-soft)">${esc(r.group.advisors)}</small></td>
                    <td><strong>${r.n}</strong></td>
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
          <h2 class="ps-card-title">⚖️ ส่วน ข. ตารางคะแนนรวมแยกรายกรรมการ (Cross-Evaluator Matrix · เต็ม 100)</h2>
          <span style="font-size:12.5px;color:var(--ink-muted)">🟢 จุดสีเขียว = อาจารย์เปิดหน้าลงคะแนนอยู่ · แถบสีเทา = งดประเมินกลุ่มของตนเอง</span>
        </div>
        <div class="ps-table-wrap">
          <table class="ps-table">
            <thead>
              <tr>
                <th>กลุ่ม</th>
                <th class="is-left">พื้นที่</th>
                ${FACULTY.map((f) => `
                  <th title="${esc(f.full)}">
                    ${isJudgeOnline(f.slug) ? '<span class="ps-online-dot"></span>' : ""}${esc(f.short)}
                  </th>
                `).join("")}
                <th style="background:#e0e7ff">เฉลี่ย</th>
              </tr>
            </thead>
            <tbody>
              ${agg.groupRows.map((r) => `
                <tr>
                  <td><strong>${r.group.id}</strong></td>
                  <td class="is-left"><strong>${esc(r.group.short)}</strong></td>
                  ${FACULTY.map((f) => {
                    const cell = r.byJudge[f.slug];
                    if (cell.own) return `<td class="is-own-cell">งดประเมิน</td>`;
                    if (cell.total === null) return `<td style="color:#cbd5e1">—</td>`;
                    const style = cell.complete ? "font-weight:700;color:#0f172a" : "color:#b45309;font-weight:600";
                    return `<td style="${style}" title="${cell.complete ? "กรอกครบทุกข้อ" : "กรอกบางส่วน (" + cell.filled + " ข้อ)"}">${fmtNum(cell.total)}</td>`;
                  }).join("")}
                  <td class="is-total-col">${r.mean !== null ? fmtNum(r.mean, 2) : "—"}</td>
                </tr>
              `).join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2" class="is-left">ความคืบหน้า (กลุ่ม)</td>
                ${FACULTY.map((f) => `<td>${agg.judgeStats[f.slug].graded}/${agg.judgeStats[f.slug].expected}</td>`).join("")}
                <td>${agg.totalSubmissions} ใบ</td>
              </tr>
              <tr>
                <td colspan="2" class="is-left">ค่าเฉลี่ยที่แต่ละท่านให้</td>
                ${FACULTY.map((f) => `<td>${fmtNum(calcMean(agg.judgeStats[f.slug].totals), 1)}</td>`).join("")}
                <td>${fmtNum(agg.classMean, 2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <div class="ps-card">
        <div class="ps-card-head">
          <h2 class="ps-card-title">💬 ส่วน ค. รวมข้อเสนอแนะเชิงสร้างสรรค์รายกลุ่ม (Compiled Overall Feedback)</h2>
          <select class="ps-select" id="psFbFilterSelect">
            <option value="0" ${state.feedbackFilterGroup === 0 ? "selected" : ""}>แสดงครบทั้ง 9 กลุ่ม</option>
            ${GROUPS.map((g) => `<option value="${g.id}" ${state.feedbackFilterGroup === g.id ? "selected" : ""}>เฉพาะกลุ่มที่ ${g.id}: ${esc(g.short)}</option>`).join("")}
          </select>
        </div>
        ${agg.groupRows
          .filter((r) => state.feedbackFilterGroup === 0 || r.group.id === state.feedbackFilterGroup)
          .map((r) => {
            const hasAny = r.feedbackList.good.length || r.feedbackList.gap.length || r.feedbackList.next.length;
            return `
              <div class="ps-fb-comp-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <div>
                    <strong>กลุ่มที่ ${r.group.id}: ${esc(r.group.area)}</strong>
                    <span style="font-size:12.5px;color:var(--ink-soft);margin-left:8px">คะแนนเฉลี่ย: ${r.mean !== null ? fmtNum(r.mean, 2) + "/100" : "ยังไม่ประเมิน"}</span>
                  </div>
                  ${hasAny ? `<button type="button" class="ps-btn is-sm ps-no-print" data-copy-fb="${r.group.id}">📋 คัดลอกข้อเสนอแนะกลุ่มนี้</button>` : ""}
                </div>
                ${hasAny ? `
                  <div class="ps-fb-comp-grid">
                    <div class="ps-fb-col is-good">
                      <h4>✅ สิ่งที่ทำได้ดี (What went well?)</h4>
                      ${r.feedbackList.good.length ? r.feedbackList.good.map((x) => `<div class="ps-fb-item">• <strong>${esc(x.judge)}:</strong> ${esc(x.text)}</div>`).join("") : '<div style="color:var(--ink-soft)">—</div>'}
                    </div>
                    <div class="ps-fb-col is-gap">
                      <h4>⚠️ สิ่งที่อาจยังไม่ราบรื่นนัก</h4>
                      ${r.feedbackList.gap.length ? r.feedbackList.gap.map((x) => `<div class="ps-fb-item">• <strong>${esc(x.judge)}:</strong> ${esc(x.text)}</div>`).join("") : '<div style="color:var(--ink-soft)">—</div>'}
                    </div>
                    <div class="ps-fb-col is-next">
                      <h4>🚀 สิ่งที่สามารถพัฒนาต่อยอดได้</h4>
                      ${r.feedbackList.next.length ? r.feedbackList.next.map((x) => `<div class="ps-fb-item">• <strong>${esc(x.judge)}:</strong> ${esc(x.text)}</div>`).join("") : '<div style="color:var(--ink-soft)">—</div>'}
                    </div>
                  </div>
                ` : `<p style="margin:6px 0 0;font-size:13px;color:var(--ink-soft)">ยังไม่มีข้อเสนอแนะจากกรรมการ</p>`}
              </div>
            `;
          }).join("")}
      </div>
    `;

    // Bind Dashboard actions
    const openRevBtn = document.getElementById("psOpenRevealFromDashBtn");
    if (openRevBtn) {
      openRevBtn.addEventListener("click", () => {
        state.view = "reveal";
        state.revealStep = 0;
        renderAll();
      });
    }
    document.getElementById("psExportCsvBtn").addEventListener("click", () => exportDashboardCsv(state.mode));
    document.getElementById("psCopyTsvBtn").addEventListener("click", () => copyDashboardTsv(state.mode));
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
        const lines = [
          `ข้อเสนอแนะการนำเสนอ ${mObj.title} (${mObj.formName}) — กลุ่มที่ ${row.group.id}: ${row.group.area}`,
          "",
          "✅ สิ่งที่ทำได้ดี (What went well?):",
          ...(row.feedbackList.good.length ? row.feedbackList.good.map((x) => `- ${x.text}`) : ["-"]),
          "",
          "⚠️ สิ่งที่อาจยังไม่ราบรื่นนัก (What didn't go so well?):",
          ...(row.feedbackList.gap.length ? row.feedbackList.gap.map((x) => `- ${x.text}`) : ["-"]),
          "",
          "🚀 สิ่งที่สามารถพัฒนาต่อยอดได้ (What could be improved?):",
          ...(row.feedbackList.next.length ? row.feedbackList.next.map((x) => `- ${x.text}`) : ["-"])
        ];
        copyText(lines.join("\n"), `คัดลอกข้อเสนอแนะกลุ่มที่ ${gid} แล้ว!`);
      });
    });
  }

  // ========================================================================
  // VIEW 2.5: AWARD REVEAL STAGE (4–9 Unranked -> 3 -> 2 -> 1 Podium)
  // ========================================================================
  function generateDemoRows(modeId) {
    // Generate realistic sample scores for all 9 groups (in-memory only, never touches live scores)
    const pool = [89.4, 86.8, 84.5, 81.2, 79.6, 77.8, 75.4, 73.1, 70.5];
    const shuffledGroups = [...GROUPS].sort(() => Math.random() - 0.5);
    return shuffledGroups.map((g, idx) => {
      const jitter = round2((Math.random() - 0.5) * 1.4);
      const mean = round2(pool[idx] + jitter);
      return {
        group: g,
        n: 10,
        mean,
        partAvg: { 1: round2(mean * 0.65), 2: round2(mean * 0.2), 3: round2(mean * 0.15) },
        sd: round2(2.1 + Math.random() * 2.5),
        level: getOverallLevel(mean)
      };
    });
  }

  function getRevealDataset(modeId) {
    const agg = aggregateDashboard(modeId);
    const liveGraded = agg.groupRows.filter((r) => r.mean !== null);
    const useDemo = state.revealDemo;

    let rows;
    if (useDemo) {
      if (!state.demoRows[modeId]) state.demoRows[modeId] = generateDemoRows(modeId);
      rows = [...state.demoRows[modeId]];
    } else {
      rows = [...agg.groupRows];
    }

    // Sort by mean descending (tie-breaker: Part 1 -> Part 2 -> lower SD -> group ID)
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
      return a.group.id - b.group.id;
    });

    const ready = useDemo || liveGraded.length >= 4;
    const top3 = sorted.slice(0, 3); // [rank1, rank2, rank3]
    // Ranks 4-9 sorted NEUTRALLY by Group ID (1..9) so NO ONE can tell who is 4th vs 9th!
    const rest4to9 = sorted.slice(3).sort((a, b) => a.group.id - b.group.id);
    // Top 3 finalists displayed neutrally by Group ID before revealing 3 -> 2 -> 1
    const finalistsNeutral = [...top3].sort((a, b) => a.group.id - b.group.id);

    return {
      ready,
      useDemo,
      liveGradedCount: liveGraded.length,
      top3,
      rest4to9,
      finalistsNeutral
    };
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

    const colors = intensity === "gold"
      ? ["#facc15", "#fde047", "#f59e0b", "#ffffff", "#38bdf8", "#4ade80"]
      : intensity === "silver"
        ? ["#e2e8f0", "#cbd5e1", "#93c5fd", "#ffffff", "#fde047"]
        : ["#f59e0b", "#fdba74", "#fed7aa", "#ffffff"];

    const count = intensity === "gold" ? 150 : 65;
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
      if (alive > 0 && frames < 190) {
        confettiAnimId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    confettiAnimId = requestAnimationFrame(tick);
  }

  function renderRevealView(triggerFx) {
    const container = document.getElementById("viewReveal");
    if (!container) return;
    const mObj = getModeObj();
    const data = getRevealDataset(state.mode);
    const step = state.revealStep;

    const stepLabels = [
      "0. เตรียมประกาศผล",
      "1. อันดับ 4–9 (ไม่ระบุลำดับ)",
      "2. 🥉 อันดับที่ 3",
      "3. 🥈 อันดับที่ 2",
      "4. 🥇 อันดับที่ 1"
    ];

    const nextCtaLabels = [
      "▶ ขั้นที่ 1: ประกาศ 6 กลุ่ม (อันดับ 4–9 · ไม่ระบุลำดับ)",
      "🥉 ขั้นที่ 2: เปิดเผยอันดับที่ 3 →",
      "🥈 ขั้นที่ 3: เปิดเผยอันดับที่ 2 →",
      "🥇 ขั้นที่ 4: เปิดเผยอันดับที่ 1 (ชนะเลิศ) →",
      "🏆 ประกาศผลครบทุกอันดับแล้ว!"
    ];

    const stepHeadlines = [
      {
        title: `🏆 พิธีประกาศผลการนำเสนอภาคสนาม ${mObj.title}`,
        sub: `ครบทั้ง 9 กลุ่มพื้นที่ · เริ่มจากการชื่นชมกลุ่มอันดับ 4–9 (ไม่ระบุลำดับ) ก่อนเข้าสู่การลุ้น 3 กลุ่มสุดท้ายแบบ 3 → 2 → 1`
      },
      {
        title: "🌟 ขอแสดงความยินดีกับ 6 กลุ่มผลงานภาคสนามยอดเยี่ยม (อันดับ 4–9)",
        sub: "เรียงตามหมายเลขกลุ่ม (ไม่ระบุลำดับ 4–9 และไม่เปิดคะแนน) — เหลือ 3 กลุ่มสุดท้ายชิงอันดับ 3, 2, 1!"
      },
      {
        title: "🥉 ประกาศผลรางวัล — อันดับที่ 3",
        sub: "ขอเสียงปรบมือให้กับเจ้าของรางวัลอันดับที่ 3 · เหลืออีก 2 กลุ่มสุดท้ายชิงอันดับ 2 และ 1!"
      },
      {
        title: "🥈 ประกาศผลรางวัล — อันดับที่ 2",
        sub: "ขอเสียงปรบมือให้กับเจ้าของรางวัลรองชนะเลิศอันดับที่ 2 · เหลือกลุ่มสุดท้ายเจ้าของรางวัลชนะเลิศ!"
      },
      {
        title: `🥇 ขอแสดงความยินดีกับผู้ชนะเลิศ อันดับที่ 1 — ${mObj.title}!`,
        sub: "สรุปผลภาพรวมทั้ง 9 กลุ่มพื้นที่ · ขอชื่นชมความทุ่มเทและพลังการเรียนรู้ภาคสนามของนักศึกษาแพทย์ทุกกลุ่ม"
      }
    ];

    // Helper for Podium Slot HTML
    function podiumSlotHtml(rankIdx, isRevealed, isSpotlight) {
      // rankIdx: 0 = 1st, 1 = 2nd, 2 = 3rd
      const rankNum = rankIdx + 1;
      const medals = ["🥇", "🥈", "🥉"];
      const rankTitles = ["ชนะเลิศ · อันดับที่ 1", "รองชนะเลิศ · อันดับที่ 2", "อันดับที่ 3"];
      const row = data.top3[rankIdx];

      if (!isRevealed || !row) {
        return `
          <div class="ps-podium-slot slot-${rankNum} is-hidden-slot">
            <div class="ps-medal" style="opacity:0.45">${medals[rankIdx]}</div>
            <div class="ps-podium-rank">${rankTitles[rankIdx]}</div>
            <div class="ps-mystery-q">?</div>
            <div style="font-size:12.5px;color:#94a3b8">รอเปิดเผยผล</div>
          </div>
        `;
      }

      const scoreBadge = state.revealShowTop3Score && row.mean !== null
        ? `<div class="ps-podium-score-tag">${fmtNum(row.mean, 2)} / 100 คะแนน${row.level ? ` · ระดับ ${row.level.lv}` : ""}</div>`
        : (row.level ? `<div class="ps-podium-score-tag">ระดับ ${row.level.lv} · ${row.level.en}</div>` : "");

      return `
        <div class="ps-podium-slot slot-${rankNum} is-revealed ${isSpotlight ? "is-spotlight" : ""}">
          <div class="ps-medal">${medals[rankIdx]}</div>
          <div class="ps-podium-rank">${rankTitles[rankIdx]}</div>
          <div class="ps-podium-group">กลุ่มที่ ${row.group.id} · ${esc(row.group.short)}</div>
          <div class="ps-podium-area">${esc(row.group.area)}</div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:2px">อ.ที่ปรึกษา: ${esc(row.group.advisors)}</div>
          ${scoreBadge}
        </div>
      `;
    }

    // Build stage body depending on readiness & step
    let stageBodyHtml = "";
    if (!data.ready) {
      stageBodyHtml = `
        <div style="text-align:center;padding:34px 16px;background:rgba(255,255,255,0.05);border:1px dashed rgba(255,255,255,0.22);border-radius:16px">
          <div style="font-size:44px;margin-bottom:8px">⏳</div>
          <h3 style="margin:0 0 8px;font-family:var(--font-display);font-size:21px;color:#fff">
            ยังไม่มีคะแนนจริงเพียงพอสำหรับประกาศผล (มีคะแนนแล้ว ${data.liveGradedCount} / 9 กลุ่ม)
          </h3>
          <p style="margin:0 auto 18px;max-width:560px;color:#cbd5e1;font-size:14.5px">
            เมื่อกรรมการลงคะแนนจริงครบทุกกลุ่มแล้ว ระบบจะดึงผลมาประกาศบนเวทีนี้ให้อัตโนมัติแบบ Real-Time
            หรือกดปุ่มด้านล่างเพื่อ <strong>ทดลองเล่นโหมด Prototype (จำลองคะแนน 9 กลุ่ม)</strong> ได้ทันทีโดยไม่กระทบข้อมูลจริงครับ
          </p>
          <button type="button" class="ps-stage-btn is-cta" id="psEnableDemoCta">🧪 ทดลองเปิดเวทีด้วยคะแนนจำลอง 9 กลุ่ม (Prototype)</button>
        </div>
      `;
    } else if (step === 0) {
      stageBodyHtml = `
        <div class="ps-mystery-grid">
          ${GROUPS.map((g, idx) => `
            <div class="ps-mystery-card" style="animation-delay:${idx * 0.04}s">
              <div class="g-num">กลุ่มที่ ${g.id}</div>
              <div class="g-name">${esc(g.short)}</div>
              <div class="g-adv">${esc(g.advisors)}</div>
            </div>
          `).join("")}
        </div>
      `;
    } else {
      // Step >= 1: Show Top 3 Podium (2 - 1 - 3) + Finalists Strip (when not all revealed) + Ranks 4-9 Unranked Box
      const show3 = step >= 2;
      const show2 = step >= 3;
      const show1 = step >= 4;

      const finalistsBanner = step < 4 ? `
        <div class="ps-finalists-strip">
          <div class="ps-finalists-label">🔥 3 กลุ่มสุดท้ายที่ผ่านเข้าสู่รอบประกาศอันดับ 3 → 2 → 1 (เรียงตามหมายเลขกลุ่ม):</div>
          <div class="ps-finalist-chips">
            ${data.finalistsNeutral.map((r) => `
              <span class="ps-finalist-chip">✨ กลุ่มที่ ${r.group.id} · ${esc(r.group.short)}</span>
            `).join("")}
          </div>
        </div>
      ` : "";

      const podiumSection = `
        <div class="ps-podium-grid">
          ${podiumSlotHtml(1, show2, step === 3)}
          ${podiumSlotHtml(0, show1, step === 4)}
          ${podiumSlotHtml(2, show3, step === 2)}
        </div>
      `;

      const honoreeSection = `
        <div class="ps-honoree-box">
          <div class="ps-honoree-title">
            <span>🌟 กลุ่มผลงานภาคสนามยอดเยี่ยม — อันดับ 4–9 (6 กลุ่ม · เรียงตามเลขกลุ่ม ไม่ระบุลำดับ)</span>
            <span style="font-size:12px;color:#93c5fd;font-weight:600">ไม่แสดงลำดับที่ 4–9 และไม่เปิดคะแนนรายกลุ่ม</span>
          </div>
          <div class="ps-honoree-grid">
            ${data.rest4to9.map((r, idx) => `
              <div class="ps-honoree-card ${step === 1 && triggerFx === 1 ? "is-anim-in" : ""}" style="${step === 1 && triggerFx === 1 ? `animation-delay:${idx * 0.05}s` : ""}">
                <span class="ps-honoree-badge">🌟 กลุ่มที่ ${r.group.id} · ผลงานยอดเยี่ยม</span>
                <span class="ps-honoree-name">${esc(r.group.short)}</span>
                <span class="ps-honoree-adv">${esc(r.group.area)}</span>
              </div>
            `).join("")}
          </div>
        </div>
      `;

      // On Step 1, highlight the 6 groups (4-9) prominently on top, then finalists + mystery podium below!
      // On Steps 2-4, put the 3-2-1 Podium prominently on top, and keep the 4-9 honorees gracefully below!
      stageBodyHtml = step === 1
        ? `${honoreeSection}${finalistsBanner}${podiumSection}`
        : `${finalistsBanner}${podiumSection}${honoreeSection}`;
    }

    const headInfo = stepHeadlines[step] || stepHeadlines[0];

    container.innerHTML = `
      <div class="ps-reveal-controls ps-no-print">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <button type="button" class="ps-btn is-sm ${state.revealDemo ? "is-primary" : ""}" id="psToggleDemoBtn">
            ${state.revealDemo ? "🧪 กำลังใช้คะแนนจำลอง (กดเพื่อกลับคะแนนจริง)" : "🧪 เปิดโหมด Prototype (คะแนนจำลอง 9 กลุ่ม)"}
          </button>
          ${state.revealDemo ? `<button type="button" class="ps-btn is-sm" id="psRerollDemoBtn">🎲 สุ่มคะแนนตัวอย่างใหม่</button>` : ""}
          <button type="button" class="ps-btn is-sm" id="psToggleTop3ScoreBtn">
            ${state.revealShowTop3Score ? "👁️ แสดงคะแนน Top 3 อยู่ (กดเพื่อซ่อน)" : "🙈 ซ่อนคะแนน Top 3 อยู่ (กดเพื่อแสดง)"}
          </button>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span style="font-size:12.5px;color:var(--ink-soft)">คีย์ลัด: <strong>Space / →</strong> ขั้นถัดไป · <strong>←</strong> ย้อนกลับ</span>
          <button type="button" class="ps-btn is-soft is-sm" id="psFullscreenBtn">⛶ เต็มจอ (ขึ้นโปรเจกเตอร์)</button>
        </div>
      </div>

      <div class="ps-reveal-stage" id="psRevealStage">
        <canvas class="ps-confetti-canvas" id="psConfettiCanvas"></canvas>
        <div class="ps-reveal-inner">
          <div class="ps-reveal-header">
            <div class="ps-reveal-kicker">
              ${state.revealDemo ? "🧪 PROTOTYPE DEMO" : "🔴 LIVE REAL-TIME RESULTS"} · RACM 303 (2569) · ${esc(mObj.formName)}
            </div>
            <h2 class="ps-reveal-title">${esc(headInfo.title)}</h2>
            <p class="ps-reveal-sub">${esc(headInfo.sub)}</p>
          </div>

          <div class="ps-step-pills ps-no-print">
            ${stepLabels.map((lbl, idx) => `
              <button type="button" class="ps-step-pill ${idx === step ? "is-current" : (idx < step ? "is-done" : "")}" data-jump-step="${idx}" ${!data.ready && idx > 0 ? "disabled" : ""}>
                ${esc(lbl)}
              </button>
            `).join("")}
          </div>

          ${stageBodyHtml}
        </div>

        <div class="ps-stage-footer ps-no-print">
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="ps-stage-btn" id="psRevResetBtn" ${step === 0 ? "disabled" : ""}>↺ เริ่มใหม่</button>
            <button type="button" class="ps-stage-btn" id="psRevPrevBtn" ${step === 0 ? "disabled" : ""}>← ย้อนกลับ</button>
          </div>
          <button type="button" class="ps-stage-btn is-cta" id="psRevNextBtn" ${!data.ready || step >= 4 ? "disabled" : ""}>
            ${esc(nextCtaLabels[step])}
          </button>
        </div>
      </div>
    `;

    // Bind controls
    const enableDemoCta = document.getElementById("psEnableDemoCta");
    if (enableDemoCta) {
      enableDemoCta.addEventListener("click", () => {
        state.revealDemo = true;
        state.revealStep = 0;
        if (!state.demoRows[state.mode]) state.demoRows[state.mode] = generateDemoRows(state.mode);
        updateUrlState();
        renderRevealView();
        showToast("โหลดคะแนนจำลอง 9 กลุ่มเรียบร้อย — กดปุ่มสีทองเพื่อเริ่มประกาศผล!");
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
        showToast("สุ่มคะแนนตัวอย่างชุดใหม่แล้ว!");
      });
    }

    const toggleScoreBtn = document.getElementById("psToggleTop3ScoreBtn");
    if (toggleScoreBtn) {
      toggleScoreBtn.addEventListener("click", () => {
        state.revealShowTop3Score = !state.revealShowTop3Score;
        renderRevealView();
      });
    }

    const fsBtn = document.getElementById("psFullscreenBtn");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => {
        const stage = document.getElementById("psRevealStage");
        if (!stage) return;
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else if (stage.requestFullscreen) {
          stage.requestFullscreen().catch(() => {});
        }
      });
    }

    container.querySelectorAll("[data-jump-step]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = parseInt(btn.dataset.jumpStep, 10);
        if (!data.ready && target > 0) return;
        const fx = target > state.revealStep ? target : 0;
        state.revealStep = target;
        renderRevealView(fx);
      });
    });

    const resetBtn = document.getElementById("psRevResetBtn");
    if (resetBtn) resetBtn.addEventListener("click", () => { state.revealStep = 0; renderRevealView(); });
    const prevBtn = document.getElementById("psRevPrevBtn");
    if (prevBtn) prevBtn.addEventListener("click", () => { if (state.revealStep > 0) { state.revealStep--; renderRevealView(); } });
    const nextBtn = document.getElementById("psRevNextBtn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (data.ready && state.revealStep < 4) {
          state.revealStep++;
          renderRevealView(state.revealStep);
        }
      });
    }

    if (triggerFx === 2) launchConfetti("bronze");
    else if (triggerFx === 3) launchConfetti("silver");
    else if (triggerFx === 4) launchConfetti("gold");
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
              <tr><th>ลำดับกลุ่ม</th><th class="is-left">พื้นที่ภาคสนาม</th><th class="is-left">อาจารย์ที่ปรึกษาประจำกลุ่ม</th><th>เวลา (${esc(mObj.formName)})</th></tr>
            </thead>
            <tbody>
              ${GROUPS.map((g) => `
                <tr>
                  <td><strong>กลุ่มที่ ${g.id}</strong></td>
                  <td class="is-left">${esc(g.area)} (${g.students} คน)</td>
                  <td class="is-left">${esc(g.advisors)}</td>
                  <td style="font-family:var(--font-mono);font-weight:700">${esc(state.mode === "hs" ? g.hsTime : g.epiTime)} น.</td>
                </tr>
              `).join("")}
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
    const sessParam = state.sessionType === "test" ? "&session=test" : "";
    const dashHsUrl = `${PROD_BASE_URL}?mode=hs&view=dashboard${sessParam}`;
    const dashEpiUrl = `${PROD_BASE_URL}?mode=epi&view=dashboard${sessParam}`;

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
          อาจารย์แต่ละท่านมีทั้ง <strong>ลิงก์รวมส่วนตัว</strong> และ <strong>ลิงก์ตรงแยกสำหรับแต่ละกลุ่ม (กลุ่ม 1–9)</strong> — กดสลับหมวด <strong>ระบบสุขภาพ (3A) / ระบาดวิทยา (4A)</strong> ที่แถบด้านบนเพื่อสลับชุดลิงก์ได้ทันทีครับ
        </p>

        <div style="padding:12px 14px;border-radius:10px;background:var(--accent-soft);border:1px solid var(--accent-border);margin-bottom:14px">
          <div style="font-weight:700;color:var(--accent);font-size:13.5px">📣 ส่งลิงก์รายกลุ่มเข้ากลุ่ม LINE อาจารย์ (กดปุ่มกลุ่มที่กำลังจะขึ้นนำเสนอ → คัดลอกลิงก์เฉพาะกลุ่มนั้นครบทุกกรรมการทันที):</div>
          <div class="ps-broadcast-strip">
            ${GROUPS.map((g) => `
              <button type="button" class="ps-btn is-sm" data-copy-group-broadcast="${g.id}">
                📋 กลุ่ม ${g.id} ${esc(g.short)} (${esc(state.mode === "hs" ? g.hsTime : g.epiTime)})
              </button>
            `).join("")}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:10px;margin-bottom:16px">
          <div style="padding:10px 14px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0">
            <div style="font-weight:700;color:#1b4332;font-size:13px;margin-bottom:3px">📊 สรุปคะแนนสด — ระบบสุขภาพ (ฟอร์ม 3A · 29 ธ.ค.)</div>
            <div class="ps-fac-url-preview">${esc(dashHsUrl)}</div>
          </div>
          <div style="padding:10px 14px;border-radius:10px;background:#eff6ff;border:1px solid #bfdbfe">
            <div style="font-weight:700;color:#1e3a5f;font-size:13px;margin-bottom:3px">📊 สรุปคะแนนสด — ระบาดวิทยา (ฟอร์ม 4A · 30 ธ.ค.)</div>
            <div class="ps-fac-url-preview">${esc(dashEpiUrl)}</div>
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

                <div style="font-size:12px;font-weight:700;color:var(--ink-muted)">ลิงก์ให้คะแนนรายกลุ่ม (${esc(mObj.formName)}) — กดเปิดหรือกด 📋 เพื่อคัดลอก:</div>
                <div class="ps-group-link-grid">
                  ${GROUPS.map((g) => {
                    const isOwn = f.ownGroups.includes(g.id);
                    if (isOwn) {
                      return `<div class="ps-gl-item is-own" title="อาจารย์ประจำกลุ่ม — งดประเมินกลุ่มตนเอง">ก.${g.id} งดประเมิน</div>`;
                    }
                    const gUrl = `${PROD_BASE_URL}?mode=${state.mode}&judge=${f.slug}&group=${g.id}${sessParam}`;
                    return `
                      <div class="ps-gl-item">
                        <a class="ps-gl-a" href="${esc(gUrl)}" data-jump-fac="${f.slug}" data-jump-group="${g.id}" title="เปิดหน้าลงคะแนน ${esc(f.short)} · กลุ่มที่ ${g.id} ${esc(g.short)}">ก.${g.id} ${esc(g.short)}</a>
                        <button type="button" class="ps-gl-copy" data-copy-single-url="${esc(gUrl)}" data-copy-label="${esc(f.short)} · กลุ่ม ${g.id} (${esc(g.short)})" title="คัดลอกลิงก์กลุ่มที่ ${g.id}">📋</button>
                      </div>
                    `;
                  }).join("")}
                </div>

                <div class="ps-fac-card-btns">
                  <button type="button" class="ps-btn is-primary is-sm" data-open-fac="${f.slug}">เปิดหน้าลงคะแนน</button>
                  <button type="button" class="ps-btn is-soft is-sm" data-copy-fac-groups="${f.slug}">📋 คัดลอกครบทุกกลุ่ม (${esc(mObj.formName)})</button>
                  <button type="button" class="ps-btn is-sm" data-copy-fac-line="${f.slug}">ลิงก์รวม 3A+4A</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-jump-fac]").forEach((a) => {
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        state.judgeSlug = a.dataset.jumpFac;
        state.activeGroup = parseInt(a.dataset.jumpGroup, 10) || 1;
        localStorage.setItem("racm303_ps_last_judge", state.judgeSlug);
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
        state.judgeSlug = btn.dataset.openFac;
        localStorage.setItem("racm303_ps_last_judge", state.judgeSlug);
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
          `📋 ลิงก์ให้คะแนนนำเสนอ ${mObj.title} (${mObj.formName}) — แยกรายกลุ่ม`,
          `สำหรับ ${f.full}`,
          `(${f.ownGroups.length ? "ประเมินข้ามกลุ่ม: งดประเมิน" + f.ownLabel : "ประเมินครบทั้ง 9 กลุ่มพื้นที่"})`,
          ``
        ];
        for (const g of GROUPS) {
          if (f.ownGroups.includes(g.id)) {
            lines.push(`• กลุ่ม ${g.id} ${g.short}: งดประเมิน (กลุ่มของตนเอง)`);
          } else {
            const t = state.mode === "hs" ? g.hsTime : g.epiTime;
            lines.push(`• กลุ่ม ${g.id} ${g.short} (${t}): ${PROD_BASE_URL}?mode=${state.mode}&judge=${f.slug}&group=${g.id}${sessParam}`);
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
          `🏥 ระบบสุขภาพ (ฟอร์ม 3A · อ. 29 ธ.ค.):`,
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
        const lines = [
          `🎯 ลิงก์ลงคะแนน — กลุ่มที่ ${g.id}: ${g.area} (${t} น.)`,
          `หมวด ${mObj.title} (${mObj.formName}) · อาจารย์ประจำกลุ่ม: ${g.advisors} (งดประเมิน)`,
          ``
        ];
        for (const f of FACULTY) {
          if (f.ownGroups.includes(gid)) continue;
          lines.push(`• ${f.short}: ${PROD_BASE_URL}?mode=${state.mode}&judge=${f.slug}&group=${gid}${sessParam}`);
        }
        copyText(lines.join("\n"), `คัดลอกลิงก์กลุ่มที่ ${gid} (${g.short}) ครบทุกกรรมการสำหรับส่ง LINE แล้ว!`);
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
      lines.push(`📊 หน้าสรุปคะแนนรวม Real-Time:`);
      lines.push(`${PROD_BASE_URL}?mode=${state.mode}&view=dashboard${sessParam}`);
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
      "กลุ่ม", "พื้นที่ภาคสนาม", "อาจารย์ประจำกลุ่ม", "จำนวนผู้ประเมิน (N)",
      ...p1.map((c) => `${c.short} (/${c.max})`), `รวมส่วน 1 (/${mObj.partMax[1]})`,
      ...p2.map((c) => `${c.short} (/${c.max})`),
      ...p3.map((c) => `${c.short} (/${c.max})`), `รวมส่วน 3 (/${mObj.partMax[3]})`,
      "เฉลี่ยรวม (/100)", "SD", "Min", "Max", "ระดับภาพรวม", "ลำดับ"
    ]);
    for (const r of agg.groupRows) {
      rows.push([
        r.group.id, r.group.area, r.group.advisors, r.n,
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
    rows.push([]);
    rows.push(["ตารางคะแนนรวมรายกรรมการ (Cross-Evaluator Matrix)"]);
    rows.push(["กลุ่ม", "พื้นที่", ...FACULTY.map((f) => f.short), "เฉลี่ยกลุ่ม"]);
    for (const r of agg.groupRows) {
      rows.push([
        r.group.id, r.group.short,
        ...FACULTY.map((f) => r.byJudge[f.slug].own ? "งดประเมิน" : (r.byJudge[f.slug].total !== null ? fmtNum(r.byJudge[f.slug].total) : "")),
        r.mean !== null ? r.mean.toFixed(2) : ""
      ]);
    }
    rows.push([]);
    rows.push(["รวมข้อเสนอแนะเชิงสร้างสรรค์"]);
    rows.push(["กลุ่ม", "พื้นที่", "สิ่งที่ทำได้ดี", "สิ่งที่อาจยังไม่ราบรื่นนัก", "สิ่งที่สามารถพัฒนาต่อยอดได้"]);
    for (const r of agg.groupRows) {
      rows.push([
        r.group.id, r.group.area,
        r.feedbackList.good.map((x) => `• ${x.judge}: ${x.text}`).join("\n"),
        r.feedbackList.gap.map((x) => `• ${x.judge}: ${x.text}`).join("\n"),
        r.feedbackList.next.map((x) => `• ${x.judge}: ${x.text}`).join("\n")
      ]);
    }

    const csv = "\uFEFF" + rows.map((r) => r.map(csvEsc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `RACM303_2569_PresentScore_${modeId.toUpperCase()}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("ดาวน์โหลดไฟล์ CSV (เปิดใน Excel ได้ทันที) เรียบร้อย!");
  }

  function copyDashboardTsv(modeId) {
    const agg = aggregateDashboard(modeId);
    const lines = [];
    lines.push(["กลุ่ม", "พื้นที่", ...FACULTY.map((f) => f.short), "เฉลี่ย (/100)", "SD", "ระดับ"].join("\t"));
    for (const r of agg.groupRows) {
      lines.push([
        r.group.id, r.group.short,
        ...FACULTY.map((f) => r.byJudge[f.slug].own ? "งดประเมิน" : (r.byJudge[f.slug].total !== null ? fmtNum(r.byJudge[f.slug].total) : "")),
        r.mean !== null ? r.mean.toFixed(2) : "",
        r.sd !== null ? r.sd.toFixed(2) : "",
        r.level ? `ระดับ ${r.level.lv} (${r.level.en})` : ""
      ].join("\t"));
    }
    copyText(lines.join("\n"), "คัดลอกตาราง TSV แล้ว! กดวาง (Ctrl+V) ใน Google Sheets ได้เลย");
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
      const parsed = JSON.parse(rawText);
      const src = parsed.entries || parsed;
      let mergedCount = 0;
      for (const modeId of ["hs", "epi"]) {
        const m = src[modeId] || {};
        for (const judgeSlug of Object.keys(m)) {
          const j = m[judgeSlug] || {};
          for (const gKey of Object.keys(j)) {
            const gId = parseInt(gKey, 10);
            const entry = j[gKey];
            if (entry && entry.updatedAt) {
              applyIncomingEntry(modeId, judgeSlug, gId, entry, false);
              publishEntryToMqtt(modeId, judgeSlug, gId, entry);
              mergedCount++;
            }
          }
        }
      }
      showToast(`นำเข้าและซิงค์ข้อมูลสำเร็จ (${mergedCount} รายการ)!`);
      closeImportModal();
      renderAll();
    } catch (err) {
      showToast("ไฟล์ JSON ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง");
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
        publishPresence();
        renderAll();
      });
    });

    document.addEventListener("keydown", (ev) => {
      if (state.view !== "reveal") return;
      const ae = document.activeElement;
      if (ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.tagName === "SELECT")) return;
      if (ev.key === "ArrowRight" || ev.key === " ") {
        const data = getRevealDataset(state.mode);
        if (data.ready && state.revealStep < 4) {
          ev.preventDefault();
          state.revealStep++;
          renderRevealView(state.revealStep);
        }
      } else if (ev.key === "ArrowLeft") {
        if (state.revealStep > 0) {
          ev.preventDefault();
          state.revealStep--;
          renderRevealView();
        }
      }
    });

    document.querySelectorAll(".ps-view-tab").forEach((btn) => {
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
        renderAll();
        showToast(nextSess === "test" ? "เข้าสู่โหมดซ้อมทดสอบแล้ว" : "กลับสู่ห้องประเมินจริง (Live) แล้ว");
      });
    }

    // Import modal events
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

    renderAll();
    connectMqtt();
    setInterval(publishPresence, 20000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
