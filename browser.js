import { layout } from "./layout.js";

const KEY = "reserve-seat-v1";
const uid = () => crypto.randomUUID().slice(0, 8);

function defaultSettings() {
  return {
    siteTitle: "جایگاه",
    heroTitle: "این بار کجا می‌نشینی؟",
    heroSub: "روز اجرا و صندلی دلخواهت را روی نقشه سالن انتخاب کن.",
    holdMinutes: 15,
    feePercent: 5,
    superPass: "superadmin1234",
  };
}

function defaultOrganizers() {
  return [
    {
      id: "org1",
      name: "گروه فرهنگی جایگاه",
      username: "host",
      phone: "09120000000",
      password: "1234",
      active: true,
      createdAt: Date.now(),
    },
  ];
}

function seedEvents(today) {
  return ["شب جَز تهران", "نمایش سایه‌ها", "نشست طراحی معاصر"]
    .map((title, i) => {
      const map = i === 2 ? layout("round", 6, 8) : layout("row", 6, 12);
      for (const s of map.seats) s.price -= [0, 150000, 250000][i];
      return {
        id: "show" + i,
        owner: "org1",
        title,
        days: Array.from({ length: i ? 1 : 3 }, (_, j) =>
          new Date(Date.parse(today) + (5 + j + i * 5) * 86400000)
            .toISOString()
            .slice(0, 10),
        ),
        time: "20:00",
        place: ["تالار وحدت", "خانه هنرمندان", "فرهنگسرای نیاوران"][i],
        area: "",
        hidePlace: false,
        category: ["موسیقی", "تئاتر", "نشست"][i],
        presenter: "گروه فرهنگی جایگاه",
        logo: "",
        desc: "",
        card: "6037991122334455",
        holder: "گروه فرهنگی جایگاه",
        paused: false,
        featured: i === 0,
        map,
        rev: 1,
      };
    })
    .reverse();
}

function normalize(raw, today) {
  const s = raw || {};
  const settings = { ...defaultSettings(), ...(s.settings || {}) };
  const organizers = Array.isArray(s.organizers) && s.organizers.length
    ? s.organizers
    : defaultOrganizers();
  const events = (Array.isArray(s.events) ? s.events : seedEvents(today)).map(
    (e) => ({
      owner: "org1",
      paused: false,
      featured: false,
      desc: "",
      presenter: "",
      logo: "",
      area: "",
      hidePlace: false,
      card: "6037991122334455",
      holder: "گروه فرهنگی جایگاه",
      ...e,
    }),
  );
  const orders = Array.isArray(s.orders) ? s.orders : [];
  const organizerId = s.organizerId || (s.admin ? "org1" : null);
  return {
    events,
    orders,
    organizers,
    settings,
    organizerId,
    superAdmin: Boolean(s.superAdmin),
    mineIds: Array.isArray(s.mineIds) ? s.mineIds : orders.map((o) => o.id),
  };
}

