#!/usr/bin/env node
// Avatars de saison : Halloween, Noël, Nouvel an, Saint-Valentin, Pâques.
// Le monogramme ne change pas (géométrie de logo/static/tlf-avatar.svg) ; la saison passe par un décor
// en blocs autour de lui, l'ambiance du fond et, au besoin, le carré accent.
// Chaque décor animé est décrit une seule fois (mouvement en fonction du temps) : le même modèle
// produit la version fixe, le SVG animé (CSS) et le GIF (Discord).
// Usage : npm run build:saisons
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ROOT, png } from './lib/render.mjs';
import { TAU, rect as r, sprite, crescent, HEART, BAT, FLAKE, SPARK, EGG, M, A, placed, cssAnimated, encodeGif } from './lib/pixel-anim.mjs';

const OUT = path.join(ROOT, 'logo', 'saisons');
const S = 512;
const LOOP_S = 3; // durée d'une boucle
const FPS = 20; // GIF : 60 images, 50 ms chacune

// ─── Monogramme (coordonnées en px du carré 512, = translate(106 106) scale(2.5)) ───
const MONO = [
  [131, 131, 250, 40], // barre du T
  [236, 171, 40, 210], // fût du T
  [131, 216, 40, 165], // L vertical
  [171, 341, 55, 40], // pied du L
  [286, 216, 95, 40], // E haut
  [286, 296, 65, 40], // E milieu
];
const ACCENT = [341, 341, 40, 40];

