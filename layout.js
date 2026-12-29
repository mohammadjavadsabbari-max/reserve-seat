export function parseRowPattern(groups, pattern = "") {
  const nums = String(pattern)
    .replace(/[۰-۹٠-٩]/g, (n) => String(n.charCodeAt(0) % 16))
    .split(/[^0-9]+/)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0 && n <= 20);
  if (nums.length >= 2) return nums;
  const perRow = nums.length === 1 ? nums[0] : Math.min(groups, 3) || 1;
  const rows = [];
  let left = groups;
  while (left > 0) {
    const take = Math.min(perRow, left);
    rows.push(take);
    left -= take;
  }
  return rows.length ? rows : [1];
}

export function placeTableSeats(table, count, price = 800000, vip = false) {
  const seats = [];
  const { g, x, y, shape = "round", w = 86, h = 86 } = table;
  if (shape === "rect") {
    const sideEnds = count >= 6 ? 2 : 0;
    const topCount = Math.ceil((count - sideEnds) / 2);
    const botCount = count - sideEnds - topCount;
    const spanTop = Math.max(w - 28, (topCount - 1) * 44);
    const spanBot = Math.max(w - 28, (botCount - 1) * 44);
    let idx = 0;
    for (let k = 0; k < topCount; k++) {
      const sx =
        topCount === 1 ? x : x - spanTop / 2 + (k * spanTop) / (topCount - 1);
      seats.push({
        id: g + "-" + idx,
        g,
        i: idx++,
        x: Math.round(sx),
        y: Math.round(y - h / 2 - 24),
        price,
        vip,
      });
    }
    for (let k = 0; k < botCount; k++) {
      const sx =
        botCount === 1 ? x : x - spanBot / 2 + (k * spanBot) / (botCount - 1);
      seats.push({
        id: g + "-" + idx,
        g,
        i: idx++,
        x: Math.round(sx),
        y: Math.round(y + h / 2 + 24),
        price,
        vip,
      });
    }
    if (sideEnds) {
      seats.push({
        id: g + "-" + idx,
        g,
        i: idx++,
        x: Math.round(x - w / 2 - 24),
        y: Math.round(y),
        price,
        vip,
      });
      seats.push({
        id: g + "-" + idx,
        g,
        i: idx++,
        x: Math.round(x + w / 2 + 24),
        y: Math.round(y),
        price,
        vip,
      });
    }
    return seats;
  }

  const rx = Math.max(w / 2 + 28, count * 7);
  const ry = Math.max(h / 2 + 28, count * 7);
  for (let i = 0; i < count; i++) {
    const angle = (i * 2 * Math.PI) / count - Math.PI / 2;
    seats.push({
      id: g + "-" + i,
      g,
      i,
      x: Math.round(x + rx * Math.cos(angle)),
      y: Math.round(y + ry * Math.sin(angle)),
      price,
      vip,
    });
  }
  return seats;
}

