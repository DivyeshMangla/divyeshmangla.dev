'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ME } from '@/lib/content';
import { ChevronIcon } from './Icons';
import s from './Portfolio.module.css';

const SECTIONS = [
  ['skills', 'Skills'],
  ['projects', 'Projects'],
  ['work', 'Work'],
  ['github', 'GitHub'],
  ['contact', 'Contact'],
];

type Props = {
  /** The section on screen: 0 is the start, then the sections in order. */
  current: number;
  resume: boolean;
  onResume: () => void;
};

export default function Nav({ current, resume, onResume }: Props) {
  const [open, setOpen] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const here = SECTIONS[current - 1]?.[1];

  // one gold line slides to the name of the section you are in
  const place = useCallback(() => {
    if (!mark.current) return;
    const link = list.current?.querySelector<HTMLElement>('[aria-current]');
    mark.current.style.opacity = link ? '1' : '0';
    if (link) mark.current.style.transform = `translateX(${link.offsetLeft}px) scaleX(${link.offsetWidth / 100})`;
  }, []);

  useEffect(place, [place, current, resume]);
  useEffect(() => {
    document.fonts.ready.then(place);
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [place]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className={s.header}>
      <div className={s.bar} data-open={open}>
        <a className={s.brand} href="#top" onClick={() => setOpen(false)}>
          {ME.name}
        </a>
        <nav
          className={s.nav}
          aria-label="Main"
          onBlur={(e) => {
            if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
          }}
        >
          {!resume && (
            <>
              <button
                ref={toggle}
                type="button"
                className={s.where}
                aria-expanded={open}
                aria-controls="sections"
                aria-label={here ? `Menu, you are at ${here}` : 'Menu'}
                onClick={() => setOpen(!open)}
              >
                {here ?? 'Menu'}
                <ChevronIcon />
              </button>
              <div ref={list} id="sections" className={s.sections} onClick={() => setOpen(false)}>
                {SECTIONS.map(([id, name]) => (
                  <a key={id} href={`#${id}`} aria-current={name === here ? 'true' : undefined}>
                    {name}
                  </a>
                ))}
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onResume();
            }}
          >
            {resume ? 'Back to the board' : 'Résumé'}
          </button>
          {!resume && <i ref={mark} className={s.mark} />}
        </nav>
        <div className={s.scrim} onClick={() => setOpen(false)} />
      </div>
    </header>
  );
}
