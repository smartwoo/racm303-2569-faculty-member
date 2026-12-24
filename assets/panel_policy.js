/* RACM 303 · 24 December 2569 · PHC and Health Promotion Strengthening in Real-World Political Turbulence (#panel-policy)
   13-slide interactive deck (Teacher Portal Stage + Student Portal Live Q&A Composer):
   - Unified ~3/4 upper projection stage, dimmed parliamentary-wind & grassroots-PHC backdrops ("รากฐานปฐมภูมิ กับ ลมรัฐสภา สุริยัน–จันทรา")
   - Slides 02–05: 4 Panelists (5-station career railways: นพ.นิธิวัชร์ สปสช., นพ.พงศ์เทพ สสส., นพ.ฐิติกร กรมอนามัย/IHPP, ดร. นพ.กติกา HITAP/IMRTA)
   - Slide 06: PHC Levers & Health Promotion Integration Framework (LO 1: Ottawa Charter + COM-B + PHC · LO 2: 4 Institutional Levers -> Effective Coverage)
   - Slide 07: Consolidated "ประเด็นชวนคุย" (Rounds 1–3 on 1 slide, wider columns for Rounds 2 & 3)
   - Slide 08: Fieldwork Clinic (9 Districts) & Live Floor Q&A Spotlight + QR Dock (?qa=panel-policy#panel-policy-qa)
   - Slide 09: "ข้อคิดทิ้งท้าย" (Leverage · Contribute · เข็มทิศวิชาชีพ) · Slides 10–12: 5 HSS Objectives & Form 3A/4A Rubrics · Slide 13: Closing */