// ─── Thèmes ───
const THEMES = {
  halloween: () => {
    const bg = '#160E20';
    const bat = (x, y, phase) => A(sprite(BAT, 4, x - 22, y - 10, { X: '#9A7BC4' }), x, y, M.flap(6), phase);
    return {
      bg,
      monogram: '#FFFFFF',
      back: [sprite(crescent(), 8, 392, 42, { X: '#F2E6C2' })],
      anim: [
        A(sprite(SPARK, 4, 74, 96, { X: '#F2E6C2' }), 80, 102, M.twinkle(), 0.1),
        A(sprite(SPARK, 4, 180, 52, { X: '#F2E6C2' }), 186, 58, M.twinkle(), 0.55),
        bat(300, 76, 0),
        bat(180, 100, 0.4),
        bat(446, 186, 0.7),
        // Araignée suspendue sous la barre du T, entre le L et le fût.
        A(`<rect x="203" y="150" width="2" height="74" fill="#C9BEDA"/>` +
          sprite(['X.X.X.X', '.XXXXX.', 'XXXXXXX', '.XXXXX.', 'X.X.X.X'], 4, 190, 222, { X: '#C9BEDA' }), 204, 230, M.bob(10), 0.2),
      ],
      accent: (x, y) => {
        // Citrouille : le carré orange devient une citrouille sculptée, tige verte, visage éclairé.
        const face = `<rect x="${x + 8}" y="${y + 10}" width="8" height="8" fill="#FFC94A"/><rect x="${x + 24}" y="${y + 10}" width="8" height="8" fill="#FFC94A"/>` +
          `<rect x="${x + 6}" y="${y + 24}" width="28" height="6" fill="#FFC94A"/><rect x="${x + 12}" y="${y + 24}" width="4" height="3" fill="#E8562A"/><rect x="${x + 24}" y="${y + 24}" width="4" height="3" fill="#E8562A"/>`;
        return {
          still: r([x, y, 40, 40], '#E8562A') + r([x + 16, y - 8, 8, 8], '#5C9A45') + face,
          anim: [A(face, x + 20, y + 20, M.flicker(), 0, 0.05)],
          base: r([x, y, 40, 40], '#E8562A') + r([x + 16, y - 8, 8, 8], '#5C9A45') + face.replace(/#FFC94A/g, '#7A2A10'),
        };
      },
    };
  },

  noel: () => {
    const hat = sprite([
      '........WW.',
      '.......RWW.',
      '......RR...',
      '.....RRR...',
      '...RRRRR...',
      '..RRRRRR...',
      '.RRRRRRRR..',
      'WWWWWWWWWWW',
    ], 8, 123, 67, { R: '#D9363E', W: '#F4F4F2' });
    const flakes = [[60, 0.0], [110, 0.35], [168, 0.7], [300, 0.15], [350, 0.5], [420, 0.85], [470, 0.25], [210, 0.6], [445, 0.05], [30, 0.45]];
    const bulbs = [[146, '#D9363E'], [170, '#FFC94A'], [196, '#6FB7E8'], [222, '#F4F4F2'], [292, '#FFC94A'], [318, '#D9363E'], [344, '#6FB7E8'], [370, '#FFC94A']];
    const sag = (x) => 176 + 6 * Math.sin(((x - 131) / 250) * Math.PI);
    return {
      bg: '#102A1F',
      monogram: '#FFFFFF',
      back: [
        // Guirlande sous la barre du T.
        `<path d="M131 176 Q 183 192 236 176 M276 176 Q 328 192 381 176" fill="none" stroke="#3E6B55" stroke-width="2"/>`,
        // Neige au sol.
        sprite(['........XXXX......XXXX..........XXXX......', '....XXXXXXXXXXXXXXXXXXXXXXXX..XXXXXXXXXXXX..', 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX', 'XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX'], 12, -8, 452, { X: '#E9F1EC' }),
      ],
      front: [hat],
      anim: [
        ...flakes.map(([x, p]) => A(sprite(FLAKE, 3, x - 7, 249, { X: '#FFFFFF' }), x, 256, M.fall(600, 10), p, p)),
        ...bulbs.map(([x, c], i) => A(`<rect x="${x - 5}" y="${sag(x) + 2}" width="10" height="12" fill="${c}"/>`, x, sag(x) + 8, M.twinkle(), i * 0.27)),
      ],
      accent: (x, y) => ({
        // Cadeau : ruban blanc et nœud.
        still: r([x, y, 40, 40], '#E8562A') + r([x + 18, y, 4, 40], '#F4F4F2') + r([x, y + 18, 40, 4], '#F4F4F2') +
          sprite(['XX.XX', 'X.X.X'], 4, x + 10, y - 8, { X: '#F4F4F2' }),
        anim: [],
      }),
    };
  },

  'nouvel-an': () => {
    const burst = (cx, cy, color, size) => {
      const rays = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        for (let d = 1; d <= 3; d++) {
          const px = cx + Math.cos(a) * d * size - 3, py = cy + Math.sin(a) * d * size - 3;
          rays.push(`<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="6" height="6" fill="${d === 3 ? '#FFFFFF' : color}"/>`);
        }
      }
      return rays.join('') + `<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" fill="#FFFFFF"/>`;
    };
    const confetti = [[50, '#FFC94A', 0], [95, '#E8562A', 0.4], [150, '#6FD3C7', 0.75], [205, '#FFFFFF', 0.2], [310, '#FFC94A', 0.6], [360, '#E8562A', 0.1], [410, '#6FD3C7', 0.5], [460, '#FFFFFF', 0.85], [480, '#FFC94A', 0.3], [25, '#6FD3C7', 0.65]];
    return {
      bg: '#0D1230',
      monogram: '#FFFFFF',
      back: [],
      anim: [
        A(burst(96, 92, '#FFC94A', 14), 96, 92, M.burst(), 0.0, 0.5),
        A(burst(420, 84, '#E8562A', 16), 420, 84, M.burst(), 0.34, 0.85),
        A(burst(446, 300, '#FF8FB1', 12), 446, 300, M.burst(), 0.67, 0.2),
        ...confetti.map(([x, c, p], i) => A(`<rect x="${x - 3}" y="251" width="6" height="10" fill="${c}"/>`, x, 256, M.fall(600, 12, i % 2 ? 360 : -360), p, p)),
      ],
      accent: (x, y) => ({
        still: r([x, y, 40, 40], '#E8562A'),
        anim: [A(sprite(SPARK, 4, x + 30, y - 18, { X: '#FFC94A' }), x + 36, y - 12, M.twinkle(), 0.3)],
      }),
    };
  },

  'saint-valentin': () => {
    const hearts = [[64, 200, '#FF7A9A', 5, 0], [96, 420, '#E63950', 4, 0.3], [430, 220, '#FFC2D1', 4, 0.55], [452, 420, '#FF7A9A', 5, 0.8], [190, 90, '#E63950', 4, 0.15], [330, 80, '#FFC2D1', 5, 0.65], [440, 110, '#E63950', 3, 0.4], [50, 330, '#FFC2D1', 3, 0.9]];
    return {
      bg: '#230C17',
      monogram: '#FFFFFF',
      back: [],
      anim: hearts.map(([x, y, c, px, p]) => A(sprite(HEART, px, x - 3.5 * px, y - 3 * px, { X: c }), x, y, M.rise(90, 6), p, 0.15 + 0.7 * p)),
      accent: (x, y) => {
        // Le carré accent passe au rouge et bat comme un cœur.
        const sq = r([x, y, 40, 40], '#E63950');
        return { still: '', anim: [A(sq, x + 20, y + 20, M.pulse(), 0, 0.6)] };
      },
    };
  },

  paques: () => {
    const egg = (x, y, body, a, b, phase) =>
      A(sprite(EGG, 6, x - 18, y - 48, { X: body, A: a, B: b }), x, y, M.wobble(9), phase);
    const grass = (x0, phase) => A(sprite(['.X..X', '.X.XX', 'XX.X.', 'X..X.'], 6, x0, 446, { X: '#5DA348' }), x0 + 15, 470, M.wobble(5), phase);
    return {
      bg: '#F1F5E6',
      monogram: '#111111',
      back: [
        sprite(['XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX'], 8, -8, 470, { X: '#7CC15F' }) +
          `<rect x="0" y="478" width="512" height="40" fill="#5DA348"/>`,
      ],
      anim: [
        ...[10, 70, 150, 230, 300, 400, 470].map((x, i) => grass(x, i * 0.21)),
        egg(64, 470, '#8EC5E8', '#F4F4F2', '#E8562A', 0),
        egg(452, 470, '#F6D365', '#E8562A', '#F4F4F2', 0.5),
        egg(300, 470, '#F4A6C0', '#F4F4F2', '#8EC5E8', 0.25),
        // Fleurs dans le haut.
        ...[[70, 90, 0], [440, 70, 0.33], [200, 60, 0.66]].map(([x, y, p]) =>
          A(sprite(['.P.', 'PYP', '.P.'], 6, x - 9, y - 9, { P: '#F4A6C0', Y: '#F6D365' }), x, y, M.wobble(15), p)),
      ],
      accent: (x, y) => ({ still: r([x, y, 40, 40], '#E8562A'), anim: [] }),
    };
  },
};

// ─── Composition ───
function build(name) {
  const t = THEMES[name]();
  const acc = t.accent(ACCENT[0], ACCENT[1]);
  const anims = [...(t.anim ?? []), ...(acc.anim ?? [])];
  const frame = (svgEls) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" width="${S}" height="${S}" role="img" aria-label="TLF Studio — ${name}">` +
    `<defs><clipPath id="c"><rect width="${S}" height="${S}" rx="96"/></clipPath></defs>` +
    `<g clip-path="url(#c)"><rect width="${S}" height="${S}" fill="${t.bg}"/>${(t.back ?? []).join('')}` +
    MONO.map((m) => r(m, t.monogram)).join('') + (acc.base ?? acc.still) + (t.front ?? []).join('') + svgEls + `</g></svg>`;

  const still = frame(placed(anims));
  const animated = frame(cssAnimated(anims, LOOP_S));
  const frames = [];
  for (let f = 0; f < LOOP_S * FPS; f++) frames.push(new Resvg(frame(placed(anims, f / (LOOP_S * FPS))), { fitTo: { mode: 'width', value: S } }).render().pixels);

  const base = path.join(OUT, `tlf-avatar-${name}`);
  writeFileSync(`${base}.svg`, still);
  writeFileSync(`${base}-512.png`, png(still, 512));
  writeFileSync(`${base}-anime.svg`, animated);
  writeFileSync(`${base}-anime-512.gif`, encodeGif(frames, S, S, FPS, { alpha: true }));
  return still;
}

mkdirSync(OUT, { recursive: true });
const order = ['halloween', 'noel', 'nouvel-an', 'saint-valentin', 'paques'];
const labels = { halloween: 'HALLOWEEN', noel: 'NOËL', 'nouvel-an': 'NOUVEL AN', 'saint-valentin': 'SAINT-VALENTIN', paques: 'PÂQUES' };
const stills = {};
for (const name of order) {
  stills[name] = build(name);
  console.log(`${name} → svg, png 512, svg animé, gif animé`);
}

// Planche de contrôle.
const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const cell = 220, gap = 28, W = order.length * cell + (order.length + 1) * gap;
const planche =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 330" width="${W}" height="330"><rect width="${W}" height="330" fill="#F4F4F2"/>` +
  order.map((n, i) => {
    const x = gap + i * (cell + gap);
    return `<svg x="${x}" y="40" width="${cell}" height="${cell}" viewBox="0 0 512 512">${inner(stills[n]).replace(/id="c"/, `id="c${i}"`).replace(/url\(#c\)/, `url(#c${i})`)}</svg>` +
      `<text x="${x + cell / 2}" y="${40 + cell + 40}" text-anchor="middle" font-family="Space Grotesk" font-weight="700" font-size="15" letter-spacing="3" fill="#111111">${labels[n]}</text>`;
  }).join('') + `</svg>`;
writeFileSync(path.join(OUT, 'planche.png'), png(planche, W));
console.log('planche.png');
