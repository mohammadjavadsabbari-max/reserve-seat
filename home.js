import {
  S,
  art,
  badge,
  button,
  coverHtml,
  date,
  esc,
  eventMinPrice,
  fa,
  ico,
  isWeekend,
  link,
  main,
  metaList,
  money,
  openDay,
  presenterView,
  row,
  timeRange,
} from "./core.js";

function eventCard(e) {
  const ds = e.days.filter((d) => openDay(e, d));
  if (!ds.length) return "";
  const minP = eventMinPrice(e);
  return (
    '<article class="card">' +
    '<a class="card-media" href="#event/' +
    esc(e.id) +
    '">' +
    coverHtml(e.cover, e.categoryId, e.title) +
    "</a>" +
    '<div class="pad">' +
    presenterView(e, true) +
    '<div class="flex wrap" style="gap:6px">' +
    badge(e.category, "hot") +
    (e.subcategory ? badge(e.subcategory) : "") +
    (e.isHiddenLocation ? badge("محدوده تقریبی") : "") +
    "</div>" +
    '<a href="#event/' +
    esc(e.id) +
    '"><h3>' +
    esc(e.title) +
    "</h3></a>" +
    metaList([
      ico("calendar") +
        "<span>" +
        date(ds[0]) +
        (ds.length > 1 ? " (" + fa(ds.length) + " نوبت)" : "") +
        "</span>",
      ico("clock") + "<span>" + timeRange(e) + "</span>",
      ico("pin") +
        '<a href="#venue/' +
        esc(e.venueId) +
        '">' +
        esc(e.isHiddenLocation ? e.area || e.place : e.venueName || e.place) +
        "</a>",
    ]) +
    (e.amenities?.length
      ? '<div class="flex wrap" style="gap:6px">' +
        e.amenities
          .slice(0, 3)
          .map((a) => badge(esc(a)))
          .join("") +
        "</div>"
      : "") +
    '<div class="card-stub">' +
    "<div><b>از " +
    money(minP) +
    " تومان</b><br><small>باقیمانده: " +
    fa(e.maxRemaining) +
    " نفر</small></div>" +
    link("انتخاب جایگاه", "event/" + e.id, "btn compact-btn") +
    "</div>" +
    "</div></article>"
  );
}

function hasActiveFilters() {
  return (
    S.homeQuery.trim() !== "" ||
    S.filter !== "all" ||
    S.subFilter !== "all" ||
    S.venueTypeFilter !== "all" ||
    S.cityFilter !== "all" ||
    S.dateFilter !== "all" ||
    S.maxPriceFilter !== "all" ||
    S.orgFilter !== "all" ||
    S.onlyAvailable
  );
}

