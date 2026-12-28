import { layout } from "../layout.js";

export const VENUE_TYPES = [
  "کافه",
  "سینما",
  "سالن اجتماعات",
  "سالن اجرای موسیقی",
  "گالری",
  "فضای باز",
  "روف‌گاردن",
  "فضای خصوصی",
];

export function defaultCategories() {
  return [
    {
      id: "screening",
      name: "اکران و نمایش",
      icon: "🎬",
      subs: [
        "اکران در سینما",
        "اکران در کافه",
        "اکران در سالن",
        "اکران در فضای باز",
        "اکران خصوصی",
      ],
    },
    {
      id: "music",
      name: "موسیقی و اجرای زنده",
      icon: "🎵",
      subs: ["کنسرت", "اجرای آکوستیک", "شب جَز و بلوز", "موسیقی سنتی", "دی‌جی ست"],
    },
    {
      id: "theater",
      name: "تئاتر و استندآپ",
      icon: "🎭",
      subs: ["تئاتر صحنه‌ای", "تئاتر تعاملی", "استندآپ کمدی", "نمایش‌نامه‌خوانی"],
    },
    {
      id: "social",
      name: "دورهمی و تجربه‌های اجتماعی",
      icon: "☕",
      subs: ["مافیا و بردگیم", "دورهمی کافه‌ای", "شب شعر و کتاب", "نتورکینگ"],
    },
    {
      id: "workshop",
      name: "کارگاه و آموزش",
      icon: "🎨",
      subs: ["کارگاه هنری", "عکاسی و فیلم‌سازی", "موسیقی و آواز", "مهارت‌های فردی"],
    },
    {
      id: "art",
      name: "هنر و فرهنگ",
      icon: "🖼️",
      subs: ["نمایشگاه گالری", "پرفورمنس", "نشست تخصصی", "نقد کتاب و فیلم"],
    },
    {
      id: "special",
      name: "رویدادهای ویژه",
      icon: "✨",
      subs: ["جشنواره", "افتتاحیه", "رویداد فصلی", "اکران اختصاصی"],
    },
  ];
}

export function defaultSettings() {
  return {
    siteTitle: "جایگاه",
    heroTitle: "این بار کجا می‌نشینی؟",
    heroSub: "کشف و رزرو رویدادها، اکران‌ها، اجراهای زنده و تجربه‌های شهری از برگزارکنندگان و مکان‌های منتخب.",
    holdMinutes: 15,
    commission: {
      mode: "percent",
      percent: 5,
      fixed: 0,
      byCategory: {},
      byOrganizer: {},
    },
    superPass: "superadmin1234",
  };
}

export function calcCommission(subtotal, event, settings) {
  const comm = settings?.commission || {};
  const orgRule = comm.byOrganizer?.[event.organizerId];
  const catRule = comm.byCategory?.[event.categoryId];
  const rule = orgRule || catRule || comm;
  const mode = rule.mode || "percent";
  const percent = Number(rule.percent ?? comm.percent ?? 5);
  const fixed = Number(rule.fixed ?? comm.fixed ?? 0);
  let fee = 0;
  if (mode === "fixed") fee = fixed;
  else if (mode === "both") fee = Math.round((subtotal * percent) / 100) + fixed;
  else fee = Math.round((subtotal * percent) / 100);
  fee = Math.max(0, Math.min(subtotal, fee));
  return {
    feeRule: { mode, percent, fixed },
    platformFee: fee,
    organizerNet: Math.max(0, subtotal - fee),
  };
}

