import {
  buildEventViews,
  calcCommission,
  LEGACY_CAT_MAP,
  normalizeState,
  VENUE_TYPES,
} from "./model.js";

export function executeAction(state, session, action, b = {}, ctx) {
  const {
    today,
    uid,
    hashPassword,
    verifyPassword,
    signTicket,
    verifyTicket,
    saveReceipt,
    saveUpload,
  } = ctx;

  const { accounts, venues, venueRequests, events, orders, categories, reports, settings } = state;
  const account = accounts.find(
    (u) => u.id === session.accountId && u.active !== false,
  );
  if (session.accountId && !account) session.accountId = null;

  const isSuper = Boolean(session.superAdmin);
  const isOrg = Boolean(account && account.roles?.includes("organizer"));
  const isVenueOwner = Boolean(account && account.roles?.includes("venueOwner"));

  const order = orders.find((o) => o.id === b.id);
  const ev = events.find((v) => v.id === b.event);
  const venue = venues.find((v) => v.id === b.venueId);

  const busySeats = (eventId, d) =>
    orders
      .filter((o) => o.event === eventId && o.day === d && o.state !== "rejected")
      .flatMap((o) => JSON.parse(o.seats || "[]"));

  const takenGeneral = (eventId, d) =>
    orders
      .filter((o) => o.event === eventId && o.day === d && o.state !== "rejected")
      .reduce((n, o) => n + (Number(o.qty) || JSON.parse(o.seats || "[]").length), 0);

  const safeAccount = (u) => {
    if (!u) return null;
    const { passwordHash, password, ...rest } = u;
    return rest;
  };

  let result = {};
  switch (action) {
    case "load": {
      const publicEvents = events.filter(
        (v) =>
          (!v.paused && v.status !== "blocked") ||
          v.organizerId === account?.id ||
          isSuper,
      );
      const myEventIds = new Set(
        events.filter((v) => v.organizerId === account?.id).map((v) => v.id),
      );
      const publicVenues = venues.filter(
        (v) => v.approved || v.ownerId === account?.id || isSuper,
      );
      const publicOrganizers = accounts
        .filter((a) => a.roles?.includes("organizer") && (a.approved || a.id === account?.id || isSuper))
        .map(safeAccount);

      const myVenues = isVenueOwner || isSuper
        ? venues.filter((v) => isSuper || v.ownerId === account?.id)
        : [];
      const myVenueIds = new Set(myVenues.map((v) => v.id));

      result = {
        today,
        venueTypes: VENUE_TYPES,
        categories,
        settings: {
          siteTitle: settings.siteTitle,
          heroTitle: settings.heroTitle,
          heroSub: settings.heroSub,
          holdMinutes: settings.holdMinutes,
          feePercent: settings.commission?.percent ?? 5,
          commission: isSuper ? settings.commission : {
            mode: settings.commission?.mode || "percent",
            percent: settings.commission?.percent ?? 5,
            fixed: settings.commission?.fixed ?? 0,
          },
        },
        admin: Boolean(account && isOrg),
        account: safeAccount(account),
        organizer: account && isOrg ? safeAccount(account) : null,
        superAdmin: isSuper,
        publicOrganizers,
        venues: publicVenues,
        myVenues,
        venueRequests: account
          ? venueRequests.filter(
              (r) =>
                isSuper ||
                r.organizerId === account.id ||
                myVenueIds.has(r.venueId),
            )
          : [],
        mine: orders
          .filter((o) => session.mine.includes(o.id))
          .map((o) => {
            if (o.state !== "confirmed") return o;
            const evObj = events.find((v) => v.id === o.event);
            const vObj = evObj ? venues.find((x) => x.id === evObj.venueId) : null;
            const exact = vObj?.address || vObj?.name || "";
            return exact ? { ...o, exactPlace: exact } : o;
          }),
        orders: account ? orders.filter((o) => myEventIds.has(o.event)) : [],
        events: buildEventViews(publicEvents, state, account?.id, isSuper),
        allEvents: isSuper ? buildEventViews(events, state, null, true) : [],
        allOrders: isSuper ? orders : [],
        organizers: isSuper ? accounts.map(safeAccount) : [],
        reports: isSuper ? reports : [],
      };
      break;
    }

    case "login": {
      const u = String(b.username || "").trim();
      const found = accounts.find((x) => x.username === u || x.phone === u);
      if (!found || !verifyPassword(b.password || "", found.passwordHash))
        throw Error("نام کاربری یا رمز عبور نادرست است");
      if (!found.active)
        throw Error("حساب کاربری غیرفعال یا مسدود شده است");
      session.accountId = found.id;
      break;
    }

    case "registerOrg":
    case "registerAccount": {
      const name = String(b.name || "").trim();
      const username = String(b.username || "").trim().toLowerCase();
      const phone = String(b.phone || "").trim();
      const password = String(b.password || "");
      const city = String(b.city || "تهران").trim().slice(0, 40);
      const bio = String(b.bio || "").trim().slice(0, 400);
      const roles = Array.isArray(b.roles) && b.roles.length
        ? b.roles.filter((r) => ["organizer", "venueOwner"].includes(r))
        : ["organizer"];
      if (!roles.length) throw Error("حداقل یک نقش انتخاب کنید");
      if (name.length < 2) throw Error("نام مجموعه یا حساب را وارد کنید");
      if (!/^[a-z0-9_.-]{3,30}$/.test(username))
        throw Error("نام کاربری باید ۳ تا ۳۰ کاراکتر انگلیسی یا عدد باشد");
      if (!/^09[0-9]{9}$/.test(phone)) throw Error("شماره موبایل معتبر نیست");
      if (password.length < 4) throw Error("رمز عبور حداقل ۴ کاراکتر باشد");
      if (accounts.some((x) => x.username === username || x.phone === phone))
        throw Error("این نام کاربری یا شماره موبایل قبلاً ثبت شده است");
      const newAcc = {
        id: "acc-" + uid(),
        name,
        username,
        phone,
        passwordHash: hashPassword(password),
        roles,
        active: true,
        approved: true,
        featured: false,
        city,
        bio,
        avatar: "",
        cover: "",
        socials: { instagram: "", telegram: "", website: "" },
        createdAt: Date.now(),
      };
      accounts.unshift(newAcc);
      session.accountId = newAcc.id;
      result = { account: safeAccount(newAcc) };
      break;
    }

    case "updateProfile": {
      if (!account) throw Error("ابتدا وارد حساب خود شوید");
      const name = String(b.name || account.name).trim().slice(0, 80);
      if (name.length < 2) throw Error("نام معتبر نیست");
      account.name = name;
      account.city = String(b.city || account.city || "تهران").trim().slice(0, 40);
      account.area = String(b.area ?? account.area ?? "").trim().slice(0, 60);
      account.bio = String(b.bio ?? account.bio ?? "").trim().slice(0, 500);
      if (b.avatar !== undefined)
        account.avatar = b.avatar ? saveUpload("av-" + account.id, b.avatar) : "";
      if (b.cover !== undefined)
        account.cover = b.cover ? saveUpload("cv-" + account.id, b.cover) : "";
      if (b.socials && typeof b.socials === "object") {
        account.socials = {
          instagram: String(b.socials.instagram || "").trim().slice(0, 80),
          telegram: String(b.socials.telegram || "").trim().slice(0, 80),
          website: String(b.socials.website || "").trim().slice(0, 120),
        };
      }
      if (Array.isArray(b.roles)) {
        const nextRoles = b.roles.filter((r) => ["organizer", "venueOwner"].includes(r));
        if (nextRoles.length) account.roles = nextRoles;
      }
      break;
    }

    case "logout":
      session.accountId = null;
      break;

    case "saveVenue": {
      if (!account && !isSuper) throw Error("دسترسی مجاز نیست");
      if (!isSuper && !isVenueOwner)
        throw Error("حساب شما نقش مالک مکان ندارد");
      const vDoc = b.venue || {};
      const target = venues.find((v) => v.id === vDoc.id);
      if (target && !isSuper && target.ownerId !== account.id)
        throw Error("شما مجاز به ویرایش این مکان نیستید");
      const name = String(vDoc.name || "").trim().slice(0, 90);
      const type = VENUE_TYPES.includes(vDoc.type) ? vDoc.type : "سالن اجتماعات";
      const city = String(vDoc.city || "تهران").trim().slice(0, 40);
      const area = String(vDoc.area || "").trim().slice(0, 60);
      const address = String(vDoc.address || "").trim().slice(0, 200);
      if (name.length < 2 || !address)
        throw Error("نام و آدرس مکان الزامی است");
      const vId = target?.id || "venue-" + uid();
      const cover = vDoc.cover
        ? saveUpload("vcov-" + vId, vDoc.cover)
        : target?.cover || "";
      const gallery = Array.isArray(vDoc.gallery)
        ? vDoc.gallery.slice(0, 6).map((img, i) => saveUpload(`vgal-${vId}-${i}`, img))
        : target?.gallery || [];
      const amenities = Array.isArray(vDoc.amenities)
        ? vDoc.amenities.map((x) => String(x).trim()).filter(Boolean).slice(0, 15)
        : target?.amenities || [];
      const defaultMap = vDoc.defaultMap || target?.defaultMap;
      const cap =
        Number(vDoc.capacity) ||
        defaultMap?.seats?.length ||
        defaultMap?.generalCapacity ||
        target?.capacity ||
        50;

      const item = {
        id: vId,
        ownerId: target?.ownerId || account.id,
        name,
        type,
        city,
        area,
        address,
        coords: String(vDoc.coords || target?.coords || "").trim().slice(0, 60),
        cover,
        gallery,
        amenities,
        capacity: Math.max(1, cap),
        defaultMap,
        desc: String(vDoc.desc || "").trim().slice(0, 500),
        approved: target ? target.approved : true,
        featured: Boolean(target?.featured),
      };
      if (target) venues[venues.indexOf(target)] = item;
      else venues.unshift(item);
      result = { id: vId };
      break;
    }

    case "requestVenueAccess": {
      if (!isOrg && !isSuper) throw Error("دسترسی مجاز نیست");
      if (!venue) throw Error("مکان یافت نشد");
      if (venue.ownerId === account?.id)
        throw Error("شما خودتان مالک این مکان هستید");
      const existing = venueRequests.find(
        (r) => r.venueId === venue.id && r.organizerId === account.id,
      );
      if (existing && existing.status === "approved")
        throw Error("دسترسی شما به این مکان قبلاً تأیید شده است");
      if (existing) {
        existing.status = "pending";
        existing.message = String(b.message || "").trim().slice(0, 300);
        existing.createdAt = Date.now();
      } else {
        venueRequests.unshift({
          id: "vreq-" + uid(),
          venueId: venue.id,
          organizerId: account.id,
          message: String(b.message || "").trim().slice(0, 300),
          status: "pending",
          createdAt: Date.now(),
        });
      }
      break;
    }

    case "reviewVenueRequest": {
      if (!account && !isSuper) throw Error("دسترسی مجاز نیست");
      const reqItem = venueRequests.find((r) => r.id === b.id);
      if (!reqItem) throw Error("درخواست یافت نشد");
      const targetVenue = venues.find((v) => v.id === reqItem.venueId);
      if (!isSuper && targetVenue?.ownerId !== account.id)
        throw Error("فقط مالک مکان مجاز به بررسی درخواست است");
      if (!["approved", "rejected"].includes(b.status))
        throw Error("وضعیت نامعتبر است");
      reqItem.status = b.status;
      break;
    }

    case "save": {
      if (!isOrg && !isSuper) throw Error("دسترسی مجاز نیست");
      if (ev && !isSuper && ev.organizerId !== account.id)
        throw Error("شما مجاز به ویرایش این رویداد نیستید");
      const d = b.doc || {};
      const {
        title,
        place,
        time,
        endTime,
        days,
        map,
        category,
        categoryId,
        subcategory,
        venueId,
        seatMode,
        generalCapacity,
        generalPrice,
        rules,
        amenities,
        cover,
        card,
        holder,
        desc,
        paused,
        presenter,
        logo,
        area,
        hidePlace,
      } = d;
      if (!/^[0-9]{16}$/.test(card || "")) throw Error("شماره کارت باید ۱۶ رقم باشد");
      if (!holder) throw Error("نام صاحب حساب را وارد کنید");

      let resolvedVenueId = venueId || ev?.venueId;
      if (resolvedVenueId) {
        const chosenVenue = venues.find((v) => v.id === resolvedVenueId);
        if (!chosenVenue) throw Error("مکان انتخاب‌شده یافت نشد");
        if (!isSuper && chosenVenue.ownerId !== account.id) {
          const allowed = venueRequests.some(
            (r) =>
              r.venueId === chosenVenue.id &&
              r.organizerId === account.id &&
              r.status === "approved",
          );
          if (!allowed)
            throw Error("ابتدا درخواست استفاده از این مکان را ثبت و تأیید بگیرید");
        }
      } else {
        const autoId = "venue-" + (ev?.id || uid());
        const existingAuto = venues.find((v) => v.id === autoId);
        const vObj = {
          id: autoId,
          ownerId: ev?.organizerId || account?.id || "org1",
          name: String(place || "سالن اختصاصی").trim().slice(0, 90),
          type: "سالن اجتماعات",
          city: account?.city || "تهران",
          area: String(area || "").trim().slice(0, 60),
          address: String(place || "").trim().slice(0, 200),
          coords: "",
          cover: "",
          gallery: [],
          amenities: [],
          capacity: map?.seats?.length || Number(generalCapacity) || 50,
          defaultMap: map,
          desc: "",
          approved: true,
          featured: false,
        };
        if (existingAuto) venues[venues.indexOf(existingAuto)] = { ...existingAuto, ...vObj };
        else venues.unshift(vObj);
        resolvedVenueId = autoId;
      }

      const resolvedCat =
        categories.find((c) => c.id === categoryId || c.name === category)?.id ||
        LEGACY_CAT_MAP[category] ||
        categories[0]?.id ||
        "special";
      const mode = seatMode || (map?.type === "general" ? "general" : "mapped");
      const evId = ev?.id || uid();
      const savedLogo = logo ? saveUpload("evlogo-" + evId, logo) : "";
      const savedCover = cover ? saveUpload("evcov-" + evId, cover) : "";

      const item = {
        id: evId,
        organizerId: ev?.organizerId || account?.id || "org1",
        venueId: resolvedVenueId,
        title: String(title || "").trim().slice(0, 90),
        categoryId: resolvedCat,
        subcategory: String(subcategory || "").trim().slice(0, 60),
        cover: savedCover,
        desc: String(desc || "").slice(0, 600),
        rules: String(rules || "").slice(0, 400),
        amenities: Array.isArray(amenities) ? amenities.slice(0, 12) : [],
        days,
        time,
        endTime: String(endTime || "").trim().slice(0, 10),
        seatMode: mode,
        generalCapacity: Number(generalCapacity || map?.generalCapacity || 0),
        generalPrice: Number(generalPrice || map?.generalPrice || 0),
        map,
        hidePlace: Boolean(hidePlace),
        area: String(area || "").trim().slice(0, 60),
        presenter: String(presenter || "").trim().slice(0, 60),
        logo: savedLogo,
        card,
        holder,
        paused: Boolean(paused),
        featured: Boolean(ev?.featured),
        status: ev?.status || "active",
        rev: (ev?.rev || 0) + 1,
      };
      if (ev) events[events.indexOf(ev)] = item;
      else events.unshift(item);
      result = { id: evId };
      break;
    }

    case "toggleEvent":
      if (!isOrg && !isSuper) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      if (!isSuper && ev.organizerId !== account.id) throw Error("دسترسی مجاز نیست");
      ev.paused = !ev.paused;
      break;

    case "duplicateEvent": {
      if (!isOrg && !isSuper) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      if (!isSuper && ev.organizerId !== account.id) throw Error("دسترسی مجاز نیست");
      const copy = structuredClone(ev);
      copy.id = uid();
      copy.title = ev.title + " (کپی)";
      copy.rev = 1;
      copy.featured = false;
      events.unshift(copy);
      result = { id: copy.id };
      break;
    }

    case "deleteEvent":
      if (!isOrg && !isSuper) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      if (!isSuper && ev.organizerId !== account.id) throw Error("دسترسی مجاز نیست");
      if (!isSuper && orders.some((o) => o.event === ev.id && o.state === "confirmed"))
        throw Error("رویداد دارای رزرو تأییدشده قابل حذف نیست");
      state.events = events.filter((v) => v.id !== ev.id);
      if (isSuper) state.orders = orders.filter((o) => o.event !== ev.id);
      break;

    case "hold": {
      if (!ev || ev.paused || ev.status === "blocked")
        throw Error("فروش این رویداد فعال نیست");
      if (b.rev != null && b.rev !== ev.rev)
        throw Error("اطلاعات رویداد تغییر کرده است؛ صفحه را بازخوانی کنید");
      if (!ev.days.includes(b.day))
        throw Error("تاریخ انتخاب‌شده معتبر نیست");
      if (!b.name || b.name.length < 2) throw Error("نام و نام خانوادگی را وارد کنید");
      if (!/^09[0-9]{9}$/.test(b.phone || "")) throw Error("شماره موبایل معتبر نیست");

      let seatsArr = [];
      let qty = 0;
      let subtotal = 0;

      if (ev.seatMode === "general") {
        qty = Number(b.qty) || 1;
        if (!Number.isInteger(qty) || qty < 1 || qty > 20)
          throw Error("تعداد بلیت باید بین ۱ تا ۲۰ عدد باشد");
        const taken = takenGeneral(ev.id, b.day);
        if (taken + qty > ev.generalCapacity)
          throw Error("ظرفیت باقی‌مانده کافی نیست");
        subtotal = qty * (Number(ev.generalPrice) || 0);
      } else {
        seatsArr = Array.isArray(b.seats) ? [...new Set(b.seats)] : [];
        if (!seatsArr.length) throw Error("حداقل یک صندلی انتخاب کنید");
        const taken = busySeats(ev.id, b.day);
        if (seatsArr.some((s) => taken.includes(s)))
          throw Error("صندلی رزرو شده است");
        const chosen = ev.map.seats.filter((s) => seatsArr.includes(s.id));
        if (chosen.length !== seatsArr.length)
          throw Error("صندلی انتخاب‌شده معتبر نیست");
        qty = chosen.length;
        subtotal = chosen.reduce((n, s) => n + s.price, 0);
      }

      const comm = calcCommission(subtotal, ev, settings);
      const id = uid();
      orders.unshift({
        id,
        event: ev.id,
        day: b.day,
        seats: JSON.stringify(seatsArr),
        qty,
        name: b.name,
        phone: b.phone,
        total: subtotal,
        platformFee: comm.platformFee,
        organizerNet: comm.organizerNet,
        feeRule: comm.feeRule,
        state: "held",
        reason: "",
        ticketToken: "",
        checkedInAt: null,
        createdAt: Date.now(),
        expires: Date.now() + settings.holdMinutes * 60000,
      });
      session.mine = [id, ...session.mine.filter((x) => x !== id)].slice(0, 100);
      result = { id };
      break;
    }

    case "track": {
      const code = String(b.code || "").trim();
      const phone = String(b.phone || "").trim();
      const found = orders.find((o) => o.id === code && o.phone === phone);
      if (!found) throw Error("رزروی با این کد پیگیری و شماره موبایل پیدا نشد");
      session.mine = [found.id, ...session.mine.filter((x) => x !== found.id)].slice(0, 100);
      result = { id: found.id };
      break;
    }

    case "cancel":
      if (!order || (!session.mine.includes(order.id) && !isOrg && !isSuper))
        throw Error("رزرو یافت نشد");
      if (order.state !== "held" && !isOrg && !isSuper)
        throw Error("امکان لغو این رزرو وجود ندارد");
      state.orders = orders.filter((o) => o.id !== b.id);
      break;

    case "upload": {
      if (!order || !["held", "rejected"].includes(order.state))
        throw Error("امکان ارسال رسید برای این رزرو وجود ندارد");
      if (order.state === "held" && order.expires <= Date.now())
        throw Error("مهلت رزرو تمام شده است");
      if (order.state === "rejected") {
        const targetEv = events.find((v) => v.id === order.event);
        if (targetEv?.seatMode === "general") {
          const taken = takenGeneral(order.event, order.day);
          if (taken + (Number(order.qty) || 1) > targetEv.generalCapacity)
            throw Error("این صندلی‌ها دیگر آزاد نیستند");
        } else {
          const taken = busySeats(order.event, order.day);
          if (JSON.parse(order.seats || "[]").some((s) => taken.includes(s)))
            throw Error("این صندلی‌ها دیگر آزاد نیستند");
        }
      }
      if (!b.receipt) throw Error("تصویر رسید واریز ارسال نشده است");
      order.receipt = saveReceipt(order.id, b.receipt);
      order.reason = "";
      order.state = "pending";
      break;
    }

    case "review": {
      if (!isOrg && !isSuper) throw Error("دسترسی مجاز نیست");
      if (!order) throw Error("رزرو یافت نشد");
      const ownerEv = events.find((v) => v.id === order.event);
      if (!isSuper && ownerEv?.organizerId !== account.id)
        throw Error("دسترسی مجاز نیست");
      if (!["confirmed", "rejected"].includes(b.state))
        throw Error("وضعیت نامعتبر است");
      order.state = b.state;
      order.reason = b.state === "rejected" ? String(b.reason || "").trim() : "";
      if (b.state === "confirmed" && !order.ticketToken) {
        order.ticketToken = signTicket(order);
      }
      break;
    }

    case "verifyTicket": {
      const tokenStr = String(b.token || "").trim();
      let found = null;
      if (tokenStr.includes(".")) {
        const payload = verifyTicket(tokenStr);
        if (!payload) throw Error("امضای دیجیتال بلیت معتبر نیست");
        found = orders.find((o) => o.id === payload.id);
      } else {
        found = orders.find((o) => o.id === tokenStr);
      }
      if (!found || found.state !== "confirmed")
        throw Error("بلیت معتبر و تأییدشده یافت نشد");
      const evObj = events.find((v) => v.id === found.event);
      const vObj = evObj ? venues.find((x) => x.id === evObj.venueId) : null;
      if (b.checkIn) {
        if (
          !isSuper &&
          evObj?.organizerId !== account?.id &&
          vObj?.ownerId !== account?.id
        )
          throw Error("فقط برگزارکننده یا مالک مکان مجاز به ثبت ورود است");
        if (found.checkedInAt) throw Error("این بلیت قبلاً اسکن و استفاده شده است");
        found.checkedInAt = Date.now();
      }
      result = {
        valid: true,
        order: {
          id: found.id,
          name: found.name,
          day: found.day,
          qty: found.qty,
          seats: found.seats,
          checkedInAt: found.checkedInAt,
          eventTitle: evObj?.title || "",
          venueName: vObj?.name || "",
        },
      };
      break;
    }

    case "submitReport": {
      const targetType = ["event", "organizer", "venue"].includes(b.targetType)
        ? b.targetType
        : "event";
      const reason = String(b.reason || "").trim().slice(0, 400);
      if (reason.length < 5) throw Error("توضیح گزارش را کامل‌تر بنویسید");
      reports.unshift({
        id: "rep-" + uid(),
        targetType,
        targetId: String(b.targetId || ""),
        reporterPhone: String(b.phone || "").trim().slice(0, 20),
        reason,
        status: "open",
        createdAt: Date.now(),
      });
      break;
    }

    case "superLogin":
      if (!verifyPassword(b.password || "", settings.superPass))
        throw Error("رمز عبور پنل مدیریت نادرست است");
      session.superAdmin = true;
      break;

    case "superLogout":
      session.superAdmin = false;
      break;

    case "superToggleOrg": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      const target = accounts.find((u) => u.id === b.orgId);
      if (!target) throw Error("حساب یافت نشد");
      target.active = !target.active;
      if (!target.active && session.accountId === target.id)
        session.accountId = null;
      break;
    }

    case "superApproveAccount": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      const target = accounts.find((u) => u.id === b.accountId);
      if (!target) throw Error("حساب یافت نشد");
      target.approved = !target.approved;
      break;
    }

    case "superResetOrgPass": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      const target = accounts.find((u) => u.id === b.orgId);
      if (!target) throw Error("حساب یافت نشد");
      if (String(b.password || "").length < 4)
        throw Error("رمز عبور حداقل ۴ کاراکتر باشد");
      target.passwordHash = hashPassword(String(b.password));
      break;
    }

    case "superApproveVenue": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      if (!venue) throw Error("مکان یافت نشد");
      venue.approved = !venue.approved;
      break;
    }

    case "superFeatureEvent":
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      if (!ev) throw Error("رویداد یافت نشد");
      ev.featured = !ev.featured;
      break;

    case "superSaveCategories": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      if (!Array.isArray(b.categories) || !b.categories.length)
        throw Error("حداقل یک دسته‌بندی لازم است");
      state.categories = b.categories.map((c) => ({
        id: String(c.id || uid()),
        name: String(c.name || "").trim(),
        icon: String(c.icon || "✨"),
        subs: Array.isArray(c.subs)
          ? c.subs.map((s) => String(s).trim()).filter(Boolean)
          : [],
      }));
      break;
    }

    case "superSaveCommission": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      const c = b.commission || {};
      settings.commission = {
        mode: ["percent", "fixed", "both"].includes(c.mode) ? c.mode : "percent",
        percent: Math.max(0, Math.min(50, Number(c.percent) || 0)),
        fixed: Math.max(0, Number(c.fixed) || 0),
        byCategory: c.byCategory || settings.commission.byCategory || {},
        byOrganizer: c.byOrganizer || settings.commission.byOrganizer || {},
      };
      break;
    }

    case "superReviewReport": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      const rep = reports.find((r) => r.id === b.id);
      if (!rep) throw Error("گزارش یافت نشد");
      rep.status = ["resolved", "dismissed", "open"].includes(b.status)
        ? b.status
        : "resolved";
      break;
    }

    case "superSettings": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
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
      settings.commission.percent = fee;
      if (b.superPass) {
        if (String(b.superPass).length < 6)
          throw Error("رمز مدیر کل باید حداقل ۶ کاراکتر باشد");
        settings.superPass = hashPassword(String(b.superPass));
      }
      break;
    }

    case "superExport":
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      result = { dump: JSON.stringify(state, null, 2) };
      break;

    case "superImport": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      const parsed = JSON.parse(b.dump || "");
      if (!Array.isArray(parsed.events) || !Array.isArray(parsed.orders))
        throw Error("فایل بکاپ معتبر نیست");
      const next = normalizeState(parsed, today, hashPassword);
      next.superAdmin = true;
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, next);
      session.accountId = next.accountId || null;
      session.mine = next.mineIds || [];
      break;
    }

    case "superResetAll": {
      if (!isSuper) throw Error("دسترسی مجاز نیست");
      const fresh = normalizeState(null, today, hashPassword);
      fresh.superAdmin = true;
      for (const k of Object.keys(state)) delete state[k];
      Object.assign(state, fresh);
      session.accountId = null;
      session.mine = [];
      break;
    }

    default:
      throw Error("عملیات نامعتبر است");
  }

  return result;
}
