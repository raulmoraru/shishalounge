// The chat's answer bank: what "Raul's AI" says when no paid model is configured (the default, and free).
// Each topic has trigger keywords (English and Romanian, matched without diacritics) and one or more answers per
// language; asking the same thing again, or "tell me more", moves to the next answer.
//
// Keyword syntax:  "two words" = phrase (strongest)  ·  "=api" = whole word only  ·  "rewrit" = word starting with it
//                  ·  "~ai" = weak whole word: counts only when nothing stronger matches (in Romanian "ai" also means "you have").
// Facts come from the CV in cvData.ts. Topics marked REVIEW contain softer, invented wording: check they sound like you.
import { PROFILE, type Locale } from './cvData';

export interface FaqTopic { id: string; keywords: string[]; answers: Record<Locale, string[]> }

const mail = PROFILE.email;

export const FAQ: FaqTopic[] = [
  {
    id: 'greeting',
    keywords: ['=hi', '=hello', '=hey', '=yo', '=sup', 'whats up', '=hola', '=salut', '=buna', '=servus', '=hei', 'ce faci', 'ce mai faci', 'good morning', 'buna ziua'],
    answers: {
      en: ["Hey! Welcome to the lounge. Ask me about my frontend architecture, the AI tooling I build, or the hardest thing I've shipped. Or just poke around the room."],
      ro: ['Salut! Bine ai venit în lounge. Întreabă-mă despre arhitectura mea frontend, uneltele AI pe care le construiesc sau cel mai greu lucru pe care l-am livrat. Sau explorează camera.'],
    },
  },
  {
    id: 'thanks',
    keywords: ['thank', '=thx', '=ty', 'appreciate', 'multumesc', '=mersi', '=ms', 'mulțumesc', '=merci'],
    answers: {
      en: [`Anytime. If you want to keep the conversation going properly, I'm at ${mail}.`],
      ro: [`Cu plăcere. Dacă vrei să continuăm discuția serios, mă găsești la ${mail}.`],
    },
  },
  {
    id: 'about',
    keywords: ['who are you', 'about you', 'yourself', 'introduce', 'tell me about you', 'your background', 'cine esti', 'despre tine', 'prezinta', 'cine e raul', 'who is raul', 'summary'],
    answers: {
      en: [
        "I'm Raul, a Software Engineer II at OPSWAT in Timișoara. I'm the sole frontend owner of MetaDefender Software Supply Chain, which I rewrote from the ground up in `React` and `TypeScript`. Around that I build AI tooling for our engineers and mentor people. Five-plus years of enterprise cybersecurity UIs.",
        "Short version: frontend architect who doesn't stop at the frontend. I've worked across 23 repos this year, from backend access control to a signed OS update daemon, and I build the AI workflows my team uses daily. Started as an intern on Angular in 2021, now I own a product's whole frontend.",
      ],
      ro: [
        'Sunt Raul, Software Engineer II la OPSWAT, în Timișoara. Sunt singurul responsabil de frontend pentru MetaDefender Software Supply Chain, pe care l-am rescris de la zero în `React` și `TypeScript`. Pe lângă asta construiesc unelte AI pentru inginerii noștri și fac mentorat. Peste 5 ani de interfețe enterprise de securitate cibernetică.',
        'Pe scurt: arhitect frontend care nu se oprește la frontend. Anul acesta am lucrat în 23 de repo-uri, de la controlul accesului în backend până la un daemon semnat de update al sistemului de operare, și construiesc workflow-urile AI pe care echipa mea le folosește zilnic. Am început ca intern pe Angular în 2021, acum îmi asum tot frontendul unui produs.',
      ],
    },
  },
  {
    id: 'architecture',
    keywords: ['architect', 'arhitect', 'microfrontend', 'micro frontend', 'micro-frontend', 'md-ui-shell', 'module federation', '=shell', 'design system', 'state management', 'folder structure', 'scalab', 'scal'],
    answers: {
      en: [
        "Architecture is my home turf. MetaDefender Software Supply Chain plugs into OPSWAT's microfrontend shell (`md-ui-shell`) and the shared design system, so I think in boundaries:\n- a shared shell that owns routing and auth\n- reusable components from the design system\n- predictable state and a typed API layer\n\nThe goal is that any engineer can open a feature and know exactly where things live.",
        "The microfrontend part is mostly about contracts. The shell gives you navigation, auth and theming; my app owns its domain and talks to the backend through a typed layer. I keep shared code in the design system instead of copy-pasting between apps, which is how the rewrite stayed maintainable after 83k+ legacy lines were gone.",
      ],
      ro: [
        'Arhitectura e terenul meu. MetaDefender Software Supply Chain se integrează în shell-ul de microfrontends al OPSWAT (`md-ui-shell`) și în design system-ul comun, așa că gândesc în granițe clare:\n- un shell comun care se ocupă de rutare și autentificare\n- componente reutilizabile din design system\n- stare predictibilă și un strat de API tipizat\n\nScopul e ca orice inginer să deschidă o funcționalitate și să știe exact unde stă fiecare lucru.',
        'Partea de microfrontends ține mai ales de contracte. Shell-ul oferă navigarea, autentificarea și tema; aplicația mea își deține domeniul și vorbește cu backendul printr-un strat tipizat. Codul comun stă în design system, nu copiat între aplicații, și așa rescrierea a rămas ușor de întreținut după ce am eliminat peste 83k de linii legacy.',
      ],
    },
  },
  {
    id: 'rewrite',
    keywords: ['rewrit', 'rescri', '=mdssc', 'metadefender', 'supply chain', 'legacy', '83', 'downtime', 'migrat', 'from scratch', 'de la zero', 'v2', 'refactor'],
    answers: {
      en: [
        "The MDSSC rewrite is the project I'm proudest of. I led the ground-up architectural rewrite in `React`/`TypeScript` as the sole frontend owner, and we retired 83,000+ lines of legacy code with **zero production downtime**. The trick is shipping v2 in slices while v1 keeps working, and only deleting the old code once parity is proven.",
        "What made the rewrite work: never a big-bang switch. Each area moved over when it reached parity, behind the same shell, so customers never noticed. Along the way I redesigned the UX and tuned runtime performance, so it wasn't just new code, it was a better product.",
      ],
      ro: [
        'Rescrierea MDSSC e proiectul de care sunt cel mai mândru. Am condus rescrierea arhitecturii de la zero în `React`/`TypeScript`, ca singur responsabil de frontend, și am eliminat peste 83.000 de linii de cod legacy **fără nicio întrerupere în producție**. Secretul e să livrezi v2 pe bucăți, cu v1 funcțional, și să ștergi codul vechi doar după ce ai demonstrat paritatea.',
        'Ce a făcut rescrierea să meargă: niciodată o trecere bruscă. Fiecare zonă s-a mutat când a ajuns la paritate, în același shell, așa că clienții n-au observat nimic. Pe parcurs am refăcut UX-ul și am optimizat performanța la runtime, deci n-a fost doar cod nou, ci un produs mai bun.',
      ],
    },
  },
  {
    id: 'stack',
    keywords: ['stack', '=tech', 'technolog', 'tehnolog', 'tehnic', 'what do you use', 'tools you use', 'frameworks', 'languages do you', 'competen', 'skill', 'abilit', 'ce folosesti', 'unelte folosesti', 'react', 'typescript', '=ts', 'next js', 'nextjs', 'tailwind', 'zustand', 'javascript', '=js'],
    answers: {
      en: [
        'My core stack, by layer:\n- **Frontend:** `React`, `TypeScript`, `Next.js`, `Angular`, `Three.js / R3F`, Tailwind, Zustand\n- **Architecture:** microfrontends, design systems, runtime optimization\n- **Platform:** REST / GraphQL, `ABAC`/`RBAC`, DB migrations, `Vitest`, CI/CD\n- **AI tooling:** agent skills, orchestrators, `Claude Code`, Cursor, LLM streaming',
        "Day to day it's `React` + `TypeScript` in a microfrontend setup, with `Vitest` and CI guarding it. I came up through `Angular`, so I know both worlds. For side projects like this lounge: `Next.js`, React Three Fiber, Blender and Zustand.",
      ],
      ro: [
        'Stack-ul meu, pe straturi:\n- **Frontend:** `React`, `TypeScript`, `Next.js`, `Angular`, `Three.js / R3F`, Tailwind, Zustand\n- **Arhitectură:** microfrontends, design systems, optimizare la runtime\n- **Platformă:** REST / GraphQL, `ABAC`/`RBAC`, migrări de baze de date, `Vitest`, CI/CD\n- **Unelte AI:** skill-uri de agenți, orchestratoare, `Claude Code`, Cursor, streaming LLM',
        'Zi de zi lucrez cu `React` + `TypeScript` într-un setup de microfrontends, cu `Vitest` și CI ca plasă de siguranță. Am crescut pe `Angular`, deci cunosc ambele lumi. Pentru proiecte personale, ca acest lounge: `Next.js`, React Three Fiber, Blender și Zustand.',
      ],
    },
  },
  {
    id: 'year',
    keywords: ['2026', 'this year', 'last year', 'your year', 'in numbers', 'numbers', 'stats', 'statistic', 'commits', 'pull request', '=prs', 'how productive', 'productiv', 'output', 'what did you ship', 'did you ship', 'shipped', 'anul acesta', 'anul asta', 'anul trecut', 'cifre', 'statistici', 'ce ai livrat', 'livrat'],
    answers: {
      en: [
        "2026 in numbers:\n- **2,165** commits across **23** repos\n- **281** merged pull requests, **173** PR reviews\n- **351** tickets resolved, **196** of them bugs\n- **76%** of my commits co-authored with `Claude Code`\n\nThe big milestone: in July the rewritten MDSSC app replaced the legacy one completely. The rest of the year was features on top of it.",
        "What I shipped in 2026, roughly in order: finished the MDSSC v2 rewrite and deleted the legacy app, moved our repos from Bitbucket + TeamCity to GitHub + GitHub Actions, then a run of features: CycloneDX / SPDX SBOM export, CVE false positives with VEX import, Hugging Face model scanning, Nexus container scanning, scan comparison and scan-by-URL. Plus RBAC in the UI and team-wide Claude Code skills.",
      ],
      ro: [
        '2026 în cifre:\n- **2.165** de commit-uri în **23** de repo-uri\n- **281** de pull request-uri integrate, **173** de review-uri de PR\n- **351** de tichete rezolvate, **196** dintre ele bug-uri\n- **76%** dintre commit-uri co-scrise cu `Claude Code`\n\nMomentul mare: în iulie, aplicația MDSSC rescrisă a înlocuit complet aplicația veche. Restul anului au fost funcționalități construite peste ea.',
        'Ce am livrat în 2026, cam în ordine: am terminat rescrierea MDSSC v2 și am șters aplicația veche, am mutat repo-urile de pe Bitbucket + TeamCity pe GitHub + GitHub Actions, apoi o serie de funcționalități: export SBOM CycloneDX / SPDX, false pozitive pentru CVE-uri cu import VEX, scanarea modelelor de pe Hugging Face, scanarea containerelor din Nexus, compararea scanărilor și scanare după URL. Plus RBAC în UI și skill-uri Claude Code pentru toată echipa.',
      ],
    },
  },
  {
    id: 'features',
    keywords: ['=sbom', 'cyclonedx', '=spdx', '=vex', 'false positive', 'fals poz', 'hugging face', 'huggingface', 'container', '=nexus', 'harbor', '=docker', 'supply chain', 'cve', 'vulnerab', 'cross-domain', 'cross domain', 'compare scan', 'feature', 'functionalit'],
    answers: {
      en: [
        "MDSSC scans software supply chains, so most features are about what goes into your code and images. Ones I built this year:\n- **SBOM export** in CycloneDX and SPDX\n- **False positives:** mark a CVE as not affecting you, or import a VEX file\n- **AI models:** browse and scan private Hugging Face models\n- **Containers:** Nexus and Harbor registries\n- **Compare scans** and **scan a public repo or image by URL**\n\nAll of it end to end, often touching backend, DB and infrastructure too.",
      ],
      ro: [
        'MDSSC scanează lanțul de aprovizionare software, deci majoritatea funcționalităților țin de ce intră în codul și imaginile tale. Cele construite de mine anul acesta:\n- **Export SBOM** în CycloneDX și SPDX\n- **False pozitive:** marchezi un CVE ca neaplicabil sau imporți un fișier VEX\n- **Modele AI:** navighezi și scanezi modele private de pe Hugging Face\n- **Containere:** registrele Nexus și Harbor\n- **Compararea scanărilor** și **scanarea unui repo sau a unei imagini publice după URL**\n\nToate cap-coadă, de multe ori cu backend, baze de date și infrastructură.',
      ],
    },
  },
  {
    id: 'hardest',
    keywords: ['hardest', '=hard', 'difficult', 'challeng', 'toughest', 'problem', 'struggle', 'greu', 'grea', 'dificil', 'provocar', 'problema', 'cea mai grea', 'cea mai dificila'],
    answers: {
      en: [
        "The rewrite. Replacing a large production UI without downtime means shipping v2 in slices while keeping v1 honest, then deleting 83k+ lines once parity is proven. A close second was the signed one-click OS update daemon: UI, backend and daemon all have to agree on trust, and a mistake there isn't a bug, it's a security incident.",
        "Another hard one: introducing quality gates into a codebase that never had them. I set up `Vitest` and PR-scoped UI regression pipelines in CI from scratch. Technically it's straightforward; the hard part is making it fast enough that people actually want it in their workflow.",
      ],
      ro: [
        'Rescrierea. Să înlocuiești o interfață mare din producție fără downtime înseamnă să livrezi v2 pe bucăți, ținând v1 funcțional, și să ștergi peste 83k de linii abia după ce ai demonstrat paritatea. Pe locul doi: daemonul semnat de update al sistemului de operare, cu un singur click. UI-ul, backendul și daemonul trebuie să fie de acord asupra încrederii, iar o greșeală acolo nu e un bug, e un incident de securitate.',
        'Încă una grea: să introduc quality gates într-un cod care nu le avusese niciodată. Am pus pe picioare `Vitest` și pipeline-uri de regresie UI per PR în CI, de la zero. Tehnic e simplu; partea grea e să le faci destul de rapide încât oamenii chiar să și le dorească în workflow.',
      ],
    },
  },
  {
    id: 'hire',
    keywords: ['hire', 'why should', 'why you', 'why would', 'strength', 'stand out', 'what makes you', 'value', 'angaj', 'de ce tu', 'de ce sa', 'puncte forte', 'punctul forte', 'te recomanda'],
    answers: {
      en: [
        'I own things end to end. Frontend architecture, backend security (`ABAC`/`RBAC`), CI quality gates, and AI tooling my team uses daily, like a "Fix <jira-ticket>" routine that ships the fix with Before/After videos. I mentored a junior for 10 months to independent delivery. Five years of enterprise cybersecurity UIs, and I ship.',
        "Because I reduce the number of people you need in the room. I can take a fuzzy requirement, design the frontend, touch the backend where needed, wire up the tests and CI, and automate the boring parts with AI. And I leave the codebase, and the juniors, better than I found them.",
      ],
      ro: [
        'Îmi asum lucrurile cap-coadă. Arhitectură frontend, securitate în backend (`ABAC`/`RBAC`), quality gates în CI și unelte AI pe care echipa mea le folosește zilnic, de exemplu o rutină „Fix <jira-ticket>” care livrează fix-ul cu videoclipuri Before/After. Am fost mentorul unui junior timp de 10 luni, până la livrare independentă. Cinci ani de interfețe enterprise de securitate cibernetică, și livrez.',
        'Pentru că reduc numărul de oameni de care ai nevoie în cameră. Pot lua o cerință vagă, proiecta frontendul, interveni în backend unde trebuie, pune testele și CI-ul la punct și automatiza părțile plictisitoare cu AI. Și las codul, și juniorii, mai buni decât i-am găsit.',
      ],
    },
  },
  {
    id: 'ai',
    keywords: ['~ai', 'ai tool', 'use ai', 'with ai', 'cu ai', 'ai agent', 'ai workflow', '=llm', '=llms', 'artificial', 'agent', 'claude', 'cursor', 'prompt', 'orchestr', 'automat', 'copilot', '=gpt', 'chatgpt', 'gemini', 'agentic', 'unelte ai', 'inteligenta artificiala', 'skill-uri'],
    answers: {
      en: [
        'I build internal AI engineering tooling: custom instructions and skills for `Cursor` and `Claude Code`, multi-step orchestrators and an automated in-app tutorial generator. One command like "Fix <jira-ticket>" resolves the bug, records Before/After videos and posts them to Jira, tuned for token cost so it stays cheap to run.',
        "My take on AI tooling: it's only useful if it fits the team's real workflow. So I encode our conventions into instructions and skills, chain them into orchestrators for multi-step jobs, and keep an eye on token cost. The win isn't flashy demos, it's the boring tickets that close themselves.",
        "How much I actually lean on it: in 2026, 76% of my 2,165 commits were co-authored with `Claude Code`, and from June on it's close to every commit. I also set it up for the team and wrote the shared skills: ticket to PR, bug fix with video proof, sprint estimates, and a tutorial generated from release notes.",
      ],
      ro: [
        'Construiesc unelte AI interne pentru ingineri: instrucțiuni și skill-uri custom pentru `Cursor` și `Claude Code`, orchestratoare în mai mulți pași și un generator automat de tutoriale în aplicație. O singură comandă, de tipul „Fix <jira-ticket>”, rezolvă bug-ul, înregistrează videoclipuri Before/After și le postează în Jira, cu costul în tokeni ținut mic.',
        'Părerea mea despre uneltele AI: sunt utile doar dacă se potrivesc cu workflow-ul real al echipei. Așa că transform convențiile noastre în instrucțiuni și skill-uri, le înlănțui în orchestratoare pentru sarcini în mai mulți pași și urmăresc costul în tokeni. Câștigul nu e un demo spectaculos, ci tichetele plictisitoare care se închid singure.',
        'Cât mă bazez de fapt pe el: în 2026, 76% dintre cele 2.165 de commit-uri ale mele au fost co-scrise cu `Claude Code`, iar din iunie aproape fiecare commit. L-am configurat și pentru echipă și am scris skill-urile comune: de la tichet la PR, fix de bug cu dovadă video, estimări de sprint și un tutorial generat din release notes.',
      ],
    },
  },
  {
    id: 'tutorial',
    keywords: ['tutorial', 'onboarding', 'walkthrough', 'in-app guide', 'ghid', 'tururi', 'tur ghidat'],
    answers: {
      en: ['One of my AI tools generates in-app tutorials automatically: it walks the real UI, figures out the steps and produces a guided tour, so docs stay in sync with the product instead of rotting in a wiki.'],
      ro: ['Una dintre uneltele mele AI generează automat tutoriale în aplicație: parcurge interfața reală, stabilește pașii și produce un tur ghidat, ca documentația să rămână sincronizată cu produsul în loc să se învechească într-un wiki.'],
    },
  },
  {
    id: 'jira',
    keywords: ['jira', 'ticket', 'tichet', 'before after', 'before/after', 'bug fix', 'fix routine', 'video'],
    answers: {
      en: ['"Fix <jira-ticket>" is a routine I built: give it a ticket and it reads the issue, finds and fixes the bug, records Before/After videos of the UI and posts them back to Jira for review. Reviewers see the proof without checking out the branch.'],
      ro: ['„Fix <jira-ticket>” e o rutină pe care am construit-o: îi dai un tichet și citește problema, găsește și repară bug-ul, înregistrează videoclipuri Before/After ale interfeței și le postează înapoi în Jira pentru review. Cei care fac review-ul văd dovada fără să descarce branch-ul.'],
    },
  },
  {
    id: 'performance',
    keywords: ['performan', '=perf', '=fast', 'speed', 'slow', 'optimi', 'bundle', 're-render', 'rerender', 'lighthouse', 'rapid', 'viteza', 'lent', 'memoiz'],
    answers: {
      en: [
        "I drove the runtime performance work on MDSSC as part of the rewrite. My approach is boring on purpose: measure first with the profiler, then fix what's actually hot: unnecessary re-renders, oversized bundles, chatty API calls. Guessing at performance is how you end up with memo() everywhere and nothing faster.",
      ],
      ro: [
        'Am condus optimizarea performanței la runtime pe MDSSC, ca parte a rescrierii. Abordarea mea e plictisitoare intenționat: întâi măsor cu profilerul, apoi repar ce e cu adevărat lent: re-randări inutile, bundle-uri prea mari, apeluri API prea dese. Să ghicești performanța e calea sigură spre memo() peste tot și nimic mai rapid.',
      ],
    },
  },
  {
    id: 'testing',
    keywords: ['test', 'vitest', '=ci', '=cd', 'ci/cd', 'pipeline', 'regression', 'regresi', 'quality', 'calitat', 'coverage', 'unit test', '=qa'],
    answers: {
      en: ['I introduced `Vitest` and PR-scoped UI regression pipelines in CI, built from scratch. "PR-scoped" matters: each pull request only runs the checks for what it touched, so feedback stays fast and people don\'t learn to ignore it. I also work closely with QA to cut regressions before they ship.'],
      ro: ['Am introdus `Vitest` și pipeline-uri de regresie UI per PR în CI, construite de la zero. Faptul că sunt per PR contează: fiecare pull request rulează doar verificările pentru ce a modificat, așa că feedback-ul rămâne rapid și oamenii nu învață să-l ignore. Lucrez și strâns cu QA ca să prindem regresiile înainte de livrare.'],
    },
  },
  {
    id: 'security',
    keywords: ['security', 'securit', '=abac', '=rbac', 'permission', 'permisiun', 'access control', 'acces', 'roles', 'signed', 'semnat', 'daemon', 'os update', 'cybersecurity', 'auth'],
    answers: {
      en: ['Security shows up everywhere in my work. I built backend `ABAC` with the DB migrations behind it, `RBAC` workflows in the UI, and a signed one-click OS update daemon spanning UI, backend and daemon. Working at a cybersecurity company, the frontend is part of the attack surface, so I treat it that way.'],
      ro: ['Securitatea apare peste tot în munca mea. Am construit `ABAC` în backend, cu migrările de baze de date aferente, fluxuri `RBAC` în UI și un daemon semnat de update al sistemului de operare, cu un singur click, de la UI la backend și daemon. Într-o companie de securitate cibernetică, frontendul face parte din suprafața de atac, așa că îl tratez ca atare.'],
    },
  },
  {
    id: 'backend',
    keywords: ['backend', 'back-end', 'full stack', 'fullstack', 'full-stack', '=api', 'apis', 'database', '=db', 'baze de date', 'baza de date', 'server', 'graphql', '=rest'],
    answers: {
      en: ["I'm frontend-first but not frontend-only. I've shipped across 23 repos: backend `ABAC` with DB migrations, REST/GraphQL integration, and a daemon for signed OS updates. When a feature needs a backend change, I'd rather make it than file a ticket and wait."],
      ro: ['Sunt în primul rând pe frontend, dar nu doar pe frontend. Am livrat în 23 de repo-uri: `ABAC` în backend cu migrări de baze de date, integrări REST/GraphQL și un daemon pentru update-uri semnate ale sistemului de operare. Când o funcționalitate cere o schimbare în backend, prefer s-o fac eu decât să deschid un tichet și să aștept.'],
    },
  },
  {
    id: 'mentoring',
    keywords: ['mentor', 'junior', 'leader', 'leadership', '=lead', 'team', 'coach', 'echip', 'conduc', 'ghidez', 'teach', 'invat'],
    answers: {
      en: ["I mentored a junior developer for 10 months, until they were delivering independently at mid level. My style: pair early, review generously, then step back. The goal isn't someone who asks me less, it's someone who doesn't need to."],
      ro: ['Am fost mentorul unui developer junior timp de 10 luni, până a ajuns să livreze independent la nivel mid. Stilul meu: lucrăm în pereche la început, review-uri generoase, apoi fac un pas înapoi. Scopul nu e cineva care mă întreabă mai rar, ci cineva care nu mai are nevoie.'],
    },
  },
  {
    id: 'career',
    keywords: ['angular', 'career', 'carier', 'journey', '=intern', 'internship', 'started', 'begin', 'progress', 'promot', 'inceput', 'ai inceput', 'parcurs', 'evolu'],
    answers: {
      en: ['All at OPSWAT: intern from Sep 2021 building Angular UIs, Software Engineer from Mar 2022 (where I helped move modules from `Angular` to `React` and built shared component libraries), and Software Engineer II since Jan 2026, owning the whole MDSSC frontend.'],
      ro: ['Totul la OPSWAT: intern din septembrie 2021, construind interfețe în Angular, Software Engineer din martie 2022 (unde am ajutat la mutarea modulelor de pe `Angular` pe `React` și am construit biblioteci de componente comune) și Software Engineer II din ianuarie 2026, cu tot frontendul MDSSC în grijă.'],
    },
  },
  {
    id: 'experience',
    keywords: ['experience', 'experien', 'how many years', 'how long', 'years of', 'senior', 'ani de', 'cati ani', 'vechime'],
    answers: {
      en: ['5+ years, all on enterprise cybersecurity web apps at OPSWAT: intern in 2021, Software Engineer in 2022, Software Engineer II since 2026. Check the laptop on the coffee table for the full breakdown.'],
      ro: ['Peste 5 ani, toți pe aplicații web enterprise de securitate cibernetică la OPSWAT: intern în 2021, Software Engineer în 2022, Software Engineer II din 2026. Uită-te pe laptopul de pe măsuță pentru detalii complete.'],
    },
  },
  {
    id: 'company',
    keywords: ['opswat', 'company', 'employer', 'where do you work', 'current job', 'compani', 'firma', 'unde lucrezi', 'angajator'],
    answers: {
      en: ['I work at OPSWAT, a cybersecurity company protecting critical infrastructure. My product is MetaDefender Software Supply Chain, which helps organizations secure the software they build and pull in.'],
      ro: ['Lucrez la OPSWAT, o companie de securitate cibernetică ce protejează infrastructura critică. Produsul meu e MetaDefender Software Supply Chain, care ajută organizațiile să securizeze software-ul pe care îl construiesc și pe care îl folosesc.'],
    },
  },
  {
    id: 'education',
    keywords: ['education', 'degree', 'universit', 'study', 'studied', 'college', 'politehnica', 'bachelor', 'studii', 'facultat', 'licenta', 'scoala', 'school'],
    answers: {
      en: ['B.Sc. in Computer Science (Systems Engineering) from Politehnica University of Timișoara, graduated in 2023. I was already working at OPSWAT during my final years, so theory and production met early.'],
      ro: ['Licență în Calculatoare (Ingineria Sistemelor) la Universitatea Politehnica Timișoara, absolvită în 2023. Lucram deja la OPSWAT în ultimii ani de facultate, așa că teoria și producția s-au întâlnit devreme.'],
    },
  },
  {
    id: 'languages',
    keywords: ['english', 'romanian', 'speak', 'spoken', 'vorbesti', 'limbi', 'engleza', 'romana', 'fluent', 'cambridge'],
    answers: {
      en: ['Romanian is my native language, and my English is C1: Cambridge English Advanced (CAE). I work in English every day with an international team.'],
      ro: ['Româna e limba mea maternă, iar engleza e la nivel C1: Cambridge English Advanced (CAE). Lucrez zilnic în engleză, într-o echipă internațională.'],
    },
  },
  {
    id: 'location',
    keywords: ['where are you', 'based', 'location', 'locati', 'remote', 'relocat', 'timisoara', 'romania', 'unde esti', 'unde locuiesti', 'mutat', 'la distanta', 'hybrid', 'hibrid', 'office', 'birou'],
    answers: {
      en: [`I'm based in Timișoara, Romania. For remote, hybrid or relocation details, it depends on the role, so let's talk specifics: ${mail}.`],
      ro: [`Sunt în Timișoara, România. Pentru remote, hibrid sau relocare depinde de rol, așa că hai să discutăm concret: ${mail}.`],
    },
  },
  {
    id: 'availability',
    keywords: ['available', 'availab', 'open to', 'looking for', 'new role', 'opportunit', 'notice period', 'when can you start', 'disponibil', 'cauti', 'oportunit', 'job nou', 'preaviz'],
    answers: {
      en: [`I'm always open to a good conversation about interesting problems. Drop me a line at ${mail} and tell me what you're building.`],
      ro: [`Sunt mereu deschis la o discuție bună despre probleme interesante. Scrie-mi la ${mail} și spune-mi ce construiești.`],
    },
  },
  {
    id: 'salary',
    keywords: ['salary', '=rate', 'compensation', '=pay', 'money', 'expectation', 'salariu', '=bani', 'tarif', 'pretentii', 'cat castigi'],
    answers: {
      en: [`That one's better over email than in a chat bubble. Reach me at ${mail} with a bit about the role and we'll figure it out.`],
      ro: [`Asta discutăm mai bine pe email decât într-un chat. Scrie-mi la ${mail} cu câteva detalii despre rol și găsim o variantă.`],
    },
  },
  {
    id: 'contact',
    keywords: ['contact', 'email', '=mail', 'reach you', 'get in touch', 'linkedin', 'github', '=cv', 'resume', '=pdf', 'contactez', 'scriu', 'telefon', 'phone'],
    answers: {
      en: [`Easiest is email: ${mail}. I'm also on [LinkedIn](${PROFILE.linkedin}) and [GitHub](${PROFILE.github}), and the **Download PDF** button up top gets you the full CV.`],
      ro: [`Cel mai simplu pe email: ${mail}. Mă găsești și pe [LinkedIn](${PROFILE.linkedin}) și [GitHub](${PROFILE.github}), iar butonul **Descarcă PDF** de sus îți dă CV-ul complet.`],
    },
  },
  {
    id: 'portfolio',
    keywords: ['portfolio', 'portofoliu', 'this site', 'this website', 'acest site', 'site-ul', 'website', '=3d', 'three js', 'threejs', '=r3f', 'react three fiber', 'blender', 'avatar', 'lounge', 'how did you make', 'how did you build', 'cum ai facut'],
    answers: {
      en: [
        "This lounge is built with `Next.js`, React Three Fiber and Zustand. The room and props are modeled for the web, the avatar's poses are solved in code with inverse kinematics, and the chat streams its answers. There's a 2D mode too, if you're in a hurry; it drops the 3D scene entirely.",
        'The fun bits: the avatar holds the hose with bone-tracked IK, the wall board is drawn on a canvas texture so it switches language live, and the camera stays inside the room on any screen shape. Open **Under the Hood** in the menu for the tour.',
      ],
      ro: [
        'Lounge-ul e construit cu `Next.js`, React Three Fiber și Zustand. Camera și obiectele sunt modelate pentru web, pozițiile avatarului sunt calculate din cod cu cinematică inversă, iar chatul își trimite răspunsurile în stream. Există și un mod 2D, dacă te grăbești; renunță complet la scena 3D.',
        'Părțile faine: avatarul ține furtunul cu IK legat de oase, tabla de pe perete e desenată pe o textură canvas ca să-și schimbe limba pe loc, iar camera rămâne în cameră pe orice formă de ecran. Deschide **Sub capotă** din meniu pentru turul complet.',
      ],
    },
  },
  {
    id: 'shisha',
    keywords: ['shisha', 'hookah', 'narghilea', 'narghil', 'smoke', 'smoking', 'flavor', 'flavour', '=coal', 'coals', 'fum', 'arom', 'tutun', 'tobacco'],
    answers: {
      en: ["Tonight it's Al Fakher Two Apples with a bit of Adalya Lady Killer, on 26mm coconut coals. Click the shisha to take a closer look, or hit **Take a Drag** in the snapshot card. Click it twice fast and you'll see what happens."],
      ro: ['În seara asta e Al Fakher Two Apples cu puțin Adalya Lady Killer, pe cărbuni de cocos de 26 mm. Dă click pe narghilea ca s-o vezi de aproape sau apasă **Trage un fum** în cardul din stânga. Apasă de două ori repede și o să vezi ce se întâmplă.'],
    },
  },
  {
    id: 'hobbies', // REVIEW: invented, check it sounds like you
    keywords: ['hobby', 'hobbies', 'free time', 'outside work', 'for fun', 'weekend', 'passion', 'timp liber', 'pasiun', 'in afara', 'distrac'],
    answers: {
      en: ["Outside work I end up building things anyway, like this lounge: 3D, Blender and playing with new AI tools. And yes, a good shisha with friends is part of the routine."],
      ro: ['În afara jobului ajung tot să construiesc lucruri, ca acest lounge: 3D, Blender și experimente cu unelte AI noi. Și da, o narghilea bună cu prietenii face parte din rutină.'],
    },
  },
  {
    id: 'weakness', // REVIEW: invented, check it sounds like you
    keywords: ['weakness', 'weak point', 'improve on', 'flaw', 'worst', 'slabiciun', 'punct slab', 'defect', 'imbunatat'],
    answers: {
      en: ["I tend to want to own everything end to end. It's great for shipping, less great for scaling a team. Mentoring forced me to get better at handing things off and letting people find their own way to the answer."],
      ro: ['Am tendința să vreau să-mi asum totul cap-coadă. E grozav pentru livrare, mai puțin pentru a crește o echipă. Mentoratul m-a forțat să devin mai bun la a delega și a lăsa oamenii să-și găsească singuri drumul spre răspuns.'],
    },
  },
  {
    id: 'process', // REVIEW: partly invented, check it sounds like you
    keywords: ['how do you work', 'workflow', 'process', 'approach', 'methodolog', 'code review', 'collaborat', 'agile', 'scrum', 'cum lucrezi', 'proces', 'abordare', 'colabor'],
    answers: {
      en: ['I start from the requirement and the people behind it, not the code. Then: a small design up front, ship in slices behind a working version, tests and CI from day one, and automate whatever we do more than twice. Features go end to end with me, from stakeholder conversation to production, with QA in the loop.'],
      ro: ['Pornesc de la cerință și de la oamenii din spatele ei, nu de la cod. Apoi: un design mic la început, livrare pe bucăți peste o versiune funcțională, teste și CI din prima zi și automatizez orice facem de mai mult de două ori. Funcționalitățile trec cap-coadă prin mâna mea, de la discuția cu stakeholderii până în producție, cu QA implicat.'],
    },
  },
  {
    id: 'offtopic',
    keywords: ['joke', 'weather', 'meaning of life', 'banc', 'gluma', 'vremea', 'are you real', 'are you human', 'are you a bot', 'esti real', 'esti om', 'esti bot'],
    answers: {
      en: [`I'm the lounge version of Raul, here to talk engineering. For the real one, with jokes and all: ${mail}.`],
      ro: [`Sunt versiunea de lounge a lui Raul, aici ca să vorbim despre inginerie. Pentru cel real, cu tot cu glume: ${mail}.`],
    },
  },
];

