import { layout } from "../layout.js";
import {
  S,
  badge,
  button,
  date,
  esc,
  fa,
  input,
  link,
  main,
  openDay,
  row,
  title,
} from "./core.js";
import { controls, mapView } from "./map.js";
import { orgAuthView } from "./org-panel.js";

export function venuePanelView() {
  const acc = S.data.account;
  if (!acc || (!acc.roles?.includes("venueOwner") && !S.data.superAdmin)) {
    return orgAuthView();
  }
  const myVenues = S.data.myVenues || [];
  const myVenueIds = new Set(myVenues.map((v) => v.id));
  const incomingReqs = S.data.venueRequests.filter((r) => myVenueIds.has(r.venueId));
  const pendingReqs = incomingReqs.filter((r) => r.status === "pending").length;
  const venueEvents = S.data.events.filter((e) => myVenueIds.has(e.venueId));

  let body = "";
  if (S.venueTab === "venues") {
    body =
      '<div class="stack">' +
      myVenues
        .map((v) => {
          const evCnt = venueEvents.filter((e) => e.venueId === v.id).length;
          return row(
            "<div><div class=flex><h2>" +
              esc(v.name) +
              "</h2>" +
              badge(v.type, "hot") +
              (v.approved ? badge("تأیید شده", "ok") : badge("در انتظار تأیید مدیر", "warn")) +
              "</div><small class=muted>" +
              esc(v.city) +
              " · " +
              esc(v.area) +
              " · ظرفیت: " +
              fa(v.capacity) +
              " نفر · " +
              fa(evCnt) +
              " رویداد</small></div>",
            '<div class="flex wrap">' +
              link("پروفایل عمومی", "venue/" + v.id) +
              link("ویرایش و نقشه پایه", "venue-edit/" + v.id, "btn") +
              "</div>",
            "panel",
          );
        })
        .join("") +
      (!myVenues.length
        ? '<div class="panel muted">هنوز مکانی ثبت نکرده‌اید. روی «＋ ثبت مکان جدید» کلیک کنید.</div>'
        : "") +
      "</div>";
  } else if (S.venueTab === "requests") {
    body =
      '<div class="panel stack"><h3>درخواست‌های استفاده از مکان‌های شما</h3>' +
      (incomingReqs
        .map((r) => {
          const v = myVenues.find((x) => x.id === r.venueId);
          const org = S.data.publicOrganizers.find((o) => o.id === r.organizerId);
          return row(
            "<div><b>" +
              esc(org?.name || r.organizerId) +
              "</b> → <span>" +
              esc(v?.name || r.venueId) +
              "</span><br><small class=muted>" +
              esc(r.message || "بدون پیام توضیحی") +
              "</small></div>",
            '<div class="flex wrap">' +
              badge(
                r.status === "approved"
                  ? "تأیید شده"
                  : r.status === "rejected"
                    ? "رد شده"
                    : "در انتظار بررسی",
                r.status === "approved" ? "ok" : r.status === "rejected" ? "err" : "warn",
              ) +
              (r.status === "pending"
                ? button("تأیید اجازه", "reviewVenueReq:" + r.id + ":approved", "btn") +
                  button("رد درخواست", "reviewVenueReq:" + r.id + ":rejected", "chip danger")
                : "") +
              "</div>",
            "soft",
          );
        })
        .join("") || "<small class=muted>درخواستی ثبت نشده است.</small>") +
      "</div>";
  } else if (S.venueTab === "calendar") {
    const slots = [];
    for (const e of venueEvents) {
      for (const d of e.days) {
        slots.push({ day: d, event: e, upcoming: openDay(e, d) });
      }
    }
    slots.sort((a, b) => a.day.localeCompare(b.day));
    body =
      '<div class="panel stack"><h3>تقویم رزروها و رویدادهای مکان</h3>' +
      (slots
        .map((s) =>
          row(
            "<div><b>" +
              date(s.day) +
              " · ساعت " +
              fa(s.event.time) +
              "</b><br><small>" +
              esc(s.event.title) +
              " · مکان: " +
              esc(s.event.venueName) +
              " · برگزارکننده: " +
              esc(s.event.ownerName) +
              "</small></div>",
            '<div class="flex">' +
              badge(s.upcoming ? "پیش رو" : "برگزارشده", s.upcoming ? "ok" : "") +
              link("صفحه رویداد", "event/" + s.event.id, "chip compact") +
              "</div>",
            "soft",
          ),
        )
        .join("") || "<small class=muted>رویدادی در مکان‌های شما برنامه‌ریزی نشده است.</small>") +
      "</div>";
  }

  main.innerHTML =
    title(
      "پنل مالک مکان · " + esc(acc.name),
      '<div class="flex wrap">' +
        button("خروج", "logout", "link") +
        (acc.roles?.includes("organizer") ? link("پنل برگزارکننده", "admin") : "") +
        link("＋ ثبت مکان جدید", "venue-edit", "btn") +
        "</div>",
    ) +
    '<div class="tabs" style="margin-bottom:20px">' +
    [
      ["venues", "مکان‌های من (" + fa(myVenues.length) + ")"],
      ["requests", "درخواست‌های همکاری (" + fa(pendingReqs) + ")"],
      ["calendar", "تقویم رویدادهای مکان"],
    ]
      .map(([k, lbl]) =>
        button(lbl, "venueTab:" + k, "chip " + (S.venueTab === k ? "on" : "")),
      )
      .join("") +
    "</div>" +
    body;
}

