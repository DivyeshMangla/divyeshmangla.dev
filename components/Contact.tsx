'use client';

import { useEffect, useRef, useState } from 'react';
import { ME } from '@/lib/content';
import { CopyIcon, TickIcon } from './Icons';
import { GitHubLink, LinkedInLink } from './Sections';
import s from './Portfolio.module.css';

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // older browsers, and pages that are not on https
    const box = Object.assign(document.createElement('textarea'), { value: text });
    box.style.cssText = 'position:fixed;opacity:0';
    document.body.append(box);
    box.select();
    const done = document.execCommand('copy');
    box.remove();
    return done;
  }
}

export default function Contact() {
  const [copied, setCopied] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // every click leaves the visitor holding the address, even if no mail app opens
  const take = (email: string) => async (e: React.MouseEvent<HTMLElement>) => {
    const row = e.currentTarget;
    if (!(e.target as Element).closest('a, button')) return;
    if (!(await copy(email))) {
      const link = row.querySelector('a');
      if (link) getSelection()?.selectAllChildren(link);
      return;
    }
    setCopied(email);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(''), 2500);
  };

  return (
    <section id="contact" data-ch={5} className={s.contact}>
      <h2>Let’s connect</h2>
      <p className={s.status}>
        <strong>{ME.status}.</strong> {ME.place}.
      </p>

      <div className={s.mail} data-done={copied === ME.email} onClick={take(ME.email)}>
        <a className={s.address} href={`mailto:${ME.email}`}>
          {ME.email}
        </a>
        <button type="button" className={s.copy} aria-label={`Copy ${ME.email}`}>
          {copied === ME.email ? <TickIcon /> : <CopyIcon />}
          {copied === ME.email ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className={s.college} data-done={copied === ME.collegeEmail} onClick={take(ME.collegeEmail)}>
        <span>At Thapar?</span>
        <a href={`mailto:${ME.collegeEmail}`}>{ME.collegeEmail}</a>
        <button type="button" className={s.copy} aria-label={`Copy ${ME.collegeEmail}`}>
          {copied === ME.collegeEmail ? <TickIcon /> : <CopyIcon />}
        </button>
      </div>

      <div className={s.links}>
        <LinkedInLink />
        <GitHubLink />
      </div>
      <p className={s.sr} role="status">
        {copied && `${copied} copied`}
      </p>
    </section>
  );
}
