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
  isWeekend,
  link,
  main,
  money,
  openDay,
  presenterView,
  row,
  title,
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
    '<div class="pad stack" style="gap:10px">' +
    '<div class="flex wrap" style="gap:6px">' +
    badge(e.category, "hot") +
    (e.subcategory ? badge(e.subcategory) : "") +
    (e.featured ? badge("ویژه", "ok") : "") +
    "</div>" +
    '<a href="#event/' +
    esc(e.id) +
    '"><h2 style="margin:2px 0">' +
    esc(e.title) +
    "</h2></a>" +
    presenterView(e, true) +
    '<small class="muted">' +
    date(ds[0]) +
    (ds.length > 1 ? " و " + fa(ds.length - 1) + " روز دیگر" : "") +
    " · ساعت " +
    fa(e.time) +
    "</small>" +
    '<small class="muted"><a href="#venue/' +
    esc(e.venueId) +
    '">' +
    esc(e.venueName || e.place) +
    "</a> · " +
    esc(e.venueType) +
    (e.area ? " (" + esc(e.area) + ")" : "") +
    "</small>" +
    row(
      "<div><b>از " +
        money(minP) +
        " تومان</b><br><small>ظرفیت باقی‌مانده: " +
        fa(e.maxRemaining) +
        " نفر</small></div>",
      link("مشاهده و خرید ←", "event/" + e.id, "btn compact-btn"),
    ) +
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
        S.dateFilter.startsWith("20") &&
        !ds.includes(S.dateFilter)
      )
        return false;
      if (
        q &&
        !(
          e.title.toLowerCase().includes(q) ||
          e.place.toLowerCase().includes(q) ||
          e.venueName.toLowerCase().includes(q) ||
          e.area.toLowerCase().includes(q) ||
          (e.presenter || e.ownerName || "").toLowerCase().includes(q)
        )
      )
        return false;
      return true;
    })
    .sort((a, b) => Number(b.featured) - Number(a.featured));

  const filtering = hasActiveFilters();

  const popular = [...openEvents]
    .sort((a, b) => {
      const sa = Object.values(a.takenCount || {}).reduce((x, y) => x + y, 0);
      const sb = Object.values(b.takenCount || {}).reduce((x, y) => x + y, 0);
      return sb - sa || Number(b.featured) - Number(a.featured);
    })
    .slice(0, 3);
  const weekendEvents = openEvents
    .filter((e) => e.days.some((d) => openDay(e, d) && isWeekend(d)))
    .slice(0, 3);
  const screenings = openEvents
    .filter((e) => e.categoryId === "screening")
    .slice(0, 3);
  const concerts = openEvents
    .filter((e) => e.categoryId === "music")
    .slice(0, 3);
  const socials = openEvents
    .filter((e) => e.categoryId === "social")
    .slice(0, 3);

  const sectionBlock = (heading, sub, list, viewMoreCat = "") =>
    list.length
      ? "<section class=top>" +
        row(
          "<div><h2>" +
            heading +
            "</h2><small class=muted>" +
            sub +
            "</small></div>",
          viewMoreCat
            ? button("مشاهده همه ←", "filter:" + viewMoreCat, "link")
            : "",
        ) +
        '<div class="cards" style="margin-top:14px">' +
        list.map(eventCard).join("") +
        "</div></section>"
      : "";

  main.innerHTML =
    '<section class="hero home">' +
    art("music", true) +
    "<h1>" +
    esc(data.settings.heroTitle) +
    "</h1><p>" +
    esc(data.settings.heroSub) +
    '</p><div class="toolbar" style="margin-top:22px;margin-bottom:0">' +
    '<input id="home-search" type="search" placeholder="جستجوی رویداد، فیلم، سالن، کافه یا برگزارکننده..." value="' +
    esc(S.homeQuery) +
    '" style="background:var(--paper);color:var(--ink)">' +
    "</div></section>" +
    '<section class="top"><div class="cat-grid">' +
    data.categories
      .map((c) =>
        button(
          '<span class="cat-icon">' +
            esc(c.icon) +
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
          "همه زیردسته‌های " + esc(selectedCat.name),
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
      "<h3>جستجو و فیلتر پیشرفته</h3>",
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
    '<label class="flex" style="width:auto;font-weight:600"><input type="checkbox" id="f-avail" style="width:auto;margin:0" ' +
    (S.onlyAvailable ? "checked" : "") +
    ">فقط دارای ظرفیت</label>" +
    "</div></section>" +
    (filtering
      ? title(
          "نتایج (" + fa(filtered.length) + " رویداد)",
          button("نمایش کل ویترین", "resetFilters", "chip"),
        ) +
        '<div class="cards">' +
        filtered.map(eventCard).join("") +
        "</div>" +
        (!filtered.length
          ? '<div class="panel muted">رویدادی با این فیلترها پیدا نشد.</div>'
          : "")
      : sectionBlock(
          "رویدادهای نزدیک و پیشنهادی",
          "برگزیده تیم جایگاه و نزدیک‌ترین اجراها",
          filtered.slice(0, 6),
        ) +
        sectionBlock(
          "اکران‌های فیلم",
          "اکران در سینما، کافه و فضای باز",
          screenings,
          "screening",
        ) +
        sectionBlock(
          "اجراهای موسیقی زنده",
          "کنسرت، شب جَز و اجراهای آکوستیک",
          concerts,
          "music",
        ) +
        sectionBlock(
          "دورهمی‌ها و تجربه‌های اجتماعی",
          "برنامه‌های کافه‌ای، بردگیم و شب‌های گفتگو",
          socials,
          "social",
        ) +
        sectionBlock(
          "رویدادهای محبوب",
          "پرفروش‌ترین برنامه‌های این روزها",
          popular,
        ) +
        sectionBlock(
          "برنامه‌های آخر هفته",
          "پنج‌شنبه و جمعه پیش رو",
          weekendEvents,
        )) +
    '<section class="top">' +
    row("<div><h2>مکان‌های محبوب</h2><small class=muted>کافه‌ها، سینماها و سالن‌های میزبان</small></div>", "") +
    '<div class="cards" style="margin-top:14px">' +
    data.venues
      .slice(0, 6)
      .map((v) =>
        link(
          coverHtml(v.cover, "art") +
            '<div class="pad stack" style="gap:8px">' +
            row(badge(v.type, "hot"), "<small>" + esc(v.city) + " · " + esc(v.area) + "</small>") +
            "<h3>" +
            esc(v.name) +
            "</h3><small class=muted>ظرفیت: " +
            fa(v.capacity) +
            " نفر · " +
            fa(data.events.filter((e) => e.venueId === v.id).length) +
            " رویداد</small></div>",
          "venue/" + v.id,
          "card",
        ),
      )
      .join("") +
    "</div></section>" +
    '<section class="top">' +
    row("<div><h2>برگزارکنندگان منتخب</h2><small class=muted>گروه‌های هنری، کافه‌ها و کلکتیوهای فعال</small></div>", "") +
    '<div class="cards" style="margin-top:14px">' +
    data.publicOrganizers
      .slice(0, 6)
      .map((o) =>
        link(
          '<div class="pad stack" style="gap:10px">' +
            '<div class="presenter">' +
            (o.avatar ? '<img src="' + esc(o.avatar) + '" alt="">' : "") +
            "<div><b>" +
            esc(o.name) +
            "</b><br><small class=muted>" +
            esc(o.city || "تهران") +
            "</small></div></div>" +
            '<small class="muted">' +
            esc((o.bio || "").slice(0, 110)) +
            "</small>" +
            row(
              "<small>" +
                fa(data.events.filter((e) => e.organizerId === o.id).length) +
                " رویداد</small>",
              "<b class=accent>پروفایل ←</b>",
            ) +
            "</div>",
          "organizer/" + o.id,
          "card",
        ),
      )
      .join("") +
    "</div></section>";
}
