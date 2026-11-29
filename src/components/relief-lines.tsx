type Peak = { x: number; y: number; rings: number; step: number; phase: number };

const PEAKS: Peak[] = [
  { x: 330, y: 40, rings: 11, step: 17, phase: 0.4 },
  { x: 40, y: 230, rings: 10, step: 16, phase: 2.1 },
  { x: 190, y: 150, rings: 4, step: 13, phase: 4.0 },
];

const POINTS_PER_RING = 56;

function ring(cx: number, cy: number, radius: number, phase: number, k: number) {
  const n = POINTS_PER_RING;
  const points = Array.from({ length: n }, (_, i) => {
    const angle = (i / n) * Math.PI * 2;
    const wave = 1 + 0.13 * Math.sin(3 * angle + phase + k * 0.35) + 0.07 * Math.sin(5 * angle - phase * 1.7) + 0.05 * Math.cos(2 * angle + k * 0.6);
    return [cx + Math.cos(angle) * radius * wave * 1.18, cy + Math.sin(angle) * radius * wave * 0.86] as const;
  });
  const midpoint = (p: readonly number[], q: readonly number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const fmt = (v: number) => v.toFixed(1);
  const start = midpoint(points[n - 1], points[0]);
  let path = `M${fmt(start[0])} ${fmt(start[1])}`;
  for (let i = 0; i < n; i++) {
    const m = midpoint(points[i], points[(i + 1) % n]);
    path += `Q${fmt(points[i][0])} ${fmt(points[i][1])} ${fmt(m[0])} ${fmt(m[1])}`;
  }
  return path + "Z";
}

const PATHS = PEAKS.flatMap((p) => Array.from({ length: p.rings }, (_, k) => ring(p.x, p.y, 10 + k * p.step, p.phase, k)));

export function ReliefLines({ className = "", color = "#FFFFFF", opacity = 0.22 }: { className?: string; color?: string; opacity?: number }) {
  return (
    <svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <g fill="none" stroke={color} strokeOpacity={opacity} strokeWidth={1.1}>
        {PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}
