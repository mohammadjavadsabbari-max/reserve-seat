import {
  S,
  badge,
  bdi,
  button,
  coverHtml,
  date,
  esc,
  eventMinPrice,
  fa,
  ico,
  link,
  main,
  metaList,
  money,
  openDay,
  row,
  socialHref,
  timeRange,
} from "./core.js";
import { mapView } from "./map.js";

function profileEventCard(e, isPast = false) {
  const ds = isPast
    ? e.days
    : e.days.filter((d) => openDay(e, d));
  const minP = eventMinPrice(e);
  return link(
    coverHtml(e.cover, e.categoryId, e.title) +
      '<div class="pad">' +
      '<div class="flex wrap" style="gap:6px">' +
      badge(e.category, "hot") +
      (e.subcategory ? badge(e.subcategory) : "") +
      (isPast ? badge("برگزار شده") : "") +
      "</div>" +
      "<h3>" +
      esc(e.title) +
      "</h3>" +
      metaList([
        ico("calendar") + "<span>" + (ds[0] ? date(ds[0]) : "تاریخ گذشته") + "</span>",
        ico("clock") + "<span>" + timeRange(e) + "</span>",
        ico("pin") +
          "<span>" +
          esc(e.isHiddenLocation ? (e.area || e.place) + " (تقریبی)" : e.venueName || e.place) +
          "</span>",
      ]) +
      '<div class="card-stub">' +
      "<b>از " +
      money(minP) +
      " تومان</b>" +
      "<small>" +
      (isPast ? "مشاهده آرشیو" : "باقیمانده: " + fa(e.maxRemaining)) +
      "</small>" +
      "</div></div>",
    "event/" + e.id,
    "card",
  );
}

export function organizerProfileView(orgId) {
  const org = S.data.publicOrganizers.find((o) => o.id === orgId);
  if (!org) {
    main.innerHTML = '<div class="panel">برگزارکننده یا کافه یافت نشد.</div>';
    return;
  }
  const allEv = S.data.events.filter((e) => e.organizerId === org.id);
  const activeEv = allEv.filter((e) => !e.paused && e.days.some((d) => openDay(e, d)));
  const pastEv = allEv.filter((e) => e.days.every((d) => !openDay(e, d)));
  const usedVenueIds = [...new Set(allEv.map((e) => e.venueId))];
  const usedVenues = S.data.venues.filter((v) => usedVenueIds.includes(v.id));

  const igUrl = socialHref("instagram", org.socials?.instagram);
  const tgUrl = socialHref("telegram", org.socials?.telegram);
  const heroBg = org.brandColor
    ? "background:linear-gradient(135deg," + esc(org.brandColor) + ",#141518)"
    : "";

  const shownList = S.profileTab === "past" ? pastEv : activeEv;

  main.innerHTML =
    '<section class="hero" style="' +
    heroBg +
    '">' +
    (org.cover ? coverHtml(org.cover, "music", org.name, true) : "") +
    '<div class="presenter" style="gap:16px;margin-bottom:12px">' +
    (org.avatar
      ? '<img src="' +
        esc(org.avatar) +
        '" alt="' +
        esc(org.name) +
        '" style="width:72px;height:72px;border-radius:16px">'
      : "") +
    "<div><h1>" +
    esc(org.name) +
    "</h1>" +
    metaList([
      ico("pin") + "<span>" + esc(org.area ? org.city + "، " + org.area : org.city || "تهران") + "</span>",
      ico("calendar") + "<span>" + fa(activeEv.length) + " برنامه پیش رو</span>",
      ico("ticket") + "<span>" + fa(pastEv.length) + " اجرای برگزار شده</span>",
    ]) +
    "</div></div>" +
    (org.bio ? "<p>" + esc(org.bio) + "</p>" : "") +
    '<div class="flex wrap" style="margin-top:18px">' +
    (igUrl
      ? '<a class="btn" href="' +
        esc(igUrl) +
        '" target="_blank" rel="noopener">' +
        ico("insta") +
        "اینستاگرام</a>"
      : "") +
    (tgUrl
      ? '<a class="chip" href="' +
        esc(tgUrl) +
        '" target="_blank" rel="noopener">' +
        ico("tg") +
        "تلگرام</a>"
      : "") +
    button(ico("copy") + "کپی لینک صفحه", "copyProfileLink", "chip") +
    "</div></section>" +
    '<div class="grid top">' +
    '<div class="stack">' +
    '<div class="tabs">' +
    button(
      "برنامه‌های پیش رو (" + fa(activeEv.length) + ")",
      "profileTab:upcoming",
      "chip " + (S.profileTab === "upcoming" ? "on" : ""),
    ) +
    button(
      "رویدادهای برگزار شده (" + fa(pastEv.length) + ")",
      "profileTab:past",
      "chip " + (S.profileTab === "past" ? "on" : ""),
    ) +
    "</div>" +
    (shownList.length
      ? '<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(245px,1fr))">' +
        shownList.map((ev) => profileEventCard(ev, S.profileTab === "past")).join("") +
        "</div>"
      : '<div class="panel muted">' +
        (S.profileTab === "past"
          ? "هنوز رویداد گذشته‌ای ثبت نشده است."
          : "در حال حاضر برنامه پیش رویی ثبت نشده است.") +
        "</div>") +
    "</div>" +
    '<aside class="panel stack sticky">' +
    "<h2>اطلاعات تماس و لینک‌ها</h2>" +
    "<div class=soft>تلفن تماس: " +
    bdi(org.phone) +
    "</div>" +
    (org.socials?.instagram
      ? "<div class=soft>اینستاگرام: " + bdi(org.socials.instagram) + "</div>"
      : "") +
    (org.socials?.telegram
      ? "<div class=soft>تلگرام: " + bdi(org.socials.telegram) + "</div>"
      : "") +
    (org.socials?.website
      ? "<div class=soft>وب‌سایت: " + bdi(org.socials.website) + "</div>"
      : "") +
    "<hr><h3>مکان‌های اجرا</h3>" +
    (usedVenues.length
      ? usedVenues
          .map((v) =>
            link(esc(v.name) + " (" + esc(v.type) + ")", "venue/" + v.id, "chip"),
          )
          .join("")
      : "<small class=muted>مکانی ثبت نشده است.</small>") +
    "<hr>" +
    button("گزارش تخلف یا شکایت", "openReport:organizer:" + org.id, "link") +
    "</aside></div>";
}

