import { layout, parseRowPattern, placeTableSeats } from "./layout.js";
// برای اتصال به سرور Node.js (server.js)، خط زیر را به "./api.js" تغییر دهید:
import { api } from "./browser.js";
import {
  $,
  S,
  badge,
  bdi,
  brandMark,
  button,
  date,
  dialog,
  downloadBlob,
  downloadCsv,
  en,
  esc,
  eventById,
  fa,
  link,
  main,
  modal,
  money,
  openDay,
  readImage,
  root,
  row,
  seatName,
  states,
  toast,
} from "./core.js";
import { bindMapPointer, ignoreClick, mapView } from "./map.js";
import { homeView } from "./home.js";
import { organizerProfileView, venueProfileView } from "./profiles.js";
import {
  customerPanel,
  eventDetailView,
  paymentView,
  ticketView,
  verifyView,
} from "./booking.js";
import {
  allowedVenuesForEditor,
  dates,
  editEventView,
  paintEditor,
  syncEditor,
} from "./editor.js";
import {
  ordersView,
  orgAuthView,
  orgPanelView,
  receiptView,
} from "./org-panel.js";
import { venueEditView, venuePanelView } from "./venue-panel.js";
import { superAdminView } from "./admin-panel.js";

let seq = 0,
  logoClicks = 0,
  logoTimer,
  pendingProfileMedia = { avatar: undefined, cover: undefined };

function nav() {
  const dark = root.dataset.theme === "dark";
  const siteTitle = S.data?.settings?.siteTitle || "جایگاه";
  const acc = S.data?.account;
  document.title = siteTitle + " | مارکت‌پلیس رویداد و رزرو صندلی";

  const rightLinks = acc
    ? (acc.roles?.includes("venueOwner") ? link("پنل مکان", "venue-panel") : "") +
      (acc.roles?.includes("organizer") ? link("پنل برگزارکننده", "admin") : "")
    : link("ورود / پنل همکاران", "admin");

  $("header").innerHTML =
    "<nav>" +
    '<a class="logo" href="#" data-secret-logo="1">' +
    brandMark +
    "<span>" +
    esc(siteTitle) +
    "</span></a>" +
    link("رویدادها", "", "") +
    link("رزروهای من", "mine", "") +
    button("راهنما", "help", "") +
    '<div class="flex end">' +
    button(
      '<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none">' +
        (dark
          ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>'
          : '<path d="M21 14A9 9 0 0110 3a9 9 0 1011 11Z"/>') +
        "</svg>",
      "theme",
      "icon",
      'aria-label="' + (dark ? "تم روشن" : "تم تیره") + '"',
    ) +
    rightLinks +
    "</div></nav>";

  const foot = $("footer");
  if (foot) {
    foot.innerHTML =
      '<div class="foot-inner">' +
      '<div class="flex">' +
      brandMark +
      "<div><b>" +
      esc(siteTitle) +
      '</b><br><small class="muted">سیستم رزرو و بلیت‌دهی توسط جایگاه</small></div></div>' +
      '<div class="flex wrap">' +
      link("رویدادها", "", "link") +
      link("رزروهای من", "mine", "link") +
      link("اعتبارسنجی بلیت", "verify", "link") +
      link("پنل همکاران", "admin", "link") +
      "</div></div>";
  }
}

function render() {
  nav();
  const { route, id, data } = S;
  const e = eventById(id);

  if (route === "manage") return superAdminView();
  if (route === "organizer") return organizerProfileView(id);
  if (route === "venue") return venueProfileView(id);
  if (route === "verify") {
    verifyView(id);
    if (id) runVerify(decodeURIComponent(id), false);
    return;
  }
  if ((route === "event" || route === "book") && e) return eventDetailView(e);
  if (route === "pay") return paymentView(data.mine.find((b) => b.id === id));
  if (route === "ticket") return ticketView(data.mine.find((b) => b.id === id));
  if (route === "mine") return customerPanel();

  if (["admin", "orders", "edit", "receipt"].includes(route)) {
    if (!data.account && !data.superAdmin) return orgAuthView();
    if (route === "orders") return ordersView();
    if (route === "edit") return editEventView();
    if (route === "receipt") return receiptView();
    return orgPanelView();
  }

  if (route === "venue-panel") return venuePanelView();
  if (route === "venue-edit") return venueEditView();

  homeView();
}

async function load() {
  const n = ++seq;
  clearInterval(S.timer);
  if (dialog.open) dialog.close();
  try {
    const state = await api("load");
    if (n !== seq) return;
    S.data = state;
    [S.route, S.id] = location.hash.slice(1).split("/");
    S.selected.clear();
    S.qty = 1;
    S.activeTable = null;
    S.layoutDirty = false;
    S.doc = null;
    S.venueDoc = null;
    S.profileTab = "upcoming";
    pendingProfileMedia = { avatar: undefined, cover: undefined };
    S.day = null;
    S.zoom = 1;
    const ev = eventById(S.id);
    if ((S.route === "book" || S.route === "event") && ev && innerWidth < 760)
      S.zoom = Math.min(1, (main.clientWidth - 35) / ev.map.width);
    render();
    window.scrollTo(0, 0);
  } catch (err) {
    toast(err.message);
  }
}

window.onhashchange = load;
load();

dialog.onclose = () => {
  dialog.style.width = "";
  dialog.innerHTML = "";
};