export function seedAccounts(hashFn) {
  const hash = hashFn || ((p) => p);
  const now = Date.now();
  return [
    {
      id: "org1",
      name: "گروه فرهنگی جایگاه",
      username: "host",
      phone: "09120000000",
      passwordHash: hash("1234"),
      roles: ["organizer", "venueOwner"],
      active: true,
      approved: true,
      featured: true,
      city: "تهران",
      bio: "برگزارکننده کنسرت‌ها، تئاترها و نشست‌های تخصصی فرهنگی در سالن‌های منتخب تهران.",
      avatar: "",
      cover: "",
      socials: { instagram: "@jaygah_events", telegram: "@jaygah_ir", website: "" },
      createdAt: now,
    },
    {
      id: "acc-cafe",
      name: "کافه سینما هنر",
      username: "cafe_honar",
      phone: "09121110001",
      passwordHash: hash("1234"),
      roles: ["organizer", "venueOwner"],
      active: true,
      approved: true,
      featured: true,
      city: "تهران",
      bio: "کافه دنج و تخصصی اکران فیلم‌های کلاسیک و دورهمی‌های شبانه در محدوده انقلاب.",
      avatar: "",
      cover: "",
      socials: { instagram: "@cafe_honar", telegram: "", website: "" },
      createdAt: now,
    },
    {
      id: "acc-bam",
      name: "مجموعه روف‌گاردن بام",
      username: "bam_venue",
      phone: "09121110002",
      passwordHash: hash("1234"),
      roles: ["venueOwner"],
      active: true,
      approved: true,
      featured: false,
      city: "تهران",
      bio: "فضای روباز و روف‌گاردن مجهز به ویدئوپروجکشن و سیستم صوتی حرفه‌ای برای میزبانی رویدادهای شما.",
      avatar: "",
      cover: "",
      socials: { instagram: "@bam_rooftop", telegram: "", website: "" },
      createdAt: now,
    },
    {
      id: "acc-indie",
      name: "سینمای مستقل",
      username: "indie_film",
      phone: "09121110003",
      passwordHash: hash("1234"),
      roles: ["organizer"],
      active: true,
      approved: true,
      featured: true,
      city: "تهران",
      bio: "پیج و کلکتیو مستقل اکران فیلم‌های هنری، مستند و نشست‌های نقد و بررسی.",
      avatar: "",
      cover: "",
      socials: { instagram: "@indie_cinema_ir", telegram: "@indie_cinema", website: "" },
      createdAt: now,
    },
    {
      id: "acc-cinema",
      name: "پردیس سینما آزادی",
      username: "cinema_azadi",
      phone: "09121110004",
      passwordHash: hash("1234"),
      roles: ["venueOwner"],
      active: true,
      approved: true,
      featured: false,
      city: "تهران",
      bio: "مالک و مدیر سالن‌های نمایش و اکران در سینما آزادی.",
      avatar: "",
      cover: "",
      socials: { instagram: "@azadi_cinema", telegram: "", website: "" },
      createdAt: now,
    },
  ];
}

