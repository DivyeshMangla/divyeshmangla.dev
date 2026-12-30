import { FEATURED, LOGOS, ME, SKILLS, WORK } from '@/lib/content';
import type { GitHubData } from '@/lib/github';
import { contributions, level, longDate, monthLabels, summarise, weekday } from '@/lib/stats';
import { GitHubIcon, LinkedInIcon, MailIcon, PaperIcon } from './Icons';
import s from './Portfolio.module.css';

type ResumeProps = { onResume: () => void };

const ResumeButton = ({ onResume }: ResumeProps) => (
  <button type="button" className={s.link} onClick={onResume}>
    <PaperIcon />
    Résumé
  </button>
);

const GitHubLink = ({ href = ME.github, label }: { href?: string; label?: string }) => (
  <a className={s.link} href={href} aria-label={label}>
    <GitHubIcon />
    GitHub
  </a>
);

const LinkedInLink = () => (
  <a className={s.link} href={ME.linkedin}>
    <LinkedInIcon />
    LinkedIn
  </a>
);

const Tech = ({ items }: { items: string[] }) => (
  <ul className={s.tech}>
    {items.map((item) => (
      <li key={item}>
        {LOGOS[item] && <img src={`/logos/${LOGOS[item]}.svg`} alt="" width={20} height={20} data-logo={LOGOS[item]} />}
        {item}
      </li>
    ))}
  </ul>
);

export function Hero({ onResume }: ResumeProps) {
  return (
    <section id="top" data-ch={0} className={s.hero}>
      <h1>{ME.name}</h1>
      <p>{ME.intro}</p>
      <div className={s.links}>
        <ResumeButton onResume={onResume} />
        <GitHubLink />
        <LinkedInLink />
        <a className={s.link} href={`mailto:${ME.email}`}>
          <MailIcon />
          Email
        </a>
      </div>
    </section>
  );
}

export function Skills({ onHighlight }: { onHighlight: (i: number) => void }) {
  return (
    <section id="skills" data-ch={1} className={s.stop}>
      <div className={s.pinned}>
        <h2>Skills</h2>
        <div className={s.skills}>
          {SKILLS.map((group, i) => (
            <article
              key={group.name}
              style={{ '--quarter': `var(--q${i})` } as React.CSSProperties}
              onPointerEnter={() => onHighlight(i)}
              onPointerLeave={() => onHighlight(-1)}
            >
              <h3>{group.name}</h3>
              <Tech items={group.items} />
            </article>
          ))}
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
            <article key={project.name}>
              <h3>{project.name}</h3>
              <div>
                <p>{project.text}</p>
                <Tech items={project.tech} />
              </div>
              {project.url && <GitHubLink href={project.url} label={`${project.name} on GitHub`} />}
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
        <ResumeButton onResume={onResume} />
      </div>
      {WORK.map((group) => (
        <div key={group.name} className={s.group}>
          <h3>{group.name}</h3>
          <div>
            {group.jobs.map((job) => (
              <article key={job.title + job.when}>
                <div className={s.job}>
                  <h4>
                    {job.title}
                    {job.detail && <span>, {job.detail}</span>}
                  </h4>
                  <span>{job.when}</span>
                </div>
                {job.points && (
                  <ul>
                    {job.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

export function GitHub({ days, repositories }: GitHubData) {
  const { total, active, busiest, streak } = summarise(days);
  const facts: [number, string][] = [
    [total, 'contributions'],
    [streak, 'days longest streak'],
    [active, `active days, ${Math.round((active / days.length) * 100)}% of the year`],
    [busiest, 'on the busiest day'],
    [repositories, 'public repositories'],
  ];
  return (
    <section id="github" data-ch={4} className={s.stop}>
      <div className={`${s.pinned} ${s.github}`}>
        <div className={s.head}>
          <h2>GitHub</h2>
          <a className={s.link} href={ME.github}>
            <GitHubIcon />
            {ME.githubLogin}
          </a>
        </div>
        <div className={s.year} role="img" aria-label={`${contributions(total)} in the past year`}>
          {monthLabels(days).map(({ name, week }) => (
            <span key={week} style={{ gridColumnStart: week + 1 }}>
              {name}
            </span>
          ))}
          {days.map(({ date, count }, i) => (
            <i
              key={date}
              data-level={level(count)}
              title={`${contributions(count)}, ${longDate(date)}`}
              style={{ gridRowStart: weekday(date) + 2, gridColumnStart: Math.floor((i + weekday(days[0].date)) / 7) + 1 }}
            />
          ))}
        </div>
        <ul className={s.facts}>
          {facts.map(([value, label]) => (
            <li key={label}>
              <strong>{value.toLocaleString('en-US')}</strong> {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section id="contact" data-ch={5} className={s.contact}>
      <h2>Let’s connect</h2>
      <div className={s.emails}>
        {[ME.email, ME.collegeEmail].map((email) => (
          <a key={email} className={`${s.link} ${s.underlined}`} href={`mailto:${email}`}>
            {email}
          </a>
        ))}
      </div>
      <div className={s.links}>
        <LinkedInLink />
        <GitHubLink />
      </div>
      <p>
        {ME.place}. {ME.status}.
      </p>
    </section>
  );
}
