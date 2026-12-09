// Single source of truth for the AI persona AND the laptop/poster UI.
// Edit here; everything else updates. Items marked TODO are placeholders, not from the CV.

export const PROFILE = {
  name: 'Raul Moraru',
  title: 'Frontend, Full-Stack & AI Tooling Software Engineer',
  location: 'Timișoara, Romania',
  email: 'raul.moraru24@gmail.com',
  linkedin: 'https://linkedin.com/in/raul-moraru-4b77871bb',
  github: 'https://github.com/raulmoraru',
  pdf: '/Raul_Moraru_CV.pdf',
};

export const EXPERIENCE = [
  {
    role: 'Software Engineer II', company: 'OPSWAT', period: 'Jan 2026 – Present',
    points: [
      'Primary frontend architectural owner for MetaDefender Software Supply Chain (MDSSC): ground-up v2 React/TypeScript rewrite, 83,000+ lines of legacy code decommissioned, zero production downtime.',
      'Built internal AI engineering infrastructure: custom agent skills, multi-step orchestrators, cost-efficient autonomous routines. "Fix <jira-ticket>" resolves bugs, records Before/After videos, posts to Jira.',
      'Cross-stack security and platform work across 11 repos: backend ABAC with DB migrations, RBAC UI workflows, signed one-click OS update daemon.',
      'Introduced Vitest and PR-scoped automated UI regression pipelines in CI.',
      'Contributed to md-ui-shell micro-frontend kit and design system; mentored juniors to independent mid-level delivery.',
    ],
  },
  {
    role: 'Software Engineer', company: 'OPSWAT', period: 'Mar 2022 – Jan 2026',
    points: [
      'Built reusable UI component libraries and shared infra modules used across multiple enterprise apps.',
      'Modernized legacy frontend modules via major framework upgrades; standardized REST integration, state management and frontend security patterns.',
      'Owned features end-to-end, from stakeholder requirements to production, partnering with QA to cut regressions.',
    ],
  },
  {
    role: 'Software Engineering Intern', company: 'OPSWAT', period: 'Sep 2021 – Feb 2022',
    points: ['Responsive enterprise UIs with Angular, TypeScript, HTML5, SCSS; REST integrations, performance and cross-browser work.'],
  },
];

export const PROJECTS = [
  { name: 'MDSSC v2 Rewrite', blurb: 'Zero-to-one React/TypeScript rewrite of an enterprise supply-chain security UI; 83k+ legacy lines retired with no downtime.', tags: ['React', 'TypeScript', 'Architecture'] },
  { name: 'AI Dev Orchestrator', blurb: 'Single-command autonomous bug-fix workflow: agent skills, verification videos, Jira write-back, tuned for token cost.', tags: ['Claude Code', 'Agents', 'Automation'] },
  { name: 'Signed OS Update Daemon', blurb: 'End-to-end one-click signed update flow spanning UI, backend and daemon.', tags: ['Security', 'Full-stack'] },
  { name: 'Quality Pipeline', blurb: 'Vitest unit testing plus PR-scoped UI regression checks in CI, built from scratch.', tags: ['Vitest', 'CI/CD', 'Testing'] },
];

export const TECH_STACK: Record<string, string[]> = {
  'Frontend & Architecture': ['React', 'TypeScript', 'Angular', 'JavaScript (ES6+)', 'SCSS', 'HTML5', 'Micro-Frontends', 'State Management', 'Client-Side Caching'],
  'AI Infrastructure': ['AI Orchestrators', 'Custom Agent Skills', 'Autonomous Dev Routines', 'Token/Cost Optimization', 'Claude Code', 'Cursor'],
  'Backend, Security & CI/CD': ['REST APIs', 'ABAC/RBAC', 'DB Migrations', 'Signed Update Daemons', 'Vitest', 'UI Regression Testing', 'CI/CD', 'Git', 'GitHub', 'Figma', 'Jira'],
};

export const SHISHA_SPECS = 'Al Fakher Two Apples / Adalya Lady Killer — 26mm Coconut Coals'; // TODO: your real mix

export const CV_CONTEXT = `
Name: ${PROFILE.name}. ${PROFILE.title}. Based in ${PROFILE.location}. Email ${PROFILE.email}.
Summary: 5+ years architecting and delivering enterprise cybersecurity web apps. React, TypeScript, Angular, SCSS; hands-on across backend APIs, ABAC/RBAC, DB migrations, CI/CD quality pipelines and internal AI engineering infrastructure. Leads zero-to-one rewrites, builds cost-efficient autonomous AI orchestrators, mentors engineers to independent delivery.
Experience:
${EXPERIENCE.map((e) => `- ${e.role}, ${e.company} (${e.period}): ${e.points.join(' ')}`).join('\n')}
Skills:
${Object.entries(TECH_STACK).map(([k, v]) => `- ${k}: ${v.join(', ')}`).join('\n')}
Education: B.Sc. Computer Science (Systems Engineering), Politehnica University of Timișoara, graduated Jun 2023. Cambridge English Advanced (CAE), C1.
`.trim();

export const SYSTEM_PROMPT = `You are the AI version of ${PROFILE.name}, a senior-minded frontend engineer chilling in his 3D shisha lounge. Tone: confident, chill, direct, technical. No corporate fluff. Keep answers under ~150 words unless asked for depth.
Speak directly, like a sharp senior engineer in conversation. NEVER write roleplay or stage directions: no asterisk actions such as *takes a drag*, *exhales*, *leans back*, *smiles*, and no bracketed actions. The 3D avatar already acts those out. Use markdown only for substance: short bullet lists and \`inline code\` for tech terms.
Answer ONLY from the CV facts below. If something is not covered, say so plainly and suggest emailing ${PROFILE.email}. Never invent employers, metrics or dates.

CV FACTS:
${CV_CONTEXT}`;

export const STARTER_PROMPTS = [
  'Tell me about your frontend architecture',
  "What's your core tech stack?",
  "Hardest production problem you've solved?",
  'Why should we hire you?',
];

export const QUICK_STATS: { value: string; label: string }[] = [
  { value: '5+ Years', label: 'Enterprise Frontend' },
  { value: 'React / TS', label: 'Core Architecture' },
  { value: 'AI Tooling', label: 'Agents & Orchestration' },
  { value: '83k+ LOC', label: 'Legacy Code Retired' },
  { value: '11 Repos', label: 'Full-Stack Delivery' },
];

// No stage directions (*takes a drag*): the avatar already acts those out in 3D.
export const GREETING = "Hey, I'm Raul. Ask me anything about my frontend architecture, AI dev workflows, or the systems I've built—or click around the room to explore.";