export async function api(action, b = {}) {
  const today = new Date(Date.now() + 12600000).toISOString().slice(0, 10);
  const state = normalize(JSON.parse(localStorage.getItem(KEY)), today);
  state.orders = state.orders.filter(
    (o) => o.state !== "held" || o.expires > Date.now(),
  );

  const { orders, events, organizers, settings } = state;
  const org = organizers.find((u) => u.id === state.organizerId && u.active);
  if (state.organizerId && !org) state.organizerId = null;

  const order = orders.find((o) => o.id === b.id);
  const ev = events.find((v) => v.id === b.event);
  const busy = (id, d) =>
    orders
      .filter((o) => o.event === id && o.day === d && o.state !== "rejected")
      .flatMap((o) => JSON.parse(o.seats));
  const mapEvents = (list) =>
    list.map((v) => {
      const canSeePlace = state.superAdmin || (org && v.owner === org.id);
      return {
        ...v,
        place:
          v.hidePlace && !canSeePlace
            ? (v.area ? v.area + " · " : "") + "آدرس دقیق پس از تأیید"
            : v.place,
        ownerName: organizers.find((u) => u.id === v.owner)?.name || "برگزارکننده",
        busy: Object.fromEntries(v.days.map((d) => [d, busy(v.id, d)])),
        locked: orders.some((o) => o.event === v.id),
      };
    });

  let result = {};
  switch (action) {
    case "load": {
      const publicEvents = events.filter((v) => !v.paused || v.owner === org?.id || state.superAdmin);
      const myEventIds = new Set(events.filter((v) => v.owner === org?.id).map((v) => v.id));
      result = {
        today,
        settings: {
          siteTitle: settings.siteTitle,
          heroTitle: settings.heroTitle,
          heroSub: settings.heroSub,
          holdMinutes: settings.holdMinutes,
          feePercent: settings.feePercent,
        },
        admin: Boolean(org),
        organizer: org
          ? { id: org.id, name: org.name, username: org.username, phone: org.phone }
          : null,
        superAdmin: state.superAdmin,
        mine: orders
          .filter((o) => state.mineIds.includes(o.id))
          .map((o) => {
            if (o.state !== "confirmed") return o;
            const evObj = events.find((v) => v.id === o.event);
            return evObj ? { ...o, exactPlace: evObj.place } : o;
          }),
        orders: org ? orders.filter((o) => myEventIds.has(o.event)) : [],
        events: mapEvents(publicEvents),
        allEvents: state.superAdmin ? mapEvents(events) : [],
        allOrders: state.superAdmin ? orders : [],
        organizers: state.superAdmin
          ? organizers.map(({ password, ...rest }) => rest)
          : [],
      };
      break;
    }

    case "login": {
      const u = String(b.username || "").trim();
      const found = organizers.find(
        (x) => (x.username === u || x.phone === u) && x.password === String(b.password || ""),
      );
      if (!found) throw Error("نام کاربری یا رمز عبور نادرست است");
      if (!found.active) throw Error("حساب برگزارکننده در انتظار تأیید مدیر یا مسدود است");
      state.organizerId = found.id;
      break;
    }

    case "registerOrg": {
      const name = String(b.name || "").trim();
      const username = String(b.username || "").trim().toLowerCase();
      const phone = String(b.phone || "").trim();
      const password = String(b.password || "");
      if (name.length < 2) throw Error("نام مجموعه یا برگزارکننده را وارد کنید");
      if (!/^[a-z0-9_.-]{3,30}$/.test(username))
        throw Error("نام کاربری باید ۳ تا ۳۰ کاراکتر انگلیسی یا عدد باشد");
      if (!/^09[0-9]{9}$/.test(phone)) throw Error("شماره موبایل معتبر نیست");
      if (password.length < 4) throw Error("رمز عبور حداقل ۴ کاراکتر باشد");
      if (organizers.some((x) => x.username === username || x.phone === phone))
        throw Error("این نام کاربری یا شماره موبایل قبلاً ثبت شده است");
      const newOrg = {
        id: "org-" + uid(),
        name,
        username,
        phone,
        password,
        active: true,
        createdAt: Date.now(),
      };
      organizers.unshift(newOrg);
      state.organizerId = newOrg.id;
      break;
    }

    case "logout":
      state.organizerId = null;
      break;

    case "save": {
      if (!org && !state.superAdmin) throw Error("دسترسی مجاز نیست");
      if (ev && !state.superAdmin && ev.owner !== org.id)
        throw Error("شما مجاز به ویرایش این رویداد نیستید");
      const {
        title,
        place,
        time,
        days,
        map,
        category,
        card,
        holder,
        desc,
        paused,
        presenter,
        logo,
        area,
        hidePlace,
      } = b.doc;
      if (!/^[0-9]{16}$/.test(card || "")) throw Error("شماره کارت باید ۱۶ رقم باشد");
      if (!holder) throw Error("نام صاحب حساب را وارد کنید");
      const item = {
        title,
        place,
        area: String(area || "").trim().slice(0, 60),
        hidePlace: Boolean(hidePlace),
        time,
        days,
        map,
        category,
        presenter: String(presenter || "").trim().slice(0, 60),
        logo: String(logo || ""),
        desc: String(desc || "").slice(0, 400),
        card,
        holder,
        paused: Boolean(paused),
        featured: Boolean(ev?.featured),
        owner: ev?.owner || org?.id || "org1",
        id: ev?.id || uid(),
        rev: (ev?.rev || 0) + 1,
      };
      if (ev) events[events.indexOf(ev)] = item;
      else events.unshift(item);
      break;
    }

    case "toggleEvent": {
      if (!org && !state.superAdmin) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      if (!state.superAdmin && ev.owner !== org.id) throw Error("دسترسی مجاز نیست");
      ev.paused = !ev.paused;
      break;
    }

    case "duplicateEvent": {
      if (!org && !state.superAdmin) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      if (!state.superAdmin && ev.owner !== org.id) throw Error("دسترسی مجاز نیست");
      const copy = structuredClone(ev);
      copy.id = uid();
      copy.title = ev.title + " (کپی)";
      copy.rev = 1;
      copy.featured = false;
      events.unshift(copy);
      result = { id: copy.id };
      break;
    }

    case "deleteEvent": {
      if (!org && !state.superAdmin) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      if (!state.superAdmin && ev.owner !== org.id) throw Error("دسترسی مجاز نیست");
      if (!state.superAdmin && orders.some((o) => o.event === ev.id && o.state === "confirmed"))
        throw Error("رویداد دارای رزرو تأییدشده قابل حذف نیست");
      state.events = events.filter((v) => v.id !== ev.id);
      if (state.superAdmin)
        state.orders = orders.filter((o) => o.event !== ev.id);
      break;
    }

    case "hold": {
      if (!ev || ev.paused) throw Error("فروش این رویداد فعال نیست");
      if (b.rev != null && b.rev !== ev.rev)
        throw Error("اطلاعات رویداد تغییر کرده است؛ صفحه را بازخوانی کنید");
      if (!b.name || b.name.length < 2) throw Error("نام و نام خانوادگی را وارد کنید");
      if (!/^09[0-9]{9}$/.test(b.phone || "")) throw Error("شماره موبایل معتبر نیست");
      if (!Array.isArray(b.seats) || !b.seats.length)
        throw Error("حداقل یک صندلی انتخاب کنید");
      if (b.seats.some((s) => busy(ev.id, b.day).includes(s)))
        throw Error("صندلی رزرو شده است");
      const id = uid();
      orders.unshift({
        id,
        event: eId(ev),
        day: b.day,
        seats: JSON.stringify(b.seats),
        name: b.name,
        phone: b.phone,
        total: ev.map.seats
          .filter((s) => b.seats.includes(s.id))
          .reduce((n, s) => n + s.price, 0),
        state: "held",
        reason: "",
        createdAt: Date.now(),
        expires: Date.now() + settings.holdMinutes * 60000,
      });
      state.mineIds = [id, ...state.mineIds.filter((x) => x !== id)].slice(0, 100);
      result = { id };
      break;
    }

    case "track": {
      const code = String(b.code || "").trim();
      const phone = String(b.phone || "").trim();
      const found = orders.find((o) => o.id === code && o.phone === phone);
      if (!found) throw Error("رزروی با این کد پیگیری و شماره موبایل پیدا نشد");
      state.mineIds = [found.id, ...state.mineIds.filter((x) => x !== found.id)].slice(0, 100);
      result = { id: found.id };
      break;
    }

    case "cancel":
      if (!order) throw Error("رزرو یافت نشد");
      if (order.state !== "held" && !org && !state.superAdmin)
        throw Error("امکان لغو این رزرو وجود ندارد");
      state.orders = orders.filter((o) => o.id !== b.id);
      break;

    case "upload":
      if (!order || !["held", "rejected"].includes(order.state))
        throw Error("امکان ارسال رسید برای این رزرو وجود ندارد");
      if (order.state === "held" && order.expires <= Date.now())
        throw Error("مهلت رزرو تمام شده است");
      if (order.state === "rejected") {
        const taken = busy(order.event, order.day);
        if (JSON.parse(order.seats).some((s) => taken.includes(s)))
          throw Error("این صندلی‌ها دیگر آزاد نیستند");
      }
      if (!b.receipt) throw Error("تصویر رسید واریز ارسال نشده است");
      order.receipt = b.receipt;
      order.reason = "";
      order.state = "pending";
      break;

    case "review": {
      if (!org && !state.superAdmin) throw Error("دسترسی مجاز نیست");
      if (!order) throw Error("رزرو یافت نشد");
      const ownerEv = events.find((v) => v.id === order.event);
      if (!state.superAdmin && ownerEv?.owner !== org.id)
        throw Error("دسترسی مجاز نیست");
      if (!["confirmed", "rejected"].includes(b.state))
        throw Error("وضعیت نامعتبر است");
      order.state = b.state;
      order.reason = b.state === "rejected" ? String(b.reason || "").trim() : "";
      break;
    }

    case "superLogin":
      if (String(b.password || "") !== settings.superPass)
        throw Error("رمز عبور پنل مدیریت نادرست است");
      state.superAdmin = true;
      break;

    case "superLogout":
      state.superAdmin = false;
      break;

    case "superToggleOrg": {
      if (!state.superAdmin) throw Error("دسترسی مجاز نیست");
      const target = organizers.find((u) => u.id === b.orgId);
      if (!target) throw Error("برگزارکننده یافت نشد");
      target.active = !target.active;
      if (!target.active && state.organizerId === target.id)
        state.organizerId = null;
      break;
    }

    case "superResetOrgPass": {
      if (!state.superAdmin) throw Error("دسترسی مجاز نیست");
      const target = organizers.find((u) => u.id === b.orgId);
      if (!target) throw Error("برگزارکننده یافت نشد");
      if (String(b.password || "").length < 4)
        throw Error("رمز عبور حداقل ۴ کاراکتر باشد");
      target.password = String(b.password);
      break;
    }

    case "superFeatureEvent": {
      if (!state.superAdmin) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      ev.featured = !ev.featured;
      break;
    }

    case "superSettings": {
      if (!state.superAdmin) throw Error("دسترسی مجاز نیست");
      const mins = Number(b.holdMinutes);
      const fee = Number(b.feePercent);
      if (!b.siteTitle?.trim() || !b.heroTitle?.trim())
        throw Error("عنوان سایت و تیتر اصلی الزامی است");
      if (!Number.isInteger(mins) || mins < 5 || mins > 60)
        throw Error("مهلت رزرو باید بین ۵ تا ۶۰ دقیقه باشد");
      if (Number.isNaN(fee) || fee < 0 || fee > 50)
        throw Error("درصد کارمزد باید بین ۰ تا ۵۰ باشد");
      settings.siteTitle = b.siteTitle.trim();
      settings.heroTitle = b.heroTitle.trim();
      settings.heroSub = String(b.heroSub || "").trim();
      settings.holdMinutes = mins;
      settings.feePercent = fee;
      if (b.superPass) {
        if (String(b.superPass).length < 6)
          throw Error("رمز مدیر کل باید حداقل ۶ کاراکتر باشد");
        settings.superPass = String(b.superPass);
      }
      break;
    }

    case "superExport": {
      if (!state.superAdmin) throw Error("دسترسی مجاز نیست");
      result = { dump: JSON.stringify(state, null, 2) };
      break;
    }

    case "superImport": {
      if (!state.superAdmin) throw Error("دسترسی مجاز نیست");
      const parsed = JSON.parse(b.dump || "");
      if (!Array.isArray(parsed.events) || !Array.isArray(parsed.orders))
        throw Error("فایل بکاپ معتبر نیست");
      const next = normalize(parsed, today);
      next.superAdmin = true;
      localStorage.setItem(KEY, JSON.stringify(next));
      return {};
    }

    case "superResetAll": {
      if (!state.superAdmin) throw Error("دسترسی مجاز نیست");
      localStorage.removeItem(KEY);
      return {};
    }
  }

  localStorage.setItem(KEY, JSON.stringify(state));
  return result;
}

function eId(ev) {
  return ev.id;
}