(() => {
  "use strict";

  const ROLE = window.PORTAL_ROLE === "faculty" ? "faculty" : "student";
  const IMG_VER = "20261224policy8";
  const IMG_DIR = "assets/images/panel_screensaver";

  const PDF_DECKS = {
    pongthep: {
      key: "pongthep",
      speakerTitle: "สไลด์บรรยาย นพ.พงศ์เทพ วงศ์วัชรไพบูลย์ (หมอบอย)",
      deckTitle: "Sharing Experience in Health Promotion and Community Participation",
      href: `exports/slides/RACM303_2569_Panel_Pongthep_Health_Promotion_Community.pdf?v=${IMG_VER}`,
      downloadName: "ประสบการณ์สร้างเสริมสุขภาพComMedรามา24ธค_นพ.พงศ์เทพ.pdf",
      total: 144,
      cover: `${IMG_DIR}/pol_pongthep_addon_cover.jpg?v=${IMG_VER}`,
      chapters: [
        { num: "01", label: "อายุคาดเฉลี่ย & สงครามโรค 3 ยุค", page: 8 },
        { num: "02", label: "Ottawa Charter & สานพลังชุมชน", page: 28 },
        { num: "03", label: "ประเพณีปลอดเหล้า & AUDIT ตับ", page: 41 },
        { num: "04", label: "เบาหวานหายได้ & รร.เบาหวาน", page: 64 },
        { num: "05", label: "กปท. เด็ก–เยาวชน & พลังข้อมูลพื้นที่", page: 83 },
        { num: "06", label: "รากแก้วความสุข & สุขภาวะทางปัญญา", page: 133 }
      ]
    },
    thitikorn: {
      key: "thitikorn",
      speakerTitle: "สไลด์บรรยาย นพ.ฐิติกร โตโพธิ์ไทย (หมอแชมป์)",
      deckTitle: "Beyond the Clinic: How Can a Medical Doctor Create Larger Impact?",
      href: `exports/slides/RACM303_2569_Panel_Thitikorn_Beyond_the_Clinic.pdf?v=${IMG_VER}`,
      downloadName: "Beyond_the_Clinic_RACM303_2026_นพ.ฐิติกร_โตโพธิ์ไทย.pdf",
      total: 10,
      cover: `${IMG_DIR}/pol_thitikorn_addon_cover.jpg?v=${IMG_VER}`,
      chapters: [
        { num: "01", label: "เส้นทางแพทย์นอกห้องตรวจ", page: 2 },
        { num: "02", label: "3 ปีแรก อุบลฯ & ศูนย์อนามัย", page: 4 },
        { num: "03", label: "จากคลินิกสู่นโยบาย (IHPP)", page: 5 },
        { num: "04", label: "แผนกิจกรรมทางกายชาติ & WHA", page: 6 },
        { num: "05", label: "Ph.D. สิงคโปร์ & เมืองเอื้อสุขภาพ", page: 7 },
        { num: "06", label: "ผู้นำวิชาการ–บริหาร & ข้อคิด นศพ.", page: 8 }
      ]
    }
  };

  const moderator = "อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์";
  const moderatorRole = "ประธานรายวิชา RACM 303 · ภาควิชาเวชศาสตร์ชุมชน รามาธิบดี";
  const moderatorPhoto = "assets/photos/advisor_nuttawut.jpg";

  const artRootsParliament = "phc_parliament_roots.jpg";
  const chamberSuriyanChandra = "phc_suriyan_chandra.jpg";
  const communityBanyan = "phc_community_banyan.jpg";
  const city = "bg_04_youth_city_canopy.jpg";
  const roads = "bg_05_compass_crossroads.jpg";
  const water = "bg_06_ripples_perspective.jpg";
  const lamp = "bg_07_lantern_purpose.jpg";
  const hall = "bg_08_dialogue_constellation.jpg";
  const hospital = "bg_01_bedside_horizon.jpg";
  const rural = "bg_02_nahwa_to_world.jpg";

  const sessionMeta = "วันพฤหัสบดีที่ 24 ธันวาคม 2569  ·  13.30–16.30 น.";
  const enTitle = "PHC and Health Promotion Strengthening in Real-World Political Turbulence";
  const titleLines = [
    "การเสริมสร้างความเข้มแข็ง",
    "ของระบบสุขภาพปฐมภูมิและการสร้างเสริมสุขภาพ",
    "ท่ามกลางความผันผวนทางการเมืองและนโยบาย"
  ];
  const title =
    "การเสริมสร้างความเข้มแข็งของระบบสุขภาพปฐมภูมิและการสร้างเสริมสุขภาพ ท่ามกลางความผันผวนทางการเมืองและนโยบาย";
  const team = "รากฐานปฐมภูมิและสร้างเสริมสุขภาพ ท่ามกลางลมรัฐสภาและความผันผวนเชิงนโยบาย";
  const details = "ห้อง 2C2-03 ชั้น 2 อาคารพรีคลินิก";
  const two = (n) => String(n).padStart(2, "0");

  const speakers = [
    {
      name: "นพ.นิธิวัชร์ แสงเรือง",
      shortOrg: "รองเลขาธิการ สปสช.",
      role: "รองเลขาธิการสำนักงานหลักประกันสุขภาพแห่งชาติ (สปสช.)",
      pillar: "การคลัง & จัดซื้อบริการเชิงกลยุทธ์ (UHC)",
      lens: "แปลงงบเหมาจ่ายรายหัว ชุดสิทธิประโยชน์ P&P และกองทุน กปท. ท้องถิ่น ให้เกิด Effective Coverage จริงที่ด่านหน้า",
      avatar: `${IMG_DIR}/avatar_nithiwat.jpg?v=${IMG_VER}`,
      slideIdx: 1
    },
    {
      name: "นพ.พงศ์เทพ วงศ์วัชรไพบูลย์",
      shortOrg: "ผู้จัดการ สสส.",
      role: "ผู้จัดการกองทุนสนับสนุนการสร้างเสริมสุขภาพ (สสส.)",
      pillar: "กองทุนเชิงรุก & นวัตกรรมสังคมนอกระบบราชการ",
      lens: "ใช้ความยืดหยุ่นของกองทุนภาษีบาปจุดประกายต้นแบบชุมชน รับมือปัจจัยเสี่ยงเชิงพาณิชย์ (CDoH) และลดภาระโรค (DALYs)",
      avatar: `${IMG_DIR}/avatar_pongthep.jpg?v=${IMG_VER}`,
      slideIdx: 2,
      addonLabel: "📊 สไลด์ 144 หน้า"
    },
    {
      name: "นพ.ฐิติกร โตโพธิ์ไทย",
      shortOrg: "ผช.ผอ.กองกิจกรรมทางกายฯ กรมอนามัย · IHPP",
      role: "ผู้ช่วยผู้อำนวยการกองกิจกรรมทางกายเพื่อสุขภาพ กรมอนามัย / นักวิจัยเครือข่าย IHPP",
      pillar: "มาตรฐานชาติ ความร่วมมือหลายภาคส่วน & ดิจิทัล",
      lens: "วางร่มแผนชาติ Joint KPI ข้ามกระทรวง แพลตฟอร์ม “ก้าวท้าใจ” และภาษาผลประโยชน์ร่วม (Co-benefits) กับเมืองและท้องถิ่น",
      avatar: `${IMG_DIR}/avatar_thitikorn.jpg?v=${IMG_VER}`,
      slideIdx: 3,
      addonLabel: "📊 สไลด์ 10 หน้า"
    },
    {
      name: "ดร. นพ.กติกา อรรฆศิลป์",
      shortOrg: "หัวหน้าฝ่าย PI, HITAP · IMRTA กรมการแพทย์",
      role: "หัวหน้าฝ่ายการผสานข้อมูลและประเมินโครงการส่งเสริมสุขภาพ (PI) HITAP / IMRTA กรมการแพทย์",
      pillar: "หลักฐานความคุ้มค่า (HTA) & ผสานข้อมูลอิสระ",
      lens: "ใช้ HTA, Real-World Data และ SROI เป็นเข็มทิศวิชาการคัดกรองนโยบายเร่งด่วนให้คุ้มค่า โปร่งใส และเป็นธรรม",
      avatar: `${IMG_DIR}/avatar_katika.jpg?v=${IMG_VER}`,
      slideIdx: 4
    }
  ];

  const topics = [
    {
      label: "จุดเริ่มต้น บทบาท และความเชื่อมโยงระหว่างหน่วยงาน",
      title: "จุดเริ่มต้นและความสนใจในการเข้ามาทำงานด้านระบบสุขภาพปฐมภูมิและการสร้างเสริมสุขภาพ",
      prompt:
        "จากการเริ่มต้นเส้นทางวิชาชีพในฐานะแพทย์ดูแลผู้ป่วยหน้างาน อะไรคือเหตุการณ์หรือข้อสังเกตที่ทำให้แต่ละท่านเริ่มตั้งคำถามต่อปัญหาสุขภาพในภาพกว้าง จนสนใจขยับเข้ามาทำงานด้านระบบสุขภาพปฐมภูมิและการสร้างเสริมสุขภาพในระดับกองทุน นโยบาย หรือการวิจัยพัฒนาระบบ และเมื่อเข้ามาทำงานตรงจุดนี้แล้ว ท่านมีมุมมองอย่างไรต่อบทบาทและความเชื่อมโยงในการทำงานร่วมกันระหว่างหน่วยงานต่าง ๆ ในระบบสุขภาพไทย?"
    },
    {
      label: "อุปสรรคท่ามกลางความผันผวนทางการเมือง วิธีจัดการ และจุดยืน/ทักษะ",
      title: "อุปสรรคและความท้าทายท่ามกลางความผันผวนทางการเมือง วิธีจัดการ และจุดยืนหรือทักษะที่ต้องฝึกฝนระหว่างทาง",
      prompt:
        "งานระบบปฐมภูมิและการสร้างเสริมสุขภาพมักต้องใช้เวลาต่อเนื่องในระยะยาว ขณะที่บริบทจริงมีความผันผวนทางการเมืองและการเปลี่ยนผ่านนโยบายอยู่เสมอ (เช่น การเปลี่ยนวาระนโยบายระยะสั้น ข้อถกเถียงเรื่องการแก้ไขกฎหมายและแหล่งทุน ข้อจำกัดด้านกฎระเบียบ หรืออิทธิพลจากปัจจัยเสี่ยงเชิงพาณิชย์) ในการทำงานที่ผ่านมา แต่ละท่านเจออุปสรรคหรือความท้าทายอะไรบ้าง มีแนวทางจัดการปัญหา ประสานงานกับผู้ที่มีมุมมองต่างกันหลายภาคส่วน รวมถึงนำข้อมูลหลักฐานและบทเรียนจากการทำงานมาใช้ประกอบการตัดสินใจอย่างไร และท่านคิดว่าการรับมือกับโจทย์เหล่านี้จำเป็นต้องมีจุดยืน หลักคิด หรือทักษะอะไรบ้างที่ต้องฝึกฝนระหว่างทาง?"
    },
    {
      label: "บทบาทแพทย์และศักยภาพชุมชน — ช่องว่างและโอกาสในการพัฒนา",
      title: "มุมมองต่อบทบาทแพทย์และศักยภาพชุมชน — ช่องว่างและโอกาสในการพัฒนา",
      prompt:
        "จากประสบการณ์ทำงานที่ผ่านมา แต่ละท่านมีความคิดเห็นอย่างไรต่อสถานะปัจจุบัน ช่องว่างหรือข้อจำกัด และโอกาสในการพัฒนาของสองส่วนนี้ ประการแรกคือ บทบาทของแพทย์ในการทำงานร่วมกับทีมสหวิชาชีพและภาคีในพื้นที่ การใช้ข้อมูลหรือศึกษาต่อยอดจากปัญหาหน้างาน และการเชื่อมโยงกลไกระบบไปใช้ในงานปฐมภูมิและสร้างเสริมสุขภาพ และประการที่สองคือ บทบาทและศักยภาพของชุมชนรวมถึงท้องถิ่นในการจัดการปัญหาสุขภาพและสภาพแวดล้อมของพื้นที่ตนเอง?"
    },
    {
      label: "มุมมองและข้อคิดทิ้งท้ายถึงนักศึกษาแพทย์ชั้นปีที่ 3",
      title: "มุมมองและข้อคิดทิ้งท้ายถึงนักศึกษาแพทย์ที่กำลังจะจบออกไป",
      prompt:
        "ในช่วงท้ายนี้ จากประสบการณ์การทำงานจริงของแต่ละท่าน มีมุมมองหรือข้อคิดทิ้งท้ายอะไรที่อยากฝากถึงนักศึกษาแพทย์ชั้นปีที่ 3 ที่กำลังจะจบออกไปเป็นแพทย์ใช้ทุน ทำงานร่วมกับทีมและชุมชน รวมถึงเข้าไปทำงานในระบบสุขภาพท่ามกลางบริบทที่เปลี่ยนแปลงอยู่เสมอ?"
    }
  ];

  const speakerTimelineSlides = [
    {
      type: "timeline",
      navLabel: "02 · นพ.นิธิวัชร์",
      dicutImg: "dicut_nithiwat.png",
      roleSubtitle: "รองเลขาธิการสำนักงานหลักประกันสุขภาพแห่งชาติ (สปสช.) · แพทย์เวชศาสตร์ป้องกัน (สุขภาพจิตชุมชน)",
      bg: artRootsParliament,
      kb: "kb-b",
      orbs: ["rgba(56,189,248,0.34)", "rgba(245,158,11,0.28)", "rgba(45,212,191,0.22)"],
      kicker: "วิทยากรท่านที่ 1 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากแพทย์รามาธิบดีและ ผอ.รพ.ชุมชนเมืองน่าน 3 แห่ง สู่การวิจัยเศรษฐศาสตร์การเมือง UHC และรองเลขาธิการ สปสช.",
      title: "นพ.นิธิวัชร์ แสงเรือง",
      haloLogos: [
        { key: "rama", logo: "logo_ramathibodi.png", label: "พ.บ. รามาธิบดี" },
        { key: "moph", logo: "logo_moph.png", label: "ผอ.รพ.ชุมชน จ.น่าน" },
        { key: "ihpp", logo: "logo_ihpp.png", label: "Research Fellow IHPP" },
        { key: "nhso", logo: "logo_nhso.png", label: "รองเลขาธิการ สปสช." },
        { key: "who", logo: "logo_who.png", label: "UHC & Global Health" }
      ],
      wallPhotos: [
        { img: rural, label: "01 · พ.บ. รามาฯ → รพ.น่าน & สันติสุข", pinIdx: 0 },
        { img: communityBanyan, label: "02 · ผอ.รพ.สันติสุข & นาน้อย · CFO สสจ.น่าน", pinIdx: 1 },
        { img: hospital, label: "03 · นักวิจัย IHPP · การเมือง UHC & SDH", pinIdx: 2 },
        { img: chamberSuriyanChandra, label: "04 · ผอ.รพ.บ่อเกลือ → ยุทธศาสตร์ สปสช.", pinIdx: 3 },
        { img: "phc_nithiwat_01_nhso.jpg", label: "05 · รองเลขาธิการ สปสช. · P&P & UHC", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "2554–2556",
          shortStop: "รามาฯ · รพ.น่าน & สันติสุข",
          orgKey: "rama",
          logo: "logo_ramathibodi.png",
          logoLabel: "รามาธิบดี · สธ.",
          roleTag: "Ramathibodi MD & Rural Frontline Physician",
          sceneLabel: "📍 คณะแพทยศาสตร์ รพ.รามาธิบดี → รพ.น่าน & รพ.สันติสุข จ.น่าน",
          bg: rural,
          headline: "พ.บ. รามาธิบดี & แพทย์เวชปฏิบัติด่านหน้าเมืองน่าน",
          text: "จบแพทย์รามาธิบดี เริ่มต้นแพทย์เพิ่มพูนทักษะ รพ.น่าน (2554–2555) และแพทย์ประจำ รพ.สันติสุข จ.น่าน สัมผัสชีวิตและระบบปฐมภูมิพื้นที่ภูเขาห่างไกล"
        },
        {
          year: "2556–2560",
          shortStop: "ผอ.รพ.สันติสุข & นาน้อย",
          orgKey: "moph",
          logo: "logo_moph.png",
          logoLabel: "สสจ.น่าน · สธ.",
          roleTag: "Community Hospital Director & Provincial CFO",
          sceneLabel: "📍 ผอ.รพ.สันติสุข (2556–2558) · ผอ.รพ.นาน้อย (2558–2560) · สสจ.น่าน",
          bg: communityBanyan,
          headline: "ผอ.รพ.ชุมชน 2 แห่ง & ทีมบริหารการเงิน–กำลังคน สสจ.น่าน",
          text: "บริหาร รพ.สันติสุข และ รพ.นาน้อย ควบคู่อนุกรรมการบริหารการเงินการคลัง (CFO) กำลังคน (CHRO) และพัฒนาระบบบริการสุขภาพจิตและยาเสพติด จ.น่าน"
        },
        {
          year: "2560–2563",
          shortStop: "นักวิจัย IHPP",
          orgKey: "ihpp",
          logo: "logo_ihpp.png",
          logoLabel: "IHPP · HPSR",
          roleTag: "UHC Political Economy & Effective Coverage Research",
          sceneLabel: "📍 สำนักงานพัฒนานโยบายสุขภาพระหว่างประเทศ (IHPP)",
          bg: hospital,
          headline: "วิจัยเศรษฐศาสตร์การเมือง UHC, Effective Coverage & เทศบาล",
          text: "Research Fellow ณ IHPP วิจัยการเมืองของการปฏิรูปบัตรทอง (Health Systems & Reform, 2019), Effective Coverage เบาหวาน–ความดัน และนโยบายเทศบาลจัดการ SDH"
        },
        {
          year: "2563–2567",
          shortStop: "รพ.บ่อเกลือ · ยุทธศาสตร์",
          orgKey: "who",
          logo: "logo_nhso.png",
          logoLabel: "รพ.บ่อเกลือ · สปสช.",
          roleTag: "Bo Kluea Hospital Director to NHSO Strategy",
          sceneLabel: "📍 ผอ.รพ.บ่อเกลือ จ.น่าน (2563–2565) → ผู้เชี่ยวชาญพิเศษ สปสช.",
          bg: chamberSuriyanChandra,
          headline: "จาก ผอ.รพ.บ่อเกลือ สู่แผนยุทธศาสตร์และการถ่ายโอนสู่ อปท.",
          text: "บริหาร รพ.บ่อเกลือ พื้นที่สูงชายแดน ก่อนเข้าสู่ สปสช. ด้านแผนและยุทธศาสตร์ (2565–2567) ร่วมอนุกรรมการบัญชียาหลักฯ และออกแบบการถ่ายโอนภารกิจสู่ อปท."
        },
        {
          year: "2567–ปัจจุบัน",
          shortStop: "รองเลขาธิการ สปสช.",
          orgKey: "nhso",
          logo: "logo_nhso.png",
          logoLabel: "รองเลขาธิการ สปสช.",
          roleTag: "Deputy Secretary-General, NHSO",
          sceneLabel: "📍 สำนักงานหลักประกันสุขภาพแห่งชาติ (สปสช.)",
          bg: "phc_nithiwat_01_nhso.jpg",
          headline: "รองเลขาธิการ สปสช. ขับเคลื่อน P&P, กปท. และความยั่งยืน UHC",
          text: "ผู้ช่วยเลขาธิการ (2567) สู่รองเลขาธิการ สปสช. (2568–ปัจจุบัน) ยกระดับชุดสิทธิประโยชน์ P&P, Self-care, กองทุน กปท. ท้องถิ่น และการจัดซื้อบริการเชิงกลยุทธ์"
        }
      ],
      notes: [
        "นพ.นิธิวัชร์ แสงเรือง รองเลขาธิการสำนักงานหลักประกันสุขภาพแห่งชาติ (สปสช. · พ.ศ. 2568–ปัจจุบัน) แพทย์ได้รับอนุมัติบัตรแสดงความรู้ความชำนาญในการประกอบวิชาชีพเวชกรรม สาขาเวชศาสตร์ป้องกัน แขนงสุขภาพจิตชุมชน แพทยสภา และอนุกรรมการพัฒนาบัญชียาหลักแห่งชาติ (พ.ศ. 2565–ปัจจุบัน)",
        "สำเร็จแพทยศาสตรบัณฑิต คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี มหาวิทยาลัยมหิดล เริ่มต้นปฏิบัติงานเป็นแพทย์เพิ่มพูนทักษะ รพ.น่าน (2554–2555) แพทย์ประจำ รพ.สันติสุข (2555–2556) และดำรงตำแหน่งผู้อำนวยการโรงพยาบาลชุมชนในจังหวัดน่านรวม 3 แห่ง ได้แก่ รพ.สันติสุข (2556–2558) รพ.นาน้อย (2558–2560) และ รพ.บ่อเกลือ (2563–2565) ควบคู่บทบาทอนุกรรมการบริหารการเงินการคลัง (CFO) กำลังคนด้านสุขภาพ (CHRO) และพัฒนาระบบบริการสุขภาพจิตและยาเสพติด สำนักงานสาธารณสุขจังหวัดน่าน",
        "ด้านงานวิจัยระบบและนโยบายสุขภาพ เป็นนักวิจัย (Research Fellow) ณ สำนักงานพัฒนานโยบายสุขภาพระหว่างประเทศ (IHPP · พ.ศ. 2560–2563) มีผลงานสำคัญ อาทิ งานศึกษาเศรษฐศาสตร์การเมืองของการปฏิรูปกฎหมายหลักประกันสุขภาพแห่งชาติไทย (ตีพิมพ์ในวารสาร Health Systems & Reform, 2019), การประเมินความครอบคลุมอย่างมีประสิทธิผล (Effective Coverage) ของบริการโรคเบาหวานและความดันโลหิตสูง, การศึกษากระบวนการนโยบายสาธารณะเพื่อจัดการปัจจัยกำหนดสุขภาพทางสังคม (SDH) ในเทศบาล 3 ระดับ (ร่วมกับ นพ.ฐิติกร โตโพธิ์ไทย และ นพ.อานนท์ กุลธรรมานุสรณ์, 2561) และการขับเคลื่อนการถ่ายโอนภารกิจสุขภาพสู่องค์กรปกครองส่วนท้องถิ่นอย่างยั่งยืน"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "แนะนำ นพ.นิธิวัชร์ แสงเรือง (รองเลขาธิการ สปสช.) — ศิษย์เก่ารามาธิบดีที่มีประสบการณ์ครบทั้ง 3 หมวก: ผอ.รพ.ชุมชนเมืองน่าน 3 แห่ง (สันติสุข, นาน้อย, บ่อเกลือ) + นักวิจัยเศรษฐศาสตร์การเมือง UHC ที่ IHPP + ผู้บริหารกองทุนบัตรทองระดับประเทศ",
              bullets: [
                "จุดเชื่อมสำคัญบนเวที: นพ.นิธิวัชร์ เคยทำงานที่ จ.น่าน ร่วมสายงานปฐมภูมิเดียวกับ นพ.พงศ์เทพ และเคยวิจัยเทศบาลจัดการ SDH ที่ IHPP ร่วมกับ นพ.ฐิติกร (2561) — ช่วยให้การสนทนาข้ามหน่วยงานลื่นไหลและเห็นรอยต่อจริง",
                "หมวกเชิงสถาบันในวันนี้: กลไกการคลังสุขภาพ การจัดซื้อบริการเชิงกลยุทธ์ (Strategic Purchasing) งบสร้างเสริมสุขภาพและป้องกันโรค (PP / PPA / กปท.) และการกำกับ Effective Coverage ท่ามกลางการถ่ายโอน รพ.สต. และลมการเมือง"
              ]
            }
          }
        : {})
    },
    {
      type: "timeline",
      navLabel: "03 · นพ.พงศ์เทพ",
      dicutImg: "dicut_pongthep.png",
      roleSubtitle: "ผู้จัดการกองทุนสนับสนุนการสร้างเสริมสุขภาพ (สสส.) · อดีต ผอ.สำนักสนับสนุนระบบสุขภาพปฐมภูมิ สธ.",
      bg: communityBanyan,
      kb: "kb-c",
      orbs: ["rgba(245,158,11,0.34)", "rgba(16,185,129,0.28)", "rgba(56,189,248,0.22)"],
      kicker: "วิทยากรท่านที่ 2 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากแพทย์ชนบทเมืองน่าน 28 ปี และรางวัลระบาดวิทยาโลก John Snow Award สู่ผู้จัดการกองทุน สสส.",
      title: "นพ.พงศ์เทพ วงศ์วัชรไพบูลย์ (หมอบอย)",
      addonBadges: [
        {
          label: "📊 สไลด์บรรยาย (144 หน้า) →",
          targetIdx: 7,
          pdfHref: PDF_DECKS.pongthep.href,
          pdfDownloadName: PDF_DECKS.pongthep.downloadName
        }
      ],
      haloLogos: [
        { key: "rama", logo: "logo_ramathibodi.png", label: "พ.บ. รามาธิบดี" },
        { key: "moph", logo: "logo_moph.png", label: "รพ.ทุ่งช้าง · รพ.น่าน" },
        { key: "who", logo: "logo_who.png", label: "FETP · John Snow Award" },
        { key: "hsri", logo: "logo_hsri.png", label: "สำนักปฐมภูมิ · วิจัย ATK" },
        { key: "thaihealth", logo: "logo_thaihealth.png", label: "ผู้จัดการกองทุน สสส." }
      ],
      wallPhotos: [
        { img: rural, label: "01 · พ.บ. รามาฯ → ผอ.รพ.ทุ่งช้าง จ.น่าน", pinIdx: 0 },
        { img: hospital, label: "02 · FETP · รางวัลโลก John Snow Award", pinIdx: 1 },
        { img: communityBanyan, label: "03 · 28 ปีปฐมภูมิเมืองน่าน & ปาฐกถารจิตบุรี", pinIdx: 2 },
        { img: roads, label: "04 · ผอ.สำนักปฐมภูมิ สธ. → ผอ.สำนักระบบสุขภาพ สสส.", pinIdx: 3 },
        { img: "phc_pongthep_01_thaihealth.jpg", label: "05 · ผู้จัดการกองทุน สสส. · นวัตกรรมสร้างเสริมสุขภาพ", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "2529–2540",
          shortStop: "รามาฯ · ผอ.รพ.ทุ่งช้าง",
          orgKey: "rama",
          logo: "logo_ramathibodi.png",
          logoLabel: "รามาธิบดี · สธ.",
          roleTag: "Ramathibodi MD & Border Community Hospital",
          sceneLabel: "📍 คณะแพทยศาสตร์ รพ.รามาธิบดี → รพ.ทุ่งช้าง จ.น่าน",
          bg: rural,
          headline: "พ.บ. รามาธิบดี & ผอ.รพ.ทุ่งช้าง พื้นที่ชายแดน จ.น่าน",
          text: "จบแพทย์รามาธิบดี (2529) มุ่งสู่พื้นที่ชนบทชายแดน จ.น่าน เป็น ผอ.รพ.ทุ่งช้าง เรียนรู้ว่าโรคในห้องตรวจล้วนมีรากเหง้าจากวิถีชีวิตและสิ่งแวดล้อมชุมชน"
        },
        {
          year: "2541–2543",
          shortStop: "FETP · John Snow Award",
          orgKey: "who",
          logo: "logo_who.png",
          logoLabel: "FETP · US CDC",
          roleTag: "Field Epidemiology & US CDC John Snow Award",
          sceneLabel: "📍 โครงการ FETP สำนักระบาดวิทยา · US CDC Epidemic Intelligence",
          bg: hospital,
          headline: "ระบาดวิทยาภาคสนาม & รางวัลระดับโลก John Snow Award",
          text: "แพทย์ประจำบ้าน FETP สอบสวนการระบาดโรคพิษโบทูลินัมจากหน่อไม้อัดปี๊บ จ.น่าน จนคว้ารางวัล John Snow Award จาก US CDC (2541) นำไปสู่การแก้ต้นเหตุระดับชุมชน"
        },
        {
          year: "2544–2564",
          shortStop: "รอง ผอ.ปฐมภูมิ รพ.น่าน",
          orgKey: "moph",
          logo: "logo_moph.png",
          logoLabel: "รพ.น่าน · แพทย์ชนบท",
          roleTag: "28 Years Strengthening Nan Primary Care",
          sceneLabel: "📍 รอง ผอ.ฝ่ายปฐมภูมิ รพ.น่าน · ชมรมแพทย์ชนบท",
          bg: communityBanyan,
          headline: "28 ปีสร้างรากฐานปฐมภูมิเมืองน่าน & ตรวจทานคุณภาพ ATK",
          text: "รอง ผอ.ฝ่ายปฐมภูมิ รพ.น่าน รับรางวัลศิษย์เก่าแพทย์รามาธิบดีดีเด่นด้านอุทิศตนเพื่อสังคม & องค์ปาฐกรจิตบุรี (2561) และนำทีมวิจัยตรวจสอบความแม่นยำชุดตรวจ ATK ช่วงโควิด-19"
        },
        {
          year: "2565–2566",
          shortStop: "ผอ.สำนักปฐมภูมิ · สสส.",
          orgKey: "hsri",
          logo: "logo_moph.png",
          logoLabel: "สธ. · สสส.",
          roleTag: "National Primary Health Care & Health System Bridge",
          sceneLabel: "📍 สำนักสนับสนุนระบบสุขภาพปฐมภูมิ สธ. → สำนักพัฒนาระบบสุขภาพ สสส.",
          bg: roads,
          headline: "เชื่อมกลไกระบบสุขภาพปฐมภูมิ สธ. เข้ากับงานสร้างเสริมสุขภาพ",
          text: "ดำรงตำแหน่ง ผอ.สำนักสนับสนุนระบบสุขภาพปฐมภูมิ สธ. และ ผอ.สำนักสนับสนุนการพัฒนาระบบสุขภาพ สสส. ยึดโยงทีมหมอครอบครัว พชอ. และการจัดการปัจจัยเสี่ยง"
        },
        {
          year: "2567–ปัจจุบัน",
          shortStop: "ผู้จัดการกองทุน สสส.",
          orgKey: "thaihealth",
          logo: "logo_thaihealth.png",
          logoLabel: "ผู้จัดการ สสส.",
          roleTag: "CEO, Thai Health Promotion Foundation (ThaiHealth)",
          sceneLabel: "📍 สำนักงานกองทุนสนับสนุนการสร้างเสริมสุขภาพ (สสส.)",
          bg: "phc_pongthep_01_thaihealth.jpg",
          headline: "ผู้จัดการกองทุน สสส. จุดประกายนวัตกรรมสังคมรับมือ CDoH",
          text: "บริหารกองทุนภาษีบาปเชิงรุก (ม.ค. 2567–ปัจจุบัน) มุ่งลดภาระโรค (DALYs) รับมือปัจจัยเสี่ยงเชิงพาณิชย์ (บุหรี่ไฟฟ้า สุรา อาหารหวานมันเค็ม PM2.5) และพิสูจน์ SROI"
        }
      ],
      notes: [
        "นพ.พงศ์เทพ วงศ์วัชรไพบูลย์ (หมอบอย) ผู้จัดการกองทุนสนับสนุนการสร้างเสริมสุขภาพ (สสส. · มกราคม 2567–ปัจจุบัน) แพทย์ผู้เชี่ยวชาญด้านเวชศาสตร์ป้องกัน แขนงระบาดวิทยา และอดีตผู้อำนวยการสำนักสนับสนุนระบบสุขภาพปฐมภูมิ กระทรวงสาธารณสุข",
        "สำเร็จแพทยศาสตรบัณฑิต คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี มหาวิทยาลัยมหิดล (พ.ศ. 2529) ปฏิบัติงานในพื้นที่จังหวัดน่านยาวนานกว่า 28 ปี ทั้งในฐานะผู้อำนวยการโรงพยาบาลทุ่งช้าง และรองผู้อำนวยการฝ่ายปฐมภูมิ โรงพยาบาลน่าน ผ่านการฝึกอบรมระบาดวิทยาภาคสนาม (FETP) และได้รับรางวัลระดับนานาชาติ John Snow Award จากศูนย์ควบคุมและป้องกันโรคแห่งสหรัฐอเมริกา (US CDC · พ.ศ. 2541) จากผลงานสอบสวนและควบคุมโรคโบทูลิซึมจากหน่อไม้อัดปี๊บ",
        "ได้รับคัดเลือกเป็นศิษย์เก่าแพทย์รามาธิบดีดีเด่น ด้านอุทิศตนเพื่อสังคม และองค์ปาฐกปาฐกถารจิตบุรี (พ.ศ. 2561) ก่อนเข้ามาเชื่อมระบบบริการปฐมภูมิภาครัฐเข้ากับกลไกกองทุนสร้างเสริมสุขภาพเชิงรุกของ สสส. เพื่อจุดประกายนวัตกรรมชุมชน ขับเคลื่อนนโยบายสาธารณะลดปัจจัยเสี่ยง และสร้างความยั่งยืนด้านสุขภาวะให้สังคมไทย"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "แนะนำ นพ.พงศ์เทพ วงศ์วัชรไพบูลย์ (ผู้จัดการ สสส.) — ต้นแบบแพทย์รามาธิบดีที่ทำงานปฐมภูมิและระบาดวิทยาภาคสนามที่ จ.น่าน 28 ปี ก่อนบริหารสำนักปฐมภูมิ สธ. และก้าวขึ้นเป็นผู้จัดการกองทุน สสส.",
              bullets: [
                "หมวกเชิงสถาบันในวันนี้: กลไกกองทุนภาษีบาป (Earmarked Sin Tax 2%) ที่มีความคล่องตัวนอกระบบราชการ ทำหน้าที่เป็น ‘กองหน้าทดลองนวัตกรรม’ (R&D Sandbox) สานพลังประชาสังคมและรับมือปัจจัยกำหนดสุขภาพเชิงพาณิชย์ (CDoH) ก่อนส่งไม้ต่อให้ระบบหลักขยายผล"
              ]
            }
          }
        : {})
    },
    {
      type: "timeline",
      navLabel: "04 · นพ.ฐิติกร",
      dicutImg: "dicut_thitikorn.png",
      roleSubtitle: "ผู้ช่วยผู้อำนวยการกองกิจกรรมทางกายเพื่อสุขภาพ กรมอนามัย · นักวิจัยเครือข่าย IHPP",
      bg: city,
      kb: "kb-d",
      orbs: ["rgba(16,185,129,0.34)", "rgba(56,189,248,0.28)", "rgba(245,158,11,0.22)"],
      kicker: "วิทยากรท่านที่ 3 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากนักวิจัยระบบสุขภาพและยุทธศาสตร์กิจกรรมทางกายชาติ สู่แพลตฟอร์ม “ก้าวท้าใจ” 5.37 ล้านคน และวิจัยเมืองสุขภาวะ",
      title: "นพ.ฐิติกร โตโพธิ์ไทย",
      addonBadges: [
        {
          label: "📊 สไลด์บรรยาย (10 หน้า) →",
          targetIdx: 8,
          pdfHref: PDF_DECKS.thitikorn.href,
          pdfDownloadName: PDF_DECKS.thitikorn.downloadName
        }
      ],
      haloLogos: [
        { key: "ihpp", logo: "logo_ihpp.png", label: "นักวิจัยเครือข่าย IHPP" },
        { key: "anamai", logo: "logo_anamai.png", label: "กรมอนามัย สธ." },
        { key: "moph", logo: "logo_moph.png", label: "ก้าวท้าใจ · 5.37 ล้านคน" },
        { key: "nus", logo: "logo_nus.png", label: "Ph.D. NUS สิงคโปร์" },
        { key: "who", logo: "logo_who.png", label: "Active Cities & HiAP" }
      ],
      wallPhotos: [
        { img: hospital, label: "01 · แพทย์ระบบสาธารณสุข & นักวิจัย IHPP", pinIdx: 0 },
        { img: roads, label: "02 · แผนกิจกรรมทางกายชาติ 2561–2573", pinIdx: 1 },
        { img: city, label: "03 · แพลตฟอร์มดิจิทัล “ก้าวท้าใจ” 5.37 ล้านคน", pinIdx: 2 },
        { img: water, label: "04 · Ph.D. NUS & วิจัยเทศบาล 7 จังหวัด", pinIdx: 3 },
        { img: chamberSuriyanChandra, label: "05 · ผช.ผอ.กองกิจกรรมทางกายฯ · Co-benefits", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "รากฐาน HPSR",
          shortStop: "กรมอนามัย · IHPP",
          orgKey: "ihpp",
          logo: "logo_ihpp.png",
          logoLabel: "IHPP · กรมอนามัย",
          roleTag: "Public Health Physician & HPSR Researcher",
          sceneLabel: "📍 กองกิจกรรมทางกายเพื่อสุขภาพ กรมอนามัย · สำนักงาน IHPP",
          bg: hospital,
          headline: "จากเวชปฏิบัติสู่งานวิจัยนโยบายสาธารณะและท้องถิ่นจัดการ SDH",
          text: "มุ่งเส้นทางแพทย์ระบบสาธารณสุขและนักวิจัย IHPP ศึกษากระบวนการนโยบายเทศบาลจัดการปัจจัยกำหนดสุขภาพทางสังคม (SDH) ร่วมกับ นพ.นิธิวัชร์ และทีมวิจัย (2561)"
        },
        {
          year: "2561–2573",
          shortStop: "แผนกิจกรรมทางกายชาติ",
          orgKey: "anamai",
          logo: "logo_anamai.png",
          logoLabel: "กรมอนามัย สธ.",
          roleTag: "National Physical Activity Plan & Cross-Ministry KPIs",
          sceneLabel: "📍 แผนปฏิบัติการด้านกิจกรรมทางกายระดับชาติ พ.ศ. 2561–2573",
          bg: roads,
          headline: "วางร่มยุทธศาสตร์ชาติ & Joint KPI เชื่อมมากกว่า 12 กระทรวง",
          text: "ร่วมขับเคลื่อนแผนปฏิบัติการด้านกิจกรรมทางกายระดับชาติ พ.ศ. 2561–2573 และออกแบบมาตรฐานพื้นที่เอื้อสุขภาพในโรงเรียน สถานประกอบการ ชุมชน และเมือง"
        },
        {
          year: "2563–ปัจจุบัน",
          shortStop: "แพลตฟอร์ม “ก้าวท้าใจ”",
          orgKey: "moph",
          logo: "logo_moph.png",
          logoLabel: "ก้าวท้าใจ · สธ.",
          roleTag: "National Digital Health Promotion at 5.37M Scale",
          sceneLabel: "📍 แพลตฟอร์มดิจิทัล “ก้าวท้าใจ” (National Steps Challenge)",
          bg: city,
          headline: "นวัตกรรมดิจิทัล “ก้าวท้าใจ” ขยายผลสู่ประชาชน 5.37 ล้านคน",
          text: "พัฒนาและวิจัยประเมินผลแพลตฟอร์มสร้างเสริมกิจกรรมทางกายระดับชาติผ่านระบบดิจิทัลและกลไกพฤติกรรมศาสตร์ ปรับตัวทันต่อวิกฤตโควิด-19 และฝุ่น PM2.5"
        },
        {
          year: "Ph.D. NUS",
          shortStop: "วิจัยเมืองสุขภาวะ 7 จว.",
          orgKey: "nus",
          logo: "logo_nus.png",
          logoLabel: "NUS Public Health",
          roleTag: "Ph.D. at NUS & Healthy Municipalities Research",
          sceneLabel: "📍 Saw Swee Hock School of Public Health, NUS · เทศบาลไทย 7 จังหวัด",
          bg: water,
          headline: "ดุษฎีบัณฑิต NUS สิงคโปร์ & ถอดรหัสผู้นำเทศบาลสร้างเมืองสุขภาพ",
          text: "สำเร็จปริญญาเอกจากมหาวิทยาลัยแห่งชาติสิงคโปร์ (NUS) วิจัยเชิงระบบร่วมกับเทศบาล 7 จังหวัดเรื่องการพัฒนาสิ่งแวดล้อมเมืองเพื่อวิถีชีวิตกระฉับกระเฉง (BMJ Global Health, 2025)"
        },
        {
          year: "ปัจจุบัน",
          shortStop: "ผช.ผอ.กองกิจกรรมทางกายฯ",
          orgKey: "who",
          logo: "logo_anamai.png",
          logoLabel: "กรมอนามัย · IHPP",
          roleTag: "Assistant Director, DoPAH & Co-benefits Translator",
          sceneLabel: "📍 กองกิจกรรมทางกายเพื่อสุขภาพ กรมอนามัย กระทรวงสาธารณสุข",
          bg: chamberSuriyanChandra,
          headline: "ผช.ผอ.กองกิจกรรมทางกายฯ เชื่อมมาตรฐาน ดิจิทัล & Co-benefits",
          text: "นายแพทย์ชำนาญการพิเศษและผู้ช่วย ผอ.กองกิจกรรมทางกายฯ ใช้ข้อมูลกำกับช่องว่างความเป็นธรรม (Equity Gap) และสื่อสารผลประโยชน์ร่วมกับภาคเมือง ขนส่ง และท้องถิ่น"
        }
      ],
      notes: [
        "นพ.ฐิติกร โตโพธิ์ไทย ผู้ช่วยผู้อำนวยการ (นายแพทย์ชำนาญการพิเศษ) กองกิจกรรมทางกายเพื่อสุขภาพ กรมอนามัย กระทรวงสาธารณสุข และนักวิจัยเครือข่ายสำนักงานพัฒนานโยบายสุขภาพระหว่างประเทศ (IHPP)",
        "สำเร็จการศึกษาระดับปริญญาเอก (Ph.D.) ด้านการวิจัยสาธารณสุข ณ Saw Swee Hock School of Public Health, National University of Singapore (NUS) ประเทศสิงคโปร์ โดยมีผลงานวิจัยตีพิมพ์ระดับนานาชาติทั้งด้านการประเมินแพลตฟอร์มสร้างเสริมสุขภาพดิจิทัลระดับประชากร “ก้าวท้าใจ” (ผู้เข้าร่วมสะสมกว่า 5.37 ล้านคน) และการถอดบทเรียนเชิงระบบร่วมกับผู้บริหารเทศบาลไทย 7 จังหวัดในการพัฒนาสิ่งแวดล้อมเมืองที่เอื้อต่อกิจกรรมทางกาย (BMJ Global Health, 2025)",
        "ทำหน้าที่เชื่อมมาตรฐานวิชาการภาครัฐ แผนปฏิบัติการระดับชาติ พ.ศ. 2561–2573 และตัวชี้วัดร่วมข้ามกระทรวง (Joint KPI) เข้ากับการทำงานขององค์กรปกครองส่วนท้องถิ่นและหน่วยบริการปฐมภูมิ โดยเน้นการแปลเป้าหมายสุขภาพให้เป็นผลประโยชน์ร่วม (Co-benefits) ของทุกภาคส่วน"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "แนะนำ นพ.ฐิติกร โตโพธิ์ไทย (ผช.ผอ.กองกิจกรรมทางกายเพื่อสุขภาพ กรมอนามัย / IHPP) — ผู้เชื่อมหมวกหน่วยงานวิชาการภาครัฐ (Normative & Standard Setter) เข้ากับนวัตกรรมดิจิทัล ‘ก้าวท้าใจ’ และงานวิจัยเทศบาลสร้างเมืองสุขภาวะ",
              bullets: [
                "หมวกเชิงสถาบันในวันนี้: การวางร่มแผนปฏิบัติการระดับชาติระยาว (พ.ศ. 2561–2573) เพื่อประคองทิศทางข้ามรัฐบาล การใช้ภาษา Co-benefits คุยกับกระทรวงนอกภาคสุขภาพและนายกเทศมนตรี และการใช้ข้อมูลดิจิทัลระวังไม่ให้เกิด Digital Divide"
              ]
            }
          }
        : {})
    },
    {
      type: "timeline",
      navLabel: "05 · ดร. นพ.กติกา",
      dicutImg: "dicut_katika.png",
      roleSubtitle: "หัวหน้าฝ่ายการผสานข้อมูลและประเมินโครงการส่งเสริมสุขภาพ (PI) HITAP · แพทย์ IMRTA กรมการแพทย์",
      bg: hall,
      kb: "kb-a",
      orbs: ["rgba(56,189,248,0.34)", "rgba(168,85,247,0.26)", "rgba(245,158,11,0.24)"],
      kicker: "วิทยากรท่านที่ 4 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากแพทย์กรมการแพทย์และงานวิจัยทดลอง Cluster RCT สู่การผสานข้อมูลและประเมินความคุ้มค่านโยบายสร้างเสริมสุขภาพ",
      title: "ดร. นพ.กติกา อรรฆศิลป์ (หมอโกชิ)",
      haloLogos: [
        { key: "dms", logo: "logo_dms.png", label: "IMRTA กรมการแพทย์" },
        { key: "moph", logo: "logo_moph.png", label: "PAW Cluster RCT" },
        { key: "nus", logo: "logo_nus.png", label: "Ph.D. NUS สิงคโปร์" },
        { key: "hitap", logo: "logo_hitap.png", label: "หัวหน้าฝ่าย PI · HITAP" },
        { key: "nhso", logo: "logo_nhso.png", label: "HTA สู่ชุดสิทธิประโยชน์" }
      ],
      wallPhotos: [
        { img: hospital, label: "01 · แพทย์ IMRTA กรมการแพทย์", pinIdx: 0 },
        { img: city, label: "02 · นักวิจัยหลัก PAW Cluster RCT", pinIdx: 1 },
        { img: water, label: "03 · Ph.D. NUS · เศรษฐศาสตร์ & ข้อมูล", pinIdx: 2 },
        { img: "phc_katika_01_pi.jpg", label: "04 · ก่อตั้งฝ่าย PI มูลนิธิ HITAP", pinIdx: 3 },
        { img: chamberSuriyanChandra, label: "05 · HTA นโยบายเร่งด่วน & Clinical AI", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "รากฐาน HTA",
          shortStop: "IMRTA กรมการแพทย์",
          orgKey: "dms",
          logo: "logo_dms.png",
          logoLabel: "IMRTA กรมการแพทย์",
          roleTag: "Physician in Medical Research & Technology Assessment",
          sceneLabel: "📍 สถาบันวิจัยและประเมินเทคโนโลยีทางการแพทย์ (IMRTA) กรมการแพทย์",
          bg: hospital,
          headline: "แพทย์ IMRTA กรมการแพทย์ ขยายมุมมองคลินิกสู่ความคุ้มค่าระบบ",
          text: "ปฏิบัติงานสังกัดสถาบันวิจัยและประเมินเทคโนโลยีทางการแพทย์ (IMRTA) กรมการแพทย์ เชื่อมหลักฐานทางคลินิกเข้ากับการประเมินเทคโนโลยีและเศรษฐศาสตร์สาธารณสุข"
        },
        {
          year: "PAW Trial",
          shortStop: "PAW Cluster RCT",
          orgKey: "moph",
          logo: "logo_moph.png",
          logoLabel: "HITAP · สธ.",
          roleTag: "Physical Activity at Work (PAW) Cluster RCT",
          sceneLabel: "📍 โครงการทดลองแบบสุ่มระดับกลุ่มในสถานที่ทำงาน (PAW Cluster RCT)",
          bg: city,
          headline: "นักวิจัยหลัก PAW Cluster RCT ทดสอบมาตรการลดเนือยนิ่งคนทำงาน",
          text: "ออกแบบและประเมินผลมาตรการองค์ประกอบผสมเพื่อลดพฤติกรรมเนือยนิ่งในสถานที่ทำงานไทย ทั้งด้านประสิทธิผลทางสุขภาพ พฤติกรรมศาสตร์ และต้นทุนทางเศรษฐศาสตร์"
        },
        {
          year: "ดุษฎีบัณฑิต",
          shortStop: "Ph.D. NUS สิงคโปร์",
          orgKey: "nus",
          logo: "logo_nus.png",
          logoLabel: "NUS Public Health",
          roleTag: "Ph.D. in Public Health Research, NUS",
          sceneLabel: "📍 Saw Swee Hock School of Public Health, National University of Singapore",
          bg: water,
          headline: "ดุษฎีบัณฑิต NUS ผสานระบาดวิทยาทดลอง เศรษฐศาสตร์ & Data",
          text: "สำเร็จปริญญาเอกจากมหาวิทยาลัยแห่งชาติสิงคโปร์ (NUS) พัฒนาวิธีวิทยาการประเมินมาตรการสร้างเสริมสุขภาพและพฤติกรรมที่ซับซ้อนในบริบทโลกความจริง"
        },
        {
          year: "ฝ่าย PI",
          shortStop: "ก่อตั้งฝ่าย PI · HITAP",
          orgKey: "hitap",
          logo: "logo_hitap.png",
          logoLabel: "ฝ่าย PI · HITAP",
          roleTag: "Founder & Head of Precise Interventions (PI) Unit",
          sceneLabel: "📍 ฝ่ายการผสานข้อมูลและประเมินโครงการส่งเสริมสุขภาพ (PI) มูลนิธิ HITAP",
          bg: "phc_katika_01_pi.jpg",
          headline: "ก่อตั้งฝ่าย PI มูลนิธิ HITAP ประเมินโครงการส่งเสริมสุขภาพแม่นยำ",
          text: "นำทีมสหสาขา (แพทย์ นักเศรษฐศาสตร์ วิศวกรซอฟต์แวร์ Data Scientist) พัฒนาคู่มือประเมินโครงการกิจกรรมทางกาย Active School และนวัตกรรมเกมสุขภาพ (Carbon Quest · รู้เท่าทันบุหรี่ไฟฟ้า)"
        },
        {
          year: "ปัจจุบัน",
          shortStop: "HTA นโยบาย & AI",
          orgKey: "nhso",
          logo: "logo_hitap.png",
          logoLabel: "HITAP · UHC Evidence",
          roleTag: "Independent Policy Impact Evaluation & Clinical AI HTA",
          sceneLabel: "📍 มูลนิธิ HITAP · ระบบหลักประกันสุขภาพและนโยบายสาธารณะระดับชาติ",
          bg: chamberSuriyanChandra,
          headline: "ประเมินผลนโยบายเร่งด่วนอิสระ & วางเกณฑ์ประเมิน Clinical AI",
          text: "ใช้ Real-World Data ประเมินผลกระทบนโยบายสำคัญ (อาทิ Cancer Anywhere และมาตรการขยายเวลาจำหน่ายแอลกอฮอล์) พร้อมพัฒนา Reference Case ประเมินความคุ้มค่า AI ทางการแพทย์"
        }
      ],
      notes: [
        "ดร. นพ.กติกา อรรฆศิลป์ (หมอโกชิ) หัวหน้าฝ่ายการผสานข้อมูลและประเมินโครงการส่งเสริมสุขภาพ (Precise Interventions: PI) มูลนิธิโครงการประเมินเทคโนโลยีและนโยบายด้านสุขภาพ (HITAP) และแพทย์สังกัดสถาบันวิจัยและประเมินเทคโนโลยีทางการแพทย์ (IMRTA) กรมการแพทย์ กระทรวงสาธารณสุข",
        "สำเร็จการศึกษาระดับปริญญาเอก (Ph.D.) จาก Saw Swee Hock School of Public Health, National University of Singapore (NUS) ประเทศสิงคโปร์ เชี่ยวชาญการออกแบบการวิจัยทดลองเชิงประยุกต์ (เช่น โครงการ Physical Activity at Work: PAW Cluster RCT) การผสานฐานข้อมูลสุขภาพขนาดใหญ่ (Real-World Data Linkage) และการประเมินความคุ้มค่าทางเศรษฐศาสตร์ของมาตรการสร้างเสริมสุขภาพและป้องกันโรค",
        "ก่อตั้งฝ่าย PI ณ มูลนิธิ HITAP เพื่อทำหน้าที่เสมือน ‘เข็มทิศหลักฐานวิชาการที่เป็นอิสระ’ ช่วยประเมินทั้งประสิทธิผล ความคุ้มค่า ภาระงบประมาณ และผลกระทบด้านความเป็นธรรมของนโยบายสาธารณะเร่งด่วน เทคโนโลยีดิจิทัล และ AI ทางการแพทย์ ก่อนและหลังการตัดสินใจเชิงนโยบาย"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "แนะนำ ดร. นพ.กติกา อรรฆศิลป์ (หัวหน้าฝ่าย PI, HITAP / IMRTA กรมการแพทย์) — ตัวแทนกลไกประเมินความคุ้มค่าและผสานข้อมูลวิชาการอิสระ (Evidence & HTA Compass)",
              bullets: [
                "หมวกเชิงสถาบันในวันนี้: การทำหน้าที่เป็น ‘เกราะคุ้มกันทางวิชาการ’ (Evidence Guardrail) ในยามที่กระแสการเมืองผลักดันนโยบายเร่งด่วน — พิสูจน์ว่ามาตรการสร้างเสริมสุขภาพและดิจิทัล/AI ตัวใดคุ้มค่าจริง วัดผลได้จริง และไม่ซ้ำเติมความเหลื่อมล้ำ"
              ]
            }
          }
        : {})
    }
  ];

  const rawSlides = [
    {
      layout: "cover",
      navLabel: "01 · เปิดเวที",
      bg: artRootsParliament,
      kicker: "RACM 303   /   PANEL DISCUSSION",
      title,
      logline: team,
      notes: [
        `${enTitle}: ${title}`,
        `${sessionMeta} · ${details} (เช็คชื่อ)`,
        "วัตถุประสงค์การเรียนรู้: 1) เชื่อมโยงภารกิจสาธารณสุขและการสร้างเสริมสุขภาพ (Ottawa Charter, COM-B) เข้ากับระบบสุขภาพปฐมภูมิ (PHC) การอภิบาล และการคลังสุขภาพให้เป็นเนื้อเดียวกันกับระบบบริการสุขภาพในโลกจริง | 2) วิเคราะห์การใช้กลไกคานงัดเชิงระบบ (PHC Levers: กติกาอภิบาลและนโยบายสาธารณะ การคลังและจัดซื้อบริการ ความร่วมมือหลายภาคส่วน เทคโนโลยีดิจิทัล และการประเมินความคุ้มค่า) เพื่อเสริมสร้างความเข้มแข็งและ Effective Coverage ของระบบ UHC ท่ามกลางความผันผวนทางการเมืองและนโยบาย ผ่านมุมมอง 4 หน่วยงานหลัก (สปสช., สสส., กรมอนามัย, HITAP)"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "13.30–13.50 น. (20 นาที): เปิดเวทีเสวนาคาบสุดท้ายของหมวดระบบสุขภาพ เชื่อมภาพ ‘รากฐานระบบสุขภาพปฐมภูมิและชุมชน’ กับ ‘ลมรัฐสภาและความผันผวนเชิงนโยบาย’ แล้วแนะนำเส้นทางวิชาชีพ 5 สถานีของวิทยากรทั้ง 4 หน่วยงานหลัก",
              bullets: [
                "ชี้ให้เห็นว่าวันนี้บนเวทีมีครบทั้ง 4 ฟันเฟืองหลักของประเทศ: ผู้ซื้อบริการแทนประชาชน (สปสช. · นพ.นิธิวัชร์) + กองทุนจุดประกายนวัตกรรมสร้างเสริมสุขภาพ (สสส. · นพ.พงศ์เทพ) + ผู้วางมาตรฐานวิชาการและแพลตฟอร์มระดับชาติ (กรมอนามัย/IHPP · นพ.ฐิติกร) + ผู้ประเมินความคุ้มค่าและผสานข้อมูลอิสระ (HITAP/IMRTA · ดร. นพ.กติกา)",
                "คลิกที่การ์ดชื่อวิทยากรบนหน้าปกเพื่อกระโดดเข้าสู่สไลด์เส้นทางวิชาชีพ 5 สถานีของแต่ละท่านได้ทันที"
              ]
            }
          }
        : {})
    },
    ...speakerTimelineSlides,
    {
      layout: "phc-levers",
      navLabel: "06 · กรอบ 6BB & เขยื้อนภูเขา",
      bg: chamberSuriyanChandra,
      kicker: "กรอบแนวคิดเวทีเสวนา   /   SIX BUILDING BLOCKS  ×  สามเหลี่ยมเขยื้อนภูเขา  ×  PHC LEVERS",
      title: "เชื่อม 6 องค์ประกอบระบบสุขภาพ & สามเหลี่ยมเขยื้อนภูเขา สู่ปฐมภูมิที่เข้มแข็ง",
      sixBlocks: [
        { icon: "👥", code: "คน", sub: "ทีมปฐมภูมิ · อสม." },
        { icon: "💰", code: "เงิน", sub: "P&P · กปท. · สสส." },
        { icon: "🩺", code: "ของ", sub: "ยา · วัคซีน · ดิจิทัล" },
        { icon: "📊", code: "ข้อมูล", sub: "RWD · HTA · KPI" },
        { icon: "⚖️", code: "อภิบาล", sub: "กติกา · แผนชาติ" }
      ],
      sixOutcome: {
        icon: "🏥",
        code: "สร้างเสริมสุขภาพ & บริการปฐมภูมิ",
        sub: "Ottawa Charter · COM-B → Effective Coverage"
      },
      leverCards: [
        {
          num: "01",
          lever: "💰 เงิน · 🩺 ของ · ⚖️ สัญญาจัดซื้อ  |  🔺 พลังนโยบาย & การคลัง",
          org: "สปสช. · นพ.นิธิวัชร์ แสงเรือง",
          avatar: `${IMG_DIR}/avatar_nithiwat.jpg?v=${IMG_VER}`,
          targetIdx: 1,
          desc: "ออกแบบงบเหมาจ่ายรายหัว ชุดสิทธิประโยชน์ P&P และกองทุน กปท. ท้องถิ่น แปลงสิทธิบนกระดาษสู่บริการปฐมภูมิจริง"
        },
        {
          num: "02",
          lever: "💰 ทุนเชิงรุก · 👥 คน/ภาคี · ⚖️ ลดเสี่ยง  |  🔺 พลังเครือข่าย & ชุมชน",
          org: "สสส. · นพ.พงศ์เทพ วงศ์วัชรไพบูลย์",
          avatar: `${IMG_DIR}/avatar_pongthep.jpg?v=${IMG_VER}`,
          targetIdx: 2,
          desc: "ใช้กองทุนภาษีบาปนอกระบบราชการ จุดประกายนวัตกรรมชุมชน สานพลังประชาสังคม และรับมือปัจจัยเสี่ยงเชิงพาณิชย์ (CDoH)"
        },
        {
          num: "03",
          lever: "⚖️ อภิบาลมาตรฐาน · 🩺 ดิจิทัล · 👥 คน  |  🔺 เชื่อมพลังความรู้สู่นโยบาย",
          org: "กรมอนามัย / IHPP · นพ.ฐิติกร โตโพธิ์ไทย",
          avatar: `${IMG_DIR}/avatar_thitikorn.jpg?v=${IMG_VER}`,
          targetIdx: 3,
          desc: "วางร่มแผนชาติระยาว Joint KPI ข้ามกระทรวง แพลตฟอร์ม “ก้าวท้าใจ” และภาษาผลประโยชน์ร่วม (Co-benefits) กับเมืองและท้องถิ่น"
        },
        {
          num: "04",
          lever: "📊 ข้อมูล · 🩺 เทคโนโลยี · ความคุ้มค่า  |  🔺 พลังความรู้ & หลักฐานอิสระ",
          org: "HITAP / IMRTA · ดร. นพ.กติกา อรรฆศิลป์",
          avatar: `${IMG_DIR}/avatar_katika.jpg?v=${IMG_VER}`,
          targetIdx: 4,
          desc: "ผสาน Real-World Data, HTA และ SROI เป็นเข็มทิศวิชาการอิสระ คัดกรองนโยบายเร่งด่วนให้คุ้มค่า โปร่งใส และเป็นธรรม"
        }
      ],
      notes: [
        "กรอบแนวคิดบูรณาการประจำคาบเสวนา — Six Building Blocks × สามเหลี่ยมเขยื้อนภูเขา (ศ.นพ.ประเวศ วะสี) × PHC Levers:",
        "1) มิติกลไกขับเคลื่อนงานซับซ้อนและยาก (สามเหลี่ยมเขยื้อนภูเขา · ศ.นพ.ประเวศ วะสี): ‘การขับเคลื่อนงานที่ซับซ้อน ยาก ๆ ต้องใช้สามเหลี่ยมเขยื้อนภูเขา’ ประสาน 3 พลังหลัก — พลังนโยบาย [สปสช., กรมอนามัย/สธ.] · พลังความรู้ [HITAP, กรมอนามัย, IHPP] · พลังเครือข่าย [สสส., อสม., เครือข่ายปฐมภูมิและท้องถิ่น]",
        "2) มิติโครงสร้างระบบสุขภาพ (WHO Six Building Blocks): ‘คน · เงิน · ของ · ข้อมูล · การอภิบาล’ กำหนดทิศทางและผลลัพธ์ของการจัดบริการสร้างเสริมสุขภาพและระบบสุขภาพปฐมภูมิ (Service Delivery · Ottawa Charter & COM-B) เพื่อมุ่งสู่ความครอบคลุมอย่างมีประสิทธิผล (Effective Coverage)"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "ใช้สไลด์นี้ ~2 นาที ชี้ภาพต้นฉบับ ‘สามเหลี่ยมเขยื้อนภูเขา’ ของ ศ.นพ.ประเวศ วะสี (พลังนโยบาย · พลังความรู้ · พลังเครือข่าย) คู่กับ ‘Six Building Blocks (คน · เงิน · ของ · ข้อมูล · การอภิบาล → บริการสร้างเสริมสุขภาพ & ปฐมภูมิ)’ และหมวกหลักของทั้ง 4 หน่วยงาน",
              bullets: [
                "ชวนนักศึกษาสังเกตว่าไม่มีหน่วยงานใดเขยื้อนภูเขาได้ลำพัง: พลังนโยบายและการคลัง (สปสช./สธ.) + พลังความรู้ (HITAP/IHPP/กรมอนามัย) + พลังเครือข่ายและชุมชน (สสส./อสม./ท้องถิ่น) ต้องหมุนประสานกัน",
                "ส่งต่อเข้าสไลด์ 07 (ประเด็นชวนคุย) ซึ่งยังคงแสดงแผนภาพย่อของทั้ง 2 กรอบนี้อยู่ในคอลัมน์ที่ 01 ตลอดการสนทนา"
              ]
            }
          }
        : {})
    },
    {
      layout: "dialogue",
      navLabel: "07 · ประเด็นชวนคุย",
      bg: chamberSuriyanChandra,
      kicker: "ประเด็นชวนคุย",
      title: "ประเด็นชวนคุย",
      logline: "แลกเปลี่ยนจากประสบการณ์จริงของวิทยากรทั้ง 4 หน่วยงาน (13.50–15.20 น.)",
      groups: [
        {
          num: "01",
          tag: "จุดเริ่มต้น บทบาท & ความเชื่อมโยงระบบ",
          wide: true,
          visualFramework: true,
          blocks: [
            {
              q: "จากแพทย์ดูแลผู้ป่วยหน้างาน อะไรพาท่านขยับมาทำงานระบบปฐมภูมิและการสร้างเสริมสุข\u2060ภาพ?",
              subs: [
                "เหตุการณ์หรือข้อสังเกตใดทำให้เริ่มตั้งคำถามต่อปัญหาสุขภาพในภาพกว้าง สู่ระดับกองทุน นโยบาย หรือวิจัยระบบ?",
                "แต่ละท่านมองบทบาทและการเชื่อมพลังร่วมกันระหว่างหน่วยงานอย่างไร (Six Building Blocks & สามเหลี่ยมเขยื้อนภูเขา)?"
              ]
            }
          ]
        },
        {
          num: "02",
          tag: "อุปสรรคท่ามกลางลมการเมือง วิธีจัดการ & ทักษะ",
          wide: true,
          blocks: [
            {
              q: "การขับเคลื่อนเรื่องยากให้เกิดการเปลี่ยนแปลงเชิงโครงสร้าง ท่ามกลางความผันผวนทางการเมืองและนโยบาย ท่านเจออุปสรรคตรงไหนบ้าง?",
              subs: [
                "วาระนโยบายระยะสั้น ข้อถกเถียงเรื่องกฎหมายและแหล่งทุน ข้อจำกัดกฎระเบียบ หรือปัจจัยเสี่ยงเชิงพาณิชย์ส่งผลอย่างไร?"
              ]
            },
            {
              q: "ท่านประสานผู้คนต่างมุมมองและใช้ข้อมูลหลักฐานหาทางออกอย่างไร?",
              subs: [
                "นำหลักฐานและบทเรียนจากการทำงานมาช่วยตัดสินใจอย่างไร และต้องมีจุดยืน หลักคิด หรือทักษะอะไรที่ต้องฝึกฝนระหว่างทาง?"
              ]
            }
          ]
        },
        {
          num: "03",
          tag: "บทบาทแพทย์ & ศักยภาพชุมชน — ช่องว่างและโอกาส",
          wide: true,
          blocks: [
            {
              q: "บทบาทแพทย์ในการทำงานกับทีม ภาคี และการเชื่อมกลไกระบบ มีช่องว่างและโอกาสตรงไหน?",
              subs: [
                "แพทย์จะร่วมงานกับสหวิชาชีพ ใช้ข้อมูลศึกษาต่อยอดปัญหาหน้างาน และดึงกลไกระบบมาหนุนงานปฐมภูมิ–สร้างเสริมสุข\u2060ภาพได้อย่างไร?"
              ]
            },
            {
              q: "ชุมชนและท้องถิ่นมีศักยภาพจัดการสุขภาพและสภาพแวดล้อมพื้นที่ตนเองเพียงใด?",
              subs: [
                "สถานะปัจจุบัน ข้อจำกัด และโอกาสพัฒนาให้ชุมชนกับท้องถิ่นร่วมจัดการปัญหาสุขภาพและสิ่งแวดล้อมของตนเองอยู่ที่จุดไหน?"
              ]
            }
          ]
        }
      ],
      notes:
        "ประเด็นชวนคุย 3 รอบหลัก (13.50–15.20 น.)\n\n" +
        topics
          .slice(0, 3)
          .map((item, i) => `ประเด็นที่ ${i + 1} · ${item.title}\n${item.prompt}`)
          .join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "เดินวงสนทนา 3 ประเด็นตาม Panelist Brief บนสไลด์เดียว (ประเด็นละ ~30 นาที · รวม 90 นาที: 13.50–15.20 น.) โดยเชื่อมโยงเข้ากับกรอบ Six Building Blocks และสามเหลี่ยมเขยื้อนภูเขาในคอลัมน์ 01",
              bullets: [
                "ประเด็นที่ 1 (13.50–14.20 · จุดเริ่มต้นจากแพทย์หน้างาน + บทบาทและความเชื่อมโยงระหว่างหน่วยงาน): ชวนเล่าจุดเปลี่ยนจากห้องตรวจสู่งานระบบ/กองทุน/นโยบาย/วิจัย และให้แต่ละท่านชี้หมวกหลักใน ‘คน · เงิน · ของ · ข้อมูล · การอภิบาล’ กับการเชื่อม 3 มุมสามเหลี่ยมเขยื้อนภูเขา (สปสช. · สสส. · กรมอนามัย/IHPP · HITAP)",
                "ประเด็นที่ 2 (14.20–14.50 · การขับเคลื่อนเรื่องยากสู่การเปลี่ยนแปลงเชิงโครงสร้างท่ามกลางความผันผวนทางการเมือง): สำรวจอุปสรรคจากวาระนโยบายระยะสั้น ข้อถกเถียงเรื่องกฎหมาย/แหล่งทุน กฎระเบียบ และปัจจัยเสี่ยงเชิงพาณิชย์ (CDoH) วิธีประสานผู้มีมุมมองต่างกันหลายภาคส่วน การใช้หลักฐานประกอบการตัดสินใจ และจุดยืน/ทักษะที่ต้องฝึกฝน",
                "ประเด็นที่ 3 (14.50–15.20 · บทบาทแพทย์และศักยภาพชุมชน — ช่องว่างและโอกาส): แลกเปลี่ยน 2 ส่วนคู่ขนาน — (๑) บทบาทแพทย์ในการทำงานกับทีมสหวิชาชีพและภาคี การศึกษาต่อยอดข้อมูลหน้างาน และการดึงกลไกระบบไปใช้จริง (๒) ศักยภาพ ข้อจำกัด และโอกาสของชุมชนและท้องถิ่นในการจัดการสุขภาพและสภาพแวดล้อมพื้นที่ตนเอง"
              ]
            }
          }
        : {})
    },
    {
      layout: "addon-pdf",
      pdfKey: "pongthep",
      navLabel: "08 · สไลด์ นพ.พงศ์เทพ",
      bg: communityBanyan,
      kicker: "LECTURE SLIDES   /   นพ.พงศ์เทพ วงศ์วัชรไพบูลย์ (144 หน้า)",
      title: "Sharing Experience in Health Promotion and Community Participation",
      titleLines: [
        "แลกเปลี่ยนประสบการณ์ในงานสร้างเสริมสุขภาพ",
        "และการมีส่วนร่วมของชุมชน"
      ],
      logline: "กรณีศึกษาจริงจากพื้นที่ ชุมชนปลอดภัย ประเพณีปลอดเหล้า รร.เบาหวาน กปท. และรากแก้วความสุขของแพทย์ · กด Full Screen (Esc ออก)",
      notes: [
        "สไลด์ประกอบการบรรยายโดย นพ.พงศ์เทพ วงศ์วัชรไพบูลย์ (หมอบอย — ผู้จัดการกองทุนสนับสนุนการสร้างเสริมสุขภาพ สสส.) เรื่อง Sharing Experience in Health Promotion and Community Participation: แลกเปลี่ยนประสบการณ์ในงานสร้างเสริมสุขภาพและการมีส่วนร่วมของชุมชน จำนวน 144 หน้า",
        "โครงสร้างเนื้อหา 6 หมวดหลัก: (01) อายุคาดเฉลี่ย (Life table จ.น่าน) และสงครามโรค 3 ยุค [น.8] · (02) กฎบัตรออตตาวาสู่รูปแบบ สสส. และการสานพลังชุมชนปลอดภัย [น.28] · (03) งานประเพณีปลอดเหล้า กระบวนการเรียนรู้เชิงประสบการณ์ และการคัดกรอง AUDIT คู่เอนไซม์ตับ [น.41] · (04) เบาหวานหายได้ (DM-HT Remission) วิทยาลัยครูเบาหวาน และ พชอ.บ้านตาขุน [น.64] · (05) นวัตกรรม กปท. เด็ก–เยาวชน ชมรมผู้สูงอายุ และพลังของการเรียงลำดับข้อมูลสุขภาพพื้นที่ [น.83] · (06) รากแก้วของความสุข สุขภาวะทางปัญญา (Spiritual Health) และการสานพลังชุมชนสร้างสุขภาวะ [น.133]"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "สไลด์เสริมของ นพ.พงศ์เทพ วงศ์วัชรไพบูลย์ (144 หน้า): ใช้เปิดประกอบกรณีศึกษาจริงด้านการสร้างเสริมสุขภาพและการมีส่วนร่วมของชุมชน (กดปุ่ม ⛶ Full Screen เพื่อขยายเต็มจอ ใช้ปุ่ม ← / → หรือคลิกเลือกหมวด 01–06 เพื่อข้ามหน้า และกด Esc เพื่อกลับสู่เวทีเสวนา)",
              bullets: [
                "หมวดไฮไลต์ที่เชื่อมกับบทเรียน RACM 303 ได้คมชัด: หมวด 02 (Ottawa Charter & ระดับการมีส่วนร่วมของชุมชน น.28–39), หมวด 03–04 (ผลลัพธ์จริง AUDIT/เอนไซม์ตับ & โรงเรียนเบาหวาน น.41–75), หมวด 05 (การใช้ กปท. และข้อมูลอัตราตายระดับอำเภอ/ตำบล น.83–103) และหมวด 06 (รากแก้วความสุขป้องกัน Burn out น.133–144)",
                "นักศึกษาสามารถดาวน์โหลดไฟล์ PDF ทั้ง 144 หน้าได้โดยตรงจากปุ่ม Download PDF บนสไลด์นี้และบนสไลด์ 03"
              ]
            }
          }
        : {})
    },
    {
      layout: "addon-pdf",
      pdfKey: "thitikorn",
      navLabel: "09 · สไลด์ อ.ฐิติกร",
      bg: city,
      kicker: "LECTURE SLIDES   /   นพ.ฐิติกร โตโพธิ์ไทย (10 หน้า)",
      title: "Beyond the Clinic: How Can a Medical Doctor Create Larger Impact?",
      titleLines: [
        "Beyond the Clinic:",
        "How Can a Medical Doctor Create Larger Impact?"
      ],
      logline: "เส้นทางวิชาชีพแพทย์สาธารณสุข จากหน้างานคลินิกสู่นโยบายชาติและสิ่งแวดล้อมเอื้อสุขภาพ · กด Full Screen (Esc ออก)",
      notes: [
        "สไลด์ประกอบการบรรยายโดย นพ.ฐิติกร โตโพธิ์ไทย (หมอแชมป์ — ผู้ช่วยผู้อำนวยการกองกิจกรรมทางกายเพื่อสุขภาพ กรมอนามัย / นักวิจัยเครือข่าย IHPP) จำนวน 10 หน้า",
        "โครงสร้างเนื้อหา 6 หมวด: (01) เส้นทางหลากหลายของปริญญาแพทยศาสตร์และระบบนิเวศสุขภาพนอกโรงพยาบาล [น.2–3] · (02) 3 ปีแรกของการทำงานที่ รพ.สรรพสิทธิประสงค์ และศูนย์อนามัยที่ 10 อุบลราชธานี [น.4] · (03) จากเวชปฏิบัติสู่นโยบายสุขภาพ: IHPP Fellowship, MPH University of Leeds และทีมวิชาการรัฐมนตรี สธ. [น.5] · (04) การขับเคลื่อนแผนกิจกรรมทางกายชาติ แนวทางระดับชาติ ท้องถิ่น เด็กปฐมวัย และเวที WHA/GAPPA [น.6] · (05) จุดเปลี่ยน Ph.D. ณ สิงคโปร์: จากการรณรงค์ออกกำลังกายสู่การสร้างสภาพแวดล้อมเอื้อสุขภาพ [น.7] · (06) บทบาทผู้นำวิชาการคู่ผู้นำบริหาร และ 5 ข้อคิดถึงนักศึกษาแพทย์ปี 3 [น.8–10]"
      ].join("\n\n"),
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "สไลด์เสริมของ นพ.ฐิติกร โตโพธิ์ไทย (10 หน้า): ใช้เปิดประกอบช่วงเสวนาหรือช่วงเชื่อมเข้าสู่ข้อคิดเส้นทางแพทย์นอกห้องตรวจ (กดปุ่ม ⛶ Full Screen เพื่อขยายเต็มจอ ใช้ปุ่ม ← / → เลื่อนหน้า และกด Esc เพื่อกลับสู่เวทีเสวนา)",
              bullets: [
                "ไฮไลต์หน้า 3 (ระบบนิเวศสุขภาพที่ใหญ่กว่าโรงพยาบาล: Hospitals, NHSO, MOPH, ThaiHealth, NHCO, HA, IHPP/HSRI, NGOs, WHO/UN) และหน้า 7–8 (From Exercise to Supportive Environments + Technical Leader & Executive Leader)",
                "นักศึกษาสามารถดาวน์โหลดไฟล์ PDF ทั้ง 10 หน้าได้โดยตรงจากปุ่ม Download PDF บนสไลด์นี้และบนสไลด์ 04"
              ]
            }
          }
        : {})
    },
    {
      layout: "qa",
      type: "qa",
      navLabel: "10 · คลินิกภาคสนาม & Q&A",
      bg: hall,
      kb: "kb-c",
      orbs: ["rgba(245,158,11,0.28)", "rgba(56,189,248,0.24)", "rgba(45,212,191,0.22)"],
      kicker: "15.20–16.05 น. · FIELDWORK CLINIC (9 พื้นที่) & LIVE FLOOR Q&A",
      kickerSub: "คลินิกปรึกษาโจทย์จริงจาก 9 โรงพยาบาลภาคสนาม & สแกน QR ส่งคำถามสดขึ้นจอแบบเรียลไทม์",
      title: "“โจทย์ปฐมภูมิและสร้างเสริมสุขภาพจาก 9 พื้นที่ภาคสนาม — อยากชวนวิทยากรช่วยชี้คานงัดจุดไหน?”",
      logline: "สแกน QR Code ด้านขวาเพื่อพิมพ์ส่งโจทย์จากพื้นที่ฝึกภาคสนาม (ต่อยอดฟอร์ม 3A) หรือคำถามสดถึงวิทยากรทั้ง 4 หน่วยงาน",
      notes:
        "ช่วงคลินิกภาคสนาม 9 พื้นที่ & Live Floor Q&A (15.20–16.05 น. · 45 นาที): เปิดให้นักศึกษาทั้ง 9 กลุ่มโรงพยาบาลภาคสนามนำข้อสังเกตหรือคอขวดระบบปฐมภูมิและการสร้างเสริมสุขภาพจากพื้นที่จริงมาแลกเปลี่ยนและขอคำแนะนำเชิงคานงัด (PHC Levers) จากวิทยากรทั้ง 4 หน่วยงาน เพื่อนำไปยกระดับการสังเคราะห์ฟอร์ม 3A (งดชื่อผู้ป่วยและข้อมูลระบุตัวบุคคล)\nhttps://smartwoo.github.io/racm303-2569-student/?qa=panel-policy#panel-policy-qa",
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "15.20–16.05 น. (45 นาที): ผสาน ‘คลินิกปรึกษาโจทย์ภาคสนาม 9 อำเภอ’ เข้ากับ Live Floor Q&A บนจอใหญ่ — นักศึกษาสแกน QR ส่งคำถามเจาะจงหน่วยงานหรือถามทั้งวงได้ทันที",
              bullets: [
                "ชวนตัวแทนกลุ่มพื้นที่ภาคสนาม (เช่น พื้นที่ชายแดน อุ้มผาง/ท่าสองยาง, พื้นที่ภูเขา ด่านซ้าย/ท่าวังผา, หรือพื้นที่กึ่งเมือง กุฉินารายณ์/ตะกั่วป่า/เพชรบูรณ์/อุบลรัตน์) โยนโจทย์จริงที่เจอในพื้นที่ เพื่อให้วิทยากรทั้ง 4 ท่านช่วยชี้ว่าควรใช้คานงัดใด (กปท., ทุน สสส., มาตรฐานกรมอนามัย, หรือข้อมูลประเมินความคุ้มค่า) ในฟอร์ม 3A",
                "การควบคุมด้วย Clicker (→ / Space): เลื่อนแสดงทีละคำถามจนครบทุกข้อก่อนข้ามไป Slide 11 หรือคลิกปุ่ม ‘ไปสไลด์ถัดไป ›’ ด้วยเมาส์เพื่อไปข้อคิดทิ้งท้ายทันที"
              ]
            }
          }
        : {})
    },
    {
      topic: 4,
      navLabel: "11 · ข้อคิดทิ้งท้าย",
      bg: communityBanyan,
      layout: "question",
      kicker: "ข้อคิดทิ้งท้ายถึงนักศึกษาแพทย์ปี 3  ·  16.05–16.22 น.",
      title: "จากประสบการณ์การทำงานจริงของท่าน อยากฝากอะไรถึงนักศึกษาแพทย์ชั้นปีที่ 3?",
      lines: [
        "จากประสบการณ์การทำงานจริงของท่าน",
        "อยากฝากอะไรถึงนักศึกษาแพทย์ชั้นปีที่ 3?"
      ],
      follow: [
        "ก่อนก้าวออกไปเป็นแพทย์ใช้ทุน ทำงานร่วมกับทีมสหวิชาชีพและชุมชน และเข้าไปทำงานในระบบสุขภาพท่ามกลางบริบทที่เปลี่ยนแปลงอยู่เสมอ"
      ],
      notes: `ข้อคิดทิ้งท้าย · ${topics[3].title}\n\n${topics[3].prompt}`,
      ...(ROLE === "faculty"
        ? {
            moderatorNotes: {
              lead: "ประเด็นที่ 4 · 16.05–16.22 น. (17 นาที · ท่านละ ~3.5–4 นาที): เชิญวิทยากรแต่ละท่านฝากมุมมองและข้อคิดทิ้งท้ายจากประสบการณ์การทำงานจริงถึงนักศึกษาแพทย์ชั้นปีที่ 3 ที่กำลังจะก้าวออกไปเป็นแพทย์ใช้ทุน ทำงานร่วมกับทีมและชุมชน ท่ามกลางบริบทระบบสุขภาพที่เปลี่ยนแปลงอยู่เสมอ",
              bullets: [
                "ลำดับแนะนำปิดวง: ดร. นพ.กติกา (การตั้งคำถามและใช้หลักฐานจากหน้างาน) → นพ.ฐิติกร (การมองเห็นโอกาสสร้างผลกระทบที่ใหญ่กว่าห้องตรวจ) → นพ.พงศ์เทพ (หัวใจแพทย์ปฐมภูมิและการทำงานร่วมกับชุมชนแก้ที่ต้นน้ำ) → นพ.นิธิวัชร์ (การเชื่อมกลไกระบบ UHC และการเติบโตในระบบสุขภาพที่เปลี่ยนแปลงเสมอ)"
              ]
            }
          }
        : {})
    },
    {
      layout: "hss-objectives",
      navLabel: "12 · 5 วัตถุประสงค์ระบบ",
      bg: water,
      kicker: "สะท้อนคิดในแต่ละกลุ่ม (1/3)  ·  เชื่อมบทเรียนเวทีเสวนาสู่การสังเคราะห์ภาคสนาม (ฟอร์ม 3A)",
      boardBadge: "FIVE HSS OBJECTIVES · ฟอร์ม 3A",
      boardMeta: "สะท้อนคิดแยก 9 กลุ่มพื้นที่ภาคสนาม",
      title: "วัตถุประสงค์หมวดระบบสุขภาพทั้ง 5 ด้านที่เชื่อมโยงกันด้วยการคิดเชิงระบบ",
      subtitleHtml:
        "การนำเสนอหมวดระบบสุขภาพ (<code>ฟอร์ม 3A</code>) มุ่งใช้ <strong>การคิดเชิงระบบ (Systems Thinking)</strong> และกลไกคานงัด (<code>PHC Levers</code>) เชื่อมโยงทั้ง 5 วัตถุประสงค์ให้เห็นภาพรวมของพื้นที่จริงโดยไม่แยกส่วนรายข้อ",
      figSrc: "assets/images/orientation/orient_s05_district_lenses.png",
      objectives: [
        {
          tone: "white",
          head: "1 · สุขภาพ ปัจจัยกำหนดสุขภาพ (SDH, CDoH) และการป้องกันโรค",
          chip: "HS1",
          bodyHtml: "<strong>1.1</strong> สุขภาพองค์รวม · <strong>1.2</strong> ปัจจัยกำหนดสุขภาพทางสังคมและพาณิชย์ · <strong>1.3</strong> ระดับการป้องกันโรคในคลินิกและชุมชน"
        },
        {
          tone: "blue",
          head: "2 · ระบบสุขภาพและระบบบริการสุขภาพ (Health Service Systems)",
          chip: "ST1 · HS2–3, 5–6",
          bodyHtml: "<strong>2.1</strong> ระบบซับซ้อนและการคิดเชิงระบบ · <strong>2.2</strong> ระบบบริการ (<code>6BB/Models of Care/PHC/UHC</code>) · <strong>2.3</strong> คุณลักษณะ <code>EQESaRR</code> · <strong>2.4</strong> วิจัยพัฒนาระบบ"
        },
        {
          tone: "amber",
          head: "3 · ศักยภาพชุมชนในการพัฒนาสุขภาพ (Community Potential)",
          chip: "HS1 · HS5",
          bodyHtml: "<strong>3.1</strong> ความหมายและองค์ประกอบของชุมชน · <strong>3.2</strong> บทบาททุนทางสังคม อสม. กปท. และองค์กรท้องถิ่นในการร่วมดูแลสุขภาพ"
        },
        {
          tone: "teal",
          head: "4 · การสร้างเสริมสุขภาพ (Health Promotion)",
          chip: "HS4 · COM-B",
          bodyHtml: "<strong>4.1</strong> แนวคิดการสร้างเสริมสุขภาพ · <strong>4.2</strong> กลยุทธ์ Ottawa Charter, HiAP และกรอบ <code>COM-B</code> · <strong>4.3</strong> การเชื่อมเข้ากับระบบบริการปฐมภูมิ"
        },
        {
          tone: "white",
          head: "5 · บทบาทแพทย์ในระบบสุขภาพ (Physician Roles in Health Systems)",
          chip: "Applying HSS",
          bodyHtml: "<strong>5.1</strong> บทบาทของแพทย์ในแต่ละระดับบริการ · <strong>5.2</strong> การใช้คานงัดเชิงระบบร่วมกับทีมสหวิชาชีพ ชุมชน และหน่วยงานหลัก"
        }
      ],
      notes:
        "สะท้อนคิดในแต่ละกลุ่ม (1/3) — ย้ำหัวใจสำคัญของการเรียนรู้หมวดระบบสุขภาพ ทั้ง 5 วัตถุประสงค์ออกแบบให้เชื่อมถึงกันผ่านการคิดเชิงระบบ (Systems Thinking) และการใช้คานงัดระบบสุขภาพปฐมภูมิ (PHC Levers) เพื่อให้ทั้ง 9 กลุ่มพื้นที่ภาคสนามสังเคราะห์ข้อเสนอเชิงระบบได้อย่างคมชัดในการนำเสนอฟอร์ม 3A (วันอังคารที่ 29 ธ.ค. 2569)"
    },
    {
      layout: "rubric-matrix",
      navLabel: "13 · Rubric ระบบ (3A)",
      bg: water,
      kicker: "สะท้อนคิดในแต่ละกลุ่ม (2/3)  ·  เกณฑ์นำเสนอหมวดระบบสุขภาพ (อ. 29 ธ.ค. 2569 · ห้อง 2C2-03)",
      boardBadge: "HEALTH SYSTEMS RUBRIC (FORM 3A)",
      boardMeta: "อ. 29 ธ.ค. 69 · ฟอร์ม 3A (เต็ม 100 คะแนน)",
      title: "เกณฑ์การนำเสนอและแบบประเมินผลหมวดระบบสุขภาพ (ฟอร์ม 3A · เต็ม 100 คะแนน)",
      subtitleHtml:
        "บูรณาการวัตถุประสงค์ภาคสนามด้วยคิดเชิงระบบ · <strong>30 นาที/กลุ่ม</strong> (ตารางปี 69: <strong>นำเสนอ &le; 10 นาที + อภิปราย 20 นาที</strong>) · <strong>Formal presentation รูปแบบใดก็ได้ ยกเว้นการถ่ายบันทึก VDO ล่วงหน้ามา Present</strong>",
      rules: [
        {
          tone: "outline",
          kicker: "โจทย์บูรณาการ & รูปแบบการนำเสนอ",
          html: "บูรณาการวัตถุประสงค์ภาคสนามระบบสุขภาพ (เชื่อมทั้ง <strong>5 วัตถุประสงค์</strong> ด้วยคิดเชิงระบบ) · <strong>Formal presentation รูปแบบใดก็ได้ ยกเว้นถ่ายบันทึก VDO ล่วงหน้ามา Present</strong>"
        },
        {
          tone: "time",
          kicker: "การจัดสรรเวลา (รวม 30 นาที / กลุ่ม)",
          html: "ตารางปี 2569: <strong>นำเสนอไม่เกิน 10 นาที + อภิปราย 20 นาที</strong> <em>(คู่มือเดิม: &le; 12 + 18 นาที)</em> · วันอังคารที่ 29 ธ.ค. 69 ณ ห้อง <code>2C2-03</code>"
        },
        {
          tone: "bell",
          kicker: "🔔 การเตือนหมดเวลา",
          html: "<strong>กริ่ง 1 ครั้ง:</strong> ก่อนหมดเวลานำเสนอ 5 นาที · <strong>กริ่ง 2 ครั้ง:</strong> ครบเวลานำเสนอ · <strong>หมดเวลา 30 นาที:</strong> ยกป้ายและกดกริ่ง 2 ครั้ง"
        }
      ],
      barTitle: "สัดส่วนคะแนนแบบประเมินการนำเสนอระบบสุขภาพ (ฟอร์ม 3A)",
      segments: [
        { label: "ข้อ 1 เนื้อหาบูรณาการ", pts: "30 คะแนน", pct: 30, color: "#0284c7" },
        { label: "ข้อ 2 วิเคราะห์/สังเคราะห์", pts: "20 คะแนน", pct: 20, color: "#0d9488" },
        { label: "ข้อ 3 บทบาทแพทย์ & ระบบ", pts: "20 คะแนน", pct: 20, color: "#d97706" },
        { label: "ข้อ 4 ตอบคำถาม", pts: "20 คะแนน", pct: 20, color: "#4f46e5" },
        { label: "ข้อ 5 สื่อ & เวลา", pts: "10 คะแนน", pct: 10, color: "#be185d" }
      ],
      firstColHead: "หัวข้อการประเมิน (ฟอร์ม 3A)",
      rows: [
        [
          "<strong>1. เนื้อหาบูรณาการวัตถุประสงค์ครอบคลุมประเด็นสำคัญ</strong> <span class=\"pe-pts-pill\">30 คะแนน</span>",
          "<strong>(0–14)</strong> ขาดข้อมูลสำคัญของประสบการณ์ภาคสนามทั้งเชิงปริมาณหรือคุณภาพ ทำให้ไม่สามารถวิเคราะห์เชื่อมกับบทเรียนได้",
          "<strong>(15–23)</strong> ข้อมูลครอบคลุมเนื้อหาสำคัญในประเด็นที่เกี่ยวข้อง ตกหล่นเล็กน้อย เพียงพอที่จะประยุกต์กับวัตถุประสงค์การเรียนรู้",
          "<strong>(24–30)</strong> เนื้อหาประสบการณ์ภาคสนามครอบคลุมวัตถุประสงค์เป็นอย่างดี พอเหมาะ ชัดเจน ถูกต้อง และสอดคล้องกับวัตถุประสงค์"
        ],
        [
          "<strong>2. คิดวิเคราะห์เชื่อมโยงปัจจัย (analytical) สังเคราะห์ (synthesis) &amp; รู้ข้อจำกัดข้อมูล (critical)</strong> <span class=\"pe-pts-pill\">20 คะแนน</span>",
          "<strong>(0–9)</strong> ไม่สามารถวิเคราะห์เชื่อมโยงบทเรียนกับภาคสนาม ผิดพลาดในจุดสำคัญ อ้างข้อมูลเกินจริงโดยไม่ตระหนักข้อจำกัดข้อมูล",
          "<strong>(10–15)</strong> นำประสบการณ์ภาคสนามมาคิดวิเคราะห์เชื่อมโยงกับบทเรียนได้เป็นส่วนใหญ่ คลาดเคลื่อนเล็กน้อย และสังเคราะห์ได้บ้าง",
          "<strong>(16–20)</strong> วิเคราะห์เชื่อมโยงบทเรียนเข้ากับประสบการณ์ภาคสนามได้อย่างดี ประเด็นชัดเจน นำไปสู่การสังเคราะห์ที่น่าสนใจและถูกหลักการ"
        ],
        [
          "<strong>3. ประโยชน์ต่อการพัฒนาบทบาทแพทย์ในอนาคตและระบบสุขภาพ</strong> <span class=\"pe-pts-pill\">20 คะแนน</span>",
          "<strong>(0–9)</strong> เรื่องที่นำเสนอไม่มีประโยชน์ต่อการพัฒนาระบบสุขภาพ อาจเป็นเพียงการพัฒนาระดับบุคคลหรือองค์กรเล็ก ๆ",
          "<strong>(10–15)</strong> เกี่ยวข้องกับการพัฒนาระบบสุขภาพในมิติเดิม ทำให้เห็นแนวทางการพัฒนาภายใต้บริบทเดิม",
          "<strong>(16–20)</strong> มีประโยชน์ต่อระบบสุขภาพในอนาคตอย่างยิ่ง เกิดแนวคิดพัฒนาระบบนอกเหนือบริบทเดิม (<strong>ปรับเปลี่ยนกระบวนทัศน์: Paradigm</strong>)"
        ],
        [
          "<strong>4. การอธิบายและตอบข้อซักถาม แสดงความเข้าใจอย่างเป็นระบบ</strong> <span class=\"pe-pts-pill\">20 คะแนน</span>",
          "<strong>(0–9)</strong> ตอบคำถามได้น้อย คลาดเคลื่อนจากหลักวิชาการมาก ข้อมูลที่ตอบไม่เป็นความจริง ไม่เป็นเหตุเป็นผล",
          "<strong>(10–15)</strong> คลายข้อสงสัยได้เป็นส่วนมาก ใช้ความเห็นร่วมกับการอ้างอิงหลักวิชาการหรือหลักฐานเชิงประจักษ์เป็นส่วนมาก",
          "<strong>(16–20)</strong> ใช้หลักการทางวิชาการและข้อมูลความจริง สามารถให้ทั้งความเห็นและหลักวิชาการได้อย่างชัดเจนและเหมาะสม"
        ],
        [
          "<strong>5. รูปแบบและวิธีการนำเสนอ สื่อที่ใช้ และการรักษาเวลา</strong> <span class=\"pe-pts-pill\">10 คะแนน</span>",
          "<strong>(0–4)</strong> ไม่รักษาเวลา ไม่หยุดนำเสนอแม้กรรมการเตือนหลายครั้ง สื่อไม่ช่วยให้ผู้ฟังเข้าใจ",
          "<strong>(5–7)</strong> ใช้สื่อเหมาะสม ทำให้เข้าใจเนื้อหาที่ต้องการสื่อ พยายามรักษาเวลาตามกำหนด",
          "<strong>(8–10)</strong> รูปแบบน่าสนใจ ทำให้ผู้ฟังติดตามเรื่องราวได้ตลอดการนำเสนอ ควบคุมเวลาได้เป็นอย่างดี"
        ]
      ],
      notes:
        "สะท้อนคิดในแต่ละกลุ่ม (2/3) — เกณฑ์การนำเสนอระบบสุขภาพ (ฟอร์ม 3A · วันอังคารที่ 29 ธ.ค. 2569 ห้อง 2C2-03): เวลารวม 30 นาที/กลุ่ม (นำเสนอไม่เกิน 10 นาที + อภิปราย 20 นาที) บูรณาการทั้ง 5 วัตถุประสงค์ด้วยการคิดเชิงระบบ รวม 100 คะแนน"
    },
    {
      layout: "rubric-matrix",
      isCompactRows: true,
      navLabel: "14 · Rubric ระบาด (4A)",
      bg: water,
      kicker: "สะท้อนคิดในแต่ละกลุ่ม (3/3)  ·  เกณฑ์นำเสนอหมวดระบาดวิทยา (พ. 30 ธ.ค. 2569 · ห้อง 2C2-03)",
      boardBadge: "EPIDEMIOLOGY RUBRIC (FORM 4A)",
      boardMeta: "พ. 30 ธ.ค. 69 · ฟอร์ม 4A (เต็ม 100 คะแนน)",
      title: "เกณฑ์การนำเสนอและแบบประเมินผลหมวดระบาดวิทยา (ฟอร์ม 4A · เต็ม 100 คะแนน)",
      subtitleHtml:
        "<strong>นำเสนอกลุ่มละไม่เกิน 7 นาที + อภิปรายไม่เกิน 18 นาที (25 นาที/กลุ่ม)</strong> · ครบ <strong>Outline 8 หัวข้อ</strong> · <strong>Formal presentation รูปแบบใดก็ได้ ยกเว้นการถ่ายบันทึก VDO ล่วงหน้ามา Present</strong>",
      rules: [
        {
          tone: "outline",
          kicker: "OUTLINE การนำเสนอครบ 8 องค์ประกอบ",
          html: "<strong>คำถามงานวิจัย · ที่มาและความสำคัญ · วัตถุประสงค์ · ระเบียบวิธีวิจัย · ผลการวิจัย · อภิปรายผล · สรุปผล · และการนำไปใช้ประโยชน์</strong>"
        },
        {
          tone: "time",
          kicker: "เวลา & รูปแบบการนำเสนอ (25 นาที / กลุ่ม)",
          html: "<strong>นำเสนอไม่เกิน 7 นาที + อภิปรายไม่เกิน 18 นาที</strong> · Formal presentation รูปแบบใดก็ได้ <strong>ยกเว้นการถ่ายบันทึก VDO ล่วงหน้ามา Present</strong>"
        },
        {
          tone: "bell",
          kicker: "🔔 การเตือนหมดเวลา",
          html: "<strong>ครบ 7 นาที:</strong> กดกริ่ง 1 ครั้ง · <strong>หมดเวลา 25 นาที:</strong> ยกป้าย และกดกริ่ง 2 ครั้ง"
        }
      ],
      barTitle: "สัดส่วนคะแนนแบบประเมินการนำเสนอ Quantitative Study (ฟอร์ม 4A)",
      segments: [
        { label: "1. ที่มา/วัตถุประสงค์", pts: "20", pct: 20, color: "#1d4ed8" },
        { label: "2. วิธีวิจัย", pts: "20", pct: 20, color: "#0284c7" },
        { label: "3. สถิติ", pts: "10", pct: 10, color: "#0d9488" },
        { label: "4. สรุป/อภิปราย", pts: "20", pct: 20, color: "#059669" },
        { label: "5. ประโยชน์", pts: "10", pct: 10, color: "#d97706" },
        { label: "6. ตอบคำถาม", pts: "10", pct: 10, color: "#7c3aed" },
        { label: "7. สื่อ/เวลา", pts: "10", pct: 10, color: "#be185d" }
      ],
      firstColHead: "หัวข้อการประเมิน (ฟอร์ม 4A · Quantitative)",
      rows: [
        [
          "<strong>1. ความชัดเจนของที่มา ความสำคัญของปัญหา และวัตถุประสงค์</strong> <span class=\"pe-pts-pill\">20 คะแนน</span>",
          "<strong>(0–9)</strong> ชี้แจงที่มาและความสำคัญของปัญหาไม่ได้ หรือไม่ชัดเจน ขาดข้อมูลสนับสนุน",
          "<strong>(10–15)</strong> ระบุที่มาและความสำคัญของปัญหาได้ มีข้อมูลสนับสนุนชัดเจน",
          "<strong>(16–20)</strong> ระบุที่มาและความสำคัญได้ชัดเจน มีข้อมูลสนับสนุนที่ผ่านการวิเคราะห์วิพากษ์ และเปรียบเทียบกลุ่มอ้างอิงชัดเจน"
        ],
        [
          "<strong>2. ความถูกต้องของกรอบแนวคิด และระเบียบวิธีการศึกษา</strong> <span class=\"pe-pts-pill\">20 คะแนน</span>",
          "<strong>(0–9)</strong> ไม่มีระเบียบวิธีวิจัยที่ชัดเจน ระบุไม่ได้ หรือระบุผิดไปจากข้อเท็จจริง",
          "<strong>(10–15)</strong> กรอบแนวคิดสอดคล้องกับปัญหา มีระเบียบวิธีวิจัยชัดเจน อธิบายกระบวนการได้ถูกต้อง",
          "<strong>(16–20)</strong> กรอบแนวคิดแหลมคม บูรณาการความรู้ได้ดี เลือกวิธีวิจัยเหมาะสมประณีตและ<strong>ลดอคติ (Bias) ต่าง ๆ ได้เป็นอย่างดี</strong>"
        ],
        [
          "<strong>3. ผลการศึกษา เลือกใช้สถิติวิเคราะห์และนำเสนอข้อมูลถูกต้อง</strong> <span class=\"pe-pts-pill\">10 คะแนน</span>",
          "<strong>(0–4)</strong> เลือกสถิติไม่สอดคล้องกับวัตถุประสงค์ กระบวนการวิเคราะห์ผิดพลาด หรือนำเสนอผิด",
          "<strong>(5–7)</strong> เลือกสถิติวิเคราะห์ได้เหมาะสมกับวัตถุประสงค์ วิเคราะห์ถูกต้อง และนำเสนอเหมาะสม",
          "<strong>(8–10)</strong> เลือกและวิเคราะห์สถิติถูกต้องเหมาะสมโดยตลอด อธิบายเหตุผลเปรียบเทียบวิธีวิเคราะห์ได้ นำเสนอกระชับเข้าใจง่าย"
        ],
        [
          "<strong>4. สรุปและอภิปรายผล สังเคราะห์ (synthesis) &amp; รู้ข้อจำกัดข้อมูล (critical)</strong> <span class=\"pe-pts-pill\">20 คะแนน</span>",
          "<strong>(0–9)</strong> ไม่สามารถสรุปหรือสังเคราะห์ข้อค้นพบได้ หรือสรุปไม่สอดคล้องกับผลการวิเคราะห์",
          "<strong>(10–15)</strong> ได้ข้อสรุปและสังเคราะห์จากข้อค้นพบได้บ้าง โดยสอดคล้องกับวัตถุประสงค์การศึกษา",
          "<strong>(16–20)</strong> ระบุข้อค้นพบชัดเจน สังเคราะห์ข้อค้นพบที่เป็นประโยชน์พร้อมอ้างอิงข้อมูลแหล่งอื่นและตระหนักข้อจำกัดข้อมูลอย่างรอบด้าน"
        ],
        [
          "<strong>5. ประโยชน์ที่ได้จากงานวิจัย</strong> <span class=\"pe-pts-pill\">10 คะแนน</span>",
          "<strong>(0–4)</strong> ไม่สามารถระบุประโยชน์จากการศึกษาของตนเองได้",
          "<strong>(5–7)</strong> สามารถระบุประโยชน์ที่ได้จากการศึกษาได้ชัดเจน",
          "<strong>(8–10)</strong> การศึกษาเกิดประโยชน์ต่อชุมชนและสังคมอย่างชัดเจน สมควรเป็นแบบอย่าง"
        ],
        [
          "<strong>6. การอธิบายและตอบข้อซักถามอย่างเป็นระบบ</strong> <span class=\"pe-pts-pill\">10 คะแนน</span>",
          "<strong>(0–4)</strong> ตอบคำถามไม่เป็นระบบ ผิดหลักวิชาการ หรือไม่ใช้ข้อมูลความจริงในการตอบ",
          "<strong>(5–7)</strong> ตอบคำถามหรืออธิบายโดยใช้หลักวิชาการได้ถูกต้องเป็นส่วนใหญ่ อ้างอิงข้อมูลเหมาะสม",
          "<strong>(8–10)</strong> ตอบตรงประเด็น ใช้หลักวิชาการถูกต้อง มีหลักฐานสนับสนุนชัดเจน อธิบายกระชับไม่อ้อมค้อม"
        ],
        [
          "<strong>7. รูปแบบการนำเสนอน่าสนใจ และตรงต่อเวลา (&le; 7 นาที)</strong> <span class=\"pe-pts-pill\">10 คะแนน</span>",
          "<strong>(0–4)</strong> รูปแบบไม่เหมาะสม ไม่บรรลุวัตถุประสงค์ ไม่รักษาเวลา ได้รับการตักเตือนหลายรอบ",
          "<strong>(5–7)</strong> นำเสนอได้น่าสนใจ สื่อสารให้ผู้ฟังเข้าใจได้ และรักษาเวลาได้ดี",
          "<strong>(8–10)</strong> การนำเสนอโดดเด่น ดึงดูดความสนใจผู้ฟังได้ตลอดการนำเสนอ และตรงต่อเวลาอย่างแม่นยำ"
        ]
      ],
      notes:
        "สะท้อนคิดในแต่ละกลุ่ม (3/3) — เกณฑ์การนำเสนอระบาดวิทยา (ฟอร์ม 4A · วันพุธที่ 30 ธ.ค. 2569 ห้อง 2C2-03): เวลารวม 25 นาที/กลุ่ม (นำเสนอไม่เกิน 7 นาที + อภิปรายไม่เกิน 18 นาที) ครบ Outline 8 องค์ประกอบ รวม 100 คะแนน"
    },
    {
      layout: "closing",
      navLabel: "15 · ขอบคุณ",
      bg: artRootsParliament,
      kicker: "RACM 303   /   เวชศาสตร์ชุมชน 1",
      title: "ขอบคุณวิทยากรทั้งสี่ท่าน",
      logline: "รากฐานปฐมภูมิและการสร้างเสริมสุขภาพ ท่ามกลางความผันผวนทางการเมืองและนโยบาย",
      notes:
        "ขอบคุณวิทยากรทั้ง 4 ท่าน (นพ.นิธิวัชร์ แสงเรือง, นพ.พงศ์เทพ วงศ์วัชรไพบูลย์, นพ.ฐิติกร โตโพธิ์ไทย, ดร. นพ.กติกา อรรฆศิลป์) นักศึกษาแพทย์ชั้นปีที่ 3 และคณาจารย์ทุกท่าน\nเนื้อหาและโครงสร้างประเด็นเสวนาจากเอกสารเตรียมความพร้อมเวทีเสวนา (Panelist Brief) วันที่ 24 ธันวาคม 2569 ประวัติวิทยากร และบทเรียน HS1–HS6 รายวิชา RACM 303 ภาพวาดพื้นหลังเป็นภาพประกอบจำลองเพื่อการศึกษา"
    }
  ];

  const slides = rawSlides.map((slide, i) => ({
    id: `policy-${i + 1}`,
    num: two(i + 1),
    type: slide.type || "policy",
    ...slide
  }));

  function renderCastStrip() {
    const spkChips = speakers
      .map(
        (s) => `
      <button type="button" class="pe-cast-chip" data-psv-idx="${s.slideIdx}" title="คลิกเพื่อดูประวัติของ ${s.name}">
        <img class="pe-cast-avatar" src="${s.avatar}" alt="${s.name}" loading="eager" />
        <span class="pe-cast-meta">
          <span class="pe-cast-tag">วิทยากร · ดูประวัติ →</span>
          <span class="pe-cast-name">${s.name}</span>
          ${s.shortOrg ? `<span class="pe-cast-role">${s.shortOrg}</span>` : ""}
        </span>
      </button>
    `
      )
      .join("");

    const modChip = `
      <div class="pe-cast-chip is-mod">
        <img class="pe-cast-avatar" src="${moderatorPhoto}" alt="${moderator}" loading="eager" />
        <span class="pe-cast-meta">
          <span class="pe-cast-tag">ผู้ดำเนินการอภิปราย</span>
          <span class="pe-cast-name">${moderator}</span>
          <span class="pe-cast-role">เวชศาสตร์ชุมชน รามาธิบดี</span>
        </span>
      </div>
    `;
    return `<div class="pe-cast-strip">${spkChips}${modChip}</div>`;
  }

  function renderTitleHtml(slide, esc) {
    if (Array.isArray(slide.titleLines) && slide.titleLines.length) {
      return `<h2>${slide.titleLines.map(esc).join("<br>")}</h2>`;
    }
    return `<h2>${esc(slide.title)}</h2>`;
  }

  function renderMountainTriangleSvg() {
    return `
      <svg class="pe-tri-svg is-compact" viewBox="0 0 520 228" role="img" aria-label="แผนภาพสามเหลี่ยมเขยื้อนภูเขา (พลังนโยบาย · พลังความรู้ · พลังเครือข่าย)">
        <defs>
          <linearGradient id="peTriMtnCompact" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#22c55e" stop-opacity="0.52" />
            <stop offset="100%" stop-color="#15803d" stop-opacity="0.28" />
          </linearGradient>
          <marker id="peArrGoldC" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#ffcf80" />
          </marker>
        </defs>
        <polygon points="260,64 134,160 386,160" fill="url(#peTriMtnCompact)" stroke="rgba(134,239,172,0.55)" stroke-width="1.8" stroke-linejoin="round" />
        <line x1="208" y1="64" x2="132" y2="156" stroke="#ffcf80" stroke-width="2.4" marker-start="url(#peArrGoldC)" marker-end="url(#peArrGoldC)" />
        <line x1="312" y1="64" x2="388" y2="156" stroke="#ffcf80" stroke-width="2.4" marker-start="url(#peArrGoldC)" marker-end="url(#peArrGoldC)" />
        <line x1="248" y1="192" x2="272" y2="192" stroke="#ffcf80" stroke-width="2.4" marker-start="url(#peArrGoldC)" marker-end="url(#peArrGoldC)" />

        <rect x="116" y="5" width="288" height="54" rx="11" fill="#081e38" stroke="#f87171" stroke-width="1.8" />
        <text x="260" y="27" text-anchor="middle" fill="#fca5a5" font-size="15.5" font-weight="800">พลังนโยบาย (Policy &amp; Financing)</text>
        <text x="260" y="47" text-anchor="middle" fill="#dbeafe" font-size="13" font-weight="600">สปสช. · กรมอนามัย / สธ.</text>

        <rect x="6" y="164" width="234" height="56" rx="11" fill="#081e38" stroke="#fbbf24" stroke-width="1.8" />
        <text x="123" y="187" text-anchor="middle" fill="#ffcf80" font-size="15" font-weight="800">พลังความรู้ (Knowledge)</text>
        <text x="123" y="207" text-anchor="middle" fill="#dbeafe" font-size="12.8" font-weight="600">HITAP · กรมอนามัย · IHPP</text>

        <rect x="280" y="164" width="234" height="56" rx="11" fill="#081e38" stroke="#c084fc" stroke-width="1.8" />
        <text x="397" y="187" text-anchor="middle" fill="#e9d5ff" font-size="15" font-weight="800">พลังเครือข่าย (Social Network)</text>
        <text x="397" y="207" text-anchor="middle" fill="#dbeafe" font-size="12.8" font-weight="600">สสส. · อสม. · ชุมชน &amp; ท้องถิ่น</text>

        <rect x="174" y="106" width="172" height="44" rx="10" fill="#051811" fill-opacity="0.92" stroke="rgba(134,239,172,0.72)" stroke-width="1.4" />
        <text x="260" y="125" text-anchor="middle" fill="#ffffff" font-size="13.5" font-weight="800">สามเหลี่ยมเขยื้อนภูเขา</text>
        <text x="260" y="142" text-anchor="middle" fill="#86efac" font-size="12" font-weight="700">ศ.นพ.ประเวศ วะสี</text>
      </svg>
    `;
  }

  function renderPhcLeversSlide(slide, esc) {
    const blocksHtml = (slide.sixBlocks || [])
      .map(
        (b) => `
        <div class="pe-6bb-chip">
          <strong><span>${b.icon}</span> ${esc(b.code)}</strong>
          <small>${esc(b.sub)}</small>
        </div>
      `
      )
      .join("");

    const out = slide.sixOutcome || { icon: "🏥", code: "", sub: "" };
    const cardsHtml = (slide.leverCards || [])
      .map(
        (c) => `
        <button type="button" class="pe-lever-card" data-psv-idx="${c.targetIdx}" title="คลิกเพื่อดูเส้นทางวิชาชีพและบทบาทของ ${esc(c.org)}">
          <div class="pe-lever-top">
            <img class="pe-lever-avatar" src="${esc(c.avatar)}" alt="${esc(c.org)}" loading="eager" />
            <div class="pe-lever-head">
              <span class="pe-lever-kicker">${esc(c.lever)}</span>
              <h3>${esc(c.org)}</h3>
            </div>
          </div>
          <p class="pe-lever-desc">${esc(c.desc)}</p>
        </button>
      `
      )
      .join("");

    return `
      <div class="pe-eyebrow">${esc(slide.kicker)}</div>
      <div class="pe-phc-levers-head">
        <h2>${esc(slide.title)}</h2>
      </div>
      <div class="pe-fw-split">
        <div class="pe-tri-panel">
          <div class="pe-tri-orig-frame">
            <img class="pe-tri-orig-img" src="${IMG_DIR}/pravase_triangle_original.jpg?v=${IMG_VER}" alt="การขับเคลื่อนงานที่ซับซ้อน ยาก ๆ ต้องใช้สามเหลี่ยมเขยื้อนภูเขา — ศ.นพ.ประเวศ วะสี (พลังนโยบาย · พลังความรู้ · พลังเครือข่าย)" loading="eager" />
          </div>
        </div>
        <div class="pe-6bb-panel">
          <div class="pe-6bb-ribbon" aria-label="WHO Six Building Blocks สู่การสร้างเสริมสุขภาพและระบบปฐมภูมิ">
            <div class="pe-6bb-inputs">${blocksHtml}</div>
            <span class="pe-lo1-arrow" aria-hidden="true">➔</span>
            <div class="pe-6bb-chip is-outcome">
              <strong><span>${out.icon}</span> ${esc(out.code)}</strong>
              <small>${esc(out.sub)}</small>
            </div>
          </div>
          <div class="pe-levers-grid" aria-label="บทบาทหลัก 4 หน่วยงานใน Six Building Blocks และสามเหลี่ยมเขยื้อนภูเขา">
            ${cardsHtml}
          </div>
        </div>
      </div>
    `;
  }

  function renderCol1InlineFrameworkHtml() {
    return `
      <div class="pe-col1-fw-box" aria-label="แผนภาพกรอบ Six Building Blocks และสามเหลี่ยมเขยื้อนภูเขา">
        <div class="pe-col1-6bb-bar">
          <span class="pe-c1-pill">👥 คน</span>
          <span class="pe-c1-pill">💰 เงิน</span>
          <span class="pe-c1-pill">🩺 ของ</span>
          <span class="pe-c1-pill">📊 ข้อมูล</span>
          <span class="pe-c1-pill">⚖️ อภิบาล</span>
          <span class="pe-c1-arr">➔</span>
          <span class="pe-c1-pill is-target">🏥 สร้างเสริมสุขภาพ &amp; ปฐมภูมิ</span>
        </div>
        ${renderMountainTriangleSvg(true)}
      </div>
    `;
  }

  function renderDialogueSlide(slide, esc) {
    const colsHtml = (slide.groups || [])
      .map(
        (g) => `
        <article class="pe-dlg-col${g.wide ? " is-wide" : " is-narrow"}">
          <div class="pe-dlg-col-head">
            <span class="pe-dlg-num">${esc(g.num)}</span>
            <span class="pe-dlg-tag">${esc(g.tag)}</span>
          </div>
          <div class="pe-dlg-blocks">
            ${(g.blocks || [])
              .map(
                (b) => `
                <div class="pe-dlg-block">
                  <h3 class="pe-dlg-q">${esc(b.q)}</h3>
                  <div class="pe-dlg-subs">
                    ${(b.subs || []).map((s) => `<p>${esc(s)}</p>`).join("")}
                  </div>
                </div>
              `
              )
              .join("")}
            ${g.visualFramework ? renderCol1InlineFrameworkHtml() : ""}
          </div>
        </article>
      `
      )
      .join("");

    return `
      <div class="pe-dlg-topbar">
        <div class="pe-eyebrow">${esc(slide.kicker)}</div>
        ${slide.logline ? `<span class="pe-dlg-sub">${esc(slide.logline)}</span>` : ""}
      </div>
      <div class="pe-dlg-grid">${colsHtml}</div>
    `;
  }

  function renderHssObjectivesSlide(slide, esc) {
    const cardsHtml = (slide.objectives || [])
      .map(
        (o) => `
        <article class="pe-obj5-card is-${esc(o.tone || "white")}">
          <div class="pe-obj5-head">
            <strong>${esc(o.head)}</strong>
            <span class="pe-obj5-chip">${esc(o.chip)}</span>
          </div>
          <p class="pe-obj5-body">${o.bodyHtml}</p>
        </article>
      `
      )
      .join("");

    return `
      <div class="pe-rubric-eyebrow">${esc(slide.kicker)}</div>
      <div class="pe-rubric-board is-obj5">
        <header class="pe-rb-head">
          <div class="pe-rb-meta-row">
            <span class="pe-rb-badge">${esc(slide.boardBadge || "")}</span>
            <span class="pe-rb-meta">${esc(slide.boardMeta || "")}</span>
          </div>
          <h2>${esc(slide.title)}</h2>
          <p class="pe-rb-sub">${slide.subtitleHtml || ""}</p>
        </header>
        <div class="pe-obj5-split">
          <div class="pe-obj5-fig">
            <img src="${esc(slide.figSrc)}?v=${IMG_VER}" alt="${esc(slide.title)}" loading="eager" />
          </div>
          <div class="pe-obj5-list">${cardsHtml}</div>
        </div>
      </div>
    `;
  }

  function renderRubricMatrixSlide(slide, esc) {
    const rulesHtml = (slide.rules || [])
      .map(
        (r) => `
        <div class="pe-rb-rule is-${esc(r.tone || "time")}">
          <span class="pe-rb-rule-k">${esc(r.kicker)}</span>
          <div class="pe-rb-rule-b">${r.html}</div>
        </div>
      `
      )
      .join("");

    const segsHtml = (slide.segments || [])
      .map(
        (sg) => `
        <div class="pe-rb-seg" style="width:${sg.pct}%;background:${sg.color}">
          <strong>${esc(sg.label)}</strong>
          <span>${esc(sg.pts)}</span>
        </div>
      `
      )
      .join("");

    const rowsHtml = (slide.rows || [])
      .map(
        (cols) => `
        <tr>
          <td>${cols[0]}</td>
          <td>${cols[1]}</td>
          <td>${cols[2]}</td>
          <td>${cols[3]}</td>
        </tr>
      `
      )
      .join("");

    return `
      <div class="pe-rubric-eyebrow">${esc(slide.kicker)}</div>
      <div class="pe-rubric-board is-matrix${slide.isCompactRows ? " is-7rows" : ""}">
        <header class="pe-rb-head">
          <div class="pe-rb-meta-row">
            <span class="pe-rb-badge">${esc(slide.boardBadge || "")}</span>
            <span class="pe-rb-meta">${esc(slide.boardMeta || "")}</span>
          </div>
          <h2>${esc(slide.title)}</h2>
          <p class="pe-rb-sub">${slide.subtitleHtml || ""}</p>
        </header>
        <div class="pe-rb-rules">${rulesHtml}</div>
        <div class="pe-rb-bar-wrap">
          <div class="pe-rb-bar-head">
            <span>${esc(slide.barTitle || "")}</span>
            <strong>รวมเต็ม 100 คะแนน</strong>
          </div>
          <div class="pe-rb-bar">${segsHtml}</div>
        </div>
        <div class="pe-rb-table-wrap">
          <table class="pe-rb-table">
            <colgroup>
              <col style="width:23.5%" />
              <col style="width:24.5%" />
              <col style="width:24.5%" />
              <col style="width:27.5%" />
            </colgroup>
            <thead>
              <tr>
                <th>${esc(slide.firstColHead)}</th>
                <th class="is-u">ไม่ผ่าน (U)</th>
                <th class="is-s">ผ่าน (S)</th>
                <th class="is-o">โดดเด่น (O)</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ---------- Add-on Runtime State (Scoped PDF Slide Presenter for #panel-policy) ---------- */
  const addonState = {
    activePdfKey: "pongthep",
    decks: {
      pongthep: { doc: null, loading: null, page: 1, total: PDF_DECKS.pongthep.total },
      thitikorn: { doc: null, loading: null, page: 1, total: PDF_DECKS.thitikorn.total }
    },
    inlineRenderTask: null,
    fsRenderTask: null,
    fsOpen: false,
    fsUsedNative: false
  };

  function getPdfCfg(key) {
    return PDF_DECKS[key] || PDF_DECKS.thitikorn;
  }

  function getPdfDeckState(key) {
    return addonState.decks[key] || addonState.decks.thitikorn;
  }

  function ensurePdfJs() {
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/vendor/pdf.worker.min.js";
      return Promise.resolve(window.pdfjsLib);
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector('script[src*="assets/vendor/pdf.min.js"]');
      if (existing) {
        existing.addEventListener("load", () => resolve(window.pdfjsLib));
        existing.addEventListener("error", reject);
        return;
      }
      const s = document.createElement("script");
      s.src = "assets/vendor/pdf.min.js";
      s.async = true;
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/vendor/pdf.worker.min.js";
          resolve(window.pdfjsLib);
        } else {
          reject(new Error("pdfjsLib unavailable"));
        }
      };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function loadPdfDocByKey(key) {
    const cfg = getPdfCfg(key);
    const st = getPdfDeckState(cfg.key);
    if (st.doc) return Promise.resolve(st.doc);
    if (st.loading) return st.loading;
    st.loading = ensurePdfJs()
      .then((pdfjsLib) =>
        pdfjsLib.getDocument({
          url: cfg.href,
          cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/standard_fonts/"
        }).promise
      )
      .then((doc) => {
        st.doc = doc;
        st.total = doc.numPages || cfg.total;
        return doc;
      })
      .catch((err) => {
        st.loading = null;
        throw err;
      });
    return st.loading;
  }

  function updateChapterActiveStates(key) {
    const cfg = getPdfCfg(key);
    const st = getPdfDeckState(cfg.key);
    const cur = st.page;
    const firstChapPage = cfg.chapters[0]?.page || 2;
    let activeChapPage = 0;
    for (const ch of cfg.chapters) {
      if (cur >= ch.page) activeChapPage = ch.page;
    }
    document.querySelectorAll(`[data-pp-pdf-key="${cfg.key}"][data-pp-pdf-page]`).forEach((btn) => {
      const p = Number(btn.getAttribute("data-pp-pdf-page"));
      btn.classList.toggle("is-active", p === activeChapPage || (p === 1 && cur < firstChapPage));
    });
  }

  function renderPdfCanvas(key, canvas, taskKey, targetCssWidth) {
    if (!canvas) return;
    const cfg = getPdfCfg(key);
    const st = getPdfDeckState(cfg.key);
    loadPdfDocByKey(cfg.key)
      .then((doc) => {
        const pageNum = Math.max(1, Math.min(doc.numPages, st.page));
        return doc.getPage(pageNum);
      })
      .then((page) => {
        if (!canvas.isConnected || addonState.activePdfKey !== cfg.key) return;
        if (addonState[taskKey]) {
          try {
            addonState[taskKey].cancel();
          } catch (_) {}
          addonState[taskKey] = null;
        }
        const baseVp = page.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
        const cssW = Math.max(480, targetCssWidth || canvas.parentElement?.clientWidth || 960);
        const scale = (cssW * dpr) / baseVp.width;
        const vp = page.getViewport({ scale });
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const task = page.render({ canvasContext: canvas.getContext("2d"), viewport: vp });
        addonState[taskKey] = task;
        return task.promise.then(() => {
          addonState[taskKey] = null;
          canvas.parentElement?.classList.add("is-pdf-ready");
        });
      })
      .catch(() => {});
  }

  function populateFsHeaderForDeck(key) {
    const cfg = getPdfCfg(key);
    const st = getPdfDeckState(cfg.key);
    const fsEl = document.getElementById("ppAddonFsOverlay");
    if (!fsEl) return;
    const spkEl = fsEl.querySelector("#ppFsSpkTitle");
    const dkEl = fsEl.querySelector("#ppFsDeckTitle");
    const chapsEl = fsEl.querySelector("#ppFsChaps");
    const dlEl = fsEl.querySelector("#ppFsDlBtn");
    const fbEl = fsEl.querySelector("#ppFsCoverFallback");
    const inpEl = fsEl.querySelector("#ppFsPdfInput");
    const totEl = fsEl.querySelector("#ppFsPdfTotal");

    if (spkEl) spkEl.textContent = cfg.speakerTitle;
    if (dkEl) dkEl.textContent = cfg.deckTitle;
    if (dlEl) {
      dlEl.href = cfg.href;
      dlEl.setAttribute("download", cfg.downloadName);
    }
    if (fbEl) fbEl.src = cfg.cover;
    if (inpEl) {
      inpEl.max = String(st.total);
      inpEl.value = String(st.page);
    }
    if (totEl) totEl.textContent = `/ ${st.total}`;
    if (chapsEl) {
      chapsEl.innerHTML =
        `<button type="button" class="pe-fs-chap-btn" data-pp-pdf-key="${cfg.key}" data-pp-pdf-page="1">หน้าปก</button>` +
        cfg.chapters
          .map(
            (c) =>
              `<button type="button" class="pe-fs-chap-btn" data-pp-pdf-key="${cfg.key}" data-pp-pdf-page="${c.page}">${c.num} · ${c.label}</button>`
          )
          .join("");
    }
  }

  function syncPdfUi(key) {
    const cfg = getPdfCfg(key || addonState.activePdfKey);
    const st = getPdfDeckState(cfg.key);
    addonState.activePdfKey = cfg.key;
    st.page = Math.max(1, Math.min(st.total, st.page));

    const inlineLbl = document.getElementById("ppInlinePdfPageLbl");
    if (inlineLbl && inlineLbl.dataset.pdfKey === cfg.key) {
      inlineLbl.textContent = `หน้า ${st.page} / ${st.total}`;
    }

    const fsInput = document.getElementById("ppFsPdfInput");
    if (fsInput && document.activeElement !== fsInput) fsInput.value = String(st.page);
    const fsTotal = document.getElementById("ppFsPdfTotal");
    if (fsTotal) fsTotal.textContent = `/ ${st.total}`;

    updateChapterActiveStates(cfg.key);

    const inlineCanvas = document.getElementById("ppInlinePdfCanvas");
    if (inlineCanvas && inlineCanvas.dataset.pdfKey === cfg.key) {
      const fallbackImg = document.getElementById("ppInlinePdfFallback");
      if (fallbackImg) {
        fallbackImg.style.opacity =
          st.page === 1 && !inlineCanvas.parentElement?.classList.contains("is-pdf-ready") ? "1" : "0";
      }
      renderPdfCanvas(cfg.key, inlineCanvas, "inlineRenderTask", inlineCanvas.parentElement?.clientWidth || 860);
    }

    if (addonState.fsOpen) {
      const fsCanvas = document.getElementById("ppFsPdfCanvas");
      if (fsCanvas) {
        renderPdfCanvas(
          cfg.key,
          fsCanvas,
          "fsRenderTask",
          Math.min(window.innerWidth, window.innerHeight * (16 / 9))
        );
      }
    }
  }

  function ensureFsOverlay() {
    const modal = document.getElementById("panelDeckModal") || document.body;
    let fsEl = document.getElementById("ppAddonFsOverlay");
    if (fsEl) return fsEl;

    fsEl = document.createElement("div");
    fsEl.id = "ppAddonFsOverlay";
    fsEl.className = "pe-addon-fs-overlay";
    fsEl.hidden = true;
    fsEl.innerHTML = `
      <header class="pe-fs-topbar">
        <div class="pe-fs-title">
          <strong id="ppFsSpkTitle"></strong>
          <span id="ppFsDeckTitle"></span>
        </div>
        <div class="pe-fs-chaps" id="ppFsChaps"></div>
        <div class="pe-fs-actions">
          <a class="pe-fs-btn is-dl" id="ppFsDlBtn" data-bypass-pdf-preview="1" download>⬇ Download PDF</a>
          <button type="button" class="pe-fs-btn is-exit" data-pp-pdf-act="close-fs">✕ ออกเต็มจอ (Esc)</button>
        </div>
      </header>
      <div class="pe-fs-stage">
        <button type="button" class="pe-fs-arrow is-prev" data-pp-pdf-act="prev" aria-label="หน้าก่อนหน้า">‹</button>
        <div class="pe-fs-canvas-box">
          <img class="pe-pdf-cover-fallback" id="ppFsCoverFallback" alt="ปกสไลด์วิทยากร" />
          <canvas id="ppFsPdfCanvas"></canvas>
        </div>
        <button type="button" class="pe-fs-arrow is-next" data-pp-pdf-act="next" aria-label="หน้าถัดไป">›</button>
      </div>
      <footer class="pe-fs-footbar">
        <button type="button" class="pe-fs-btn" data-pp-pdf-act="prev">← ก่อนหน้า</button>
        <label class="pe-fs-page-box">
          <span>หน้า</span>
          <input id="ppFsPdfInput" type="number" min="1" max="10" value="1" />
          <span id="ppFsPdfTotal">/ 10</span>
        </label>
        <button type="button" class="pe-fs-btn" data-pp-pdf-act="next">ถัดไป →</button>
        <span class="pe-fs-hint">กด ← / → เพื่อเลื่อนหน้า · กด Esc เพื่อออกจากโหมดเต็มจอ</span>
      </footer>
    `;
    modal.appendChild(fsEl);

    fsEl.addEventListener("change", (ev) => {
      if (ev.target && ev.target.id === "ppFsPdfInput") {
        const st = getPdfDeckState(addonState.activePdfKey);
        const val = parseInt(ev.target.value, 10);
        if (!Number.isNaN(val)) {
          st.page = Math.max(1, Math.min(st.total, val));
          syncPdfUi(addonState.activePdfKey);
        }
      }
    });

    return fsEl;
  }

  function openPdfFullscreen(key) {
    const targetKey = key || addonState.activePdfKey;
    addonState.activePdfKey = targetKey;
    const fsEl = ensureFsOverlay();
    fsEl.querySelector(".pe-fs-canvas-box")?.classList.remove("is-pdf-ready");
    populateFsHeaderForDeck(targetKey);
    addonState.fsOpen = true;
    fsEl.hidden = false;
    addonState.fsUsedNative = false;
    if (!document.fullscreenElement && fsEl.requestFullscreen) {
      fsEl
        .requestFullscreen()
        .then(() => {
          if (addonState.fsOpen) addonState.fsUsedNative = true;
        })
        .catch(() => {});
    }
    syncPdfUi(targetKey);
  }

  function closePdfFullscreen(fromFullscreenChange) {
    if (!addonState.fsOpen) return;
    addonState.fsOpen = false;
    const fsEl = document.getElementById("ppAddonFsOverlay");
    if (fsEl) fsEl.hidden = true;
    if (
      !fromFullscreenChange &&
      addonState.fsUsedNative &&
      document.fullscreenElement &&
      document.exitFullscreen
    ) {
      addonState.fsUsedNative = false;
      document.exitFullscreen().catch(() => {});
    }
    addonState.fsUsedNative = false;
    syncPdfUi(addonState.activePdfKey);
  }

  document.addEventListener("fullscreenchange", () => {
    if (addonState.fsOpen && addonState.fsUsedNative && !document.fullscreenElement) {
      closePdfFullscreen(true);
    }
  });

  document.addEventListener("click", (ev) => {
    const pageBtn = ev.target.closest && ev.target.closest("[data-pp-pdf-page]");
    if (pageBtn) {
      ev.preventDefault();
      const key = pageBtn.getAttribute("data-pp-pdf-key") || addonState.activePdfKey;
      const st = getPdfDeckState(key);
      st.page = Number(pageBtn.getAttribute("data-pp-pdf-page")) || 1;
      syncPdfUi(key);
      return;
    }
    const pdfActEl = ev.target.closest && ev.target.closest("[data-pp-pdf-act]");
    if (pdfActEl) {
      const act = pdfActEl.getAttribute("data-pp-pdf-act");
      const key = pdfActEl.getAttribute("data-pp-pdf-key") || addonState.activePdfKey;
      const st = getPdfDeckState(key);
      if (act === "prev") {
        ev.preventDefault();
        st.page = Math.max(1, st.page - 1);
        syncPdfUi(key);
      } else if (act === "next") {
        ev.preventDefault();
        st.page = Math.min(st.total, st.page + 1);
        syncPdfUi(key);
      } else if (act === "fullscreen") {
        ev.preventDefault();
        openPdfFullscreen(key);
      } else if (act === "close-fs") {
        ev.preventDefault();
        closePdfFullscreen(false);
      }
    }
  });

  function handleKeydown(ev) {
    if (!addonState.fsOpen) return false;
    const st = getPdfDeckState(addonState.activePdfKey);
    if (ev.target && ev.target.id === "ppFsPdfInput") {
      if (ev.key === "Escape") {
        ev.target.blur();
        ev.preventDefault();
        return true;
      }
      return true;
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      closePdfFullscreen(false);
      return true;
    }
    if (ev.key === "ArrowRight" || ev.key === "PageDown" || ev.key === " " || ev.key === "ArrowDown") {
      ev.preventDefault();
      st.page = Math.min(st.total, st.page + 1);
      syncPdfUi(addonState.activePdfKey);
      return true;
    }
    if (ev.key === "ArrowLeft" || ev.key === "PageUp" || ev.key === "ArrowUp") {
      ev.preventDefault();
      st.page = Math.max(1, st.page - 1);
      syncPdfUi(addonState.activePdfKey);
      return true;
    }
    return true;
  }

  function onSlideChange(slide) {
    if (!slide) return;
    if (slide.layout === "addon-pdf" && slide.pdfKey) {
      addonState.activePdfKey = slide.pdfKey;
      syncPdfUi(slide.pdfKey);
    }
  }

  function renderAddonPdfSlide(slide, esc) {
    const cfg = getPdfCfg(slide.pdfKey);
    const st = getPdfDeckState(cfg.key);
    const chapPills = cfg.chapters
      .map(
        (c) => `
      <button type="button" class="pe-pdf-chap-pill" data-pp-pdf-key="${cfg.key}" data-pp-pdf-page="${c.page}">
        <span>${c.num}</span>${esc(c.label)} <em>น.${c.page}</em>
      </button>
    `
      )
      .join("");

    return `
      <div class="pe-addon-grid is-pdf">
        <div class="pe-addon-left">
          ${renderTitleHtml(slide, esc)}
          <p class="pe-sublead">${esc(slide.logline)}</p>
          <div class="pe-pdf-chap-grid">
            ${chapPills}
          </div>
          <div class="pe-addon-cta-row">
            <button type="button" class="pe-addon-cta is-fs" data-pp-pdf-key="${cfg.key}" data-pp-pdf-act="fullscreen">⛶ Full Screen เต็มจอ (Esc ออก)</button>
            <a class="pe-addon-cta is-dl" href="${cfg.href}" data-bypass-pdf-preview="1" download="${cfg.downloadName}">⬇ Download PDF (${cfg.total} หน้า)</a>
          </div>
        </div>
        <div class="pe-addon-right">
          <div class="pe-pdf-stage-wrap">
            <img class="pe-pdf-cover-fallback" id="ppInlinePdfFallback" src="${cfg.cover}" alt="${esc(cfg.speakerTitle)}" loading="eager" />
            <canvas id="ppInlinePdfCanvas" data-pdf-key="${cfg.key}"></canvas>
            <button type="button" class="pe-pdf-fs-corner" data-pp-pdf-key="${cfg.key}" data-pp-pdf-act="fullscreen" title="ขยายสไลด์เต็มจอ (กด Esc เพื่อออก)">⛶ Full Screen</button>
          </div>
          <div class="pe-addon-bar">
            <div class="pe-pdf-nav-group">
              <button type="button" class="pe-pdf-mini-btn" data-pp-pdf-key="${cfg.key}" data-pp-pdf-act="prev">← ก่อนหน้า</button>
              <span class="pe-pdf-page-lbl" id="ppInlinePdfPageLbl" data-pdf-key="${cfg.key}">หน้า ${st.page} / ${st.total}</span>
              <button type="button" class="pe-pdf-mini-btn" data-pp-pdf-key="${cfg.key}" data-pp-pdf-act="next">ถัดไป →</button>
            </div>
            <a class="pe-addon-ext" href="${cfg.href}" data-bypass-pdf-preview="1" download="${cfg.downloadName}">⬇ Download PDF</a>
          </div>
        </div>
      </div>
    `;
  }

  function resetAddonsForExport() {
    addonState.decks.pongthep.page = 1;
    addonState.decks.thitikorn.page = 1;
    closePdfFullscreen(false);
  }

  function render(slide, { esc, buildQrSvg, qaUrl }) {
    if (slide.layout === "phc-levers") {
      return `<section class="pe-slide pe-phc-levers">${renderPhcLeversSlide(slide, esc)}</section>`;
    }
    if (slide.layout === "dialogue") {
      return `<section class="pe-slide pe-dialogue">${renderDialogueSlide(slide, esc)}</section>`;
    }
    if (slide.layout === "hss-objectives") {
      return `<section class="pe-slide pe-hss-objectives">${renderHssObjectivesSlide(slide, esc)}</section>`;
    }
    if (slide.layout === "rubric-matrix") {
      return `<section class="pe-slide pe-rubric-matrix">${renderRubricMatrixSlide(slide, esc)}</section>`;
    }
    const heading = renderTitleHtml(slide, esc);
    const lead = (text) => `<p class="pe-lead">${esc(text)}</p>`;
    const body = () => {
      switch (slide.layout) {
        case "cover":
          return `<h2>${esc(titleLines[0])}<br>${esc(titleLines[1])}<br><span>${esc(titleLines[2])}</span></h2>
            ${lead(team)}
            <p class="pe-en">${esc(enTitle)}</p>
            ${renderCastStrip()}
            <div class="pe-meta">${sessionMeta}  ·  ${details} · เช็คชื่อ</div>`;
        case "speakers":
          return `${heading}
            ${slide.logline ? `<p class="pe-sublead">${esc(slide.logline)}</p>` : ""}
            <div class="pe-spk-grid">
              ${speakers
                .map(
                  (s, idx) => `
                <button type="button" class="pe-spk-card" data-psv-idx="${s.slideIdx}">
                  <div class="pe-spk-top">
                    <img class="pe-spk-avatar" src="${esc(s.avatar)}" alt="${esc(s.name)}" loading="eager" />
                    <div class="pe-spk-head">
                      <span class="pe-spk-pillar">หน่วยงานหลักที่ ${two(idx + 1)} · ${esc(s.pillar)}</span>
                      <h3>${esc(s.name)}</h3>
                      <p class="pe-spk-role">${esc(s.role)}</p>
                    </div>
                  </div>
                  <p class="pe-spk-lens">${esc(s.lens)}</p>
                  <span class="pe-spk-jump">${s.addonLabel ? `<em class="pe-spk-addon-tag">${esc(s.addonLabel)}</em> · ` : ""}เส้นทางวิชาชีพ 5 สถานี →</span>
                </button>
              `
                )
                .join("")}
            </div>
            <div class="pe-mod-bar">
              <img src="${esc(moderatorPhoto)}" alt="${esc(moderator)}" loading="eager" />
              <div>
                <span>ผู้ดำเนินการอภิปราย</span>
                <strong>${esc(moderator)}</strong>
                <small>${esc(moderatorRole)}</small>
              </div>
            </div>`;
        case "addon-pdf":
          return renderAddonPdfSlide(slide, esc);
        case "question":
          return `<h2>${slide.lines.map(esc).join("<br>")}</h2>
            <div class="pe-follow">${slide.follow.map((text) => `<p>${esc(text)}</p>`).join("")}</div>`;
        case "qa":
          return `<div class="pe-ask"><div>${heading}${lead(slide.logline)}
            <p>ส่งโจทย์คลินิกภาคสนาม 9 พื้นที่ หรือถามเจาะจงแต่ละหน่วยงานได้</p>
            <p>คำถามขึ้นจอแบบเรียลไทม์ (งดชื่อและข้อมูลระบุตัวผู้ป่วย)</p>
            <button type="button" data-psv-act="open-qa-composer">พิมพ์คำถามบนเครื่องนี้ →</button></div>
            <a href="${esc(qaUrl)}" target="_blank" rel="noopener" aria-label="เปิดหน้าส่งคำถาม">${buildQrSvg(qaUrl)}</a></div>`;
        case "closing":
          return `${heading}${lead(slide.logline)}
            ${renderCastStrip()}
            <p class="pe-meta">คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี · มหาวิทยาลัยมหิดล</p>`;
      }
    };
    return `<section class="pe-slide pe-${slide.layout}"><div class="pe-eyebrow">${esc(slide.kicker)}</div>${body()}</section>`;
  }

  window.RACM_POLICY_PANEL = {
    id: "w5-d4-policy",
    code: "PANEL-HP",
    hashSlug: "panel-policy",
    qaSlug: "panel-policy-qa",
    qaParamKey: "panel-policy",
    peerHostPrefix: "racm303-2569-pqa-policy",
    sessionLimitMin: 180,
    sessionMeta,
    shortTitle: "ปฐมภูมิ & สร้างเสริมสุขภาพ (24 ธ.ค. 69)",
    qacHeading: "ส่งคำถามสด & โจทย์คลินิกภาคสนามขึ้นเวทีเสวนา ระบบสุขภาพปฐมภูมิและการสร้างเสริมสุขภาพ",
    qacDateLabel: "24 ธ.ค. 2569",
    seriesTag: "RACM 303 · PHC & HEALTH PROMOTION",
    title: `${enTitle}: ${title}`,
    moderator,
    slides,
    render,
    handleKeydown,
    onSlideChange,
    resetAddonsForExport,
    pdfDecks: PDF_DECKS,
    qaTargets: [
      "วิทยากรทุกท่าน",
      "นพ.นิธิวัชร์ (สปสช.)",
      "นพ.พงศ์เทพ (สสส.)",
      "นพ.ฐิติกร (กรมอนามัย)",
      "ดร. นพ.กติกา (HITAP)"
    ],
    pdfHref: `exports/pdf/RACM303_2569_Panel_PHC_Health_Promotion.pdf?v=${IMG_VER}`,
    pptxHref: `exports/pptx/RACM303_2569_Panel_PHC_Health_Promotion.pptx?v=${IMG_VER}`
  };
})();
