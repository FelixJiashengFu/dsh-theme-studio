import { blendHex, contrastRatio } from './color.js';
import { hashText, seededRandom } from './hash.js';
import { FESTIVAL_ART } from './festival-art.js';

export const WALLPAPER_SLOTS = ['home', 'chat'];

// One motif per preset. Custom themes get a stable pick derived from their ID.
const motifByPreset = {
  default: 'arcs', sunset: 'dunes', forest: 'ridges', neon: 'horizon', pixel: 'blocks',
  parchment: 'arcs', enamel: 'scallops', 'rose-ink': 'petals', glacier: 'ridges', graphite: 'drafting',
  'deep-space': 'stars', aurora: 'ribbons', 'amber-terminal': 'blocks', 'high-contrast': 'arcs',
  sakura: 'petals', 'desert-dusk': 'dunes', 'kyoto-matcha': 'petals', 'nordic-fjord': 'ridges',
  terracotta: 'dunes', 'lavender-dusk': 'ribbons', 'monokai-craft': 'arcs', 'cyber-jade': 'horizon',
  blueprint: 'drafting', 'ink-wash': 'ridges', dunhuang: 'dunes', celadon: 'ridges',
  'palace-gold': 'scallops', 'navy-brass': 'stars', 'cherry-cola': 'bubbles', 'lemon-soda': 'bubbles',
  synthwave: 'horizon', 'coral-reef': 'bubbles',
  christmas: 'ridges', 'spring-festival-2027': 'scallops', 'lantern-festival': 'bubbles', 'new-year': 'stars',
  'valentines-day': 'petals', carnival: 'ribbons', holi: 'bubbles', 'st-patricks-day': 'ridges', eid: 'dunes',
  nowruz: 'scallops', easter: 'petals', songkran: 'bubbles', vesak: 'petals', 'dragon-boat': 'ridges',
  midsummer: 'ridges', 'inti-raymi': 'ridges', qixi: 'stars', 'mid-autumn': 'arcs', diwali: 'scallops',
  halloween: 'dunes', 'dia-de-muertos': 'petals', thanksgiving: 'dunes', hanukkah: 'stars', kwanzaa: 'blocks',
};
const customMotifs = ['ridges', 'dunes', 'stars', 'ribbons', 'petals', 'scallops', 'bubbles', 'arcs'];

/** Every picture a festival has: the Home and Chat wallpapers, and a small card for the Studio shelf. */
export const festivalArtPath = (presetId, mode, slot) => `festivals/${presetId}-${mode}-${slot}.webp`;

/**
 * The rendered picture for a wallpaper slot, or null when the vector art has to
 * stand in. Chat pictures are muted against the canvas they shipped with, so a
 * retuned canvas or text color falls back to art that adapts.
 */
export function renderedWallpaper(palette, { presetId, mode, slot }) {
  const art = Object.hasOwn(FESTIVAL_ART, presetId) ? FESTIVAL_ART[presetId][mode] : undefined;
  if (!art || (slot === 'chat' && (art.canvas !== palette.bg || art.muted !== palette.muted))) return null;
  return { path: festivalArtPath(presetId, mode, slot), opacity: slot === 'home' ? art.opacity : 0.8 };
}

export function motifFor(presetId) {
  return motifByPreset[presetId] ?? customMotifs[hashText(presetId) % customMotifs.length];
}

const px = value => Number(value.toFixed(1));
const disc = (x, y, r, attrs) => `<circle cx="${px(x)}" cy="${px(y)}" r="${px(r)}" ${attrs}/>`;

function rollingPath(base, swing, random, steps, smooth) {
  const width = 1600 / steps;
  const heights = Array.from({ length: steps + 1 }, () => base + (random() - 0.5) * 2 * swing);
  let path = `M0 ${px(heights[0])}`;
  for (let i = 1; i <= steps; i++) {
    path += smooth
      ? `C${px((i - 0.5) * width)} ${px(heights[i - 1])} ${px((i - 0.5) * width)} ${px(heights[i])} ${px(i * width)} ${px(heights[i])}`
      : `L${px((i - 0.5) * width)} ${px((heights[i - 1] + heights[i]) / 2 + (random() - 0.5) * swing * 0.5)}L${px(i * width)} ${px(heights[i])}`;
  }
  return `${path}V900H0Z`;
}

