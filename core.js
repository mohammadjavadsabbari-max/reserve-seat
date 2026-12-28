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

export const logoSvg =
  '<svg width="38" height="38" viewBox="0 0 38 38"><rect x="7" y="2" width="24" height="21" rx="7" fill="#fa5828"/><path d="M3 18V23Q3 29 9 29H29Q35 29 35 23V18M10 30V35M28 30V35" stroke="#fa5828" stroke-width="5" fill="none" stroke-linecap="round"/></svg>';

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
    row("<h2>" + t + "</h2>", button("×", "close", "icon")) +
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
  return `<svg viewBox="0 0 ${n} ${n}" fill="#172139">${rects}</svg>`;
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
    ["#192138", "#ff6837", "#ac99ff"],
    ["#4c2041", "#ffbb75", "#e573a2"],
    ["#0d4948", "#b3d96b", "#55c6ae"],
    ["#26204c", "#8ae5db", "#839cff"],
  ];
  const [bg, c, d] = palettes[n % 4];
  let paths = "";
  for (let i = 0; i < 38; i++)
    paths +=
      '<path d="M-20 ' +
      i * 4 +
      " C160 " +
      (250 + i * 3 - (n % 4) * 40) +
      " 260 " +
      (-140 + i * 6 + (n % 4) * 55) +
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
    (wide ? 195 : 242 + (n % 4) * 65) +
    '" cy="86" r="65" fill="' +
    c +
    '"/>' +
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
    (name ? "<b>" + esc(name) + "</b>" : "");
  if (clickable && e?.organizerId) {
    return '<a class="presenter" href="#organizer/' + esc(e.organizerId) + '">' + inner + "</a>";
  }
  return '<div class="presenter">' + inner + "</div>";
}

export const seatName = (m, s) => {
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
