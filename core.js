export const $ = (s) => document.querySelector(s);
export const main = $("main");
export const dialog = $("dialog");
export const root = document.documentElement;

export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

export const fa = (s) => String(s).replace(/[0-9]/g, (n) => "۰۱۲۳۴۵۶۷۸۹"[n]);
export const en = (s) =>
  String(s).replace(/[۰-۹٠-٩]/g, (n) => String(n.charCodeAt(0) % 16));
export const money = (n) => Number(n || 0).toLocaleString("fa-IR");
export const bdi = (v) => '<bdi dir="ltr">' + esc(v) + "</bdi>";

export const date = (d) =>
  new Date(d + "T12:00:00Z").toLocaleDateString("fa-IR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const openDay = (e, d) =>
  Date.parse(d + "T" + (e.time || "20:00") + ":00+03:30") > Date.now();

export const isWeekend = (d) => {
  const wd = new Date(d + "T12:00:00Z").getUTCDay();
  return wd === 4 || wd === 5;
};

export function ico(name) {
  const p = {
    film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    theater: '<path d="M4 5h16v6a8 8 0 0 1-16 0V5z"/><path d="M9 9h.01M15 9h.01M9.5 13a3 3 0 0 0 5 0"/>',
    coffee: '<path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v3M10 2v3M14 2v3"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0-2 19.8c1.1.2 2-.6 2-1.7 0-.5-.2-.9-.5-1.3-.3-.4-.1-1 .5-1h2.2A5.8 5.8 0 0 0 22 12c0-5.5-4.5-10-10-10z"/>',
    frame: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/>',
    pin: '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    fire: '<path d="M12 22c4.4 0 7-3 7-7 0-3.5-2.5-6.5-4-8-.5 2-1.5 3-3 3 0-3-1.5-5.5-3-7-1 3-4 5.5-4 10 0 4.5 2.8 9 7 9Z"/>',
    ticket: '<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V9Z"/><path d="M13 7v10"/>',
    insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>',
    tg: '<path d="M21 4L3 11l6 2 2 6 3-4 4 3 3-14Z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    camp: '<path d="M3 20h18L12 4 3 20Z"/><path d="M12 12v8"/>',
    round: '<circle cx="12" cy="12" r="8"/>',
    rect: '<rect x="3" y="6" width="18" height="12" rx="3"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    star: '<path d="M12 2l3.1 6.3L22 9.3l-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1Z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
  };
  return (
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (p[name] || p.sparkle) +
    "</svg>"
  );
}

export const brandMark =
  '<span class="brand-slot" aria-hidden="true">' +
  '<svg width="22" height="22" viewBox="0 0 38 38" fill="none"><rect x="7" y="3" width="24" height="20" rx="6" fill="currentColor"/><path d="M4 18v5q0 6 6 6h18q6 0 6-6v-5M11 30v5M27 30v5" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>' +
  "</span>";

export function metaList(items) {
  return (
    '<div class="meta-list">' +
    items
      .filter(Boolean)
      .map((x) => '<span class="meta-item">' + x + "</span>")
      .join("") +
    "</div>"
  );
}

export const colors = ["purple", "green", "gold", "blue", "pink"];
export const states = {
  held: "در انتظار پرداخت",
  pending: "در انتظار تأیید",
  confirmed: "تأیید شده",
  rejected: "رد شده",
};
export const stateClass = {
  held: "warn",
  pending: "hot",
  confirmed: "ok",
  rejected: "err",
};

export const S = {
  data: null,
  route: "",
  id: "",
  day: null,
  selected: new Set(),
  qty: 1,
  activeTable: null,
  layoutDirty: false,
  doc: null,
  venueDoc: null,
  zoom: 1,
  timer: null,
  notice: null,
  filter: "all",
  subFilter: "all",
  venueTypeFilter: "all",
  cityFilter: "all",
  dateFilter: "all",
  maxPriceFilter: "all",
  orgFilter: "all",
  onlyAvailable: false,
  homeQuery: "",
  mineFilter: "all",
  orderFilter: "all",
  orderEventFilter: "all",
  orderQuery: "",
  authMode: "login",
  orgTab: "events",
  venueTab: "venues",
  superTab: "overview",
  profileTab: "upcoming",
};

export const eventById = (k) =>
  S.data?.events?.find((e) => e.id === k) ||
  S.data?.allEvents?.find((e) => e.id === k);

export const button = (text, act, cls = "chip", attr = "") =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  act +
  '" ' +
  attr +
  ">" +
  text +
  "</button>";

export const link = (text, url, cls = "chip") =>
  '<a class="' + cls + '" href="#' + url + '">' + text + "</a>";

export const row = (x, y, cls = "") =>
  '<div class="row ' + cls + '">' + x + y + "</div>";

export const title = (x, y = "") => row("<h1>" + x + "</h1>", y, "top");
export const key = (c, t) => '<span class="key ' + c + '">' + t + "</span>";
export const badge = (t, cls = "") =>
  '<span class="badge ' + cls + '">' + t + "</span>";

export const input = (t, n, v = "", attrs = "") =>
  "<label>" +
  t +
  '<input required name="' +
  n +
  '" value="' +
  esc(v) +
  '" ' +
  attrs +
  "></label>";

export function toast(t) {
  const el = $("#toast");
  el.textContent = t;
  el.hidden = false;
  clearTimeout(S.notice);
  S.notice = setTimeout(() => (el.hidden = true), 4000);
}

export function modal(t, html) {
  dialog.innerHTML =
    "<div class=stack>" +
    '<div class="modal-head"><h2>' +
    t +
    "</h2>" +
    button("×", "close", "icon") +
    "</div>" +
    html +
    "</div>";
  dialog.showModal();
}

export function readImage(file, maxW = 1200, type = "image/jpeg") {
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

export function qrSvg(text) {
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
  return `<svg viewBox="0 0 ${n} ${n}" fill="#1C1915">${rects}</svg>`;
}

export function downloadBlob(content, type, filename) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function downloadCsv(rows, filename) {
  const safe = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const csv = "\uFEFF" + rows.map((r) => r.map(safe).join(",")).join("\n");
  downloadBlob(csv, "text/csv;charset=utf-8", filename);
}

export function art(catIdOrName, wide = false) {
  const cats = S.data?.categories || [];
  const idx = cats.findIndex((c) => c.id === catIdOrName || c.name === catIdOrName);
  const n = Math.max(0, idx);
  const palettes = [
    ["#1A1B1E", "#E6A23C", "#7C6745"],
    ["#231B18", "#D97E4A", "#7A5442"],
    ["#19211C", "#C5A869", "#4A6653"],
    ["#211E1B", "#E09A52", "#6F6458"],
  ];
  const [bg, c, d] = palettes[n % 4];
  let paths = "";
  for (let i = 0; i < 24; i++)
    paths +=
      '<path d="M-20 ' +
      i * 7 +
      " C180 " +
      (190 + i * 3 - (n % 4) * 30) +
      " 280 " +
      (-60 + i * 5 + (n % 4) * 35) +
      " 420 " +
      (40 + i * 5) +
      ' T630 110" stroke="' +
      d +
      '" stroke-opacity="0.35" stroke-width="1.4" fill="none"/>';
  return (
    '<svg class="hero-art" aria-hidden="true" viewBox="0 0 600 180" preserveAspectRatio="' +
    (wide ? "none" : "xMidYMid slice") +
    '" style="background:' +
    bg +
    '"><circle cx="' +
    (wide ? 190 : 240 + (n % 4) * 50) +
    '" cy="88" r="56" fill="' +
    c +
    '" fill-opacity="0.22"/>' +
    paths +
    "</svg>"
  );
}

export function coverHtml(coverUrl, catIdOrName, alt = "", wide = false) {
  if (coverUrl) {
    return '<img class="cover-img" src="' + esc(coverUrl) + '" alt="' + esc(alt) + '">';
  }
  return art(catIdOrName, wide);
}

export function presenterView(e, clickable = false) {
  const name = e?.presenter || e?.ownerName;
  if (!name && !e?.logo) return "";
  const inner =
    (e.logo ? '<img src="' + esc(e.logo) + '" alt="' + esc(name || "") + '">' : "") +
    "<span>" +
    (name ? "<b>" + esc(name) + "</b>" : "") +
    "</span>";
  if (clickable && e?.organizerId) {
    return '<a class="presenter" href="#organizer/' + esc(e.organizerId) + '">' + inner + "</a>";
  }
  return '<div class="presenter">' + inner + "</div>";
}

export const seatName = (m, s) => {
  if (s.zoneLabel) {
    return s.zoneLabel + "، شماره " + fa(s.i + 1) + (s.vip ? " ★ VIP" : "");
  }
  const prefix =
    m.tables?.some((t) => t.g === s.g) || m.type !== "row" ? "میز " : "ردیف ";
  return prefix + fa(s.g + 1) + "، صندلی " + fa(s.i + 1) + (s.vip ? " ★ VIP" : "");
};

export const prices = (m) =>
  [...new Set((m.seats || []).map((s) => s.price))].sort((a, b) => b - a);

export function eventMinPrice(e) {
  if (e.seatMode === "general") return Number(e.generalPrice) || 0;
  return e.map?.seats?.length
    ? Math.min(...e.map.seats.map((s) => s.price))
    : 0;
}

export function eventMaxPrice(e) {
  if (e.seatMode === "general") return Number(e.generalPrice) || 0;
  return e.map?.seats?.length
    ? Math.max(...e.map.seats.map((s) => s.price))
    : 0;
}

export function socialHref(kind, val) {
  const v = String(val || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, "");
  return kind === "instagram"
    ? "https://instagram.com/" + encodeURIComponent(handle)
    : "https://t.me/" + encodeURIComponent(handle);
}

export function timeRange(e) {
  return e.endTime ? fa(e.time) + " تا " + fa(e.endTime) : fa(e.time);
}