/** When nothing matches well enough. */
export const FALLBACK: Record<Locale, string[]> = {
  en: [
    `Not sure I've got a good answer for that one. I can tell you about my **architecture** work, the **MDSSC rewrite**, my **AI tooling**, my **tech stack** or **why you should hire me**. Anything else: ${mail}.`,
    `Hmm, that's outside what I can answer here. Try asking about the rewrite, microfrontends, AI agents, testing or mentoring, or email me at ${mail}.`,
  ],
  ro: [
    `Nu cred că am un răspuns bun la asta. Îți pot povesti despre **arhitectură**, **rescrierea MDSSC**, **uneltele AI**, **stack-ul tehnic** sau **de ce să mă angajezi**. Pentru orice altceva: ${mail}.`,
    `Hmm, asta iese din ce pot răspunde aici. Întreabă-mă despre rescriere, microfrontends, agenți AI, testare sau mentorat, ori scrie-mi la ${mail}.`,
  ],
};

/** "Tell me more" on a topic with no further answers. */
export const NO_MORE: Record<Locale, string> = {
  en: `That's the gist of it. If you want the deep dive, I'm happy to walk through it properly: ${mail}.`,
  ro: `Cam asta e esența. Dacă vrei detalii în profunzime, le discutăm cu plăcere: ${mail}.`,
};