export function seedVenues() {
  return [
    {
      id: "venue-vahdat",
      ownerId: "org1",
      name: "تالار وحدت",
      type: "سالن اجرای موسیقی",
      city: "تهران",
      area: "خیابان حافظ",
      address: "تهران، خیابان حافظ، خیابان شهریار، تالار وحدت",
      coords: "35.6997, 51.3767",
      cover: "",
      gallery: [],
      amenities: ["سیستم صوتی حرفه‌ای", "پارکینگ", "تهویه مطبوع", "جایگاه VIP"],
      capacity: 72,
      defaultMap: layout("row", 6, 12, { vipRows: 1 }),
      desc: "یکی از باسابقه‌ترین سالن‌های اجرای موسیقی و تئاتر با آکوستیک استاندارد.",
      approved: true,
      featured: true,
    },
    {
      id: "venue-honarmandan",
      ownerId: "org1",
      name: "خانه هنرمندان ایران",
      type: "سالن اجتماعات",
      city: "تهران",
      area: "پارک هنرمندان",
      address: "تهران، خیابان طالقانی، خیابان موسوی، باغ هنر",
      coords: "35.7069, 51.4163",
      cover: "",
      gallery: [],
      amenities: ["گالری", "کافه", "دسترسی مترو", "نورپردازی صحنه"],
      capacity: 72,
      defaultMap: layout("row", 6, 12),
      desc: "فضای فرهنگی چندمنظوره برای نمایش، تئاتر و نشست‌های هنری.",
      approved: true,
      featured: false,
    },
    {
      id: "venue-niavaran",
      ownerId: "org1",
      name: "فرهنگسرای نیاوران",
      type: "سالن اجتماعات",
      city: "تهران",
      area: "نیاوران",
      address: "تهران، انتهای خیابان پاسداران، روبه‌روی پارک نیاوران",
      coords: "35.8147, 51.4694",
      cover: "",
      gallery: [],
      amenities: ["میز گرد گروهی", "پذیرایی", "پارکینگ", "ویدئوپروجکشن"],
      capacity: 48,
      defaultMap: layout("round", 6, 8),
      desc: "مناسب کارگاه‌ها، نشست‌های طراحی و رویدادهای میزگردی.",
      approved: true,
      featured: false,
    },
    {
      id: "venue-cafe-honar",
      ownerId: "acc-cafe",
      name: "کافه سینما هنر",
      type: "کافه",
      city: "تهران",
      area: "انقلاب",
      address: "تهران، خیابان انقلاب، نرسیده به ولیعصر، کوچه هنر، پلاک ۱۴",
      coords: "35.7014, 51.4012",
      cover: "",
      gallery: [],
      amenities: ["منوی کافه", "پروجکشن 4K", "میز گروهی", "وای‌فای"],
      capacity: 36,
      defaultMap: layout("rect", 6, 6, { rowPattern: "4, 2" }),
      desc: "کافه‌ای دنج برای اکران فیلم، دورهمی و بازی‌های گروهی با میزهای مستطیلی و گرد.",
      approved: true,
      featured: true,
    },
    {
      id: "venue-bam",
      ownerId: "acc-bam",
      name: "روف‌گاردن بام طهران",
      type: "روف‌گاردن",
      city: "تهران",
      area: "ونک",
      address: "تهران، میدان ونک، خیابان ملاصدرا، پلاک ۴۲، طبقه ۵",
      coords: "35.7575, 51.4050",
      cover: "",
      gallery: [],
      amenities: ["فضای باز", "سیستم صوتی", "هیتر فضای باز", "پذیرایی"],
      capacity: 60,
      defaultMap: layout("general", 1, 60, { generalCapacity: 60, generalPrice: 350000 }),
      desc: "روف‌گاردن مجهز در مرکز شهر که صرفاً میزبان رویدادهای برگزارکنندگان مستقل است.",
      approved: true,
      featured: true,
    },
    {
      id: "venue-azadi",
      ownerId: "acc-cinema",
      name: "سالن اصلی سینما آزادی",
      type: "سینما",
      city: "تهران",
      area: "بهشتی",
      address: "تهران، تقاطع خیابان بهشتی و خالد اسلامبولی",
      coords: "35.7290, 51.4150",
      cover: "",
      gallery: [],
      amenities: ["پرده سینما DCP", "صدای دالبی", "صندلی VIP", "آسانسور"],
      capacity: 72,
      defaultMap: layout("row", 6, 12, { vipRows: 2 }),
      desc: "سالن سینمای مدرن قابل رزرو برای اکران‌های اختصاصی و نشست‌های نقد فیلم.",
      approved: true,
      featured: true,
    },
  ];
}

export function seedVenueRequests() {
  return [
    {
      id: "vreq-1",
      venueId: "venue-azadi",
      organizerId: "acc-indie",
      message: "درخواست اکران ماهانه فیلم‌های مستقل و نشست نقد با حضور کارگردان",
      status: "approved",
      createdAt: Date.now() - 86400000,
    },
    {
      id: "vreq-2",
      venueId: "venue-bam",
      organizerId: "acc-indie",
      message: "اکران فضای باز آخر هفته",
      status: "approved",
      createdAt: Date.now() - 43200000,
    },
    {
      id: "vreq-3",
      venueId: "venue-azadi",
      organizerId: "org1",
      message: "همکاری برای اکران ویژه موسیقی فیلم",
      status: "approved",
      createdAt: Date.now() - 36000000,
    },
    {
      id: "vreq-4",
      venueId: "venue-bam",
      organizerId: "org1",
      message: "درخواست برگزاری اجرای آکوستیک غروب جمعه",
      status: "pending",
      createdAt: Date.now() - 3600000,
    },
  ];
}

