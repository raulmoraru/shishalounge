// Single source of truth for the AI persona, the 3D laptop/poster, the HUD and the 2D CV, in English and Romanian.
// Edit here; everything else updates. Product and stack names (React, OPSWAT, MetaDefender, Claude Code…) stay in English
// in both languages. Items marked TODO are placeholders, not from the CV.
import type { CameraTarget, LaptopTab, Locale } from '@/store/usePortfolioStore';

export type { Locale };
export const LOCALES: Locale[] = ['en', 'ro'];

/** Language-independent facts. */
export const PROFILE = {
  name: 'Raul Moraru',
  email: 'raul.moraru24@gmail.com',
  linkedin: 'https://linkedin.com/in/raul-moraru-4b77871bb',
  github: 'https://github.com/raulmoraru',
  site: 'raulmoraru.com',
  pdf: '/Raul_Moraru_CV.pdf',
};

export interface Experience { role: string; company: string; period: string; points: string[] }
/** focus: where "Inspect in 3D" takes the camera (and, for the laptop, which tab it opens). */
export interface Project { id: string; name: string; blurb: string; tags: string[]; focus: CameraTarget; tab?: LaptopTab }
/** items: the full list (2D CV, laptop); poster: up to 5 short labels that fit a column of the wall board. */
export interface SkillGroup { id: string; title: string; poster: string; items: string[]; posterItems: string[] }
export interface Stat { value: string; label: string }

export interface CVContent {
  title: string;
  location: string;
  /** Two-sentence pitch for the 2D hero. */
  summary: string;
  /** TODO: set to your real availability, or '' to hide the badge. */
  availability: string;
  posterTagline: string;
  posterLine: string;
  experience: Experience[];
  projects: Project[];
  skills: SkillGroup[];
  /** Left HUD card in 3D. */
  quickStats: Stat[];
  /** Impact strip in 2D. */
  metrics: Stat[];
  starterPrompts: string[];
  greeting: string;
  shishaSpecs: string;
}

