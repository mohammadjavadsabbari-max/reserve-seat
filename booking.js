import {
  S,
  badge,
  bdi,
  button,
  coverHtml,
  date,
  esc,
  eventById,
  eventMaxPrice,
  eventMinPrice,
  fa,
  ico,
  link,
  main,
  metaList,
  money,
  openDay,
  presenterView,
  qrSvg,
  row,
  seatName,
  stateClass,
  states,
  timeRange,
  title,
} from "./core.js";
import { controls, mapView } from "./map.js";

export function eventDetailView(e) {
  if (e.paused) {
    main.innerHTML =
      '<div class="panel stack"><h2>فروش این رویداد موقتاً متوقف شده است</h2>' +
      link("بازگشت به رویدادها", "") +
      "</div>";
    return;
  }
  const ds = e.days.filter((d) => openDay(e, d));
  if (!ds.length) {
    main.innerHTML =
      '<div class="panel stack"><h2>مهلت رزرو این رویداد به پایان رسیده است</h2>' +
      link("بازگشت به رویدادها", "") +
      "</div>";
    return;
  }
  if (!ds.includes(S.day)) S.day = ds[0];

  const isGeneral = e.seatMode === "general";
  const takenOnDay = e.takenCount?.[S.day] || 0;
  const remainingOnDay = Math.max(0, (e.dayCapacity || 0) - takenOnDay);
  const seats = isGeneral
    ? []
    : e.map.seats.filter((s) => S.selected.has(s.id));
  if (isGeneral) {
    S.qty = Math.max(1, Math.min(remainingOnDay || 1, S.qty || 1, 20));
  }
  const totalAmount = isGeneral
    ? remainingOnDay > 0
      ? S.qty * (Number(e.generalPrice) || 0)
      : 0
    : seats.reduce((n, s) => n + s.price, 0);
  const minP = eventMinPrice(e),
    maxP = eventMaxPrice(e);
  const canProceed = isGeneral ? remainingOnDay > 0 && S.qty >= 1 : seats.length > 0;

  main.innerHTML =
    '<section class="hero">' +
    coverHtml(e.cover, e.categoryId, e.title, true) +
    presenterView(e, true) +
    '<div class="flex wrap" style="margin:10px 0">' +
    badge(e.category, "hot") +
    (e.subcategory ? badge(e.subcategory) : "") +
    (e.isHiddenLocation ? badge("محدوده تقریبی") : "") +
    "</div>" +
    "<h1>" +
    esc(e.title) +
    "</h1>" +
    metaList([
      ico("pin") +
        '<a href="#venue/' +
        esc(e.venueId) +
        '" style="text-decoration:underline">' +
        esc(e.isHiddenLocation ? e.area || e.place : e.venueName || e.place) +
        "</a>",
      ico("calendar") + "<span>" + date(S.day) + "</span>",
      ico("clock") + "<span>ساعت " + timeRange(e) + "</span>",
    ]) +
    (e.desc ? "<p>" + esc(e.desc) + "</p>" : "") +
    "</section>" +
    '<div class="stats" style="margin:20px 0">' +
    '<div class="panel kpi"><small>محدوده / مکان</small><b style="font-size:15px">' +
    esc(e.isHiddenLocation ? e.area || e.place : e.place) +
    "</b></div>" +
    '<div class="panel kpi"><small>قیمت بلیت</small><b style="font-size:16px">' +
    (minP === maxP ? money(minP) : "از " + money(minP) + " تا " + money(maxP)) +
    " تومان</b></div>" +
    '<div class="panel kpi"><small>ظرفیت روز انتخابی</small><b style="font-size:16px">' +
    fa(remainingOnDay) +
    " از " +
    fa(e.dayCapacity) +
    " نفر</b></div>" +
    '<div class="panel kpi"><small>صفحه میزبان و مکان</small><div class="flex wrap" style="gap:8px">' +
    link("صفحه برگزارکننده", "organizer/" + e.organizerId, "chip compact") +
    link("صفحه مکان", "venue/" + e.venueId, "chip compact") +
    "</div></div></div>" +
    (e.isHiddenLocation
      ? '<div class="approx-map" style="margin-bottom:20px">' +
        '<div class="approx-radar">' +
        ico("pin") +
        "</div>" +
        '<div class="stack" style="gap:4px"><b>محدوده تقریبی: ' +
        esc(e.area || e.place) +
        "</b><small class=muted>آدرس دقیق و لوکیشن پس از تایید رزرو در بلیت نمایش داده می‌شود.</small></div></div>"
      : "") +
    row(
      '<div class="flex wrap"><h2>انتخاب روز اجرا</h2>' +
        ds
          .map((d) => {
            const rem = Math.max(0, (e.dayCapacity || 0) - (e.takenCount?.[d] || 0));
            return button(
              date(d) + " (" + fa(rem) + " آزاد)",
              "day:" + d,
              "chip " + (S.day === d ? "on" : ""),
            );
          })
          .join("") +
        "</div>",
      "<small>مرحله ۱ از ۲</small>",
      "top",
    ) +
    '<div class=grid><div class="stack"><section class="panel stack">' +
    (isGeneral
      ? "<h2>انتخاب تعداد بلیت (پذیرش عمومی)</h2>" +
        (remainingOnDay <= 0
          ? '<div class="note">ظرفیت این روز تکمیل شده است.</div>'
          : '<div class="soft row"><div><b>تعداد بلیت درخواستی</b><br><small class=muted>هر بلیت: ' +
            money(e.generalPrice) +
            " تومان، باقی‌مانده: " +
            fa(remainingOnDay) +
            ' نفر</small></div><div class="flex">' +
            button("−", "qty:-1", "icon") +
            '<b style="min-width:32px;text-align:center">' +
            fa(S.qty) +
            "</b>" +
            button("＋", "qty:1", "icon") +
            "</div></div>")
      : row(
          "<h2>" +
            (e.map?.type === "camp" ? "پلن فضای باز سینما کمپ" : "انتخاب صندلی یا میز") +
            "</h2>",
          controls(),
        ) +
        mapView(e.map, false, e.busy[S.day] || [])) +
    "</section>" +
    (e.amenities?.length || e.rules
      ? '<section class="panel stack">' +
        (e.amenities?.length
          ? '<h3>امکانات و خدمات این برنامه</h3><div class="flex wrap">' +
            e.amenities.map((a) => badge(esc(a), "hot")).join("") +
            "</div>"
          : "") +
        (e.rules
          ? "<h3>قوانین و نکات شرکت در رویداد</h3><p class=muted>" + esc(e.rules) + "</p>"
          : "") +
        "</section>"
      : "") +
    '</div><aside class="panel stack sticky">' +
    row(
      "<h2>خلاصه رزرو</h2>",
      "<b>" + fa(isGeneral ? (remainingOnDay ? S.qty : 0) : seats.length) + " بلیت</b>",
    ) +
    "<hr>" +
    metaList([
      ico("calendar") + "<span>" + date(S.day) + "</span>",
      ico("clock") + "<span>" + timeRange(e) + "</span>",
    ]) +
    (isGeneral
      ? '<div class="soft row"><span>پذیرش عمومی (' +
        fa(remainingOnDay ? S.qty : 0) +
        " نفر)</span><b>" +
        money(totalAmount) +
        " تومان</b></div>"
      : '<div class="stack list">' +
        (seats
          .map((s) =>
            row(
              button("×　" + seatName(e.map, s), "seat:" + s.id, "link"),
              "<b>" + money(s.price) + "</b>",
              "soft",
            ),
          )
          .join("") || "<small>جایگاه دلخواهت را از روی نقشه انتخاب کن.</small>") +
        "</div>") +
    "<hr>" +
    row("مبلغ کل", "<b>" + money(totalAmount) + " تومان</b>") +
    button("ادامه رزرو ←", "contact", "btn", canProceed ? "" : "disabled") +
    '<small class="muted" style="text-align:center">سیستم رزرو و بلیت‌دهی توسط جایگاه</small>' +
    button("گزارش مشکل یا شکایت", "openReport:event:" + e.id, "link") +
    "</aside></div>";
}

