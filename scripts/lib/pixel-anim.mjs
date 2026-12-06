// Briques communes des visuels de saison (avatars et bannières) : dessins en pixels,
// mouvements périodiques et encodage GIF. Un élément animé est décrit une seule fois ;
// le même modèle donne la version fixe, l'animation CSS et les images du GIF.
import gifenc from 'gifenc';
const { GIFEncoder, quantize, applyPalette } = gifenc;

export const TAU = Math.PI * 2;

export const rect = ([x, y, w, h], fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;

/** Un dessin en grille devient des rectangles (pixels voisins de même couleur fusionnés par ligne). */
export function sprite(rows, px, x0, y0, colors) {
  x0 = Math.round(x0); y0 = Math.round(y0); // pas de demi-pixel : évite les liserés entre lignes
  const out = [];
  rows.forEach((row, j) => {
    let i = 0;
    while (i < row.length) {
      const c = row[i];
      if (c === '.' || !colors[c]) { i++; continue; }
      let k = i;
      while (k < row.length && row[k] === c) k++;
      out.push(`<rect x="${x0 + i * px}" y="${y0 + j * px}" width="${(k - i) * px}" height="${px}" fill="${colors[c]}"/>`);
      i = k;
    }
  });
  return out.join('');
}

export const disc = (rad) => {
  const rows = [];
  for (let j = -rad; j < rad; j++) {
    let row = '';
    for (let i = -rad; i < rad; i++) row += (i + 0.5) ** 2 + (j + 0.5) ** 2 <= rad * rad ? 'X' : '.';
    rows.push(row);
  }
  return rows;
};
/** Croissant de lune : disque moins un disque décalé vers le haut à gauche. */
export const crescent = () => disc(5).map((row, j) => row.split('').map((c, i) => (c === 'X' && (i - 2.2) ** 2 + (j - 3) ** 2 > 22 ? 'X' : '.')).join(''));

export const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
export const BAT = ['X.........X', 'XX..X.X..XX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '...X...X...'];
export const FLAKE = ['..X..', 'X.X.X', '.XXX.', 'X.X.X', '..X..'];
export const SPARK = ['.X.', 'XXX', '.X.'];
export const EGG = ['..XX..', '.XXXX.', 'XAAAAX', 'XXXXXX', 'BBBBBB', 'XXXXXX', '.XXXX.', '..XX..'];

/** Mouvements (u ∈ [0,1), périodiques) → { x, y, rot, s, sy, o }. */
export const M = {
  fall: (dy, sway = 0, spin = 0) => (u) => ({ y: -dy / 2 + dy * u, x: sway * Math.sin(TAU * u * 2), rot: spin * u }),
  rise: (dy, sway = 0) => (u) => ({ y: dy / 2 - dy * u, x: sway * Math.sin(TAU * u), o: u < 0.15 ? u / 0.15 : u > 0.75 ? (1 - u) / 0.25 : 1 }),
  bob: (amp) => (u) => ({ y: amp * Math.sin(TAU * u) }),
  drift: (amp) => (u) => ({ x: amp * Math.sin(TAU * u) }),
  flap: (amp) => (u) => ({ y: amp * Math.sin(TAU * u), sy: 0.55 + 0.45 * Math.abs(Math.cos(TAU * u * 3)) }),
  twinkle: () => (u) => ({ o: 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(TAU * u)) }),
  flicker: () => (u) => ({ o: 0.75 + 0.25 * Math.sin(TAU * u * 3) * Math.sin(TAU * u * 5 + 1) }),
  burst: () => (u) => ({ s: 0.25 + 1.0 * (1 - (1 - u) ** 3), o: u < 0.12 ? u / 0.12 : Math.max(0, 1 - (u - 0.12) / 0.7) }),
  pulse: () => (u) => {
    const b = (c) => Math.exp(-(((u - c) / 0.05) ** 2));
    return { s: 1 + 0.16 * b(0.15) + 0.1 * b(0.32) };
  },
  wobble: (deg) => (u) => ({ rot: deg * Math.sin(TAU * u) }),
};

/** Élément animé : contenu SVG, centre de transformation, mouvement, décalage de phase, pose fixe. */
export const A = (svg, cx, cy, motion, phase = 0, still = 0.35) => ({ svg, cx, cy, motion, phase, still });

export const pose = (el, u) => ({ x: 0, y: 0, rot: 0, s: 1, sy: 1, o: 1, ...el.motion(((u + el.phase) % 1 + 1) % 1) });
export const transformAt = (el, m) =>
  `translate(${(el.cx + m.x).toFixed(2)} ${(el.cy + m.y).toFixed(2)}) rotate(${m.rot.toFixed(2)}) scale(${m.s.toFixed(3)} ${(m.s * m.sy).toFixed(3)}) translate(${-el.cx} ${-el.cy})`;

/** Éléments à l'instant u (u = null : chacun à sa pose fixe). */
export const placed = (anims, u = null) =>
  anims.map((el) => {
    const m = pose(el, u === null ? el.still - el.phase : u);
    return `<g transform="${transformAt(el, m)}" opacity="${m.o.toFixed(3)}">${el.svg}</g>`;
  }).join('');

/** Animation CSS (images clés échantillonnées sur le même mouvement), coupée si le visiteur demande moins de mouvement. */
export function cssAnimated(anims, loopS, N = 40) {
  const css = anims.map((el, i) => {
    const kf = [];
    for (let k = 0; k <= N; k++) {
      const m = { x: 0, y: 0, rot: 0, s: 1, sy: 1, o: 1, ...el.motion(k === N ? 0.99999 : k / N) };
      kf.push(`${((k / N) * 100).toFixed(2)}%{transform:translate(${m.x.toFixed(2)}px,${m.y.toFixed(2)}px) rotate(${m.rot.toFixed(2)}deg) scale(${m.s.toFixed(3)},${(m.s * m.sy).toFixed(3)});opacity:${m.o.toFixed(3)}}`);
    }
    return `@keyframes a${i}{${kf.join('')}}.a${i}{transform-origin:${el.cx}px ${el.cy}px;animation:a${i} ${loopS}s linear ${(-el.phase * loopS).toFixed(3)}s infinite}`;
  }).join('');
  const reduced = `@media (prefers-reduced-motion:reduce){${anims.map((_, i) => `.a${i}`).join(',')}{animation:none}}`;
  return `<style>${css}${reduced}</style>` + anims.map((el, i) => `<g class="a${i}">${el.svg}</g>`).join('');
}

/** GIF en boucle avec une palette commune à toutes les images (pas de scintillement des couleurs). */
export function encodeGif(frames, w, h, fps, { alpha = false } = {}) {
  const sample = Buffer.concat(frames.filter((_, i) => i % 6 === 0));
  const palette = quantize(new Uint8Array(sample), 256, alpha ? { format: 'rgba4444', oneBitAlpha: true } : { format: 'rgb565' });
  const format = alpha ? 'rgba4444' : 'rgb565';
  const transparentIndex = alpha ? palette.findIndex((c) => c[3] === 0) : -1;
  const gif = GIFEncoder();
  frames.forEach((px) => {
    const index = applyPalette(new Uint8Array(px), palette, format);
    gif.writeFrame(index, w, h, { palette, delay: 1000 / fps, repeat: 0, transparent: transparentIndex >= 0, transparentIndex: Math.max(0, transparentIndex) });
  });
  gif.finish();
  return gif.bytes();
}
