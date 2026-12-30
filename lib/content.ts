// Everything the site says about you. Edit this file to change the copy.

export const ME = {
  name: 'Divyesh Mangla',
  intro: 'Electronics and computer engineering student at Thapar Institute. I build Go backends, the apps on top of them, and the odd Minecraft mod.',
  status: 'Open to opportunities',
  place: 'Patiala, India',
  email: 'divyesh.mangla@outlook.com',
  collegeEmail: 'dmangla_be25@thapar.edu',
  linkedin: 'https://www.linkedin.com/in/divyesh-mangla',
  github: 'https://github.com/DivyeshMangla',
  githubLogin: 'DivyeshMangla',
  cvPdf: 'https://github.com/DivyeshMangla/CurriculumVitae/raw/HEAD/Divyesh%20Mangla%20-%20CV.pdf',
};

export type Project = {
  name: string;
  /** Printed on the chip lid. */
  lang: string;
  text: string;
  url?: string;
};

// The board has six chips, so keep exactly six projects here.
export const PROJECTS: Project[] = [
  {
    name: 'MLSC Timetable',
    lang: 'Go, React',
    url: 'https://github.com/DivyeshMangla/tiet-timetable',
    text: 'Turns the raw Excel timetables Thapar publishes into something you can actually read.',
  },
  {
    name: 'Speech Therapy App',
    lang: 'Flutter, Dart',
    text: 'An offline-first app that helps voice therapy patients practise at home. Built with doctors.',
  },
  {
    name: 'Recovery engine',
    lang: 'Go',
    url: 'https://github.com/DivyeshMangla/distributed-recovery-engine',
    text: 'A distributed system that notices when parts of it fail and recovers without a human.',
  },
  {
    name: 'Vault',
    lang: 'C',
    url: 'https://github.com/DivyeshMangla/Vault',
    text: 'A minimal, offline password manager. One encrypted file, and nothing ever leaves your machine.',
  },
  {
    name: 'Hackathon',
    lang: 'TypeScript',
    url: 'https://github.com/DivyeshMangla/Hackathon',
    text: 'A platform for running a hackathon from the first sign-up to the final score.',
  },
  {
    name: 'OnlyMarketing',
    lang: 'TypeScript',
    url: 'https://github.com/DivyeshMangla/OnlyMarketing',
    text: 'A full CRM for the marketing teams behind college fests and societies.',
  },
];

// Logo files in public/logos. Anything missing here is shown as plain text.
export const LOGOS: Record<string, string> = {
  Go: 'go',
  Python: 'python',
  Java: 'java',
  JavaScript: 'javascript',
  TypeScript: 'typescript',
  C: 'c',
  Dart: 'dart',
  'HTML/CSS': 'html5',
  React: 'react',
  Flutter: 'flutter',
  'Node.js': 'nodejs',
  Tauri: 'tauri',
  Git: 'git',
  GitHub: 'github',
  Docker: 'docker',
  Linux: 'linux',
  'VS Code': 'vscode',
};

// The three shown on the page. The résumé lists all six.
export const FEATURED = [
  {
    name: 'Speech Therapy App',
    text: 'Helps voice therapy patients practise at home, even offline. Built with doctors.',
    tech: ['Flutter', 'Dart', 'Node.js'],
  },
  {
    name: 'OnlyMarketing',
    text: 'A full CRM for the marketing teams behind college fests and societies.',
    tech: ['TypeScript', 'React'],
    url: 'https://github.com/DivyeshMangla/OnlyMarketing',
  },
  {
    name: 'MLSC Timetable',
    text: 'Turns Thapar’s raw Excel timetables into something you can read. 10,000+ concurrent users at peak.',
    tech: ['Go', 'React'],
    url: 'https://github.com/DivyeshMangla/tiet-timetable',
  },
];

// The processor has four quarters, so keep exactly four groups here.
export const SKILLS = [
  { name: 'Languages', items: ['Go', 'Python', 'Java', 'JavaScript', 'TypeScript', 'C', 'Dart', 'SQL', 'HTML/CSS'] },
  { name: 'Frameworks', items: ['React', 'Flutter', 'Node.js', 'Tauri', 'NeoForge'] },
  { name: 'Tools', items: ['Git', 'GitHub', 'Docker', 'Linux', 'VS Code'] },
];

export type Job = { title: string; detail?: string; when: string; points?: string[] };

export const WORK: { name: string; jobs: Job[] }[] = [
  {
    name: 'Work experience',
    jobs: [
      {
        title: 'Minecraft Mod Developer',
        detail: 'Freelance',
        when: '2025',
        points: [
          'Developed custom NeoForge 1.21.1 mods for clients, implementing client-side visual effects systems with custom render pipelines, additive blending, and billboard quad geometry.',
          'Built procedural animation systems featuring multi-frequency sine wave paths and multi-pass glow rendering for real-time in-game effects.',
          'Integrated server-side game logic with client rendering via Minecraft’s networking and event systems.',
        ],
      },
    ],
  },
  {
    name: 'Microsoft Learn Student Chapter (MLSC)',
    jobs: [
      {
        title: 'Documentation & Technical Coordinator',
        when: 'Nov 2026 to present',
        points: [
          'Secure event permissions and approvals by working directly with university administration offices.',
          'Maintain chapter documentation, including event proposals, official correspondence and post-event reports.',
          'Handle technical setup and support for chapter events and coordinate across teams on ongoing initiatives.',
        ],
      },
      {
        title: 'Core Member',
        when: 'May 2026 to Nov 2026',
        points: ['Took on expanded responsibilities in chapter leadership, overseeing technical and operational decisions.'],
      },
      {
        title: 'Executive Member',
        when: 'Sep 2025 to May 2026',
        points: [
          'Contributed to organizing a 24-hour inter-college hackathon, coordinating logistics across multiple teams.',
          'Managed participant coordination and on-ground operations to ensure smooth execution of large-scale technical events.',
          'Worked across tech and marketing departments, supporting event planning and day-of execution.',
        ],
      },
    ],
  },
  {
    name: 'Education',
    jobs: [
      {
        title: 'Thapar Institute of Engineering & Technology, Patiala',
        detail: 'B.Tech in Electronics & Computer Engineering',
        when: 'Aug 2025 to May 2029',
      },
      { title: 'Presidium Indirapuram', detail: '12th grade', when: '2025' },
      { title: 'Presidium Indirapuram', detail: '10th grade', when: '2023' },
    ],
  },
];