window.addEventListener("keydown", (ev) => {
  if (ev.ctrlKey && ev.shiftKey && (ev.key === "M" || ev.key === "m")) {
    ev.preventDefault();
    location.hash = "manage";
  }
});

bindMapPointer(() => S.doc?.map);

function repaint() {
  if (S.doc) return paintEditor();
  const el = $(".scroll");
  const x = el?.scrollLeft || 0;
  const y = el?.scrollTop || 0;
  eventDetailView(eventById(S.id));
  $(".scroll")?.scrollTo(x, y);
}

async function runVerify(token, checkIn) {
  const box = $("#verify-result");
  try {
    const res = await api("verifyTicket", { token, checkIn });
    const o = res.order;
    if (box) {
      box.innerHTML =
        '<div class="panel soft stack" style="margin-top:12px">' +
        badge(
          o.checkedInAt ? "بلیت معتبر · ورود ثبت شد" : "بلیت معتبر و تأییدشده",
          "ok",
        ) +
        "<div><b>" +
        esc(o.eventTitle) +
        "</b> · " +
        esc(o.venueName) +
        "</div><div>دارنده: <b>" +
        esc(o.name) +
        "</b> · تاریخ: " +
        date(o.day) +
        " · تعداد: " +
        fa(o.qty) +
        "</div><small>کد پیگیری: <bdi>" +
        esc(o.id) +
        "</bdi></small></div>";
    }
    if (checkIn) toast("ورود مسافر با موفقیت ثبت شد");
  } catch (err) {
    if (box) {
      box.innerHTML = '<div class="note" style="margin-top:12px">' + esc(err.message) + "</div>";
    }
    toast(err.message);
  }
}

document.oninput = (ev) => {
  if (ev.target.id === "home-search") {
    S.homeQuery = ev.target.value;
    const pos = ev.target.selectionStart;
    homeView();
    const inp = $("#home-search");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  }
  if (ev.target.id === "order-search") {
    S.orderQuery = ev.target.value;
    const pos = ev.target.selectionStart;
    if (S.route === "admin") orgPanelView();
    else ordersView();
    const inp = $("#order-search");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  }
  if (["groups", "count", "vipRows", "rowPattern", "generalCapacity", "generalPrice"].includes(ev.target.name))
    S.layoutDirty = true;
};

document.onchange = async (ev) => {
  const id = ev.target.id;
  if (id === "f-vtype") { S.venueTypeFilter = ev.target.value; homeView(); }
  if (id === "f-city") { S.cityFilter = ev.target.value; homeView(); }
  if (id === "f-date") { S.dateFilter = ev.target.value; homeView(); }
  if (id === "f-price") { S.maxPriceFilter = ev.target.value; homeView(); }
  if (id === "f-org") { S.orgFilter = ev.target.value; homeView(); }
  if (id === "f-avail") { S.onlyAvailable = ev.target.checked; homeView(); }

  if (id === "order-event") {
    S.orderEventFilter = ev.target.value;
    if (S.route === "admin") orgPanelView();
    else ordersView();
  }
  if (id === "ev-cat" && S.doc) {
    S.doc.categoryId = ev.target.value;
    const cat = S.data.categories.find((c) => c.id === S.doc.categoryId);
    const subSel = $("#ev-sub");
    if (subSel) {
      subSel.innerHTML =
        '<option value="">بدون زیردسته</option>' +
        (cat?.subs || []).map((s) => "<option>" + esc(s) + "</option>").join("");
      S.doc.subcategory = cat?.subs?.[0] || "";
      subSel.value = S.doc.subcategory;
    }
  }
  if (id === "ev-venue" && S.doc) {
    S.doc.venueId = ev.target.value;
  }
  if ((id === "map-w" || id === "map-h") && S.doc) {
    S.doc.map.width = Math.max(600, Math.min(2400, Number($("#map-w").value) || 720));
    S.doc.map.height = Math.max(300, Math.min(2000, Number($("#map-h").value) || 460));
    paintEditor();
  }
  if (id === "logo-file" && ev.target.files[0] && S.doc) {
    try {
      S.doc.logo = await readImage(ev.target.files[0], 160, "image/png");
      const box = $("#logo-preview-box");
      if (box)
        box.innerHTML =
          '<img src="' +
          esc(S.doc.logo) +
          '" alt=""><span>لوگو ذخیره شد</span>' +
          button("حذف لوگو", "clearLogo", "link");
    } catch (err) {
      toast(err.message);
    }
  }
  if (id === "cover-file" && ev.target.files[0] && S.doc) {
    try {
      S.doc.cover = await readImage(ev.target.files[0], 900, "image/jpeg");
      toast("تصویر کاور رویداد آماده ذخیره است");
    } catch (err) {
      toast(err.message);
    }
  }
  if (id === "org-avatar-file" && ev.target.files[0]) {
    try {
      pendingProfileMedia.avatar = await readImage(ev.target.files[0], 200, "image/png");
      const prev = $("#org-avatar-preview");
      if (prev) prev.src = pendingProfileMedia.avatar;
      toast("تصویر پروفایل انتخاب شد");
    } catch (err) {
      toast(err.message);
    }
  }
  if (id === "org-cover-file" && ev.target.files[0]) {
    try {
      pendingProfileMedia.cover = await readImage(ev.target.files[0], 1000, "image/jpeg");
      toast("تصویر کاور پروفایل انتخاب شد");
    } catch (err) {
      toast(err.message);
    }
  }
  if (id === "venue-cover-file" && ev.target.files[0] && S.venueDoc) {
    try {
      S.venueDoc.cover = await readImage(ev.target.files[0], 1000, "image/jpeg");
      toast("تصویر کاور مکان انتخاب شد");
    } catch (err) {
      toast(err.message);
    }
  }
  if (id === "venue-gallery-files" && ev.target.files.length && S.venueDoc) {
    try {
      const imgs = [];
      for (const f of [...ev.target.files].slice(0, 4)) {
        imgs.push(await readImage(f, 800, "image/jpeg"));
      }
      S.venueDoc.gallery = imgs;
      toast(fa(imgs.length) + " تصویر گالری آماده ذخیره شد");
    } catch (err) {
      toast(err.message);
    }
  }
  if (ev.target.name === "receipt") {
    const label = $("#file-label");
    if (label)
      label.textContent = ev.target.files[0]
        ? "فایل انتخاب‌شده: " + ev.target.files[0].name
        : "انتخاب تصویر رسید واریز (کلیک کنید)";
  }
  if (id === "import-json" && ev.target.files[0]) {
    try {
      const dump = await ev.target.files[0].text();
      await api("superImport", { dump });
      toast("بکاپ با موفقیت بازیابی شد");
      await load();
    } catch (err) {
      toast(err.message);
    }
  }
};

