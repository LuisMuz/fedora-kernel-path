/**
 * Content schema for Linux Systems Lab.
 *
 * All curriculum content lives in `src/content/*` as typed data. UI components
 * read from these structures; search, glossary flashcards, quizzes and the
 * command reference are generated from the same records so nothing is
 * duplicated by hand.
 *
 * Rich text fields use a deliberately small Markdown subset (see
 * `src/components/Prose.tsx`): paragraphs, `- ` bullet lists, `1. ` ordered
 * lists, **bold**, *emphasis*, `code`, and [links](https://…) or
 * [internal links](#/topics/elf-linking).
 */

export type LayerId =
  | 'hardware'
  | 'kernel'
  | 'userspace'
  | 'integration'
  | 'build'
  | 'packaging'
  | 'operations';

export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

/** Risk classification shown on every command and lab. */
export type Risk = 'read-only' | 'low-risk' | 'state-changing' | 'high-risk';

export type CommandGroup =
  | 'process'
  | 'memory'
  | 'storage'
  | 'network'
  | 'systemd'
  | 'dbus'
  | 'hardware'
  | 'security'
  | 'binary'
  | 'packaging'
  | 'containers'
  | 'boot';

export interface Layer {
  id: LayerId;
  order: number;
  name: string;
  short: string;
  responsibilities: string[];
  interfaces: string[];
  diagnostics: string[];
  dependsOn: string;
  examples: string[];
  topics: string[];
}

/** A command as shown in a lesson, lab or the command reference. */
export interface Command {
  id: string;
  cmd: string;
  purpose: string;
  group: CommandGroup;
  risk: Risk;
  /** Line-by-line or flag-by-flag explanation. */
  explain?: string;
  /** Short note on what to expect (kind of output, never machine-specific output). */
  observe?: string;
  platform?: string;
  /** Package that provides the command on Fedora, when not installed by default. */
  pkg?: string;
  needsRoot?: boolean;
  rollback?: string;
  /** Whether the agent ran/validated this command on the reference machine. */
  tested?: boolean;
}

export interface Concept {
  title: string;
  /** Beginner-level explanation. */
  body: string;
  /** Optional deeper detail, shown in a collapsible block. */
  deeper?: string;
}

export interface Comparison {
  id: string;
  a: string;
  b: string;
  rows: { aspect: string; a: string; b: string }[];
  takeaway: string;
}

export interface CheckQuestion {
  q: string;
  /** Hint that points at the reasoning without giving the answer. */
  hint: string;
  answer: string;
}

export interface QuizItem {
  id: string;
  week?: number;
  topic?: string;
  q: string;
  choices: string[];
  correct: number;
  hint: string;
  explanation: string;
}

export interface Week {
  week: number;
  slug: string;
  part: 1 | 2 | 3 | 4;
  title: string;
  summary: string;
  hours: string;
  estimatedMinutes: number;
  difficulty: Difficulty;
  layer: LayerId;
  objectives: string[];
  prerequisites: { week?: number; topic?: string; note: string }[];
  topics: string[];
  concepts: Concept[];
  vocabulary: string[]; // glossary ids
  mentalModel: string;
  diagramId?: string;
  comparisons?: string[];
  commands: { command: string; note?: string }[]; // command ids
  labs: string[]; // lab ids
  expected: string[];
  mistakes: { mistake: string; fix: string }[];
  checkpoint: CheckQuestion[];
  resources: string[]; // resource ids
  checklist: string[];
}

export interface Topic {
  id: string;
  number: number;
  title: string;
  layer: LayerId;
  difficulty: Difficulty;
  weeks: number[];
  definition: string;
  why: string;
  whereItFits: string;
  interactions: { with: string; how: string }[];
  explanation: string;
  deeper?: string;
  example: string;
  exampleCode?: string;
  diagnostics: string[]; // command ids
  misconception: { myth: string; reality: string };
  distroNotes?: string;
  glossary: string[];
  related: string[];
  diagramId?: string;
  resources: string[];
}

