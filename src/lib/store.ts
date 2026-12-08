import { useSyncExternalStore } from 'react';

/**
 * Local-only persistence. Everything the learner creates (progress, ratings,
 * notes, bookmarks, journal, flashcard state, quiz history, interview answers)
 * lives in this one localStorage key. Nothing is sent to any server.
 */
export const STORAGE_KEY = 'lsl:v1';
export const SCHEMA_VERSION = 1;

export type Rating = 0 | 1 | 2 | 3;
export type ThemePref = 'system' | 'light' | 'dark';

export interface JournalEntry {
  id: string;
  date: string;
  title: string;
  environment: string;
  commands: string;
  observations: string;
  conclusion: string;
  links: string;
}

export interface OpenQuestion {
  id: string;
  text: string;
  created: string;
  resolved: boolean;
}

export interface InterviewState {
  answer: string;
  assess: { explain: boolean; inspect: boolean; implement: boolean; troubleshoot: boolean };
}

export interface CardState {
  box: number; // Leitner box 0..4
  due: string; // ISO date (yyyy-mm-dd)
}

export interface AppState {
  version: number;
  completed: Record<string, boolean>;
  ratings: Record<string, Rating>;
  notes: Record<string, string>;
  bookmarks: { href: string; title: string; added: string }[];
  recent: { href: string; title: string; at: string }[];
  cards: Record<string, CardState>;
  quizHistory: { at: string; scope: string; score: number; total: number }[];
  questions: OpenQuestion[];
  journal: JournalEntry[];
  interview: Record<string, InterviewState>;
  caseProgress: Record<string, { stage: number; picks: number[]; revealed: boolean }>;
  env: Record<string, string>;
  settings: { theme: ThemePref };
}

