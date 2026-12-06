#!/usr/bin/env node
// Bannières de saison du profil de TLF Bot (680 × 240, format Discord).
// Même idée que bannieres/tlf-bot-banniere-vagues : trois couches de vagues, ici aux couleurs de la saison,
// avec le décor des avatars de saison dans le ciel ou posé sur les vagues.
// Le coin bas gauche reste dégagé : Discord y pose l'avatar du bot.
// Usage : npm run build:bannieres-saisons
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { ROOT, png } from './lib/render.mjs';
import { TAU, sprite, crescent, disc, HEART, BAT, FLAKE, SPARK, EGG, M, A, placed, encodeGif } from './lib/pixel-anim.mjs';

const OUT = path.join(ROOT, 'bannieres', 'saisons');
const W = 680, H = 240;
const LOOP_S = 4;
const FPS = 20; // GIF : 80 images
const STILL_U = 0.15; // instant de la version fixe

// ─── Vagues : y = base + Σ amp·sin(2π·k·x/W + φ + c·sin(2πu + ψ)) — elles se balancent et bouclent. ───
const SHAPES = [
  { base: 118, comps: [[12, 1.3, 0.5, 0.7, 0], [6, 2.7, 1.2, 0.9, 1]] },
  { base: 152, comps: [[13, 1.1, 2.0, 0.8, 2], [7, 2.3, 0.3, 1.0, 0.5]] },
  { base: 186, comps: [[10, 1.6, 4.0, 0.9, 1.3], [6, 3.1, 2.2, 0.7, 3]] },
];
const waveY = (L, x, u) => L.base + L.comps.reduce((s, [a, k, phi, c, psi]) => s + a * Math.sin((TAU * k * x) / W + phi + c * Math.sin(TAU * u + psi)), 0);
const wavePath = (L, u, color) => {
  let d = `M-10 ${H + 10}`;
  for (let x = -10; x <= W + 10; x += 8) d += ` L${x} ${waveY(L, x, u).toFixed(1)}`;
  return `<path d="${d} L${W + 10} ${H + 10} Z" fill="${color}"/>`;
};
/** Objet posé sur la vague n (0 = fond, 2 = devant) à l'abscisse x ; draw(x, y) dessine avec la base en y. extra : mouvement en plus. */
const onWave = (n, x, draw, extra = () => ({})) => {
  const L = SHAPES[n];
  return { layer: n, el: A(draw(x, L.base + 4), x, L.base, (u) => ({ ...extra(u), y: waveY(L, x, u) - L.base }), 0, STILL_U) };
};

const PUMPKIN = ['...G...', '.OOOOO.', 'OOOOOOO', 'OOOOOOO', 'OOOOOOO', '.OOOOO.'];
const PINE = ['...X...', '..XXX..', '.XXXXX.', '..XXX..', '.XXXXX.', 'XXXXXXX', '...T...'];
const FLOWER = ['.P.', 'PYP', '.P.', '.S.', '.S.', '.S.'];
const CLOUD = ['..XXX...', '.XXXXXX.', 'XXXXXXXX'];