document.onclick = async (ev) => {
  if (ev.target.closest("[data-secret-logo]")) {
    clearTimeout(logoTimer);
    logoClicks++;
    if (logoClicks >= 5) {
      ev.preventDefault();
      logoClicks = 0;
      location.hash = "manage";
      return;
    }
    logoTimer = setTimeout(() => (logoClicks = 0), 1500);
  }
  const el = ev.target.closest("[data-act]");
  if (!el || (ignoreClick && el.closest(".editor"))) return;
  const parts = el.dataset.act.split(":");
  const a = parts[0],
    k = parts[1],
    k2 = parts[2];

  try {
    if (a === "theme") {
      localStorage.theme = root.dataset.theme =
        root.dataset.theme === "dark" ? "light" : "dark";
      nav();
    }
    if (a === "help")
      modal(
        "راهنمای رزرو در مارکت‌پلیس جایگاه",
        "رویداد دلخواهتان را بر اساس دسته‌بندی، نوع مکان یا تاریخ پیدا کنید، صندلی یا میز را انتخاب کنید و مشخصات را ثبت نمایید. " +
          fa(S.data.settings.holdMinutes) +
          " دقیقه برای ارسال رسید فرصت دارید. پس از تأیید، بلیت دیجیتال دارای QR در «رزروهای من» صادر می‌شود.",
      );
    if (a === "close") dialog.close();
    if (a === "reload") await load();
    if (a === "print") window.print();

    if (a === "filter") {
      S.filter = S.filter === k ? "all" : k;
      S.subFilter = "all";
      homeView();
    }
    if (a === "quickCamp") {
      S.filter = "screening";
      S.subFilter = "سینما کمپ";
      homeView();
    }
    if (a === "profileTab") {
      S.profileTab = k;
      if (S.route === "organizer") organizerProfileView(S.id);
      else if (S.route === "venue") venueProfileView(S.id);
    }
    if (a === "copyProfileLink") {
      await navigator.clipboard.writeText(location.href);
      toast("لینک صفحه اختصاصی کپی شد");
    }
    if (a === "copyCustomUrl") {
      await navigator.clipboard.writeText(parts.slice(1).join(":"));
      toast("لینک اختصاصی کپی شد");
    }
    if (a === "subFilter") {
      S.subFilter = k;
      homeView();
    }
    if (a === "resetFilters") {
      S.filter = "all";
      S.subFilter = "all";
      S.venueTypeFilter = "all";
      S.cityFilter = "all";
      S.dateFilter = "all";
      S.maxPriceFilter = "all";
      S.orgFilter = "all";
      S.onlyAvailable = false;
      S.homeQuery = "";
      homeView();
    }
    if (a === "mineFilter") {
      S.mineFilter = k;
      customerPanel();
    }
    if (a === "orderFilter") {
      S.orderFilter = k;
      if (S.route === "admin") orgPanelView();
      else ordersView();
    }
    if (a === "authMode") {
      S.authMode = k;
      orgAuthView();
    }
    if (a === "orgTab") {
      S.orgTab = k;
      orgPanelView();
    }
    if (a === "venueTab") {
      S.venueTab = k;
      venuePanelView();
    }
    if (a === "superTab") {
      S.superTab = k;
      superAdminView();
    }
    if (a === "myReceipt") {
      const b = S.data.mine.find((x) => x.id === k);
      if (b?.receipt)
        modal(
          "رسید ارسالی",
          '<img class="receipt" src="' + esc(b.receipt) + '" alt="رسید">',
        );
    }
    if (a === "clearLogo" && S.doc) {
      S.doc.logo = "";
      const inp = $("#logo-file");
      if (inp) inp.value = "";
      const box = $("#logo-preview-box");
      if (box) box.innerHTML = "<small class=muted>لوگویی انتخاب نشده است</small>";
    }
    if (a === "day") {
      S.selected.clear();
      S.qty = 1;
      S.day = k;
      eventDetailView(eventById(S.id));
    }
    if (a === "qty") {
      const e = eventById(S.id);
      const rem = Math.max(1, (e.dayCapacity || 0) - (e.takenCount?.[S.day] || 0));
      S.qty = Math.max(1, Math.min(rem, 20, (S.qty || 1) + Number(k)));
      eventDetailView(e);
    }
    if (a === "seat") {
      S.selected.has(k) ? S.selected.delete(k) : S.selected.add(k);
      repaint();
    }
    if (a === "table" && S.doc) {
      S.activeTable = +k;
      const seats = S.doc.map.seats.filter((s) => s.g === +k);
      const off = seats.length && seats.every((s) => S.selected.has(s.id));
      seats.forEach((s) =>
        off ? S.selected.delete(s.id) : S.selected.add(s.id),
      );
      paintEditor();
    }
    if (a === "applyTable" && S.doc) {
      const tbl = (S.doc.map.tables || []).find((t) => t.g === +k);
      if (!tbl) return;
      const shape = $("#tbl-shape").value;
      const cnt = Math.max(1, Math.min(24, Number($("#tbl-count").value) || 4));
      const w = Math.max(56, Math.min(420, Number($("#tbl-w").value) || 86));
      const h = Math.max(56, Math.min(420, Number($("#tbl-h").value) || 86));
      const oldSeats = S.doc.map.seats.filter((s) => s.g === tbl.g);
      const basePrice = oldSeats[0]?.price || 800000;
      const isVip = oldSeats.some((s) => s.vip);
      tbl.shape = shape;
      tbl.w = w;
      tbl.h = h;
      S.doc.map.seats = S.doc.map.seats.filter((s) => s.g !== tbl.g);
      const newSeats = placeTableSeats(tbl, cnt, basePrice, isVip);
      S.doc.map.seats.push(...newSeats);
      S.selected = new Set(newSeats.map((s) => s.id));
      paintEditor();
      toast("تنظیمات میز اعمال شد");
    }
    if (a === "delTable" && S.doc) {
      S.doc.map.tables = (S.doc.map.tables || []).filter((t) => t.g !== +k);
      S.doc.map.seats = S.doc.map.seats.filter((s) => s.g !== +k);
      S.selected.clear();
      S.activeTable = null;
      paintEditor();
      toast("میز و صندلی‌هایش حذف شدند");
    }
    if (a === "addTable" && S.doc) {
      const nextG =
        Math.max(
          -1,
          ...(S.doc.map.tables || []).map((t) => t.g),
          ...S.doc.map.seats.map((s) => s.g),
        ) + 1;
      const cnt = Number($("[name=count]")?.value) || 6;
      const isRect = k === "rect";
      const tbl = {
        g: nextG,
        x: Math.round(S.doc.map.width / 2),
        y: Math.round(S.doc.map.height / 2),
        shape: isRect ? "rect" : "round",
        w: isRect ? 140 : 86,
        h: isRect ? 74 : 86,
      };
      if (!S.doc.map.tables) S.doc.map.tables = [];
      S.doc.map.tables.push(tbl);
      const newSeats = placeTableSeats(tbl, Math.min(cnt, 16), 800000, false);
      S.doc.map.seats.push(...newSeats);
      S.activeTable = nextG;
      S.selected = new Set(newSeats.map((s) => s.id));
      paintEditor();
      toast("میز جدید اضافه شد");
    }
    if (a === "addSeat" && S.doc) {
      const m = S.doc.map;
      const selSeat = [...S.selected]
        .map((sid) => m.seats.find((s) => s.id === sid))
        .filter(Boolean)
        .pop();
      const g = selSeat ? selSeat.g : S.activeTable != null ? S.activeTable : 0;
      const rowSeats = m.seats.filter((s) => s.g === g);
      const nextI = Math.max(-1, ...rowSeats.map((s) => s.i)) + 1;
      const last = selSeat || rowSeats[rowSeats.length - 1] || m.seats[m.seats.length - 1];
      const seat = {
        id: g + "-" + nextI + "-" + Math.random().toString(36).slice(2, 5),
        g,
        i: nextI,
        x: Math.min(m.width - 24, last ? last.x + 46 : Math.round(m.width / 2)),
        y: Math.min(m.height - 24, last ? last.y : Math.round(m.height / 2)),
        price: last?.price || 500000,
        vip: Boolean(last?.vip),
      };
      m.seats.push(seat);
      S.selected = new Set([seat.id]);
      paintEditor();
      toast("صندلی جدید اضافه شد");
    }
    if (a === "delSeats" && S.doc) {
      if (!S.selected.size) return;
      S.doc.map.seats = S.doc.map.seats.filter((s) => !S.selected.has(s.id));
      S.selected.clear();
      paintEditor();
      toast("صندلی‌های انتخاب‌شده حذف شدند");
    }
    if (a === "toggleVip" && S.doc) {
      const seats = S.doc.map.seats.filter((s) => S.selected.has(s.id));
      if (!seats.length) return;
      const makeVip = !seats.every((s) => s.vip);
      seats.forEach((s) => (s.vip = makeVip));
      paintEditor();
      toast(makeVip ? "صندلی‌ها به VIP تبدیل شدند" : "وضعیت VIP برداشته شد");
    }
    if (a === "loadVenueMap" && S.doc) {
      const v = allowedVenuesForEditor().find((x) => x.id === S.doc.venueId);
      if (!v?.defaultMap) return toast("این مکان نقشه پایه ندارد");
      if (!confirm("نقشه فعلی با نقشه پایه مکان انتخابی جایگزین شود؟")) return;
      S.doc.map = structuredClone(v.defaultMap);
      S.doc.seatMode = S.doc.map.type === "general" ? "general" : "mapped";
      S.doc.generalCapacity = S.doc.map.generalCapacity || v.capacity || 50;
      S.doc.generalPrice = S.doc.map.generalPrice || 350000;
      S.selected.clear();
      S.activeTable = null;
      S.layoutDirty = false;
      syncEditor();
      editEventView();
      toast("نقشه پایه مکان بارگذاری شد");
    }
    if (["plus", "minus", "fit"].includes(a)) {
      const m = S.doc?.map || S.venueDoc?.defaultMap || eventById(S.id)?.map;
      if (!m) return;
      S.zoom =
        a === "fit"
          ? Math.min(1, ($(".scroll").clientWidth - 2) / m.width)
          : Math.max(0.15, Math.min(1.5, S.zoom + (a === "plus" ? 0.1 : -0.1)));
      if (S.venueDoc) {
        $("#venue-map-preview").innerHTML = mapView(S.venueDoc.defaultMap, false, [], true);
      } else {
        repaint();
      }
    }
    if (a === "venuePreset" && S.venueDoc) {
      const presets = {
        row: layout("row", 6, 12, { vipRows: 1 }),
        round: layout("round", 6, 8),
        rect: layout("rect", 6, 6, { rowPattern: "4, 2" }),
        general: layout("general", 1, 60, { generalCapacity: 60, generalPrice: 350000 }),
      };
      S.venueDoc.defaultMap = presets[k];
      const cap = k === "general" ? 60 : presets[k].seats.length;
      S.venueDoc.capacity = cap;
      const capInp = $("#save-venue [name=capacity]");
      if (capInp) capInp.value = cap;
      $("#venue-map-preview").innerHTML = mapView(S.venueDoc.defaultMap, false, [], true);
    }
    if (a === "contact")
      modal(
        "مشخصات رزرو",
        "<form id=hold class=stack>" +
          '<label>نام و نام خانوادگی<input required name="name" maxlength=80></label>' +
          '<label>شماره موبایل<input required name="phone" inputmode=tel dir=ltr placeholder="09123456789" maxlength=11></label>' +
          "<small>بعد از ثبت، " +
          fa(S.data.settings.holdMinutes) +
          " دقیقه برای ارسال رسید فرصت دارید.</small><button class=btn>ثبت و ادامه پرداخت</button></form>",
      );
    if (a === "reqVenueAccess") {
      modal(
        "درخواست برگزاری رویداد در مکان",
        '<form id="req-venue-form" class="stack" data-vid="' +
          esc(k) +
          '">' +
          "<small class=muted>توضیح کوتاهی درباره نوع رویداد و تاریخ پیشنهادی برای مالک مکان بنویسید:</small>" +
          '<textarea required name="message" maxlength="300" placeholder="مثلاً اکران فیلم مستقل در غروب دوشنبه‌ها"></textarea>' +
          '<button class="btn">ارسال درخواست همکاری</button></form>',
      );
    }
    if (a === "reviewVenueReq") {
      await api("reviewVenueRequest", { id: k, status: k2 });
      toast(k2 === "approved" ? "درخواست تأیید شد" : "درخواست رد شد");
      await load();
    }
    if (a === "openReport") {
      modal(
        "ثبت گزارش یا شکایت",
        '<form id="report-form" class="stack" data-rtype="' +
          esc(k) +
          '" data-rid="' +
          esc(k2) +
          '">' +
          '<label>شماره تماس شما (اختیاری)<input name="phone" dir="ltr" maxlength="11"></label>' +
          '<label>شرح گزارش یا مشکل<textarea required name="reason" maxlength="400"></textarea></label>' +
          '<button class="btn">ارسال گزارش به مدیریت</button></form>',
      );
    }
    if (a === "checkInTicket") {
      const token = $("#verify-form [name=token]")?.value || "";
      if (!token.trim()) return toast("کد بلیت را وارد کنید");
      await runVerify(token, true);
    }
    if (a === "copy") {
      await navigator.clipboard.writeText(
        eventById(S.data.mine.find((b) => b.id === S.id).event).card,
      );
      toast("شماره کارت کپی شد");
    }
    if (a === "cancel" && confirm("رزرو لغو و صندلی‌ها آزاد شوند؟")) {
      await api("cancel", { id: k || S.id });
      toast("رزرو لغو شد");
      if (S.route === "pay") location.hash = "mine";
      else await load();
    }
    if (a === "logout") {
      await api("logout");
      await load();
    }
    if (a === "superLogout") {
      await api("superLogout");
      await load();
    }
    if (a === "toggleEvent") {
      await api("toggleEvent", { event: k });
      toast("وضعیت فروش رویداد تغییر کرد");
      await load();
    }
    if (a === "dupEvent") {
      await api("duplicateEvent", { event: k });
      toast("نسخه کپی رویداد ساخته شد");
      await load();
    }
    if (a === "delEvent" && confirm("این رویداد حذف شود؟")) {
      await api("deleteEvent", { event: k });
      toast("رویداد حذف شد");
      await load();
    }
    if (a === "superToggleOrg") {
      await api("superToggleOrg", { orgId: k });
      toast("وضعیت حساب به‌روزرسانی شد");
      await load();
    }
    if (a === "superApproveAcc") {
      await api("superApproveAccount", { accountId: k });
      toast("وضعیت تأیید حساب تغییر کرد");
      await load();
    }
    if (a === "superApproveVenue") {
      await api("superApproveVenue", { venueId: k });
      toast("وضعیت تأیید مکان تغییر کرد");
      await load();
    }
    if (a === "superResetPass") {
      const p = prompt("رمز عبور جدید (حداقل ۴ کاراکتر):");
      if (!p) return;
      await api("superResetOrgPass", { orgId: k, password: p });
      toast("رمز عبور تغییر کرد");
    }
    if (a === "superFeature") {
      await api("superFeatureEvent", { event: k });
      await load();
    }
    if (a === "superReport") {
      await api("superReviewReport", { id: k, status: k2 });
      toast("وضعیت گزارش ثبت شد");
      await load();
    }
    if (a === "superExport") {
      const { dump } = await api("superExport");
      downloadBlob(dump, "application/json", "reserve-seat-backup.json");
    }
    if (a === "superResetAll" && confirm("تمام اطلاعات به حالت اولیه بازگردد؟")) {
      await api("superResetAll");
      toast("اطلاعات بازنشانی شد");
      await load();
    }
    if (a === "exportCsv") {
      const src = k === "super" ? S.data.allOrders : S.data.orders;
      const rows = [
        ["کد پیگیری", "نام", "موبایل", "رویداد", "تاریخ", "جایگاه/تعداد", "مبلغ کل", "کارمزد", "خالص", "وضعیت"],
        ...src.map((o) => {
          const ev = eventById(o.event);
          return [
            o.id,
            o.name,
            o.phone,
            ev?.title || o.event,
            o.day,
            ev?.seatMode === "general"
              ? o.qty + " بلیت عمومی"
              : ev
                ? ev.map.seats
                    .filter((s) => JSON.parse(o.seats || "[]").includes(s.id))
                    .map((s) => seatName(ev.map, s))
                    .join(" | ")
                : o.seats,
            o.total,
            o.platformFee || 0,
            o.organizerNet ?? o.total,
            states[o.state] || o.state,
          ];
        }),
      ];
      downloadCsv(rows, "orders.csv");
    }
    if (
      a === "review" &&
      confirm(
        k === "confirmed"
          ? "واریز را بررسی کرده‌اید و بلیط صادر شود؟"
          : "رسید رد و صندلی‌ها آزاد شوند؟",
      )
    ) {
      const reason = k === "rejected" ? $("#reject-reason")?.value || "" : "";
      await api("review", { id: S.id, state: k, reason });
      toast(k === "confirmed" ? "رزرو تأیید و بلیط صادر شد" : "رسید رد شد");
      location.hash = S.data.superAdmin && !S.data.admin ? "manage" : "orders";
    }
    if (a === "add") calendar(S.data.today);
    if (a === "month") calendar(k);
    if (a === "pick") {
      S.doc.days = [...new Set([...S.doc.days, k])].sort();
      dates();
      dialog.close();
    }
    if (a === "remove") {
      S.doc.days = S.doc.days.filter((d) => d !== k);
      dates();
    }
    if (a === "type" || a === "build") {
      syncEditor();
      const expanded = $("details").open;
      const type = k || S.doc.map.type;
      if (k && k === S.doc.map.type) return;
      if (!confirm("نقشه و ظرفیت با چیدمان جدید جایگزین شوند؟")) return;

      if (type === "general") {
        const cap = Number($("[name=generalCapacity]")?.value) || S.doc.generalCapacity || 50;
        const price = Number($("[name=generalPrice]")?.value) || S.doc.generalPrice || 350000;
        S.doc.seatMode = "general";
        S.doc.generalCapacity = cap;
        S.doc.generalPrice = price;
        S.doc.map = layout("general", 1, cap, { generalCapacity: cap, generalPrice: price });
      } else if (type === "camp") {
        S.doc.seatMode = "mapped";
        S.doc.map = layout("camp", 3, 28);
      } else {
        const g = $("[name=groups]");
        const c = $("[name=count]");
        if (g && c && (!g.reportValidity() || !c.reportValidity())) return;
        const rowPattern = $("[name=rowPattern]")?.value || "";
        const vipRows = Number($("[name=vipRows]")?.value || 0);
        let groupsVal = Number(g?.value) || 6;
        const countVal = Number(c?.value) || (type === "row" ? 12 : 8);
        if (type !== "row" && rowPattern.trim()) {
          const parsed = parseRowPattern(groupsVal, rowPattern);
          if (parsed.length >= 2)
            groupsVal = parsed.reduce((n, x) => n + x, 0);
        }
        S.doc.seatMode = "mapped";
        S.doc.map = layout(
          type,
          groupsVal,
          Math.min(countVal, type === "row" ? 30 : 20),
          { rowPattern, vipRows },
        );
      }
      S.selected.clear();
      S.activeTable = null;
      S.layoutDirty = false;
      S.zoom = 1;
      editEventView();
      $("details").open = expanded;
    }
    if (a === "all" && S.doc) {
      S.selected = S.selected.size
        ? new Set()
        : new Set(S.doc.map.seats.map((s) => s.id));
      paintEditor();
    }
    if (a === "price" && S.doc) {
      const p = Number(en($("#price").value).replace(/[٬, ]/g, ""));
      if (!Number.isInteger(p) || p < 1 || p > 1e9)
        return toast("قیمت معتبر وارد کنید");
      const seats = S.doc.map.seats.filter((s) => S.selected.has(s.id));
      if (
        new Set([
          ...S.doc.map.seats
            .filter((s) => !S.selected.has(s.id))
            .map((s) => s.price),
          p,
        ]).size > 5
      )
        return toast("حداکثر ۵ سطح قیمت ممکن است");
      seats.forEach((s) => (s.price = p));
      S.selected.clear();
      paintEditor();
      toast("قیمت اعمال شد. برای انتشار ذخیره کنید.");
    }
    if (a === "preview" && S.doc) {
      syncEditor();
      const saved = S.selected;
      const savedTable = S.activeTable;
      S.selected = new Set();
      S.activeTable = null;
      dialog.style.width = "min(860px,96%)";
      modal(
        esc(S.doc.title) || "پیش‌نمایش",
        esc(S.doc.place) + " · " + fa(S.doc.time) + mapView(S.doc.map),
      );
      S.selected = saved;
      S.activeTable = savedTable;
    }
  } catch (err) {
    toast(err.message);
  }
};

