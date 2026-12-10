import { SHOP } from '../config/shop.js';

// "2026-12-07" for a moment in time, in the shop's timezone (en-CA formats as YYYY-MM-DD)
export const dayKey = (date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: SHOP.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);

// The last N days as YYYY-MM-DD keys, oldest first
export const lastDayKeys = (days) => {
  const keys = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000)));
  }
  return [...new Set(keys)];
};

// Turns a YYYY-MM-DD filter into the exact start or end of that day in the shop's timezone
export const startOfDay = (yyyyMmDd) => new Date(`${yyyyMmDd}T00:00:00${SHOP.utcOffset}`);
export const endOfDay = (yyyyMmDd) => new Date(`${yyyyMmDd}T23:59:59.999${SHOP.utcOffset}`);