// ─── Thèmes : ciel, 3 couleurs de vagues, décor derrière les vagues (sky), posé dessus (riders), devant tout (over) ───
const THEMES = {
  halloween: () => ({
    bg: '#160E20',
    waves: ['#2B1A3D', '#3D2456', '#0B0610'],
    back: [sprite(crescent(), 6, 560, 18, { X: '#F2E6C2' })],
    sky: [
      ...[[60, 40, 0.1], [240, 70, 0.55], [420, 26, 0.3], [640, 104, 0.8], [500, 60, 0.45]].map(([x, y, p]) => A(sprite(SPARK, 4, x - 6, y - 6, { X: '#F2E6C2' }), x, y, M.twinkle(), p)),
      ...[[160, 52, 0], [330, 40, 0.4], [470, 84, 0.7]].map(([x, y, p]) => A(sprite(BAT, 4, x - 22, y - 10, { X: '#9A7BC4' }), x, y, M.flap(6), p)),
    ],
    riders: [260, 430, 600].flatMap((x) => {
      // Citrouille sur la vague de devant, visage éclairé qui vacille.
      const body = onWave(2, x, (cx, by) => sprite(PUMPKIN, 5, cx - 17.5, by - 30, { O: '#E8562A', G: '#5C9A45' }));
      const face = onWave(2, x, (cx, by) => sprite(['.Y.Y.', '.....', 'YYYYY'], 4, cx - 10, by - 20, { Y: '#FFC94A' }), M.flicker());
      return [body, face];
    }),
    over: [],
  }),

  noel: () => {
    // Guirlande en deux arcs le long du haut.
    const sag = (x) => { const t = x < 340 ? x / 340 : (x - 340) / 340; return 6 + 4 * 30 * t * (1 - t); };
    const bulbs = ['#D9363E', '#FFC94A', '#6FB7E8', '#F4F4F2'];
    return {
      bg: '#102A1F',
      waves: ['#1F4635', '#9DBFAE', '#EEF4F0'],
      back: [`<path d="M-10 6 Q 170 66 340 6 Q 510 66 690 6" fill="none" stroke="#3E6B55" stroke-width="2"/>`],
      sky: [40, 100, 160, 220, 280, 400, 460, 520, 580, 640].map((x, i) =>
        A(`<rect x="${x - 4}" y="${(sag(x) + 2).toFixed(1)}" width="8" height="10" fill="${bulbs[i % 4]}"/>`, x, sag(x) + 7, M.twinkle(), i * 0.27)),
      riders: [230, 300, 470, 560].map((x) => onWave(1, x, (cx, by) => sprite(PINE, 5, cx - 17.5, by - 35, { X: '#1E5A3A', T: '#6B4226' }))),
      over: [30, 75, 120, 170, 215, 260, 310, 355, 400, 450, 495, 540, 590, 635, 665].map((x, i) =>
        A(sprite(FLAKE, 3, x - 7, 113, { X: '#FFFFFF' }), x, 120, M.fall(300, 8), (i * 0.37) % 1, (i * 0.37) % 1)),
    };
  },

  'nouvel-an': () => {
    const burst = (cx, cy, color, size) => {
      const rays = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        for (let d = 1; d <= 3; d++)
          rays.push(`<rect x="${(cx + Math.cos(a) * d * size - 3).toFixed(1)}" y="${(cy + Math.sin(a) * d * size - 3).toFixed(1)}" width="6" height="6" fill="${d === 3 ? '#FFFFFF' : color}"/>`);
      }
      return rays.join('') + `<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" fill="#FFFFFF"/>`;
    };
    const colors = ['#FFC94A', '#E8562A', '#6FD3C7', '#FFFFFF'];
    return {
      bg: '#0D1230',
      waves: ['#1A2356', '#27327E', '#E8562A'],
      back: [],
      sky: [
        A(burst(130, 66, '#FFC94A', 13), 130, 66, M.burst(), 0.0, 0.5),
        A(burst(350, 50, '#6FD3C7', 15), 350, 50, M.burst(), 0.34, 0.85),
        A(burst(570, 76, '#FF8FB1', 13), 570, 76, M.burst(), 0.67, 0.2),
      ],
      riders: [],
      over: [20, 60, 105, 150, 200, 245, 290, 335, 385, 430, 475, 520, 565, 610, 650].map((x, i) =>
        A(`<rect x="${x - 3}" y="115" width="6" height="10" fill="${colors[i % 4]}"/>`, x, 120, M.fall(300, 10, i % 2 ? 360 : -360), (i * 0.41) % 1, (i * 0.41) % 1)),
    };
  },

  'saint-valentin': () => ({
    bg: '#230C17',
    waves: ['#4A1428', '#8E2240', '#E63950'],
    back: [],
    // Les cœurs sortent des vagues et montent.
    sky: [[40, '#FF7A9A', 4, 0], [110, '#FFC2D1', 3, 0.5], [190, '#E63950', 5, 0.2], [260, '#FF7A9A', 3, 0.7], [330, '#FFC2D1', 4, 0.35], [400, '#E63950', 3, 0.85], [470, '#FF7A9A', 5, 0.1], [540, '#FFC2D1', 3, 0.6], [600, '#E63950', 4, 0.3], [655, '#FF7A9A', 3, 0.8]].map(([x, c, px, p]) =>
      A(sprite(HEART, px, x - 3.5 * px, 95 - 3 * px, { X: c }), x, 95, M.rise(150, 8), p, 0.45 + 0.45 * p)),
    riders: [],
    over: [],
  }),

  paques: () => ({
    bg: '#F1F5E6',
    waves: ['#B5DB98', '#7CC15F', '#5DA348'],
    back: [sprite(disc(4), 7, 572, 18, { X: '#F6D365' })],
    sky: [[130, 44, 0], [390, 30, 0.5]].map(([x, y, p]) => A(sprite(CLOUD, 6, x - 24, y - 9, { X: '#FFFFFF' }), x, y, M.drift(18), p)),
    riders: [
      ...[200, 340, 500, 640].map((x, i) => onWave(1, x, (cx, by) => sprite(FLOWER, 5, cx - 7.5, by - 30, { P: '#F4A6C0', Y: '#F6D365', S: '#3F7F34' }), (u) => M.wobble(8)((u + i * 0.25) % 1))),
      ...[[250, '#8EC5E8', '#F4F4F2', '#E8562A'], [420, '#F6D365', '#E8562A', '#F4F4F2'], [590, '#F4A6C0', '#F4F4F2', '#8EC5E8']].map(([x, body, a, b], i) =>
        onWave(2, x, (cx, by) => sprite(EGG, 5, cx - 15, by - 40, { X: body, A: a, B: b }), (u) => M.wobble(7)((u + i * 0.33) % 1))),
    ],
    over: [],
  }),
};

