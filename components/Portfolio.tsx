'use client';

import { useCallback, useState } from 'react';
import narrow from '@/lib/board/still-narrow.webp';
import wide from '@/lib/board/still-wide.webp';
import type { GitHubData } from '@/lib/github';
import { glideTo } from '@/lib/glide';
import Contact from './Contact';
import GitHub from './GitHub';
import Nav from './Nav';
import Resume from './Resume';
import { Hero, Projects, Work } from './Sections';
import Skills from './Skills';
import { useBoard } from './useBoard';
import s from './Portfolio.module.css';

/** Shown until the 3D board is ready, and instead of it where 3D is not available. */
const Still = () => (
  <picture>
    <source media="(max-width: 900px)" srcSet={narrow.src} width={narrow.width} height={narrow.height} />
    <img
      className={s.still}
      src={wide.src}
      width={wide.width}
      height={wide.height}
      alt=""
      fetchPriority="high"
      style={{ '--wide': `url("${wide.blurDataURL}")`, '--narrow': `url("${narrow.blurDataURL}")` } as React.CSSProperties}
    />
  </picture>
);

export default function Portfolio({ github }: { github: GitHubData }) {
  const [resume, setResume] = useState(false);
  const { refs, tower, ready, current, highlight, focusDays, handlers } = useBoard({ days: github.days, active: !resume });

  const showResume = useCallback((on: boolean) => {
    setResume(on);
    window.scrollTo(0, 0);
  }, []);
  const openResume = () => showResume(true);

  // links to a section of this page glide there
  const glide = (e: React.MouseEvent) => {
    const id = (e.target as Element).closest('a')?.getAttribute('href');
    if (!id?.startsWith('#') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (resume) showResume(false);
    else glideTo(id.slice(1));
  };

  return (
    <div
      className={s.root}
      {...handlers}
      onClick={(e) => {
        glide(e);
        handlers.onClick(e);
      }}
    >
      <Nav current={current} resume={resume} onResume={() => showResume(!resume)} />

      {resume ? (
        <Resume />
      ) : (
        <>
          <div className={s.stage}>
            <Still />
            <canvas ref={refs.canvas} className={s.canvas} data-ready={ready} aria-hidden="true" />
            <div className={s.veil} />
            <div ref={refs.shades}>
              <div className={s.shadeStart} />
              <div className={s.shadeSkills} />
              <div className={s.shadeAll} />
              <div className={s.shadeBottom} />
            </div>
            <div className={s.night} />
            <div ref={refs.tip} className={s.tip} aria-hidden="true" />
          </div>

          <main ref={refs.main} className={s.main}>
            <Hero onResume={openResume} />
            <Skills onHighlight={highlight} />
            <Projects />
            <Work onResume={openResume} />
            <GitHub {...github} onFocus={focusDays} tower={tower} />
            <Contact />
          </main>
        </>
      )}
    </div>
  );
}
