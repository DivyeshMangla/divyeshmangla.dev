'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Board, Frame } from '@/lib/board/board';
import { PROJECTS } from '@/lib/content';
import type { Day } from '@/lib/github';
import { shortDate } from '@/lib/stats';

export type BoardRefs = {
  canvas: RefObject<HTMLCanvasElement | null>;
  shades: RefObject<HTMLDivElement | null>;
  tip: RefObject<HTMLDivElement | null>;
  main: RefObject<HTMLElement | null>;
};

/** How the board tells the GitHub section about its towers. */
export type Tower = { hover: (day: number) => void; click: (day: number) => void };

type Options = { days: Day[]; active: boolean };

/** The camera stop behind each section: start, skills, projects, work, GitHub, contact. */
const STOPS = [0, 1, 8, 9, 10, 12];

/** How strongly each section darkens the board: [start, skills, all over, up from the bottom]. */
const SHADES = [
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 0.58, 0],
  [0, 0, 0.77, 0],
  [0, 0, 0.3, 1],
  [0, 0, 0.42, 0],
];

/** Fetches the 3D code. A dropped connection is common on phones, so it tries again for about a minute. */
async function load(cancelled: () => boolean) {
  for (let tries = 0; ; tries++) {
    try {
      return await import('@/lib/board/board');
    } catch (error) {
      if (cancelled() || tries === 7) throw error;
      await new Promise((done) => setTimeout(done, Math.min(12000, 500 * 2 ** tries)));
    }
  }
}

/** Mounts the 3D board, ties the camera to scrolling, and keeps labels pinned to parts of the board. */
export function useBoard({ days, active }: Options) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shades = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);

  const board = useRef<Board | null>(null);
  const tower = useRef<Tower | null>(null);
  const focus = useRef<{ days: number[] | null; pin: number }>({ days: null, pin: -1 });
  const [ready, setReady] = useState(false);
  const [current, setCurrent] = useState(0);

  // Every section carries data-ch, the number of its camera stop. Tall sections hold the camera while pinned.
  const measure = useCallback((jump = false) => {
    if (!main.current) return;
    const view = window.innerHeight;
    const middle = view / 2;
    let at = 0;
    let previous: { ch: number; end: number } | null = null;
    for (const el of main.current.querySelectorAll<HTMLElement>('[data-ch]')) {
      const r = el.getBoundingClientRect();
      const ch = Number(el.dataset.ch);
      const centre = r.top + r.height / 2;
      // every section holds the camera for at least a moment, so the board is still while you read
      const hold = Math.max(((r.height - view) / 2) * 0.8, view * 0.1);
      const start = centre - hold;
      const end = centre + hold;
      if (middle < start) {
        at = previous ? previous.ch + (ch - previous.ch) * ((middle - previous.end) / Math.max(1, start - previous.end)) : ch;
        break;
      }
      at = ch;
      if (middle <= end) break;
      previous = { ch, end };
    }
    board.current?.setChapter(at, jump);
    setCurrent(Math.round(at));
  }, []);

  useEffect(() => {
    if (!active) return;
    let queued = 0;
    const onScroll = () => {
      queued ||= requestAnimationFrame(() => {
        queued = 0;
        measure();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    measure();
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [active, measure]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    let hovered = -1;
    let labelled = -1;
    let size = { w: 0, h: 0 };
    const onFrame = ({ ch, out, hover, day }: Frame) => {
      if (hover !== hovered) {
        hovered = hover;
        tower.current?.hover(hover);
      }

      const label = tip.current;
      if (label) {
        const point = day >= 0 ? out.day : undefined;
        const width = window.innerWidth;
        const seen = point && point.on && point.x > 0 && point.x < width;
        label.style.opacity = seen ? '1' : '0';
        if (seen) {
          if (day !== labelled) {
            labelled = day;
            label.textContent = `${days[day].count} on ${shortDate(days[day].date)}`;
            size = { w: label.offsetWidth, h: label.offsetHeight };
          }
          // above the tower, or beside it when the header is in the way
          const above = point.y - size.h - 10;
          const beside = point.x + size.w + 24 < width ? point.x + 22 : point.x - size.w - 22;
          const x = above >= 76 ? point.x - size.w / 2 : beside;
          label.style.transform = `translate(${Math.min(width - size.w - 8, Math.max(8, x))}px, ${above >= 76 ? above : Math.max(76, point.y)}px)`;
        }
      }

      if (shades.current) {
        const i = Math.floor(ch);
        const from = SHADES[i];
        const to = SHADES[i + 1] ?? from;
        [...shades.current.children].forEach((el, k) => {
          (el as HTMLElement).style.opacity = String(from[k] + (to[k] - from[k]) * (ch - i));
        });
      }
    };

    (async () => {
      let built: Board;
      try {
        const [{ mount }] = await Promise.all([
          load(() => cancelled),
          // the chip lids are printed with the site's typeface, so wait for it, but not for long
          Promise.race([
            Promise.all([document.fonts.load('600 20px "Chakra Petch"', 'DM'), document.fonts.load('700 20px "Chakra Petch"', 'DM')]),
            new Promise((done) => setTimeout(done, 2500)),
          ]).catch(() => undefined),
        ]);
        if (cancelled || !canvas.current) return;
        built = await mount({
          canvas: canvas.current,
          days,
          projects: PROJECTS,
          mobile: window.innerWidth <= 900,
          reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          light: false,
          stops: STOPS,
          onFrame,
          cancelled: () => cancelled,
        });
      } catch (error) {
        if (!cancelled) console.warn('3D is not available here, showing the still picture instead:', error);
        return;
      }
      if (cancelled) return built.dispose();
      board.current = built;
      built.focusDays(focus.current.days, focus.current.pin);
      measure(true);
      // the still picture stays until the board has really been drawn
      built.start();
      setReady(true);
    })();

    return () => {
      cancelled = true;
      board.current?.dispose();
      board.current = null;
      setReady(false);
    };
  }, [active, days, measure]);

  const highlight = useCallback((quarters: number[]) => board.current?.highlight(quarters), []);
  const focusDays = useCallback((list: number[] | null, pin: number) => {
    focus.current = { days: list, pin };
    board.current?.focusDays(list, pin);
  }, []);

  const spot = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current?.getBoundingClientRect();
    return r && ([e.clientX - r.left, e.clientY - r.top] as const);
  };
  // parts of the page that answer the pointer themselves, so the board behind them should not
  const over = (e: { target: EventTarget }, parts: string) => !!(e.target as Element).closest(parts);
  const point = (e: React.PointerEvent) => {
    const at = spot(e);
    if (at) board.current?.pointer(...at, !over(e, 'a, button, [data-quiet]'));
  };

  return {
    refs: { canvas, shades, tip, main } satisfies BoardRefs,
    tower,
    ready,
    /** The section on screen, counted from the start. */
    current,
    highlight,
    focusDays,
    handlers: {
      onPointerMove: (e: React.PointerEvent) => {
        if (e.pointerType !== 'touch') point(e);
      },
      onPointerLeave: () => board.current?.leave(),
      onPointerDown: (e: React.PointerEvent) => {
        if (over(e, 'a, button, [data-quiet]')) return;
        point(e);
        setTimeout(() => board.current?.shock(), 90);
      },
      onClick: (e: React.MouseEvent) => {
        const at = !over(e, 'a, button, [data-quiet]') && spot(e);
        const day = at ? (board.current?.dayAt(...at) ?? -1) : -1;
        if (day >= 0) tower.current?.click(day);
      },
    },
  };
}
