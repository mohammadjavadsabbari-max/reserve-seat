import {
  S,
  badge,
  button,
  date,
  esc,
  eventById,
  fa,
  input,
  link,
  main,
  money,
  openDay,
  row,
  stateClass,
  states,
  title,
} from "./core.js";
import { details } from "./booking.js";

export function orgAuthView() {
  main.innerHTML =
    '<div class="panel stack" style="max-width:460px;margin:5vh auto">' +
    '<div class="tabs">' +
    button("ورود همکاران", "authMode:login", "chip " + (S.authMode === "login" ? "on" : "")) +
    button("ثبت‌نام برگزارکننده / مالک مکان", "authMode:register", "chip " + (S.authMode === "register" ? "on" : "")) +
    "</div>" +
    (S.authMode === "login"
      ? '<form id=login class="stack"><h1>ورود به پنل همکاران</h1>' +
        "<small class=muted>حساب‌های نمونه: برگزارکننده <b>host</b> | کافه <b>cafe_honar</b> | سینمای مستقل <b>indie_film</b> | مالک مکان <b>bam_venue</b> (رمز همه: <b>1234</b>)</small>" +
        input("نام کاربری یا شماره موبایل", "username", "", "maxlength=40") +
        input("رمز عبور", "password", "", 'type=password autocomplete=current-password') +
        "<button class=btn>ورود به پنل</button></form>"
      : '<form id=register class="stack"><h1>ثبت‌نام در مارکت‌پلیس جایگاه</h1>' +
        input("نام مجموعه، کافه، سالن یا برگزارکننده", "name", "", "maxlength=80") +
        '<div class="pair">' +
        input("نام کاربری انگلیسی", "username", "", 'dir=ltr pattern="[a-zA-Z0-9_.-]{3,30}" placeholder="my_group"') +
        input("شهر", "city", "تهران", "maxlength=40") +
        "</div>" +
        input("شماره موبایل", "phone", "", 'inputmode=tel dir=ltr maxlength=11 placeholder="09123456789"') +
        '<div class="soft stack" style="gap:8px"><b>نوع فعالیت خود را انتخاب کنید:</b>' +
        '<label class="flex" style="justify-content:flex-start"><input type="checkbox" name="role_org" checked style="width:auto;margin:0">برگزارکننده رویداد (ساخت رویداد و فروش بلیت)</label>' +
        '<label class="flex" style="justify-content:flex-start"><input type="checkbox" name="role_venue" style="width:auto;margin:0">مالک مکان (ثبت کافه، سینما یا سالن برای میزبانی)</label>' +
        "</div>" +
        input("رمز عبور (حداقل ۴ کاراکتر)", "password", "", 'type=password minlength=4') +
        "<button class=btn>ساخت حساب و ورود</button></form>") +
    "</div>";
}

export function ordersView(embedded = false) {
  const myEvents = S.data.events.filter(
    (e) => !S.data.account || e.organizerId === S.data.account.id,
  );
  const q = S.orderQuery.trim().toLowerCase();
  const list = S.data.orders.filter(
    (b) =>
      (S.orderFilter === "all" || b.state === S.orderFilter) &&
      (S.orderEventFilter === "all" || b.event === S.orderEventFilter) &&
      (!q ||
        b.name.toLowerCase().includes(q) ||
        b.phone.includes(q) ||
        b.id.toLowerCase().includes(q)),
  );
  const html =
    (embedded
      ? row(
          "<h2>مدیریت رزروها و پرداخت‌ها</h2>",
          button("خروجی اکسل (CSV)", "exportCsv:org"),
        )
      : title(
          "مدیریت رزروها",
          '<div class="flex wrap">' +
            button("به‌روزرسانی", "reload") +
            button("خروجی اکسل (CSV)", "exportCsv:org") +
            link("بازگشت به پنل برگزارکننده", "admin") +
            "</div>",
        )) +
    '<div class="toolbar">' +
    '<input id="order-search" type="search" placeholder="جستجوی نام، موبایل یا کد پیگیری..." value="' +
    esc(S.orderQuery) +
    '">' +
    '<select id="order-event">' +
    '<option value="all">همه رویدادها</option>' +
    myEvents
      .map(
        (e) =>
          '<option value="' +
          esc(e.id) +
          '" ' +
          (S.orderEventFilter === e.id ? "selected" : "") +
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
          "chip " + (S.orderFilter === k ? "on" : ""),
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
          '<small class="muted">کارمزد پلتفرم: ' +
          money(b.platformFee || 0) +
          " · سهم شما: " +
          money(b.organizerNet ?? b.total) +
          " تومان</small>" +
          (b.reason ? "<small class=muted>یادداشت: " + esc(b.reason) + "</small>" : "") +
          (b.state !== "held"
            ? link("بررسی رسید و وضعیت", "receipt/" + b.id, "btn")
            : button("آزادسازی صندلی‌ها", "cancel:" + b.id, "chip danger")) +
          "</article>",
      )
      .join("") +
    "</div>" +
    (!list.length ? '<div class="panel muted">رزروی با این فیلتر یافت نشد.</div>' : "");

  if (embedded) return html;
  main.innerHTML = html;
}

