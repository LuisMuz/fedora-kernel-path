import { glossary, labs, weeks, type Week } from '../content';
import type { AppState, CardState } from './store';

export const ratingLabels = ['Unfamiliar', 'Recognize', 'Explain & inspect', 'Apply & troubleshoot'] as const;
export const ratingHelp = [
  'I cannot yet explain the concept.',
  'I can describe the idea after reading notes.',
  'I can explain it from memory and inspect it on Fedora.',
  'I can complete a lab, diagnose a failure, explain trade-offs and document the result.',
] as const;

export function weekChecklistKey(week: number, i: number) {
  return `check:week:${week}:${i}`;
}

/** Progress of a week: checklist items + its labs + the "week complete" flag. */
export function weekProgress(s: AppState, w: Week): { done: number; total: number; complete: boolean } {
  let done = 0;
  const total = w.checklist.length + w.labs.length;
  w.checklist.forEach((_, i) => s.completed[weekChecklistKey(w.week, i)] && done++);
  w.labs.forEach((l) => s.completed[`lab:${l}`] && done++);
  return { done, total, complete: !!s.completed[`week:${w.week}`] };
}

export function overallProgress(s: AppState) {
  const complete = weeks.filter((w) => s.completed[`week:${w.week}`]).length;
  const labsDone = labs.filter((l) => s.completed[`lab:${l.id}`]).length;
  return { weeksComplete: complete, weeksTotal: weeks.length, labsDone, labsTotal: labs.length };
}

export function nextWeek(s: AppState): Week {
  return weeks.find((w) => !s.completed[`week:${w.week}`]) ?? weeks[weeks.length - 1];
}

/** Suggest a lab: first incomplete lab of the next week, else the first incomplete lab overall. */
export function todaysLab(s: AppState) {
  const w = nextWeek(s);
  const fromWeek = w.labs.map((id) => labs.find((l) => l.id === id)!).find((l) => l && !s.completed[`lab:${l.id}`]);
  return fromWeek ?? labs.find((l) => !s.completed[`lab:${l.id}`]) ?? null;
}

// ── Flashcards (Leitner system) built from the glossary

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic?: string;
  kind: 'definition' | 'distinction';
}

export const flashcards: Flashcard[] = glossary.flatMap((g) => {
  const cards: Flashcard[] = [{ id: `def:${g.id}`, front: g.term, back: g.definition, topic: g.topic, kind: 'definition' }];
  if (g.distinction) cards.push({ id: `dist:${g.id}`, front: `How is ${g.term} different from a related idea?`, back: g.distinction, topic: g.topic, kind: 'distinction' });
  return cards;
});

const INTERVALS = [0, 1, 3, 7, 16]; // days per Leitner box

export function addDays(iso: string, days: number) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function nextCardState(prev: CardState | undefined, knew: boolean, todayIso: string): CardState {
  const box = knew ? Math.min(4, (prev?.box ?? 0) + 1) : 0;
  return { box, due: addDays(todayIso, INTERVALS[box]) };
}

export function dueCards(s: AppState, todayIso: string, topic?: string): Flashcard[] {
  return flashcards.filter((c) => (!topic || c.topic === topic) && (!s.cards[c.id] || s.cards[c.id].due <= todayIso));
}