export interface LabStep {
  title: string;
  /** Text shown before the commands. Use for warnings. */
  intro?: string;
  warning?: string;
  commands?: { code: string; explain: string; risk: Risk; lang?: string }[];
  /** File contents to create, e.g. a C program or unit file. */
  file?: { path: string; lang: string; content: string };
  observe: string;
}

export interface Lab {
  id: string;
  title: string;
  weeks: number[];
  topics: string[];
  goal: string;
  skills: string;
  deliverable: string;
  prerequisites: string[];
  environment: string;
  minutes: number;
  risk: Risk;
  vmRequired: boolean;
  safeLabBanner?: string;
  optional?: boolean;
  testedOn: string;
  steps: LabStep[];
  conclusions: string[];
  cleanup: { explain: string; code?: string }[];
  reflection: string[];
}

export interface GlossaryEntry {
  id: string;
  term: string;
  aliases?: string[];
  layer: LayerId;
  definition: string;
  /** A distinction worth drilling in flashcards (optional). */
  distinction?: string;
  related: string[]; // glossary ids
  topic?: string;
  refs?: string[]; // resource ids
}

export type ResourceFormat =
  | 'docs'
  | 'book'
  | 'video'
  | 'post'
  | 'specification'
  | 'course'
  | 'code repository'
  | 'zine';

export type ResourceCategory =
  | 'official'
  | 'fedora'
  | 'books'
  | 'tutorials'
  | 'videos'
  | 'blogs'
  | 'source';

export interface Resource {
  id: string;
  title: string;
  url: string;
  publisher: string;
  format: ResourceFormat;
  category: ResourceCategory;
  tags: string[];
  difficulty: Difficulty;
  /** Only set when the price model is known from the source itself. */
  cost: 'free' | 'paid' | 'unknown';
  summary: string;
  /** For videos: speaker, event and date as stated by the hosting page. */
  video?: { speaker: string; event: string; date: string; staleNote?: string };
  fromGuide?: boolean;
}

export interface VerificationRecord {
  id: string;
  url: string;
  status: number | null;
  finalUrl: string | null;
  pageTitle: string | null;
  ok: boolean;
  checked: string;
  note?: string;
}

export interface InterviewQuestion {
  id: string;
  area: 'kernel' | 'runtimes' | 'integration' | 'security' | 'packaging' | 'containers';
  level: Difficulty;
  kind: 'short' | 'diagram' | 'scenario' | 'trade-off';
  q: string;
  hint: string;
  answer: string;
  demonstrates: string[];
  misconception: string;
  followUps: string[];
  topic?: string;
  diagramId?: string;
}

export interface CaseOption {
  label: string;
  verdict: 'best' | 'useful' | 'premature' | 'unsafe';
  why: string;
}

export interface CaseStage {
  prompt: string;
  /** Evidence revealed when the stage starts. */
  clue?: string;
  options: CaseOption[];
}

export interface TroubleCase {
  id: string;
  title: string;
  topics: string[];
  difficulty: Difficulty;
  symptoms: string;
  environment: string;
  firstAction: { action: string; code?: string; reveals: string };
  stages: CaseStage[];
  solution: string;
  verify: string;
  otherCauses: string[];
  method: string;
}

export interface DiagramNode {
  id: string;
  label: string;
  sub?: string;
  layer: LayerId;
  detail: string;
  /** Optional caveat for conceptual simplifications. */
  caveat?: string;
  inspect?: string;
}

export interface Diagram {
  id: string;
  title: string;
  summary: string;
  /** Lanes are rendered in order; each lane is a row/column of nodes. */
  lanes: { title?: string; nodes: DiagramNode[] }[];
  /** Sequence of node ids for step-through mode. Defaults to lane order. */
  sequence?: string[];
  textAlternative: string;
  caveats?: string;
  topics: string[];
}

export interface CapstoneStage {
  id: string;
  title: string;
  goal: string;
  tasks: string[];
  evidence: string;
  commands?: string[];
  acceptance: string[];
  links: string[]; // internal hrefs
}
