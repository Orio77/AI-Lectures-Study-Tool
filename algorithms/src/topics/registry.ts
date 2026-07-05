import type { TopicModule } from '../sim/types';

// Auto-discovers every topics/*/index.tsx — agents add topics without touching this file.
// Directories starting with _ (e.g. _template) are excluded.
const modules = import.meta.glob<{ default: TopicModule }>(
  ['./*/index.tsx', '!./_*/index.tsx'],
  { eager: true }
);

export const topics: TopicModule[] = (
  Object.values(modules) as Array<{ default: TopicModule }>
)
  .map(m => m.default)
  .filter(Boolean)
  .sort((a, b) => a.meta.id.localeCompare(b.meta.id, undefined, { numeric: true }));
