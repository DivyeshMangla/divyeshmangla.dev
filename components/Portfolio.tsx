'use client';

import { useState } from 'react';
import { ME } from '@/lib/content';
import type { GitHubData } from '@/lib/github';
import { glideTo } from '@/lib/glide';
import Resume from './Resume';
import { Contact, GitHub, Hero, Projects, Skills, Work } from './Sections';
import { useBoard } from './useBoard';
import s from './Portfolio.module.css';

export default function Portfolio({ github }: { github: GitHubData }) {
  const [resume, setResume] = useState(false);
  const { refs, ready, highlight, handlers } = useBoard({ days: github.days, active: !resume });

  const showResume = (on: boolean) => {
    setResume(on);
    window.scrollTo(0, 0);
  };
  const openResume = () => showResume(true);

  const glide = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (resume) showResume(false);
    else glideTo(e.currentTarget.hash.slice(1));
  };

  return (
    <div className={s.root} {...handlers}>
      <header className={s.header}>
        <div className={s.bar}>
          <a className={s.brand} href="#top" onClick={glide}>
            {ME.name}
          </a>
          <nav className={s.nav} aria-label="Main">
            {!resume && (
              <>
                <a className={s.wide} href="#projects" onClick={glide}>
                  Projects
                </a>
                <a className={s.wide} href="#work" onClick={glide}>
                  Work
                </a>
                <a className={s.wide} href="#contact" onClick={glide}>
                  Contact
                </a>
              </>
            )}
            <button type="button" onClick={() => showResume(!resume)}>
              {resume ? 'Back to the board' : 'Résumé'}
            </button>
          </nav>
        </div>
      </header>

      {resume ? (
        <Resume />
      ) : (
        <>
          <div className={s.stage}>
            <canvas ref={refs.canvas} className={s.canvas} data-ready={ready} aria-hidden="true" />
            <div className={s.veil} />
            <div ref={refs.shades}>
              <div className={s.shadeLeft} />
              <div className={s.shadeAll} />
              <div className={s.shadeBottom} />
            </div>
            <div ref={refs.tip} className={s.tip} role="status" />
          </div>

          <main ref={refs.main} className={s.main}>
            <Hero onResume={openResume} />
            <Skills onHighlight={highlight} />
            <Projects />
            <Work onResume={openResume} />
            <GitHub {...github} />
            <Contact />
          </main>
        </>
      )}
    </div>
  );
}