export function homeView() {
  const { data } = S;
  const openEvents = data.events.filter(
    (e) => !e.paused && e.days.some((d) => openDay(e, d)),
  );
  const cities = [...new Set(data.venues.map((v) => v.city).filter(Boolean))];
  const selectedCat = data.categories.find((c) => c.id === S.filter);
  const q = S.homeQuery.trim().toLowerCase();

  const filtered = openEvents
    .filter((e) => {
      const ds = e.days.filter((d) => openDay(e, d));
      if (S.filter !== "all" && e.categoryId !== S.filter) return false;
      if (S.subFilter !== "all" && e.subcategory !== S.subFilter) return false;
      if (S.venueTypeFilter !== "all" && e.venueType !== S.venueTypeFilter)
        return false;
      if (S.cityFilter !== "all" && e.city !== S.cityFilter) return false;
      if (S.orgFilter !== "all" && e.organizerId !== S.orgFilter) return false;
      if (S.onlyAvailable && e.maxRemaining <= 0) return false;
      if (S.maxPriceFilter !== "all" && eventMinPrice(e) > Number(S.maxPriceFilter))
        return false;
      if (S.dateFilter === "today" && !ds.includes(data.today)) return false;
      if (S.dateFilter === "weekend" && !ds.some(isWeekend)) return false;
      if (
        S.dateFilter === "week" &&
        !ds.some((d) => Date.parse(d) - Date.parse(data.today) <= 7 * 86400000)
      )
        return false;
      if (
        q &&
        !(
          e.title.toLowerCase().includes(q) ||
          e.place.toLowerCase().includes(q) ||
          e.venueName.toLowerCase().includes(q) ||
          e.area.toLowerCase().includes(q) ||
          e.subcategory?.toLowerCase().includes(q) ||
          (e.presenter || e.ownerName || "").toLowerCase().includes(q)
        )
      )
        return false;
      return true;
    })
    .sort((a, b) => Number(b.featured) - Number(a.featured));

  const filtering = hasActiveFilters();

  const campEvents = filtered.filter(
    (e) => e.subcategory === "سینما کمپ" || e.map?.type === "camp",
  );
  const campIds = new Set(campEvents.map((e) => e.id));
  const otherEvents = filtered.filter((e) => !campIds.has(e.id));

  main.innerHTML =
    '<section class="hero home">' +
    art("screening", true) +
    "<h1>" +
    esc(data.settings.heroTitle) +
    "</h1><p>" +
    esc(data.settings.heroSub) +
    '</p><div class="toolbar" style="margin-top:20px;margin-bottom:0">' +
    '<input id="home-search" type="search" placeholder="جستجوی رویداد، سینما کمپ، کافه یا نام برگزارکننده..." value="' +
    esc(S.homeQuery) +
    '" style="background:var(--paper);color:var(--ink)">' +
    button("تجربه سینما کمپ", "quickCamp", "btn") +
    "</div></section>" +
    '<section class="top"><div class="cat-grid">' +
    data.categories
      .map((c) =>
        button(
          '<span style="color:var(--hot)">' +
            ico(c.icon) +
            "</span><b>" +
            esc(c.name) +
            "</b><small>" +
            fa(c.subs.length) +
            " زیردسته</small>",
          "filter:" + c.id,
          "panel cat-card " + (S.filter === c.id ? "on" : ""),
        ),
      )
      .join("") +
    "</div></section>" +
    (selectedCat && selectedCat.subs.length
      ? '<div class="tabs" style="margin-bottom:16px">' +
        button(
          "همه " + esc(selectedCat.name),
          "subFilter:all",
          "chip compact " + (S.subFilter === "all" ? "on" : ""),
        ) +
        selectedCat.subs
          .map((sub) =>
            button(
              esc(sub),
              "subFilter:" + esc(sub),
              "chip compact " + (S.subFilter === sub ? "on" : ""),
            ),
          )
          .join("") +
        "</div>"
      : "") +
    '<section class="panel stack" style="margin-bottom:24px">' +
    row(
      "<h2>جستجو و فیلتر پیشرفته</h2>",
      filtering ? button("پاک کردن فیلترها ×", "resetFilters", "link") : "",
    ) +
    '<div class="toolbar" style="margin-bottom:0">' +
    '<select id="f-vtype"><option value="all">همه نوع مکان‌ها</option>' +
    data.venueTypes
      .map(
        (t) =>
          '<option value="' +
          esc(t) +
          '" ' +
          (S.venueTypeFilter === t ? "selected" : "") +
          ">" +
          esc(t) +
          "</option>",
      )
      .join("") +
    "</select>" +
    '<select id="f-city"><option value="all">همه شهرها</option>' +
    cities
      .map(
        (c) =>
          '<option value="' +
          esc(c) +
          '" ' +
          (S.cityFilter === c ? "selected" : "") +
          ">" +
          esc(c) +
          "</option>",
      )
      .join("") +
    "</select>" +
    '<select id="f-date">' +
    [
      ["all", "همه تاریخ‌ها"],
      ["today", "امروز"],
      ["weekend", "آخر هفته"],
      ["week", "۷ روز آینده"],
    ]
      .map(
        ([k, lbl]) =>
          '<option value="' +
          k +
          '" ' +
          (S.dateFilter === k ? "selected" : "") +
          ">" +
          lbl +
          "</option>",
      )
      .join("") +
    "</select>" +
    '<select id="f-price">' +
    [
      ["all", "همه قیمت‌ها"],
      ["400000", "تا ۴۰۰٬۰۰۰ تومان"],
      ["600000", "تا ۶۰۰٬۰۰۰ تومان"],
      ["1000000", "تا ۱٬۰۰۰٬۰۰۰ تومان"],
    ]
      .map(
        ([k, lbl]) =>
          '<option value="' +
          k +
          '" ' +
          (S.maxPriceFilter === k ? "selected" : "") +
          ">" +
          lbl +
          "</option>",
      )
      .join("") +
    "</select>" +
    '<select id="f-org"><option value="all">همه برگزارکنندگان</option>' +
    data.publicOrganizers
      .map(
        (o) =>
          '<option value="' +
          esc(o.id) +
          '" ' +
          (S.orgFilter === o.id ? "selected" : "") +
          ">" +
          esc(o.name) +
          "</option>",
      )
      .join("") +
    "</select>" +
    '<label class="filter-check"><input type="checkbox" id="f-avail" ' +
    (S.onlyAvailable ? "checked" : "") +
    "><span>فقط دارای ظرفیت</span></label>" +
    "</div></section>" +
    (filtering
      ? row(
          "<h2>نتایج جستجو (" + fa(filtered.length) + " رویداد)</h2>",
          button("نمایش کل برنامه‌ها", "resetFilters", "chip"),
        ) +
        '<div class="cards" style="margin-top:14px">' +
        filtered.map(eventCard).join("") +
        "</div>" +
        (!filtered.length
          ? '<div class="panel muted">رویدادی با این فیلترها پیدا نشد.</div>'
          : "")
      : (campEvents.length
          ? '<section class="top">' +
            row(
              "<div><h2>اکران‌های فضای باز و سینما کمپ</h2><small class=muted>تجربه فیلم زیر آسمان شب کنار آتشدان و چای ذغالی</small></div>",
              button("فیلتر سینما کمپ", "quickCamp", "link"),
            ) +
            '<div class="cards" style="margin-top:14px">' +
            campEvents.map(eventCard).join("") +
            "</div></section>"
          : "") +
        '<section class="top">' +
        row(
          "<div><h2>برنامه‌های پیش رو کافه‌ها و سالن‌ها</h2><small class=muted>اکران‌های مستقل، اجراهای زنده، تئاتر و دورهمی‌ها</small></div>",
          "",
        ) +
        '<div class="cards" style="margin-top:14px">' +
        otherEvents.map(eventCard).join("") +
        "</div></section>") +
    '<section class="top">' +
    row(
      "<div><h2>کافه‌ها و برگزارکننده‌های فعال</h2><small class=muted>برای مشاهده آرشیو اجراها و برنامه‌های پیش رو وارد صفحه هر میزبان شوید</small></div>",
      "",
    ) +
    '<div class="cards" style="margin-top:14px">' +
    data.publicOrganizers
      .map((o) => {
        const upCnt = openEvents.filter((e) => e.organizerId === o.id).length;
        const totalCnt = data.events.filter((e) => e.organizerId === o.id).length;
        return (
          '<article class="card"><div class="pad">' +
          '<div class="presenter">' +
          (o.avatar ? '<img src="' + esc(o.avatar) + '" alt="' + esc(o.name) + '">' : "") +
          "<div><h3>" +
          esc(o.name) +
          "</h3><small class=muted>" +
          esc(o.area || o.city || "تهران") +
          "</small></div></div>" +
          '<small class="muted">' +
          esc((o.bio || "").slice(0, 115)) +
          "</small>" +
          '<div class="card-stub">' +
          "<small><b>" +
          fa(upCnt) +
          " برنامه پیش رو</b> · " +
          fa(totalCnt) +
          " کل</small>" +
          link("ورود به صفحه ←", "organizer/" + o.id, "chip compact-btn") +
          "</div></div></article>"
        );
      })
      .join("") +
    "</div></section>" +
    '<section class="top">' +
    row(
      "<div><h2>مکان‌های میزبان</h2><small class=muted>کافه‌ها، باغ‌های کمپ، سینماها و سالن‌های همکار</small></div>",
      "",
    ) +
    '<div class="cards" style="margin-top:14px">' +
    data.venues
      .slice(0, 6)
      .map((v) => {
        const upVenueCnt = openEvents.filter((e) => e.venueId === v.id).length;
        return link(
          coverHtml(v.cover, "art", v.name) +
            '<div class="pad">' +
            row(badge(v.type, "hot"), "<small>" + esc(v.area || v.city) + "</small>") +
            "<h3>" +
            esc(v.name) +
            '</h3><div class="card-stub"><small>ظرفیت: ' +
            fa(v.capacity) +
            " نفر</small><small>" +
            fa(upVenueCnt) +
            " برنامه فعال ←</small></div></div>",
          "venue/" + v.id,
          "card",
        );
      })
      .join("") +
    "</div></section>";
}