export function receiptView() {
  const b =
    S.data.orders.find((x) => x.id === S.id) ||
    S.data.allOrders?.find((x) => x.id === S.id);
  if (!b) return ordersView();
  const back = S.data.superAdmin && !S.data.admin ? "manage" : "orders";
  main.innerHTML =
    title("بررسی رسید و وضعیت سفارش", link("بازگشت", back)) +
    '<div class=grid><div class="panel stack">' +
    (b.receipt
      ? '<img class=receipt src="' + esc(b.receipt) + '" alt="رسید واریز">'
      : '<p class=muted>تصویر رسیدی ثبت نشده است.</p>') +
    '</div><div class="panel stack">' +
    details(b) +
    "<div><b>" +
    esc(b.name) +
    "</b> · <bdi>" +
    fa(b.phone) +
    "</bdi></div>" +
    '<div class="soft row"><span>کارمزد جایگاه</span><b>' +
    money(b.platformFee || 0) +
    " تومان</b></div>" +
    '<div class="soft row"><span>سهم خالص برگزارکننده</span><b>' +
    money(b.organizerNet ?? b.total) +
    " تومان</b></div>" +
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
}

export function orgPanelView() {
  const acc = S.data.account;
  if (!acc || (!acc.roles?.includes("organizer") && !S.data.superAdmin)) {
    if (acc?.roles?.includes("venueOwner")) {
      location.hash = "venue-panel";
      return;
    }
    return orgAuthView();
  }

  const myEvents = S.data.events.filter((e) => e.organizerId === acc.id);
  const confirmed = S.data.orders.filter((b) => b.state === "confirmed");
  const pendingCount = S.data.orders.filter((b) => b.state === "pending").length;
  const soldSeats = confirmed.reduce(
    (n, b) => n + (Number(b.qty) || JSON.parse(b.seats || "[]").length),
    0,
  );
  const gross = confirmed.reduce((n, b) => n + b.total, 0);
  const fees = confirmed.reduce((n, b) => n + (b.platformFee || 0), 0);
  const net = confirmed.reduce((n, b) => n + (b.organizerNet ?? b.total), 0);

  let body = "";
  if (S.orgTab === "events") {
    body =
      '<div class="stats" style="margin-bottom:22px">' +
      '<div class="panel kpi"><small>رویدادهای من</small><b>' +
      fa(myEvents.length) +
      "</b></div>" +
      '<div class="panel kpi"><small>در انتظار تأیید</small><b>' +
      fa(pendingCount) +
      "</b></div>" +
      '<div class="panel kpi"><small>بلیت‌های فروخته‌شده</small><b>' +
      fa(soldSeats) +
      "</b></div>" +
      '<div class="panel kpi"><small>درآمد خالص من</small><b>' +
      money(net) +
      " تومان</b></div></div>" +
      "<div class=stack>" +
      myEvents
        .map((e) => {
          const evOrders = S.data.orders.filter((o) => o.event === e.id);
          const evSold = evOrders
            .filter((o) => o.state !== "rejected")
            .reduce(
              (n, o) => n + (Number(o.qty) || JSON.parse(o.seats || "[]").length),
              0,
            );
          const evTotalCap = (e.dayCapacity || 0) * Math.max(1, e.days.length);
          return row(
            "<div><div class=flex>" +
              "<h2>" +
              esc(e.title) +
              "</h2>" +
              (e.paused ? badge("متوقف", "err") : badge("فعال", "ok")) +
              (e.featured ? badge("ویژه", "hot") : "") +
              "</div><small>" +
              esc(e.venueName || e.place) +
              " · " +
              esc(e.category) +
              " · " +
              fa(e.days.length) +
              " روز · فروش: " +
              fa(evSold) +
              " از " +
              fa(evTotalCap) +
              "</small></div>",
            '<div class="flex wrap">' +
              link("نمایش", "event/" + e.id) +
              link("ویرایش سالن", "edit/" + e.id, "btn") +
              button(e.paused ? "فعال‌سازی" : "توقف فروش", "toggleEvent:" + e.id) +
              button("کپی", "dupEvent:" + e.id) +
              button("حذف", "delEvent:" + e.id, "chip danger") +
              "</div>",
            "panel",
          );
        })
        .join("") +
      (!myEvents.length
        ? '<div class="panel muted">هنوز رویدادی نساخته‌اید. روی «＋ ساخت رویداد» کلیک کنید.</div>'
        : "") +
      "</div>";
  } else if (S.orgTab === "orders") {
    body = ordersView(true);
  } else if (S.orgTab === "venues") {
    const others = S.data.venues.filter((v) => v.ownerId !== acc.id);
    const mine = S.data.venues.filter((v) => v.ownerId === acc.id);
    body =
      '<div class="stack">' +
      (mine.length
        ? '<div class="panel stack"><h3>مکان‌های تحت مالکیت من</h3><div class="flex wrap">' +
          mine
            .map((v) => link(esc(v.name) + " (" + esc(v.type) + ")", "venue/" + v.id))
            .join("") +
          "</div></div>"
        : "") +
      '<div class="panel stack"><h3>درخواست برگزاری در مکان‌های دیگر مارکت‌پلیس</h3>' +
      "<small class=muted>برای برگزاری رویداد در کافه‌ها، سینماها یا سالن‌های دیگران، درخواست همکاری ارسال کنید.</small>" +
      others
        .map((v) => {
          const req = S.data.venueRequests.find(
            (r) => r.venueId === v.id && r.organizerId === acc.id,
          );
          return row(
            "<div><b>" +
              esc(v.name) +
              "</b> " +
              badge(v.type) +
              "<br><small class=muted>" +
              esc(v.city) +
              " · " +
              esc(v.area) +
              " · ظرفیت " +
              fa(v.capacity) +
              " نفر</small></div>",
            '<div class="flex wrap">' +
              link("پروفایل مکان", "venue/" + v.id) +
              (req?.status === "approved"
                ? badge("تأیید شده", "ok")
                : req?.status === "pending"
                  ? badge("در انتظار پاسخ مالک", "warn")
                  : req?.status === "rejected"
                    ? badge("رد شده", "err") +
                      button("درخواست مجدد", "reqVenueAccess:" + v.id)
                    : button("ارسال درخواست", "reqVenueAccess:" + v.id, "btn")) +
              "</div>",
            "soft",
          );
        })
        .join("") +
      "</div></div>";
  } else if (S.orgTab === "finance") {
    body =
      '<div class="stats" style="margin-bottom:20px">' +
      '<div class="panel kpi"><small>فروش ناخالص</small><b>' +
      money(gross) +
      " تومان</b></div>" +
      '<div class="panel kpi"><small>کارمزد پلتفرم</small><b>' +
      money(fees) +
      " تومان</b></div>" +
      '<div class="panel kpi"><small>درآمد خالص برگزارکننده</small><b>' +
      money(net) +
      " تومان</b></div>" +
      '<div class="panel kpi"><small>کل بلیت‌های تأییدشده</small><b>' +
      fa(soldSeats) +
      "</b></div></div>" +
      '<div class="panel stack"><h3>گزارش فروش به تفکیک رویداد</h3>' +
      (myEvents
        .map((e) => {
          const evConf = confirmed.filter((o) => o.event === e.id);
          const evGross = evConf.reduce((n, o) => n + o.total, 0);
          const evFee = evConf.reduce((n, o) => n + (o.platformFee || 0), 0);
          const evNet = evConf.reduce((n, o) => n + (o.organizerNet ?? o.total), 0);
          const evQty = evConf.reduce(
            (n, o) => n + (Number(o.qty) || JSON.parse(o.seats || "[]").length),
            0,
          );
          return row(
            "<div><b>" +
              esc(e.title) +
              "</b><br><small class=muted>" +
              fa(evQty) +
              " بلیت · " +
              esc(e.venueName) +
              "</small></div>",
            '<div class="flex wrap"><span>کل: <b>' +
              money(evGross) +
              "</b></span><span>کارمزد: " +
              money(evFee) +
              "</span><span>خالص: <b class=accent>" +
              money(evNet) +
              " تومان</b></span></div>",
            "soft",
          );
        })
        .join("") || "<small class=muted>رویدادی ثبت نشده است.</small>") +
      "</div>";
  } else if (S.orgTab === "profile") {
    body =
      '<form id="org-profile-form" class="panel stack" style="max-width:720px">' +
      row("<h3>ویرایش پروفایل عمومی برگزارکننده</h3>", link("مشاهده پروفایل عمومی", "organizer/" + acc.id)) +
      '<div class="pair">' +
      input("نام نمایشی / برند", "name", acc.name, "maxlength=80") +
      input("شهر", "city", acc.city || "تهران", "maxlength=40") +
      '<label>اینستاگرام<input name="instagram" dir="ltr" value="' +
      esc(acc.socials?.instagram || "") +
      '" placeholder="@username"></label>' +
      '<label>تلگرام<input name="telegram" dir="ltr" value="' +
      esc(acc.socials?.telegram || "") +
      '" placeholder="@channel"></label>' +
      '<label>وب‌سایت<input name="website" dir="ltr" value="' +
      esc(acc.socials?.website || "") +
      '" placeholder="https://..."></label>' +
      '<label>تصویر پروفایل / لوگو<input type="file" id="org-avatar-file" accept="image/*"></label>' +
      '<label>تصویر کاور پروفایل<input type="file" id="org-cover-file" accept="image/*"></label>' +
      "</div>" +
      '<label>معرفی و بیوگرافی<textarea name="bio" maxlength="500">' +
      esc(acc.bio || "") +
      "</textarea></label>" +
      '<div class="soft stack" style="gap:8px"><b>نقش‌های حساب:</b>' +
      '<label class="flex" style="justify-content:flex-start"><input type="checkbox" name="role_org" ' +
      (acc.roles?.includes("organizer") ? "checked" : "") +
      ' style="width:auto;margin:0">برگزارکننده رویداد</label>' +
      '<label class="flex" style="justify-content:flex-start"><input type="checkbox" name="role_venue" ' +
      (acc.roles?.includes("venueOwner") ? "checked" : "") +
      ' style="width:auto;margin:0">مالک مکان</label></div>' +
      '<button class="btn">ذخیره تغییرات پروفایل</button></form>';
  }

  main.innerHTML =
    title(
      "پنل برگزارکننده · " + esc(acc.name),
      '<div class="flex wrap">' +
        button("خروج", "logout", "link") +
        link("اسکن و ورود بلیت", "verify") +
        (acc.roles?.includes("venueOwner") ? link("پنل مالک مکان", "venue-panel") : "") +
        link("＋ ساخت رویداد", "edit", "btn") +
        "</div>",
    ) +
    '<div class="tabs" style="margin-bottom:20px">' +
    [
      ["events", "رویدادهای من"],
      ["orders", "رزروها (" + fa(pendingCount) + ")"],
      ["venues", "مکان‌ها و درخواست همکاری"],
      ["finance", "گزارش فروش و درآمد"],
      ["profile", "پروفایل عمومی"],
    ]
      .map(([k, lbl]) =>
        button(lbl, "orgTab:" + k, "chip " + (S.orgTab === k ? "on" : "")),
      )
      .join("") +
    "</div>" +
    body;
}
