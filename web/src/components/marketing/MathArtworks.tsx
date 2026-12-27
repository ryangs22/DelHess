/**
 * Ilustrações SVG vetoriais decorativas inspiradas em superfícies e campos matemáticos.
 * Geradas matematicamente com traços finos e baixa opacidade — zero Three.js ou raster.
 */

function projectIso(x: number, y: number, z: number, cx: number, cy: number, scale: number) {
  const px = cx + (x - y) * 0.866 * scale;
  const py = cy + (x + y) * 0.42 * scale - z * scale;
  return [Number(px.toFixed(1)), Number(py.toFixed(1))] as const;
}

/**
 * Hero: curvas de nível topográficas orgânicas (dois cumes e uma sela)
 * com discretos vetores de gradiente perpendiculares às isolinhas.
 */
export function TopographicContourArt() {
  const contourPaths = [
    // Cume principal (lado direito, assimétrico)
    "M 472 182 C 495 162, 535 166, 545 192 C 556 219, 526 242, 493 238 C 462 234, 449 202, 472 182 Z",
    "M 438 158 C 478 122, 558 124, 580 174 C 600 220, 560 272, 496 270 C 436 268, 400 194, 438 158 Z",
    "M 398 136 C 455 82, 578 78, 616 148 C 648 208, 608 294, 520 302 C 446 310, 396 270, 366 226 C 344 194, 362 170, 398 136 Z",
    // Envoltório conectando cume principal e elevação secundária (região de sela)
    "M 318 112 C 386 58, 522 36, 618 96 C 698 146, 672 288, 568 336 C 478 378, 392 344, 316 300 C 266 271, 212 284, 172 252 C 128 216, 134 148, 194 128 C 244 111, 272 148, 318 112 Z",
    "M 118 296 C 92 222, 92 126, 182 88 C 254 58, 306 72, 372 48 C 476 10, 618 18, 692 98 C 756 168, 728 326, 612 380 C 510 428, 386 410, 290 364 C 224 332, 146 376, 118 296 Z",
    // Elevação secundária (esquerda/centro)
    "M 188 180 C 204 164, 232 168, 240 188 C 248 210, 224 228, 200 222 C 178 216, 172 196, 188 180 Z",
    "M 160 162 C 190 132, 246 134, 266 172 C 282 204, 256 248, 210 248 C 166 248, 134 190, 160 162 Z",
    // Curvas abertas nos limites externos
    "M 52 246 C 36 162, 86 64, 196 36 C 278 15, 344 26, 422 8",
    "M 76 356 C 148 394, 228 378, 306 414 C 412 464, 574 470, 698 386",
    "M 456 468 C 562 490, 676 446, 756 364",
  ];

  // Vetores de gradiente discretos apontando na direção de subida (normais às curvas)
  const gradientVectors: [number, number, number, number][] = [
    [418, 218, 439, 212],
    [486, 286, 492, 262],
    [572, 128, 554, 148],
    [354, 152, 376, 166],
    [522, 76, 514, 102],
    [262, 218, 244, 208],
    [164, 132, 182, 152],
    [608, 254, 584, 244],
  ];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 760 480"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-60 dark:opacity-50"
      fill="none"
    >
      <defs>
        <linearGradient id="delhess-topo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--accent-soft)" stopOpacity="0.48" />
          <stop offset="55%" stopColor="var(--accent-warm)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--accent-soft)" stopOpacity="0.12" />
        </linearGradient>
      </defs>

      {contourPaths.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="url(#delhess-topo-grad)"
          strokeWidth={i < 3 ? "1.15" : i < 6 ? "0.95" : "0.75"}
          strokeDasharray={i >= 8 ? "5 6" : undefined}
        />
      ))}

      {/* Vetores de gradiente ∇f perpendiculares às curvas de nível */}
      <g stroke="var(--accent-warm)" strokeOpacity="0.38" strokeWidth="1.1">
        {gradientVectors.map(([x1, y1, x2, y2], idx) => {
          const angle = Math.atan2(y2 - y1, x2 - x1);
          const head = 4.5;
          const ax1 = x2 - head * Math.cos(angle - Math.PI / 6);
          const ay1 = y2 - head * Math.sin(angle - Math.PI / 6);
          const ax2 = x2 - head * Math.cos(angle + Math.PI / 6);
          const ay2 = y2 - head * Math.sin(angle + Math.PI / 6);
          return (
            <g key={idx}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} />
              <polyline points={`${ax1.toFixed(1)},${ay1.toFixed(1)} ${x2},${y2} ${ax2.toFixed(1)},${ay2.toFixed(1)}`} />
            </g>
          );
        })}
      </g>

      {/* Marcador discreto do ponto de máximo local */}
      <circle cx="508" cy="202" r="2.2" fill="var(--accent-soft)" fillOpacity="0.45" />
      <circle cx="212" cy="194" r="1.8" fill="var(--accent-warm)" fillOpacity="0.4" />
    </svg>
  );
}

/**
 * Seção Princípio: paraboloide hiperbólico z = 0.28(x² - y²) em wireframe isométrico.
 */
