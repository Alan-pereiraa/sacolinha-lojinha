/*
 * Linhas de relevo (estilo mapa topográfico) para fundos decorativos.
 * Desenho gerado aqui mesmo, sem imagem: anéis ondulados em volta de alguns "picos".
 * É determinístico (sem aleatório), então o servidor e o navegador desenham igual.
 */

type Pico = { x: number; y: number; aneis: number; passo: number; fase: number };

const PICOS: Pico[] = [
  { x: 330, y: 40, aneis: 11, passo: 17, fase: 0.4 },
  { x: 40, y: 230, aneis: 10, passo: 16, fase: 2.1 },
  { x: 190, y: 150, aneis: 4, passo: 13, fase: 4.0 },
];

/** Um anel fechado e suave: raio que oscila com a soma de algumas ondas. */
function anel(cx: number, cy: number, r: number, fase: number, k: number) {
  const n = 56;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const ondula = 1 + 0.13 * Math.sin(3 * a + fase + k * 0.35) + 0.07 * Math.sin(5 * a - fase * 1.7) + 0.05 * Math.cos(2 * a + k * 0.6);
    return [cx + Math.cos(a) * r * ondula * 1.18, cy + Math.sin(a) * r * ondula * 0.86] as const;
  });
  // curva passando pelos pontos médios (fica arredondada)
  const meio = (p: readonly number[], q: readonly number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const f = (v: number) => v.toFixed(1);
  const inicio = meio(pts[n - 1], pts[0]);
  let d = `M${f(inicio[0])} ${f(inicio[1])}`;
  for (let i = 0; i < n; i++) {
    const m = meio(pts[i], pts[(i + 1) % n]);
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`;
  }
  return d + "Z";
}

const CAMINHOS = PICOS.flatMap((p) => Array.from({ length: p.aneis }, (_, k) => anel(p.x, p.y, 10 + k * p.passo, p.fase, k)));

export function LinhasRelevo({ className = "", cor = "#FFFFFF", opacidade = 0.22 }: { className?: string; cor?: string; opacidade?: number }) {
  return (
    <svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <g fill="none" stroke={cor} strokeOpacity={opacidade} strokeWidth={1.1}>
        {CAMINHOS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}
