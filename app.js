import { layout } from "./layout.js";
// برای اتصال به سرور Node.js (server.js)، خط زیر را به "./api.js" تغییر دهید:
import { api } from "./browser.js";

const $ = (s) => document.querySelector(s),
  main = $("main"),
  dialog = $("dialog"),
  root = document.documentElement;
const esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  fa = (s) => String(s).replace(/[0-9]/g, (n) => "۰۱۲۳۴۵۶۷۸۹"[n]),
  en = (s) => String(s).replace(/[۰-۹٠-٩]/g, (n) => String(n.charCodeAt(0) % 16)),
  money = (n) => n.toLocaleString("fa-IR"),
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
  day,
  selected = new Set(),
  doc,
  timer,
  notice,
  route,
  id,
  zoom = 1;

const categories = ["موسیقی", "تئاتر", "نشست", "سایر"],
  colors = ["purple", "green", "gold", "blue", "pink"],
  states = {
    held: "در انتظار پرداخت",
    pending: "در انتظار تأیید",
    confirmed: "تأیید شده",
    rejected: "رد شده",
  };

const event = (k) => data.events.find((e) => e.id === k),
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

function readImage(file) {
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
        const maxW = 1200;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function art(cat, wide = false) {
  const n = Math.max(0, categories.indexOf(cat)),
    [bg, c, d] = [
      ["#192138", "#ff6837", "#ac99ff"],
      ["#4c2041", "#ffbb75", "#e573a2"],
      ["#0d4948", "#b3d96b", "#55c6ae"],
      ["#26204c", "#8ae5db", "#839cff"],
    ][n];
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
  $("header").innerHTML =
    "<nav>" +
    link(logo + "جایگاه", "", "logo") +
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

function home() {
  const visible = data.events
    .filter(
      (e) =>
        e.days.some((d) => openDay(e, d)) &&
        (filter === "همه" || filter === e.category),
    )
    .reverse();
  main.innerHTML =
    '<section class="hero home">' +
    art("موسیقی", true) +
    "<h1>این بار کجا می‌نشینی؟</h1><p>روز اجرا و صندلی دلخواهت را روی نقشه سالن انتخاب کن.</p></section>" +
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
    "<div class=cards>" +
    visible
      .map((e) => {
        const ds = e.days.filter((d) => openDay(e, d));
        return link(
          art(e.category) +
            "<div class=pad><small>" +
            date(ds[0]) +
            (ds.length > 1 ? " و " + fa(ds.length - 1) + " روز دیگر" : "") +
            " · " +
            esc(e.place) +
            "</small><h2>" +
            esc(e.title) +
            "</h2>" +
            row(
              "<small>از " +
                money(Math.min(...e.map.seats.map((s) => s.price))) +
                " تومان</small>",
              "<b class=accent>انتخاب صندلی　←</b>",
            ) +
            "</div>",
          "book/" + e.id,
          "card",
        );
      })
      .join("") +
    "</div>" +
    (!visible.length ? "فعلاً اجرایی برای این دسته وجود ندارد." : "");
}

const seatName = (m, s) =>
    (m.type === "round" ? "میز " : "ردیف ") +
    fa(s.g + 1) +
    "، صندلی " +
    fa(s.i + 1),
  prices = (m) =>
    [...new Set(m.seats.map((s) => s.price))].sort((a, b) => b - a);

function mapView(m, edit = false, taken = []) {
  const ps = prices(m),
    color = (s) => colors[ps.indexOf(s.price)],
    pos = (s) => 'style="left:' + s.x + "px;top:" + s.y + 'px"',
    locked = edit && doc.locked;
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
    m.tables
      .map((t) =>
        button(
          "میز " + fa(t.g + 1),
          "table:" + t.g,
          "table " +
            (m.seats.filter((s) => s.g === t.g).every((s) => selected.has(s.id))
              ? "chosen"
              : ""),
          pos(t) + (!edit || locked ? " disabled" : ""),
        ),
      )
      .join("") +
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
        return (
          (m.type === "row" && !s.i
            ? '<span class=label style="left:' +
              (m.width / 2 + ((m.count - 1) / 2) * 46 + 57) +
              "px;top:" +
              s.y +
              'px">' +
              fa(s.g + 1) +
              "</span>"
            : "") +
          button(
            off ? "×" : sel ? "✓" : fa(s.i + 1),
            "seat:" + s.id,
            "seat " + (off ? "taken" : sel ? "selected" : color(s)),
            pos(s) +
              ' title="' +
              label +
              '" aria-label="' +
              label +
              '" aria-pressed="' +
              sel +
              '" ' +
              (off || locked ? "disabled" : ""),
          )
        );
      })
      .join("") +
    '</div></div><hr><div class="row wrap">' +
    ps.map((p, i) => key(colors[i], money(p) + " تومان")).join("") +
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
  const ds = e.days.filter((d) => openDay(e, d));
  if (!ds.length) return (main.textContent = "مهلت رزرو تمام شده است");
  if (!ds.includes(day)) day = ds[0];
  const seats = e.map.seats.filter((s) => selected.has(s.id));
  main.innerHTML =
    "<section class=hero>" +
    art(e.category, true) +
    "<h1>" +
    esc(e.title) +
    "</h1><p>" +
    esc(e.place) +
    "　 ·　 ساعت " +
    fa(e.time) +
    "</p></section>" +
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
  return (
    "<h2>" +
    esc(e.title) +
    "</h2><small>" +
    esc(e.place) +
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
    b.id +
    "</bdi></small>"
  );
}