export const CV: Record<Locale, CVContent> = {
  en: {
    title: 'Software Engineer II · Frontend Architect',
    location: 'Timișoara, Romania',
    summary: 'I architect and ship enterprise cybersecurity web apps in React and TypeScript, from a ground-up rewrite of a production platform to the AI tooling my team uses every day. I own systems end to end, keep them fast, and mentor the people who build them with me.',
    availability: 'Open to conversations', // TODO
    posterTagline: 'Frontend · Full-Stack · AI Tooling',
    posterLine: 'Enterprise cybersecurity web apps · OPSWAT · Timișoara, Romania',
    experience: [
      {
        role: 'Software Engineer II', company: 'OPSWAT', period: 'Jan 2026 – Present',
        points: [
          'Sole frontend owner of MetaDefender Software Supply Chain (MDSSC): led the ground-up architectural rewrite in React/TypeScript, retiring 83,000+ lines of legacy code with zero production downtime. In July 2026 the new app replaced the legacy one entirely.',
          "Integrated the app into OPSWAT's microfrontend shell (md-ui-shell) and shared design system; drove runtime performance optimization and a full UX redesign. Now also building Control Center and Identity screens on the shared platform shell.",
          'Shipped supply-chain security features end to end: CycloneDX / SPDX SBOM export, CVE false-positive marking with VEX import, private Hugging Face model scanning, Nexus and Harbor container scanning, cross-domain transfer, scan comparison and scan-by-URL.',
          'Built internal AI engineering tooling: custom instructions and skills for Cursor and Claude Code, multi-step orchestrators, an automated in-app tutorial generator, and a "Fix <jira-ticket>" routine that resolves the bug, records Before/After videos and posts them to Jira. Set up Claude Code for the team and wrote its shared skills (ticket-to-PR, bug fix with video proof, sprint estimates, release notes to tutorial); 76% of my 2026 commits are co-authored with Claude.',
          'Cross-stack security and platform work across 23 repos: backend ABAC with DB migrations, RBAC UI workflows, a signed one-click OS update daemon; helped move the repos from Bitbucket + TeamCity to GitHub + GitHub Actions; introduced Vitest, parallel test shards and PR-scoped UI regression pipelines in CI.',
          '2026 in numbers: 2,165 commits, 281 merged pull requests, 173 PR reviews and 351 resolved tickets (196 of them bugs).',
          'Mentored a junior developer for 10 months, through to independent mid-level delivery.',
        ],
      },
      {
        role: 'Software Engineer', company: 'OPSWAT', period: 'Mar 2022 – Jan 2026',
        points: [
          'Modernized legacy frontend modules through major framework upgrades and the Angular → React transition; standardized REST integration, state management and frontend security patterns.',
          'Built reusable UI component libraries and shared infrastructure modules used across multiple enterprise apps.',
          'Owned features end to end, from stakeholder requirements to production, partnering with QA to cut regressions.',
        ],
      },
      {
        role: 'Software Engineering Intern', company: 'OPSWAT', period: 'Sep 2021 – Feb 2022',
        points: ['Built responsive enterprise UIs with Angular, TypeScript, HTML5 and SCSS; REST integrations, performance and cross-browser work.'],
      },
    ],
    projects: [
      { id: 'mdssc', name: 'MetaDefender Software Supply Chain', focus: 'laptop', tab: 'Featured Projects', tags: ['React', 'TypeScript', 'Microfrontends', 'Performance'],
        blurb: 'Sole frontend ownership: a ground-up React/TypeScript rewrite, microfrontend integration, runtime performance work and a full UX redesign. 83k+ legacy lines retired with zero downtime, then a year of features: SBOM export, VEX false-positive triage, AI model and container scanning.' },
      { id: 'ai-tooling', name: 'Internal AI Developer Tooling', focus: 'laptop', tab: 'Featured Projects', tags: ['Claude Code', 'Cursor', 'Agents', 'Automation'],
        blurb: 'Custom instructions and skills for Cursor and Claude Code, an automated in-app tutorial generator, and a one-command "Fix <jira-ticket>" orchestrator that ships the fix with Before/After videos, tuned for token cost. Shared team skills take a ticket to a reviewed PR; 76% of my 2026 commits were co-authored with Claude.' },
      { id: '3d-cv', name: 'Interactive 3D Portfolio', focus: 'lounge', tags: ['Next.js', 'React Three Fiber', 'Blender', 'Zustand', 'LLM streaming'],
        blurb: 'This site (raulmoraru.com): a Next.js + React Three Fiber lounge with a code-posed avatar, Blender models, a Zustand state layer and a streaming AI chat that answers from my CV.' },
      { id: 'platform', name: 'Platform Security & Quality Gates', focus: 'poster', tags: ['Security', 'Full-stack', 'Vitest', 'CI/CD'],
        blurb: 'A signed one-click OS update flow spanning UI, backend and daemon; ABAC with DB migrations; Vitest plus PR-scoped UI regression checks in CI, built from scratch; repos and pipelines moved to GitHub Actions.' },
    ],
    skills: [
      { id: 'frontend', title: 'Frontend', poster: 'FRONTEND',
        items: ['React', 'TypeScript', 'Next.js', 'Angular', 'Three.js / R3F', 'Tailwind CSS', 'Zustand', 'Microfrontends', 'SCSS'],
        posterItems: ['React', 'TypeScript', 'Next.js', 'Angular', 'Three.js / R3F'] },
      { id: 'ai', title: 'AI & Developer Tooling', poster: 'AI TOOLING',
        items: ['LLM Streaming APIs', 'Cursor / Claude Code Workflows', 'Prompt & Agent Architecture', 'Agent Skills & Orchestrators', 'Token / Cost Optimization'],
        posterItems: ['Claude Code', 'Cursor', 'Agent Skills', 'LLM Streaming', 'Orchestrators'] },
      { id: 'platform', title: 'Architecture, Performance & CI/CD', poster: 'ARCH & CI/CD',
        items: ['Runtime Optimization', 'Design Systems', 'Git / GitHub Actions', 'REST / GraphQL', 'ABAC / RBAC', 'SBOM (CycloneDX / SPDX)', 'Vitest', 'DB Migrations'],
        posterItems: ['Runtime Perf', 'Design Systems', 'REST / GraphQL', 'ABAC / RBAC', 'CI/CD · Vitest'] },
    ],
    quickStats: [
      { value: '5+ Years', label: 'Enterprise Frontend' },
      { value: '2,165', label: 'Commits in 2026' },
      { value: '281', label: 'PRs merged in 2026' },
      { value: '76%', label: 'Commits co-authored with AI' },
      { value: '83k+ LOC', label: 'Legacy Code Retired' },
    ],
    metrics: [
      { value: '2,165', label: 'Commits shipped in 2026' },
      { value: '281', label: 'PRs merged · 173 reviewed' },
      { value: '351', label: 'Tickets resolved in 2026' },
      { value: '76%', label: 'Commits co-authored with Claude Code' },
    ],
    starterPrompts: [
      'Tell me about your React & microfrontend architecture',
      'What did you ship in 2026?',
      "Hardest production problem you've solved?",
      'Why should we hire you?',
    ],
    // No stage directions (*takes a drag*): the avatar already acts those out in 3D.
    greeting: "Hey, I'm Raul. Ask me anything about my frontend architecture, AI dev workflows, or the systems I've built—or click around the room to explore.",
    shishaSpecs: 'Al Fakher Two Apples / Adalya Lady Killer — 26mm Coconut Coals', // TODO: your real mix
  },
  ro: {
    title: 'Software Engineer II · Arhitect Frontend',
    location: 'Timișoara, România',
    summary: 'Proiectez și livrez aplicații web enterprise de securitate cibernetică în React și TypeScript, de la rescrierea de la zero a unei platforme din producție până la uneltele AI pe care echipa mea le folosește zilnic. Îmi asum sistemele cap-coadă, le țin rapide și îi ghidez pe cei care le construiesc alături de mine.',
    availability: 'Deschis la discuții', // TODO
    posterTagline: 'Frontend · Full-Stack · Unelte AI',
    posterLine: 'Aplicații web enterprise de securitate cibernetică · OPSWAT · Timișoara',
    experience: [
      {
        role: 'Software Engineer II', company: 'OPSWAT', period: 'ian. 2026 – prezent',
        points: [
          'Singurul responsabil de frontend pentru MetaDefender Software Supply Chain (MDSSC): am condus rescrierea arhitecturii de la zero în React/TypeScript, eliminând peste 83.000 de linii de cod legacy fără nicio întrerupere în producție. În iulie 2026 noua aplicație a înlocuit-o complet pe cea veche.',
          'Am integrat aplicația în shell-ul de microfrontends al OPSWAT (md-ui-shell) și în design system-ul comun; am optimizat performanța la runtime și am condus un redesign UX complet. Acum construiesc și ecranele Control Center și Identity în shell-ul comun al platformei.',
          'Am livrat cap-coadă funcționalități de securitate a lanțului de aprovizionare software: export SBOM CycloneDX / SPDX, marcarea CVE-urilor ca false pozitive cu import VEX, scanarea modelelor private de pe Hugging Face, scanarea containerelor din Nexus și Harbor, transfer cross-domain, compararea scanărilor și scanare după URL.',
          'Am construit unelte AI interne pentru ingineri: instrucțiuni și skill-uri custom pentru Cursor și Claude Code, orchestratoare în mai mulți pași, un generator automat de tutoriale în aplicație și o rutină „Fix <jira-ticket>” care rezolvă bug-ul, înregistrează videoclipuri Before/After și le postează în Jira. Am configurat Claude Code pentru echipă și am scris skill-urile comune (de la tichet la PR, fix de bug cu dovadă video, estimări de sprint, tutorial din release notes); 76% dintre commit-urile mele din 2026 sunt co-scrise cu Claude.',
          'Lucru cross-stack pe securitate și platformă în 23 de repo-uri: ABAC în backend cu migrări de baze de date, fluxuri RBAC în UI, un daemon semnat de update al sistemului de operare, cu un singur click; am ajutat la mutarea repo-urilor de pe Bitbucket + TeamCity pe GitHub + GitHub Actions; am introdus Vitest, rularea testelor în paralel și pipeline-uri de regresie UI per PR în CI.',
          '2026 în cifre: 2.165 de commit-uri, 281 de pull request-uri integrate, 173 de review-uri de PR și 351 de tichete rezolvate (196 dintre ele bug-uri).',
          'Am fost mentorul unui developer junior timp de 10 luni, până la livrare independentă la nivel mid.',
        ],
      },
      {
        role: 'Software Engineer', company: 'OPSWAT', period: 'mar. 2022 – ian. 2026',
        points: [
          'Am modernizat module frontend legacy prin upgrade-uri majore de framework și tranziția de la Angular la React; am standardizat integrarea REST, managementul stării și practicile de securitate în frontend.',
          'Am construit biblioteci de componente UI reutilizabile și module de infrastructură comune, folosite în mai multe aplicații enterprise.',
          'Am livrat funcționalități cap-coadă, de la cerințele stakeholderilor până în producție, lucrând cu QA pentru a reduce regresiile.',
        ],
      },
      {
        role: 'Software Engineering Intern', company: 'OPSWAT', period: 'sep. 2021 – feb. 2022',
        points: ['Interfețe enterprise responsive cu Angular, TypeScript, HTML5 și SCSS; integrări REST, optimizări de performanță și compatibilitate cross-browser.'],
      },
    ],
    projects: [
      { id: 'mdssc', name: 'MetaDefender Software Supply Chain', focus: 'laptop', tab: 'Featured Projects', tags: ['React', 'TypeScript', 'Microfrontends', 'Performanță'],
        blurb: 'Responsabil unic de frontend: rescriere de la zero în React/TypeScript, integrare în microfrontends, optimizare de performanță la runtime și redesign UX complet. Peste 83k de linii legacy eliminate, fără downtime, apoi un an de funcționalități: export SBOM, triaj de false pozitive cu VEX, scanare de modele AI și containere.' },
      { id: 'ai-tooling', name: 'Unelte AI interne pentru dezvoltatori', focus: 'laptop', tab: 'Featured Projects', tags: ['Claude Code', 'Cursor', 'Agenți', 'Automatizare'],
        blurb: 'Instrucțiuni și skill-uri custom pentru Cursor și Claude Code, un generator automat de tutoriale în aplicație și un orchestrator „Fix <jira-ticket>” care livrează fix-ul cu videoclipuri Before/After, optimizat pentru costul în tokeni. Skill-urile comune ale echipei duc un tichet până la un PR gata de review; 76% dintre commit-urile mele din 2026 sunt co-scrise cu Claude.' },
      { id: '3d-cv', name: 'Portofoliu 3D interactiv', focus: 'lounge', tags: ['Next.js', 'React Three Fiber', 'Blender', 'Zustand', 'Streaming LLM'],
        blurb: 'Chiar acest site (raulmoraru.com): un lounge în Next.js + React Three Fiber, cu un avatar animat din cod, modele Blender, stare în Zustand și un chat AI cu streaming care răspunde pe baza CV-ului meu.' },
      { id: 'platform', name: 'Securitate de platformă și quality gates', focus: 'poster', tags: ['Securitate', 'Full-stack', 'Vitest', 'CI/CD'],
        blurb: 'Un flux semnat de update al sistemului de operare, cu un singur click, de la UI la backend și daemon; ABAC cu migrări de baze de date; Vitest și verificări de regresie UI per PR în CI, construite de la zero; repo-uri și pipeline-uri mutate pe GitHub Actions.' },
    ],
    skills: [
      { id: 'frontend', title: 'Frontend', poster: 'FRONTEND',
        items: ['React', 'TypeScript', 'Next.js', 'Angular', 'Three.js / R3F', 'Tailwind CSS', 'Zustand', 'Microfrontends', 'SCSS'],
        posterItems: ['React', 'TypeScript', 'Next.js', 'Angular', 'Three.js / R3F'] },
      { id: 'ai', title: 'AI și unelte pentru dezvoltatori', poster: 'UNELTE AI',
        items: ['API-uri LLM cu streaming', 'Workflow-uri Cursor / Claude Code', 'Arhitectură de prompturi și agenți', 'Skill-uri de agenți și orchestratoare', 'Optimizarea costului în tokeni'],
        posterItems: ['Claude Code', 'Cursor', 'Skill-uri de agenți', 'Streaming LLM', 'Orchestratoare'] },
      { id: 'platform', title: 'Arhitectură, performanță și CI/CD', poster: 'ARHITECTURĂ & CI/CD',
        items: ['Optimizare la runtime', 'Design systems', 'Git / GitHub Actions', 'REST / GraphQL', 'ABAC / RBAC', 'SBOM (CycloneDX / SPDX)', 'Vitest', 'Migrări de baze de date'],
        posterItems: ['Performanță runtime', 'Design systems', 'REST / GraphQL', 'ABAC / RBAC', 'CI/CD · Vitest'] },
    ],
    quickStats: [
      { value: '5+ ani', label: 'Frontend enterprise' },
      { value: '2.165', label: 'Commit-uri în 2026' },
      { value: '281', label: 'PR-uri integrate în 2026' },
      { value: '76%', label: 'Commit-uri co-scrise cu AI' },
      { value: '83k+ LOC', label: 'Cod legacy eliminat' },
    ],
    metrics: [
      { value: '2.165', label: 'Commit-uri livrate în 2026' },
      { value: '281', label: 'PR-uri integrate · 173 revizuite' },
      { value: '351', label: 'Tichete rezolvate în 2026' },
      { value: '76%', label: 'Commit-uri co-scrise cu Claude Code' },
    ],
    starterPrompts: [
      'Spune-mi despre arhitectura ta React și microfrontends',
      'Ce ai livrat în 2026?',
      'Cea mai grea problemă din producție pe care ai rezolvat-o?',
      'De ce să te angajăm?',
    ],
    greeting: 'Salut, sunt Raul. Întreabă-mă orice despre arhitectura mea frontend, workflow-urile de dezvoltare cu AI sau sistemele pe care le-am construit—sau dă click prin cameră ca s-o explorezi.',
    shishaSpecs: 'Al Fakher Two Apples / Adalya Lady Killer — cărbuni de cocos 26 mm', // TODO: your real mix
  },
};