document.onsubmit = async (ev) => {
  ev.preventDefault();
  const form = ev.target;
  const values = Object.fromEntries(new FormData(form));
  const submit = form.querySelector("button:not([type=button])");
  if (submit) submit.disabled = true;
  try {
    switch (form.id) {
      case "login":
        await api("login", {
          username: values.username.trim(),
          password: values.password,
        });
        await load();
        break;
      case "register": {
        const roles = [];
        if (form.querySelector("[name=role_org]")?.checked) roles.push("organizer");
        if (form.querySelector("[name=role_venue]")?.checked) roles.push("venueOwner");
        await api("registerAccount", {
          name: values.name,
          username: values.username,
          city: values.city,
          phone: en(values.phone).replace(/[\s-]/g, ""),
          password: values.password,
          roles,
        });
        toast("حساب کاربری با موفقیت ساخته شد");
        await load();
        break;
      }
      case "org-profile-form": {
        const roles = [];
        if (form.querySelector("[name=role_org]")?.checked) roles.push("organizer");
        if (form.querySelector("[name=role_venue]")?.checked) roles.push("venueOwner");
        const urlLogo = String(values.avatarUrl || "").trim();
        await api("updateProfile", {
          name: values.name,
          city: values.city,
          area: values.area,
          bio: values.bio,
          roles,
          avatar:
            pendingProfileMedia.avatar !== undefined
              ? pendingProfileMedia.avatar
              : urlLogo || undefined,
          cover: pendingProfileMedia.cover,
          socials: {
            instagram: values.instagram,
            telegram: values.telegram,
            website: values.website,
          },
        });
        toast("تنظیمات صفحه من ذخیره شد");
        await load();
        break;
      }
      case "save-venue": {
        const v = S.venueDoc;
        v.name = values.name.trim();
        v.type = values.type;
        v.city = values.city.trim();
        v.area = values.area.trim();
        v.address = values.address.trim();
        v.coords = values.coords.trim();
        v.capacity = Number(values.capacity) || 50;
        v.desc = values.desc.trim();
        v.amenities = values.amenitiesText
          .split(/[،,]+/)
          .map((x) => x.trim())
          .filter(Boolean);
        await api("saveVenue", { venue: v });
        toast("اطلاعات مکان ذخیره شد");
        location.hash = "venue-panel";
        break;
      }
      case "req-venue-form":
        await api("requestVenueAccess", {
          venueId: form.dataset.vid,
          message: values.message,
        });
        dialog.close();
        toast("درخواست همکاری برای مالک مکان ارسال شد");
        await load();
        break;
      case "report-form":
        await api("submitReport", {
          targetType: form.dataset.rtype,
          targetId: form.dataset.rid,
          phone: en(values.phone || "").replace(/[\s-]/g, ""),
          reason: values.reason,
        });
        dialog.close();
        toast("گزارش شما برای بررسی مدیر کل ثبت شد");
        break;
      case "verify-form":
        await runVerify(values.token, false);
        break;
      case "superLogin":
        await api("superLogin", values);
        await load();
        break;
      case "superSettings":
        await api("superSettings", values);
        toast("تنظیمات سایت ذخیره شد");
        await load();
        break;
      case "save-categories": {
        const nextCats = S.data.categories.map((c, idx) => ({
          id: c.id,
          name: values["cname_" + idx]?.trim() || c.name,
          icon: values["cicon_" + idx]?.trim() || c.icon,
          subs: String(values["csubs_" + idx] || "")
            .split(/[،,]+/)
            .map((x) => x.trim())
            .filter(Boolean),
        }));
        await api("superSaveCategories", { categories: nextCats });
        toast("دسته‌بندی‌ها ذخیره شدند");
        await load();
        break;
      }
      case "save-commission": {
        const byCategory = {};
        for (const c of S.data.categories) {
          const val = values["catfee_" + c.id];
          if (val !== "" && val != null)
            byCategory[c.id] = { mode: "percent", percent: Number(val), fixed: 0 };
        }
        const byOrganizer = {};
        for (const o of S.data.organizers || []) {
          const val = values["orgfee_" + o.id];
          if (val !== "" && val != null)
            byOrganizer[o.id] = { mode: "percent", percent: Number(val), fixed: 0 };
        }
        await api("superSaveCommission", {
          commission: {
            mode: values.mode,
            percent: Number(values.percent) || 0,
            fixed: Number(values.fixed) || 0,
            byCategory,
            byOrganizer,
          },
        });
        toast("قوانین کارمزد ذخیره شدند");
        await load();
        break;
      }
      case "track": {
        const phone = en(values.phone).replace(/[\s-]/g, "");
        if (!/^09[0-9]{9}$/.test(phone))
          throw Error("شماره موبایل معتبر نیست");
        await api("track", { code: values.code.trim(), phone });
        toast("رزرو پیدا شد و به لیست شما اضافه شد");
        await load();
        break;
      }
      case "hold": {
        const name = values.name.trim();
        const phone = en(values.phone).replace(/[\s-]/g, "");
        if (name.length < 2) throw Error("نام و نام خانوادگی را وارد کنید");
        if (!/^09[0-9]{9}$/.test(phone))
          throw Error("شماره موبایل معتبر نیست");
        const evObj = eventById(S.id);
        const b = await api("hold", {
          name,
          phone,
          event: S.id,
          rev: evObj.rev,
          day: S.day,
          seats: evObj.seatMode === "general" ? [] : [...S.selected],
          qty: evObj.seatMode === "general" ? S.qty : S.selected.size,
        });
        dialog.close();
        location.hash = "pay/" + b.id;
        break;
      }
      case "upload": {
        const file = form.receipt.files[0];
        if (!file) throw Error("تصویر رسید واریز را انتخاب کنید");
        const receipt = await readImage(file);
        await api("upload", { id: S.id, receipt });
        location.hash = "mine";
        toast("رسید برای بررسی ارسال شد");
        break;
      }
      case "save":
        syncEditor();
        if (!S.doc.days.length) throw Error("تاریخ را با «افزودن روز» ثبت کنید");
        if (S.doc.days.every((d) => !openDay(S.doc, d)))
          throw Error("تاریخ یا ساعت انتخاب‌شده گذشته است");
        if (!/^[0-9]{16}$/.test(S.doc.card))
          throw Error("شماره کارت باید ۱۶ رقم باشد");
        if (!S.doc.holder) throw Error("نام صاحب حساب را وارد کنید");
        if (S.doc.seatMode === "general") {
          if (!S.doc.generalCapacity || S.doc.generalCapacity < 1)
            throw Error("ظرفیت پذیرش عمومی را وارد کنید");
        } else if (!S.doc.map.seats.length) {
          throw Error("حداقل یک صندلی در نقشه سالن لازم است");
        }
        if (!S.doc.locked && S.layoutDirty)
          throw Error("ابتدا «ساخت مجدد نقشه / به‌روزرسانی» را بزنید");
        await api("save", { event: S.id, doc: S.doc });
        location.hash = S.data.superAdmin && !S.data.admin ? "manage" : "admin";
        toast("رویداد منتشر شد");
        break;
    }
  } catch (err) {
    if (dialog.open) {
      let msg = dialog.querySelector(".note");
      if (!msg) {
        msg = document.createElement("div");
        msg.className = "note";
        form.prepend(msg);
      }
      msg.textContent = err.message;
      if (err.message.includes("رزرو شده")) {
        await load();
        toast(err.message);
      }
    } else toast(err.message);
  } finally {
    if (submit) submit.disabled = false;
  }
};

