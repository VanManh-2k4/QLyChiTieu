export function getCurrentYear() {
  return new Date().getFullYear();
}

export function getCurrentMonth() {
  return new Date().getMonth() + 1;
}

export function getTodayDateString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getCurrentDateTimeLocalString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function getMaxMonthForYear(year) {
  return Number(year) >= getCurrentYear() ? getCurrentMonth() : 12;
}

export function clampDateString(value) {
  if (!value) return value;
  const today = getTodayDateString();
  return value > today ? today : value;
}

export function clampMonthString(value) {
  if (!value) return value;
  const currentMonth = getCurrentMonthString();
  return value > currentMonth ? currentMonth : value;
}

export function clampDateTimeLocal(value) {
  if (!value) return value;
  const maxNow = getCurrentDateTimeLocalString();
  return value > maxNow ? maxNow : value;
}

export function clampYearMonth(year, month) {
  const curYear = getCurrentYear();
  const curMonth = getCurrentMonth();
  let nextYear = Number(year);
  let nextMonth = Number(month);

  if (Number.isFinite(nextYear) && nextYear > curYear) {
    nextYear = curYear;
  }
  const maxMonth = getMaxMonthForYear(nextYear);
  if (Number.isFinite(nextMonth) && nextMonth > maxMonth) {
    nextMonth = maxMonth;
  }
  if (Number.isFinite(nextMonth) && nextMonth < 1) {
    nextMonth = 1;
  }
  return {
    year: Number.isFinite(nextYear) ? nextYear : curYear,
    month: Number.isFinite(nextMonth) ? nextMonth : curMonth,
  };
}