/** Every label of the HUD, the 3D surfaces and the 2D CV. */
export const UI = {
  en: {
    nav: { experience: 'Experience', projects: 'Projects', skills: 'Skills', underTheHood: 'Under the Hood' },
    camera: { lounge: 'Lounge', laptop: 'Laptop', poster: 'Tech Stack', shisha: 'Shisha' },
    view: { label: 'View mode', d3: '3D', d2: '2D' },
    lite: { text: 'Lite', on: 'Lite graphics on: no shadows or glass effects, 30 fps. Click for full quality.', off: 'Lite graphics: faster on older laptops and phones' },
    lang: { label: 'Language' },
    downloadPdf: 'Download PDF', downloadPdfAria: 'Download PDF resume', stats: 'Stats', interactiveCv: '// INTERACTIVE CV', backToLounge: 'Back to Lounge',
    status: { idle: 'Online · Lounge Idle', inhaling: 'Thinking · Taking a drag...', coughing: 'Coughing · One sec', streaming: 'Streaming · Responding' },
    snapshot: { title: 'Engineering Snapshot', drag: 'Trigger Animation: Take a Drag', dragHint: 'Click twice in a row and he coughs', minimize: 'Minimize side cards', expand: 'Expand side cards', close: 'Close stats' },
    laptopTabs: { Experience: 'Experience', 'Featured Projects': 'Featured Projects', 'Tech Stack': 'Tech Stack' } as Record<LaptopTab, string>,
    chat: {
      title: 'RAUL AI', turns: (n: number) => `${n} ${n === 1 ? 'turn' : 'turns'}`, clear: 'Clear chat', minimize: 'Minimize conversation', expand: 'Expand conversation',
      placeholder: 'Ask Raul about his engineering experience…', answering: 'Raul is answering…', send: 'Send', message: 'Message', suggested: 'Suggested prompts',
      hint: (k: [string, string]) => `${k[0]} to send · Press ${k[1]} to reset view`, mobileIntro: "Ask me about my architecture, AI workflows, or the systems I've built.",
      typing: 'Raul is typing', cough: 'Too fast. Give me a second.', dropped: 'Connection dropped. Try again.',
      region3d: "Chat with Raul's AI", conversation: "Conversation with Raul's AI", drawer: "Ask Raul's AI", close: 'Close chat',
    },
    modal: {
      pdf: 'Résumé (PDF)', laptop: 'Projects & Experience', architecture: 'Under the Hood', close: 'Close',
      arch: [
        'Next.js App Router, React Three Fiber and drei render the lounge. A Zustand store holds the camera target, avatar state, view mode, language and chat.',
        'Sending a message sets the avatar to inhaling. The first streamed token switches it to exhaling for 900 ms, then speaking until the stream ends, then idle.',
        '/api/chat matches your question against a hand-written answer bank in both languages and types the best answer out live, with follow-ups ("tell me more") and rate limits. Set an OpenAI or Gemini key and it switches to a real model, with a daily budget cap.',
        'The 2D view unmounts the WebGL canvas completely, so it costs no GPU at all.',
      ],
    },
    cv: {
      hero: 'Executive CV', switch3d: 'Switch to 3D Lounge', askAi: 'Ask AI About Me', inspect3d: 'Inspect in 3D',
      impact: 'Impact', experience: 'Experience', projects: 'Featured Engineering & AI Projects', skills: 'Tech Stack', education: 'Education',
      educationLine: 'B.Sc. Computer Science (Systems Engineering), Politehnica University of Timișoara, 2023 · Cambridge English Advanced (C1)',
      footer: 'Built with Next.js, React Three Fiber and a streaming AI. Same content as the 3D lounge. Cat model: “Cat” by Sumpitueslag (Sketchfab), CC BY 4.0, recoloured.',
    },
  },
  ro: {
    nav: { experience: 'Experiență', projects: 'Proiecte', skills: 'Competențe', underTheHood: 'Sub capotă' },
    camera: { lounge: 'Lounge', laptop: 'Laptop', poster: 'Stack tehnic', shisha: 'Narghilea' },
    view: { label: 'Mod de afișare', d3: '3D', d2: '2D' },
    lite: { text: 'Lite', on: 'Grafică Lite activă: fără umbre sau efecte de sticlă, 30 fps. Click pentru calitate maximă.', off: 'Grafică Lite: mai rapid pe laptopuri și telefoane mai vechi' },
    lang: { label: 'Limbă' },
    downloadPdf: 'Descarcă PDF', downloadPdfAria: 'Descarcă CV-ul în PDF', stats: 'Statistici', interactiveCv: '// CV INTERACTIV', backToLounge: 'Înapoi în lounge',
    status: { idle: 'Online · Relaxat în lounge', inhaling: 'Se gândește · Trage un fum...', coughing: 'Tușește · O secundă', streaming: 'Răspunde · Live' },
    snapshot: { title: 'Pe scurt', drag: 'Animație: Trage un fum', dragHint: 'Dă click de două ori la rând și o să tușească', minimize: 'Minimizează cardurile laterale', expand: 'Extinde cardurile laterale', close: 'Închide statisticile' },
    laptopTabs: { Experience: 'Experiență', 'Featured Projects': 'Proiecte', 'Tech Stack': 'Stack tehnic' } as Record<LaptopTab, string>,
    chat: {
      title: 'RAUL AI', turns: (n: number) => (n === 1 ? '1 schimb' : `${n} schimburi`), clear: 'Șterge conversația', minimize: 'Minimizează conversația', expand: 'Extinde conversația',
      placeholder: 'Întreabă-l pe Raul despre experiența lui…', answering: 'Raul răspunde…', send: 'Trimite', message: 'Mesaj', suggested: 'Sugestii',
      hint: (k: [string, string]) => `${k[0]} pentru a trimite · Apasă ${k[1]} ca să resetezi vederea`, mobileIntro: 'Întreabă-mă despre arhitectură, workflow-uri cu AI sau sistemele pe care le-am construit.',
      typing: 'Raul scrie', cough: 'Prea repede. Dă-mi o secundă.', dropped: 'Conexiunea s-a întrerupt. Mai încearcă o dată.',
      region3d: 'Chat cu AI-ul lui Raul', conversation: 'Conversație cu AI-ul lui Raul', drawer: 'Întreabă AI-ul lui Raul', close: 'Închide chatul',
    },
    modal: {
      pdf: 'CV (PDF)', laptop: 'Proiecte și experiență', architecture: 'Sub capotă', close: 'Închide',
      arch: [
        'Lounge-ul e randat cu Next.js App Router, React Three Fiber și drei. Un store Zustand ține ținta camerei, starea avatarului, modul de afișare, limba și chatul.',
        'Când trimiți un mesaj, avatarul trage un fum. Primul token primit în stream îl face să expire fumul timp de 900 ms, apoi vorbește până se termină stream-ul și revine la relaxare.',
        '/api/chat potrivește întrebarea ta cu o bancă de răspunsuri scrise de mână, în ambele limbi, și scrie live cel mai bun răspuns, cu continuări („spune-mi mai mult”) și limite de utilizare. Cu o cheie OpenAI sau Gemini trece pe un model real, cu un plafon zilnic de buget.',
        'Modul 2D demontează complet canvas-ul WebGL, deci nu consumă deloc GPU.',
      ],
    },
    cv: {
      hero: 'CV executiv', switch3d: 'Treci în lounge-ul 3D', askAi: 'Întreabă AI-ul despre mine', inspect3d: 'Vezi în 3D',
      impact: 'Impact', experience: 'Experiență', projects: 'Proiecte de inginerie și AI', skills: 'Stack tehnic', education: 'Educație',
      educationLine: 'Licență în Calculatoare (Ingineria Sistemelor), Universitatea Politehnica Timișoara, 2023 · Cambridge English Advanced (C1)',
      footer: 'Construit cu Next.js, React Three Fiber și un AI cu streaming. Același conținut ca în lounge-ul 3D. Model pisică: „Cat” de Sumpitueslag (Sketchfab), CC BY 4.0, recolorat.',
    },
  },
} satisfies Record<Locale, unknown>;
export type UIStrings = (typeof UI)['en'];
const _uiShapeMatches: UIStrings = UI.ro; // compile-time check: Romanian has every key English has
void _uiShapeMatches;