export function details(b) {
  const e = eventById(b.event);
  if (!e) return "<small>کد پیگیری " + bdi(b.id) + "</small>";
  const seatText =
    e.seatMode === "general"
      ? "پذیرش عمومی، " + fa(b.qty || 1) + " نفر"
      : e.map.seats
          .filter((s) => JSON.parse(b.seats || "[]").includes(s.id))
          .map((s) => seatName(e.map, s))
          .join(" / ") || fa(b.qty || 1) + " بلیت";
  const shownPlace = b.exactPlace
    ? b.exactPlace
    : e.isHiddenLocation
      ? (e.area || e.place) + " (آدرس دقیق پس از تأیید در بلیت نمایش داده می‌شود)"
      : e.place;

  return (
    presenterView(e, true) +
    "<h3>" +
    esc(e.title) +
    "</h3>" +
    metaList([
      ico("pin") + "<span>" + esc(shownPlace) + "</span>",
      ico("calendar") + "<span>" + date(b.day) + "</span>",
      ico("clock") + "<span>" + timeRange(e) + "</span>",
    ]) +
    '<div class="soft">' +
    seatText +
    "</div>" +
    row("مبلغ کل", "<b>" + money(b.total) + " تومان</b>") +
    "<small>کد پیگیری: " +
    bdi(b.id) +
    "</small>"
  );
}

