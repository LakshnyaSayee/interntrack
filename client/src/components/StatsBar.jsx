import { STATUSES } from '../constants.js';

/** Count per status. Clicking a tile filters the list. */
export default function StatsBar({ stats, active, onSelect }) {
  if (!stats) return null;
  const tiles = [
    { label: 'All', value: '', count: stats.total },
    ...STATUSES.map((s) => ({ label: s, value: s, count: stats.byStatus[s] })),
  ];

  return (
    <nav className="stats" aria-label="Filter by status">
      {tiles.map((tile) => (
        <button
          key={tile.label}
          className={active === tile.value ? 'tile active' : 'tile'}
          aria-pressed={active === tile.value}
          onClick={() => onSelect(tile.value)}
        >
          <strong>{tile.count}</strong>
          <span>{tile.label}</span>
        </button>
      ))}
    </nav>
  );
}
