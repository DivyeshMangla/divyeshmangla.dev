import type { Day } from './github';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const monthOf = (date: string) => MONTHS[Number(date.slice(5, 7)) - 1];
/** 19 October */
export const shortDate = (date: string) => `${Number(date.slice(8))} ${monthOf(date)}`;
/** Monday 19 October 2026 */
export const longDate = (date: string) => `${WEEKDAYS[weekday(date)]} ${shortDate(date)} ${date.slice(0, 4)}`;
export const contributions = (n: number) =>
  `${n ? n.toLocaleString('en-US') : 'No'} ${n === 1 ? 'contribution' : 'contributions'}`;

/** Contributions on these days together. The days are positions in the year. */
export const total = (days: Day[], list: number[]) => list.reduce((n, i) => n + days[i].count, 0);

/** 18 to 24 October, for a run of days */
export function stretch(days: Day[], run: number[]) {
  const from = days[run[0]].date;
  const to = days[run[run.length - 1]].date;
  if (from === to) return shortDate(from);
  return `${monthOf(from) === monthOf(to) ? Number(from.slice(8)) : shortDate(from)} to ${shortDate(to)}`;
}

/** The days of each week, Sunday to Saturday, as positions in the year. */
export function byWeek(days: Day[]) {
  const weeks: number[][] = [];
  days.forEach(({ date }, i) => {
    if (!i || weekday(date) === 0) weeks.push([]);
    weeks[weeks.length - 1].push(i);
  });
  return weeks;
}

/** The calendar month with the most contributions. */
export function busiestMonth(days: Day[]) {
  const months = new Map<string, number>();
  for (const { date, count } of days) months.set(date.slice(0, 7), (months.get(date.slice(0, 7)) ?? 0) + count);
  const [month, count] = [...months].reduce((a, b) => (b[1] > a[1] ? b : a));
  return { name: monthOf(month), count };
}
