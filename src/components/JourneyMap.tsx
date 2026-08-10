import { useState } from 'react';

const GRAPH: Record<string, string[]> = {
  A: ['B', 'C'],
  B: ['D', 'E'],
  C: ['F', 'G'],
  D: ['H'],
  E: ['H'],
  F: ['I'],
  G: ['I'],
  H: ['J'],
  I: ['J'],
  J: [],
};

const EDGES: [string, string][] = [
  ['A', 'B'], ['A', 'C'],
  ['B', 'D'], ['B', 'E'],
  ['C', 'F'], ['C', 'G'],
  ['D', 'H'], ['E', 'H'],
  ['F', 'I'], ['G', 'I'],
  ['H', 'J'], ['I', 'J'],
];

const NODE_POS: Record<string, { x: number; y: number }> = {
  A: { x: 220, y:  45 },
  B: { x: 110, y: 135 },
  C: { x: 330, y: 135 },
  D: { x:  50, y: 255 },
  E: { x: 160, y: 255 },
  F: { x: 280, y: 255 },
  G: { x: 390, y: 255 },
  H: { x: 110, y: 375 },
  I: { x: 330, y: 375 },
  J: { x: 220, y: 465 },
};

const R = 26;
const W = 440;
const H_SVG = 510;

export default function JourneyMap() {
  const [path, setPath] = useState<string[]>([]);
  const [frontier, setFrontier] = useState<Set<string>>(new Set(['A']));

  function handleClick(id: string) {
    if (!frontier.has(id)) return;
    setPath(prev => [...prev, id]);
    setFrontier(new Set(GRAPH[id]));
  }

  function reset() {
    setPath([]);
    setFrontier(new Set(['A']));
  }

  function nodeStatus(id: string): 'selected' | 'frontier' | 'inactive' {
    if (path.includes(id)) return 'selected';
    if (frontier.has(id)) return 'frontier';
    return 'inactive';
  }

  function edgeStyle(from: string, to: string): { stroke: string; strokeWidth: number; strokeDasharray?: string } {
    const fromSelected = path.includes(from);
    const toSelected = path.includes(to);
    const toFrontier = frontier.has(to);

    if (fromSelected && toSelected) {
      return { stroke: '#f0c040', strokeWidth: 3 };
    }
    if (fromSelected && toFrontier) {
      return { stroke: '#6090ff', strokeWidth: 2 };
    }
    return { stroke: '#555', strokeWidth: 1, strokeDasharray: '5 4' };
  }

  function nodeStyle(id: string): React.CSSProperties {
    const status = nodeStatus(id);
    const pos = NODE_POS[id];

    const base: React.CSSProperties = {
      position: 'absolute',
      left: pos.x - R,
      top: pos.y - R,
      width: R * 2,
      height: R * 2,
      borderRadius: '50%',
      fontWeight: 'bold',
      fontSize: '15px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 0,
      transition: 'background-color 0.2s, opacity 0.2s',
    };

    if (status === 'selected') {
      return { ...base, backgroundColor: '#f0c040', color: '#1a1a2e', border: '3px solid #fff', cursor: 'default', opacity: 1 };
    }
    if (status === 'frontier') {
      return { ...base, backgroundColor: '#3a6fff', color: '#fff', border: '2px solid #8ab4ff', cursor: 'pointer', opacity: 1 };
    }
    return { ...base, backgroundColor: '#2a2a3a', color: '#666', border: '1px solid #444', cursor: 'not-allowed', opacity: 0.45 };
  }

  const completed = path.includes('J');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px', fontFamily: 'var(--sans)' }}>
      <h3 style={{ margin: '0 0 16px', color: 'var(--text-h)' }}>Journey Map</h3>

      <div style={{ position: 'relative', width: W, height: H_SVG }}>
        <svg
          style={{ position: 'absolute', top: 0, left: 0, width: W, height: H_SVG, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          {EDGES.map(([from, to]) => {
            const { stroke, strokeWidth, strokeDasharray } = edgeStyle(from, to);
            return (
              <line
                key={`${from}-${to}`}
                x1={NODE_POS[from].x}
                y1={NODE_POS[from].y}
                x2={NODE_POS[to].x}
                y2={NODE_POS[to].y}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
              />
            );
          })}
        </svg>

        {Object.keys(NODE_POS).map(id => {
          const status = nodeStatus(id);
          const clickable = status === 'frontier';
          return (
            <button
              key={id}
              style={nodeStyle(id)}
              onClick={() => handleClick(id)}
              disabled={!clickable}
              aria-pressed={status === 'selected'}
              aria-label={`Node ${id}${status === 'selected' ? ' (selected)' : status === 'frontier' ? ' (available)' : ' (locked)'}`}
            >
              {id}
            </button>
          );
        })}
      </div>

      <div style={{ marginTop: '12px', display: 'flex', gap: '16px', alignItems: 'center', fontSize: '14px', color: 'var(--text)' }}>
        <span>
          {completed
            ? `Complete: ${path.join(' → ')}`
            : path.length > 0
              ? `Path: ${path.join(' → ')} →  ?`
              : 'Click A to begin'}
        </span>
        <button
          onClick={reset}
          style={{ padding: '4px 14px', fontSize: '13px', cursor: 'pointer' }}
        >
          Reset
        </button>
      </div>

      <div style={{ marginTop: '10px', display: 'flex', gap: '20px', fontSize: '12px', color: 'var(--text)' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: '50%', backgroundColor: '#f0c040' }} />
          Selected
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: '50%', backgroundColor: '#3a6fff' }} />
          Available
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: '50%', backgroundColor: '#2a2a3a', border: '1px solid #444' }} />
          Locked
        </span>
      </div>
    </div>
  );
}
