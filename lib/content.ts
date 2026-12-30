// Everything the site says about you. Edit this file to change the copy.

export const ME = {
  name: 'Divyesh Mangla',
  lead: ['I build Go backends', 'and the apps on top of them.'],
  about: 'Electronics and computer engineering student at Thapar\u00a0Institute. I’ve also made Minecraft mods for clients.',
  status: 'Open to opportunities',
  place: 'Patiala, India',
  email: 'divyesh.mangla@outlook.com',
  collegeEmail: 'dmangla_be25@thapar.edu',
  linkedin: 'https://www.linkedin.com/in/divyesh-mangla',
  github: 'https://github.com/DivyeshMangla',
  githubLogin: 'DivyeshMangla',
  cvPdf: 'https://github.com/DivyeshMangla/CurriculumVitae/raw/HEAD/Divyesh%20Mangla%20-%20CV.pdf',
};

/** One line for search results and link previews. */
export const INTRO = `${ME.lead.join(' ')} ${ME.about}`;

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

export type Featured = {
  name: string;
  text: string;
  tech: string[];
  /** Colour of the bar: 0 blue, 1 orange, 2 purple, 3 green. */
  colour: number;
  url?: string;
  /** Its best fact, set in large type. Only the first project has room for one. */
  proof?: { value: string; label: string };
};

// The three shown on the page, the first one largest. The résumé lists all six.
export const FEATURED: Featured[] = [
  {
    name: 'MLSC Timetable',
    text: 'Turns Thapar’s raw Excel timetables into something you can read.',
    tech: ['Go', 'React'],
    colour: 3,
    url: 'https://github.com/DivyeshMangla/tiet-timetable',
    proof: { value: '10,000+', label: 'concurrent users at\u00a0peak' },
  },
  {
    name: 'Speech Therapy App',
    text: 'Helps voice therapy patients practise at home, even offline. Built with doctors.',
    tech: ['Flutter', 'Dart', 'Node.js'],
    colour: 0,
  },
  {
    name: 'OnlyMarketing',
    text: 'A full CRM for the marketing teams behind college fests and societies.',
    tech: ['TypeScript', 'React'],
    colour: 1,
    url: 'https://github.com/DivyeshMangla/OnlyMarketing',
  },
];

// The skills section. The processor has four quarters, so keep exactly four groups, each with its own colour.
export const BUILDS = [
  { name: 'Backend & systems', colour: 3, skills: ['Go', 'C'], proof: ['MLSC Timetable', 'Recovery engine', 'Vault'] },
  { name: 'Web', colour: 1, skills: ['TypeScript', 'React'], proof: ['OnlyMarketing', 'Hackathon'] },
  { name: 'Apps', colour: 0, skills: ['Flutter', 'Dart', 'Node.js'], proof: ['Speech Therapy App'] },
  { name: 'Minecraft mods', colour: 2, skills: ['NeoForge'], proof: ['Freelance work, 2025'] },
];

/** What each piece of work was built with, and where its name leads. */
export const PROOF: Record<string, { skills: string[]; href: string }> = {
  'MLSC Timetable': { skills: ['Go', 'React'], href: '#projects' },
  'Recovery engine': { skills: ['Go'], href: 'https://github.com/DivyeshMangla/distributed-recovery-engine' },
  Vault: { skills: ['C'], href: 'https://github.com/DivyeshMangla/Vault' },
  OnlyMarketing: { skills: ['TypeScript', 'React'], href: '#projects' },
  Hackathon: { skills: ['TypeScript'], href: 'https://github.com/DivyeshMangla/Hackathon' },
  'Speech Therapy App': { skills: ['Flutter', 'Dart', 'Node.js'], href: '#projects' },
  'Freelance work, 2025': { skills: ['NeoForge'], href: '#work' },
};

export const ALSO = ['Python, Java, JavaScript, SQL, HTML/CSS, Tauri', 'Git, GitHub, Docker, Linux, VS Code'];

// The résumé's plain list of skills.
export const SKILLS = [
  { name: 'Languages', items: ['Go', 'Python', 'Java', 'JavaScript', 'TypeScript', 'C', 'Dart', 'SQL', 'HTML/CSS'] },
  { name: 'Frameworks', items: ['React', 'Flutter', 'Node.js', 'Tauri', 'NeoForge'] },
  { name: 'Tools', items: ['Git', 'GitHub', 'Docker', 'Linux', 'VS Code'] },
];

export type Job = {
  title: string;
  detail?: string;
  when: string;
  /** The résumé shows these in full. */
  points?: string[];
  /** The page shows this short version: one bright line, then the rest in grey. */
  short: { title?: string; lead?: string; rest?: string };
};

export type Group = {
  name: string;
  /** Shown on the page instead of the name. */
  label?: string;
  /** Colour of the bar: 0 blue, 1 orange, 2 purple, 3 green. */
  colour: number;
  /** The jobs lead up to the newest one, so the bar fades towards the oldest. */
  climb?: boolean;
  jobs: Job[];
};

export const WORK: Group[] = [
  {
    name: 'Work experience',
    label: 'Freelance',
    colour: 0,
    jobs: [
      {
        title: 'Minecraft Mod Developer',
        detail: 'Freelance',
        when: '2025',
        short: {
          lead: 'Built custom NeoForge 1.21.1 mods for clients, with real-time visual effects.',
          rest: 'Custom render pipelines, procedural animation and multi-pass glow, tied to the game logic on the server through Minecraft’s networking and event systems.',
        },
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
    colour: 1,
    climb: true,
    jobs: [
      {
        title: 'Documentation & Technical Coordinator',
        when: 'Nov 2026 to present',
        short: {
          lead: 'Secure university approval for events and handle technical setup.',
          rest: 'Maintain event proposals, official correspondence and post-event reports, and coordinate across teams on ongoing initiatives.',
        },
        points: [
          'Secure event permissions and approvals by working directly with university administration offices.',
          'Maintain chapter documentation, including event proposals, official correspondence and post-event reports.',
          'Handle technical setup and support for chapter events and coordinate across teams on ongoing initiatives.',
        ],
      },
      {
        title: 'Core Member',
        when: 'May 2026 to Nov 2026',
        short: {
          lead: 'Oversaw the chapter’s technical and operational decisions.',
          rest: 'Took on expanded responsibilities in chapter leadership.',
        },
        points: ['Took on expanded responsibilities in chapter leadership, overseeing technical and operational decisions.'],
      },
      {
        title: 'Executive Member',
        when: 'Sep 2025 to May 2026',
        short: {
          lead: 'Helped organize a 24-hour inter-\u2060college hackathon.',
          rest: 'Coordinated logistics across teams, managed participants and on-ground operations at large technical events, and worked across the tech and marketing departments.',
        },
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
    colour: 3,
    jobs: [
      {
        title: 'Thapar Institute of Engineering & Technology, Patiala',
        detail: 'B.Tech in Electronics & Computer Engineering',
        when: 'Aug 2025 to May 2029',
        short: { title: 'Thapar Institute of Engineering & Technology', lead: 'B.Tech in Electronics & Computer Engineering', rest: 'Patiala' },
      },
      { title: 'Presidium Indirapuram', detail: '12th grade', when: '2025', short: { rest: '12th grade' } },
      { title: 'Presidium Indirapuram', detail: '10th grade', when: '2023', short: { rest: '10th grade' } },
    ],
  },
];
