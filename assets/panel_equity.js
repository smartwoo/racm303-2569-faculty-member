/* RACM 303 · 23 December 2569 · Beyond Health System Silos (#panel-6bb)
   13-slide interactive deck (Teacher Portal Stage + Student Portal Live Q&A Composer):
   - Unified ~3/4 upper projection stage, dimmed atmospheric backdrops, maximized concise typography
   - Slides 03–06: 4 Panelists (5-station career railways)
   - Slides 07–09: Video Showcase (2 YouTube clips), Dr. Anond 34-slide PDF, Ajarn Anuk 78-slide PDF
   - Slide 10: Consolidated "ประเด็นชวนคุย" (Topics 1–3 on 1 slide, wider columns for Topics 2 & 3)
   - Slide 11: Live Floor Q&A Spotlight + QR Dock (GLOBAL template; Q&A syncs live, slide scrolling never syncs)
   - Slide 12: "ข้อคิดทิ้งท้าย" to Year 3 Medical Students · Slide 13: Closing Thank-You */
(() => {
  "use strict";

  const IMG_VER = "20261223panel6";
  const IMG_DIR = "assets/images/panel_screensaver";

  const PDF_DECKS = {
    anond: {
      key: "anond",
      speakerTitle: "สไลด์บรรยาย นพ.อานนท์ กุลธรรมานุสรณ์ (หมอไก๋)",
      deckTitle: "Homeless Health in Thailand: Situation, Challenges and Solutions",
      href: `exports/slides/RACM303_2569_Panel_Anond_Sookaphawa_Roadside.pdf?v=${IMG_VER}`,
      downloadName: "Sookaphawa_Roadside_for_RAMD_2026_นพ.อานนท์.pdf",
      total: 34,
      cover: `${IMG_DIR}/eq_anond_addon_cover.jpg?v=${IMG_VER}`,
      chapters: [
        { num: "01", label: "Thai UHC & ปฐมภูมิ", page: 2 },
        { num: "02", label: "ตรวจสุขภาพคนไร้บ้าน", page: 5 },
        { num: "03", label: "5 กำแพงการเข้าถึง", page: 11 },
        { num: "04", label: "สุขภาวะข้างถนน", page: 17 },
        { num: "05", label: "อาสาสมัครคนไร้บ้าน", page: 26 },
        { num: "06", label: "การคลัง & เครือข่าย", page: 28 }
      ]
    },
    anuk: {
      key: "anuk",
      speakerTitle: "สไลด์บรรยาย อ.อนรรฆ พิทักษ์ธานิน",
      deckTitle: "คนไร้บ้านกับความไม่เป็นธรรมทางสุขภาพ",
      href: `exports/slides/RACM303_2569_Panel_Anuk_Homelessness_Health_Inequity.pdf?v=${IMG_VER}`,
      downloadName: "คนไร้บ้านกับความไม่เป็นธรรมทางสุขภาพ_อนรรฆ_พิทักษ์ธานิน.pdf",
      total: 78,
      cover: `${IMG_DIR}/eq_anuk_addon_cover.jpg?v=${IMG_VER}`,
      chapters: [
        { num: "01", label: "คนไร้บ้านคือใคร", page: 4 },
        { num: "02", label: "ทำไมแพทย์ต้องเข้าใจ", page: 14 },
        { num: "03", label: "แจงนับคนไร้บ้านไทย", page: 17 },
        { num: "04", label: "ความไม่เป็นธรรมสุขภาพ", page: 37 },
        { num: "05", label: "ยิ่งเมือง ยิ่งรวย ยิ่งไร้บ้าน", page: 61 },
        { num: "06", label: "Housing First & แพทย์", page: 70 }
      ]
    }
  };

  const ANOND_CLIPS = [
    {
      id: "jN1mx7p80Ss",
      start: 0,
      badge: "CLIP 01 · สารคดีสุขภาวะข้างถนน",
      title: "บ้านพักพิงชั่วคราวทางการแพทย์ (Medical Respite Care)",
      desc: "ข้อต่อหลังออกจาก รพ. ให้ผู้ป่วยไร้บ้านพักฟื้น ทำแผลต่อเนื่อง และตั้งหลักชีวิต",
      poster: `${IMG_DIR}/eq_anond_yt_01.jpg?v=${IMG_VER}`,
      watchUrl: "https://www.youtube.com/watch?v=jN1mx7p80Ss"
    },
    {
      id: "ZFcGcRkjTjA",
      start: 1,
      badge: "CLIP 02 · INSPIRING ASIA 2026 FINALIST (ENG SUB)",
      title: "แหม่ม! (Mam!) — อาสาสมัครสาธารณสุขคนไร้บ้าน",
      desc: "หนังสั้นรางวัลเอเชีย เรื่องจริงของ อสค. ที่ลุกขึ้นดูแลสุขภาพเพื่อนร่วมทางเท้า",
      poster: `${IMG_DIR}/eq_anond_yt_02.jpg?v=${IMG_VER}`,
      watchUrl: "https://www.youtube.com/watch?v=ZFcGcRkjTjA&t=1s"
    }
  ];

  const moderator = "อ. นพ.ณัฐวุฒิ เอี่ยงธนรัตน์";
  const moderatorRole = "ประธานรายวิชา RACM 303 · ภาควิชาเวชศาสตร์ชุมชน รามาธิบดี";
  const moderatorPhoto = "assets/photos/advisor_nuttawut.jpg";

  const speakers = [
    {
      name: "นพ.อานนท์ กุลธรรมานุสรณ์",
      shortOrg: "ทีมสุขภาวะข้างถนน",
      role: "ผู้ร่วมก่อตั้ง “สุขภาวะข้างถนน” · นักวิจัย สธ. / IHPF · ผู้ช่วย ผอ.เขตสุขภาพ 13",
      pillar: "ปฐมภูมิข้างถนน & พลังชุมชน",
      lens: "คลินิกเคลื่อนที่ ดนตรีบำบัด บ้านพักพิงทางการแพทย์ และ อสค. เชื่อมระบบหลัก",
      avatar: `${IMG_DIR}/avatar_anond.jpg?v=${IMG_VER}`,
      slideIdx: 2,
      addonLabel: "🎬 2 คลิป · 📊 สไลด์ 34 หน้า"
    },
    {
      name: "อ.อนรรฆ พิทักษ์ธานิน",
      shortOrg: "สถาบันเอเชียศึกษา จุฬาฯ · สสส.",
      role: "ผอ.ศูนย์แม่โขงศึกษา สถาบันเอเชียศึกษา จุฬาฯ · ผู้จัดการแผนงานคนไร้บ้าน สสส.",
      pillar: "ฐานข้อมูล วิจัยสังคม & นโยบายเมือง",
      lens: "แจงนับคนไร้บ้านระดับชาติ เชื่อมที่อยู่อาศัย อาชีพ และกติกาเมืองเข้ากับสุขภาพ",
      avatar: `${IMG_DIR}/avatar_anuk.jpg?v=${IMG_VER}`,
      slideIdx: 3,
      addonLabel: "📊 สไลด์ 78 หน้า"
    },
    {
      name: "รศ. ภญ. ดร.ยุพดี ศิริสินสุข",
      shortOrg: "สำนักงานหลักประกันสุขภาพแห่งชาติ (สปสช.)",
      role: "รองเลขาธิการ สปสช. · อดีตอาจารย์คณะเภสัชศาสตร์ จุฬาฯ",
      pillar: "กองทุนบัตรทอง พิสูจน์สิทธิ & ระบบยา",
      lens: "ปลดล็อกบัตรประชาชน–ตรวจ DNA เปิดทางคนไร้บ้านเข้าถึงบัตรทองและยาจำเป็น",
      avatar: `${IMG_DIR}/avatar_yupadee.jpg?v=${IMG_VER}`,
      slideIdx: 4
    },
    {
      name: "คุณเกตุแก้ว นิลยาน",
      shortOrg: "โรงพยาบาลราชพิพัฒน์ กทม.",
      role: "ผอ.กลุ่มภารกิจด้านการพยาบาล รพ.ราชพิพัฒน์ สำนักการแพทย์ กทม.",
      pillar: "รพ.รัฐ กทม. ชีวาภิบาล & ดูแลต่อเนื่อง",
      lens: "พัฒนาระบบดูแลระยะเปลี่ยนผ่าน ชีวาภิบาล และเครือข่าย 7 โซนสุขภาพ กทม.",
      avatar: `${IMG_DIR}/avatar_ketkaew.jpg?v=${IMG_VER}`,
      slideIdx: 5
    }
  ];

  const topics = [
    {
      label: "จุดเริ่มต้นและมุมมองที่เปลี่ยนไป",
      title: "จุดเริ่มต้นและความสนใจในการเข้ามาทำงานเรื่องนี้",
      prompt: "อะไรคือจุดเริ่มต้นหรือประสบการณ์ที่ทำให้แต่ละท่านสนใจเข้ามาทำงานเกี่ยวข้องกับสุขภาวะของคนไร้บ้านและกลุ่มเปราะบาง และเมื่อได้เข้ามาสัมผัสปัญหาจริงในช่วงแรก มีข้อสังเกตหรือคำถามอะไรที่เกิดขึ้นต่อการทำงานในระบบปกติ รวมถึงทำให้มุมมองของท่านต่อความเชื่อมโยงของปัญหาและหน่วยงานที่เกี่ยวข้องเปลี่ยนไปจากเดิมอย่างไร?"
    },
    {
      label: "อุปสรรค วิธีแก้ และทักษะที่ต้องฝึก",
      title: "อุปสรรคและความท้าทายในการทำงานจริง วิธีจัดการ และจุดยืนหรือทักษะที่ต้องฝึกฝนระหว่างทาง",
      prompt: "ระหว่างการทำงานที่ต้องเกี่ยวข้องกับรอยต่อของหลายระบบ (เช่น เรื่องบัตรประชาชนและสิทธิการรักษา กฎระเบียบของหน่วยงาน การดูแลต่อเนื่องหลังออกจากโรงพยาบาล ข้อจำกัดด้านงบประมาณ หรือทัศนคติในสังคม) แต่ละท่านเจออุปสรรคหรือความท้าทายอะไรบ้าง มีแนวทางจัดการปัญหา ประสานการทำงานข้ามวิชาชีพและข้ามหน่วยงาน รวมถึงนำข้อมูลและบทเรียนจากหน้างานมาใช้แก้ไขข้อจำกัดเหล่านั้นอย่างไร และท่านคิดว่า การทำงานในลักษณะนี้ จำเป็นต้องมีหลักคิด จุดยืน หรือทักษะอะไรบ้างที่ต้องฝึกฝนระหว่างทาง?"
    },
    {
      label: "บทบาทของแพทย์และศักยภาพของชุมชน",
      title: "มุมมองต่อบทบาทแพทย์และศักยภาพชุมชน — ช่องว่างและโอกาสในการพัฒนา",
      prompt: "จากประสบการณ์การทำงานที่ผ่านมา แต่ละท่านมีความคิดเห็นอย่างไรต่อสถานะปัจจุบัน ช่องว่างหรือข้อจำกัด และโอกาสในการพัฒนาในสองประเด็นนี้ ประการแรกคือ บทบาทของแพทย์และบุคลากรสุขภาพ ทั้งในการดูแลรักษา การทำงานร่วมกับทีมสหวิชาชีพและหน่วยงานนอกภาคสุขภาพ ตลอดจนการนำข้อมูลจากหน้างานมาพัฒนาต่อยอดระบบบริการสำหรับกลุ่มเปราะบาง และประการที่สองคือ บทบาทและศักยภาพของชุมชนคนไร้บ้านรวมถึงชุมชนเมือง ในการมีส่วนร่วมจัดการปัญหาสุขภาพและสภาพแวดล้อมที่เกี่ยวข้องกับวิถีชีวิตของตนเอง?"
    },
    {
      label: "ข้อคิดถึงนักศึกษาแพทย์ชั้นปีที่ 3",
      title: "มุมมองและข้อคิดทิ้งท้ายถึงนักศึกษาแพทย์ที่กำลังจะจบออกไป",
      prompt: "ในช่วงท้ายนี้ จากประสบการณ์การทำงานจริงของแต่ละท่าน มีมุมมองหรือข้อคิดทิ้งท้ายอะไรที่อยากฝากถึงนักศึกษาแพทย์ชั้นปีที่ 3 ที่กำลังจะจบออกไปทำงานดูแลผู้ป่วย ทำงานร่วมกับทีมและชุมชน รวมถึงเข้าไปเป็นส่วนหนึ่งของระบบสุขภาพในโลกความจริงต่อไป?"
    }
  ];

  const art = "equity_bangkok.png";
  const city = "bg_04_youth_city_canopy.jpg";
  const roads = "bg_05_compass_crossroads.jpg";
  const water = "bg_06_ripples_perspective.jpg";
  const lamp = "bg_07_lantern_purpose.jpg";
  const hall = "bg_08_dialogue_constellation.jpg";
  const hospital = "bg_01_bedside_horizon.jpg";
  const rural = "bg_02_nahwa_to_world.jpg";
  const field = "bg_03_border_anthropology.jpg";

  const sessionMeta = "วันพุธที่ 23 ธันวาคม 2569  ·  09.00–12.00 น.";
  const enTitle = "Beyond Health System Silos: Redesigning Health Systems for Equity";
  const titleLines = ["ทลายกรอบต่างคนต่างทำ", "เพื่อความเป็นธรรมทางสุขภาพ"];
  const title = titleLines.join(" ");
  const team = "ผ่านบทเรียนคนไร้บ้านโดยทีม “สุขภาวะข้างถนน”";
  const details = "ห้อง 2C2-03 ชั้น 2 อาคารพรีคลินิก";
  const dialogue = "แลกเปลี่ยนเปิดกว้างจากประสบการณ์จริงของวิทยากรทั้ง 4 ท่าน (Open Dialogue)";
  const two = n => String(n).padStart(2, "0");

  function question(topic, navLabel, bg, focus, lines, follow) {
    const {title: topicTitle, prompt} = topics[topic - 1];
    return {
      topic, navLabel, bg, layout: "question", kicker: `ประเด็นที่ ${topic}  ·  ${focus}`,
      title: lines.join(""), lines, follow,
      notes: `ประเด็นที่ ${topic}  ${topicTitle}\n\n${prompt}`
    };
  }

  /* 1) Introduce all 4 panelists first (Slides 03–06) */
  const speakerTimelineSlides = [
    {
      type: "timeline",
      navLabel: "03 · นพ.อานนท์",
      dicutImg: "dicut_anond.png",
      roleSubtitle: "ผู้ร่วมก่อตั้ง “สุขภาวะข้างถนน” · นักวิจัยระบบสุขภาพ สธ. / IHPF · ผู้ช่วย ผอ.เขตสุขภาพที่ 13 กทม.",
      bg: art,
      kb: "kb-b",
      orbs: ["rgba(245,158,11,0.34)", "rgba(45,212,191,0.26)", "rgba(56,189,248,0.22)"],
      kicker: "วิทยากรท่านที่ 1 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากแพทย์รามาธิบดีและ ผอ.รพ.ชุมชนเมืองน่าน สู่นวัตกรรม “สุขภาวะข้างถนน”",
      title: "นพ.อานนท์ กุลธรรมานุสรณ์ (หมอไก๋)",
      addonBadges: [
        {
          label: "🎬 คลิปสุขภาวะข้างถนน (2 คลิป) →",
          targetIdx: 6
        },
        {
          label: "📊 สไลด์ หมอไก๋ (34 หน้า) →",
          targetIdx: 7,
          pdfHref: PDF_DECKS.anond.href,
          pdfDownloadName: PDF_DECKS.anond.downloadName
        }
      ],
      haloLogos: [
        { key: "rama", logo: "logo_ramathibodi.png", label: "พ.บ. รามาธิบดี" },
        { key: "moph", logo: "logo_moph.png", label: "รพ.บ้านหลวง · สธ." },
        { key: "kcl", logo: "logo_kcl.png", label: "King's College" },
        { key: "ihpp", logo: "logo_ihpp.png", label: "IHPP · ระบบสุขภาพ" },
        { key: "cmb", logo: "logo_cmb.png", label: "Equity Initiative" },
        { key: "roadside", logo: "logo_sookaphawa.png", label: "สุขภาวะข้างถนน" }
      ],
      wallPhotos: [
        { img: rural, label: "01 · รามาฯ → ผอ.รพ.บ้านหลวง", pinIdx: 0 },
        { img: hospital, label: "02 · IHPP · KCL · CoCare", pinIdx: 1 },
        { img: "eq_anond_01_clinic.jpg", label: "03 · คลินิกตรอกสาเก", pinIdx: 2 },
        { img: "eq_anond_02_street.jpg", label: "04 · บ้านพักพิงทางการแพทย์", pinIdx: 3 },
        { img: "eq_anond_03_mam.jpg", label: "05 · อสค. & หนังสั้น Mam!", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "2550–2560",
          shortStop: "รามาฯ · ผอ.รพ.น่าน",
          orgKey: "rama",
          logo: "logo_ramathibodi.png",
          logoLabel: "รามาธิบดี · สธ.",
          roleTag: "Ramathibodi MD & Rural Hospital Director",
          sceneLabel: "📍 คณะแพทยศาสตร์ รพ.รามาธิบดี → รพ.บ้านหลวง จ.น่าน",
          bg: rural,
          headline: "พ.บ. รามาธิบดี & ผอ.รพ.บ้านหลวง จ.น่าน",
          text: "จบแพทย์รามาธิบดี (2556) ทำงานที่ จ.น่าน 4 ปี เป็น ผอ.รพ.บ้านหลวง สร้างคลินิก NCDs เคลื่อนที่และดูแลประคับประคองในชุมชน"
        },
        {
          year: "2560–2565",
          shortStop: "IHPP · KCL · CoCare",
          orgKey: "ihpp",
          logo: "logo_ihpp.png",
          logoLabel: "IHPP · King's College",
          roleTag: "HPSR Researcher & COVID-19 Frontline",
          sceneLabel: "📍 IHPP · King's College London · เครือข่าย CoCare",
          bg: hospital,
          headline: "วิจัยระบบสุขภาพ (KCL) & นำทีมอาสา CoCare",
          text: "นักวิจัย IHPP จบ MPH King's College London (2563) ร่วมนำทีม CoCare ช่วงโควิด (ปรึกษา 75,000+ ครั้ง ตรวจเชิงรุก 25,000+ ราย)"
        },
        {
          year: "2566",
          shortStop: "สุขภาวะข้างถนน",
          orgKey: "roadside",
          logo: "logo_sookaphawa.png",
          logoLabel: "สุขภาวะข้างถนน",
          roleTag: "Social Enterprise & Street Mobile Clinic",
          sceneLabel: "📍 ตรอกสาเก ถ.ราชดำเนิน · มูลนิธิอิสรชน",
          bg: "eq_anond_01_clinic.jpg",
          photos: [
            { src: "eq_anond_01_clinic.jpg", cap: "ออกตรวจปฐมภูมิข้างถนน" },
            { src: "eq_roadside_01_impact.jpg", cap: "คลินิกตรอกสาเก (873+ ครั้ง)" }
          ],
          headline: "ก่อตั้ง “สุขภาวะข้างถนน” คลินิก & ดนตรีบำบัด",
          text: "รับทุน Equity Initiative (2023) เปิดคลินิกเคลื่อนที่และดนตรีบำบัดที่ตรอกสาเกร่วมกับมูลนิธิอิสรชน (873+ ครั้ง) และคลินิกพักใจบัตรทอง"
        },
        {
          year: "2566–2568",
          shortStop: "บ้านพักพิงทางการแพทย์",
          orgKey: "cmb",
          logo: "logo_cmb.png",
          logoLabel: "Medical Respite Care",
          roleTag: "Thailand's First Medical Respite Care",
          sceneLabel: "📍 บ้านพักพิงชั่วคราวทางการแพทย์ → บ้านอิ่มใจ กทม.",
          bg: "eq_anond_02_street.jpg",
          photos: [
            { src: "eq_anond_02_street.jpg", cap: "วางแผนดูแลต่อเนื่องริมทางเท้า" }
          ],
          headline: "บ้านพักพิงทางการแพทย์แห่งแรกในไทย",
          text: "ให้ผู้ป่วยไร้บ้านพักฟื้นหลังออกจาก รพ. (เฉลี่ย 38 วัน ดูแล 22 ราย มีที่พักถาวร 9 ราย) เชื่อมงาน–ที่พัก และเป็นที่ปรึกษาบ้านอิ่มใจ กทม."
        },
        {
          year: "2568–2569",
          shortStop: "อสค. · หนังสั้น Mam!",
          orgKey: "moph",
          logo: "logo_moph.png",
          logoLabel: "อสค. · เขตสุขภาพ 13",
          roleTag: "Homeless Health Volunteers & Urban PHC",
          sceneLabel: "📍 อสค. · Inspiring Asia 2026 · เขตสุขภาพที่ 13 กทม.",
          bg: "eq_anond_03_mam.jpg",
          photos: [
            { src: "eq_anond_03_mam.jpg", cap: "Finalist รางวัล Inspiring Asia 2026" }
          ],
          headline: "สร้าง “อาสาสมัครคนไร้บ้าน” & เขตสุขภาพ 13",
          text: "อบรม อสค. 7 คน ดูแลเพื่อนบนถนน 545 ครั้งใน 4 เดือน สู่หนังสั้น Mam! ชิงรางวัลเอเชีย 2026 ควบคู่ผู้ช่วย ผอ.เขตสุขภาพที่ 13 กทม."
        }
      ],
      notes: [
        "นพ.อานนท์ กุลธรรมานุสรณ์ (หมอไก๋) ผู้ร่วมก่อตั้งและผู้อำนวยการฝ่ายการแพทย์ โครงการ “สุขภาวะข้างถนน” (Sookaphawa Roadside) นักวิจัยระบบสุขภาพ สำนักวิชาการสาธารณสุข กระทรวงสาธารณสุข / มูลนิธิเพื่อการพัฒนานโยบายสุขภาพระหว่างประเทศ (IHPF/IHPP) และผู้ช่วยผู้อำนวยการสำนักงานเขตสุขภาพที่ 13 (กรุงเทพมหานคร)",
        "สำเร็จแพทยศาสตรบัณฑิต คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี มหาวิทยาลัยมหิดล (พ.ศ. 2556) ปฏิบัติงานในจังหวัดน่าน 4 ปี ทั้งที่ รพ.น่าน รพ.เฉลิมพระเกียรติ และดำรงตำแหน่งผู้อำนวยการโรงพยาบาลบ้านหลวง จ.น่าน (พ.ศ. 2558–2560) ก่อนเข้าสู่งานวิจัยนโยบายและระบบสุขภาพที่ IHPP และสำเร็จปริญญาโท Master of Public Health (MPH) จาก King’s College London สหราชอาณาจักร (พ.ศ. 2563)",
        "ช่วงวิกฤตโควิด-19 ร่วมนำเครือข่ายบุคลากรสุขภาพจิตอาสา CoCare ให้บริการปรึกษาทางไกลกว่า 75,000 ครั้ง และตรวจโควิดในชุมชนกว่า 25,000 ราย ต่อมาได้รับคัดเลือกเป็น Positive Health Disruptor Fellow และ Equity Initiative / Atlantic Fellow (พ.ศ. 2566) จึงก่อตั้งกิจการเพื่อสังคม “สุขภาวะข้างถนน” พัฒนาคลินิกเคลื่อนที่และดนตรีบำบัดที่ตรอกสาเก บ้านพักพิงชั่วคราวทางการแพทย์ (Medical Respite Care) แห่งแรกของไทย และโครงการพัฒนาอาสาสมัครสาธารณสุขคนไร้บ้าน ซึ่งถ่ายทอดเป็นภาพยนตร์สั้นเรื่อง Mam! เข้ารอบชิงรางวัล Best Project Award in Community Empowerment ในเทศกาล Inspiring Asia Micro Film Festival 2026 ณ กรุงมะนิลา"
      ].join("\n\n")
    },
    {
      type: "timeline",
      navLabel: "04 · อ.อนรรฆ",
      dicutImg: "dicut_anuk.png",
      roleSubtitle: "ผอ.ศูนย์แม่โขงศึกษา สถาบันเอเชียศึกษา จุฬาฯ · ผู้จัดการแผนงานสุขภาวะคนไร้บ้าน สสส.",
      bg: city,
      kb: "kb-c",
      orbs: ["rgba(56,189,248,0.34)", "rgba(16,185,129,0.24)", "rgba(245,158,11,0.22)"],
      kicker: "วิทยากรท่านที่ 2 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากมานุษยวิทยาและประวัติศาสตร์ความเหลื่อมล้ำ สู่การแจงนับคนไร้บ้านและนโยบายเมือง",
      title: "อ.อนรรฆ พิทักษ์ธานิน",
      addonBadges: [
        {
          label: "📊 เปิดสไลด์ อ.อนรรฆ (78 หน้า) →",
          targetIdx: 8,
          pdfHref: PDF_DECKS.anuk.href,
          pdfDownloadName: PDF_DECKS.anuk.downloadName
        }
      ],
      haloLogos: [
        { key: "silpakorn", logo: "logo_silpakorn.png", label: "มานุษยวิทยา ศิลปากร" },
        { key: "chula", logo: "logo_chula.png", label: "เอเชียศึกษา จุฬาฯ" },
        { key: "hsri", logo: "logo_hsri.png", label: "สวรส. (HSRI)" },
        { key: "thaihealth", logo: "logo_thaihealth.png", label: "แผนงานคนไร้บ้าน สสส." },
        { key: "nhso", logo: "logo_nhso.png", label: "วิจัยสิทธิ · สปสช." },
        { key: "msociety", logo: "logo_msociety.png", label: "บอร์ดคนไร้ที่พึ่ง" }
      ],
      wallPhotos: [
        { img: field, label: "01 · มานุษยวิทยา & ประวัติศาสตร์", pinIdx: 0 },
        { img: city, label: "02 · สำรวจคนไร้บ้าน กทม.", pinIdx: 1 },
        { img: roads, label: "03 · แจงนับ One Night Count", pinIdx: 2 },
        { img: "eq_anuk_01_penguin.jpg", label: "04 · ที่อยู่อาศัยตั้งหลักชีวิต", pinIdx: 3 },
        { img: "eq_anuk_02_urban.jpg", label: "05 · กติกาเมืองที่เป็นธรรม", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "2550–2556",
          shortStop: "ศิลปากร · จุฬาฯ",
          orgKey: "silpakorn",
          logo: "logo_silpakorn.png",
          logoLabel: "ศิลปากร · จุฬาฯ",
          roleTag: "Anthropology & Historical Policy Lens",
          sceneLabel: "📍 คณะโบราณคดี ม.ศิลปากร → คณะอักษรศาสตร์ จุฬาฯ · สวรส.",
          bg: field,
          headline: "มานุษยวิทยา & ประวัติศาสตร์นโยบายความเหลื่อมล้ำ",
          text: "จบ ศศ.บ. มานุษยวิทยา (เกียรตินิยมอันดับ 1) ม.ศิลปากร และ อ.ม. ประวัติศาสตร์ จุฬาฯ วิจัยประวัติศาสตร์นโยบายรัฐต่อกลุ่มเปราะบางกับ สวรส."
        },
        {
          year: "2558–2561",
          shortStop: "วิจัยคนไร้บ้าน กทม.",
          orgKey: "chula",
          logo: "logo_chula.png",
          logoLabel: "สถาบันเอเชียศึกษา จุฬาฯ",
          roleTag: "Urban Homelessness & Mental Health Evidence",
          sceneLabel: "📍 สถาบันเอเชียศึกษา จุฬาฯ · สำรวจคนไร้บ้าน กทม.",
          bg: city,
          headline: "บุกเบิกสำรวจคนไร้บ้าน สุขภาพจิต & สูงวัยใน กทม.",
          text: "นำทีมสำรวจคนไร้บ้านใน กทม. ร่วมวิจัยความชุกโรคทางจิตเวชในคนไร้บ้าน (J Med Assoc Thai, 2018) และศึกษาผู้สูงอายุไร้บ้าน"
        },
        {
          year: "2562–2566",
          shortStop: "One Night Count",
          orgKey: "thaihealth",
          logo: "logo_thaihealth.png",
          logoLabel: "สสส. · สปสช.",
          roleTag: "National Homeless Census & UHC Coverage",
          sceneLabel: "📍 โครงการแจงนับคนไร้บ้านทั่วประเทศ · สสส. – พม. – กทม. – สปสช.",
          bg: roads,
          headline: "แจงนับคนไร้บ้านทั่วประเทศ & วิจัยขยายสิทธิบัตรทอง",
          text: "ผู้จัดการแผนงานสุขภาวะคนไร้บ้าน สสส. บูรณาการแจงนับทั่วประเทศ (พบ 2,499 คน กว่า 80% อายุ 40+ ปี) และวิจัยขยายสิทธิกับ สปสช."
        },
        {
          year: "2566–2568",
          shortStop: "บ้านตั้งหลัก · พลังชุมชน",
          orgKey: "hsri",
          logo: "logo_hsri.png",
          logoLabel: "Penguin Homeless · สสส.",
          roleTag: "Housing First & Community Empowerment",
          sceneLabel: "📍 ที่อยู่อาศัยคนละครึ่ง · เครือข่ายคนไร้บ้าน & สุขภาวะข้างถนน",
          bg: "eq_anuk_01_penguin.jpg",
          photos: [
            { src: "eq_anuk_01_penguin.jpg", cap: "นโยบายที่อยู่อาศัยตั้งหลักชีวิต" }
          ],
          headline: "เชื่อม “ที่อยู่อาศัย–อาชีพ–สุขภาพ” หนุนพลังชุมชน",
          text: "ขับเคลื่อนนโยบายที่อยู่อาศัยคนละครึ่งและพื้นที่ตั้งหลักชีวิต ร่วมกับ มพศ. เครือข่ายคนไร้บ้าน และทีม “สุขภาวะข้างถนน”"
        },
        {
          year: "2568–2569",
          shortStop: "บอร์ดระดับชาติ",
          orgKey: "msociety",
          logo: "logo_msociety.png",
          logoLabel: "พม. · จุฬาฯ",
          roleTag: "National Protection Board & Urban Equity",
          sceneLabel: "📍 ผอ.ศูนย์แม่โขงศึกษา จุฬาฯ · คณะกรรมการคุ้มครองคนไร้ที่พึ่ง",
          bg: "eq_anuk_02_urban.jpg",
          photos: [
            { src: "eq_anuk_02_urban.jpg", cap: "ประวัติศาสตร์รัฐและนโยบายเมือง" }
          ],
          headline: "ผอ.ศูนย์แม่โขงศึกษา & กรรมการคุ้มครองคนไร้ที่พึ่ง",
          text: "นำข้อมูลวิจัยสู่กลไกระดับชาติในคณะกรรมการคุ้มครองคนไร้ที่พึ่ง และคุ้มครองเด็กแห่งชาติ ขับเคลื่อนเมืองที่ไม่ทิ้งใครไว้ข้างถนน"
        }
      ],
      notes: [
        "อ.อนรรฆ พิทักษ์ธานิน ผู้อำนวยการศูนย์แม่โขงศึกษา และนักวิจัยเชี่ยวชาญ สถาบันเอเชียศึกษา จุฬาลงกรณ์มหาวิทยาลัย ผู้จัดการแผนงานพัฒนาองค์ความรู้และประสานงานด้านสุขภาวะคนไร้บ้าน สำนักงานกองทุนสนับสนุนการสร้างเสริมสุขภาพ (สสส.) และกรรมการผู้ทรงคุณวุฒิในคณะกรรมการคุ้มครองคนไร้ที่พึ่ง",
        "สำเร็จศิลปศาสตรบัณฑิต สาขามานุษยวิทยา (เกียรตินิยมอันดับ 1) คณะโบราณคดี มหาวิทยาลัยศิลปากร และอักษรศาสตรมหาบัณฑิต สาขาประวัติศาสตร์ คณะอักษรศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย เชี่ยวชาญด้านความเหลื่อมล้ำ ความเป็นเมือง ประวัติศาสตร์นโยบายรัฐ และระบบคุ้มครองทางสังคม",
        "เป็นกำลังหลักในการพัฒนาฐานข้อมูลและการสำรวจแจงนับประชากรคนไร้บ้านระดับประเทศ (One Night Count) ร่วมกับ พม. กทม. สสส. และมูลนิธิพัฒนาที่อยู่อาศัย ตลอดจนวิจัยเพื่อเพิ่มความครอบคลุมการเข้าถึงสิทธิหลักประกันสุขภาพแห่งชาติ (สปสช.) การดูแลเด็กบนท้องถนน (กสศ.) และการออกแบบที่อยู่อาศัยเพื่อการตั้งหลักชีวิตของคนไร้บ้านและคนจนเมือง"
      ].join("\n\n")
    },
    {
      type: "timeline",
      navLabel: "05 · รศ. ภญ. ดร.ยุพดี",
      dicutImg: "dicut_yupadee.png",
      roleSubtitle: "รองเลขาธิการสำนักงานหลักประกันสุขภาพแห่งชาติ (สปสช.) · อดีตอาจารย์คณะเภสัชศาสตร์ จุฬาฯ",
      bg: hall,
      kb: "kb-d",
      orbs: ["rgba(245,158,11,0.34)", "rgba(56,189,248,0.28)", "rgba(168,85,247,0.22)"],
      kicker: "วิทยากรท่านที่ 3 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากนักวิชาการระบบยาและผู้แทนภาคประชาชน สู่ผู้บริหารกองทุนบัตรทองเพื่อคนไร้สถานะ",
      title: "รศ. ภญ. ดร.ยุพดี ศิริสินสุข",
      haloLogos: [
        { key: "chula", logo: "logo_chula.png", label: "เภสัชฯ สังคม จุฬาฯ" },
        { key: "thaihealth", logo: "logo_thaihealth.png", label: "กพย. · ระบบยา" },
        { key: "nhso", logo: "logo_nhso.png", label: "รองเลขาฯ สปสช." },
        { key: "msociety", logo: "logo_msociety.png", label: "MOU 9 หน่วยงาน" },
        { key: "nhco", logo: "logo_nhco.png", label: "คุ้มครองสิทธิบัตรทอง" }
      ],
      wallPhotos: [
        { img: lamp, label: "01 · เภสัชฯ สังคม จุฬาฯ & กพย.", pinIdx: 0 },
        { img: water, label: "02 · บอร์ด สปสช. ภาคประชาชน", pinIdx: 1 },
        { img: hospital, label: "03 · โควิด กทม. & MOU 9 หน่วย", pinIdx: 2 },
        { img: "eq_yupadee_01_nhso.jpg", label: "04 · รองเลขาฯ สปสช. คืนสิทธิ", pinIdx: 3 },
        { img: hall, label: "05 · ขวัญใจประชากรกลุ่มเฉพาะ", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "2540–2557",
          shortStop: "เภสัชฯ จุฬาฯ · กพย.",
          orgKey: "chula",
          logo: "logo_chula.png",
          logoLabel: "คณะเภสัชศาสตร์ จุฬาฯ",
          roleTag: "Social & Administrative Pharmacy · Drug Access",
          sceneLabel: "📍 คณะเภสัชศาสตร์ จุฬาฯ · แผนงาน กพย.",
          bg: lamp,
          headline: "อาจารย์เภสัชศาสตร์สังคม จุฬาฯ & เฝ้าระวังระบบยา",
          text: "สอนและวิจัยด้านเภสัชศาสตร์สังคมและบริหาร ร่วมขับเคลื่อนกลุ่มศึกษาปัญหายาและแผนงาน กพย. เพื่อการเข้าถึงยาจำเป็น"
        },
        {
          year: "2558–2563",
          shortStop: "บอร์ด สปสช.",
          orgKey: "nhso",
          logo: "logo_nhso.png",
          logoLabel: "บอร์ด สปสช.",
          roleTag: "People's Sector NHSO Board & Rational Drug Use",
          sceneLabel: "📍 บอร์ด สปสช. สัดส่วนภาคประชาชน · ปฐมภูมิ กทม.",
          bg: water,
          headline: "บอร์ด สปสช. ภาคประชาชน & วิจัยใช้ยาสมเหตุผล",
          text: "นำเสียงผู้ป่วยร่วมกำหนดนโยบายในบอร์ด สปสช. ควบคู่วิจัยส่งเสริมการใช้ยาปฏิชีวนะอย่างสมเหตุผล (RDU) ในคลินิกปฐมภูมิ กทม."
        },
        {
          year: "2564",
          shortStop: "โควิด · MOU 9 หน่วย",
          orgKey: "msociety",
          logo: "logo_msociety.png",
          logoLabel: "สปสช. · 9 หน่วยงาน",
          roleTag: "Crisis Home Isolation & Legal Identity Pact",
          sceneLabel: "📍 Home Isolation กทม. · MOU พิสูจน์สถานะ 9 หน่วยงาน",
          bg: hospital,
          headline: "เชื่อมจิตอาสาโควิด กทม. & MOU 9 หน่วยงานคืนสิทธิ",
          text: "ประสานระบบ Home Isolation กทม. กับจิตอาสาและประชาสังคม พร้อมริเริ่ม MOU 9 หน่วยงานพิสูจน์สถานะคนไทยตกหล่น"
        },
        {
          year: "2565–2568",
          shortStop: "ปลดล็อกบัตรทอง",
          orgKey: "nhso",
          logo: "logo_nhso.png",
          logoLabel: "สปสช.",
          roleTag: "Deputy Secretary-General, NHSO",
          sceneLabel: "📍 รองเลขาธิการ สปสช. · ศูนย์พักพิงคนไร้บ้าน & หน่วยบริการมาตรา 3",
          bg: "eq_yupadee_01_nhso.jpg",
          photos: [
            { src: "eq_yupadee_01_nhso.jpg", cap: "ปลดล็อกกติกากองทุนบัตรทอง" }
          ],
          headline: "รองเลขาฯ สปสช. ทลายกำแพงบัตรประชาชน–ตรวจ DNA",
          text: "ขับเคลื่อนพิสูจน์อัตลักษณ์และตรวจ DNA คืนบัตรประชาชน–สิทธิบัตรทอง หนุนหน่วยบริการภาคประชาชน (มาตรา 3) และเทเลเมดิซีน"
        },
        {
          year: "2568–2569",
          shortStop: "ขวัญใจกลุ่มเฉพาะ",
          orgKey: "thaihealth",
          logo: "logo_thaihealth.png",
          logoLabel: "Voice of the Voiceless",
          roleTag: "Champion for Marginalized Populations & Quality",
          sceneLabel: "📍 เวที Voice of the Voiceless ครั้งที่ 3 (มิ.ย. 2568)",
          bg: hall,
          headline: "รางวัล “บุคคลขวัญใจประชากรกลุ่มเฉพาะ” ปี 2568",
          text: "รับรางวัลจากเวที Voice of the Voiceless ครั้งที่ 3 พร้อมยกระดับคุณภาพบริการและศูนย์คุ้มครองสิทธิบัตรทองทั่วประเทศ"
        }
      ],
      notes: [
        "รศ. ภญ. ดร.ยุพดี ศิริสินสุข รองเลขาธิการสำนักงานหลักประกันสุขภาพแห่งชาติ (สปสช.) และอดีตอาจารย์ประจำภาควิชาเภสัชศาสตร์สังคมและบริหาร คณะเภสัชศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย",
        "มีบทบาทสำคัญยาวนานในการวิจัยและขับเคลื่อนนโยบายแห่งชาติด้านยา การเข้าถึงยาจำเป็น การใช้ยาอย่างสมเหตุผล (RDU) และการคุ้มครองผู้บริโภคด้านสุขภาพ เคยดำรงตำแหน่งกรรมการหลักประกันสุขภาพแห่งชาติ (บอร์ด สปสช.) สัดส่วนผู้แทนภาคประชาชน ก่อนเข้ารับภารกิจรองเลขาธิการ สปสช. ด้านการมีส่วนร่วม การคุ้มครองสิทธิ และการขยายการเข้าถึงบริการของประชากรกลุ่มเปราะบาง",
        "ร่วมกับกระทรวงมหาดไทย กระทรวงการพัฒนาสังคมฯ กระทรวงสาธารณสุข สถาบันนิติวิทยาศาสตร์ กทม. สสส. มูลนิธิพัฒนาที่อยู่อาศัย และเครือข่ายภาคประชาสังคม ขับเคลื่อนการพิสูจน์สถานะทางทะเบียนราษฎรเพื่อให้คนไร้บ้านและคนไทยไร้สิทธิได้รับบัตรประชาชนและเข้าถึงสิทธิบัตรทอง 30 บาทอย่างต่อเนื่อง จนได้รับรางวัล “บุคคลขวัญใจของประชากรกลุ่มเฉพาะ” (ประเภทบุคลากรภาครัฐ) ในงานประชุมวิชาการเสียงที่คนอื่นไม่ได้ยิน ครั้งที่ 3 เมื่อเดือนมิถุนายน พ.ศ. 2568"
      ].join("\n\n")
    },
    {
      type: "timeline",
      navLabel: "06 · คุณเกตุแก้ว",
      dicutImg: "dicut_ketkaew.png",
      roleSubtitle: "ผอ.กลุ่มภารกิจด้านการพยาบาล รพ.ราชพิพัฒน์ สำนักการแพทย์ กทม. (พยาบาลวิชาชีพชำนาญการพิเศษ)",
      bg: lamp,
      kb: "kb-a",
      orbs: ["rgba(16,185,129,0.34)", "rgba(245,158,11,0.28)", "rgba(56,189,248,0.24)"],
      kicker: "วิทยากรท่านที่ 4 · เส้นทางสายวิชาชีพ 5 สถานี",
      kickerSub: "จากหอผู้ป่วยชีวาภิบาลรางวัลเลิศรัฐ สู่การดูแลระยะเปลี่ยนผ่านและเครือข่าย 7 โซนสุขภาพ กทม.",
      title: "คุณเกตุแก้ว นิลยาน",
      haloLogos: [
        { key: "mahidol", logo: "logo_mahidol.png", label: "เกื้อการุณย์ · มหิดล" },
        { key: "rpp", logo: "logo_rpp.png", label: "รพ.ราชพิพัฒน์ กทม." },
        { key: "bma", logo: "logo_bma.png", label: "สำนักการแพทย์ กทม." },
        { key: "moph", logo: "logo_moph.png", label: "Service Plan เขต 13" },
        { key: "nhso", logo: "logo_nhso.png", label: "เครือข่ายไร้รอยต่อ" }
      ],
      wallPhotos: [
        { img: hospital, label: "01 · เกื้อการุณย์ · พย.ม. · ปร.ด.", pinIdx: 0 },
        { img: lamp, label: "02 · ชีวาภิบาล รางวัลเลิศรัฐ", pinIdx: 1 },
        { img: water, label: "03 · Transitional Care เขต 13", pinIdx: 2 },
        { img: "eq_ketkaew_01_bma.jpg", label: "04 · Bangkok Health Zoning", pinIdx: 3 },
        { img: roads, label: "05 · ผอ.ภารกิจการพยาบาล", pinIdx: 4 }
      ],
      milestones: [
        {
          year: "รากฐานวิชาชีพ",
          shortStop: "พย.บ. · พย.ม. · ปร.ด.",
          orgKey: "mahidol",
          logo: "logo_mahidol.png",
          logoLabel: "เกื้อการุณย์ · มหิดล",
          roleTag: "Nursing Science & Public Administration",
          sceneLabel: "📍 วิทยาลัยพยาบาลเกื้อการุณย์ (สมทบ ม.มหิดล) → พย.ม. → ปร.ด.",
          bg: hospital,
          headline: "การพยาบาลข้างเตียง บริหารการพยาบาล & รัฐประศาสนศาสตร์",
          text: "จบ พย.บ. (เกียรตินิยมอันดับ 2) เกื้อการุณย์ สมทบ ม.มหิดล ต่อยอด พย.ม. บริหารการพยาบาล และ ปร.ด. รัฐประศาสนศาสตร์"
        },
        {
          year: "2561",
          shortStop: "ชีวาภิบาล · เลิศรัฐ",
          orgKey: "rpp",
          logo: "logo_rpp.png",
          logoLabel: "รพ.ราชพิพัฒน์",
          roleTag: "Palliative Care Ward & National Public Sector Award",
          sceneLabel: "📍 หอผู้ป่วยชีวาภิบาล & คลินิกสุขใจ สูงวัย ประคับประคอง รพ.ราชพิพัฒน์",
          bg: lamp,
          headline: "บุกเบิกหอผู้ป่วยชีวาภิบาล & รางวัลเลิศรัฐ ปี 2561",
          text: "หัวหน้าหอผู้ป่วยชีวาภิบาล พัฒนาทีมสหวิชาชีพดูแลใน รพ. เยี่ยมบ้าน และเทเลเมดิซีน จนคว้ารางวัลเลิศรัฐ สาขาบริการภาครัฐ"
        },
        {
          year: "เขตสุขภาพ 13",
          shortStop: "ดูแลระยะเปลี่ยนผ่าน",
          orgKey: "moph",
          logo: "logo_moph.png",
          logoLabel: "เขตสุขภาพที่ 13",
          roleTag: "Transitional & Intermediate Care Network",
          sceneLabel: "📍 Service Plan เขต 13 กทม. · รพ.ราชพิพัฒน์",
          bg: water,
          headline: "พัฒนาระบบ “การดูแลระยะเปลี่ยนผ่าน” เขตกรุงเทพฯ",
          text: "ผู้ช่วย ผอ.ด้านพัฒนาระบบบริการฯ และผู้ช่วยเลขานุการ Service Plan เขต 13 สาขาประคับประคองและผู้ป่วยระยะเปลี่ยนผ่าน"
        },
        {
          year: "7 โซนสุขภาพ",
          shortStop: "Bangkok Health Zoning",
          orgKey: "bma",
          logo: "logo_bma.png",
          logoLabel: "กทม. 7 โซนสุขภาพ",
          roleTag: "Bangkok Health Zoning Integration",
          sceneLabel: "📍 คณะทำงาน Bangkok Health Zoning ทั้ง 7 เขต",
          bg: "eq_ketkaew_01_bma.jpg",
          photos: [
            { src: "eq_ketkaew_01_bma.jpg", cap: "เชื่อมเครือข่ายบริการสุขภาพ กทม." }
          ],
          headline: "ขับเคลื่อน Bangkok Health Zoning ครบทั้ง 7 เขต",
          text: "บูรณาการ รพ.สำนักการแพทย์ ศูนย์บริการสาธารณสุข คลินิกปฐมภูมิ สปสช. และภาคีพื้นที่ ลดรอยต่อการส่งต่อกลุ่มเปราะบาง"
        },
        {
          year: "2568–2569",
          shortStop: "ผอ.ภารกิจการพยาบาล",
          orgKey: "nhso",
          logo: "logo_rpp.png",
          logoLabel: "รพ.ราชพิพัฒน์ · กทม.",
          roleTag: "Nursing Director & BMA Outstanding Officer",
          sceneLabel: "📍 ผอ.กลุ่มภารกิจด้านการพยาบาล รพ.ราชพิพัฒน์ · ข้าราชการดีเด่น 2568",
          bg: roads,
          headline: "ผอ.ภารกิจการพยาบาล & ข้าราชการ กทม. ดีเด่น 2568",
          text: "รับรางวัลข้าราชการ กทม. สามัญดีเด่น ปี 2568 นำทีมพยาบาล รพ.ราชพิพัฒน์ เชื่อมการดูแลต่อเนื่องจากโรงพยาบาลรัฐสู่ชุมชนเมือง"
        }
      ],
      notes: [
        "คุณเกตุแก้ว นิลยาน ผู้อำนวยการกลุ่มภารกิจด้านการพยาบาล โรงพยาบาลราชพิพัฒน์ สำนักการแพทย์ กรุงเทพมหานคร พยาบาลวิชาชีพชำนาญการพิเศษ (อำนวยการต้น)",
        "สำเร็จพยาบาลศาสตรบัณฑิต เกียรตินิยมอันดับ 2 วิทยาลัยพยาบาลเกื้อการุณย์ สถาบันสมทบมหาวิทยาลัยมหิดล พยาบาลศาสตรมหาบัณฑิต สาขาบริหารการพยาบาล มหาวิทยาลัยคริสเตียน และปริญญาเอกด้านรัฐประศาสนศาสตร์ มหาวิทยาลัยกรุงเทพธนบุรี",
        "เคยเป็นหัวหน้าหอผู้ป่วยชีวาภิบาลและคลินิกสุขใจ สูงวัย ประคับประคอง และผู้ช่วยผู้อำนวยการด้านการพัฒนาระบบบริการและเครือข่ายสุขภาพ มีประสบการณ์เป็นผู้ช่วยเลขานุการคณะกรรมการพัฒนาระบบบริการสุขภาพเขต 13 สาขาการดูแลผู้ป่วยประคับประคองและการดูแลผู้ป่วยระยะเปลี่ยนผ่าน และร่วมคณะทำงานขับเคลื่อนเขตพื้นที่สุขภาพกรุงเทพมหานคร (Bangkok Health Zoning) ทั้ง 7 เขต",
        "ผลงานโครงการ “กทม. สุขใจ สูงวัย ประคับประคอง” ได้รับรางวัลเลิศรัฐ สาขาบริการภาครัฐ ปี 2561 และคุณเกตุแก้วได้รับรางวัลข้าราชการกรุงเทพมหานครสามัญดีเด่น ระดับกรุงเทพมหานคร ปี 2568 (ที่มา: เอกสารประวัติวิทยากร คุณเกตุแก้ว นิลยาน)"
      ].join("\n\n")
    }
  ];

  /* 2) Then Video Showcase -> Dr. Anond 34-slide PDF -> Ajarn Anuk 78-slide PDF */
  const mediaAddonSlides = [
    {
      layout: "addon-video",
      navLabel: "07 · คลิปข้างถนน",
      bg: art,
      kicker: "VIDEO SHOWCASE   /   ทีมสุขภาวะข้างถนน",
      title: "เรื่องจริงจากข้างถนนและพลังเพื่อนช่วยเพื่อน",
      titleLines: ["เรื่องจริงจากข้างถนน", "และพลังเพื่อนช่วยเพื่อน"],
      logline: "คลิกเลือกคลิปเพื่อเล่นวิดีโอ · กดปุ่ม ⛶ มุมขวาล่างของ YouTube เพื่อขยายเต็มจอ",
      notes: [
        "คลิปประกอบการเสวนาของ นพ.อานนท์ กุลธรรมานุสรณ์ (หมอไก๋) และทีมสุขภาวะข้างถนน:",
        "1) สารคดีสุขภาวะข้างถนน — บ้านพักพิงชั่วคราวทางการแพทย์ (Medical Respite Care): https://www.youtube.com/watch?v=jN1mx7p80Ss",
        "2) แหม่ม! (Mam!) — Inspiring Asia Micro Film Festival 2026 (Finalist · Eng Sub): https://www.youtube.com/watch?v=ZFcGcRkjTjA&t=1s"
      ].join("\n\n")
    },
    {
      layout: "addon-pdf",
      pdfKey: "anond",
      navLabel: "08 · สไลด์ หมอไก๋",
      bg: art,
      kicker: "LECTURE SLIDES   /   นพ.อานนท์ กุลธรรมานุสรณ์ (34 หน้า)",
      title: "Homeless Health in Thailand: Situation, Challenges & Solutions",
      titleLines: ["Homeless Health in Thailand:", "Situation, Challenges & Solutions"],
      logline: "ผลตรวจสุขภาพคนไร้บ้าน 5 กำแพงบริการ และโมเดลสุขภาวะข้างถนน · กด Full Screen (Esc ออก)",
      notes: [
        "สไลด์ประกอบการเสวนาโดย นพ.อานนท์ กุลธรรมานุสรณ์ (หมอไก๋) กระทรวงสาธารณสุข และโครงการ “สุขภาวะข้างถนน” (Sookaphawa Roadside) สำหรับรายวิชา RACM 303 วันที่ 23 ธันวาคม 2569 จำนวน 34 หน้า",
        "โครงสร้างเนื้อหา 6 ส่วน: (01) มุมมองโลกต่อระบบหลักประกันสุขภาพไทย [น.2] · (02) ผลตรวจสุขภาพคนไร้บ้าน ปี 2568 (Homeless Health Check-up 2025) [น.5] · (03) 5 กำแพงที่ขวางคนไร้บ้านจากบริการสุขภาพ (Levesque's Model) [น.11] · (04) โซลูชัน “สุขภาวะข้างถนน” คลินิกเคลื่อนที่ และ Medical Respite Care [น.17] · (05) การอบรมอาสาสมัครสาธารณสุขคนไร้บ้าน (อสค.) [น.26] · (06) ความยั่งยืนทางการคลังและเครือข่ายความร่วมมือ [น.28]"
      ].join("\n\n")
    },
    {
      layout: "addon-pdf",
      pdfKey: "anuk",
      navLabel: "09 · สไลด์ อ.อนรรฆ",
      bg: city,
      kicker: "LECTURE SLIDES   /   อ.อนรรฆ พิทักษ์ธานิน (78 หน้า)",
      title: "คนไร้บ้านกับความไม่เป็นธรรมทางสุขภาพ",
      titleLines: ["คนไร้บ้านกับ", "ความไม่เป็นธรรมทางสุขภาพ"],
      logline: "แนวคิด สถานการณ์ประชากร และความหมายต่อระบบสุขภาพในเมือง · กด Full Screen (Esc ออก)",
      notes: [
        "สไลด์ประกอบการบรรยายโดย อ.อนรรฆ พิทักษ์ธานิน (สถาบันเอเชียศึกษา จุฬาลงกรณ์มหาวิทยาลัย / แผนงานพัฒนาองค์ความรู้ฯ เพื่อสุขภาวะคนไร้บ้าน สสส.) จำนวน 78 หน้า",
        "โครงสร้างเนื้อหา 6 หมวด: (01) คนไร้บ้านคือใคร — นิยาม ที่มา และมายาคติ [น.4] · (02) ทำไมแพทย์ต้องเข้าใจคนไร้บ้าน [น.14] · (03) สถานการณ์ประชากรคนไร้บ้านและการแจงนับปี 2566 [น.17] · (04) ความไม่เป็นธรรมทางสุขภาพของคนไร้บ้าน [น.37] · (05) ยิ่งเมือง ยิ่งรวย ยิ่งไร้บ้าน กับความเปราะบางของคนเมือง [น.61] · (06) ทำไมคนไร้บ้านสำคัญต่อระบบสุขภาพ Housing First และบทบาทแพทย์ [น.70]"
      ].join("\n\n")
    }
  ];

  const rawSlides = [
    {
      layout: "cover", navLabel: "01 · เปิดเวที", bg: art, kicker: "RACM 303   /   PANEL DISCUSSION",
      title, logline: team,
      notes: `${enTitle} — ${title} ${team}\n${sessionMeta}\n${details} · เรียนในห้องและเช็กชื่อ นักศึกษาแพทย์ชั้นปีที่ 3 จำนวน 169 คน\nRACM 303 เวชศาสตร์ชุมชน 1 คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี มหาวิทยาลัยมหิดล\nภาพประกอบจำลองสำหรับเวทีเสวนา`
    },
    {
      layout: "speakers", navLabel: "02 · 4 มุมมอง", bg: hall, kicker: "RACM 303   /   FOUR SYSTEM LENSES",
      title: "สี่มุมมองทลายรอยต่อเพื่อสุขภาวะคนไร้บ้าน",
      logline: "คลิกการ์ดวิทยากรเพื่อดูเส้นทางวิชาชีพ คลิปภาคสนาม และสไลด์บรรยาย",
      notes: speakers.map(s => `${s.name} · ${s.role}\n— ${s.lens}`).join("\n\n") + `\n\nผู้ดำเนินการอภิปราย: ${moderator} (${moderatorRole})\n${dialogue}`
    },
    ...speakerTimelineSlides,
    ...mediaAddonSlides,
    {
      layout: "dialogue",
      navLabel: "10 · ประเด็นชวนคุย",
      bg: roads,
      kicker: "ประเด็นชวนคุย",
      title: "ประเด็นชวนคุย",
      logline: "แลกเปลี่ยนจากประสบการณ์จริงของวิทยากรทั้ง 4 ท่าน",
      groups: [
        {
          num: "01",
          tag: "จุดเริ่มต้นและมุมมองระบบ",
          wide: false,
          blocks: [
            {
              q: "อะไรพาท่านมาทำงานกับคนไร้บ้านและกลุ่มเปราะบาง?",
              subs: [
                "เมื่อได้ลงมือทำจริง ท่านเริ่มตั้งคำถามอะไรกับวิธีทำงานในระบบปกติ?",
                "ท่านเห็นว่าปัญหานี้เชื่อมโยงกับหน่วยงานใดบ้างที่เคยมองข้ามไป?"
              ]
            }
          ]
        },
        {
          num: "02",
          tag: "อุปสรรค วิธีหาทางออก และทักษะ",
          wide: true,
          blocks: [
            {
              q: "เมื่อการดูแลต้องผ่านหลายหน่วย\u2060งาน ท่านเจออุปสรรคตรงไหนบ้าง?",
              subs: [
                "บัตรประชาชน สิทธิการรักษา กฎระเบียบ งบ\u2060ประมาณ การดูแลหลังออกจาก รพ. และทัศนคติในสังคมมีผลอย่างไรบ้าง?"
              ]
            },
            {
              q: "ตอนนั้นท่านชวนใครมาช่วย และหาทางออกด้วยกันอย่างไร?",
              subs: [
                "ทีมต่างวิชาชีพและต่างหน่วย\u2060งานใช้ข้อมูลและบทเรียนจากหน้างานแก้ปัญหาร่วมกันอย่างไร?",
                "งานนี้ต้องยึดหลักคิด จุดยืน และฝึกทักษะอะไรบ้างระหว่างทาง?"
              ]
            }
          ]
        },
        {
          num: "03",
          tag: "บทบาททีมสุขภาพและศักยภาพชุมชน",
          wide: true,
          blocks: [
            {
              q: "วันนี้แพทย์และทีมสุขภาพยังดูแลใครได้ไม่ทั่วถึงบ้าง?",
              subs: [
                "ทีมสหวิชาชีพกับหน่วย\u2060งานนอกภาคสุขภาพจะร่วมดูแลผู้ป่วยได้ดีขึ้นอย่างไร และนำข้อมูลหน้างานมาต่อยอดระบบบริการอย่างไร?"
              ]
            },
            {
              q: "คนไร้บ้านและชุมชนเมืองมีส่วนร่วมจัดการสุขภาพตนเองอย่างไร?",
              subs: [
                "ชุมชนจัดการปัญหาสุขภาพและสภาพแวดล้อมที่เกี่ยวกับวิถีชีวิตตนเองอย่างไร?",
                "อะไรยังเป็นช่องว่างหรือข้อจำกัด และมีโอกาสพัฒนาให้ชุมชนมีบทบาทมากขึ้นตรงไหน?"
              ]
            }
          ]
        }
      ],
      notes:
        "ประเด็นชวนคุย (วงเสวนาแลกเปลี่ยน)\n\n" +
        topics
          .slice(0, 3)
          .map((item, i) => `ประเด็นที่ ${i + 1} · ${item.title}\n${item.prompt}`)
          .join("\n\n")
    },
    {
      layout: "qa",
      type: "qa",
      navLabel: "11 · Live Q&A",
      bg: hall,
      kb: "kb-c",
      orbs: ["rgba(245,158,11,0.26)", "rgba(56,189,248,0.24)", "rgba(139,92,246,0.22)"],
      kicker: "LIVE QUESTIONS FROM THE FLOOR · คำถามสดจากนักศึกษา",
      kickerSub: "สแกน QR เพื่อส่งคำถามสดขึ้นจอ · Clicker เลื่อนทีละคำถามจนครบ หรือคลิกเมาส์เพื่อไปข้อคิดทิ้งท้ายทันที",
      title: "“เรื่องไหนที่คุณอยากชวนวิทยากรคิดต่อจากสิ่งที่เพิ่งได้ฟัง?”",
      logline: "สแกน QR Code ด้านขวาเพื่อพิมพ์ส่งคำถามสดจากมือถือหรือไอแพด — คำถามจากฟลอร์จะปรากฏขึ้นบนจอนี้แบบเรียลไทม์",
      notes: "เปิดให้ผู้ฟังถามวิทยากรทุกท่านหรือเจาะจงผู้ตอบได้ คำถามจะแสดงบนจอแบบเรียลไทม์ โปรดงดชื่อผู้ป่วยและรายละเอียดที่ระบุตัวบุคคลได้\nhttps://smartwoo.github.io/racm303-2569-student/?qa=panel-6bb#panel-6bb-qa"
    },
    {
      topic: 4,
      navLabel: "12 · ข้อคิดทิ้งท้าย",
      bg: lamp,
      layout: "question",
      kicker: "ข้อคิดทิ้งท้าย",
      title: "จากประสบการณ์จริงของท่าน อยากฝากอะไรถึงนักศึกษาแพทย์ปี 3?",
      lines: ["จากประสบการณ์จริงของท่าน", "อยากฝากอะไรถึงนักศึกษาแพทย์ปี 3?"],
      follow: [
        "ก่อนก้าวออกไปดูแลผู้ป่วย ทำงานร่วมกับทีมและชุมชน และเป็นส่วนหนึ่งของระบบสุขภาพในโลกความจริง"
      ],
      notes: `ข้อคิดทิ้งท้าย · ${topics[3].title}\n\n${topics[3].prompt}`
    },
    {
      layout: "hss-objectives",
      navLabel: "13 · 5 วัตถุประสงค์ระบบ",
      bg: water,
      kicker: "สะท้อนคิดในแต่ละกลุ่ม (1/3)  ·  เชื่อมบทเรียนเวทีเสวนาสู่การสังเคราะห์ภาคสนาม (ฟอร์ม 3A)",
      boardBadge: "FIVE HSS OBJECTIVES · ฟอร์ม 3A",
      boardMeta: "สะท้อนคิดแยก 9 กลุ่มพื้นที่ภาคสนาม",
      title: "วัตถุประสงค์หมวดระบบสุขภาพทั้ง 5 ด้านที่เชื่อมโยงกันด้วยการคิดเชิงระบบ",
      subtitleHtml:
        "การนำเสนอหมวดระบบสุขภาพ (<code>ฟอร์ม 3A</code>) มุ่งใช้ <strong>การคิดเชิงระบบ (Systems Thinking)</strong> เชื่อมโยงทั้ง 5 วัตถุประสงค์ให้เห็นภาพรวมของพื้นที่จริงโดยไม่แยกส่วนรายข้อ",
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
          bodyHtml: "<strong>3.1</strong> ความหมายและองค์ประกอบของชุมชน · <strong>3.2</strong> บทบาททุนทางสังคม อสม. และองค์กรท้องถิ่นในการร่วมดูแลสุขภาพ"
        },
        {
          tone: "teal",
          head: "4 · การสร้างเสริมสุขภาพ (Health Promotion)",
          chip: "HS4 · COM-B",
          bodyHtml: "<strong>4.1</strong> แนวคิดการสร้างเสริมสุขภาพ · <strong>4.2</strong> กลยุทธ์ Ottawa Charter, HiAP และกรอบ <code>COM-B</code> · <strong>4.3</strong> การเชื่อมเข้ากับระบบบริการ"
        },
        {
          tone: "white",
          head: "5 · บทบาทแพทย์ในระบบสุขภาพ (Physician Roles in Health Systems)",
          chip: "Applying HSS",
          bodyHtml: "<strong>5.1</strong> บทบาทของแพทย์ในแต่ละระดับบริการ · <strong>5.2</strong> การประยุกต์สมรรถนะระบบสุขภาพร่วมกับทีมสหวิชาชีพและชุมชน"
        }
      ],
      notes:
        "สะท้อนคิดในแต่ละกลุ่ม (1/3) — ย้ำหัวใจสำคัญของการเรียนรู้หมวดระบบสุขภาพ ทั้ง 5 วัตถุประสงค์ออกแบบให้เชื่อมถึงกันผ่านการคิดเชิงระบบ (Systems Thinking) เพื่อให้แต่ละกลุ่มพื้นที่ภาคสนามมองเห็นความสัมพันธ์ของปัญหาและศักยภาพในพื้นที่จริงอย่างเป็นองค์รวมในการนำเสนอฟอร์ม 3A"
    },
    {
      layout: "rubric-matrix",
      navLabel: "14 · Rubric ระบบ (3A)",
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
      navLabel: "15 · Rubric ระบาด (4A)",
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
      layout: "closing", navLabel: "16 · ขอบคุณ", bg: art, kicker: "RACM 303   /   เวชศาสตร์ชุมชน 1",
      title: "ขอบคุณวิทยากรทั้งสี่ท่าน", logline: "และเครือข่าย “สุขภาวะข้างถนน”",
      notes: "ขอบคุณวิทยากร นักศึกษา และทีมงานทุกท่าน\nเนื้อหาและคำถามจาก Panelists Brief วันที่ 23 ธันวาคม 2569 เอกสารประวัติวิทยากร และกรณีศึกษา HS5 รายวิชา RACM 303 ภาพวาดพื้นหลังเป็นภาพประกอบจำลอง"
    }
  ];

  const slides = rawSlides.map((slide, i) => ({
    id: `equity-${i + 1}`,
    num: two(i + 1),
    type: slide.type || "equity",
    ...slide
  }));

  /* ---------- Add-on Runtime State (Multi-Deck PDF Presenter + Dual YouTube Clip Switcher) ---------- */
  const addonState = {
    clipIdx: 0,
    clipPlaying: false,
    activePdfKey: "anond",
    decks: {
      anond: { doc: null, loading: null, page: 1, total: PDF_DECKS.anond.total },
      anuk: { doc: null, loading: null, page: 1, total: PDF_DECKS.anuk.total }
    },
    inlineRenderTask: null,
    fsRenderTask: null,
    fsOpen: false,
    fsUsedNative: false
  };

  function getPdfCfg(key) {
    return PDF_DECKS[key] || PDF_DECKS.anond;
  }

  function getPdfDeckState(key) {
    return addonState.decks[key] || addonState.decks.anond;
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
    document.querySelectorAll(`[data-pe-pdf-key="${cfg.key}"][data-pe-pdf-page]`).forEach((btn) => {
      const p = Number(btn.getAttribute("data-pe-pdf-page"));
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
          try { addonState[taskKey].cancel(); } catch (_) {}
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
    const fsEl = document.getElementById("peAddonFsOverlay");
    if (!fsEl) return;
    const spkEl = fsEl.querySelector("#peFsSpkTitle");
    const dkEl = fsEl.querySelector("#peFsDeckTitle");
    const chapsEl = fsEl.querySelector("#peFsChaps");
    const dlEl = fsEl.querySelector("#peFsDlBtn");
    const fbEl = fsEl.querySelector("#peFsCoverFallback");
    const inpEl = fsEl.querySelector("#peFsPdfInput");
    const totEl = fsEl.querySelector("#peFsPdfTotal");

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
        `<button type="button" class="pe-fs-chap-btn" data-pe-pdf-key="${cfg.key}" data-pe-pdf-page="1">หน้าปก</button>` +
        cfg.chapters
          .map((c) => `<button type="button" class="pe-fs-chap-btn" data-pe-pdf-key="${cfg.key}" data-pe-pdf-page="${c.page}">${c.num} · ${c.label}</button>`)
          .join("");
    }
  }

  function syncPdfUi(key) {
    const cfg = getPdfCfg(key || addonState.activePdfKey);
    const st = getPdfDeckState(cfg.key);
    addonState.activePdfKey = cfg.key;
    st.page = Math.max(1, Math.min(st.total, st.page));

    const inlineLbl = document.getElementById("peInlinePdfPageLbl");
    if (inlineLbl && inlineLbl.dataset.pdfKey === cfg.key) {
      inlineLbl.textContent = `หน้า ${st.page} / ${st.total}`;
    }

    const fsInput = document.getElementById("peFsPdfInput");
    if (fsInput && document.activeElement !== fsInput) fsInput.value = String(st.page);
    const fsTotal = document.getElementById("peFsPdfTotal");
    if (fsTotal) fsTotal.textContent = `/ ${st.total}`;

    updateChapterActiveStates(cfg.key);

    const inlineCanvas = document.getElementById("peInlinePdfCanvas");
    if (inlineCanvas && inlineCanvas.dataset.pdfKey === cfg.key) {
      const fallbackImg = document.getElementById("peInlinePdfFallback");
      if (fallbackImg) fallbackImg.style.opacity = st.page === 1 && !inlineCanvas.parentElement?.classList.contains("is-pdf-ready") ? "1" : "0";
      renderPdfCanvas(cfg.key, inlineCanvas, "inlineRenderTask", inlineCanvas.parentElement?.clientWidth || 860);
    }

    if (addonState.fsOpen) {
      const fsCanvas = document.getElementById("peFsPdfCanvas");
      if (fsCanvas) {
        renderPdfCanvas(cfg.key, fsCanvas, "fsRenderTask", Math.min(window.innerWidth, window.innerHeight * (16 / 9)));
      }
    }
  }

  function ensureFsOverlay() {
    const modal = document.getElementById("panelDeckModal") || document.body;
    let fsEl = document.getElementById("peAddonFsOverlay");
    if (fsEl) return fsEl;

    fsEl = document.createElement("div");
    fsEl.id = "peAddonFsOverlay";
    fsEl.className = "pe-addon-fs-overlay";
    fsEl.hidden = true;
    fsEl.innerHTML = `
      <header class="pe-fs-topbar">
        <div class="pe-fs-title">
          <strong id="peFsSpkTitle"></strong>
          <span id="peFsDeckTitle"></span>
        </div>
        <div class="pe-fs-chaps" id="peFsChaps"></div>
        <div class="pe-fs-actions">
          <a class="pe-fs-btn is-dl" id="peFsDlBtn" data-bypass-pdf-preview="1" download>⬇ Download PDF</a>
          <button type="button" class="pe-fs-btn is-exit" data-pe-pdf-act="close-fs">✕ ออกเต็มจอ (Esc)</button>
        </div>
      </header>
      <div class="pe-fs-stage">
        <button type="button" class="pe-fs-arrow is-prev" data-pe-pdf-act="prev" aria-label="หน้าก่อนหน้า">‹</button>
        <div class="pe-fs-canvas-box">
          <img class="pe-pdf-cover-fallback" id="peFsCoverFallback" alt="ปกสไลด์วิทยากร" />
          <canvas id="peFsPdfCanvas"></canvas>
        </div>
        <button type="button" class="pe-fs-arrow is-next" data-pe-pdf-act="next" aria-label="หน้าถัดไป">›</button>
      </div>
      <footer class="pe-fs-footbar">
        <button type="button" class="pe-fs-btn" data-pe-pdf-act="prev">← ก่อนหน้า</button>
        <label class="pe-fs-page-box">
          <span>หน้า</span>
          <input id="peFsPdfInput" type="number" min="1" max="78" value="1" />
          <span id="peFsPdfTotal">/ 78</span>
        </label>
        <button type="button" class="pe-fs-btn" data-pe-pdf-act="next">ถัดไป →</button>
        <span class="pe-fs-hint">กด ← / → เพื่อเลื่อนหน้า · กด Esc เพื่อออกจากโหมดเต็มจอ</span>
      </footer>
    `;
    modal.appendChild(fsEl);

    fsEl.addEventListener("change", (ev) => {
      if (ev.target && ev.target.id === "peFsPdfInput") {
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
      fsEl.requestFullscreen()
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
    const fsEl = document.getElementById("peAddonFsOverlay");
    if (fsEl) fsEl.hidden = true;
    if (!fromFullscreenChange && addonState.fsUsedNative && document.fullscreenElement && document.exitFullscreen) {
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

  function buildYoutubeIframeHtml(clip) {
    const startParam = clip.start ? `&start=${clip.start}` : "";
    return `<iframe class="pe-yt-iframe" src="https://www.youtube.com/embed/${clip.id}?autoplay=1${startParam}&rel=0&modestbranding=1&playsinline=1&fs=1" title="${clip.title.replace(/"/g, "&quot;")}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  }

  function buildYoutubePosterHtml(clip) {
    return `
      <button type="button" class="pe-yt-poster-btn" data-pe-yt-play="${addonState.clipIdx}" aria-label="เล่นวิดีโอ ${clip.title.replace(/"/g, "&quot;")}">
        <img src="${clip.poster}" alt="${clip.title.replace(/"/g, "&quot;")}" loading="eager" />
        <span class="pe-yt-play-badge">
          <svg viewBox="0 0 68 48" aria-hidden="true"><path d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z" fill="#ff0000"/><path d="M45 24 27 14v20" fill="#fff"/></svg>
          <span>เล่นคลิปบน YouTube · กด ⛶ มุมขวาล่างเพื่อเต็มจอ</span>
        </span>
      </button>
    `;
  }

  function selectAnondClip(idx, autoPlay) {
    addonState.clipIdx = Math.max(0, Math.min(ANOND_CLIPS.length - 1, idx));
    addonState.clipPlaying = Boolean(autoPlay);
    const clip = ANOND_CLIPS[addonState.clipIdx];
    document.querySelectorAll("[data-pe-clip]").forEach((btn) => {
      const bIdx = Number(btn.getAttribute("data-pe-clip"));
      btn.classList.toggle("is-active", bIdx === addonState.clipIdx);
    });
    const stageBox = document.getElementById("peYtStageBox");
    if (stageBox) {
      stageBox.innerHTML = addonState.clipPlaying ? buildYoutubeIframeHtml(clip) : buildYoutubePosterHtml(clip);
    }
    const extLink = document.getElementById("peYtWatchExt");
    if (extLink) extLink.href = clip.watchUrl;
    const nowTitle = document.getElementById("peYtNowTitle");
    if (nowTitle) nowTitle.textContent = clip.title;
  }

  document.addEventListener("click", (ev) => {
    const clipBtn = ev.target.closest && ev.target.closest("[data-pe-clip]");
    if (clipBtn) {
      ev.preventDefault();
      selectAnondClip(Number(clipBtn.getAttribute("data-pe-clip")), true);
      return;
    }
    const playBtn = ev.target.closest && ev.target.closest("[data-pe-yt-play]");
    if (playBtn) {
      ev.preventDefault();
      selectAnondClip(addonState.clipIdx, true);
      return;
    }
    const pageBtn = ev.target.closest && ev.target.closest("[data-pe-pdf-page]");
    if (pageBtn) {
      ev.preventDefault();
      const key = pageBtn.getAttribute("data-pe-pdf-key") || addonState.activePdfKey;
      const st = getPdfDeckState(key);
      st.page = Number(pageBtn.getAttribute("data-pe-pdf-page")) || 1;
      syncPdfUi(key);
      return;
    }
    const pdfActEl = ev.target.closest && ev.target.closest("[data-pe-pdf-act]");
    if (pdfActEl) {
      const act = pdfActEl.getAttribute("data-pe-pdf-act");
      const key = pdfActEl.getAttribute("data-pe-pdf-key") || addonState.activePdfKey;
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
    if (ev.target && ev.target.id === "peFsPdfInput") {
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
    if (slide.layout !== "addon-video") {
      addonState.clipPlaying = false;
    }
    if (slide.layout === "addon-pdf" && slide.pdfKey) {
      addonState.activePdfKey = slide.pdfKey;
      syncPdfUi(slide.pdfKey);
    }
  }

  function renderCastStrip() {
    const spkChips = speakers.map((s) => `
      <button type="button" class="pe-cast-chip" data-psv-idx="${s.slideIdx}" title="คลิกเพื่อดูประวัติของ ${s.name}">
        <img class="pe-cast-avatar" src="${s.avatar}" alt="${s.name}" loading="eager" />
        <span class="pe-cast-meta">
          <span class="pe-cast-tag">วิทยากร · ดูประวัติ →</span>
          <span class="pe-cast-name">${s.name}</span>
          <span class="pe-cast-role">${s.shortOrg}</span>
        </span>
      </button>
    `).join("");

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

  function renderAddonVideoSlide(slide, esc) {
    const cur = ANOND_CLIPS[addonState.clipIdx] || ANOND_CLIPS[0];
    const cardsHtml = ANOND_CLIPS.map((c, idx) => `
      <button type="button" class="pe-clip-btn${idx === addonState.clipIdx ? " is-active" : ""}" data-pe-clip="${idx}">
        <img class="pe-clip-thumb" src="${c.poster}" alt="${esc(c.title)}" loading="eager" />
        <span class="pe-clip-info">
          <span class="pe-clip-badge">${esc(c.badge)}</span>
          <strong>${esc(c.title)}</strong>
          <small>${esc(c.desc)}</small>
        </span>
      </button>
    `).join("");

    return `
      <div class="pe-addon-grid is-video">
        <div class="pe-addon-left">
          ${renderTitleHtml(slide, esc)}
          <p class="pe-sublead">${esc(slide.logline)}</p>
          <div class="pe-clip-list">${cardsHtml}</div>
        </div>
        <div class="pe-addon-right">
          <div class="pe-yt-frame-wrap" id="peYtStageBox">
            ${addonState.clipPlaying ? buildYoutubeIframeHtml(cur) : buildYoutubePosterHtml(cur)}
          </div>
          <div class="pe-addon-bar">
            <span class="pe-addon-now" id="peYtNowTitle">${esc(cur.title)}</span>
            <a class="pe-addon-ext" id="peYtWatchExt" href="${esc(cur.watchUrl)}" target="_blank" rel="noopener">เปิดบน YouTube ↗</a>
          </div>
        </div>
      </div>
    `;
  }

  function renderAddonPdfSlide(slide, esc) {
    const cfg = getPdfCfg(slide.pdfKey);
    const st = getPdfDeckState(cfg.key);
    const chapPills = cfg.chapters.map((c) => `
      <button type="button" class="pe-pdf-chap-pill" data-pe-pdf-key="${cfg.key}" data-pe-pdf-page="${c.page}">
        <span>${c.num}</span>${esc(c.label)} <em>น.${c.page}</em>
      </button>
    `).join("");

    return `
      <div class="pe-addon-grid is-pdf">
        <div class="pe-addon-left">
          ${renderTitleHtml(slide, esc)}
          <p class="pe-sublead">${esc(slide.logline)}</p>
          <div class="pe-pdf-chap-grid">
            ${chapPills}
          </div>
          <div class="pe-addon-cta-row">
            <button type="button" class="pe-addon-cta is-fs" data-pe-pdf-key="${cfg.key}" data-pe-pdf-act="fullscreen">⛶ Full Screen เต็มจอ (Esc ออก)</button>
            <a class="pe-addon-cta is-dl" href="${cfg.href}" data-bypass-pdf-preview="1" download="${cfg.downloadName}">⬇ Download PDF (${cfg.total} หน้า)</a>
          </div>
        </div>
        <div class="pe-addon-right">
          <div class="pe-pdf-stage-wrap">
            <img class="pe-pdf-cover-fallback" id="peInlinePdfFallback" src="${cfg.cover}" alt="${esc(cfg.speakerTitle)}" loading="eager" />
            <canvas id="peInlinePdfCanvas" data-pdf-key="${cfg.key}"></canvas>
            <button type="button" class="pe-pdf-fs-corner" data-pe-pdf-key="${cfg.key}" data-pe-pdf-act="fullscreen" title="ขยายสไลด์เต็มจอ (กด Esc เพื่อออก)">⛶ Full Screen</button>
          </div>
          <div class="pe-addon-bar">
            <div class="pe-pdf-nav-group">
              <button type="button" class="pe-pdf-mini-btn" data-pe-pdf-key="${cfg.key}" data-pe-pdf-act="prev">← ก่อนหน้า</button>
              <span class="pe-pdf-page-lbl" id="peInlinePdfPageLbl" data-pdf-key="${cfg.key}">หน้า ${st.page} / ${st.total}</span>
              <button type="button" class="pe-pdf-mini-btn" data-pe-pdf-key="${cfg.key}" data-pe-pdf-act="next">ถัดไป →</button>
            </div>
            <a class="pe-addon-ext" href="${cfg.href}" data-bypass-pdf-preview="1" download="${cfg.downloadName}">⬇ Download PDF</a>
          </div>
        </div>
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

  function render(slide, {esc, buildQrSvg, qaUrl}) {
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
    const lead = text => `<p class="pe-lead">${esc(text)}</p>`;
    const body = () => {
      switch (slide.layout) {
        case "cover":
          return `<h2>${esc(titleLines[0])}<br><span>${esc(titleLines[1])}</span></h2>
            ${lead(team)}
            <p class="pe-en">Beyond Health System Silos: Redesigning Health Systems for Equity</p>
            ${renderCastStrip()}
            <div class="pe-meta">${sessionMeta}  ·  ${details} · เช็กชื่อ</div>`;
        case "speakers":
          return `${heading}
            ${slide.logline ? `<p class="pe-sublead">${esc(slide.logline)}</p>` : ""}
            <div class="pe-spk-grid">
              ${speakers.map((s, idx) => `
                <button type="button" class="pe-spk-card" data-psv-idx="${s.slideIdx}">
                  <div class="pe-spk-top">
                    <img class="pe-spk-avatar" src="${esc(s.avatar)}" alt="${esc(s.name)}" loading="eager" />
                    <div class="pe-spk-head">
                      <span class="pe-spk-pillar">มุมมองที่ ${two(idx + 1)} · ${esc(s.pillar)}</span>
                      <h3>${esc(s.name)}</h3>
                      <p class="pe-spk-role">${esc(s.role)}</p>
                    </div>
                  </div>
                  <p class="pe-spk-lens">${esc(s.lens)}</p>
                  <span class="pe-spk-jump">${s.addonLabel ? `<em class="pe-spk-addon-tag">${esc(s.addonLabel)}</em> · ` : ""}เส้นทางวิชาชีพ 5 สถานี →</span>
                </button>
              `).join("")}
            </div>
            <div class="pe-mod-bar">
              <img src="${esc(moderatorPhoto)}" alt="${esc(moderator)}" loading="eager" />
              <div>
                <span>ผู้ดำเนินการอภิปราย</span>
                <strong>${esc(moderator)}</strong>
                <small>${esc(moderatorRole)}</small>
              </div>
            </div>`;
        case "addon-video":
          return renderAddonVideoSlide(slide, esc);
        case "addon-pdf":
          return renderAddonPdfSlide(slide, esc);
        case "lenses":
        case "blocks":
          return `${heading}
            <dl class="pe-rows">${slide.rows.map(([label, example], i) =>
            `<div><dt><span>${two(i + 1)}</span>${esc(label)}</dt><dd>${esc(example)}</dd></div>`).join("")}</dl>
            ${slide.logline ? lead(slide.logline) : ""}`;
        case "map":
          return `${heading}<div class="pe-map">${topics.map((item, i) =>
            `<button type="button" data-psv-idx="${slides.findIndex(s => s.topic === i + 1)}"><span>${two(i + 1)}</span>${esc(item.label)}</button>`).join("")}</div>${lead(slide.logline)}`;
        case "question":
          return `<h2>${slide.lines.map(esc).join("<br>")}</h2>
            <div class="pe-follow">${slide.follow.map(text => `<p>${esc(text)}</p>`).join("")}</div>`;
        case "qa":
          return `<div class="pe-ask"><div>${heading}${lead(slide.logline)}
            <p>ถามทั้งวงหรือเจาะจงวิทยากรแต่ละท่านได้</p>
            <p>คำถามขึ้นจอแบบเรียลไทม์ (งดชื่อและข้อมูลระบุตัวผู้ป่วย)</p>
            <button type="button" data-psv-act="open-qa-composer">พิมพ์คำถามบนเครื่องนี้ →</button></div>
            <a href="${esc(qaUrl)}" target="_blank" rel="noopener" aria-label="เปิดหน้าส่งคำถาม">${buildQrSvg(qaUrl)}</a></div>`;
        case "reflection":
          return `${heading}<div class="pe-lines">${slide.lines.map(text => `<p>${esc(text)}</p>`).join("")}</div>${lead(slide.logline)}`;
        case "closing":
          return `${heading}${lead(slide.logline)}
            ${renderCastStrip()}
            <p class="pe-meta">คณะแพทยศาสตร์โรงพยาบาลรามาธิบดี · มหาวิทยาลัยมหิดล</p>`;
      }
    };
    return `<section class="pe-slide pe-${slide.layout}"><div class="pe-eyebrow">${esc(slide.kicker)}</div>${body()}</section>`;
  }

  function resetAddonsForExport() {
    addonState.clipIdx = 0;
    addonState.clipPlaying = false;
    addonState.decks.anond.page = 1;
    addonState.decks.anuk.page = 1;
    closePdfFullscreen(false);
  }

  window.RACM_EQUITY_PANEL = {
    id: "w5-d3-panel-homeless", code: "PANEL-6BB", hashSlug: "panel-6bb", qaSlug: "panel-6bb-qa",
    sessionLimitMin: 180, sessionMeta, shortTitle: "สุขภาวะข้างถนน (23 ธ.ค. 69)", seriesTag: "RACM 303 · HEALTH EQUITY",
    title: `${enTitle} — ${title} ${team}`, moderator, slides, render,
    handleKeydown, onSlideChange, resetAddonsForExport,
    pdfDecks: PDF_DECKS,
    qaTargets: ["วิทยากรทุกท่าน", "นพ.อานนท์", "อ.อนรรฆ", "รศ. ภญ. ดร.ยุพดี", "คุณเกตุแก้ว"],
    pdfHref: `exports/pdf/RACM303_2569_Panel_Health_Equity.pdf?v=${IMG_VER}`,
    pptxHref: `exports/pptx/RACM303_2569_Panel_Health_Equity.pptx?v=${IMG_VER}`
  };
})();
