'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ME } from '@/lib/content';
import type { GitHubData } from '@/lib/github';
import { busiestMonth, byWeek, contributions, longDate, monthOf, stretch, total } from '@/lib/stats';
import { GitHubIcon } from './Icons';
import type { Tower } from './useBoard';
import s from './Portfolio.module.css';

/** What is on show: a week from the bars, or a single day from the board. Null is the whole year. */
type Pick = { week: number } | { day: number } | null;

type Props = GitHubData & {
  /** Lights these days on the board and labels one of them. Null lights the whole year. */
  onFocus: (days: number[] | null, pin: number) => void;
  /** Called when a tower on the board is pointed at (-1 when left) or clicked. */
  tower: React.RefObject<Tower | null>;
};

export default memo(function GitHub({ days, repositories, onFocus, tower }: Props) {
  const weeks = useMemo(() => byWeek(days), [days]);
  const sums = useMemo(() => weeks.map((week) => total(days, week)), [days, weeks]);
  const month = useMemo(() => busiestMonth(days), [days]);
  const most = Math.max(...sums);
  const best = sums.indexOf(most);
  const weekOf = (day: number) => weeks.findIndex((week) => week.includes(day));

  const [picked, setPicked] = useState<Pick>(null);
  const [peek, setPeek] = useState<Pick>(null);
  const [cursor, setCursor] = useState(best);
  const slideFrom = useRef(0);

  // pointing at something previews it, and a click, a tap or an arrow key keeps it
  const pick = (next: Pick) => {
    setPicked(next);
    setPeek(null);
    if (next && 'week' in next) setCursor(next.week);
  };

  const now = peek ?? picked;
  const day = now && 'day' in now ? now.day : -1;
  const week = !now ? -1 : 'week' in now ? now.week : weekOf(now.day);

  useEffect(() => {
    if (day >= 0) onFocus([day], day);
    else onFocus(week >= 0 ? weeks[week] : null, -1);
  }, [day, week, weeks, onFocus]);

  // and the other way round: point at a tower, and its week answers
  useEffect(() => {
    let leaving: ReturnType<typeof setTimeout>;
    tower.current = {
      hover: (i) => {
        clearTimeout(leaving);
        if (i >= 0) setPeek({ day: i });
        else leaving = setTimeout(() => setPeek(null), 120);
      },
      click: (i) => {
        setPicked({ day: i });
        setPeek(null);
      },
    };
    return () => {
      clearTimeout(leaving);
      tower.current = null;
    };
  }, [tower]);

  const under = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.min(weeks.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * weeks.length)));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return pick(null);
    const to = {
      ArrowLeft: cursor - 1,
      ArrowDown: cursor - 1,
      ArrowRight: cursor + 1,
      ArrowUp: cursor + 1,
      Home: 0,
      End: weeks.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick({ week: Math.min(weeks.length - 1, Math.max(0, to)) });
  };

  const tall = week >= 0 ? week : best;
  const at = week >= 0 ? week : cursor;
  return (
    <section id="github" data-ch={4} className={s.stop}>
      <div className={`${s.pinned} ${s.github}`}>
        <div className={s.head}>
          <h2>GitHub</h2>
          <a className={s.link} href={`${ME.github}?tab=repositories`}>
            <GitHubIcon />
            {repositories} repositories
          </a>
        </div>
        <p className={s.says} role="status">
          {day >= 0 ? (
            <>
              <strong>{contributions(days[day].count)}</strong> on {longDate(days[day].date)}
            </>
          ) : week >= 0 ? (
            <>
              <strong>{contributions(sums[week])}</strong> from {stretch(days, weeks[week])}
            </>
          ) : (
            <>
              <strong>{contributions(sums.reduce((a, b) => a + b, 0))}</strong> in the past year
              {month.count > 0 && (
                <>
                  , <span>{month.count.toLocaleString('en-US')} of them in {month.name}</span>
                </>
              )}
            </>
          )}
        </p>

        <div
          className={s.weeks}
          data-quiet
          data-picked={week >= 0 || undefined}
          style={{ '--n': weeks.length } as React.CSSProperties}
          tabIndex={0}
          role="slider"
          aria-label="Contributions by week"
          aria-valuemin={0}
          aria-valuemax={weeks.length - 1}
          aria-valuenow={at}
          aria-valuetext={`${contributions(sums[at])}, ${stretch(days, weeks[at])}`}
          onPointerDown={(e) => {
            slideFrom.current = e.clientX;
          }}
          onPointerMove={(e) => {
            const touch = e.pointerType === 'touch';
            // a finger that has barely moved may still be scrolling the page
            if (touch && Math.abs(e.clientX - slideFrom.current) < 8) return;
            const i = under(e);
            if (i === week && day < 0) return;
            if (touch) {
              slideFrom.current = -99;
              pick({ week: i });
            } else setPeek({ week: i });
          }}
          onPointerLeave={() => setPeek(null)}
          onClick={(e) => {
            const i = under(e);
            pick(picked && 'week' in picked && picked.week === i ? null : { week: i });
          }}
          onFocus={(e) => e.currentTarget.matches(':focus-visible') && pick({ week: cursor })}
          onKeyDown={onKeyDown}
        >
          {most > 0 && (
            <b style={{ '--w': tall, '--h': sums[tall] / most } as React.CSSProperties}>
              {week >= 0 ? sums[tall] : `${most} in one week`}
            </b>
          )}
          {sums.map((sum, i) => (
            <i
              key={days[weeks[i][0]].date}
              data-none={!sum || undefined}
              data-lit={i === tall || undefined}
              style={{ '--h': most ? sum / most : 0 } as React.CSSProperties}
            />
          ))}
          {weeks.map((list, w) => {
            const first = list.find((i) => days[i].date.endsWith('-01'));
            return (
              first !== undefined && (
                <span key={days[first].date} style={{ '--w': w } as React.CSSProperties}>
                  {monthOf(days[first].date).slice(0, 3)}
                </span>
              )
            );
          })}
        </div>
      </div>
    </section>
  );
});