export function SaddleWireframeArt({ className }: { className?: string }) {
  const lines: string[] = [];
  const range = 2.0;
  const steps = 10;
  const samples = 24;
  const cx = 210;
  const cy = 148;
  const scale = 54;

  for (let i = 0; i <= steps; i++) {
    const fixed = -range + (2 * range * i) / steps;
    const ptsU: string[] = [];
    const ptsV: string[] = [];
    for (let j = 0; j <= samples; j++) {
      const t = -range + (2 * range * j) / samples;
      const [ux, uy] = projectIso(fixed, t, 0.24 * (fixed * fixed - t * t), cx, cy, scale);
      ptsU.push(`${j === 0 ? "M" : "L"}${ux} ${uy}`);
      const [vx, vy] = projectIso(t, fixed, 0.24 * (t * t - fixed * fixed), cx, cy, scale);
      ptsV.push(`${j === 0 ? "M" : "L"}${vx} ${vy}`);
    }
    lines.push(ptsU.join(" "));
    lines.push(ptsV.join(" "));
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 290"
      className={className}
      fill="none"
    >
      <g stroke="var(--accent-soft)" strokeOpacity="0.26" strokeWidth="0.85">
        {lines.map((d, idx) => (
          <path key={idx} d={d} />
        ))}
      </g>
      <circle cx={cx} cy={cy} r="2.5" fill="var(--accent-warm)" fillOpacity="0.5" />
    </svg>
  );
}

/**
 * Seção Visualização 3D: toroide paramétrico em wireframe matemático exato.
 */
export function TorusWireframeArt({ className }: { className?: string }) {
  const R = 1.55;
  const r = 0.62;
  const cx = 210;
  const cy = 145;
  const scale = 68;
  const tilt = 0.58;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);

  const project = (u: number, v: number) => {
    const x = (R + r * Math.cos(v)) * Math.cos(u);
    const y = (R + r * Math.cos(v)) * Math.sin(u);
    const z = r * Math.sin(v);
    const yRot = y * cosT - z * sinT;
    const zRot = y * sinT + z * cosT;
    const persp = 4.6 / (4.6 - zRot * 0.35);
    return [
      Number((cx + x * scale * persp).toFixed(1)),
      Number((cy + yRot * scale * persp).toFixed(1)),
    ] as const;
  };

  const meridians: string[] = [];
  for (let i = 0; i < 20; i++) {
    const u = (i / 20) * Math.PI * 2;
    const pts: string[] = [];
    for (let j = 0; j <= 28; j++) {
      const v = (j / 28) * Math.PI * 2;
      const [px, py] = project(u, v);
      pts.push(`${j === 0 ? "M" : "L"}${px} ${py}`);
    }
    meridians.push(pts.join(" "));
  }

  const parallels: string[] = [];
  for (let j = 0; j < 10; j++) {
    const v = (j / 10) * Math.PI * 2;
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const u = (i / 48) * Math.PI * 2;
      const [px, py] = project(u, v);
      pts.push(`${i === 0 ? "M" : "L"}${px} ${py}`);
    }
    parallels.push(pts.join(" "));
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 290"
      className={className}
      fill="none"
    >
      <g stroke="var(--accent-soft)" strokeOpacity="0.28" strokeWidth="0.75">
        {meridians.map((d, i) => (
          <path key={`m-${i}`} d={d} />
        ))}
      </g>
      <g stroke="var(--accent-warm)" strokeOpacity="0.2" strokeWidth="0.7">
        {parallels.map((d, i) => (
          <path key={`p-${i}`} d={d} />
        ))}
      </g>
    </svg>
  );
}

/**
 * Seção Módulos do MVP: malha cartesiana levemente deformada e linhas de fluxo.
 */
export function VectorFlowArt({ className }: { className?: string }) {
  const curves: string[] = [];
  const rows = 7;
  for (let r = 0; r < rows; r++) {
    const baseY = 40 + r * 42;
    const pts: string[] = [];
    for (let x = 0; x <= 640; x += 24) {
      const norm = x / 640;
      const wave =
        Math.sin(norm * Math.PI * 2 + r * 0.35) * 16 +
        Math.cos(norm * Math.PI * 1.15 - r * 0.25) * 9;
      pts.push(`${x === 0 ? "M" : "L"}${x} ${(baseY + wave).toFixed(1)}`);
    }
    curves.push(pts.join(" "));
  }

  const vertical: string[] = [];
  for (let c = 0; c <= 12; c++) {
    const baseX = c * 54;
    const pts: string[] = [];
    for (let y = 0; y <= 340; y += 20) {
      const shift = Math.sin((y / 340) * Math.PI + c * 0.4) * 11;
      pts.push(`${y === 0 ? "M" : "L"}${(baseX + shift).toFixed(1)} ${y}`);
    }
    vertical.push(pts.join(" "));
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 640 340"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      fill="none"
    >
      <g stroke="var(--accent-soft)" strokeOpacity="0.18" strokeWidth="0.8">
        {curves.map((d, i) => (
          <path key={`h-${i}`} d={d} />
        ))}
      </g>
      <g stroke="var(--accent-warm)" strokeOpacity="0.11" strokeWidth="0.65">
        {vertical.map((d, i) => (
          <path key={`v-${i}`} d={d} />
        ))}
      </g>
    </svg>
  );
}