function payment(b) {
  if (!b || b.state !== "held") return orders(false);
  const e = event(b.event);
  main.innerHTML =
    title(
      "تکمیل رزرو",
      "<small>مرحله ۲ از ۲　 /　 پرداخت و ارسال رسید</small>",
    ) +
    '<div class=grid><form id=upload class="panel stack"><h2>پرداخت کارت‌به‌کارت</h2>' +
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
    "<div class=note>مهلت ارسال رسید　<b id=clock></b></div><small>بعد از ارسال رسید، وضعیت رزرو از بخش رزروهای من قابل پیگیری است.</small>" +
    button("لغو و آزاد کردن صندلی‌ها", "cancel", "link") +
    "</aside></div>";
  function tick() {
    let n = Math.ceil((b.expires - Date.now()) / 1000);
    if (n <= 0) {
      clearInterval(timer);
      toast("مهلت پرداخت تمام شد");
      location.hash = "mine";
      return;
    }
    $("#clock").textContent = fa(
      Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"),
    );
  }
  timer = setInterval(tick, 1000);
  tick();
}

function orders(admin) {
  let list = admin ? data.orders : data.mine;
  main.innerHTML =
    title(
      admin ? "مدیریت رزروها" : "رزروهای من",
      "<div class=flex>" +
        button("به‌روزرسانی", "reload") +
        link(admin ? "رویدادهای من" : "مشاهده رویدادها", admin ? "admin" : "") +
        "</div>",
    ) +
    (admin
      ? ""
      : "<p class=muted>رزروهای ثبت‌شده با همین مرورگر را اینجا می‌بینی.</p><br>") +
    "<div class=cards>" +
    list
      .map(
        (b) =>
          '<article class="panel stack">' +
          row(
            "<b class=note>" + states[b.state] + "</b>",
            admin ? "<bdi>" + esc(b.phone) + "</bdi>" : "",
          ) +
          details(b) +
          esc(b.name) +
          (admin && b.state !== "held"
            ? link("مشاهده رسید", "receipt/" + b.id, "chip")
            : !admin && b.state === "held"
              ? link("ادامه پرداخت", "pay/" + b.id, "btn")
              : "") +
          "</article>",
      )
      .join("") +
    "</div>" +
    (!list.length ? "هنوز رزروی ثبت نشده است." : "");
}