export function emptyState(): AppState {
  return {
    version: SCHEMA_VERSION,
    completed: {},
    ratings: {},
    notes: {},
    bookmarks: [],
    recent: [],
    cards: {},
    quizHistory: [],
    questions: [],
    journal: [],
    interview: {},
    caseProgress: {},
    env: {},
    settings: { theme: 'system' },
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Validate and normalise untrusted data (from localStorage or an imported
 * file). Unknown keys are dropped; wrong types are replaced by defaults.
 * Returns null when the input is not recognisably a Linux Systems Lab export.
 */
export function sanitize(input: unknown): AppState | null {
  if (!isRecord(input)) return null;
  if (typeof input.version !== 'number' || input.version > SCHEMA_VERSION) return null;
  const base = emptyState();
  const str = (v: unknown, max = 50_000) => (typeof v === 'string' ? v.slice(0, max) : '');
  const out: AppState = { ...base };

  if (isRecord(input.completed)) for (const [k, v] of Object.entries(input.completed)) if (v === true) out.completed[k] = true;
  if (isRecord(input.ratings))
    for (const [k, v] of Object.entries(input.ratings)) if (v === 0 || v === 1 || v === 2 || v === 3) out.ratings[k] = v;
  if (isRecord(input.notes)) for (const [k, v] of Object.entries(input.notes)) if (typeof v === 'string' && v) out.notes[k] = str(v);
  if (Array.isArray(input.bookmarks))
    out.bookmarks = input.bookmarks
      .filter(isRecord)
      .filter((b) => typeof b.href === 'string' && b.href.startsWith('#/'))
      .map((b) => ({ href: str(b.href, 300), title: str(b.title, 300), added: str(b.added, 40) }));
  if (Array.isArray(input.recent))
    out.recent = input.recent
      .filter(isRecord)
      .filter((b) => typeof b.href === 'string' && b.href.startsWith('#/'))
      .slice(0, 12)
      .map((b) => ({ href: str(b.href, 300), title: str(b.title, 300), at: str(b.at, 40) }));
  if (isRecord(input.cards))
    for (const [k, v] of Object.entries(input.cards))
      if (isRecord(v) && typeof v.box === 'number' && typeof v.due === 'string')
        out.cards[k] = { box: Math.max(0, Math.min(4, Math.floor(v.box))), due: str(v.due, 10) };
  if (Array.isArray(input.quizHistory))
    out.quizHistory = input.quizHistory
      .filter(isRecord)
      .filter((h) => typeof h.score === 'number' && typeof h.total === 'number')
      .slice(-200)
      .map((h) => ({ at: str(h.at, 40), scope: str(h.scope, 80), score: h.score as number, total: h.total as number }));
  if (Array.isArray(input.questions))
    out.questions = input.questions
      .filter(isRecord)
      .map((q) => ({ id: str(q.id, 40) || crypto.randomUUID(), text: str(q.text, 2000), created: str(q.created, 40), resolved: q.resolved === true }))
      .filter((q) => q.text);
  if (Array.isArray(input.journal))
    out.journal = input.journal.filter(isRecord).map((j) => ({
      id: str(j.id, 40) || crypto.randomUUID(),
      date: str(j.date, 40),
      title: str(j.title, 300),
      environment: str(j.environment, 2000),
      commands: str(j.commands),
      observations: str(j.observations),
      conclusion: str(j.conclusion),
      links: str(j.links, 4000),
    }));
  if (isRecord(input.interview))
    for (const [k, v] of Object.entries(input.interview))
      if (isRecord(v)) {
        const a = isRecord(v.assess) ? v.assess : {};
        out.interview[k] = {
          answer: str(v.answer),
          assess: { explain: a.explain === true, inspect: a.inspect === true, implement: a.implement === true, troubleshoot: a.troubleshoot === true },
        };
      }
  if (isRecord(input.caseProgress))
    for (const [k, v] of Object.entries(input.caseProgress))
      if (isRecord(v) && typeof v.stage === 'number' && Array.isArray(v.picks))
        out.caseProgress[k] = { stage: v.stage, picks: v.picks.filter((p): p is number => typeof p === 'number'), revealed: v.revealed === true };
  if (isRecord(input.env)) for (const [k, v] of Object.entries(input.env)) if (typeof v === 'string') out.env[k] = str(v, 500);
  if (isRecord(input.settings) && (input.settings.theme === 'light' || input.settings.theme === 'dark' || input.settings.theme === 'system'))
    out.settings = { theme: input.settings.theme };
  return out;
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return sanitize(JSON.parse(raw)) ?? emptyState();
  } catch {
    return emptyState();
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();
let storageOk = true;

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    storageOk = true;
  } catch {
    storageOk = false;
  }
}

export function getState(): AppState {
  return state;
}

export function isStorageAvailable(): boolean {
  return storageOk;
}

export function update(fn: (draft: AppState) => AppState): void {
  state = fn(state);
  persist();
  listeners.forEach((l) => l());
}

export function replaceState(next: AppState): void {
  update(() => next);
}

export function resetState(): void {
  const theme = state.settings.theme;
  update(() => ({ ...emptyState(), settings: { theme } }));
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

// Keep several open tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
}

export function useAppState<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state));
}

// ── Convenience actions

export const today = () => new Date().toISOString().slice(0, 10);

export function setCompleted(key: string, done: boolean) {
  update((s) => {
    const completed = { ...s.completed };
    if (done) completed[key] = true;
    else delete completed[key];
    return { ...s, completed };
  });
}

export function setRating(key: string, r: Rating) {
  update((s) => ({ ...s, ratings: { ...s.ratings, [key]: r } }));
}

export function setNote(key: string, text: string) {
  update((s) => {
    const notes = { ...s.notes };
    if (text) notes[key] = text;
    else delete notes[key];
    return { ...s, notes };
  });
}

export function toggleBookmark(href: string, title: string) {
  update((s) => {
    const exists = s.bookmarks.some((b) => b.href === href);
    return {
      ...s,
      bookmarks: exists ? s.bookmarks.filter((b) => b.href !== href) : [{ href, title, added: new Date().toISOString() }, ...s.bookmarks],
    };
  });
}

export function recordVisit(href: string, title: string) {
  update((s) => {
    if (s.recent[0]?.href === href) return s;
    const recent = [{ href, title, at: new Date().toISOString() }, ...s.recent.filter((r) => r.href !== href)].slice(0, 12);
    return { ...s, recent };
  });
}

export function setTheme(theme: ThemePref) {
  update((s) => ({ ...s, settings: { ...s.settings, theme } }));
}

export function exportJSON(): string {
  return JSON.stringify({ ...state, exportedAt: new Date().toISOString(), app: 'linux-systems-lab' }, null, 2);
}
