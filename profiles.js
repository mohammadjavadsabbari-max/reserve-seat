import {
  S,
  badge,
  button,
  coverHtml,
  date,
  esc,
  eventMinPrice,
  fa,
  link,
  main,
  money,
  openDay,
  row,
  title,
} from "./core.js";
import { mapView } from "./map.js";

function profileEventCard(e) {
  const ds = e.days.filter((d) => openDay(e, d));
  const minP = eventMinPrice(e);
  return link(
    coverHtml(e.cover, e.categoryId, e.title) +
      '<div class="pad stack" style="gap:8px">' +
      row(badge(e.category, "hot"), "<small>" + fa(e.time) + "</small>") +
      "<h3>" +
      esc(e.title) +
      "</h3>" +
      "<small class=muted>" +
      (ds.length ? date(ds[0]) : "برگزارشده") +
      " · " +
      esc(e.venueName || e.place) +
      "</small>" +
      row(
        "<b>از " + money(minP) + " تومان</b>",
        "<small>باقیمانده: " + fa(e.maxRemaining) + "</small>",
      ) +
      "</div>",
    "event/" + e.id,
    "card",
  );
}

export function organizerProfileView(orgId) {
  const org = S.data.publicOrganizers.find((o) => o.id === orgId);
  if (!org) {
    main.innerHTML = '<div class="panel">برگزارکننده یافت نشد.</div>';
    return;
  }
  const allEv = S.data.events.filter((e) => e.organizerId === org.id);
  const activeEv = allEv.filter((e) => !e.paused && e.days.some((d) => openDay(e, d)));
  const pastEv = allEv.filter((e) => e.days.every((d) => !openDay(e, d)));
  const usedVenueIds = [...new Set(allEv.map((e) => e.venueId))];
  const usedVenues = S.data.venues.filter((v) => usedVenueIds.includes(v.id));

  main.innerHTML =
    '<section class="hero">' +
    coverHtml(org.cover, "music", org.name, true) +
    '<div class="presenter" style="margin-bottom:12px">' +
    (org.avatar ? '<img src="' + esc(org.avatar) + '" alt="" style="width:64px;height:64px">' : "") +
    "<div><h1>" +
    esc(org.name) +
    "</h1><small>" +
    esc(org.city || "تهران") +
    " · " +
    fa(allEv.length) +
    " رویداد</small></div></div>" +
    (org.bio ? "<p>" + esc(org.bio) + "</p>" : "") +
    "</section>" +
    '<div class="grid top">' +
    '<div class="stack">' +
    "<h2>رویدادهای فعال و پیش رو</h2>" +
    (activeEv.length
      ? '<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">' +
        activeEv.map(profileEventCard).join("") +
        "</div>"
      : '<div class="panel muted">در حال حاضر رویداد فعالی ندارد.</div>') +
    "<h2 style='margin-top:12px'>رویدادهای گذشته</h2>" +
    (pastEv.length
      ? '<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">' +
        pastEv.map(profileEventCard).join("") +
        "</div>"
      : '<div class="panel muted">رویداد گذشته‌ای ثبت نشده است.</div>') +
    "</div>" +
    '<aside class="panel stack sticky">' +
    "<h3>اطلاعات تماس و شبکه‌ها</h3>" +
    "<div class=soft>تلفن تماس: <b dir=ltr>" +
    esc(org.phone) +
    "</b></div>" +
    (org.socials?.instagram
      ? "<div class=soft>اینستاگرام: <b dir=ltr>" + esc(org.socials.instagram) + "</b></div>"
      : "") +
    (org.socials?.telegram
      ? "<div class=soft>تلگرام: <b dir=ltr>" + esc(org.socials.telegram) + "</b></div>"
      : "") +
    (org.socials?.website
      ? "<div class=soft>وب‌سایت: <b dir=ltr>" + esc(org.socials.website) + "</b></div>"
      : "") +
    "<hr><h3>مکان‌های همکاری</h3>" +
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

  main.innerHTML =
    '<section class="hero">' +
    coverHtml(v.cover, "art", v.name, true) +
    badge(v.type, "hot") +
    "<h1 style='margin-top:8px'>" +
    esc(v.name) +
    "</h1><p>" +
    esc(v.city) +
    " · " +
    esc(v.area) +
    " · ظرفیت: " +
    fa(v.capacity) +
    " نفر</p>" +
    (v.desc ? "<p>" + esc(v.desc) + "</p>" : "") +
    "</section>" +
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
    "<h2>رویدادهای پیش رو در این مکان</h2>" +
    (upcoming.length
      ? '<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">' +
        upcoming.map(profileEventCard).join("") +
        "</div>"
      : '<div class="panel muted">رویداد آینده‌ای در این مکان ثبت نشده است.</div>') +
    "<h2>رویدادهای گذشته</h2>" +
    (past.length
      ? '<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">' +
        past.map(profileEventCard).join("") +
        "</div>"
      : '<div class="panel muted">رویداد گذشته‌ای ثبت نشده است.</div>') +
    "</div>" +
    '<aside class="panel stack sticky">' +
    "<h3>مشخصات مکان</h3>" +
    "<div class=soft>آدرس: " +
    esc(v.address) +
    "</div>" +
    (v.coords
      ? "<div class=soft>موقعیت مکانی: <b dir=ltr>" + esc(v.coords) + "</b></div>"
      : "") +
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