export function layout(type, groups, count, opts = {}) {
  if (type === "camp") {
    const width = 760;
    const height = 560;
    const seats = [];
    const fire = { x: 380, y: 235 };

    // ۸ جایگاه کنار آتشدان (حلقه گرم پیرامون آتشدان مرکزی)
    for (let i = 0; i < 8; i++) {
      const ang = (i * 2 * Math.PI) / 8 - Math.PI / 2;
      seats.push({
        id: "fire-" + i,
        g: 0,
        i,
        x: Math.round(fire.x + 88 * Math.cos(ang)),
        y: Math.round(fire.y + 68 * Math.sin(ang)),
        price: 550000,
        vip: false,
        zone: "firepit",
        zoneLabel: "جایگاه کنار آتشدان",
      });
    }

    // ۸ زیرانداز / پاف VIP رو به پرده در میانه محوطه
    for (let i = 0; i < 8; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      seats.push({
        id: "vip-" + i,
        g: 1,
        i,
        x: Math.round(215 + col * 110),
        y: Math.round(355 + row * 56),
        price: 680000,
        vip: true,
        zone: "vip",
        zoneLabel: "زیرانداز / پاف VIP",
      });
    }

    // ۱۲ صندلی کمپ در ردیف قوسی عقب
    for (let i = 0; i < 12; i++) {
      const spread = (i - 5.5) * 54;
      const arc = Math.round((spread * spread) / 3800);
      seats.push({
        id: "camp-" + i,
        g: 2,
        i,
        x: Math.round(width / 2 + spread),
        y: Math.round(478 - arc),
        price: 380000,
        vip: false,
        zone: "camp",
        zoneLabel: "صندلی کمپ",
      });
    }

    return {
      type: "camp",
      groups: 3,
      count: 28,
      vipRows: 0,
      rowPattern: "",
      firepit: fire,
      width,
      height,
      seats,
      tables: [],
    };
  }
  if (type === "general") {
    const cap = Math.max(1, Number(opts.generalCapacity ?? count) || 50);
    const price = Math.max(0, Number(opts.generalPrice) || 350000);
    return {
      type: "general",
      groups: 1,
      count: cap,
      vipRows: 0,
      rowPattern: "",
      generalCapacity: cap,
      generalPrice: price,
      width: 720,
      height: 220,
      seats: [],
      tables: [],
    };
  }
  if (type === "row") {
    const vipRows = Math.max(0, Math.min(groups, Number(opts.vipRows) || 0));
    const width = Math.max(720, count * 46 + 148);
    const height = 100 + groups * 52;
    const seats = [];
    for (let g = 0; g < groups; g++) {
      const vip = g < vipRows;
      const price = vip
        ? 1200000
        : g < Math.ceil(groups / 2)
          ? 800000
          : 500000;
      for (let i = 0; i < count; i++) {
        seats.push({
          id: g + "-" + i,
          g,
          i,
          x:
            width / 2 +
            (i - (count - 1) / 2) * 46 +
            (i < count / 2 ? -22 : 22),
          y: 100 + g * 52,
          price,
          vip,
        });
      }
    }
    return {
      type,
      groups,
      count,
      vipRows,
      rowPattern: "",
      width,
      height,
      seats,
      tables: [],
    };
  }

  const rowPattern = String(opts.rowPattern || "").trim();
  const rowCounts = parseRowPattern(groups, rowPattern);
  const totalGroups = rowCounts.reduce((n, c) => n + c, 0);
  const isRect = type === "rect";
  const sideEnds = isRect && count >= 6 ? 2 : 0;
  const topCount = Math.ceil((count - sideEnds) / 2);
  const tw = isRect ? Math.max(116, Math.max(topCount, 1) * 46 + 16) : 86;
  const th = isRect ? 74 : 86;
  const radius = Math.max(74, count * 7);
  const cellW = isRect ? tw + (sideEnds ? 104 : 52) : radius * 2 + 72;
  const cellH = isRect ? th + 122 : radius * 2 + 72;
  const maxCols = Math.max(...rowCounts);
  const width = Math.max(720, maxCols * cellW + 48);
  const height = 100 + rowCounts.length * cellH;
  const seats = [];
  const tables = [];

  let g = 0;
  for (let r = 0; r < rowCounts.length; r++) {
    const cols = rowCounts[r];
    const startX = (width - cols * cellW) / 2 + cellW / 2;
    const y = Math.round(86 + (r + 0.5) * cellH);
    const price = r < Math.ceil(rowCounts.length / 2) ? 800000 : 500000;
    for (let c = 0; c < cols; c++) {
      const x = Math.round(startX + c * cellW);
      const table = { g, x, y, shape: type, w: tw, h: th };
      tables.push(table);
      seats.push(...placeTableSeats(table, count, price, false));
      g++;
    }
  }

  return {
    type,
    groups: totalGroups,
    count,
    vipRows: 0,
    rowPattern,
    width,
    height,
    seats,
    tables,
  };
}
