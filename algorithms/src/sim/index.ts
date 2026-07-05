// Shared simulation engine — re-exported for convenience in topic modules
export type { TopicModule, Scenario, Step, Category, TopicMeta } from './types';
export { CATEGORY_LABELS } from './types';
export { useSimulation } from './useSimulation';
export type { SimState } from './useSimulation';
export { TopicPage } from './TopicPage';
export { Stage } from './Stage';
export { Controls } from './Controls';
export { Narration } from './Narration';
export { Tex } from './Tex';

// Primitives
export { ProcessNode } from './primitives/ProcessNode';
export type { NodeStatus } from './primitives/ProcessNode';
export { Lifeline } from './primitives/Lifeline';
export { MessageArrow } from './primitives/MessageArrow';
export type { ArrowVariant } from './primitives/MessageArrow';
export { ClockBadge } from './primitives/ClockBadge';
export { StateBadge } from './primitives/StateBadge';
export type { StateVariant } from './primitives/StateBadge';
export { GridNode } from './primitives/GridNode';
export { GridLink } from './primitives/GridLink';
export { Legend } from './primitives/Legend';