export function seedEvents(today) {
  const dayPlus = (n) =>
    new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10);
  const jazzMap = layout("row", 6, 12, { vipRows: 1 });
  const shadowMap = layout("row", 6, 12);
  for (const s of shadowMap.seats) s.price -= 150000;
  const designMap = layout("round", 6, 8);
  for (const s of designMap.seats) s.price -= 250000;
  const cafeMap = layout("rect", 6, 6, { rowPattern: "4, 2" });
  for (const s of cafeMap.seats) s.price = s.g < 4 ? 450000 : 350000;
  const cinemaMap = layout("row", 6, 12, { vipRows: 2 });
  for (const s of cinemaMap.seats) s.price = s.vip ? 650000 : 400000;
  const bamMap = layout("general", 1, 60, { generalCapacity: 60, generalPrice: 380000 });

  return [
    {
      id: "show0",
      organizerId: "org1",
      venueId: "venue-vahdat",
      title: "شب جَز تهران",
      categoryId: "music",
      subcategory: "شب جَز و بلوز",
      cover: "",
      desc: "اجرای زنده آنسامبل جَز تهران با رپرتوار کلاسیک و قطعات مدرن.",
      rules: "لطفاً ۲۰ دقیقه پیش از شروع در سالن حضور داشته باشید.",
      days: [dayPlus(5), dayPlus(6), dayPlus(7)],
      time: "20:00",
      seatMode: "mapped",
      generalCapacity: 0,
      generalPrice: 0,
      map: jazzMap,
      hidePlace: false,
      card: "6037991122334455",
      holder: "گروه فرهنگی جایگاه",
      paused: false,
      featured: true,
      status: "active",
      rev: 1,
    },
    {
      id: "show1",
      organizerId: "org1",
      venueId: "venue-honarmandan",
      title: "نمایش سایه‌ها",
      categoryId: "theater",
      subcategory: "تئاتر صحنه‌ای",
      cover: "",
      desc: "نمایش معاصر به کارگردانی گروه تئاتر سایه با طراحی نور تعاملی.",
      rules: "ورود پس از شروع نمایش امکان‌پذیر نیست.",
      days: [dayPlus(10)],
      time: "19:30",
      seatMode: "mapped",
      generalCapacity: 0,
      generalPrice: 0,
      map: shadowMap,
      hidePlace: false,
      card: "6037991122334455",
      holder: "گروه فرهنگی جایگاه",
      paused: false,
      featured: false,
      status: "active",
      rev: 1,
    },
    {
      id: "show2",
      organizerId: "org1",
      venueId: "venue-niavaran",
      title: "نشست طراحی معاصر",
      categoryId: "art",
      subcategory: "نشست تخصصی",
      cover: "",
      desc: "میزگرد تخصصی طراحی تجربه و معماری فضاهای شهری با پذیرایی.",
      rules: "حضور با کد پیگیری و بلیت دیجیتال الزامی است.",
      days: [dayPlus(15)],
      time: "18:00",
      seatMode: "mapped",
      generalCapacity: 0,
      generalPrice: 0,
      map: designMap,
      hidePlace: false,
      card: "6037991122334455",
      holder: "گروه فرهنگی جایگاه",
      paused: false,
      featured: false,
      status: "active",
      rev: 1,
    },
    {
      id: "show-cafe-mon",
      organizerId: "acc-cafe",
      venueId: "venue-cafe-honar",
      title: "اکران دوشنبه شب: طعم گیلاس",
      categoryId: "screening",
      subcategory: "اکران در کافه",
      cover: "",
      desc: "اکران نسخه مرمت‌شده 4K به همراه یک نوشیدنی گرم و گپ‌وگفت پس از فیلم.",
      rules: "هر بلیت شامل یک صندلی دور میز و یک نوشیدنی انتخابی است.",
      days: [dayPlus(2), dayPlus(9)],
      time: "20:30",
      seatMode: "mapped",
      generalCapacity: 0,
      generalPrice: 0,
      map: cafeMap,
      hidePlace: false,
      card: "6219861012345678",
      holder: "کافه سینما هنر",
      paused: false,
      featured: true,
      status: "active",
      rev: 1,
    },
    {
      id: "show-indie-azadi",
      organizerId: "acc-indie",
      venueId: "venue-azadi",
      title: "اکران و نقد سینمای مستقل",
      categoryId: "screening",
      subcategory: "اکران در سینما",
      cover: "",
      desc: "نمایش فیلم برگزیده جشنواره به همراه جلسه پرسش و پاسخ با منتقدان.",
      rules: "ضبط تصویر و صدا در سالن ممنوع است.",
      days: [dayPlus(3), dayPlus(4)],
      time: "21:00",
      seatMode: "mapped",
      generalCapacity: 0,
      generalPrice: 0,
      map: cinemaMap,
      hidePlace: false,
      card: "5022291088776655",
      holder: "کانون سینمای مستقل",
      paused: false,
      featured: true,
      status: "active",
      rev: 1,
    },
    {
      id: "show-bam-social",
      organizerId: "acc-indie",
      venueId: "venue-bam",
      title: "شب فیلم و دورهمی روی روف‌گاردن",
      categoryId: "social",
      subcategory: "دورهمی کافه‌ای",
      cover: "",
      desc: "اکران فیلم کوتاه در فضای باز و دورهمی صمیمی بدون صندلی شماره‌گذاری‌شده.",
      rules: "آدرس دقیق پس از تأیید واریز روی بلیت نمایش داده می‌شود.",
      days: [dayPlus(1), dayPlus(4)],
      time: "19:30",
      seatMode: "general",
      generalCapacity: 60,
      generalPrice: 380000,
      map: bamMap,
      hidePlace: true,
      card: "5022291088776655",
      holder: "کانون سینمای مستقل",
      paused: false,
      featured: true,
      status: "active",
      rev: 1,
    },
  ];
}

