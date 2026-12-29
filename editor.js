import { layout } from "../layout.js";
import {
  $,
  S,
  button,
  date,
  en,
  esc,
  eventById,
  fa,
  ico,
  input,
  link,
  main,
  row,
  title,
} from "./core.js";
import { controls, mapView } from "./map.js";

export function allowedVenuesForEditor() {
  const { venues, venueRequests, account, superAdmin } = S.data;
  if (superAdmin) return venues;
  return venues.filter(
    (v) =>
      v.ownerId === account?.id ||
      venueRequests.some(
        (r) =>
          r.venueId === v.id &&
          r.organizerId === account?.id &&
          r.status === "approved",
      ),
  );
}

export function editEventView() {
  const allowedVenues = allowedVenuesForEditor();
  if (!S.doc) {
    S.layoutDirty = false;
    S.activeTable = null;
    const existing = eventById(S.id);
    if (existing) {
      S.doc = structuredClone(existing);
    } else {
      const defVenue = allowedVenues[0];
      const defMap = defVenue?.defaultMap
        ? structuredClone(defVenue.defaultMap)
        : layout("row", 6, 12, { vipRows: 1 });
      S.doc = {
        title: "",
        venueId: defVenue?.id || "",
        place: defVenue?.address || "",
        area: defVenue?.area || "",
        hidePlace: false,
        categoryId: S.data.categories[0]?.id || "screening",
        subcategory: S.data.categories[0]?.subs?.[0] || "",
        time: "20:00",
        endTime: "22:00",
        days: [],
        amenities: defVenue?.amenities ? [...defVenue.amenities] : [],
        seatMode: defMap.type === "general" ? "general" : "mapped",
        generalCapacity: defMap.generalCapacity || 50,
        generalPrice: defMap.generalPrice || 350000,
        presenter: S.data.organizer?.name || "",
        logo: S.data.organizer?.avatar || "",
        cover: "",
        desc: "",
        rules: "",
        card: "",
        holder: S.data.organizer?.name || "",
        paused: false,
        map: defMap,
      };
    }
    if (!S.doc.map.tables) S.doc.map.tables = [];
  }

  const d = S.doc;
  const m = d.map;
  const isRow = m.type === "row";
  const isRound = m.type === "round";
  const isRect = m.type === "rect";
  const isCamp = m.type === "camp";
  const isGen = d.seatMode === "general" || m.type === "general";
  const lock = d.locked ? "disabled" : "";
  const curCat =
    S.data.categories.find((c) => c.id === d.categoryId) || S.data.categories[0];

  main.innerHTML =
    "<form id=save>" +
    title(
      S.id ? "ویرایش رویداد و سالن" : "ساخت رویداد جدید",
      '<div class="flex wrap">' +
        link("بازگشت", S.data.superAdmin && !S.data.admin ? "manage" : "admin") +
        button("پیش‌نمایش", "preview") +
        "<button class=btn>ذخیره و انتشار</button></div>",
    ) +
    '<details class="panel" open><summary style="cursor:pointer"><b>مشخصات رویداد، مکان و حساب مقصد</b> ' +
    esc(d.title) +
    "</summary><br><div class=pair>" +
    input("نام رویداد", "title", d.title, "maxlength=90") +
    "<label>مکان برگزاری" +
    (allowedVenues.length
      ? "<select name=venueId id=ev-venue>" +
        allowedVenues
          .map(
            (v) =>
              '<option value="' +
              esc(v.id) +
              '" ' +
              (d.venueId === v.id ? "selected" : "") +
              ">" +
              esc(v.name) +
              " (" +
              esc(v.type) +
              " — " +
              esc(v.area || v.city) +
              ")</option>",
          )
          .join("") +
        "</select>"
      : '<input required name=place value="' + esc(d.place) + '" placeholder="نام و آدرس مکان">') +
    "</label>" +
    "<label>دسته‌بندی اصلی<select name=categoryId id=ev-cat>" +
    S.data.categories
      .map(
        (c) =>
          '<option value="' +
          esc(c.id) +
          '" ' +
          (d.categoryId === c.id ? "selected" : "") +
          ">" +
          esc(c.name) +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    "<label>زیردسته<select name=subcategory id=ev-sub>" +
    '<option value="">بدون زیردسته</option>' +
    (curCat?.subs || [])
      .map(
        (sub) =>
          "<option " +
          (d.subcategory === sub ? "selected" : "") +
          ">" +
          esc(sub) +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    input("ساعت شروع", "time", d.time, "type=time " + lock) +
    '<label>ساعت پایان (اختیاری)<input type=time name=endTime value="' +
    esc(d.endTime || "") +
    '"></label>' +
    input(
      "شماره کارت مقصد (۱۶ رقم)",
      "card",
      d.card,
      'inputmode=numeric dir=ltr maxlength=19 placeholder="6037991122334455"',
    ) +
    input("نام صاحب حساب", "holder", d.holder, "maxlength=80") +
    '<label>نام ارائه‌دهنده (اختیاری)<input name=presenter maxlength=60 value="' +
    esc(d.presenter || "") +
    '" placeholder="نام گروه یا کافه"></label>' +
    '<label>محدوده تقریبی (مثلاً محدوده لواسان / اوشان)<input name=area maxlength=60 value="' +
    esc(d.area || "") +
    '" placeholder="برای زمانی که آدرس دقیق مخفی است"></label>' +
    '<label>امکانات برنامه (با ویرگول جدا کنید)<input name=amenitiesText value="' +
    esc((d.amenities || []).join("، ")) +
    '" placeholder="پتو، چای ذغالی، پارکینگ، آتشدان"></label>' +
    '<label>تصویر کاور رویداد (اختیاری)<input type=file id=cover-file accept="image/*"></label>' +
    '<label>لوگوی ارائه‌دهنده (اختیاری)<input type=file id=logo-file accept="image/*"></label>' +
    '<div class=presenter id=logo-preview-box>' +
    (d.logo
      ? '<img src="' +
        esc(d.logo) +
        '" alt=""><span>لوگوی فعلی</span>' +
        button("حذف لوگو", "clearLogo", "link")
      : "<small class=muted>لوگویی انتخاب نشده است</small>") +
    "</div>" +
    '</div><br><div class="flex wrap" style="justify-content:space-between">' +
    '<label class=flex style="justify-content:flex-start"><input type=checkbox name=hidePlace style="width:auto;margin:0" ' +
    (d.hidePlace ? "checked" : "") +
    ">نمایش محدوده تقریبی به جای آدرس دقیق (آدرس پس از تأیید رزرو در بلیت نمایش داده می‌شود)</label>" +
    (allowedVenues.length && !d.locked
      ? button("بارگذاری نقشه پایه مکان انتخابی", "loadVenueMap", "chip compact")
      : "") +
    "</div><br>" +
    '<div class="pair">' +
    '<label>توضیحات رویداد<textarea name=desc maxlength=600 placeholder="معرفی برنامه، هنرمندان یا جزئیات...">' +
    esc(d.desc || "") +
    "</textarea></label>" +
    '<label>قوانین شرکت (اختیاری)<textarea name=rules maxlength=400 placeholder="محدودیت سنی، زمان حضور، قوانین سالن...">' +
    esc(d.rules || "") +
    "</textarea></label></div><br>" +
    '<div class="flex wrap">' +
    button("＋ افزودن روز", "add") +
    '<div class="flex wrap" id=dates></div></div></details><br>' +
    '<div class="grid admin"><aside class="panel stack"><h2>تنظیمات چیدمان و ظرفیت</h2>' +
    (lock
      ? "<div class=note>این رویداد رزرو دارد. فقط افزودن روز و ویرایش مشخصات، توضیحات، قوانین و حساب ممکن است.</div>"
      : "<div class=tabs>" +
        button(ico("round") + " میز گرد", "type:round", "chip " + (isRound ? "on" : "")) +
        button(ico("rect") + " مستطیلی", "type:rect", "chip " + (isRect ? "on" : "")) +
        button(ico("grid") + " ردیفی", "type:row", "chip " + (isRow ? "on" : "")) +
        button(ico("camp") + " سینما کمپ", "type:camp", "chip " + (isCamp ? "on" : "")) +
        button(ico("users") + " عمومی", "type:general", "chip " + (isGen ? "on" : "")) +
        "</div>" +
        (isGen
          ? '<div class="pair">' +
            input("ظرفیت کل هر نوبت", "generalCapacity", d.generalCapacity || m.generalCapacity || 50, "type=number min=1 max=5000") +
            input("قیمت هر بلیت (تومان)", "generalPrice", d.generalPrice || m.generalPrice || 350000, "type=number min=0 step=1000") +
            "</div>" +
            button("به‌روزرسانی ظرفیت عمومی", "build")
          : isCamp
            ? '<div class="soft stack" style="gap:6px"><b>پلن فضای باز سینما کمپ</b><small class=muted>شامل پرده نمایش روباز، آتشدان مرکزی، جایگاه کنار آتشدان، زیرانداز / پاف VIP و صندلی کمپ. می‌توانید جایگاه‌ها را انتخاب، قیمت‌گذاری، جابه‌جا یا حذف کنید.</small></div>' +
              button("بازنشانی پلن سینما کمپ", "build")
            : "<div class=pair>" +
              input(
                isRow ? "تعداد ردیف‌ها" : "تعداد میزها",
                "groups",
                m.groups,
                "type=number min=1 max=30",
              ) +
              input(
                isRow ? "صندلی هر ردیف" : "صندلی هر میز",
                "count",
                m.count,
                "type=number min=1 max=" + (isRow ? 30 : 20),
              ) +
              "</div>" +
              (isRow
                ? '<label>ردیف‌های VIP جلو<input type=number name=vipRows min=0 max=30 value="' +
                  (m.vipRows || 0) +
                  '"></label>'
                : '<label>چیدمان ردیفی میزها (مثلاً 4, 2)<input name=rowPattern dir=ltr placeholder="مثلاً 4, 2 یا خالی" value="' +
                  esc(m.rowPattern || "") +
                  '"></label>') +
              button("ساخت مجدد نقشه", "build") +
              '<div class=pair><label>عرض سالن (px)<input type=number id=map-w min=600 max=2400 value="' +
              m.width +
              '"></label><label>ارتفاع سالن (px)<input type=number id=map-h min=300 max=2000 value="' +
              m.height +
              '"></label></div>' +
              '<div class="flex wrap">' +
              button("＋ صندلی تکی", "addSeat", "chip compact") +
              button("＋ میز گرد", "addTable:round", "chip compact") +
              button("＋ میز مستطیل", "addTable:rect", "chip compact") +
              "</div>")) +
    row(
      isGen ? "ظرفیت کل هر نوبت" : "تعداد کل جایگاه‌ها",
      "<b id=seat-count>" +
        fa(isGen ? d.generalCapacity || m.generalCapacity || 0 : m.seats.length) +
        " نفر</b>",
    ) +
    '<div id=table-box class=stack></div>' +
    '<div id=pricing class=stack></div></aside>' +
    '<section class="panel stack sticky"><div id=canvas class=stack></div><small>در حالت نقشه، برای جابه‌جایی میز یا جایگاه را بکشید. در سالن‌های نامنظم می‌توانید صندلی حذف یا اضافه کنید.</small></section></div></form>';

  dates();
  paintEditor();
}

export function dates() {
  const el = $("#dates");
  if (!el || !S.doc) return;
  el.innerHTML = S.doc.days
    .map((d) =>
      button(
        date(d) + " ×",
        "remove:" + d,
        "chip compact",
        eventById(S.id)?.locked && eventById(S.id).days.includes(d)
          ? "disabled"
          : "",
      ),
    )
    .join("");
}

export function paintEditor() {
  const d = S.doc;
  if (!d) return;
  const m = d.map;
  const old = $(".scroll"),
    x = old?.scrollLeft || 0,
    y = old?.scrollTop || 0;
  const isGen = d.seatMode === "general" || m.type === "general";

  $("#canvas").innerHTML =
    row("<h2>نقشه سالن / محوطه</h2>", isGen ? "" : controls()) +
    mapView(m, true, [], d.locked);
  $(".scroll")?.scrollTo(x, y);

  const cntEl = $("#seat-count");
  if (cntEl)
    cntEl.textContent =
      fa(isGen ? d.generalCapacity || m.generalCapacity || 0 : m.seats.length) +
      " نفر";

  const tbl =
    !d.locked && !isGen && S.activeTable != null
      ? (m.tables || []).find((t) => t.g === S.activeTable)
      : null;
  const tblSeats = tbl ? m.seats.filter((s) => s.g === tbl.g) : [];
  $("#table-box").innerHTML = tbl
    ? "<hr><h3>تنظیمات میز " +
      fa(tbl.g + 1) +
      "</h3>" +
      '<div class="pair">' +
      '<label>شکل میز<select id="tbl-shape">' +
      '<option value="round" ' +
      (tbl.shape !== "rect" ? "selected" : "") +
      ">گرد</option>" +
      '<option value="rect" ' +
      (tbl.shape === "rect" ? "selected" : "") +
      ">مستطیلی</option>" +
      "</select></label>" +
      '<label>صندلی این میز<input type="number" id="tbl-count" min="1" max="24" value="' +
      (tblSeats.length || 4) +
      '"></label>' +
      '<label>عرض میز (px)<input type="number" id="tbl-w" min="56" max="420" value="' +
      (tbl.w || 86) +
      '"></label>' +
      '<label>ارتفاع میز (px)<input type="number" id="tbl-h" min="56" max="420" value="' +
      (tbl.h || 86) +
      '"></label>' +
      "</div>" +
      '<div class="pair">' +
      button("اعمال روی میز", "applyTable:" + tbl.g, "btn") +
      button("حذف این میز", "delTable:" + tbl.g, "chip danger") +
      "</div>"
    : "";

  $("#pricing").innerHTML =
    d.locked || isGen
      ? ""
      : "<hr><h3>ویرایش و قیمت‌گذاری انتخاب</h3>" +
        row(
          "<small>" + fa(S.selected.size) + " جایگاه انتخاب‌شده</small>",
          button(S.selected.size ? "لغو انتخاب" : "انتخاب همه", "all", "link"),
        ) +
        '<label>قیمت هر جایگاه به تومان<input inputmode=numeric id=price placeholder="مثلاً ۵۰۰٬۰۰۰"></label>' +
        button(
          "اعمال قیمت روی انتخاب",
          "price",
          "btn",
          S.selected.size ? "" : "disabled",
        ) +
        '<div class="pair">' +
        button(
          "تبدیل به VIP / عادی",
          "toggleVip",
          "chip",
          S.selected.size ? "" : "disabled",
        ) +
        button(
          "حذف جایگاه‌ها",
          "delSeats",
          "chip danger",
          S.selected.size ? "" : "disabled",
        ) +
        "</div>";
}

export function syncEditor() {
  const form = $("#save");
  if (!form || !S.doc) return;
  S.doc.hidePlace = Boolean(document.querySelector("[name=hidePlace]")?.checked);
  for (const [k, v] of new FormData(form)) {
    if (
      ["count", "groups", "vipRows", "rowPattern", "hidePlace"].includes(k)
    )
      continue;
    if (k === "amenitiesText") {
      S.doc.amenities = String(v)
        .split(/[،,]+/)
        .map((x) => x.trim())
        .filter(Boolean);
      continue;
    }
    if (k === "generalCapacity" || k === "generalPrice") {
      S.doc[k] = Number(v) || 0;
      S.doc.map[k] = S.doc[k];
      continue;
    }
    S.doc[k] = k === "card" ? en(v).replace(/[\s-]/g, "") : v.trim();
  }
}