export function venueProfileView(venueId) {
  const v = S.data.venues.find((x) => x.id === venueId);
  if (!v) {
    main.innerHTML = '<div class="panel">مکان مورد نظر یافت نشد.</div>';
    return;
  }
  const venueEvents = S.data.events.filter((e) => e.venueId === v.id);
  const upcoming = venueEvents.filter(
    (e) => !e.paused && e.days.some((d) => openDay(e, d)),
  );
  const past = venueEvents.filter((e) => e.days.every((d) => !openDay(e, d)));
  const isMyOrg = S.data.account?.roles?.includes("organizer");
  const isOwner = S.data.account?.id === v.ownerId;
  const req = S.data.venueRequests?.find(
    (r) => r.venueId === v.id && r.organizerId === S.data.account?.id,
  );
  const hostAcc = S.data.publicOrganizers.find((o) => o.id === v.ownerId);
  const shownList = S.profileTab === "past" ? past : upcoming;

  main.innerHTML =
    '<section class="hero">' +
    coverHtml(v.cover, "art", v.name, true) +
    '<div class="flex wrap" style="margin-bottom:10px">' +
    badge(v.type, "hot") +
    (hostAcc
      ? '<a class="badge" href="#organizer/' + esc(hostAcc.id) + '">' + esc(hostAcc.name) + "</a>"
      : "") +
    "</div>" +
    "<h1>" +
    esc(v.name) +
    "</h1>" +
    metaList([
      ico("pin") + "<span>" + esc(v.city) + "، " + esc(v.area) + "</span>",
      ico("users") + "<span>ظرفیت " + fa(v.capacity) + " نفر</span>",
      ico("calendar") + "<span>" + fa(upcoming.length) + " برنامه پیش رو</span>",
      ico("ticket") + "<span>" + fa(past.length) + " اجرای برگزار شده</span>",
    ]) +
    (v.desc ? "<p>" + esc(v.desc) + "</p>" : "") +
    '<div class="flex wrap" style="margin-top:16px">' +
    button(ico("copy") + "کپی لینک مکان", "copyProfileLink", "chip") +
    "</div></section>" +
    '<div class="grid top">' +
    '<div class="stack">' +
    (v.gallery?.length
      ? '<div class="gallery-grid">' +
        v.gallery
          .map((img) => '<img src="' + esc(img) + '" alt="' + esc(v.name) + '">')
          .join("") +
        "</div>"
      : "") +
    '<section class="panel stack"><h2>نقشه پایه صندلی‌ها و میزهای سالن</h2>' +
    mapView(v.defaultMap, false, [], true) +
    "</section>" +
    '<div class="tabs">' +
    button(
      "برنامه‌های پیش رو (" + fa(upcoming.length) + ")",
      "profileTab:upcoming",
      "chip " + (S.profileTab === "upcoming" ? "on" : ""),
    ) +
    button(
      "رویدادهای برگزار شده (" + fa(past.length) + ")",
      "profileTab:past",
      "chip " + (S.profileTab === "past" ? "on" : ""),
    ) +
    "</div>" +
    (shownList.length
      ? '<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(245px,1fr))">' +
        shownList.map((ev) => profileEventCard(ev, S.profileTab === "past")).join("") +
        "</div>"
      : '<div class="panel muted">در این بخش رویدادی ثبت نشده است.</div>') +
    "</div>" +
    '<aside class="panel stack sticky">' +
    "<h2>مشخصات مکان</h2>" +
    "<div class=soft>محدوده / آدرس: " +
    esc(v.address) +
    "</div>" +
    (v.coords ? "<div class=soft>مختصات: " + bdi(v.coords) + "</div>" : "") +
    "<div class=soft>ظرفیت کل: <b>" +
    fa(v.capacity) +
    " نفر</b></div>" +
    (v.amenities?.length
      ? '<div class="flex wrap">' +
        v.amenities.map((a) => badge(esc(a))).join("") +
        "</div>"
      : "") +
    (isMyOrg && !isOwner
      ? "<hr>" +
        (req?.status === "approved"
          ? badge("اجازه برگزاری در این مکان تأیید شده", "ok") +
            link("＋ ساخت رویداد در این مکان", "edit", "btn")
          : req?.status === "pending"
            ? badge("درخواست همکاری شما در انتظار تأیید مالک است", "warn")
            : button(
                "درخواست برگزاری رویداد در این مکان",
                "reqVenueAccess:" + v.id,
                "btn",
              ))
      : "") +
    (isOwner ? "<hr>" + link("مدیریت این مکان در پنل", "venue-panel", "btn") : "") +
    "<hr>" +
    button("گزارش تخلف یا شکایت", "openReport:venue:" + v.id, "link") +
    "</aside></div>";
}