function adminPage() {
  main.innerHTML =
    title(
      "رویدادهای من",
      '<div class="flex wrap">' +
        button("خروج", "logout", "link") +
        link(
          "مدیریت رزروها (" +
            fa(data.orders.filter((b) => b.state === "pending").length) +
            ")",
          "orders",
        ) +
        link("＋ ساخت رویداد", "edit", "btn") +
        "</div>",
    ) +
    "<div class=stack>" +
    data.events
      .map((e) =>
        row(
          "<div><h2>" +
            esc(e.title) +
            "</h2><small>" +
            esc(e.place) +
            " · " +
            fa(e.map.seats.length) +
            " صندلی · " +
            fa(e.days.length) +
            " روز</small></div>",
          "<div class=flex>" +
            link("نمایش", "book/" + e.id) +
            link("ویرایش و طراحی سالن", "edit/" + e.id, "btn") +
            "</div>",
          "panel",
        ),
      )
      .join("") +
    "</div>";
}

function edit() {
  if (!doc)
    doc = event(id)
      ? structuredClone(event(id))
      : {
          title: "",
          place: "",
          time: "20:00",
          days: [],
          category: "موسیقی",
          card: "",
          holder: "",
          map: layout("row", 6, 12),
        };
  const m = doc.map,
    round = m.type === "round",
    lock = doc.locked ? "disabled" : "";
  main.innerHTML =
    "<form id=save>" +
    title(
      "طراحی سالن",
      '<div class="flex wrap">' +
        link("بازگشت", "admin") +
        button("پیش‌نمایش", "preview") +
        "<button class=btn>ذخیره و انتشار</button></div>",
    ) +
    '<details class="panel" ' +
    (!id ? "open" : "") +
    '><summary style="cursor:pointer"><b>مشخصات رویداد و حساب مقصد　</b>' +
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
    input("نام صاحب حساب", "holder", doc.holder, "maxlength=80") +
    '</div><br><div class="flex wrap">' +
    button("＋ افزودن روز", "add") +
    '<div class="flex wrap" id=dates></div></div></details><br><div class="grid admin"><aside class="panel stack"><h2>تنظیمات چیدمان</h2>' +
    (lock
      ? "<div class=note>این رویداد رزرو دارد. فقط افزودن روز و ویرایش عنوان، مکان، حساب مقصد و دسته‌بندی ممکن است.</div>"
      : "<div class=tabs>" +
        button("◉　میز گرد", "type:round", "chip " + (round ? "on" : "")) +
        button("▦　ردیفی", "type:row", "chip " + (!round ? "on" : "")) +
        "</div><div class=pair>" +
        input(
          round ? "تعداد میزها" : "تعداد ردیف‌ها",
          "groups",
          m.groups,
          "type=number min=1 max=30",
        ) +
        input(
          round ? "صندلی هر میز" : "صندلی هر ردیف",
          "count",
          m.count,
          "type=number min=1 max=" + (round ? 16 : 30),
        ) +
        "</div>" +
        button("ساخت مجدد نقشه", "build")) +
    row("تعداد کل صندلی‌ها", "<b>" + fa(m.seats.length) + " عدد</b>") +
    '<div id=pricing class=stack></div></aside><section class="panel stack sticky"><div id=canvas class=stack></div><small>برای جابه‌جایی، میز یا صندلی را بکشید و رها کنید. با کلیک روی میز تمام صندلی‌های آن انتخاب می‌شوند.</small></section></div></form>';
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
  $("#pricing").innerHTML = doc.locked
    ? ""
    : "<hr><h3>قیمت‌گذاری</h3>" +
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
      );
}

