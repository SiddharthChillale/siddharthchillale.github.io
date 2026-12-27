/**
 * Who Siddharth is, as data. /me and the home page both read this, so a job
 * or a certificate is changed in one place.
 */

export interface TimelineEra {
  org: string;
  period: string;
  rows: { title: string; detail: string }[];
}

export const timeline: TimelineEra[] = [
  {
    org: 'IncubXperts',
    period: '2024-Now',
    rows: [
      { title: 'Senior Software Engineer, AI & Full-Stack', detail: 'Pune, Maharashtra' },
      {
        title: 'Onboarding Agent · Gamma · Notisphere · CRIA',
        detail: 'Multi-agent orchestration, proposal automation, medical recalls, impact analysis',
      },
    ],
  },
  {
    org: 'CodersData LLC',
    period: '2023–24',
    rows: [
      { title: 'Data Management Analyst', detail: 'Remote — Python, Power BI' },
      { title: 'Dashboards and ETL automation', detail: 'Cut manual reporting by 40%' },
    ],
  },
  {
    org: 'University at Buffalo',
    period: '2022–23',
    rows: [
      { title: 'Backend Developer', detail: 'Node.js, Express, MySQL' },
      {
        title: '20+ REST APIs, led a team of four',
        detail: '25+ code reviews, 20+ PR merges',
      },
    ],
  },
  {
    org: 'MS Computer Science',
    period: '2021–23',
    rows: [
      { title: 'University at Buffalo, SUNY', detail: 'OS, distributed systems, databases' },
    ],
  },
  {
    org: 'ShiP.py',
    period: '2020',
    rows: [{ title: 'Teaching Assistant', detail: 'Learning to Py — Texas A&M' }],
  },
  {
    org: 'B.Tech, Computer Science',
    period: '2017–21',
    rows: [
      {
        title: 'IIIT Tiruchirappalli',
        detail: 'Databases, parallel algorithms, compilers',
      },
    ],
  },
];

export const selectedWork = [
  {
    title: 'Onboarding Agent',
    when: '2026',
    blurb: 'Multi-agent orchestrator, in progress.',
    stack: [],
  },
  {
    title: 'Gamma',
    when: '2026',
    blurb:
      'AI proposal engine that ranks prospects and drafts personalised outreach, cutting manual release effort by ~80%.',
    stack: ['Next.js', 'Openrouter', 'AWS'],
  },
  {
    title: 'Notisphere',
    when: '2025–26',
    blurb:
      'Medical recall platform moving supplier-to-provider notices off paper, with AI document parsing and entity resolution.',
    stack: ['Vue', 'ASP.NET Core', 'AWS Bedrock'],
  },
  {
    title: 'CRIA',
    when: '2025',
    blurb:
      'Change-request impact analyzer over Jira, Confluence and code — 2nd place, IncubXperts AI Hackathon 2025.',
    stack: ['FastAPI', 'CrewAI', 'Pinecone'],
  },
  {
    title: 'TeamAssign',
    when: '2023',
    blurb: 'JWT auth and role-based access, containerised, CI/CD into ECR and EC2.',
    stack: ['Node', 'PostgreSQL', 'AWS'],
  },
];

export const stack = [
  { group: 'languages', items: ['Python', 'TypeScript', 'C#', 'SQL'] },
  { group: 'data', items: ['PostgreSQL', 'MongoDB'] },
  { group: 'cloud', items: ['Docker', 'AWS', 'Azure'] },
  {
    group: 'domains',
    items: ['AI engineering & agents', 'Full-stack development', 'Cloud infrastructure', 'Agentic RAG & retrieval'],
  },
];

export const certifications = [
  { name: 'AWS Solutions Architect — Associate', issued: 'Sep 2026' },
  { name: 'Claude Certified Architect — Professional', issued: 'Aug 2026' },
  { name: 'Certified SAFe® Practitioner', issued: 'Jan 2026' },
  { name: 'AWS Cloud Practitioner', issued: 'Jul 2023' },
  { name: 'Deep Learning Specialization', issued: '2020' },
  { name: 'Machine Learning — Stanford', issued: '2020' },
];
