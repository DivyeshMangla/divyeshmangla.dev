import { Fragment } from 'react';
import { ME, PROJECTS, SKILLS, WORK } from '@/lib/content';
import s from './Portfolio.module.css';

export default function Resume() {
  return (
    <main className={s.resume}>
      <div>
        <div className={s.resumeHead}>
          <h1>{ME.name}</h1>
          <a className={s.primary} href={ME.cvPdf}>
            Download PDF
          </a>
        </div>
        <p className={s.resumeLinks}>
          <a href={`mailto:${ME.email}`}>{ME.email}</a>
          <a href={ME.linkedin}>LinkedIn</a>
          <a href={ME.github}>GitHub</a>
        </p>

        {WORK.map((group) => (
          <Fragment key={group.name}>
            <h2>{group.name}</h2>
            {group.jobs.map((job) => (
              <section key={job.title + job.when}>
                <strong>{job.title}</strong>
                {job.detail && `, ${job.detail}`}
                <p className={s.muted}>{job.when}</p>
                {job.points && (
                  <ul className={s.list}>
                    {job.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </Fragment>
        ))}

        <h2>Projects</h2>
        {PROJECTS.map((p) => (
          <section key={p.name}>
            <strong>{p.name}</strong>, {p.lang}
            <p className={s.soft}>{p.text}</p>
          </section>
        ))}

        <h2>Skills</h2>
        {SKILLS.map((group) => (
          <section key={group.name}>
            <strong>{group.name}</strong>
            <p className={s.soft}>{group.items.join(', ')}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
