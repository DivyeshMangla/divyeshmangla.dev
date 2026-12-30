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

/** Shade of a day in the year grid, from 0 (nothing) to 5. */
export const level = (count: number) => (count === 0 ? 0 : count < 3 ? 1 : count < 7 ? 2 : count < 15 ? 3 : count < 25 ? 4 : 5);

export type Fact = {
  value: number;
  label: string;
  /** The end of the label, left out on phones. */
  more: string;
  /** The days it is about, as positions in the year. Null means all of them. */
  days: number[] | null;
  /** The sentence above the grid while this number is chosen. */
  says: string;
};

/** The four numbers under the year grid, all worked out from the days themselves. */
export function yearFacts(days: Day[]): Fact[] {
  const active = days.flatMap(({ count }, i) => (count ? [i] : []));
  if (!active.length) return [{ value: 0, label: 'contributions', more: ' in the past year', days: null, says: 'No contributions yet' }];
  const sum = (list: number[]) => list.reduce((n, i) => n + days[i].count, 0);

  const months = byMonth(days).map((month) => month.days);
  const month = months.reduce((a, b) => (sum(b) > sum(a) ? b : a));
  const name = monthOf(days[month[0]].date);
  const top = active.reduce((a, b) => (days[b].count > days[a].count ? b : a));

  const runs: number[][] = [];
  for (const i of active) {
    const run = runs.at(-1);
    if (run?.at(-1) === i - 1) run.push(i);
    else runs.push([i]);
  }
  const streak = Math.max(...runs.map((run) => run.length));
  const longest = runs.filter((run) => run.length === streak);
  const stretch = (run: number[]) => {
    const from = days[run[0]].date;
    const to = days[run[run.length - 1]].date;
    return `${monthOf(from) === monthOf(to) ? Number(from.slice(8)) : shortDate(from)} to ${shortDate(to)}`;
  };

  return [
    {
      value: sum(active),
      label: 'contributions',
      more: ' in the past year',
      days: null,
      says: `Active on ${active.length} days, last on ${shortDate(days[active[active.length - 1]].date)}`,
    },
    {
      value: sum(month),
      label: `in ${name}`,
      more: ', the busiest month',
      days: month,
      says: `${name} was the busiest month, active on ${month.filter((i) => days[i].count).length} days`,
    },
    {
      value: days[top].count,
      label: `on ${shortDate(days[top].date)}`,
      more: ', the busiest day',
      days: [top],
      says: `${WEEKDAYS[weekday(days[top].date)]} ${shortDate(days[top].date)} was the busiest day`,
    },
    {
      value: streak,
      label: streak === 1 ? 'day in a row' : 'days in a row',
      more: longest.length === 2 ? ', twice' : longest.length > 2 ? `, ${longest.length} times` : '',
      days: longest.flat(),
      says: longest.slice(-2).map(stretch).join(', and again '),
    },
  ];
}

/** The days of each calendar month, as positions in the year. */
export function byMonth(days: Day[]) {
  const months: { name: string; days: number[] }[] = [];
  let last = '';
  days.forEach(({ date }, i) => {
    if (date.slice(0, 7) !== last) months.push({ name: `${monthOf(date)} ${date.slice(0, 4)}`, days: [] });
    last = date.slice(0, 7);
    months[months.length - 1].days.push(i);
  });
  return months;
}
