import React from 'react';
import { Link } from 'react-router-dom';
import { topics } from '../topics/registry';
import { CATEGORY_LABELS } from '../sim/types';
import type { Category } from '../sim/types';

const CATEGORY_ORDER: Category[] = [
  'przeszukiwanie-gry',
  'csp-logika-planowanie',
  'uczenie-klasyczne',
  'sieci-neuronowe-uwaga',
  'rl-llm-rag',
];

const CATEGORY_ICON: Record<Category, string> = {
  'przeszukiwanie-gry':     '🔍',
  'csp-logika-planowanie':  '🧩',
  'uczenie-klasyczne':      '📊',
  'sieci-neuronowe-uwaga':  '🧠',
  'rl-llm-rag':             '🤖',
};

export function IndexPage() {
  const grouped = CATEGORY_ORDER.map(cat => ({
    cat,
    label: CATEGORY_LABELS[cat],
    icon: CATEGORY_ICON[cat],
    items: topics.filter(t => t.meta.category === cat),
  }));

  return (
    <div className="index-page">
      <header className="index-header">
        <h1>AIKE / SIiIW — Algorytmy</h1>
        <p>Interaktywne animacje i symulacje algorytmów z wykładów AI. Kliknij temat, aby uruchomić.</p>
      </header>

      {grouped.map(({ cat, label, icon, items }) =>
        items.length > 0 ? (
          <section key={cat} className="category-section">
            <h2>
              <span className="category-icon">{icon}</span>
              {label}
            </h2>
            <div className="topic-grid">
              {items.map(t => (
                <Link key={t.meta.slug} to={`/temat/${t.meta.slug}`} className="topic-card">
                  <span className="topic-card-id">{t.meta.id}</span>
                  <span className="topic-card-title">{t.meta.title}</span>
                  <span className="topic-card-summary">{t.meta.summary}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null
      )}

      {topics.length === 0 && (
        <p className="empty-note">Brak tematów. Agenci dodają je do <code>src/topics/</code>.</p>
      )}
    </div>
  );
}