function sync() {
  if (!$("#save")) return;
  for (const [k, v] of new FormData($("#save")))
    if (!["count", "groups"].includes(k))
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

function render() {
  nav();
  const e = event(id);
  if (["admin", "orders", "edit", "receipt"].includes(route) && !data.admin) {
    main.innerHTML =
      '<form id=login class="panel stack" style="max-width:420px;margin:8vh auto"><h1>ورود برگزارکننده</h1>' +
      "<p class=muted>برای مدیریت رویدادها و بررسی رسیدهای واریز وارد شوید.</p>" +
      input("رمز عبور", "password", "", 'type=password autocomplete=current-password') +
      "<button class=btn>ورود</button></form>";
    return;
  }
  if (route === "book" && e) return book(e);
  if (route === "pay") return payment(data.mine.find((b) => b.id === id));
  if (route === "mine" || route === "orders") return orders(route === "orders");
  if (route === "admin") return adminPage();
  if (route === "edit") return edit();
  if (route === "receipt") {
    const b = data.orders.find((b) => b.id === id);
    if (!b) return orders(true);
    main.innerHTML =
      title("بررسی رسید", link("بازگشت", "orders")) +
      '<div class=grid><div class="panel stack">' +
      (b.receipt
        ? '<img class=receipt src="' + esc(b.receipt) + '" alt="رسید واریز">'
        : '<p class=muted>تصویر رسیدی ثبت نشده است.</p>') +
      '</div><div class="panel stack">' +
      details(b) +
      esc(b.name) +
      " · " +
      fa(b.phone) +
      "<b>" +
      states[b.state] +
      "</b>" +
      (b.state === "pending"
        ? button("تأیید واریز", "review:confirmed", "btn") +
          button("رد رسید و آزادسازی", "review:rejected")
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
    items =
      type === "table"
        ? [m.tables[k], ...m.seats.filter((s) => s.g === +k)]
        : [m.seats.find((s) => s.id === k)];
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
    const pad = s.id ? 18 : 44;
    dx = Math.max(pad - x, Math.min(dx, doc.map.width - pad - x));
    dy = Math.max(48 + pad - y, Math.min(dy, doc.map.height - pad - y));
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

document.onchange = (ev) => {
  if (ev.target.name === "receipt") {
    const label = $("#file-label");
    if (label)
      label.textContent = ev.target.files[0]
        ? "فایل انتخاب‌شده: " + ev.target.files[0].name
        : "انتخاب تصویر رسید واریز (کلیک کنید)";
  }
};

document.onclick = async (ev) => {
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
        "روز و صندلی را انتخاب کنید و نام و شماره موبایل را بنویسید. ۱۵ دقیقه برای ارسال تصویر رسید فرصت دارید. وضعیت تأیید را در رزروهای من ببینید.",
      );
    if (a === "close") dialog.close();
    if (a === "reload") await load();
    if (a === "filter") {
      filter = k;
      home();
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
      let seats = doc.map.seats.filter((s) => s.g === +k),
        off = seats.every((s) => selected.has(s.id));
      seats.forEach((s) => (off ? selected.delete(s.id) : selected.add(s.id)));
      paint();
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
          "<small>بعد از ثبت، ۱۵ دقیقه برای ارسال رسید فرصت دارید.</small><button class=btn>ثبت و ادامه پرداخت</button></form>",
      );
    if (a === "copy") {
      await navigator.clipboard.writeText(
        event(data.mine.find((b) => b.id === id).event).card,
      );
      toast("شماره کارت کپی شد");
    }
    if (a === "cancel" && confirm("رزرو لغو شود؟")) {
      await api("cancel", { id });
      location.hash = "mine";
    }
    if (a === "logout") {
      await api("logout");
      await load();
    }
    if (
      a === "review" &&
      confirm(
        k === "confirmed"
          ? "واریز را بررسی کرده‌اید و رزرو قطعی شود؟"
          : "رسید رد و صندلی‌ها آزاد شوند؟",
      )
    ) {
      await api("review", { id, state: k });
      location.hash = "orders";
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
      doc.map = layout(
        type,
        +g.value,
        Math.min(+c.value, type === "round" ? 16 : 30),
      );
      selected.clear();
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
      selected = new Set();
      dialog.style.width = "min(860px,96%)";
      modal(
        esc(doc.title) || "پیش‌نمایش",
        esc(doc.place) + " · " + fa(doc.time) + mapView(doc.map),
      );
      selected = saved;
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
        await api("login", values);
        await load();
        break;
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
        if (
          !doc.locked &&
          (+values.groups !== doc.map.groups || +values.count !== doc.map.count)
        )
          throw Error("ابتدا ساخت مجدد نقشه را بزنید");
        await api("save", { event: id, doc });
        location.hash = "admin";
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
