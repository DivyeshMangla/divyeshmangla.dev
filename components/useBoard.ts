'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Board, Frame } from '@/lib/board/board';
import { PROJECTS } from '@/lib/content';
import type { Day } from '@/lib/github';
import { contributions, longDate } from '@/lib/stats';

export type BoardRefs = {
  canvas: RefObject<HTMLCanvasElement | null>;
  shades: RefObject<HTMLDivElement | null>;
  tip: RefObject<HTMLDivElement | null>;
  main: RefObject<HTMLElement | null>;
};

type Options = { days: Day[]; active: boolean };

/** The camera stop behind each section: start, skills, projects, work, GitHub, contact. */
const STOPS = [0, 1, 8, 9, 10, 12];

/** How strongly each section darkens the board: [from the left, all over, up from the bottom]. */
const SHADES = [
  [1, 0, 0],
  [1, 0, 0],
  [0, 0.45, 0],
  [0, 0.7, 0],
  [0, 0, 1],
  [0, 0.45, 0],
];

/** Mounts the 3D board, ties the camera to scrolling, and keeps labels pinned to parts of the board. */
export function useBoard({ days, active }: Options) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shades = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);

  const board = useRef<Board | null>(null);
  const [ready, setReady] = useState(false);

  // Every section carries data-ch, the number of its camera stop. Tall sections hold the camera while pinned.
  const measure = useCallback((jump = false) => {
    if (!main.current) return;
    const middle = window.innerHeight / 2;
    let at = 0;
    let previous: { ch: number; end: number } | null = null;
    for (const el of main.current.querySelectorAll<HTMLElement>('[data-ch]')) {
      const r = el.getBoundingClientRect();
      const ch = Number(el.dataset.ch);
      const centre = r.top + r.height / 2;
      const hold = r.height > window.innerHeight * 1.05 ? ((r.height - window.innerHeight) / 2) * 0.8 : 0;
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

    const onFrame = ({ ch, out, hover }: Frame) => {
      const width = window.innerWidth;

      if (tip.current) {
        const day = hover >= 0 ? days[hover] : undefined;
        tip.current.style.opacity = day ? '1' : '0';
        if (day && out.day) {
          tip.current.textContent = `${contributions(day.count)}, ${longDate(day.date)}`;
          tip.current.style.transform = `translate(${Math.min(out.day.x, width - 330)}px, ${Math.max(100, out.day.y - 52)}px)`;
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
      const [{ mount }] = await Promise.all([
        import('@/lib/board/board'),
        // the chip lids are printed with the site's typeface, so wait for it, but not for long
        Promise.race([
          Promise.all([document.fonts.load('600 20px "Chakra Petch"', 'DM'), document.fonts.load('700 20px "Chakra Petch"', 'DM')]),
          new Promise((done) => setTimeout(done, 2500)),
        ]).catch(() => undefined),
      ]);
      if (cancelled || !canvas.current) return;
      try {
        board.current = mount({
          canvas: canvas.current,
          days,
          projects: PROJECTS,
          mobile: window.innerWidth < 760,
          reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          light: false,
          stops: STOPS,
          onFrame,
        });
      } catch (error) {
        console.warn('3D is not available here, showing the still picture instead:', error);
        return;
      }
      measure(true);
      setReady(true);
    })();

    return () => {
      cancelled = true;
      board.current?.dispose();
      board.current = null;
      setReady(false);
    };
  }, [active, days, measure]);

  const point = (e: { clientX: number; clientY: number }) => {
    const r = canvas.current?.getBoundingClientRect();
    if (r) board.current?.pointer(e.clientX - r.left, e.clientY - r.top);
  };

  return {
    refs: { canvas, shades, tip, main } satisfies BoardRefs,
    ready,
    highlight: (i: number) => board.current?.highlight(i),
    handlers: {
      onPointerMove: (e: React.PointerEvent) => {
        if (e.pointerType !== 'touch') point(e);
      },
      onPointerLeave: () => board.current?.leave(),
      onPointerDown: (e: React.PointerEvent) => {
        if ((e.target as Element).closest('a, button, input, textarea, label')) return;
        point(e);
        setTimeout(() => board.current?.shock(), 90);
      },
    },
  };
}
