import React from 'react';
import { motion } from 'framer-motion';

export type GameTreeNodeStatus =
  | 'unvisited'   // algorytm NIGDY nie wszedł do tego węzła — brak jakiejkolwiek wartości
  | 'active'      // algorytm jest właśnie w tym węźle (aktualnie liczony)
  | 'evaluated'   // węzeł w pełni zbadany, ma ostateczną wartość
  | 'pruned';     // algorytm wszedł, policzył CZĘŚĆ dzieci, potem przerwał (wartość częściowa)

interface Props {
  x: number;
  y: number;
  player: 'MAX' | 'MIN' | 'LEAF';
  label: string;
  status: GameTreeNodeStatus;
  value?: number;          // wartość (pełna dla 'evaluated'/'active' liścia, częściowa dla 'pruned')
  alpha?: number;          // aktualne alfa w tym węźle (tylko węzły wewnętrzne)
  beta?: number;           // aktualne beta w tym węźle (tylko węzły wewnętrzne)
  r?: number;
}

const FILL: Record<GameTreeNodeStatus, string> = {
  unvisited: '#e2e8f0',
  active: '#3b82f6',
  evaluated: '#10b981',
  pruned: '#ef4444',
};

const STROKE: Record<GameTreeNodeStatus, string> = {
  unvisited: '#94a3b8',
  active: '#1d4ed8',
  evaluated: '#047857',
  pruned: '#b91c1c',
};

/**
 * Węzeł drzewa gry (minimax / alfa-beta).
 * Trzy jednoznacznie odróżnialne stany:
 *  - 'unvisited'  — wyszarzony, bez wartości, bez obwódki alfa/beta (algorytm tu nie wszedł)
 *  - 'pruned'     — czerwony, przekreślona/częściowa wartość (algorytm wszedł, przerwał)
 *  - 'evaluated'  — zielony, pełna wartość (algorytm skończył badanie)
 * 'active' (niebieski) oznacza węzeł właśnie przetwarzany.
 */
export function GameTreeNode({ x, y, player, label, status, value, alpha, beta, r = 22 }: Props) {
  const fill = FILL[status];
  const stroke = STROKE[status];
  const showValue = value !== undefined && status !== 'unvisited';
  const isPlayerNode = player === 'MAX' || player === 'MIN';

  return (
    <g>
      {/* kształt węzła: MAX = trójkąt (kwadrat obrócony wygląda gorzej niż okrąg) — używamy
          okręgu dla obu, a rozróżnienie MAX/MIN daje etykieta + kolor obwódki gracza */}
      <motion.circle
        cx={x} cy={y} r={r}
        animate={{ fill, stroke, opacity: status === 'unvisited' ? 0.55 : 1 }}
        transition={{ duration: 0.35 }}
        strokeWidth={status === 'active' ? 3 : 2}
        strokeDasharray={status === 'pruned' ? '4,3' : undefined}
      />

      {/* etykieta gracza (MAX/MIN) nad węzłem */}
      {isPlayerNode && (
        <text
          x={x} y={y - r - 8}
          textAnchor="middle" fontSize={10} fontWeight="bold"
          fill={player === 'MAX' ? '#1d4ed8' : '#b45309'}
          style={{ userSelect: 'none' }}
        >
          {player}
        </text>
      )}

      {/* nazwa węzła */}
      <text
        x={x} y={y - 3}
        textAnchor="middle" dominantBaseline="middle"
        fontSize={11} fontWeight="bold"
        fill={status === 'unvisited' ? '#64748b' : 'white'}
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {label}
      </text>

      {/* wartość węzła — jeśli 'pruned', pokazujemy ją jako CZĘŚCIOWĄ (z ~) żeby odróżnić
          od w pełni policzonej wartości */}
      {showValue && (
        <text
          x={x} y={y + 12}
          textAnchor="middle" dominantBaseline="middle"
          fontSize={11} fontWeight={status === 'pruned' ? 'normal' : 'bold'}
          fill="white"
          fontStyle={status === 'pruned' ? 'italic' : 'normal'}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {status === 'pruned' ? `~${value}` : value}
        </text>
      )}

      {/* "nigdy nie odwiedzone" — brak wartości, tylko znak zapytania blade */}
      {status === 'unvisited' && (
        <text
          x={x} y={y + 13}
          textAnchor="middle" dominantBaseline="middle"
          fontSize={11}
          fill="#94a3b8"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          ?
        </text>
      )}

      {/* przekreślenie dla obciętych — wizualny sygnał "porzucone w trakcie" */}
      {status === 'pruned' && (
        <line
          x1={x - r * 0.7} y1={y + r * 0.7}
          x2={x + r * 0.7} y2={y - r * 0.7}
          stroke="#7f1d1d" strokeWidth={2} opacity={0.7}
        />
      )}

      {/* alfa/beta — tylko dla węzłów wewnętrznych (MAX/MIN), gdy podane */}
      {isPlayerNode && (alpha !== undefined || beta !== undefined) && (
        <text
          x={x} y={y + r + 16}
          textAnchor="middle" fontSize={9.5}
          fill="#334155"
          style={{ userSelect: 'none' }}
        >
          {`α=${alpha !== undefined ? fmt(alpha) : '−∞'}  β=${beta !== undefined ? fmt(beta) : '+∞'}`}
        </text>
      )}
    </g>
  );
}

function fmt(n: number): string {
  if (n === Infinity) return '+∞';
  if (n === -Infinity) return '−∞';
  return String(n);
}
