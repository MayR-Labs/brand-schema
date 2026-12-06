/**
 * The holidays every MLabs site dresses up for, and when. One list, so a logo variant made for
 * a holiday shows on every site on the same days.
 */
export const HOLIDAYS = [
  "newyear",
  "valentine",
  "womensday",
  "easter",
  "workers",
  "children",
  "programmers",
  "independence",
  "mentalhealth",
  "halloween",
  "christmas",
] as const;
export type Holiday = (typeof HOLIDAYS)[number];
export type Season = Holiday | "default";

/** Easter Sunday (Gregorian, UTC), by the anonymous Gregorian algorithm. */
export function easterSunday(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h =
    (19 * a +
      b -
      Math.floor(b / 4) -
      Math.floor((b - Math.floor((8 * b + 13) / 25)) / 3) +
      15) %
    30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return Date.UTC(year, month - 1, day);
}

const DAY = 86_400_000;

/** Within a day either side of the given day (`month` 0-based). */
const around = (today: number, year: number, month: number, day: number) =>
  Math.abs(today - Date.UTC(year, month, day)) <= DAY;

/** The season on `date` (UTC). The first match wins. */
export function seasonOn(date: Date): Season {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth();
  const d = date.getUTCDate();
  const today = Date.UTC(y, m, d);
  // 31 December to 7 January.
  if ((m === 11 && d === 31) || (m === 0 && d <= 7)) return "newyear";
  // 1 to 30 December.
  if (m === 11) return "christmas";
  // The week up to Valentine's Day.
  if (m === 1 && d >= 7 && d <= 14) return "valentine";
  // International Women's Day, 8 March.
  if (around(today, y, 2, 8)) return "womensday";
  // Palm Sunday to Easter Monday.
  const easter = easterSunday(y);
  if (today >= easter - 7 * DAY && today <= easter + DAY) return "easter";
  // Workers' Day, 1 May.
  if (around(today, y, 4, 1)) return "workers";
  // Children's Day in Nigeria, 27 May.
  if (around(today, y, 4, 27)) return "children";
  // Programmers' Day, the 256th day of the year.
  if (Math.abs(today - (Date.UTC(y, 0, 1) + 255 * DAY)) <= DAY)
    return "programmers";
  // Nigeria's Independence Day: the week up to 1 October and the day after.
  if ((m === 8 && d >= 24) || (m === 9 && d <= 2)) return "independence";
  // World Mental Health Day, 10 October.
  if (around(today, y, 9, 10)) return "mentalhealth";
  // The last week of October.
  if (m === 9 && d >= 24) return "halloween";
  return "default";
}

/** `value` for `season`, falling back to the default when there is no variant for it. */
export function artFor<T>(
  art: { default: T } & Partial<Record<Holiday, T>>,
  season: Season,
): T {
  return season === "default" ? art.default : (art[season] ?? art.default);
}
