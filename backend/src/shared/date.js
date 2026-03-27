export function toIsoDate(input = new Date()) {
  const date = new Date(input);
  return date.toISOString().slice(0, 10);
}

export function shiftDate(days, base = new Date()) {
  const date = new Date(base);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function monthKey(dateInput) {
  const date = new Date(dateInput);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

export function recentMonthKeys(count = 6, base = new Date()) {
  const keys = [];
  const cursor = new Date(base.getFullYear(), base.getMonth(), 1);

  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(cursor.getFullYear(), cursor.getMonth() - i, 1);
    keys.push(monthKey(d));
  }

  return keys;
}