export const LEGACY_CAT_MAP = {
  موسیقی: "music",
  تئاتر: "theater",
  نشست: "art",
  سایر: "special",
  فیلم: "screening",
};

export function normalizeState(raw, today, hashFn) {
  const s = raw || {};
  const defSet = defaultSettings();
  const rawSet = s.settings || {};
  const settings = {
    ...defSet,
    ...rawSet,
    commission: {
      ...defSet.commission,
      ...(rawSet.commission || {}),
      percent: rawSet.feePercent ?? rawSet.commission?.percent ?? defSet.commission.percent,
      byCategory: rawSet.commission?.byCategory || {},
      byOrganizer: rawSet.commission?.byOrganizer || {},
    },
  };

  const categories =
    Array.isArray(s.categories) && s.categories.length
      ? s.categories
      : defaultCategories();

  let accounts = Array.isArray(s.accounts) && s.accounts.length ? s.accounts : null;
  if (!accounts) {
    if (Array.isArray(s.organizers) && s.organizers.length) {
      accounts = s.organizers.map((u) => ({
        id: u.id,
        name: u.name,
        username: u.username,
        phone: u.phone,
        passwordHash: u.passwordHash || (hashFn ? hashFn(u.password || "1234") : u.password || "1234"),
        roles: u.roles || (u.id === "org1" ? ["organizer", "venueOwner"] : ["organizer"]),
        active: u.active !== false,
        approved: u.approved !== false,
        featured: Boolean(u.featured),
        city: u.city || "تهران",
        bio: u.bio || "",
        avatar: u.avatar || "",
        cover: u.cover || "",
        socials: u.socials || { instagram: "", telegram: "", website: "" },
        createdAt: u.createdAt || Date.now(),
      }));
    } else {
      accounts = seedAccounts(hashFn);
    }
  }

  let venues = Array.isArray(s.venues) && s.venues.length ? s.venues : seedVenues();
  const venueRequests = Array.isArray(s.venueRequests)
    ? s.venueRequests
    : seedVenueRequests();

  const rawEvents = Array.isArray(s.events) ? s.events : seedEvents(today);
  const events = rawEvents.map((e) => {
    const organizerId = e.organizerId || e.owner || "org1";
    let venueId = e.venueId;
    if (!venueId) {
      const legacyPlace = String(e.place || "").trim();
      const matched = venues.find((v) => v.name === legacyPlace);
      if (matched) venueId = matched.id;
      else if (legacyPlace) {
        venueId = "venue-" + e.id;
        venues.push({
          id: venueId,
          ownerId: organizerId,
          name: legacyPlace,
          type: "سالن اجتماعات",
          city: "تهران",
          area: e.area || "",
          address: legacyPlace,
          coords: "",
          cover: "",
          gallery: [],
          amenities: [],
          capacity: e.map?.seats?.length || e.generalCapacity || 50,
          defaultMap: e.map || layout("row", 4, 8),
          desc: "",
          approved: true,
          featured: false,
        });
      } else {
        venueId = venues[0]?.id || "venue-vahdat";
      }
    }
    const catId = e.categoryId || LEGACY_CAT_MAP[e.category] || "special";
    const seatMode = e.seatMode || (e.map?.type === "general" ? "general" : "mapped");
    return {
      id: e.id,
      organizerId,
      venueId,
      title: e.title || "",
      categoryId: catId,
      subcategory: e.subcategory || "",
      cover: e.cover || "",
      desc: e.desc || "",
      rules: e.rules || "",
      days: Array.isArray(e.days) ? e.days : [],
      time: e.time || "20:00",
      seatMode,
      generalCapacity: Number(e.generalCapacity ?? e.map?.generalCapacity ?? 0),
      generalPrice: Number(e.generalPrice ?? e.map?.generalPrice ?? 0),
      map: e.map || layout("row", 4, 8),
      hidePlace: Boolean(e.hidePlace),
      presenter: e.presenter || "",
      logo: e.logo || "",
      card: e.card || "",
      holder: e.holder || "",
      paused: Boolean(e.paused),
      featured: Boolean(e.featured),
      status: e.status || "active",
      rev: e.rev || 1,
    };
  });

  const orders = (Array.isArray(s.orders) ? s.orders : []).map((o) => ({
    qty: o.qty ?? (o.seats ? JSON.parse(o.seats).length : 1),
    seats: o.seats || "[]",
    platformFee: o.platformFee ?? 0,
    organizerNet: o.organizerNet ?? o.total ?? 0,
    feeRule: o.feeRule || { mode: "percent", percent: settings.commission.percent, fixed: 0 },
    ticketToken: o.ticketToken || "",
    checkedInAt: o.checkedInAt || null,
    reason: o.reason || "",
    ...o,
  }));

  const reports = Array.isArray(s.reports) ? s.reports : [];
  const accountId = s.accountId || s.organizerId || (s.admin ? "org1" : null);

  return {
    settings,
    categories,
    accounts,
    venues,
    venueRequests,
    events,
    orders,
    reports,
    accountId,
    superAdmin: Boolean(s.superAdmin),
    mineIds: Array.isArray(s.mineIds) ? s.mineIds : orders.map((o) => o.id),
  };
}