export function paymentView(b) {
  if (!b || !["held", "rejected"].includes(b.state)) return customerPanel();
  const e = eventById(b.event);
  if (!e) return customerPanel();
  main.innerHTML =
    title(
      b.state === "rejected" ? "ارسال مجدد رسید" : "تکمیل رزرو",
      "<small>مرحله ۲ از ۲ — پرداخت و ارسال رسید</small>",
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
    '<div class=bank>کارت مقصد<div class="number">' +
    (e.card ? bdi(fa(e.card.match(/.{4}/g).join(" "))) : bdi("•••• •••• •••• ••••")) +
    "</div>" +
    row(
      "به نام " + esc(e.holder || "نامشخص"),
      e.card ? button("کپی شماره کارت", "copy", "") : "",
    ) +
    '</div><label class=upload><span id=file-label>انتخاب تصویر رسید واریز (کلیک کنید)</span><input type=file name=receipt accept="image/*" required></label><button class=btn>ارسال رسید و ثبت نهایی</button></form><aside class="panel stack">' +
    details(b) +
    (b.state === "held"
      ? "<div class=note>مهلت ارسال رسید: <b id=clock></b></div>"
      : "") +
    "<small>پس از تأیید، بلیت دیجیتال و در صورت مخفی بودن مکان، آدرس دقیق در «رزروهای من» نمایش داده می‌شود.</small>" +
    (b.state === "held"
      ? button("لغو و آزاد کردن صندلی‌ها", "cancel:" + b.id, "link")
      : link("بازگشت به پنل مشتری", "mine", "link")) +
    "</aside></div>";

  if (b.state === "held") {
    function tick() {
      const n = Math.ceil((b.expires - Date.now()) / 1000);
      if (n <= 0) {
        clearInterval(S.timer);
        location.hash = "mine";
        return;
      }
      const el = document.querySelector("#clock");
      if (el)
        el.textContent = fa(
          Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"),
        );
    }
    S.timer = setInterval(tick, 1000);
    tick();
  }
}

export function customerPanel() {
  const { mine } = S.data;
  const list = mine.filter(
    (b) => S.mineFilter === "all" || b.state === S.mineFilter,
  );
  const counts = {
    all: mine.length,
    confirmed: mine.filter((b) => b.state === "confirmed").length,
    pending: mine.filter((b) => b.state === "pending").length,
    held: mine.filter((b) => b.state === "held").length,
    rejected: mine.filter((b) => b.state === "rejected").length,
  };
  main.innerHTML =
    title(
      "پنل مشتری و رزروهای من",
      "<div class=flex>" +
        button("به‌روزرسانی", "reload") +
        link("مشاهده رویدادها", "") +
        "</div>",
    ) +
    '<div class="panel stack" style="margin-bottom:22px"><div class="row"><div><h2>پیگیری رزرو با کد پیگیری</h2><small>اگر در مرورگر یا دستگاه دیگری رزرو کرده‌اید، با کد پیگیری و شماره موبایل آن را اضافه کنید.</small></div></div>' +
    '<form id="track" class="toolbar" style="margin-bottom:0">' +
    '<input required name="code" placeholder="کد پیگیری" dir="ltr">' +
    '<input required name="phone" inputmode="tel" dir="ltr" maxlength="11" placeholder="09123456789">' +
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
          "chip " + (S.mineFilter === k ? "on" : ""),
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
            bdi(b.phone),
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

export function ticketView(b) {
  if (!b || b.state !== "confirmed") return customerPanel();
  const e = eventById(b.event);
  if (!e) return customerPanel();
  const qrData = b.ticketToken || b.id;
  const seatText =
    e.seatMode === "general"
      ? "پذیرش عمومی، " + fa(b.qty || 1) + " نفر"
      : e.map.seats
          .filter((s) => JSON.parse(b.seats || "[]").includes(s.id))
          .map((s) => seatName(e.map, s))
          .join(" / ");
  main.innerHTML =
    '<div class="no-print">' +
    title(
      "بلیط دیجیتال",
      '<div class="flex wrap">' +
        link("بازگشت به پنل مشتری", "mine") +
        link("اعتبارسنجی بلیت", "verify/" + encodeURIComponent(qrData), "chip") +
        button("چاپ / ذخیره PDF", "print", "btn") +
        "</div>",
    ) +
    "</div>" +
    '<article class="panel stack ticket">' +
    row(
      "<div>" +
        badge(
          b.checkedInAt ? "اسکن و استفاده‌شده" : "تأیید شده و معتبر",
          b.checkedInAt ? "warn" : "ok",
        ) +
        presenterView(e, true) +
        "<h1 style='margin-top:8px'>" +
        esc(e.title) +
        "</h1>" +
        metaList([
          ico("pin") + "<span>" + esc(b.exactPlace || e.place) + "</span>",
          ico("calendar") + "<span>" + date(b.day) + "</span>",
          ico("clock") + "<span>" + timeRange(e) + "</span>",
        ]) +
        "</div>",
      '<div class="qr">' + qrSvg(qrData) + "</div>",
    ) +
    "<hr>" +
    '<div class="pair">' +
    "<div class=soft><small>نام دارنده بلیط</small><div><b>" +
    esc(b.name) +
    "</b></div></div>" +
    "<div class=soft><small>شماره موبایل</small><div><b>" +
    bdi(b.phone) +
    "</b></div></div>" +
    "<div class=soft><small>کد پیگیری</small><div><b>" +
    bdi(b.id) +
    "</b></div></div>" +
    "<div class=soft><small>مبلغ پرداخت‌شده</small><div><b>" +
    money(b.total) +
    " تومان</b></div></div>" +
    "</div>" +
    "<div class=soft><small>جایگاه / تعداد</small><div><b>" +
    seatText +
    "</b></div></div>" +
    "<small class=muted>سیستم رزرو و بلیت‌دهی توسط جایگاه — کد دیجیتال بلیت در ورودی سالن قابل استعلام است.</small>" +
    "</article>";
}

export function verifyView(initialToken = "") {
  const token = initialToken ? decodeURIComponent(initialToken) : "";
  main.innerHTML =
    title("اعتبارسنجی و کنترل ورود بلیت", link("بازگشت به سایت", "")) +
    '<div class="panel stack" style="max-width:620px;margin:auto">' +
    "<p class=muted>کد پیگیری یا توکن QR بلیت را وارد کنید تا اعتبار آن بررسی شود.</p>" +
    '<form id="verify-form" class="stack">' +
    '<input required name="token" dir="ltr" value="' +
    esc(token) +
    '" placeholder="کد پیگیری یا توکن امضاشده QR">' +
    '<div class="pair">' +
    '<button class="btn">بررسی اعتبار بلیت</button>' +
    (S.data.account || S.data.superAdmin
      ? button("بررسی و ثبت ورود", "checkInTicket", "chip")
      : "") +
    "</div></form>" +
    '<div id="verify-result"></div></div>';
}
