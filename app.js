import { layout, parseRowPattern, placeTableSeats } from "./layout.js";
// برای اتصال به سرور Node.js (server.js)، خط زیر را به "./api.js" تغییر دهید:
import { api } from "./browser.js";

const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog"),
  root = document.documentElement;
const esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  fa = (s) => String(s).replace(/[0-9]/g, (n) => "۰۱۲۳۴۵۶۷۸۹"[n]),
  en = (s) => String(s).replace(/[۰-۹٠-٩]/g, (n) => String(n.charCodeAt(0) % 16)),
  money = (n) => Number(n || 0).toLocaleString("fa-IR"),
  date = (d) =>
    new Date(d + "T12:00:00Z").toLocaleDateString("fa-IR", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  openDay = (e, d) => Date.parse(d + "T" + e.time + ":00+03:30") > Date.now();
const logo =
  '<svg width="38" height="38" viewBox="0 0 38 38"><rect x="7" y="2" width="24" height="21" rx="7" fill="#fa5828"/><path d="M3 18V23Q3 29 9 29H29Q35 29 35 23V18M10 30V35M28 30V35" stroke="#fa5828" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';

let data,
  filter = "همه",
  homeQuery = "",
  mineFilter = "all",
  orderFilter = "all",
  orderEventFilter = "all",
  orderQuery = "",
  authMode = "login",
  superTab = "overview",
  day,
  selected = new Set(),
  activeTable = null,
  layoutDirty = false,
  doc,
  timer,
  notice,
  route,
  id,
  zoom = 1,
  logoClicks = 0,
  logoTimer;

const categories = ["موسیقی", "تئاتر", "نشست", "سایر", "فیلم"],
  colors = ["purple", "green", "gold", "blue", "pink"],
  states = {
    held: "در انتظار پرداخت",
    pending: "در انتظار تأیید",
    confirmed: "تأیید شده",
    rejected: "رد شده",
  },
  stateClass = {
    held: "warn",
    pending: "hot",
    confirmed: "ok",
    rejected: "err",
  };

const event = (k) =>
    data.events.find((e) => e.id === k) ||
    data.allEvents?.find((e) => e.id === k),
  button = (text, act, cls = "chip", attr = "") =>
    '<button type="button" class="' +
    cls +
    '" data-act="' +
    act +
    '" ' +
    attr +
    ">" +
    text +
    "</button>",
  link = (text, url, cls = "chip") =>
    '<a class="' + cls + '" href="#' + url + '">' + text + "</a>",
  row = (x, y, cls = "") => '<div class="row ' + cls + '">' + x + y + "</div>",
  title = (x, y = "") => row("<h1>" + x + "</h1>", y, "top"),
  key = (c, t) => '<span class="key ' + c + '">' + t + "</span>",
  badge = (t, cls = "") => '<span class="badge ' + cls + '">' + t + "</span>",
  input = (t, n, v = "", attrs = "") =>
    "<label>" +
    t +
    '<input required name="' +
    n +
    '" value="' +
    esc(v) +
    '" ' +
    attrs +
    "></label>";

function toast(t) {
  let el = $("#toast");
  el.textContent = t;
  el.hidden = false;
  clearTimeout(notice);
  notice = setTimeout(() => (el.hidden = true), 4000);
}

function readImage(file, maxW = 1200, type = "image/jpeg") {
  if (!file.type.startsWith("image/"))
    return Promise.reject(Error("فقط فایل تصویری مجاز است"));
  if (file.size > 5 * 1024 * 1024)
    return Promise.reject(Error("حجم تصویر نباید بیشتر از ۵ مگابایت باشد"));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("خطا در خواندن فایل"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(
          type === "image/png"
            ? canvas.toDataURL("image/png")
            : canvas.toDataURL(type, 0.82),
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function qrSvg(text) {
  const n = 21;
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const finder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const inFinder = (r, c, fr, fc) => {
    const dr = r - fr,
      dc = c - fc;
    return (
      dr === 0 ||
      dr === 6 ||
      dc === 0 ||
      dc === 6 ||
      (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
    );
  };
  let rects = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let on = false;
      if (r < 7 && c < 7) on = inFinder(r, c, 0, 0);
      else if (r < 7 && c >= n - 7) on = inFinder(r, c, 0, n - 7);
      else if (r >= n - 7 && c < 7) on = inFinder(r, c, n - 7, 0);
      else if (!finder(r, c)) {
        h ^= (r * 31 + c * 17) & 255;
        h = Math.imul(h, 16777619);
        on = ((h >>> 16) & 1) === 1;
      }
      if (on) rects += `<rect x="${c}" y="${r}" width="1" height="1"/>`;
    }
  }
  return `<svg viewBox="0 0 ${n} ${n}" fill="#172139">${rects}</svg>`;
}

function downloadCsv(rows, filename) {
  const safe = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const csv = "\uFEFF" + rows.map((r) => r.map(safe).join(",")).join("\n");
  downloadBlob(csv, "text/csv;charset=utf-8", filename);
}

function downloadBlob(content, type, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function art(cat, wide = false) {
  const n = Math.max(0, categories.indexOf(cat)),
    [bg, c, d] = [
      ["#192138", "#ff6837", "#ac99ff"],
      ["#4c2041", "#ffbb75", "#e573a2"],
      ["#0d4948", "#b3d96b", "#55c6ae"],
      ["#26204c", "#8ae5db", "#839cff"],
    ][n % 4];
  let paths = "";
  for (let i = 0; i < 38; i++)
    paths +=
      '<path d="M-20 ' +
      i * 4 +
      " C160 " +
      (250 + i * 3 - n * 40) +
      " 260 " +
      (-140 + i * 6 + n * 55) +
      " 400 " +
      (30 + i * 4) +
      " S600 " +
      (170 - i * 3) +
      ' 630 100" stroke="' +
      d +
      '" stroke-width="1.7" fill="none"/>';
  return (
    '<svg aria-hidden="true" viewBox="0 0 600 180" preserveAspectRatio="' +
    (wide ? "none" : "xMidYMid slice") +
    '" style="background:' +
    bg +
    '"><circle cx="' +
    (wide ? 195 : 242 + n * 65) +
    '" cy="86" r="65" fill="' +
    c +
    '"/>' +
    paths +
    "</svg>"
  );
}

function nav() {
  const dark = root.dataset.theme === "dark";
  const siteTitle = data?.settings?.siteTitle || "جایگاه";
  document.title = siteTitle + " | رزرو صندلی";
  $("header").innerHTML =
    "<nav>" +
    '<a class="logo" href="#" data-secret-logo="1">' +
    logo +
    esc(siteTitle) +
    "</a>" +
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
    link("پنل برگزارکننده", "admin") +
    "</div></nav>";
}

function presenterView(e) {
  const name = e?.presenter || e?.ownerName;
  if (!name && !e?.logo) return "";
  return (
    '<div class="presenter">' +
    (e.logo ? '<img src="' + esc(e.logo) + '" alt="' + esc(name || "") + '">' : "") +
    (name ? "<b>" + esc(name) + "</b>" : "") +
    "</div>"
  );
}

function home() {
  const q = homeQuery.trim().toLowerCase();
  const visible = data.events
    .filter(
      (e) =>
        !e.paused &&
        e.days.some((d) => openDay(e, d)) &&
        (filter === "همه" || filter === e.category) &&
        (!q ||
          e.title.toLowerCase().includes(q) ||
          e.place.toLowerCase().includes(q) ||
          (e.presenter || e.ownerName || "").toLowerCase().includes(q)),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured));
  main.innerHTML =
    '<section class="hero home">' +
    art("موسیقی", true) +
    "<h1>" +
    esc(data.settings.heroTitle) +
    "</h1><p>" +
    esc(data.settings.heroSub) +
    "</p></section>" +
    title(
      "رویدادهای پیش رو",
      "<div class=tabs>" +
        ["همه", ...new Set(data.events.map((e) => e.category).reverse())]
          .map((t) =>
            button(t, "filter:" + esc(t), "chip " + (filter === t ? "on" : "")),
          )
          .join("") +
        "</div>",
    ) +
    '<div class="toolbar"><input id="home-search" type="search" placeholder="جستجوی رویداد، سالن یا ارائه‌دهنده..." value="' +
    esc(homeQuery) +
    '"></div>' +
    "<div class=cards>" +
    visible
      .map((e) => {
        const ds = e.days.filter((d) => openDay(e, d));
        const minPrice = e.map.seats.length
          ? Math.min(...e.map.seats.map((s) => s.price))
          : 0;
        return link(
          art(e.category) +
            "<div class=pad>" +
            presenterView(e) +
            "<small>" +
            (e.featured ? badge("پیشنهاد ویژه", "hot") + " " : "") +
            date(ds[0]) +
            (ds.length > 1 ? " و " + fa(ds.length - 1) + " روز دیگر" : "") +
            " · " +
            esc(e.place) +
            "</small><h2>" +
            esc(e.title) +
            "</h2>" +
            row(
              "<small>از " + money(minPrice) + " تومان</small>",
              "<b class=accent>انتخاب صندلی　←</b>",
            ) +
            "</div>",
          "book/" + e.id,
          "card",
        );
      })
      .join("") +
    "</div>" +
    (!visible.length ? "<p class=muted>فعلاً اجرایی با این مشخصات پیدا نشد.</p>" : "");
}

const seatName = (m, s) => {
    const prefix = m.tables?.some((t) => t.g === s.g) || m.type !== "row" ? "میز " : "ردیف ";
    return prefix + fa(s.g + 1) + "، صندلی " + fa(s.i + 1) + (s.vip ? " ★ VIP" : "");
  },
  prices = (m) =>
    [...new Set(m.seats.map((s) => s.price))].sort((a, b) => b - a);

function mapView(m, edit = false, taken = []) {
  const ps = prices(m),
    color = (s) => colors[ps.indexOf(s.price)],
    pos = (s, extra = "") =>
      'style="left:' + s.x + "px;top:" + s.y + "px;" + extra + '"',
    locked = edit && doc.locked;

  let rowLabels = "";
  if (m.type === "row") {
    const byRow = new Map();
    for (const s of m.seats) {
      if (m.tables?.some((t) => t.g === s.g)) continue;
      if (!byRow.has(s.g)) byRow.set(s.g, []);
      byRow.get(s.g).push(s);
    }
    for (const [g, list] of byRow) {
      const maxX = Math.max(...list.map((s) => s.x));
      const avgY = Math.round(list.reduce((n, s) => n + s.y, 0) / list.length);
      rowLabels +=
        '<span class=label style="left:' +
        (maxX + 34) +
        "px;top:" +
        avgY +
        'px">' +
        fa(g + 1) +
        "</span>";
    }
  }

  const hasVip = m.seats.some((s) => s.vip);

  return (
    '<div class="scroll ' +
    (edit && !locked ? "editor" : "") +
    '"><div class=map style="width:' +
    m.width +
    "px;height:" +
    m.height +
    "px;zoom:" +
    zoom +
    '"><div class=stage>صحنه</div>' +
    (m.tables || [])
      .map((t) => {
        const tSeats = m.seats.filter((s) => s.g === t.g);
        const allSel = tSeats.length && tSeats.every((s) => selected.has(s.id));
        const isChosen = (edit && activeTable === t.g) || allSel;
        const tw = t.w || 86,
          th = t.h || 86;
        return button(
          "میز " + fa(t.g + 1),
          "table:" + t.g,
          "table " +
            (t.shape === "rect" ? "rect " : "") +
            (isChosen ? "chosen" : ""),
          pos(t, "width:" + tw + "px;height:" + th + "px;") +
            (!edit || locked ? " disabled" : ""),
        );
      })
      .join("") +
    rowLabels +
    m.seats
      .map((s) => {
        const off = taken.includes(s.id),
          sel = selected.has(s.id),
          label =
            seatName(m, s) +
            "، " +
            money(s.price) +
            " تومان" +
            (off ? "، رزرو شده" : "");
        return button(
          off ? "×" : sel ? "✓" : fa(s.i + 1),
          "seat:" + s.id,
          "seat " +
            (s.vip ? "vip " : "") +
            (off ? "taken" : sel ? "selected" : color(s)),
          pos(s) +
            ' title="' +
            label +
            '" aria-label="' +
            label +
            '" aria-pressed="' +
            sel +
            '" ' +
            (off || locked ? "disabled" : ""),
        );
      })
      .join("") +
    '</div></div><hr><div class="row wrap">' +
    ps.map((p, i) => key(colors[i], money(p) + " تومان")).join("") +
    (hasVip ? key("vip-key", "صندلی VIP") : "") +
    key("selected", "انتخاب شما") +
    (edit ? "" : key("taken", "رزرو شده")) +
    "</div>"
  );
}

const controls = () =>
  "<div class=flex>" +
  button("＋", "plus", "icon") +
  button(fa(Math.round(zoom * 100)) + "٪", "fit", "link") +
  button("−", "minus", "icon") +
  "</div>";

function book(e) {
  if (e.paused)
    return (main.innerHTML =
      '<div class="panel stack"><h2>فروش این رویداد موقتاً متوقف شده است</h2>' +
      link("بازگشت به رویدادها", "") +
      "</div>");
  const ds = e.days.filter((d) => openDay(e, d));
  if (!ds.length) return (main.textContent = "مهلت رزرو تمام شده است");
  if (!ds.includes(day)) day = ds[0];
  const seats = e.map.seats.filter((s) => selected.has(s.id));
  main.innerHTML =
    "<section class=hero>" +
    art(e.category, true) +
    presenterView(e) +
    "<h1>" +
    esc(e.title) +
    "</h1><p>" +
    esc(e.place) +
    "　 ·　 ساعت " +
    fa(e.time) +
    "</p>" +
    (e.desc ? "<p>" + esc(e.desc) + "</p>" : "") +
    "</section>" +
    row(
      '<div class="flex wrap"><h3>انتخاب روز</h3>' +
        ds
          .map((d) =>
            button(date(d), "day:" + d, "chip " + (day === d ? "on" : "")),
          )
          .join("") +
        "</div>",
      "<small>مرحله ۱ از ۲　 /　 انتخاب صندلی</small>",
      "top",
    ) +
    '<div class=grid><section class="panel stack">' +
    row("<h2>انتخاب صندلی</h2>", controls()) +
    mapView(e.map, false, e.busy[day]) +
    '</section><aside class="panel stack sticky">' +
    row("<h2>خلاصه رزرو</h2>", "<b>" + fa(seats.length) + " صندلی</b>") +
    "<hr>" +
    date(day) +
    " · " +
    fa(e.time) +
    '<div class="stack list">' +
    (seats
      .map((s) =>
        row(
          button("×　" + seatName(e.map, s), "seat:" + s.id, "link"),
          "<b>" + money(s.price) + "</b>",
          "soft",
        ),
      )
      .join("") || "<small>صندلی دلخواهت را از روی نقشه انتخاب کن.</small>") +
    "</div><hr>" +
    row(
      "مبلغ کل",
      "<b>" + money(seats.reduce((n, s) => n + s.price, 0)) + " تومان</b>",
    ) +
    button("ادامه رزرو　←", "contact", "btn", seats.length ? "" : "disabled") +
    "<center class=muted>پرداخت از طریق کارت‌به‌کارت</center></aside></div>";
}

function details(b) {
  const e = event(b.event);
  if (!e) return "<small>کد پیگیری <bdi>" + esc(b.id) + "</bdi></small>";
  return (
    presenterView(e) +
    "<h2>" +
    esc(e.title) +
    "</h2><small>" +
    esc(b.exactPlace || e.place) +
    " · " +
    date(b.day) +
    " · ساعت " +
    fa(e.time) +
    "</small><div class=soft>" +
    e.map.seats
      .filter((s) => JSON.parse(b.seats).includes(s.id))
      .map((s) => seatName(e.map, s))
      .join(" / ") +
    "</div>" +
    row("مبلغ کل", "<b>" + money(b.total) + " تومان</b>") +
    "<small>کد پیگیری　<bdi>" +
    esc(b.id) +
    "</bdi></small>"
  );
}

function payment(b) {
  if (!b || !["held", "rejected"].includes(b.state)) return customerPanel();
  const e = event(b.event);
  main.innerHTML =
    title(
      b.state === "rejected" ? "ارسال مجدد رسید" : "تکمیل رزرو",
      "<small>مرحله ۲ از ۲　 /　 پرداخت و ارسال رسید</small>",
    ) +
    '<div class=grid><form id=upload class="panel stack"><h2>پرداخت کارت‌به‌کارت</h2>' +
    (b.state === "rejected" && b.reason
      ? "<div class=note>دلیل رد رسید قبلی: " + esc(b.reason) + "</div>"
      : "") +
    (e.card
      ? "<p>مبلغ " +
        money(b.total) +
        " تومان را به کارت زیر واریز کنید و تصویر رسید را بفرستید.</p>"
      : "<div class=note>شماره کارت مقصد برای این رویداد ثبت نشده است.</div>") +
    "<div class=bank>کارت مقصد<div class=number dir=ltr>" +
    (e.card ? fa(e.card.match(/.{4}/g).join(" ")) : "•••• •••• •••• ••••") +
    "</div>" +
    row(
      "به نام " + esc(e.holder || "نامشخص"),
      e.card ? button("کپی شماره کارت", "copy", "") : "",
    ) +
    '</div><label class=upload><span id=file-label>انتخاب تصویر رسید واریز (کلیک کنید)</span><input type=file name=receipt accept="image/*" required></label><button class=btn>ارسال رسید و ثبت نهایی</button></form><aside class="panel stack">' +
    details(b) +
    (b.state === "held"
      ? "<div class=note>مهلت ارسال رسید　<b id=clock></b></div>"
      : "") +
    "<small>بعد از ارسال رسید، وضعیت رزرو و بلیط دیجیتال از پنل مشتری قابل پیگیری است.</small>" +
    (b.state === "held"
      ? button("لغو و آزاد کردن صندلی‌ها", "cancel:" + b.id, "link")
      : link("بازگشت به پنل مشتری", "mine", "link")) +
    "</aside></div>";
  if (b.state === "held") {
    function tick() {
      let n = Math.ceil((b.expires - Date.now()) / 1000);
      if (n <= 0) {
        clearInterval(timer);
        toast("مهلت پرداخت تمام شد");
        location.hash = "mine";
        return;
      }
      const el = $("#clock");
      if (el)
        el.textContent = fa(
          Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"),
        );
    }
    timer = setInterval(tick, 1000);
    tick();
  }
}

function customerPanel() {
  const list = data.mine.filter(
    (b) => mineFilter === "all" || b.state === mineFilter,
  );
  const counts = {
    all: data.mine.length,
    confirmed: data.mine.filter((b) => b.state === "confirmed").length,
    pending: data.mine.filter((b) => b.state === "pending").length,
    held: data.mine.filter((b) => b.state === "held").length,
    rejected: data.mine.filter((b) => b.state === "rejected").length,
  };
  main.innerHTML =
    title(
      "پنل مشتری و رزروهای من",
      "<div class=flex>" +
        button("به‌روزرسانی", "reload") +
        link("مشاهده رویدادها", "") +
        "</div>",
    ) +
    '<div class="panel stack" style="margin-bottom:22px"><div class="row"><div><h3>پیگیری رزرو با کد پیگیری</h3><small>اگر در مرورگر یا دستگاه دیگری رزرو کرده‌اید، با کد پیگیری و شماره موبایل آن را اضافه کنید.</small></div></div>' +
    '<form id="track" class="toolbar" style="margin-bottom:0">' +
    '<input required name="code" placeholder="کد پیگیری (مثلاً a1b2c3d4)" dir="ltr">' +
    '<input required name="phone" inputmode="tel" dir="ltr" maxlength="11" placeholder="شماره موبایل (0912...)">' +
    '<button class="btn">جستجو و نمایش رزرو</button></form></div>' +
    '<div class="tabs" style="margin-bottom:18px">' +
    [
      ["all", "همه"],
      ["confirmed", "تأیید شده"],
      ["pending", "در انتظار تأیید"],
      ["held", "در انتظار پرداخت"],
      ["rejected", "رد شده"],
    ]
      .map(([k, lbl]) =>
        button(
          lbl + " (" + fa(counts[k]) + ")",
          "mineFilter:" + k,
          "chip " + (mineFilter === k ? "on" : ""),
        ),
      )
      .join("") +
    "</div>" +
    "<div class=cards>" +
    list
      .map(
        (b) =>
          '<article class="panel stack">' +
          row(
            badge(states[b.state], stateClass[b.state]),
            "<bdi>" + esc(b.phone) + "</bdi>",
          ) +
          details(b) +
          "<b>" +
          esc(b.name) +
          "</b>" +
          (b.state === "rejected" && b.reason
            ? "<div class=note>علت رد: " + esc(b.reason) + "</div>"
            : "") +
          (b.state === "held"
            ? '<div class="pair">' +
              link("ادامه پرداخت", "pay/" + b.id, "btn") +
              button("لغو رزرو", "cancel:" + b.id, "chip danger") +
              "</div>"
            : b.state === "confirmed"
              ? '<div class="pair">' +
                link("مشاهده و چاپ بلیط", "ticket/" + b.id, "btn") +
                (b.receipt ? button("رسید ارسالی", "myReceipt:" + b.id) : "") +
                "</div>"
              : b.state === "rejected"
                ? link("ارسال مجدد رسید", "pay/" + b.id, "btn")
                : b.receipt
                  ? button("مشاهده رسید ارسالی", "myReceipt:" + b.id)
                  : "") +
          "</article>",
      )
      .join("") +
    "</div>" +
    (!list.length
      ? '<div class="panel muted">رزروی در این بخش ثبت نشده است.</div>'
      : "");
}

function ticketView(b) {
  if (!b || b.state !== "confirmed") return customerPanel();
  const e = event(b.event);
  if (!e) return customerPanel();
  main.innerHTML =
    '<div class="no-print">' +
    title(
      "بلیط دیجیتال",
      '<div class="flex">' +
        link("بازگشت به پنل مشتری", "mine") +
        button("چاپ / ذخیره PDF", "print", "btn") +
        "</div>",
    ) +
    "</div>" +
    '<article class="panel stack ticket">' +
    row(
      "<div>" +
        badge("تأیید شده و معتبر", "ok") +
        presenterView(e) +
        "<h1 style='margin-top:8px'>" +
        esc(e.title) +
        "</h1><small>" +
        esc(b.exactPlace || e.place) +
        " · " +
        date(b.day) +
        " · ساعت " +
        fa(e.time) +
        "</small></div>",
      '<div class="qr">' + qrSvg(b.id + "|" + b.phone + "|" + b.event) + "</div>",
    ) +
    "<hr>" +
    '<div class="pair">' +
    "<div class=soft><small>نام دارنده بلیط</small><div><b>" +
    esc(b.name) +
    "</b></div></div>" +
    "<div class=soft><small>شماره موبایل</small><div><b dir=ltr>" +
    esc(b.phone) +
    "</b></div></div>" +
    "<div class=soft><small>کد پیگیری</small><div><bdi><b>" +
    esc(b.id) +
    "</b></bdi></div></div>" +
    "<div class=soft><small>مبلغ پرداخت‌شده</small><div><b>" +
    money(b.total) +
    " تومان</b></div></div>" +
    "</div>" +
    "<div class=soft><small>صندلی‌ها</small><div><b>" +
    e.map.seats
      .filter((s) => JSON.parse(b.seats).includes(s.id))
      .map((s) => seatName(e.map, s))
      .join(" / ") +
    "</b></div></div>" +
    "<small class=muted>لطفاً هنگام ورود به سالن، این بلیط یا کد پیگیری خود را به مسئول پذیرش ارائه دهید.</small>" +
    "</article>";
}

function ordersView() {
  const myEvents = data.events.filter(
    (e) => !data.organizer || e.owner === data.organizer.id,
  );
  const q = orderQuery.trim().toLowerCase();
  const list = data.orders.filter(
    (b) =>
      (orderFilter === "all" || b.state === orderFilter) &&
      (orderEventFilter === "all" || b.event === orderEventFilter) &&
      (!q ||
        b.name.toLowerCase().includes(q) ||
        b.phone.includes(q) ||
        b.id.toLowerCase().includes(q)),
  );
  main.innerHTML =
    title(
      "مدیریت رزروها",
      '<div class="flex wrap">' +
        button("به‌روزرسانی", "reload") +
        button("خروجی اکسل (CSV)", "exportCsv:org") +
        link("بازگشت به پنل برگزارکننده", "admin") +
        "</div>",
    ) +
    '<div class="toolbar">' +
    '<input id="order-search" type="search" placeholder="جستجوی نام، موبایل یا کد پیگیری..." value="' +
    esc(orderQuery) +
    '">' +
    '<select id="order-event">' +
    '<option value="all">همه رویدادها</option>' +
    myEvents
      .map(
        (e) =>
          '<option value="' +
          esc(e.id) +
          '" ' +
          (orderEventFilter === e.id ? "selected" : "") +
          ">" +
          esc(e.title) +
          "</option>",
      )
      .join("") +
    "</select></div>" +
    '<div class="tabs" style="margin-bottom:18px">' +
    [
      ["all", "همه"],
      ["pending", "در انتظار تأیید"],
      ["confirmed", "تأیید شده"],
      ["held", "در انتظار پرداخت"],
      ["rejected", "رد شده"],
    ]
      .map(([k, lbl]) =>
        button(
          lbl,
          "orderFilter:" + k,
          "chip " + (orderFilter === k ? "on" : ""),
        ),
      )
      .join("") +
    "</div>" +
    "<div class=cards>" +
    list
      .map(
        (b) =>
          '<article class="panel stack">' +
          row(
            badge(states[b.state], stateClass[b.state]),
            "<bdi>" + esc(b.phone) + "</bdi>",
          ) +
          details(b) +
          esc(b.name) +
          (b.reason ? "<small class=muted>یادداشت: " + esc(b.reason) + "</small>" : "") +
          (b.state !== "held"
            ? link("بررسی رسید و وضعیت", "receipt/" + b.id, "btn")
            : button("آزادسازی صندلی‌ها", "cancel:" + b.id, "chip danger")) +
          "</article>",
      )
      .join("") +
    "</div>" +
    (!list.length ? '<div class="panel muted">رزروی با این فیلتر یافت نشد.</div>' : "");
}

function adminPage() {
  const myEvents = data.events.filter(
    (e) => !data.organizer || e.owner === data.organizer.id,
  );
  const confirmed = data.orders.filter((b) => b.state === "confirmed");
  const pendingCount = data.orders.filter((b) => b.state === "pending").length;
  const soldSeats = confirmed.reduce(
    (n, b) => n + JSON.parse(b.seats).length,
    0,
  );
  const revenue = confirmed.reduce((n, b) => n + b.total, 0);

  main.innerHTML =
    title(
      "پنل برگزارکننده" + (data.organizer ? " · " + esc(data.organizer.name) : ""),
      '<div class="flex wrap">' +
        button("خروج", "logout", "link") +
        link("مدیریت رزروها (" + fa(pendingCount) + ")", "orders") +
        link("＋ ساخت رویداد", "edit", "btn") +
        "</div>",
    ) +
    '<div class="stats" style="margin-bottom:22px">' +
    '<div class="panel kpi"><small>رویدادهای من</small><b>' +
    fa(myEvents.length) +
    "</b></div>" +
    '<div class="panel kpi"><small>در انتظار تأیید</small><b>' +
    fa(pendingCount) +
    "</b></div>" +
    '<div class="panel kpi"><small>صندلی‌های فروخته‌شده</small><b>' +
    fa(soldSeats) +
    "</b></div>" +
    '<div class="panel kpi"><small>درآمد تأییدشده</small><b>' +
    money(revenue) +
    " تومان</b></div></div>" +
    "<div class=stack>" +
    myEvents
      .map((e) => {
        const evOrders = data.orders.filter((o) => o.event === e.id);
        const evSold = evOrders
          .filter((o) => o.state !== "rejected")
          .reduce((n, o) => n + JSON.parse(o.seats).length, 0);
        const evTotalCap = e.map.seats.length * Math.max(1, e.days.length);
        return row(
          "<div><div class=flex>" +
            "<h2>" +
            esc(e.title) +
            "</h2>" +
            (e.paused ? badge("متوقف", "err") : badge("فعال", "ok")) +
            (e.featured ? badge("ویژه", "hot") : "") +
            "</div><small>" +
            esc(e.place) +
            " · " +
            fa(e.map.seats.length) +
            " صندلی · " +
            fa(e.days.length) +
            " روز · فروش: " +
            fa(evSold) +
            " از " +
            fa(evTotalCap) +
            "</small></div>",
          '<div class="flex wrap">' +
            link("نمایش", "book/" + e.id) +
            link("ویرایش سالن", "edit/" + e.id, "btn") +
            button(e.paused ? "فعال‌سازی" : "توقف فروش", "toggleEvent:" + e.id) +
            button("کپی", "dupEvent:" + e.id) +
            button("حذف", "delEvent:" + e.id, "chip danger") +
            "</div>",
          "panel",
        );
      })
      .join("") +
    (!myEvents.length ? '<div class="panel muted">هنوز رویدادی نساخته‌اید.</div>' : "") +
    "</div>";
}

function edit() {
  if (!doc) {
    layoutDirty = false;
    activeTable = null;
    doc = event(id)
      ? structuredClone(event(id))
      : {
          title: "",
          place: "",
          area: "",
          hidePlace: false,
          time: "20:00",
          days: [],
          category: "موسیقی",
          presenter: data.organizer?.name || "",
          logo: "",
          desc: "",
          card: "",
          holder: data.organizer?.name || "",
          paused: false,
          map: layout("row", 6, 12, { vipRows: 1 }),
        };
    if (!doc.map.tables) doc.map.tables = [];
  }
  const m = doc.map,
    isRow = m.type === "row",
    isRound = m.type === "round",
    isRect = m.type === "rect",
    lock = doc.locked ? "disabled" : "";
  main.innerHTML =
    "<form id=save>" +
    title(
      id ? "ویرایش رویداد و سالن" : "ساخت رویداد جدید",
      '<div class="flex wrap">' +
        link("بازگشت", data.superAdmin && !data.admin ? "manage" : "admin") +
        button("پیش‌نمایش", "preview") +
        "<button class=btn>ذخیره و انتشار</button></div>",
    ) +
    '<details class="panel" open><summary style="cursor:pointer"><b>مشخصات رویداد و حساب مقصد　</b>' +
    esc(doc.title) +
    "</summary><br><div class=pair>" +
    input("نام رویداد", "title", doc.title, "maxlength=90") +
    input("محل برگزاری", "place", doc.place, "maxlength=90") +
    "<label>دسته‌بندی<select name=category>" +
    categories
      .map(
        (c) =>
          "<option " +
          (doc.category === c ? "selected" : "") +
          ">" +
          c +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    input("ساعت اجرا", "time", doc.time, "type=time " + lock) +
    input(
      "شماره کارت مقصد (۱۶ رقم)",
      "card",
      doc.card,
      'inputmode=numeric dir=ltr maxlength=19 placeholder="6037991122334455"',
    ) +
    input(
      "نام صاحب حساب",
      "holder",
      doc.holder,
      "maxlength=80",
    ) +
    '<label>نام ارائه‌دهنده (اختیاری)<input name=presenter maxlength=60 value="' +
    esc(doc.presenter || "") +
    '" placeholder="نام گروه یا برگزارکننده"></label>' +
    '<label>محدوده / محله (اختیاری)<input name=area maxlength=60 value="' +
    esc(doc.area || "") +
    '" placeholder="مثلاً ونک، نیاوران..."></label>' +
    '<label>لوگوی ارائه‌دهنده (اختیاری)<input type=file id=logo-file accept="image/*"></label>' +
    '<div class=presenter id=logo-preview-box>' +
    (doc.logo
      ? '<img src="' + esc(doc.logo) + '" alt=""><span>لوگوی فعلی</span>' + button("حذف لوگو", "clearLogo", "link")
      : "<small class=muted>لوگویی انتخاب نشده است</small>") +
    "</div>" +
    '</div><br><label class=flex style="justify-content:flex-start"><input type=checkbox name=hidePlace style="width:auto;margin:0" ' +
    (doc.hidePlace ? "checked" : "") +
    ">آدرس دقیق مخفی بماند و پس از تأیید واریز نمایش داده شود</label>" +
    '<br><label>توضیحات کوتاه رویداد (اختیاری)<textarea name=desc maxlength=400 placeholder="قوانین ورود، شرایط ویژه یا توضیحات برنامه...">' +
    esc(doc.desc || "") +
    '</textarea></label><br><div class="flex wrap">' +
    button("＋ افزودن روز", "add") +
    '<div class="flex wrap" id=dates></div></div></details><br><div class="grid admin"><aside class="panel stack"><h2>تنظیمات چیدمان</h2>' +
    (lock
      ? "<div class=note>این رویداد رزرو دارد. فقط افزودن روز و ویرایش عنوان، مکان، توضیحات، حساب مقصد و دسته‌بندی ممکن است.</div>"
      : "<div class=tabs>" +
        button("◉ میز گرد", "type:round", "chip " + (isRound ? "on" : "")) +
        button("▭ مستطیلی", "type:rect", "chip " + (isRect ? "on" : "")) +
        button("▦ ردیفی", "type:row", "chip " + (isRow ? "on" : "")) +
        "</div><div class=pair>" +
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
        "</div>") +
    row("تعداد کل صندلی‌ها", "<b id=seat-count>" + fa(m.seats.length) + " عدد</b>") +
    '<div id=table-box class=stack></div>' +
    '<div id=pricing class=stack></div></aside><section class="panel stack sticky"><div id=canvas class=stack></div><small>برای جابه‌جایی، میز یا صندلی را بکشید و رها کنید. با کلیک روی میز، تمام صندلی‌های آن انتخاب و تنظیمات ابعاد/شکل همان میز باز می‌شود. برای سالن‌های نامنظم می‌توانید صندلی اضافه یا حذف کنید.</small></section></div></form>';
  dates();
  paint();
}

function dates() {
  $("#dates").innerHTML = doc.days
    .map((d) =>
      button(
        date(d) + " ×",
        "remove:" + d,
        "chip compact",
        event(id)?.locked && event(id).days.includes(d) ? "disabled" : "",
      ),
    )
    .join("");
}

function paint() {
  const m = doc.map,
    old = $(".scroll"),
    x = old?.scrollLeft || 0,
    y = old?.scrollTop || 0;
  $("#canvas").innerHTML =
    row("<h2>نقشه سالن</h2>", controls()) + mapView(m, true);
  $(".scroll").scrollTo(x, y);
  const cntEl = $("#seat-count");
  if (cntEl) cntEl.textContent = fa(m.seats.length) + " عدد";

  const tbl =
    !doc.locked && activeTable != null
      ? (m.tables || []).find((t) => t.g === activeTable)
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

  $("#pricing").innerHTML = doc.locked
    ? ""
    : "<hr><h3>ویرایش و قیمت‌گذاری انتخاب</h3>" +
      row(
        "<small>" + fa(selected.size) + " صندلی انتخاب‌شده</small>",
        button(selected.size ? "لغو انتخاب" : "انتخاب همه", "all", "link"),
      ) +
      '<label>قیمت هر صندلی به تومان<input inputmode=numeric id=price placeholder="مثلاً ۵۰۰٬۰۰۰"></label>' +
      button(
        "اعمال قیمت روی انتخاب",
        "price",
        "btn",
        selected.size ? "" : "disabled",
      ) +
      '<div class="pair">' +
      button(
        "★ تبدیل به VIP / عادی",
        "toggleVip",
        "chip",
        selected.size ? "" : "disabled",
      ) +
      button(
        "حذف صندلی‌ها",
        "delSeats",
        "chip danger",
        selected.size ? "" : "disabled",
      ) +
      "</div>";
}

function sync() {
  if (!$("#save")) return;
  doc.hidePlace = Boolean($("[name=hidePlace]")?.checked);
  for (const [k, v] of new FormData($("#save")))
    if (!["count", "groups", "vipRows", "rowPattern", "hidePlace"].includes(k))
      doc[k] = k === "card" ? en(v).replace(/[\s-]/g, "") : v.trim();
}

function modal(t, html) {
  dialog.innerHTML =
    "<div class=stack>" +
    row("<h2>" + t + "</h2>", button("×", "close", "icon")) +
    html +
    "</div>";
  dialog.showModal();
}

dialog.onclose = () => {
  dialog.style.width = "";
  dialog.innerHTML = "";
};

function orgAuthView() {
  main.innerHTML =
    '<div class="panel stack" style="max-width:440px;margin:6vh auto">' +
    '<div class="tabs">' +
    button("ورود برگزارکننده", "authMode:login", "chip " + (authMode === "login" ? "on" : "")) +
    button("ثبت‌نام برگزارکننده جدید", "authMode:register", "chip " + (authMode === "register" ? "on" : "")) +
    "</div>" +
    (authMode === "login"
      ? '<form id=login class="stack"><h1>ورود برگزارکننده</h1>' +
        "<small class=muted>حساب پیش‌فرض: نام کاربری <b>host</b> و رمز <b>1234</b></small>" +
        input("نام کاربری یا شماره موبایل", "username", "", "maxlength=40") +
        input("رمز عبور", "password", "", 'type=password autocomplete=current-password') +
        "<button class=btn>ورود به پنل</button></form>"
      : '<form id=register class="stack"><h1>ثبت‌نام برگزارکننده</h1>' +
        input("نام مجموعه یا برگزارکننده", "name", "", "maxlength=80") +
        input("نام کاربری انگلیسی", "username", "", 'dir=ltr pattern="[a-zA-Z0-9_.-]{3,30}" placeholder="my_hall"') +
        input("شماره موبایل", "phone", "", 'inputmode=tel dir=ltr maxlength=11 placeholder="09123456789"') +
        input("رمز عبور (حداقل ۴ کاراکتر)", "password", "", 'type=password minlength=4') +
        "<button class=btn>ساخت حساب و ورود</button></form>") +
    "</div>";
}

function superAdminView() {
  if (!data.superAdmin) {
    main.innerHTML =
      '<form id=superLogin class="panel stack" style="max-width:420px;margin:8vh auto">' +
      badge("بخش محرمانه سیستم", "hot") +
      "<h1>پنل مدیریت کل</h1>" +
      "<small class=muted>دسترسی صرفاً برای مدیر سیستم مجاز است.</small>" +
      input("رمز عبور مدیر کل", "password", "", 'type=password autocomplete=current-password') +
      "<button class=btn>ورود به پنل مدیریت</button></form>";
    return;
  }

  const allOrders = data.allOrders || [];
  const allEvents = data.allEvents || [];
  const orgs = data.organizers || [];
  const confirmed = allOrders.filter((o) => o.state === "confirmed");
  const totalRev = confirmed.reduce((n, o) => n + o.total, 0);
  const platformFee = Math.round((totalRev * data.settings.feePercent) / 100);

  let body = "";
  if (superTab === "overview") {
    body =
      '<div class="stats">' +
      '<div class="panel kpi"><small>کل فروش تأییدشده</small><b>' +
      money(totalRev) +
      " تومان</b></div>" +
      '<div class="panel kpi"><small>سهم پلتفرم (' +
      fa(data.settings.feePercent) +
      "٪)</small><b>" +
      money(platformFee) +
      " تومان</b></div>" +
      '<div class="panel kpi"><small>کل رویدادها</small><b>' +
      fa(allEvents.length) +
      "</b></div>" +
      '<div class="panel kpi"><small>برگزارکنندگان</small><b>' +
      fa(orgs.length) +
      "</b></div></div>" +
      '<div class="panel stack"><h3>آخرین سفارش‌های کل سایت</h3>' +
      (allOrders
        .slice(0, 8)
        .map((o) =>
          row(
            "<div><b>" +
              esc(o.name) +
              "</b> · <small>" +
              esc(event(o.event)?.title || o.event) +
              " · " +
              esc(o.phone) +
              "</small></div>",
            "<div class=flex>" +
              badge(states[o.state], stateClass[o.state]) +
              "<b>" +
              money(o.total) +
              " تومان</b>" +
              (o.state !== "held"
                ? link("بررسی", "receipt/" + o.id, "chip compact")
                : "") +
              "</div>",
            "soft",
          ),
        )
        .join("") || "<small class=muted>سفارشی ثبت نشده است.</small>") +
      "</div>";
  } else if (superTab === "orgs") {
    body =
      '<div class="stack">' +
      orgs
        .map((u) => {
          const cnt = allEvents.filter((e) => e.owner === u.id).length;
          return row(
            "<div><div class=flex><b>" +
              esc(u.name) +
              "</b>" +
              (u.active ? badge("فعال", "ok") : badge("مسدود", "err")) +
              "</div><small>نام کاربری: <bdi>" +
              esc(u.username) +
              "</bdi> · موبایل: <bdi>" +
              esc(u.phone) +
              "</bdi> · " +
              fa(cnt) +
              " رویداد</small></div>",
            '<div class="flex wrap">' +
              button(u.active ? "مسدود کردن" : "فعال‌سازی", "superToggleOrg:" + u.id) +
              button("تغییر رمز", "superResetPass:" + u.id) +
              "</div>",
            "panel",
          );
        })
        .join("") +
      "</div>";
  } else if (superTab === "events") {
    body =
      '<div class="stack">' +
      allEvents
        .map((e) =>
          row(
            "<div><div class=flex><b>" +
              esc(e.title) +
              "</b>" +
              (e.paused ? badge("متوقف", "err") : badge("فعال", "ok")) +
              (e.featured ? badge("ویژه", "hot") : "") +
              "</div><small>برگزارکننده: " +
              esc(e.ownerName) +
              " · " +
              esc(e.place) +
              "</small></div>",
            '<div class="flex wrap">' +
              button(e.featured ? "حذف ویژه" : "ویژه صفحه اول", "superFeature:" + e.id) +
              button(e.paused ? "فعال‌سازی" : "توقف", "toggleEvent:" + e.id) +
              link("ویرایش", "edit/" + e.id) +
              button("حذف کامل", "delEvent:" + e.id, "chip danger") +
              "</div>",
            "panel",
          ),
        )
        .join("") +
      "</div>";
  } else if (superTab === "orders") {
    body =
      '<div class="panel stack">' +
      row(
        "<h3>تمام رزروهای کل پلتفرم (" + fa(allOrders.length) + ")</h3>",
        button("خروجی کامل CSV", "exportCsv:super"),
      ) +
      (allOrders
        .map((o) =>
          row(
            "<div><b>" +
              esc(o.name) +
              "</b> (<bdi>" +
              esc(o.phone) +
              "</bdi>) · <small>" +
              esc(event(o.event)?.title || o.event) +
              " · کد: <bdi>" +
              esc(o.id) +
              "</bdi></small></div>",
            '<div class="flex wrap">' +
              badge(states[o.state], stateClass[o.state]) +
              "<b>" +
              money(o.total) +
              "</b>" +
              (o.state !== "held"
                ? link("رسید / بررسی", "receipt/" + o.id, "chip compact")
                : button("حذف", "cancel:" + o.id, "chip compact danger")) +
              "</div>",
            "soft",
          ),
        )
        .join("") || "<small class=muted>موردی ثبت نشده است.</small>") +
      "</div>";
  } else if (superTab === "settings") {
    body =
      '<div class="grid">' +
      '<form id="superSettings" class="panel stack"><h3>تنظیمات سراسری سایت</h3>' +
      input("نام برند / سایت", "siteTitle", data.settings.siteTitle, "maxlength=40") +
      input("تیتر اصلی صفحه اول", "heroTitle", data.settings.heroTitle, "maxlength=120") +
      input("توضیح صفحه اول", "heroSub", data.settings.heroSub, "maxlength=180") +
      '<div class="pair">' +
      input("مهلت نگهداری صندلی (دقیقه)", "holdMinutes", data.settings.holdMinutes, "type=number min=5 max=60") +
      input("کارمزد پلتفرم (درصد)", "feePercent", data.settings.feePercent, "type=number min=0 max=50 step=0.5") +
      "</div>" +
      '<label>رمز عبور جدید مدیر کل (اختیاری)<input type="password" name="superPass" minlength="6" placeholder="در صورت نیاز به تغییر پر کنید"></label>' +
      '<button class="btn">ذخیره تنظیمات</button></form>' +
      '<div class="panel stack"><h3>پشتیبان‌گیری و نگهداری</h3>' +
      "<small class=muted>از کل رویدادها، برگزارکنندگان و رزروها فایل بکاپ بگیرید یا آن را بازیابی کنید.</small>" +
      button("دانلود بکاپ کامل (JSON)", "superExport", "btn") +
      '<label class="upload"><span>بازیابی فایل بکاپ (JSON)</span><input type="file" id="import-json" accept="application/json,.json"></label>' +
      "<hr>" +
      button("بازنشانی کامل اطلاعات به حالت اولیه", "superResetAll", "chip danger") +
      "</div></div>";
  }

  main.innerHTML =
    title(
      "پنل مدیریت مخفی",
      '<div class="flex wrap">' +
        button("خروج از مدیریت کل", "superLogout", "link") +
        link("نمای سایت", "") +
        "</div>",
    ) +
    '<div class="tabs" style="margin-bottom:20px">' +
    [
      ["overview", "نمای کلی"],
      ["orgs", "برگزارکنندگان"],
      ["events", "همه رویدادها"],
      ["orders", "همه رزروها"],
      ["settings", "تنظیمات و بکاپ"],
    ]
      .map(([k, lbl]) =>
        button(lbl, "superTab:" + k, "chip " + (superTab === k ? "on" : "")),
      )
      .join("") +
    "</div>" +
    body;
}

function render() {
  nav();
  const e = event(id);
  if (route === "manage") return superAdminView();
  if (["admin", "orders", "edit"].includes(route) && !data.admin && !data.superAdmin)
    return orgAuthView();
  if (route === "receipt" && !data.admin && !data.superAdmin)
    return orgAuthView();
  if (route === "book" && e) return book(e);
  if (route === "pay") return payment(data.mine.find((b) => b.id === id));
  if (route === "ticket") return ticketView(data.mine.find((b) => b.id === id));
  if (route === "mine") return customerPanel();
  if (route === "orders") return ordersView();
  if (route === "admin") return adminPage();
  if (route === "edit") return edit();
  if (route === "receipt") {
    const b =
      data.orders.find((x) => x.id === id) ||
      data.allOrders?.find((x) => x.id === id);
    if (!b) return ordersView();
    const back = data.superAdmin && !data.admin ? "manage" : "orders";
    main.innerHTML =
      title("بررسی رسید", link("بازگشت", back)) +
      '<div class=grid><div class="panel stack">' +
      (b.receipt
        ? '<img class=receipt src="' + esc(b.receipt) + '" alt="رسید واریز">'
        : '<p class=muted>تصویر رسیدی ثبت نشده است.</p>') +
      '</div><div class="panel stack">' +
      details(b) +
      esc(b.name) +
      " · " +
      fa(b.phone) +
      badge(states[b.state], stateClass[b.state]) +
      (b.reason ? "<div class=note>علت رد: " + esc(b.reason) + "</div>" : "") +
      (b.state === "pending"
        ? button("تأیید واریز و صدور بلیط", "review:confirmed", "btn") +
          '<label>علت رد رسید (در صورت رد کردن)<input id="reject-reason" placeholder="مثلاً مبلغ یا تصویر ناخوانا است"></label>' +
          button("رد رسید و آزادسازی صندلی", "review:rejected", "chip danger")
        : b.state === "confirmed"
          ? button("لغو تأیید و رد کردن", "review:rejected", "chip danger")
          : "") +
      "</div></div>";
    return;
  }
  home();
}

let seq = 0;
async function load() {
  const n = ++seq;
  clearInterval(timer);
  if (dialog.open) dialog.close();
  try {
    const state = await api("load");
    if (n !== seq) return;
    data = state;
    [route, id] = location.hash.slice(1).split("/");
    selected.clear();
    activeTable = null;
    layoutDirty = false;
    doc = null;
    day = null;
    zoom = 1;
    if (route === "book" && event(id) && innerWidth < 760)
      zoom = Math.min(1, (main.clientWidth - 35) / event(id).map.width);
    render();
    window.scrollTo(0, 0);
  } catch (err) {
    toast(err.message);
  }
}
window.onhashchange = load;
load();

window.addEventListener("keydown", (ev) => {
  if (ev.ctrlKey && ev.shiftKey && (ev.key === "M" || ev.key === "m")) {
    ev.preventDefault();
    location.hash = "manage";
  }
});

function repaint() {
  if (doc) return paint();
  let el = $(".scroll"),
    x = el.scrollLeft,
    y = el.scrollTop;
  book(event(id));
  $(".scroll").scrollTo(x, y);
}

let drag,
  ignoreClick = false;
main.onpointerdown = (ev) => {
  ignoreClick = false;
  const el = ev.target.closest(".editor button");
  if (!el) return;
  const [type, k] = el.dataset.act.split(":"),
    m = doc.map,
    tbl = type === "table" ? (m.tables || []).find((t) => t.g === +k) : null,
    items =
      type === "table"
        ? (tbl ? [tbl, ...m.seats.filter((s) => s.g === +k)] : [])
        : [m.seats.find((s) => s.id === k)].filter(Boolean);
  if (!items.length) return;
  drag = {
    x: ev.clientX,
    y: ev.clientY,
    items: items.map((s) => ({
      s,
      x: s.x,
      y: s.y,
      el: main.querySelector(
        '[data-act="' + (s.id ? "seat:" + s.id : "table:" + s.g) + '"]',
      ),
    })),
  };
  el.setPointerCapture(ev.pointerId);
};
main.onpointermove = (ev) => {
  if (!drag) return;
  let dx = Math.round((ev.clientX - drag.x) / zoom),
    dy = Math.round((ev.clientY - drag.y) / zoom);
  if (!ignoreClick && Math.hypot(dx, dy) < 5) return;
  ignoreClick = true;
  for (const { x, y, s } of drag.items) {
    const padX = s.id ? 18 : Math.round((s.w || 86) / 2);
    const padY = s.id ? 18 : Math.round((s.h || 86) / 2);
    dx = Math.max(padX - x, Math.min(dx, doc.map.width - padX - x));
    dy = Math.max(48 + padY - y, Math.min(dy, doc.map.height - padY - y));
  }
  for (const { el, x, y, s } of drag.items) {
    s.x = x + dx;
    s.y = y + dy;
    el.style.left = s.x + "px";
    el.style.top = s.y + "px";
  }
};
main.onpointerup = main.onpointercancel = () => {
  drag = null;
  setTimeout(() => (ignoreClick = false), 200);
};

document.oninput = (ev) => {
  if (ev.target.id === "home-search") {
    homeQuery = ev.target.value;
    const pos = ev.target.selectionStart;
    home();
    const inp = $("#home-search");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  }
  if (ev.target.id === "order-search") {
    orderQuery = ev.target.value;
    const pos = ev.target.selectionStart;
    ordersView();
    const inp = $("#order-search");
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  }
  if (["groups", "count", "vipRows", "rowPattern"].includes(ev.target.name))
    layoutDirty = true;
};

document.onchange = async (ev) => {
  if (ev.target.id === "order-event") {
    orderEventFilter = ev.target.value;
    ordersView();
  }
  if (ev.target.id === "map-w" || ev.target.id === "map-h") {
    if (!doc) return;
    doc.map.width = Math.max(600, Math.min(2400, Number($("#map-w").value) || 720));
    doc.map.height = Math.max(300, Math.min(2000, Number($("#map-h").value) || 460));
    paint();
  }
  if (ev.target.id === "logo-file" && ev.target.files[0]) {
    try {
      doc.logo = await readImage(ev.target.files[0], 160, "image/png");
      const box = $("#logo-preview-box");
      if (box)
        box.innerHTML =
          '<img src="' +
          esc(doc.logo) +
          '" alt=""><span>لوگو ذخیره شد</span>' +
          button("حذف لوگو", "clearLogo", "link");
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
  if (ev.target.id === "import-json" && ev.target.files[0]) {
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
  const [a, k] = el.dataset.act.split(":");
  try {
    if (a === "theme") {
      localStorage.theme = root.dataset.theme =
        root.dataset.theme === "dark" ? "light" : "dark";
      nav();
    }
    if (a === "help")
      modal(
        "راهنمای رزرو",
        "روز و صندلی را انتخاب کنید و نام و شماره موبایل را بنویسید. " +
          fa(data.settings.holdMinutes) +
          " دقیقه برای ارسال تصویر رسید فرصت دارید. وضعیت رزرو و بلیط دیجیتال تأییدشده در «رزروهای من» قابل مشاهده و چاپ است.",
      );
    if (a === "close") dialog.close();
    if (a === "reload") await load();
    if (a === "print") window.print();
    if (a === "filter") {
      filter = k;
      home();
    }
    if (a === "mineFilter") {
      mineFilter = k;
      customerPanel();
    }
    if (a === "orderFilter") {
      orderFilter = k;
      ordersView();
    }
    if (a === "authMode") {
      authMode = k;
      orgAuthView();
    }
    if (a === "superTab") {
      superTab = k;
      superAdminView();
    }
    if (a === "myReceipt") {
      const b = data.mine.find((x) => x.id === k);
      if (b?.receipt)
        modal(
          "رسید ارسالی",
          '<img class="receipt" src="' + esc(b.receipt) + '" alt="رسید">',
        );
    }
    if (a === "clearLogo") {
      doc.logo = "";
      const inp = $("#logo-file");
      if (inp) inp.value = "";
      const box = $("#logo-preview-box");
      if (box) box.innerHTML = "<small class=muted>لوگویی انتخاب نشده است</small>";
    }
    if (a === "day") {
      selected.clear();
      day = k;
      book(event(id));
    }
    if (a === "seat") {
      selected.has(k) ? selected.delete(k) : selected.add(k);
      repaint();
    }
    if (a === "table") {
      activeTable = +k;
      let seats = doc.map.seats.filter((s) => s.g === +k),
        off = seats.length && seats.every((s) => selected.has(s.id));
      seats.forEach((s) => (off ? selected.delete(s.id) : selected.add(s.id)));
      paint();
    }
    if (a === "applyTable") {
      const tbl = (doc.map.tables || []).find((t) => t.g === +k);
      if (!tbl) return;
      const shape = $("#tbl-shape").value;
      const cnt = Math.max(1, Math.min(24, Number($("#tbl-count").value) || 4));
      const w = Math.max(56, Math.min(420, Number($("#tbl-w").value) || 86));
      const h = Math.max(56, Math.min(420, Number($("#tbl-h").value) || 86));
      const oldSeats = doc.map.seats.filter((s) => s.g === tbl.g);
      const basePrice = oldSeats[0]?.price || 800000;
      const isVip = oldSeats.some((s) => s.vip);
      tbl.shape = shape;
      tbl.w = w;
      tbl.h = h;
      doc.map.seats = doc.map.seats.filter((s) => s.g !== tbl.g);
      const newSeats = placeTableSeats(tbl, cnt, basePrice, isVip);
      doc.map.seats.push(...newSeats);
      selected = new Set(newSeats.map((s) => s.id));
      paint();
      toast("تنظیمات میز اعمال شد");
    }
    if (a === "delTable") {
      doc.map.tables = (doc.map.tables || []).filter((t) => t.g !== +k);
      doc.map.seats = doc.map.seats.filter((s) => s.g !== +k);
      selected.clear();
      activeTable = null;
      paint();
      toast("میز و صندلی‌هایش حذف شدند");
    }
    if (a === "addTable") {
      const nextG = Math.max(-1, ...(doc.map.tables || []).map((t) => t.g), ...doc.map.seats.map((s) => s.g)) + 1;
      const cnt = Number($("[name=count]")?.value) || 6;
      const isRect = k === "rect";
      const tbl = {
        g: nextG,
        x: Math.round(doc.map.width / 2),
        y: Math.round(doc.map.height / 2),
        shape: isRect ? "rect" : "round",
        w: isRect ? 140 : 86,
        h: isRect ? 74 : 86,
      };
      if (!doc.map.tables) doc.map.tables = [];
      doc.map.tables.push(tbl);
      const newSeats = placeTableSeats(tbl, Math.min(cnt, 16), 800000, false);
      doc.map.seats.push(...newSeats);
      activeTable = nextG;
      selected = new Set(newSeats.map((s) => s.id));
      paint();
      toast("میز جدید اضافه شد؛ می‌توانید آن را بکشید و جابه‌جا کنید");
    }
    if (a === "addSeat") {
      const m = doc.map;
      const selSeat = [...selected].map((sid) => m.seats.find((s) => s.id === sid)).filter(Boolean).pop();
      const g = selSeat ? selSeat.g : activeTable != null ? activeTable : 0;
      const rowSeats = m.seats.filter((s) => s.g === g);
      const nextI = Math.max(-1, ...rowSeats.map((s) => s.i)) + 1;
      const last = selSeat || rowSeats[rowSeats.length - 1] || m.seats[m.seats.length - 1];
      const price = last?.price || 500000;
      const seat = {
        id: g + "-" + nextI + "-" + Math.random().toString(36).slice(2, 5),
        g,
        i: nextI,
        x: Math.min(m.width - 24, (last ? last.x + 46 : Math.round(m.width / 2))),
        y: Math.min(m.height - 24, (last ? last.y : Math.round(m.height / 2))),
        price,
        vip: Boolean(last?.vip),
      };
      m.seats.push(seat);
      selected = new Set([seat.id]);
      paint();
      toast("صندلی جدید اضافه شد؛ با کشیدن جابه‌جا کنید");
    }
    if (a === "delSeats") {
      if (!selected.size) return;
      doc.map.seats = doc.map.seats.filter((s) => !selected.has(s.id));
      selected.clear();
      paint();
      toast("صندلی‌های انتخاب‌شده حذف شدند");
    }
    if (a === "toggleVip") {
      const seats = doc.map.seats.filter((s) => selected.has(s.id));
      if (!seats.length) return;
      const makeVip = !seats.every((s) => s.vip);
      seats.forEach((s) => (s.vip = makeVip));
      paint();
      toast(makeVip ? "صندلی‌ها به VIP تبدیل شدند" : "وضعیت VIP برداشته شد");
    }
    if (["plus", "minus", "fit"].includes(a)) {
      zoom =
        a === "fit"
          ? Math.min(
              1,
              ($(".scroll").clientWidth - 2) / (doc || event(id)).map.width,
            )
          : Math.max(0.15, Math.min(1.5, zoom + (a === "plus" ? 0.1 : -0.1)));
      repaint();
    }
    if (a === "contact")
      modal(
        "مشخصات رزرو",
        "<form id=hold class=stack>" +
          input("نام و نام خانوادگی", "name", "", "maxlength=80") +
          input(
            "شماره موبایل",
            "phone",
            "",
            'inputmode=tel dir=ltr placeholder="09123456789" maxlength=11',
          ) +
          "<small>بعد از ثبت، " +
          fa(data.settings.holdMinutes) +
          " دقیقه برای ارسال رسید فرصت دارید.</small><button class=btn>ثبت و ادامه پرداخت</button></form>",
      );
    if (a === "copy") {
      await navigator.clipboard.writeText(
        event(data.mine.find((b) => b.id === id).event).card,
      );
      toast("شماره کارت کپی شد");
    }
    if (a === "cancel" && confirm("رزرو لغو و صندلی‌ها آزاد شوند؟")) {
      await api("cancel", { id: k || id });
      toast("رزرو لغو شد");
      if (route === "pay") location.hash = "mine";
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
      toast("وضعیت برگزارکننده به‌روزرسانی شد");
      await load();
    }
    if (a === "superResetPass") {
      const p = prompt("رمز عبور جدید برای این برگزارکننده (حداقل ۴ کاراکتر):");
      if (!p) return;
      await api("superResetOrgPass", { orgId: k, password: p });
      toast("رمز عبور تغییر کرد");
    }
    if (a === "superFeature") {
      await api("superFeatureEvent", { event: k });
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
      const src = k === "super" ? data.allOrders : data.orders;
      const rows = [
        ["کد پیگیری", "نام", "موبایل", "رویداد", "تاریخ", "صندلی‌ها", "مبلغ", "وضعیت"],
        ...src.map((o) => {
          const ev = event(o.event);
          return [
            o.id,
            o.name,
            o.phone,
            ev?.title || o.event,
            o.day,
            ev
              ? ev.map.seats
                  .filter((s) => JSON.parse(o.seats).includes(s.id))
                  .map((s) => seatName(ev.map, s))
                  .join(" | ")
              : o.seats,
            o.total,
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
      await api("review", { id, state: k, reason });
      toast(k === "confirmed" ? "رزرو تأیید و بلیط صادر شد" : "رسید رد شد");
      location.hash = data.superAdmin && !data.admin ? "manage" : "orders";
    }
    if (a === "add") calendar(data.today);
    if (a === "month") calendar(k);
    if (a === "pick") {
      doc.days = [...new Set([...doc.days, k])].sort();
      dates();
      dialog.close();
    }
    if (a === "remove") {
      doc.days = doc.days.filter((d) => d !== k);
      dates();
    }
    if (a === "type" || a === "build") {
      sync();
      const expanded = $("details").open;
      const type = k || doc.map.type,
        g = $("[name=groups]"),
        c = $("[name=count]");
      if (!g.reportValidity() || !c.reportValidity()) return;
      if (k === doc.map.type) return;
      if (!confirm("نقشه و قیمت‌ها با چیدمان جدید جایگزین شوند؟")) return;
      const rowPattern = $("[name=rowPattern]")?.value || "";
      const vipRows = Number($("[name=vipRows]")?.value || 0);
      let groupsVal = +g.value;
      if (type !== "row" && rowPattern.trim()) {
        const parsed = parseRowPattern(groupsVal, rowPattern);
        if (parsed.length >= 2)
          groupsVal = parsed.reduce((n, x) => n + x, 0);
      }
      doc.map = layout(
        type,
        groupsVal,
        Math.min(+c.value, type === "row" ? 30 : 20),
        { rowPattern, vipRows },
      );
      selected.clear();
      activeTable = null;
      layoutDirty = false;
      zoom = 1;
      edit();
      $("details").open = expanded;
    }
    if (a === "all") {
      selected = selected.size
        ? new Set()
        : new Set(doc.map.seats.map((s) => s.id));
      paint();
    }
    if (a === "price") {
      const p = Number(en($("#price").value).replace(/[٬, ]/g, ""));
      if (!Number.isInteger(p) || p < 1 || p > 1e9)
        return toast("قیمت معتبر وارد کنید");
      const seats = doc.map.seats.filter((s) => selected.has(s.id));
      if (
        new Set([
          ...doc.map.seats
            .filter((s) => !selected.has(s.id))
            .map((s) => s.price),
          p,
        ]).size > 5
      )
        return toast("حداکثر ۵ سطح قیمت ممکن است");
      seats.forEach((s) => (s.price = p));
      selected.clear();
      paint();
      toast("قیمت اعمال شد. برای انتشار ذخیره کنید.");
    }
    if (a === "preview") {
      sync();
      const saved = selected;
      const savedTable = activeTable;
      selected = new Set();
      activeTable = null;
      dialog.style.width = "min(860px,96%)";
      modal(
        esc(doc.title) || "پیش‌نمایش",
        esc(doc.place) + " · " + fa(doc.time) + mapView(doc.map),
      );
      selected = saved;
      activeTable = savedTable;
    }
  } catch (err) {
    toast(err.message);
  }
};

document.onsubmit = async (ev) => {
  ev.preventDefault();
  const form = ev.target,
    values = Object.fromEntries(new FormData(form)),
    submit = form.querySelector("button:not([type=button])");
  submit.disabled = true;
  try {
    switch (form.id) {
      case "login":
        await api("login", {
          username: values.username.trim(),
          password: values.password,
        });
        await load();
        break;
      case "register":
        await api("registerOrg", {
          ...values,
          phone: en(values.phone).replace(/[\s-]/g, ""),
        });
        toast("حساب برگزارکننده ساخته شد");
        await load();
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
          throw Error("شماره موبایل معتبر نیست (مثال: 09123456789)");
        const b = await api("hold", {
          name,
          phone,
          event: id,
          rev: event(id).rev,
          day,
          seats: [...selected],
        });
        dialog.close();
        location.hash = "pay/" + b.id;
        break;
      }
      case "upload": {
        const file = form.receipt.files[0];
        if (!file) throw Error("تصویر رسید واریز را انتخاب کنید");
        const receipt = await readImage(file);
        await api("upload", { id, receipt });
        location.hash = "mine";
        toast("رسید برای بررسی ارسال شد");
        break;
      }
      case "save":
        sync();
        if (!doc.days.length) throw Error("تاریخ را با «افزودن روز» ثبت کنید");
        if (doc.days.every((d) => !openDay(doc, d)))
          throw Error("تاریخ یا ساعت انتخاب‌شده گذشته است");
        if (!/^[0-9]{16}$/.test(doc.card))
          throw Error("شماره کارت باید ۱۶ رقم باشد");
        if (!doc.holder) throw Error("نام صاحب حساب را وارد کنید");
        if (!doc.map.seats.length)
          throw Error("حداقل یک صندلی در نقشه سالن لازم است");
        if (!doc.locked && layoutDirty)
          throw Error("ابتدا «ساخت مجدد نقشه» را بزنید");
        await api("save", { event: id, doc });
        location.hash = data.superAdmin && !data.admin ? "manage" : "admin";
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
    submit.disabled = false;
  }
};

function calendar(d) {
  const format = new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn", {
    day: "numeric",
    timeZone: "UTC",
  });
  const first =
    Date.parse(d) - (Number(format.format(new Date(d))) - 1) * 86400000;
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
    const day = iso(i);
    html += button(
      fa(i + 1),
      "pick:" + day,
      "chip " + (doc.days.includes(day) ? "on" : ""),
      day < data.today ? "disabled" : "",
    );
    i++;
  } while (format.format(new Date(iso(i))) !== "1");
  modal(
    "انتخاب روز اجرا",
    row(
      button(
        "→",
        "month:" + iso(-1),
        "icon",
        iso(-1) < data.today ? "disabled" : "",
      ),
      "<b>" + heading + "</b>" + button("←", "month:" + iso(i), "icon"),
    ) +
      html +
      "</div>",
  );
}
