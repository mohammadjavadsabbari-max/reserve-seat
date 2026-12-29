import { S, button, colors, fa, ico, key, main, money, seatName, prices } from "./core.js";

export const controls = () =>
  "<div class=flex>" +
  button("＋", "plus", "icon") +
  button(fa(Math.round(S.zoom * 100)) + "٪", "fit", "link") +
  button("−", "minus", "icon") +
  "</div>";

export function mapView(m, edit = false, taken = [], locked = false) {
  if (!m || m.type === "general") {
    const cap = m?.generalCapacity || 0;
    const price = m?.generalPrice || 0;
    return (
      '<div class="panel soft stack" style="text-align:center;padding:28px">' +
      "<h3>پذیرش عمومی (بدون صندلی شماره‌گذاری‌شده)</h3>" +
      "<small class=muted>ظرفیت کل هر نوبت: " +
      fa(cap) +
      " نفر · قیمت پایه: " +
      money(price) +
      " تومان</small></div>"
    );
  }

  const ps = prices(m);
  const color = (s) => colors[ps.indexOf(s.price)];
  const pos = (s, extra = "") =>
    'style="left:' + s.x + "px;top:" + s.y + "px;" + extra + '"';
  const isCamp = m.type === "camp";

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

  const campDecor = isCamp
    ? '<div class="camp-fire" style="left:' +
      (m.firepit?.x || 380) +
      "px;top:" +
      (m.firepit?.y || 235) +
      'px">' +
      ico("fire") +
      "<span>آتشدان</span></div>" +
      '<span class="label" style="left:105px;top:383px">زیرانداز / پاف VIP</span>' +
      '<span class="label" style="left:380px;top:522px">صندلی کمپ</span>'
    : "";

  const hasVip = m.seats.some((s) => s.vip);

  return (
    '<div class="scroll ' +
    (edit && !locked ? "editor" : "") +
    '"><div class=map style="width:' +
    m.width +
    "px;height:" +
    m.height +
    "px;zoom:" +
    S.zoom +
    '"><div class="stage ' +
    (isCamp ? "camp-screen" : "") +
    '">' +
    (isCamp ? "پرده نمایش روباز" : "صحنه") +
    "</div>" +
    campDecor +
    (m.tables || [])
      .map((t) => {
        const tSeats = m.seats.filter((s) => s.g === t.g);
        const allSel = tSeats.length && tSeats.every((s) => S.selected.has(s.id));
        const isChosen = (edit && S.activeTable === t.g) || allSel;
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
          sel = S.selected.has(s.id),
          label =
            seatName(m, s) +
            " — " +
            money(s.price) +
            " تومان" +
            (off ? " (رزرو شده)" : "");
        const zoneCls = s.zone ? "zone-" + s.zone + " " : "";
        return button(
          off ? "×" : sel ? "✓" : fa(s.i + 1),
          "seat:" + s.id,
          "seat " +
            zoneCls +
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
    (isCamp
      ? ps
          .map((p, i) => {
            const sample = m.seats.find((s) => s.price === p);
            const zName = sample?.zoneLabel ? sample.zoneLabel + " — " : "";
            return key(colors[i], zName + money(p) + " تومان");
          })
          .join("")
      : ps.map((p, i) => key(colors[i], money(p) + " تومان")).join("")) +
    (hasVip ? key("vip-key", "صندلی VIP") : "") +
    key("selected", "انتخاب شما") +
    (edit ? "" : key("taken", "رزرو شده")) +
    "</div>"
  );
}

let drag = null;
export let ignoreClick = false;

export function bindMapPointer(getMap) {
  main.onpointerdown = (ev) => {
    ignoreClick = false;
    const el = ev.target.closest(".editor button");
    if (!el) return;
    const m = getMap();
    if (!m) return;
    const [type, k] = el.dataset.act.split(":");
    const tbl = type === "table" ? (m.tables || []).find((t) => t.g === +k) : null;
    const items =
      type === "table"
        ? tbl
          ? [tbl, ...m.seats.filter((s) => s.g === +k)]
          : []
        : [m.seats.find((s) => s.id === k)].filter(Boolean);
    if (!items.length) return;
    drag = {
      x: ev.clientX,
      y: ev.clientY,
      m,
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
    let dx = Math.round((ev.clientX - drag.x) / S.zoom);
    let dy = Math.round((ev.clientY - drag.y) / S.zoom);
    if (!ignoreClick && Math.hypot(dx, dy) < 5) return;
    ignoreClick = true;
    for (const { x, y, s } of drag.items) {
      const padX = s.id ? 18 : Math.round((s.w || 86) / 2);
      const padY = s.id ? 18 : Math.round((s.h || 86) / 2);
      dx = Math.max(padX - x, Math.min(dx, drag.m.width - padX - x));
      dy = Math.max(48 + padY - y, Math.min(dy, drag.m.height - padY - y));
    }
    for (const { el, x, y, s } of drag.items) {
      s.x = x + dx;
      s.y = y + dy;
      if (el) {
        el.style.left = s.x + "px";
        el.style.top = s.y + "px";
      }
    }
  };

  main.onpointerup = main.onpointercancel = () => {
    drag = null;
    setTimeout(() => (ignoreClick = false), 200);
  };
}
