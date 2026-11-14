import MiniSearch from 'minisearch';
import {
  cases,
  commands,
  diagrams,
  glossary,
  interview,
  labs,
  resources,
  topics,
  weeks,
  type Difficulty,
} from '../content';

export type DocType = 'week' | 'topic' | 'lab' | 'glossary' | 'command' | 'resource' | 'question' | 'case' | 'diagram';

export interface SearchDoc {
  id: string;
  type: DocType;
  title: string;
  text: string;
  href: string;
  /** Key used for completion filtering, if this item can be completed. */
  progressKey?: string;
  weeks: number[];
  difficulty?: Difficulty;
  format?: string;
  topics: string[];
}

export const docTypeLabel: Record<DocType, string> = {
  week: 'Lesson',
  topic: 'Topic',
  lab: 'Lab',
  glossary: 'Glossary',
  command: 'Command',
  resource: 'Resource',
  question: 'Interview question',
  case: 'Case study',
  diagram: 'Diagram',
};

/** Build search documents from the shared content data (no duplication). */
export function buildDocs(): SearchDoc[] {
  const docs: SearchDoc[] = [];
  for (const w of weeks)
    docs.push({
      id: `week:${w.week}`, type: 'week', title: `Week ${w.week}: ${w.title}`, href: `#/weeks/${w.week}`, progressKey: `week:${w.week}`,
      text: [w.summary, ...w.objectives, ...w.concepts.map((c) => `${c.title} ${c.body} ${c.deeper ?? ''}`), w.mentalModel].join(' '),
      weeks: [w.week], difficulty: w.difficulty, topics: w.topics,
    });
  for (const t of topics)
    docs.push({
      id: `topic:${t.id}`, type: 'topic', title: t.title, href: `#/topics/${t.id}`, progressKey: `topic:${t.id}`,
      text: [t.definition, t.why, t.whereItFits, t.explanation, t.deeper ?? '', t.misconception.myth, t.misconception.reality].join(' '),
      weeks: t.weeks, difficulty: t.difficulty, topics: [t.id],
    });
  for (const l of labs)
    docs.push({
      id: `lab:${l.id}`, type: 'lab', title: l.title, href: `#/labs/${l.id}`, progressKey: `lab:${l.id}`,
      text: [l.goal, l.skills, ...l.steps.map((s) => `${s.title} ${s.observe} ${(s.commands ?? []).map((c) => c.code).join(' ')}`)].join(' '),
      weeks: l.weeks, topics: l.topics,
    });
  for (const g of glossary)
    docs.push({
      id: `glossary:${g.id}`, type: 'glossary', title: g.term, href: `#/glossary?term=${g.id}`,
      text: [g.definition, ...(g.aliases ?? []), g.distinction ?? ''].join(' '), weeks: [], topics: g.topic ? [g.topic] : [],
    });
  for (const c of commands)
    docs.push({
      id: `command:${c.id}`, type: 'command', title: c.cmd, href: `#/commands?cmd=${c.id}`,
      text: [c.purpose, c.explain ?? '', c.group].join(' '), weeks: [], topics: [],
    });
  for (const r of resources)
    docs.push({
      id: `resource:${r.id}`, type: 'resource', title: r.title, href: `#/resources?r=${r.id}`,
      text: [r.publisher, r.summary, ...r.tags].join(' '), weeks: [], difficulty: r.difficulty, format: r.format, topics: r.tags,
    });
  for (const q of interview)
    docs.push({
      id: `question:${q.id}`, type: 'question', title: q.q, href: `#/interview?q=${q.id}`,
      text: [q.answer, q.misconception, ...q.followUps].join(' '), weeks: [], difficulty: q.level, topics: q.topic ? [q.topic] : [],
    });
  for (const c of cases)
    docs.push({
      id: `case:${c.id}`, type: 'case', title: c.title, href: `#/cases/${c.id}`, progressKey: `case:${c.id}`,
      text: [c.symptoms, c.environment, c.method].join(' '), weeks: [], difficulty: c.difficulty, topics: c.topics,
    });
  for (const d of diagrams)
    docs.push({
      id: `diagram:${d.id}`, type: 'diagram', title: `Diagram: ${d.title}`, href: `#/diagrams/${d.id}`,
      text: [d.summary, d.textAlternative].join(' '), weeks: [], topics: d.topics,
    });
  // Attach weeks to items through topics so filtering by week is useful everywhere.
  const topicWeeks = new Map(topics.map((t) => [t.id, t.weeks]));
  for (const d of docs) if (!d.weeks.length) d.weeks = [...new Set(d.topics.flatMap((t) => topicWeeks.get(t) ?? []))];
  return docs;
}

let index: MiniSearch<SearchDoc> | null = null;
let allDocs: SearchDoc[] = [];

export function getIndex() {
  if (!index) {
    allDocs = buildDocs();
    index = new MiniSearch<SearchDoc>({
      fields: ['title', 'text'],
      storeFields: ['id'],
      searchOptions: { boost: { title: 3 }, prefix: true, fuzzy: 0.15, combineWith: 'AND' },
    });
    index.addAll(allDocs);
  }
  return { index, docs: allDocs };
}

export function search(query: string): SearchDoc[] {
  const { index: idx, docs } = getIndex();
  const q = query.trim();
  if (!q) return [];
  const byId = new Map(docs.map((d) => [d.id, d]));
  let hits = idx.search(q);
  if (!hits.length) hits = idx.search(q, { combineWith: 'OR' });
  return hits.map((h) => byId.get(h.id as string)!).filter(Boolean);
}
