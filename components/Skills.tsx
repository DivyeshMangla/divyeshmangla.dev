'use client';

import { useEffect, useRef, useState } from 'react';
import { ALSO, BUILDS, PROOF } from '@/lib/content';
import { Logo } from './Sections';
import s from './Portfolio.module.css';

type Picked = { kind: 'group' | 'skill' | 'proof'; name: string } | null;

const usedIn = (skill: string) => Object.keys(PROOF).filter((name) => PROOF[name].skills.includes(skill));

/** The skills and the work that belong to what is being pointed at. */
function related(picked: Picked) {
  if (picked?.kind === 'skill') return { skills: [picked.name], proof: usedIn(picked.name) };
  if (picked?.kind === 'proof') return { skills: PROOF[picked.name].skills, proof: [picked.name] };
  return BUILDS.find((group) => group.name === picked?.name) ?? { skills: [], proof: [] };
}

const find = (target: EventTarget): Picked => {
  const el = (target as Element).closest<HTMLElement>('[data-kind]');
  return el && ({ kind: el.dataset.kind, name: el.dataset.name } as Picked);
};

export default function Skills({ onHighlight }: { onHighlight: (quarters: number[]) => void }) {
  const [picked, setPicked] = useState<Picked>(null);
  const touch = useRef(false);
  const list = useRef<HTMLDivElement>(null);
  const { skills, proof } = related(picked);

  const pick = (next: Picked) => {
    if (next?.kind === picked?.kind && next?.name === picked?.name) return;
    setPicked(next);
    const on = related(next).skills;
    onHighlight(BUILDS.filter((group) => group.skills.some((skill) => on.includes(skill))).map((group) => group.colour));
  };

  // on a touch screen a tap picks, and a tap anywhere else lets go
  useEffect(() => {
    if (!picked) return;
    const onDown = (e: PointerEvent) => {
      if (list.current?.contains(e.target as Node)) return;
      setPicked(null);
      onHighlight([]);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [picked, onHighlight]);

  return (
    <section id="skills" data-ch={1} className={s.stop}>
      <div className={`${s.pinned} ${s.skills}`}>
        <h2>Skills</h2>
        <div
          ref={list}
          className={s.builds}
          data-picking={!!picked}
          onPointerDownCapture={(e) => {
            touch.current = e.pointerType === 'touch';
          }}
          onPointerOver={(e) => e.pointerType !== 'touch' && pick(find(e.target))}
          onPointerLeave={(e) => e.pointerType !== 'touch' && pick(null)}
          onFocus={(e) => !touch.current && pick(find(e.target))}
          onBlur={() => !touch.current && pick(null)}
          onClick={(e) => {
            if (!touch.current) return;
            const next = find(e.target);
            pick(next?.kind === picked?.kind && next?.name === picked?.name ? null : next);
          }}
        >
          {BUILDS.map((group) => {
            const on = group.skills.some((skill) => skills.includes(skill)) || group.proof.some((name) => proof.includes(name));
            return (
              <article
                key={group.name}
                data-kind="group"
                data-name={group.name}
                data-on={on}
                style={{ '--c': `var(--q${group.colour})` } as React.CSSProperties}
              >
                <h3>{group.name}</h3>
                <div>
                  <ul className={s.used}>
                    {group.skills.map((skill) => (
                      <li key={skill} data-kind="skill" data-name={skill} data-on={skills.includes(skill)}>
                        <Logo name={skill} size={24} />
                        {skill}
                        <span className={s.sr}>, used in {usedIn(skill).join(' and ')}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className={s.proofs}>
                    {group.proof.map((name) => (
                      <li key={name} data-kind="proof" data-name={name} data-on={proof.includes(name)}>
                        <a href={PROOF[name].href}>{name}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
          <div className={s.also}>
            <span>Also</span>
            <div>
              {ALSO.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