function calendar(d) {
  dialog.style.width = "";
  const format = new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", {
    day: "numeric",
    timeZone: "UTC",
  });
  const dayNum = Number(en(format.format(new Date(d)))) || 1;
  const first = Date.parse(d) - (dayNum - 1) * 86400000;
  const iso = (i) => new Date(first + i * 86400000).toISOString().slice(0, 10);
  const heading = new Date(first).toLocaleDateString("fa-IR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  let html =
    "<div class=calendar>" +
    ["ش", "ی", "د", "س", "چ", "پ", "ج"]
      .map((t) => "<b>" + t + "</b>")
      .join("") +
    "<span></span>".repeat((new Date(first).getUTCDay() + 1) % 7);
  let i = 0;
  do {
    const dayStr = iso(i);
    html += button(
      fa(i + 1),
      "pick:" + dayStr,
      "chip " + (S.doc.days.includes(dayStr) ? "on" : ""),
      dayStr < S.data.today ? "disabled" : "",
    );
    i++;
  } while (i < 35 && en(format.format(new Date(iso(i)))) !== "1");
  modal(
    "انتخاب روز اجرا",
    row(
      button(
        "→",
        "month:" + iso(-1),
        "icon",
        iso(-1) < S.data.today ? "disabled" : "",
      ),
      "<b>" + heading + "</b>" + button("←", "month:" + iso(i), "icon"),
    ) +
      html +
      "</div>",
  );
}
