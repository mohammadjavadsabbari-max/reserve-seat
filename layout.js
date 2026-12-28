export function layout(type, groups, count) {
  const tables = type === "round",
    columns = Math.min(groups, 3),
    radius = Math.max(74, count * 7),
    side = radius * 2 + 72;
  const width = tables
    ? Math.max(720, columns * side)
    : Math.max(720, count * 46 + 132);
  const height = tables
    ? 90 + Math.ceil(groups / columns) * side
    : 100 + groups * 52;
  const seats = [],
    tablesList = [];
  for (let g = 0; g < groups; g++) {
    const x = (width - columns * side) / 2 + ((g % columns) + 0.5) * side,
      y = 86 + (Math.floor(g / columns) + 0.5) * side;
    if (tables) tablesList.push({ g, x, y });
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * Math.PI) / count - Math.PI / 2;
      seats.push({
        id: g + "-" + i,
        g,
        i,
        x: tables
          ? Math.round(x + radius * Math.cos(angle))
          : width / 2 + (i - (count - 1) / 2) * 46 + (i < count / 2 ? -22 : 22),
        y: tables ? Math.round(y + radius * Math.sin(angle)) : 100 + g * 52,
        price: g < Math.ceil(groups / 2) ? 800000 : 500000,
      });
    }
  }
  return { type, groups, count, width, height, seats, tables: tablesList };
}
