'use client';

import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ME } from '@/lib/content';
import type { Day, GitHubData } from '@/lib/github';
import { byMonth, contributions, level, longDate, monthOf, weekday, yearFacts } from '@/lib/stats';
import { GitHubIcon } from './Icons';
import type { Tower } from './useBoard';
import s from './Portfolio.module.css';

/** What is on show: one of the numbers under the grid, or a single day. */
type Pick = { fact: number } | { day: number };

type Props = GitHubData & {
  /** Lights these days on the board and labels one of them. Null lights the whole year. */
  onFocus: (days: number[] | null, pin: number) => void;
  /** Called when a tower on the board is pointed at (-1 when left) or clicked. */
  tower: React.RefObject<Tower | null>;
};

type GridProps = { days: Day[]; lit: number[] | null; day: number };

/** One column a week, one row a weekday, month names on top. On phones it folds into two halves. */
const Grid = memo(function Grid({ days, lit, day }: GridProps) {
  const first = weekday(days[0].date);
  const fold = Math.ceil((days.length + first) / 7) >> 1;
  const half = (week: number) => (week < fold ? 1 : 2);
  const on = lit && new Set(lit);
  return (
    <>
      {days.map(({ date }, i) => {
        if (!date.endsWith('-01')) return null;
        const week = Math.floor((i + first) / 7);
        return (
          <span key={date} data-half={half(week)} style={{ '--w': week, '--fold': fold } as React.CSSProperties}>
            {monthOf(date).slice(0, 3)}
          </span>
        );
      })}
      {days.map(({ date, count }, i) => {
        const week = Math.floor((i + first) / 7);
        return (
          <i
            key={date}
            data-i={i}
            data-level={level(count)}
            data-half={half(week)}
            data-dim={on && i !== day ? !on.has(i) : undefined}
            data-day={i === day || undefined}
            style={{ '--w': week, '--d': (i + first) % 7, '--fold': fold } as React.CSSProperties}
          />
        );
      })}
    </>
  );
});

const dayUnder = (e: { clientX: number; clientY: number }) => {
  const i = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset?.i;
  return i === undefined ? -1 : Number(i);
};

export default memo(function GitHub({ days, repositories, onFocus, tower }: Props) {
  const facts = useMemo(() => yearFacts(days), [days]);
  const lastActive = useMemo(() => days.findLastIndex((d) => d.count > 0), [days]);
  const [picked, setPicked] = useState<Pick>({ fact: 0 });
  const [peek, setPeek] = useState<Pick | null>(null);
  const [cursor, setCursor] = useState(Math.max(0, lastActive));
  const slideFrom = useRef(0);

  // pointing at something previews it, and a click, a tap or an arrow key keeps it
  const pick = (next: Pick) => {
    setPicked(next);
    setPeek(null);
    if ('day' in next) setCursor(next.day);
  };
  const look = (next: Pick | null) => setPeek(next);

  const now = peek ?? picked;
  const day = 'day' in now ? now.day : -1;
  const chosen = 'fact' in now ? now.fact : 'fact' in picked ? picked.fact : -1;
  const lit = facts[chosen]?.days ?? null;

  useEffect(() => {
    if (day >= 0) onFocus([day], day);
    else onFocus(lit, lit?.length === 1 ? lit[0] : -1);
  }, [day, lit, onFocus]);

  // and the other way round: point at a tower, and its square answers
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
        setCursor(i);
      },
    };
    return () => {
      clearTimeout(leaving);
      tower.current = null;
    };
  }, [tower]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return pick({ fact: 0 });
    const to = {
      ArrowLeft: cursor - 7,
      ArrowRight: cursor + 7,
      ArrowUp: cursor - 1,
      ArrowDown: cursor + 1,
      Home: 0,
      End: days.length - 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick({ day: Math.min(days.length - 1, Math.max(0, to)) });
  };

  const at = days[day >= 0 ? day : cursor];
  return (
    <section id="github" data-ch={4} className={s.stop}>
      <div className={`${s.pinned} ${s.github}`}>
        <div className={s.head}>
          <h2>GitHub</h2>
          <a className={s.link} href={`${ME.github}?tab=repositories`}>
            <GitHubIcon />
            {repositories} public repositories
          </a>
        </div>

        <div className={s.line}>
          <p role="status">
            {day >= 0 ? (
              <>
                <strong>{contributions(days[day].count)}</strong> on {longDate(days[day].date)}
              </>
            ) : (
              facts[chosen]?.says
            )}
          </p>
          <div className={s.legend} aria-hidden="true">
            0
            {[0, 1, 2, 3, 4, 5].map((shade) => (
              <i key={shade} data-level={shade} />
            ))}
            25+ a day
          </div>
        </div>

        <div
          className={s.year}
          data-quiet
          tabIndex={0}
          role="slider"
          aria-label="Contributions by day. Arrow keys move by a day or a week."
          aria-describedby="by-month"
          aria-valuemin={0}
          aria-valuemax={days.length - 1}
          aria-valuenow={day >= 0 ? day : cursor}
          aria-valuetext={`${contributions(at.count)}, ${longDate(at.date)}`}
          onPointerDown={(e) => {
            slideFrom.current = e.clientX;
          }}
          onPointerMove={(e) => {
            const touch = e.pointerType === 'touch';
            // a finger that has barely moved may still be scrolling the page
            if (touch && Math.abs(e.clientX - slideFrom.current) < 8) return;
            const i = dayUnder(e);
            if (i < 0 || i === day) return;
            if (touch) {
              slideFrom.current = -99;
              pick({ day: i });
            } else look({ day: i });
          }}
          onPointerLeave={() => look(null)}
          onClick={(e) => {
            const i = dayUnder(e);
            if (i >= 0) pick({ day: i });
          }}
          onFocus={(e) => e.currentTarget.matches(':focus-visible') && pick({ day: cursor })}
          onKeyDown={onKeyDown}
        >
          <Grid days={days} lit={lit} day={day} />
        </div>
        <p id="by-month" className={s.sr}>
          By month:{' '}
          {byMonth(days)
            .map((month) => `${month.name}, ${month.days.reduce((n, i) => n + days[i].count, 0)}`)
            .join('; ')}
          .
        </p>

        <div className={s.facts} data-quiet>
          {facts.map((fact, i) => (
            <button
              key={fact.label}
              type="button"
              aria-pressed={i === chosen}
              onPointerEnter={(e) => e.pointerType !== 'touch' && look({ fact: i })}
              onPointerLeave={() => look(null)}
              onClick={() => pick({ fact: i })}
            >
              <strong>{fact.value.toLocaleString('en-US')}</strong>
              {fact.label}
              <span>{fact.more}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
});