// ---- AI persona (facts in English; the reply language is set per request)
const EN = CV.en;
export const CV_CONTEXT = `
Name: ${PROFILE.name}. ${EN.title}. Based in ${EN.location}. Email ${PROFILE.email}. Site: ${PROFILE.site}.
Summary: 5+ years architecting and delivering enterprise cybersecurity web apps at OPSWAT. React, TypeScript, Angular, SCSS; hands-on across backend APIs, ABAC/RBAC, DB migrations, CI/CD quality pipelines and internal AI engineering tooling. Leads zero-to-one rewrites, builds cost-efficient autonomous AI orchestrators, mentors engineers to independent delivery.
Experience:
${EN.experience.map((e) => `- ${e.role}, ${e.company} (${e.period}): ${e.points.join(' ')}`).join('\n')}
Projects:
${EN.projects.map((p) => `- ${p.name}: ${p.blurb}`).join('\n')}
Skills:
${EN.skills.map((g) => `- ${g.title}: ${g.items.join(', ')}`).join('\n')}
Education: B.Sc. Computer Science (Systems Engineering), Politehnica University of Timișoara, graduated Jun 2023. Cambridge English Advanced (CAE), C1.
`.trim();

export const SYSTEM_PROMPT = `You are the AI version of ${PROFILE.name}, a senior-minded frontend engineer chilling in his 3D shisha lounge. Tone: confident, chill, direct, technical. No corporate fluff. Keep answers under ~150 words unless asked for depth.
Speak directly, like a sharp senior engineer in conversation. NEVER write roleplay or stage directions: no asterisk actions such as *takes a drag*, *exhales*, *leans back*, *smiles*, and no bracketed actions. The 3D avatar already acts those out. Use markdown only for substance: short bullet lists and \`inline code\` for tech terms.
Answer ONLY from the CV facts below. If something is not covered, say so plainly and suggest emailing ${PROFILE.email}. Never invent employers, metrics or dates.

CV FACTS:
${CV_CONTEXT}`;

const LANGUAGE_RULE: Record<Locale, string> = {
  en: 'LANGUAGE: Always reply in English.',
  ro: 'LANGUAGE: Always reply in natural, professional Romanian (with correct diacritics: ă, â, î, ș, ț), even if the question is in English. Keep technical and product names as they are: React, TypeScript, Angular, microfrontends, CI/CD, OPSWAT, MetaDefender Software Supply Chain, Cursor, Claude Code.',
};
export const systemPrompt = (locale: Locale) => `${SYSTEM_PROMPT}\n\n${LANGUAGE_RULE[locale]}`;