export function buildEventViews(list, state, viewerAccountId, isSuperAdmin) {
  const { accounts, venues, categories, orders } = state;
  return list.map((ev) => {
    const org = accounts.find((a) => a.id === ev.organizerId);
    const venue = venues.find((v) => v.id === ev.venueId);
    const cat = categories.find((c) => c.id === ev.categoryId);
    const canSeePlace =
      isSuperAdmin ||
      (viewerAccountId &&
        (ev.organizerId === viewerAccountId || venue?.ownerId === viewerAccountId));

    const area = venue?.area || "";
    const exactAddr = venue?.address || venue?.name || "";
    const displayPlace =
      ev.hidePlace && !canSeePlace
        ? (area ? area + " · " : "") + "آدرس دقیق پس از تأیید"
        : exactAddr;

    const busy = {};
    const takenCount = {};
    for (const d of ev.days) {
      const dayOrders = orders.filter(
        (o) => o.event === ev.id && o.day === d && o.state !== "rejected",
      );
      busy[d] = dayOrders.flatMap((o) => JSON.parse(o.seats || "[]"));
      takenCount[d] = dayOrders.reduce(
        (sum, o) => sum + (Number(o.qty) || JSON.parse(o.seats || "[]").length),
        0,
      );
    }

    const dayCap =
      ev.seatMode === "general"
        ? Number(ev.generalCapacity) || 0
        : ev.map?.seats?.length || 0;
    const minRemaining = ev.days.length
      ? Math.max(
          0,
          Math.min(...ev.days.map((d) => dayCap - (takenCount[d] || 0))),
        )
      : dayCap;
    const maxRemaining = ev.days.length
      ? Math.max(
          0,
          Math.max(...ev.days.map((d) => dayCap - (takenCount[d] || 0))),
        )
      : dayCap;

    return {
      ...ev,
      owner: ev.organizerId,
      category: cat?.name || "سایر",
      place: displayPlace,
      area,
      city: venue?.city || org?.city || "تهران",
      venueName: venue?.name || "",
      venueType: venue?.type || "سالن اجتماعات",
      coords: ev.hidePlace && !canSeePlace ? "" : venue?.coords || "",
      ownerName: org?.name || "برگزارکننده",
      presenter: ev.presenter || org?.name || "",
      logo: ev.logo || org?.avatar || "",
      busy,
      takenCount,
      dayCapacity: dayCap,
      minRemaining,
      maxRemaining,
      locked: orders.some((o) => o.event === ev.id),
    };
  });
}