// Every painter draws opaque shapes whose colors come from tone(color, amount):
// a blend that starts at the canvas. Chat art uses the same shapes at a fraction
// of the strength, which keeps prose on top of it readable.
const painters = {
  ridges({ tone, p, random }) {
    const layers = [[250, 74, 0.14], [320, 62, 0.24], [395, 52, 0.36], [475, 42, 0.5]];
    return disc(1180, 170, 74, `fill="${tone(p.accent, 0.42)}" class="glow"`)
      + layers.map(([y, swing, amount], index) =>
        `<path d="${rollingPath(y, swing, random, 9 + index * 2, false)}" fill="${tone(blendHex(p.edge, p.accent, 0.4), amount)}"/>`).join('')
      + [300, 372].map((y, index) =>
        `<ellipse cx="${520 + index * 560}" cy="${y}" rx="420" ry="13" fill="${tone(p.surface, 0.8)}" class="drift d${index}"/>`).join('');
  },
  dunes({ tone, p, random }) {
    const layers = [[290, 48, 0.2], [350, 56, 0.32], [425, 52, 0.46], [510, 40, 0.6]];
    return [150, 112, 78].map((r, index) =>
      disc(1120, 205, r, `fill="${tone(p.accent, 0.12 + index * 0.17)}"${index ? '' : ' class="glow"'}`)).join('')
      + layers.map(([y, swing, amount], index) =>
        `<path d="${rollingPath(y, swing, random, 4 + (index % 2), true)}" fill="${tone(blendHex(p.border, p.accent, 0.22), amount)}"/>`).join('');
  },
  stars({ tone, p, random }) {
    const stars = Array.from({ length: 130 }, (_, index) => {
      const near = random() ** 3;
      return disc(random() * 1600, 16 + random() * 540, 1.3 + near * 3,
        `fill="${tone(index % 5 ? p.ink : p.accent, 0.5 + near * 0.45)}"${index % 3 ? '' : ` class="twinkle t${index % 4}"`}`);
    }).join('');
    const rings = [210, 300, 400].map((r, index) =>
      `<ellipse cx="1170" cy="210" rx="${r}" ry="${px(r * 0.3)}" fill="none" stroke="${tone(p.accent, 0.62 - index * 0.13)}" stroke-width="2.4" transform="rotate(-16 1170 210)"/>`).join('');
    return stars + rings + disc(1170, 210, 78, `fill="${tone(p.accent, 0.62)}"`)
      + `<path d="M1097 184a78 78 0 0 0 134 74a92 92 0 0 1-134-74Z" fill="${tone(p.accent, 0.3)}"/>`;
  },
  ribbons({ tone, p, random }) {
    // Aurora curtains: each band fades upward from a bright, rolling lower hem.
    return [[60, 230, p.shiki.constant], [130, 250, p.accent], [215, 230, p.success]].map(([top, drop, color], index) => {
      const hem = Array.from({ length: 6 }, () => top + drop + (random() - 0.5) * 130);
      let edge = `M-120 ${px(hem[0])}`;
      for (let i = 1; i < 6; i++) edge += `C${i * 368 - 304} ${px(hem[i - 1])} ${i * 368 - 304} ${px(hem[i])} ${i * 368 - 120} ${px(hem[i])}`;
      const lift = [...hem].reverse().map((y, i) => `L${1720 - i * 368} ${px(y - drop)}`).join('');
      const id = `veil${index}`;
      const stops = [[0, 0], [0.62, 0.34], [0.9, 0.8], [1, 0]].map(([at, opacity]) => `<stop offset="${at}" stop-color="${tone(color, 0.5)}" stop-opacity="${opacity}"/>`).join('');
      return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>`
        + `<path d="${edge}${lift}Z" fill="url(#${id})" class="sway s${index}"/>`;
    }).join('')
      + Array.from({ length: 48 }, (_, index) =>
        disc(random() * 1600, random() * 460, 1 + random() * 1.5, `fill="${tone(p.ink, 0.55)}"${index % 3 ? '' : ` class="twinkle t${index % 4}"`}`)).join('');
  },
  horizon({ tone, p }) {
    const sun = Array.from({ length: 9 }, (_, index) => {
      const top = 130 + index * 25;
      const middle = Math.min(359, top + 8);
      const half = Math.sqrt(Math.max(0, 175 ** 2 - (330 - middle) ** 2));
      return `<rect x="${px(800 - half)}" y="${top}" width="${px(half * 2)}" height="${px(21 - index * 1.4)}" fill="${tone(blendHex(p.warn, p.accent, index / 8), 0.62)}"/>`;
    }).join('');
    const rays = Array.from({ length: 23 }, (_, index) => {
      const offset = index - 11;
      return `M${800 + offset * 74} 360L${800 + offset * 330} 900`;
    }).join('');
    const rows = Array.from({ length: 9 }, (_, index) => `M0 ${px(360 + 540 * (index / 9) ** 1.9)}H1600`).join('');
    return `<g class="glow">${sun}</g><rect y="360" width="1600" height="540" fill="${tone(p.rail, 0.7)}"/>`
      + `<path d="${rays}${rows}" fill="none" stroke="${tone(p.accent, 0.42)}" stroke-width="1.4"/>`;
  },
  blocks({ tone, p, random }) {
    const unit = 40;
    let skyline = '';
    for (let column = 0; column < 40; column++) {
      const height = 1 + Math.floor(random() * 5);
      for (let row = 0; row < height; row++) {
        const lit = random() > 0.83;
        skyline += `<rect x="${column * unit + 3}" y="${400 - row * unit + 3}" width="34" height="34" fill="${tone(lit ? p.accent : p.edge, lit ? 0.6 : 0.16 + row * 0.03)}"${lit ? ` class="twinkle t${(column + row) % 4}"` : ''}/>`;
      }
    }
    const sparks = Array.from({ length: 24 }, (_, index) =>
      `<rect x="${Math.floor(random() * 200) * 8}" y="${3 + Math.floor(random() * 22) * 8}" width="8" height="8" fill="${tone(p.ink, 0.42)}"${index % 2 ? '' : ` class="twinkle t${index % 4}"`}/>`).join('');
    return skyline + sparks;
  },
  petals({ tone, p, random }) {
    const branch = `<path d="M-20 60C180 96 300 60 470 134S720 170 800 118M270 84C330 130 380 190 470 214M520 150C590 196 640 196 700 236" fill="none" stroke="${tone(blendHex(p.edge, p.ink, 0.35), 0.5)}" stroke-width="7" stroke-linecap="round"/>`;
    const petal = 'M0-15C11-13 13 4 0 15C-13 4-11-13 0-15Z';
    const nodes = [[110, 74], [270, 84], [395, 104], [470, 214], [545, 150], [700, 236], [800, 118]];
    const blossoms = nodes.map(([x, y], index) => `<g transform="translate(${x} ${y}) rotate(${Math.floor(random() * 72)})">`
      + [0, 72, 144, 216, 288].map(angle =>
        `<path d="${petal}" transform="rotate(${angle}) translate(0-15)" fill="${tone(p.accent, 0.38 + (index % 3) * 0.1)}"/>`).join('')
      + `${disc(0, 0, 4.5, `fill="${tone(p.warn, 0.7)}"`)}</g>`).join('');
    const falling = Array.from({ length: 16 }, (_, index) =>
      `<g transform="translate(${px(random() * 1600)} ${px(20 + random() * 420)})"><path d="${petal}" class="fall f${index % 4}" fill="${tone(p.accent, 0.24 + random() * 0.3)}"/></g>`).join('');
    return branch + blossoms + falling;
  },
  scallops({ tone, p }) {
    let rows = '';
    for (let row = 0; row < 9; row++) {
      for (let column = -1; column < 14; column++) {
        const x = column * 124 + (row % 2 ? 62 : 0) + 40;
        const y = 70 + row * 48;
        const fade = 1 - row / 11;
        rows += [60, 45, 30, 15].map((r, index) =>
          disc(x, y, r, `fill="${tone(index % 2 ? p.surface : p.accent, index % 2 ? 0.7 : 0.3 * fade)}"`)).join('');
      }
    }
    return rows;
  },
  bubbles({ tone, p, random }) {
    return Array.from({ length: 34 }, (_, index) => {
      const r = 8 + random() ** 2 * 74;
      const x = random() * 1600;
      const y = 30 + random() * 470;
      const color = index % 4 ? p.accent : p.success;
      return `<g class="rise b${index % 4}">${disc(x, y, r, `fill="${tone(color, 0.13)}" stroke="${tone(color, 0.42)}" stroke-width="1.6"`)}`
        + `${disc(x - r * 0.34, y - r * 0.36, r * 0.16, `fill="${tone(p.overlay, 0.9)}"`)}</g>`;
    }).join('');
  },
  drafting({ tone, p }) {
    const minor = Array.from({ length: 39 }, (_, i) => `M${(i + 1) * 40} 0V900`).join('') + Array.from({ length: 22 }, (_, i) => `M0 ${(i + 1) * 40}H1600`).join('');
    const major = Array.from({ length: 7 }, (_, i) => `M${(i + 1) * 200} 0V900`).join('') + Array.from({ length: 4 }, (_, i) => `M0 ${(i + 1) * 200}H1600`).join('');
    const line = tone(p.accent, 0.55);
    return `<path d="${minor}" stroke="${tone(p.accent, 0.09)}" fill="none"/><path d="${major}" stroke="${tone(p.accent, 0.2)}" fill="none"/>`
      + `<g fill="none" stroke="${line}" stroke-width="1.8">${[60, 120, 180].map(r => disc(1160, 220, r, '')).join('')}`
      + `<path d="M940 220H1380M1160 10V430M1033 93L1287 347M1287 93L1033 347M240 360V160L400 80L560 160V360ZM240 160H560M320 360V240H400V360M450 220H510V280H450Z"/>`
      + `<path d="M240 392H560M240 384V400M560 384V400" stroke="${tone(p.edge, 0.7)}"/></g>`
      + disc(1160, 220, 5, `fill="${line}" class="glow"`);
  },
  arcs({ tone, p }) {
    return [[1240, 60, 330], [260, 20, 250]].map(([x, y, size], group) =>
      [1, 0.8, 0.6, 0.4].map((scale, index) =>
        disc(x, y, size * scale, `fill="${tone(index % 2 ? p.surface : (group ? p.shiki.constant : p.accent), index % 2 ? 0.75 : 0.2 + index * 0.06)}"`)).join('')).join('')
      + `<path d="M0 420Q400 330 800 400T1600 370V396Q1200 426 800 426T0 446Z" fill="${tone(p.accent, 0.18)}"/>`;
  },
};

const motionCss = [
  '.glow{animation:glow 9s ease-in-out infinite alternate}@keyframes glow{to{opacity:.72}}',
  '.twinkle{animation:twinkle 5s ease-in-out infinite alternate}.t1{animation-delay:-1.3s}.t2{animation-delay:-2.6s}.t3{animation-delay:-3.9s}@keyframes twinkle{to{opacity:.3}}',
  '.drift{animation:drift 38s ease-in-out infinite alternate}.d1{animation-direction:alternate-reverse}@keyframes drift{to{transform:translateX(150px)}}',
  '.sway{animation:sway 24s ease-in-out infinite alternate}.s1,.s3{animation-direction:alternate-reverse}@keyframes sway{to{transform:translateX(56px)}}',
  '.fall{animation:fall 26s linear infinite}.f1{animation-duration:31s;animation-delay:-9s}.f2{animation-duration:36s;animation-delay:-20s}.f3{animation-duration:29s;animation-delay:-14s}@keyframes fall{0%{transform:translate(0,-90px) rotate(0);opacity:0}15%,80%{opacity:1}to{transform:translate(90px,190px) rotate(300deg);opacity:0}}',
  '.rise{animation:rise 17s ease-in-out infinite alternate}.b1{animation-duration:22s}.b2{animation-duration:27s;animation-direction:alternate-reverse}.b3{animation-duration:19s}@keyframes rise{to{transform:translateY(-34px)}}',
];

/**
 * Renders a 1600×900 SVG backdrop. `home` keeps its subject in the upper half,
 * where Antigravity shows it at full strength; `chat` mutes the same art and
 * clears the reading column.
 */
export function wallpaperSvg(palette, { presetId, slot }) {
  const strength = slot === 'home' ? 1 : 0.42;
  const tone = (color, amount) => {
    let mixed = blendHex(palette.bg, color, amount * strength);
    // Chat prose sits directly on this art, so no shape may be too close to the text.
    for (let keep = 0.9; slot === 'chat' && keep > 0 && contrastRatio(palette.muted, mixed) < 4.5; keep -= 0.1) {
      mixed = blendHex(palette.bg, color, amount * strength * keep);
    }
    return mixed;
  };
  const random = seededRandom(hashText(presetId));
  const motif = motifFor(presetId);
  const art = painters[motif]({ tone, p: palette, random });
  const moving = new Set([...art.matchAll(/class="([\w-]+)/g)].map(match => match[1]));
  const css = motionCss.filter(rule => moving.has(rule.slice(1, rule.indexOf('{')))).join('');
  const column = slot === 'chat'
    ? `<linearGradient id="column"><stop offset=".1" stop-color="${palette.bg}" stop-opacity="0"/><stop offset=".3" stop-color="${palette.bg}" stop-opacity=".86"/><stop offset=".7" stop-color="${palette.bg}" stop-opacity=".86"/><stop offset=".9" stop-color="${palette.bg}" stop-opacity="0"/></linearGradient><rect width="1600" height="900" fill="url(#column)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">`
    + (css ? `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` : '')
    + `<rect width="1600" height="900" fill="${palette.bg}"/>${art}${column}</svg>\n`;
}
