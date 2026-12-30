const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const box = { width: 20, height: 20, 'aria-hidden': true } as const;

export const PaperIcon = () => (
  <svg {...box} {...line} viewBox="0 0 24 24">
    <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v6h6M8 13h8M8 17h6" />
  </svg>
);

export const MailIcon = () => (
  <svg {...box} {...line} viewBox="0 0 24 24">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-10 7L2 7" />
  </svg>
);

export const LinkedInIcon = () => (
  <svg {...box} fill="currentColor" viewBox="0 0 24 24">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6Z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

export const GitHubIcon = () => (
  <svg {...box} fill="currentColor" viewBox="0 0 16 16">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
  </svg>
);

export const DownIcon = () => (
  <svg {...box} {...line} width={22} height={22} strokeWidth={2.2} viewBox="0 0 24 24">
    <path d="M12 4v15m-7-7 7 7 7-7" />
  </svg>
);

export const ChevronIcon = () => (
  <svg {...box} {...line} width={14} height={14} strokeWidth={2.6} viewBox="0 0 24 24">
    <path d="m5 9 7 7 7-7" />
  </svg>
);

export const CopyIcon = () => (
  <svg {...box} {...line} viewBox="0 0 24 24">
    <rect x="8" y="8" width="13" height="13" rx="2" />
    <path d="M4 16a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1" />
  </svg>
);

export const TickIcon = () => (
  <svg {...box} {...line} strokeWidth={2.4} viewBox="0 0 24 24">
    <path d="m4 12.5 5 5L20 6.5" />
  </svg>
);