function build(name) {
  const t = THEMES[name]();
  const frame = (u) => {
    const atU = (els) => placed(els, u);
    let layers = '';
    t.waves.forEach((color, n) => {
      layers += wavePath(SHAPES[n], u ?? STILL_U, color);
      layers += atU(t.riders.filter((r) => r.layer === n).map((r) => r.el));
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="TLF Bot — ${name}">` +
      `<rect width="${W}" height="${H}" fill="${t.bg}"/>${t.back.join('')}${atU(t.sky)}${layers}${atU(t.over)}</svg>`;
  };
  const still = frame(null);
  const frames = [];
  for (let f = 0; f < LOOP_S * FPS; f++) frames.push(new Resvg(frame(f / (LOOP_S * FPS)), { fitTo: { mode: 'width', value: W } }).render().pixels);

  const base = path.join(OUT, `tlf-bot-banniere-${name}`);
  writeFileSync(`${base}-680x240.svg`, still);
  writeFileSync(`${base}-680x240.png`, png(still, W));
  writeFileSync(`${base}-1360x480.png`, png(still, W * 2));
  writeFileSync(`${base}-anime-680x240.gif`, encodeGif(frames, W, H, FPS));
  return still;
}

mkdirSync(OUT, { recursive: true });
const order = ['halloween', 'noel', 'nouvel-an', 'saint-valentin', 'paques'];
const labels = { halloween: 'HALLOWEEN', noel: 'NOËL', 'nouvel-an': 'NOUVEL AN', 'saint-valentin': 'SAINT-VALENTIN', paques: 'PÂQUES' };
const stills = {};
for (const name of order) {
  stills[name] = build(name);
  console.log(`${name} → svg, png 680 et 1360, gif animé`);
}

// Planche de contrôle : les cinq bannières l'une sous l'autre.
const inner = (svg) => svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const cw = 680, ch = 240, gap = 28, label = 150, PW = label + cw + 2 * gap, PH = order.length * (ch + gap) + gap;
const planche =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PW} ${PH}" width="${PW}" height="${PH}"><rect width="${PW}" height="${PH}" fill="#F4F4F2"/>` +
  order.map((n, i) => {
    const y = gap + i * (ch + gap);
    return `<text x="${gap}" y="${y + ch / 2 + 5}" font-family="Space Grotesk" font-weight="700" font-size="14" letter-spacing="2" fill="#111111">${labels[n]}</text>` +
      `<svg x="${gap + label}" y="${y}" width="${cw}" height="${ch}" viewBox="0 0 ${W} ${H}">${inner(stills[n])}</svg>`;
  }).join('') + `</svg>`;
writeFileSync(path.join(OUT, 'planche.png'), png(planche, PW));
console.log('planche.png');
