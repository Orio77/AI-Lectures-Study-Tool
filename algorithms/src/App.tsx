import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { IndexPage } from './pages/IndexPage';
import { TopicPage } from './sim/TopicPage';
import { topics } from './topics/registry';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<IndexPage />} />
        {topics.map(t => (
          <Route
            key={t.meta.slug}
            path={`/temat/${t.meta.slug}`}
            element={<TopicPage module={t} />}
          />
        ))}
        <Route
          path="*"
          element={
            <div style={{ padding: '48px 32px', fontFamily: 'system-ui' }}>
              <h2>Nie znaleziono tematu</h2>
              <a href="/">← Wróć do strony głównej</a>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
