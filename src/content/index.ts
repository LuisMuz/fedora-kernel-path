import { topicsA } from './topics-a';
import { topicsB } from './topics-b';
import { weeksPart1 } from './weeks-1';
import { weeksPart2 } from './weeks-2';
import { weeksPart3 } from './weeks-3';
import { resources } from './resources';
import verification from './resource-verification.json';
import type { Resource, Topic, VerificationRecord, Week } from './types';

export * from './types';
export { layers, layerById } from './layers';
export { glossary, glossaryById } from './glossary';
export { commands, commandById, commandGroups, TESTED_ON, TESTED_DATE } from './commands';
export { labs, labById } from './labs';
export { diagrams, diagramById } from './diagrams';
export { cases, caseById } from './cases';
export { interview, interviewAreas } from './interview';
export { comparisons, comparisonById } from './comparisons';
export { quiz } from './quiz';
export * as capstone from './capstone';
export { resources, resourceById } from './resources';

export const topics: Topic[] = [...topicsA, ...topicsB].sort((a, b) => a.number - b.number);
export const topicById = new Map(topics.map((t) => [t.id, t]));

export const weeks: Week[] = [...weeksPart1, ...weeksPart2, ...weeksPart3].sort((a, b) => a.week - b.week);
export const weekByNumber = new Map(weeks.map((w) => [w.week, w]));

export const parts: Record<number, string> = {
  1: 'Operating-system and kernel foundations',
  2: 'Fedora userspace and system integration',
  3: 'Native development and distribution engineering',
  4: 'Containers, observability and integration',
};

const verificationById = new Map((verification as VerificationRecord[]).map((v) => [v.id, v]));

export function verificationFor(r: Resource): VerificationRecord | undefined {
  return verificationById.get(r.id);
}

export const verifiedResourceCount = resources.filter((r) => verificationById.get(r.id)?.ok).length;
