import { FEATURED, LOGOS, ME, WORK } from '@/lib/content';
import { DownIcon, GitHubIcon, LinkedInIcon, MailIcon, PaperIcon } from './Icons';
import s from './Portfolio.module.css';

type ResumeProps = { onResume: () => void };

const bar = (colour: number) => ({ '--c': `var(--q${colour})` }) as React.CSSProperties;

export const GitHubLink = ({ href = ME.github, label }: { href?: string; label?: string }) => (
  <a className={s.link} href={href} aria-label={label}>
    <GitHubIcon />
    <span>GitHub</span>
  </a>
);

export const LinkedInLink = () => (
  <a className={s.link} href={ME.linkedin}>
    <LinkedInIcon />
    <span>LinkedIn</span>
  </a>
);

export const Logo = ({ name, size = 20 }: { name: string; size?: number }) =>
  LOGOS[name] ? <img src={`/logos/${LOGOS[name]}.svg`} alt="" width={size} height={size} loading="lazy" /> : null;

export function Hero({ onResume }: ResumeProps) {
  return (
    <section id="top" data-ch={0} className={s.hero}>
      <h1>{ME.name}</h1>
      <p className={s.lead}>
        {ME.lead.map((line) => (
          <span key={line}>{line} </span>
        ))}
      </p>
      <p className={s.about}>{ME.about}</p>
      <div className={s.foot}>
        <a className={`${s.link} ${s.go}`} href="#projects">
          See my projects
          <DownIcon />
        </a>
        <button type="button" className={`${s.link} ${s.paper}`} onClick={onResume}>
          <PaperIcon />
          Résumé
        </button>
        <div className={s.elsewhere}>
          <GitHubLink />
          <LinkedInLink />
          <a className={s.link} href={`mailto:${ME.email}`}>
            <MailIcon />
            <span>Email</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function Projects() {
  return (
    <section id="projects" data-ch={2} className={s.stop}>
      <div className={s.pinned}>
        <div className={s.head}>
          <h2>Projects</h2>
          <a className={`${s.link} ${s.underlined}`} href={`${ME.github}?tab=repositories`}>
            More on GitHub
          </a>
        </div>
        <div className={s.projects}>
          {FEATURED.map((project) => (
            <article key={project.name} data-first={!!project.proof} style={bar(project.colour)}>
              <h3>{project.name}</h3>
              {project.url && <GitHubLink href={project.url} label={`${project.name} on GitHub`} />}
              {project.proof && (
                <p className={s.proof}>
                  <strong>{project.proof.value}</strong> <span>{project.proof.label}</span>
                </p>
              )}
              <p>{project.text}</p>
              <ul>
                {project.tech.map((name) => (
                  <li key={name}>
                    <Logo name={name} />
                    {name}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Work({ onResume }: ResumeProps) {
  return (
    <section id="work" data-ch={3} className={s.work}>
      <div className={s.head}>
        <h2>Work</h2>
        <button type="button" className={s.link} onClick={onResume}>
          <PaperIcon />
          Full résumé
        </button>
      </div>
      {WORK.map((group) => (
        <div key={group.name} className={s.group} data-climb={group.climb} style={bar(group.colour)}>
          <h3>{group.label ?? group.name}</h3>
          {group.jobs.map((job, i) => (
            <article key={job.title + job.when} data-again={job.title === group.jobs[i - 1]?.title} data-plain={!job.short.lead}>
              <h4>{job.short.title ?? job.title}</h4>
              <span className={s.when} data-now={job.when.endsWith('present')}>
                {job.when}
              </span>
              <p>
                {job.short.lead && <b>{job.short.lead}</b>} {job.short.rest}
              </p>
            </article>
          ))}
        </div>
      ))}
    </section>
  );
}
