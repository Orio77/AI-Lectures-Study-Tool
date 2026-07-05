import type React from 'react';

export type Category =
  | 'przeszukiwanie-gry'
  | 'csp-logika-planowanie'
  | 'uczenie-klasyczne'
  | 'sieci-neuronowe-uwaga'
  | 'rl-llm-rag';

export const CATEGORY_LABELS: Record<Category, string> = {
  'przeszukiwanie-gry': 'Przeszukiwanie i gry (wyk1–2)',
  'csp-logika-planowanie': 'CSP, logika i planowanie (wyk3–5)',
  'uczenie-klasyczne': 'Klasyczne uczenie maszynowe (wyk6, wyk8, lec7)',
  'sieci-neuronowe-uwaga': 'Sieci neuronowe i uwaga (lec9)',
  'rl-llm-rag': 'Uczenie ze wzmocnieniem, LLM i RAG (lec10–12)',
};

export interface Step<S> {
  state: S;
  narration: string;
  caption?: string;
}

export interface Scenario<S> {
  id: string;
  title: string;
  description?: string;
  build: () => Step<S>[];
  render: (state: S, prev: S | undefined) => React.ReactNode;
}

export interface TopicMeta {
  id: string;
  slug: string;
  title: string;
  category: Category;
  summary: string;
}

export interface TopicModule {
  meta: TopicMeta;
  theory: React.ReactNode;
  scenarios: Scenario<any>[];
}
