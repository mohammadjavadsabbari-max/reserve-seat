import {
  S,
  badge,
  button,
  esc,
  eventById,
  fa,
  input,
  link,
  main,
  money,
  row,
  stateClass,
  states,
  title,
} from "./core.js";

export function superAdminView() {
  if (!S.data.superAdmin) {
    main.innerHTML =
      '<form id=superLogin class="panel stack" style="max-width:420px;margin:8vh auto">' +
      badge("بخش محرمانه سیستم", "hot") +
      "<h1>پنل مدیریت کل مارکت‌پلیس</h1>" +
      "<small class=muted>دسترسی صرفاً برای مدیر سیستم مجاز است.</small>" +
      input("رمز عبور مدیر کل", "password", "", 'type=password autocomplete=current-password') +
      "<button class=btn>ورود به پنل مدیریت</button></form>";
    return;
  }

  const allOrders = S.data.allOrders || [];
  const allEvents = S.data.allEvents || [];
  const orgs = S.data.organizers || [];
  const venues = S.data.venues || [];
  const reports = S.data.reports || [];
  const comm = S.data.settings.commission || { mode: "percent", percent: 5, fixed: 0 };

  const confirmed = allOrders.filter((o) => o.state === "confirmed");
  const totalRev = confirmed.reduce((n, o) => n + o.total, 0);
  const platformFee = confirmed.reduce((n, o) => n + (o.platformFee || 0), 0);
  const openReports = reports.filter((r) => r.status === "open").length;

  let body = "";
  if (S.superTab === "overview") {
    body =
      '<div class="stats">' +
      '<div class="panel kpi"><small>فروش کل تأییدشده</small><b>' +
      money(totalRev) +
      " تومان</b></div>" +
      '<div class="panel kpi"><small>درآمد کارمزد جایگاه</small><b>' +
      money(platformFee) +
      " تومان</b></div>" +
      '<div class="panel kpi"><small>کل رویدادها / مکان‌ها</small><b>' +
      fa(allEvents.length) +
      " / " +
      fa(venues.length) +
      "</b></div>" +
      '<div class="panel kpi"><small>حساب‌ها / گزارش‌های باز</small><b>' +
      fa(orgs.length) +
      " / " +
      fa(openReports) +
      "</b></div></div>" +
      '<div class="panel stack"><h3>آخرین سفارش‌های کل مارکت‌پلیس</h3>' +
      (allOrders
        .slice(0, 8)
        .map((o) =>
          row(
            "<div><b>" +
              esc(o.name) +
              "</b> · <small>" +
              esc(eventById(o.event)?.title || o.event) +
              " · " +
              esc(o.phone) +
              "</small></div>",
            "<div class=flex>" +
              badge(states[o.state], stateClass[o.state]) +
              "<b>" +
              money(o.total) +
              " تومان</b>" +
              "<small>(کارمزد: " +
              money(o.platformFee || 0) +
              ")</small>" +
              (o.state !== "held"
                ? link("بررسی", "receipt/" + o.id, "chip compact")
                : "") +
              "</div>",
            "soft",
          ),
        )
        .join("") || "<small class=muted>سفارشی ثبت نشده است.</small>") +
      "</div>";
  } else if (S.superTab === "orgs") {
    body =
      '<div class="stack">' +
      orgs
        .map((u) => {
          const cnt = allEvents.filter((e) => e.organizerId === u.id).length;
          return row(
            "<div><div class=flex><b>" +
              esc(u.name) +
              "</b>" +
              (u.active ? badge("فعال", "ok") : badge("مسدود", "err")) +
              (u.approved ? badge("تأییدشده", "ok") : badge("در انتظار تأیید", "warn")) +
              (u.roles || []).map((r) => badge(r === "organizer" ? "برگزارکننده" : "مالک مکان")).join("") +
              "</div><small>نام کاربری: <bdi>" +
              esc(u.username) +
              "</bdi> · موبایل: <bdi>" +
              esc(u.phone) +
              "</bdi> · " +
              fa(cnt) +
              " رویداد</small></div>",
            '<div class="flex wrap">' +
              button(u.approved ? "لغو تأیید" : "تأیید حساب", "superApproveAcc:" + u.id) +
              button(u.active ? "مسدود کردن" : "فعال‌سازی", "superToggleOrg:" + u.id) +
              button("تغییر رمز", "superResetPass:" + u.id) +
              "</div>",
            "panel",
          );
        })
        .join("") +
      "</div>";
  } else if (S.superTab === "venues") {
    body =
      '<div class="stack">' +
      venues
        .map((v) => {
          const owner = orgs.find((u) => u.id === v.ownerId);
          return row(
            "<div><div class=flex><b>" +
              esc(v.name) +
              "</b>" +
              badge(v.type, "hot") +
              (v.approved ? badge("تأییدشده", "ok") : badge("رد / در انتظار", "err")) +
              "</div><small>مالک: " +
              esc(owner?.name || v.ownerId) +
              " · " +
              esc(v.city) +
              " · " +
              esc(v.area) +
              " · ظرفیت: " +
              fa(v.capacity) +
              "</small></div>",
            '<div class="flex wrap">' +
              link("پروفایل", "venue/" + v.id) +
              link("ویرایش", "venue-edit/" + v.id) +
              button(v.approved ? "رد / تعلیق مکان" : "تأیید مکان", "superApproveVenue:" + v.id, "btn") +
              "</div>",
            "panel",
          );
        })
        .join("") +
      "</div>";
  } else if (S.superTab === "events") {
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
              " · مکان: " +
              esc(e.venueName || e.place) +
              " · " +
              esc(e.category) +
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
  } else if (S.superTab === "orders") {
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
              esc(eventById(o.event)?.title || o.event) +
              " · کد: <bdi>" +
              esc(o.id) +
              "</bdi></small></div>",
            '<div class="flex wrap">' +
              badge(states[o.state], stateClass[o.state]) +
              "<b>" +
              money(o.total) +
              "</b><small>(کارمزد: " +
              money(o.platformFee || 0) +
              " · سهم میزبان: " +
              money(o.organizerNet ?? o.total) +
              ")</small>" +
              (o.state !== "held"
                ? link("رسید / بررسی", "receipt/" + o.id, "chip compact")
                : button("حذف", "cancel:" + o.id, "chip compact danger")) +
              "</div>",
            "soft",
          ),
        )
        .join("") || "<small class=muted>موردی ثبت نشده است.</small>") +
      "</div>";
  } else if (S.superTab === "categories") {
    body =
      '<form id="save-categories" class="panel stack">' +
      "<h3>مدیریت دسته‌بندی‌ها و زیردسته‌ها</h3>" +
      "<small class=muted>نام هر دسته، آیکون و زیردسته‌ها (با ویرگول جدا شوند) را ویرایش کنید.</small>" +
      S.data.categories
        .map(
          (c, idx) =>
            '<div class="soft pair">' +
            '<label>نام دسته (' +
            esc(c.id) +
            ')<input required name="cname_' +
            idx +
            '" value="' +
            esc(c.name) +
            '"></label>' +
            '<label>آیکون<input required name="cicon_' +
            idx +
            '" value="' +
            esc(c.icon) +
            '"></label>' +
            '<label style="grid-column:1/-1">زیردسته‌ها (با ویرگول «،» یا «,» جدا کنید)<input name="csubs_' +
            idx +
            '" value="' +
            esc((c.subs || []).join("، ")) +
            '"></label></div>',
        )
        .join("") +
      '<button class="btn">ذخیره دسته‌بندی‌ها</button></form>';
  } else if (S.superTab === "commission") {
    body =
      '<form id="save-commission" class="panel stack">' +
      "<h3>مدل درآمدی و تنظیمات کارمزد پلتفرم</h3>" +
      '<div class="pair">' +
      '<label>نوع کارمزد پیش‌فرض<select name="mode">' +
      '<option value="percent" ' + (comm.mode === "percent" ? "selected" : "") + ">درصدی از مبلغ فروش</option>" +
      '<option value="fixed" ' + (comm.mode === "fixed" ? "selected" : "") + ">مبلغ ثابت به ازای هر سفارش</option>" +
      '<option value="both" ' + (comm.mode === "both" ? "selected" : "") + ">ترکیبی (درصد + مبلغ ثابت)</option>" +
      "</select></label>" +
      input("درصد کارمزد پیش‌فرض", "percent", comm.percent ?? 5, "type=number min=0 max=50 step=0.5") +
      input("مبلغ ثابت پیش‌فرض (تومان)", "fixed", comm.fixed ?? 0, "type=number min=0 step=1000") +
      "</div><hr><h4>کارمزد اختصاصی به تفکیک دسته‌بندی (درصد؛ خالی = پیش‌فرض)</h4>" +
      '<div class="pair">' +
      S.data.categories
        .map((c) => {
          const val = comm.byCategory?.[c.id]?.percent ?? "";
          return (
            "<label>" +
            esc(c.name) +
            '<input type="number" min="0" max="50" step="0.5" name="catfee_' +
            esc(c.id) +
            '" value="' +
            esc(val) +
            '" placeholder="پیش‌فرض"></label>'
          );
        })
        .join("") +
      "</div><hr><h4>کارمزد اختصاصی به تفکیک برگزارکننده (درصد؛ خالی = پیش‌فرض)</h4>" +
      '<div class="pair">' +
      orgs
        .filter((o) => o.roles?.includes("organizer"))
        .map((o) => {
          const val = comm.byOrganizer?.[o.id]?.percent ?? "";
          return (
            "<label>" +
            esc(o.name) +
            '<input type="number" min="0" max="50" step="0.5" name="orgfee_' +
            esc(o.id) +
            '" value="' +
            esc(val) +
            '" placeholder="پیش‌فرض"></label>'
          );
        })
        .join("") +
      '</div><button class="btn">ذخیره قوانین کارمزد</button></form>';
  } else if (S.superTab === "reports") {
    body =
      '<div class="panel stack"><h3>شکایت‌ها و گزارش‌های کاربران</h3>' +
      (reports
        .map((r) =>
          row(
            "<div>" +
              badge(
                r.status === "open" ? "باز" : r.status === "resolved" ? "رسیدگی شد" : "رد شد",
                r.status === "open" ? "err" : "ok",
              ) +
              " <b>" +
              esc(r.targetType) +
              ": " +
              esc(r.targetId) +
              "</b><br><small class=muted>" +
              esc(r.reason) +
              (r.reporterPhone ? " · تماس: " + esc(r.reporterPhone) : "") +
              "</small></div>",
            '<div class="flex wrap">' +
              (r.status === "open"
                ? button("تأیید و رسیدگی شد", "superReport:" + r.id + ":resolved", "btn") +
                  button("رد گزارش", "superReport:" + r.id + ":dismissed")
                : "") +
              "</div>",
            "soft",
          ),
        )
        .join("") || "<small class=muted>گزارش یا شکایتی ثبت نشده است.</small>") +
      "</div>";
  } else if (S.superTab === "settings") {
    body =
      '<div class="grid">' +
      '<form id="superSettings" class="panel stack"><h3>تنظیمات سراسری سایت</h3>' +
      input("نام برند / سایت", "siteTitle", S.data.settings.siteTitle, "maxlength=40") +
      input("تیتر اصلی صفحه اول", "heroTitle", S.data.settings.heroTitle, "maxlength=120") +
      input("توضیح صفحه اول", "heroSub", S.data.settings.heroSub, "maxlength=180") +
      '<div class="pair">' +
      input("مهلت نگهداری صندلی (دقیقه)", "holdMinutes", S.data.settings.holdMinutes, "type=number min=5 max=60") +
      input("درصد کارمزد پیش‌فرض", "feePercent", comm.percent ?? 5, "type=number min=0 max=50 step=0.5") +
      "</div>" +
      '<label>رمز عبور جدید مدیر کل (اختیاری)<input type="password" name="superPass" minlength="6" placeholder="در صورت نیاز به تغییر پر کنید"></label>' +
      '<button class="btn">ذخیره تنظیمات</button></form>' +
      '<div class="panel stack"><h3>پشتیبان‌گیری و نگهداری</h3>' +
      "<small class=muted>از کل رویدادها، مکان‌ها، برگزارکنندگان و رزروها فایل بکاپ بگیرید یا آن را بازیابی کنید.</small>" +
      button("دانلود بکاپ کامل (JSON)", "superExport", "btn") +
      '<label class="upload"><span>بازیابی فایل بکاپ (JSON)</span><input type="file" id="import-json" accept="application/json,.json"></label>' +
      "<hr>" +
      button("بازنشانی کامل اطلاعات به حالت اولیه", "superResetAll", "chip danger") +
      "</div></div>";
  }

  main.innerHTML =
    title(
      "پنل مدیریت کل مارکت‌پلیس",
      '<div class="flex wrap">' +
        button("خروج از مدیریت کل", "superLogout", "link") +
        link("نمای سایت", "") +
        "</div>",
    ) +
    '<div class="tabs" style="margin-bottom:20px">' +
    [
      ["overview", "نمای کلی"],
      ["orgs", "کاربران و برگزارکنندگان"],
      ["venues", "مکان‌ها"],
      ["events", "رویدادها"],
      ["orders", "رزروها و مالی"],
      ["categories", "دسته‌بندی‌ها"],
      ["commission", "مدل کارمزد"],
      ["reports", "شکایت‌ها (" + fa(openReports) + ")"],
      ["settings", "تنظیمات و بکاپ"],
    ]
      .map(([k, lbl]) =>
        button(lbl, "superTab:" + k, "chip " + (S.superTab === k ? "on" : "")),
      )
      .join("") +
    "</div>" +
    body;
}
