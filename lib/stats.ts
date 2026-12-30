import type { Day } from './github';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const longDate = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
export const contributions = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'contribution' : 'contributions'}`;

export function summarise(days: Day[]) {
  let run = 0;
  let streak = 0;
  let total = 0;
  let active = 0;
  let busiest = 0;
  for (const { count } of days) {
    total += count;
    if (count) active++;
    busiest = Math.max(busiest, count);
    run = count ? run + 1 : 0;
    streak = Math.max(streak, run);
  }
  return { total, active, busiest, streak };
}

export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** Shade of a day in the year grid, from 0 (nothing) to 4. */
export const level = (count: number) => (count === 0 ? 0 : count < 3 ? 1 : count < 7 ? 2 : count < 15 ? 3 : 4);

/** The week column in which each month starts. */
export function monthLabels(days: Day[]) {
  const first = weekday(days[0].date);
  return days.flatMap(({ date }, i) =>
    date.endsWith('-01') ? [{ name: MONTHS[Number(date.slice(5, 7)) - 1].slice(0, 3), week: Math.floor((i + first) / 7) }] : [],
  );
}