export function venueEditView() {
  const acc = S.data.account;
  if (!acc || (!acc.roles?.includes("venueOwner") && !S.data.superAdmin)) {
    return orgAuthView();
  }
  if (!S.venueDoc) {
    const existing = S.data.myVenues?.find((v) => v.id === S.id) ||
      (S.data.superAdmin ? S.data.venues.find((v) => v.id === S.id) : null);
    S.venueDoc = existing
      ? structuredClone(existing)
      : {
          name: "",
          type: S.data.venueTypes[0],
          city: acc.city || "تهران",
          area: "",
          address: "",
          coords: "",
          capacity: 48,
          amenities: [],
          desc: "",
          cover: "",
          gallery: [],
          defaultMap: layout("round", 6, 8),
        };
    if (!S.venueDoc.defaultMap) S.venueDoc.defaultMap = layout("round", 6, 8);
  }

  const v = S.venueDoc;
  const m = v.defaultMap;
  main.innerHTML =
    '<form id="save-venue" class="stack">' +
    title(
      v.id ? "ویرایش مکان و نقشه پایه" : "ثبت مکان جدید",
      '<div class="flex wrap">' +
        link("بازگشت به پنل مکان", "venue-panel") +
        '<button class="btn">ذخیره مکان</button></div>',
    ) +
    '<div class="panel stack"><div class="pair">' +
    input("نام مکان (مثلاً کافه یا سالن)", "name", v.name, "maxlength=90") +
    "<label>نوع مکان<select name=type>" +
    S.data.venueTypes
      .map((t) => "<option " + (v.type === t ? "selected" : "") + ">" + esc(t) + "</option>")
      .join("") +
    "</select></label>" +
    input("شهر", "city", v.city, "maxlength=40") +
    input("منطقه / محله", "area", v.area, "maxlength=60") +
    input("آدرس کامل", "address", v.address, "maxlength=200") +
    '<label>مختصات جغرافیایی (اختیاری)<input name=coords dir=ltr value="' +
    esc(v.coords || "") +
    '" placeholder="35.72, 51.41"></label>' +
    input("ظرفیت کل (نفر)", "capacity", v.capacity, "type=number min=1 max=5000") +
    '<label>امکانات (با ویرگول جدا کنید)<input name="amenitiesText" value="' +
    esc((v.amenities || []).join("، ")) +
    '" placeholder="سیستم صوتی، پروجکشن، پارکینگ، منوی کافه"></label>' +
    '<label>تصویر کاور مکان<input type="file" id="venue-cover-file" accept="image/*"></label>' +
    '<label>گالری تصاویر محیط (حداکثر ۴ عکس)<input type="file" id="venue-gallery-files" accept="image/*" multiple></label>' +
    "</div>" +
    '<label>توضیحات مکان<textarea name="desc" maxlength="500">' +
    esc(v.desc || "") +
    "</textarea></label></div>" +
    '<div class="panel stack">' +
    row(
      "<h2>نقشه پایه سالن مکان</h2>",
      '<div class="flex wrap">' +
        button("ردیفی ۶×۱۲", "venuePreset:row", "chip compact") +
        button("میز گرد ۶×۸", "venuePreset:round", "chip compact") +
        button("میز مستطیلی ۴+۲", "venuePreset:rect", "chip compact") +
        button("پذیرش عمومی", "venuePreset:general", "chip compact") +
        controls() +
        "</div>",
    ) +
    '<div id="venue-map-preview">' +
    mapView(m, false, [], true) +
    "</div></div></form>";
}
