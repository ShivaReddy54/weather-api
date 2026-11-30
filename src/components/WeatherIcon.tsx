/**
 * Small hand-drawn stroke icons for the weather categories — no icon library,
 * no external requests. 24×24, currentColor strokes.
 */

import type { WeatherCategory } from '../lib/weatherCodes';

const CLOUD = 'M17.5 17.5H9a5.5 5.5 0 1 1 5.27-7h1.23a3.5 3.5 0 1 1 0 7Z';

function Sun({ cx = 12, cy = 12, r = 4 }: { cx?: number; cy?: number; r?: number }) {
  const rays = [
    [cx, cy - r - 2.2, cx, cy - r - 0.6],
    [cx, cy + r + 0.6, cx, cy + r + 2.2],
    [cx - r - 2.2, cy, cx - r - 0.6, cy],
    [cx + r + 0.6, cy, cx + r + 2.2, cy],
  ];
  const diag = 0.7 * r + 1.1;
  const inner = 0.7 * r + 0.2;
  const diagonals = [
    [cx - diag, cy - diag, cx - inner, cy - inner],
    [cx + inner, cy + inner, cx + diag, cy + diag],
    [cx - diag, cy + diag, cx - inner, cy + inner],
    [cx + inner, cy - inner, cx + diag, cy - diag],
  ];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} />
      {[...rays, ...diagonals].map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
      ))}
    </g>
  );
}

function Cloud({ d = CLOUD }: { d?: string }) {
  return <path d={d} />;
}

function Drops({ count = 3, y = 19 }: { count?: number; y?: number }) {
  const xs = [8.5, 12, 15.5];
  return (
    <g>
      {xs.slice(0, count).map((x, i) => (
        <line key={i} x1={x} y1={y - 1} x2={x - 0.8} y2={y + 1.6} />
      ))}
    </g>
  );
}

export function WeatherIcon({ category, size = 24, className }: {
  category: WeatherCategory;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {category === 'clear' && <Sun cx={12} cy={12} r={4} />}
      {category === 'partly' && (
        <g>
          <Sun cx={16} cy={7} r={2.6} />
          <Cloud d="M16.5 19.5H8a4.5 4.5 0 1 1 4.31-5.75h1.19a2.88 2.88 0 1 1 0 5.75Z" />
        </g>
      )}
      {category === 'cloudy' && <Cloud />}
      {category === 'fog' && (
        <g>
          <Cloud d="M16.5 15.5H8a4.5 4.5 0 1 1 4.31-5.75h1.19a2.88 2.88 0 1 1 0 5.75Z" />
          <line x1={6} y1={18.5} x2={18} y2={18.5} />
          <line x1={8.5} y1={21.5} x2={15.5} y2={21.5} />
        </g>
      )}
      {category === 'drizzle' && (
        <g>
          <Cloud d="M16.5 16.5H8a4.5 4.5 0 1 1 4.31-5.75h1.19a2.88 2.88 0 1 1 0 5.75Z" />
          <line x1={9} y1={19.5} x2={8.6} y2={20.8} />
          <line x1={13} y1={19.5} x2={12.6} y2={20.8} />
        </g>
      )}
      {category === 'rain' && (
        <g>
          <Cloud d="M16.5 16.5H8a4.5 4.5 0 1 1 4.31-5.75h1.19a2.88 2.88 0 1 1 0 5.75Z" />
          <Drops count={3} y={20.5} />
        </g>
      )}
      {category === 'snow' && (
        <g>
          <Cloud d="M16.5 16.5H8a4.5 4.5 0 1 1 4.31-5.75h1.19a2.88 2.88 0 1 1 0 5.75Z" />
          <circle cx={8.5} cy={20} r={0.4} />
          <circle cx={12} cy={21} r={0.4} />
          <circle cx={15.5} cy={20} r={0.4} />
        </g>
      )}
      {category === 'thunder' && (
        <g>
          <Cloud d="M16.5 16.5H8a4.5 4.5 0 1 1 4.31-5.75h1.19a2.88 2.88 0 1 1 0 5.75Z" />
          <path d="M12.5 17.5 11 20.5h2.5L12 23.5" />
        </g>
      )}
    </svg>
  );
}
