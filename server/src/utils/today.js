import { DateTime } from 'luxon';
import { env } from '../config/env.js';

export function getToday() {
  return DateTime.now().setZone(env.APP_TIMEZONE).toISODate();
}

export function addCalendarDays(date, days) {
  return DateTime.fromISO(date, { zone: env.APP_TIMEZONE }).plus({ days }).toISODate();
}
