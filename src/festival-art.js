// One hand-composed scene per festival. Like the motifs in wallpaper.js, painters receive
// tone(color, amount) and keep the subject in the upper half of a 1600×900 canvas.
const n1 = value => Number(value.toFixed(1));
const range = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join('');
const at = (x, y, body, extra = '') => `<g transform="translate(${n1(x)} ${n1(y)})${extra}">${body}</g>`;
const dot = (x, y, r, fill, extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"${extra}/>`;
const shape = (d, fill, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
const stroke = (d, color, width, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const sky = (top, bottom) => `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".62" stop-color="${bottom}"/></linearGradient><rect width="1600" height="900" fill="url(#sky)"/>`;
const halo = (id, x, y, r, color, peak = 0.7) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${peak}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>${dot(x, y, r, `url(#${id})`)}`;
const twinkle = index => ` class="twinkle t${index % 4}"`;

const starfield = (count, random, color, floor = 430) => range(count, index =>
  dot(random() * 1600, 10 + random() * floor, 0.9 + random() ** 3 * 2.6, color, index % 3 ? '' : twinkle(index)));

/** Falling dots in a seamless loop: each layer is drawn twice, one screen apart. */
function falling(name, random, count, draw) {
  return range(3, layer => {
    const items = Array.from({ length: Math.round(count / 3) }, () => [random() * 1600, random() * 900, random()]);
    return `<g class="${name} f${layer}">${[0, -900].map(offset => items.map(([x, y, seed]) => draw(x, y + offset, seed, layer)).join('')).join('')}</g>`;
  });
}

const hill = (y, rise, phase, fill) => shape(`M0 ${y}C${240 + phase} ${y - rise} ${460 + phase} ${y - rise * 0.7} 800 ${y - rise * 0.2}S${1280 - phase} ${y + rise * 0.5} 1600 ${y - rise * 0.55}V900H0Z`, fill);

function firework(x, y, r, color, core, index) {
  const rays = range(18, ray => {
    const angle = (ray / 18) * Math.PI * 2;
    const reach = ray % 2 ? r : r * 0.74;
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    return stroke(`M${n1(dx * r * 0.24)} ${n1(dy * r * 0.24)}L${n1(dx * reach * 0.84)} ${n1(dy * reach * 0.84)}`, color, r > 90 ? 3 : 2.2)
      + dot(dx * reach, dy * reach, r > 90 ? 4.6 : 3.4, core);
  });
  return at(x, y, `<g class="burst b${index % 4}">${rays}${dot(0, 0, r * 0.07, core)}</g>`);
}

function roundLantern(x, drop, size, body, trim, glow, index) {
  const rib = [0.62, 0.24].map(k => `<ellipse rx="${n1(size * k)}" ry="${n1(size * 0.8)}" fill="none" stroke="${trim}" stroke-width="${n1(size * 0.045)}"/>`).join('');
  return at(x, 0, `<g class="sway-top s${index % 3}">${stroke(`M0 -20V${drop - size}`, trim, 2.4)}`
    + at(0, drop, halo(`lamp${index}`, 0, 0, size * 1.9, glow, 0.5)
      + `<ellipse rx="${size}" ry="${n1(size * 0.8)}" fill="${body}"/>${rib}`
      + [-1, 1].map(side => `<rect x="${n1(-size * 0.42)}" y="${n1(side * size * 0.8 - size * 0.08)}" width="${n1(size * 0.84)}" height="${n1(size * 0.16)}" rx="3" fill="${trim}"/>`).join('')
      + stroke(`M0 ${n1(size * 0.9)}V${n1(size * 1.2)}M${n1(-size * 0.12)} ${n1(size * 1.2)}V${n1(size * 1.72)}M0 ${n1(size * 1.2)}V${n1(size * 1.82)}M${n1(size * 0.12)} ${n1(size * 1.2)}V${n1(size * 1.72)}`, trim, n1(size * 0.055)))
    + '</g>');
}

const skyLantern = (x, y, size, body, light, index) => at(x, y,
  `<g class="rise b${index % 4}">${shape(`M${n1(-size * 0.5)} ${n1(-size * 0.55)}Q0 ${n1(-size * 1.05)} ${n1(size * 0.5)} ${n1(-size * 0.55)}L${n1(size * 0.4)} ${n1(size * 0.6)}H${n1(-size * 0.4)}Z`, body)}<ellipse cy="${n1(size * 0.36)}" rx="${n1(size * 0.26)}" ry="${n1(size * 0.3)}" fill="${light}"/></g>`);

const cloud = (x, y, scale, fill, line) => at(x, y,
  shape('M-96 26H96A24 24 0 0 0 92-20A34 34 0 0 0 34-42A46 46 0 0 0-44-38A34 34 0 0 0-92-16A23 23 0 0 0-96 26Z', fill)
  + (line ? stroke('M-66 6A20 20 0 1 1-34-12M-8 0A28 28 0 1 1 34-14M46 8A17 17 0 1 1 72-6M-84 26H86', line, 4) : ''), ` scale(${scale})`);

const flame = (x, y, size, outer, inner, index) => at(x, y,
  `<g class="flicker t${index % 4}">${shape('M0-20C10-8 11 3 0 10C-11 3-10-8 0-20Z', outer)}${shape('M0-7C5-1 5 5 0 8C-5 5-5-1 0-7Z', inner)}</g>`, ` scale(${size})`);

const heart = (x, y, size, fill, extra = '') => at(x, y, shape('M0 30C-46-2-34-34-14-34C-5-34 0-27 0-21C0-27 5-34 14-34C34-34 46-2 0 30Z', fill, extra), ` scale(${n1(size)})`);

const bloom = (x, y, petals, length, width, fill, core, turn = 0) => at(x, y,
  range(petals, index => `<ellipse cy="${n1(-length * 0.58)}" rx="${width}" ry="${n1(length * 0.5)}" fill="${fill}" transform="rotate(${n1(turn + (index * 360) / petals)})"/>`) + dot(0, 0, length * 0.24, core));

function marigold(x, y, r, outer, inner) {
  return at(x, y, [[1, 14, outer], [0.72, 11, inner], [0.42, 8, outer]].map(([scale, count, fill]) =>
    range(count, index => {
      const angle = (index / count) * Math.PI * 2;
      return dot(Math.cos(angle) * r * scale * 0.74, Math.sin(angle) * r * scale * 0.74, r * scale * 0.3, fill);
    }) + dot(0, 0, r * scale * 0.7, fill)).join(''));
}

/** A string sagging between two points, with a decoration drawn along it. */
function garland([x1, y1], [x2, y2], sag, count, line, draw) {
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2 + sag * 2];
  return stroke(`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`, line, 2.6) + range(count, index => {
    const t = (index + 0.5) / count;
    return draw((1 - t) ** 2 * x1 + 2 * t * (1 - t) * mx + t * t * x2, (1 - t) ** 2 * y1 + 2 * t * (1 - t) * my + t * t * y2, index);
  });
}

function pine(x, base, height, needles, snow) {
  const width = height * 0.52;
  const tier = (top, bottom, half) => `M${n1(x)} ${n1(base - height * top)}L${n1(x + half)} ${n1(base - height * bottom)}Q${n1(x)} ${n1(base - height * (bottom - 0.05))} ${n1(x - half)} ${n1(base - height * bottom)}Z`;
  return `<rect x="${n1(x - height * 0.035)}" y="${n1(base - height * 0.1)}" width="${n1(height * 0.07)}" height="${n1(height * 0.12)}" fill="${needles}"/>`
    + shape([tier(0.68, 0.06, width * 0.5), tier(0.86, 0.32, width * 0.4), tier(1, 0.58, width * 0.29)].join(''), needles)
    + (snow ? shape([[1, 0.86, 0.1], [0.72, 0.6, 0.075], [0.46, 0.34, 0.06]].map(([top, bottom, half]) => tier(top, bottom, width * half * (top === 1 ? 1 : 2.2))).join(''), snow) : '');
}

/** The Year of the Goat: a woolly paper-cut goat facing left, about 200 units wide. */
function paperGoat(fill, cut) {
  const wool = range(12, index => {
    const angle = (index / 12) * Math.PI * 2;
    return dot(22 + Math.cos(angle) * 62, 8 + Math.sin(angle) * 40, 25, fill);
  });
  return [[-26, 62], [-4, 68], [46, 68], [68, 62]].map(([x, y]) => `<rect x="${x}" y="${y - 18}" width="13" height="44" rx="5" fill="${fill}"/>`).join('')
    + `<ellipse cx="22" cy="8" rx="68" ry="46" fill="${fill}"/>${wool}${dot(98, -8, 13, fill)}`
    + `<g transform="rotate(16 -58 -34)"><ellipse cx="-60" cy="-26" rx="22" ry="31" fill="${fill}"/>${shape('M-66 2L-58 26L-50 2Z', fill)}</g>`
    + shape('M-42-42L-10-34L-38-24Z', fill)
    + stroke('M-52-62C-40-96 4-92 6-60C7-40-20-36-20-54', fill, 13) + stroke('M-52-62C-40-94 2-90 4-61', cut, 2.4, ' stroke-dasharray="2 9"')
    + dot(-70, -36, 3.6, cut) + stroke('M-82-12Q-76-8-70-12', cut, 2.6)
    + [[-12, 2], [26, -10], [62, 4], [8, 28], [46, 30]].map(([x, y]) => stroke(`M${x} ${y}a9 9 0 1 1 13 9`, cut, 4)).join('')
    + bloom(26, 12, 5, 17, 5, cut, fill);
}

const maple = (x, y, size, turn, fill, vein) => at(x, y,
  shape('M0-52L10-30L26-38L22-14L46-18L36-2L50 8L22 18L26 32L4 26L3 54H-3L-4 26L-26 32L-22 18L-50 8L-36-2L-46-18L-22-14L-26-38L-10-30Z', fill)
  + stroke('M0 40V-30M0 16L26-4M0 16L-26-4', vein, 2), ` rotate(${turn}) scale(${size})`);

const shamrock = (x, y, size, turn, fill, vein) => at(x, y,
  stroke('M0 0C4 22 2 34 12 48', vein, 5) + [0, 120, 240].map(angle => `<g transform="rotate(${angle}) translate(0 -24) scale(.72)">${shape('M0 30C-46-2-34-34-14-34C-5-34 0-27 0-21C0-27 5-34 14-34C34-34 46-2 0 30Z', fill)}${stroke('M0 24V-8', vein, 2.4)}</g>`).join(''),
  ` rotate(${turn}) scale(${size})`);

function pumpkin(x, y, size, skin, rib, glow, face) {
  const cuts = face ? shape('M-34-12L-12-12L-23-32ZM12-12L34-12L23-32ZM-6 4H6L0-6ZM-42 12Q0 24 42 12Q34 40 18 36L14 28L6 40H-6L-14 28L-18 36Q-34 40-42 12Z', glow, twinkle(face)) : '';
  return at(x, y, stroke('M2-48C0-62 8-70 18-72', rib, 9)
    + [[-36, 34], [36, 34], [-18, 36], [18, 36], [0, 30]].map(([cx, rx]) => `<ellipse cx="${cx}" rx="${rx}" ry="46" fill="${skin}" stroke="${rib}" stroke-width="2.4"/>`).join('') + cuts, ` scale(${size})`);
}

const bat = (x, y, size, fill, index) => at(x, y, `<g class="rise b${index % 4}">${shape('M0-8L4-16L8-7C22-22 40-24 62-14C50-10 46-2 46 8C38 0 30 2 26 10C20 4 10 6 0 18C-10 6-20 4-26 10C-30 2-38 0-46 8C-46-2-50-10-62-14C-40-24-22-22-8-7L-4-16Z', fill)}</g>`, ` scale(${size})`);

function lotus(x, y, size, outer, inner, heartColor) {
  const petal = 'M0 8C-20-14-16-50 0-72C16-50 20-14 0 8Z';
  const fan = (angles, fill, scale) => angles.map(angle => `<path d="${petal}" fill="${fill}" transform="rotate(${angle}) scale(${scale})"/>`).join('');
  return at(x, y, fan([-78, 78, -54, 54], outer, 1) + fan([-30, 30], inner, 1) + fan([0], outer, 1.04) + fan([-14, 14], inner, 0.72) + dot(0, -8, 8, heartColor), ` scale(${size})`);
}

function egg(x, y, size, turn, base, band, dots) {
  return at(x, y, shape('M0-44C22-44 34-8 34 10A34 34 0 0 1-34 10C-34-8-22-44 0-44Z', base)
    + stroke('M-29-8L-20-16L-10-8L0-16L10-8L20-16L29-8', band, 5) + stroke('M-33 16Q0 28 33 16', band, 6)
    + [-18, 0, 18].map(dx => dot(dx, 6 + (dx ? 0 : 3), 4, dots)).join(''), ` rotate(${turn}) scale(${size})`);
}

function diya(x, y, size, clay, trim, outer, inner, index) {
  return at(x, y, halo(`diya${index}`, 0, -30, 92, outer, 0.5) + shape('M-46-8C-34 26 34 26 46-8C58-14 60-22 56-26C40-10-40-6-46-8Z', clay)
    + stroke('M-34 4Q0 18 36 2', trim, 3.4, ' stroke-dasharray="1 8"') + flame(46, -36, 1.25, outer, inner, index), ` scale(${size})`);
}

const candle = (x, base, height, width, wax, outer, inner, index) =>
  `<rect x="${n1(x - width / 2)}" y="${n1(base - height)}" width="${width}" height="${height}" rx="${n1(width * 0.22)}" fill="${wax}"/>` + flame(x, base - height - 13, 1.15, outer, inner, index);

function rabbit(fill, inner) {
  return `<ellipse cx="6" cy="26" rx="34" ry="28" fill="${fill}"/>${dot(-24, -6, 21, fill)}${dot(40, 34, 10, fill)}`
    + ['rotate(-14 -30 -22)', 'rotate(12 -18 -22)'].map((turn, index) => `<g transform="${turn}"><ellipse cx="${index ? -18 : -30}" cy="-46" rx="8" ry="29" fill="${fill}"/><ellipse cx="${index ? -18 : -30}" cy="-46" rx="3.4" ry="20" fill="${inner}"/></g>`).join('')
    + dot(-32, -8, 2.8, inner);
}

const colors = {
  red: '#D8302F', crimson: '#B3202A', gold: '#F4C04A', amber: '#F39A2D', orange: '#EE7424', pine: '#1F6B48', leaf: '#4E9A46',
  teal: '#1FA39A', sky: '#58B4E6', blue: '#2F62C9', violet: '#7A4BC2', magenta: '#D8358F', pink: '#F490B4', cream: '#FFF3DA', white: '#FFFFFF', night: '#0A0F22',
};

export const festivalPainters = {
  christmas({ tone, random, light }) {
    const c = colors;
    const snow = light ? [0.55, 0.8, 1].map(k => tone(c.white, k)) : [0.3, 0.46, 0.66].map(k => tone('#CFE2F0', k));
    const lamps = [c.red, c.gold, c.leaf, c.sky, c.pink];
    const forest = (count, base, spread, size, amount) => range(count, index =>
      pine((index + random() * 0.7) * (1600 / count), base + random() * spread, size * (0.75 + random() * 0.5), tone(c.pine, amount), index % 2 ? snow[2] : snow[1]));
    const tiers = [[0, 0.3], [0.2, 0.55], [0.43, 0.78], [0.66, 1]];
    const tree = at(330, 78, halo('tree', 0, 190, 300, tone(c.gold, 0.7), light ? 0.4 : 0.34)
      + `<rect x="-15" y="330" width="30" height="48" fill="${tone('#6B4226', 0.8)}"/>`
      + tiers.map(([top, bottom]) => shape(`M0 ${n1(top * 340)}Q${n1(18 + bottom * 62)} ${n1(bottom * 300)} ${n1(34 + bottom * 106)} ${n1(bottom * 340)}Q0 ${n1(bottom * 340 + 26)} ${n1(-34 - bottom * 106)} ${n1(bottom * 340)}Q${n1(-18 - bottom * 62)} ${n1(bottom * 300)} 0 ${n1(top * 340)}Z`, tone(top > 0.3 ? '#1B5E3F' : '#23734D', light ? 0.92 : 0.9))).reverse().join('')
      + [[92, 40], [176, 66], [256, 96], [330, 124]].map(([y, half], row) => stroke(`M${-half} ${y - 12}Q0 ${y + 26} ${half} ${y - 20}`, tone(c.gold, 0.85), 3.4)
        + range(5 + row, index => { const t = (index + 0.5) / (5 + row); return dot(-half + t * half * 2, y - 14 + Math.sin(t * Math.PI) * 17 + 5, 6.4, tone(lamps[(index + row) % 5], 0.95), twinkle(index + row)); })).join('')
      + [[-26, 128, 0], [34, 142, 4], [-62, 224, 1], [12, 214, 0], [66, 232, 3], [-92, 302, 4], [-28, 296, 3], [44, 304, 1], [98, 306, 0]].map(([x, y, k]) => dot(x, y, 10, tone(lamps[k], 0.9)) + dot(x - 3, y - 3.4, 2.6, tone(c.white, 0.9))).join('')
      + halo('star', 0, -4, 76, tone(c.gold, 0.95), 0.75) + shape('M0-38L9-13L35-12L14 4L22 29L0 14L-22 29L-14 4L-35-12L-9-13Z', tone(c.gold, 0.98), ' class="glow"'));
    const cabin = at(1270, 316, shape('M-86 0V88H86V0Z', tone('#7A4A2C', 0.85)) + shape('M-112 8L0-78L112 8Z', tone('#5A3320', 0.85)) + shape('M-122 10L0-92L122 10L104 14L0-70L-104 14Z', snow[2])
      + `<rect x="42" y="-88" width="24" height="46" fill="${tone('#5A3320', 0.85)}"/><rect x="38" y="-96" width="32" height="12" rx="5" fill="${snow[2]}"/>`
      + halo('hearth', -44, 44, 92, tone(c.amber, 0.9), 0.55) + [[-66, 26], [30, 26]].map(([x, y], index) => `<rect x="${x}" y="${y}" width="38" height="36" rx="3" fill="${tone('#FFC65C', 0.95)}"${twinkle(index)}/>${stroke(`M${x + 19} ${y}v36M${x} ${y + 18}h38`, tone('#5A3320', 0.85), 3)}`).join('')
      + `<rect x="-16" y="32" width="32" height="56" rx="4" fill="${tone(c.crimson, 0.85)}"/>${dot(0, 48, 11, tone(c.pine, 0.95))}${dot(0, 48, 5.5, tone(c.crimson, 0.85))}`
      + [0, 1, 2].map(k => dot(54 + k * 12, -118 - k * 26, 11 + k * 5, snow[k % 2], ` class="drift d${k % 2}"`)).join(''));
    const gifts = [[196, 418, 66, 52, 0, 1], [258, 436, 52, 40, 1, 0], [388, 424, 58, 48, 3, 4], [452, 442, 44, 34, 4, 1], [330, 446, 46, 32, 2, 0]].map(([x, y, w, h, box, ribbon]) =>
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${tone(lamps[box], 0.86)}"/><rect x="${x + w / 2 - 5}" y="${y}" width="10" height="${h}" fill="${tone(lamps[ribbon], 0.95)}"/><rect x="${x - 3}" y="${y - 8}" width="${w + 6}" height="13" rx="3" fill="${tone(lamps[box], 0.95)}"/>`
      + shape(`M${x + w / 2} ${y - 8}c-22-20-30-4 0 0c22-20 30-4 0 0Z`, tone(lamps[ribbon], 0.95))).join('');
    const ball = tone(light ? '#FFFFFF' : '#E4EEF6', 0.96);
    const snowman = at(820, 470, `<ellipse cy="112" rx="96" ry="13" fill="${tone(light ? '#A9C6D6' : '#5E8296', 0.5)}"/>` + stroke('M-46 14L-98-24M-86-16l-6-20M46 14L98-20M86-12l12-14', tone('#6B4226', 0.9), 5) + [[66, 56], [2, 42], [-58, 31]].map(([y, r]) => dot(0, y, r, ball, ` stroke="${tone('#9DBBCB', light ? 0.75 : 0.5)}" stroke-width="2.6"`)).join('')
      + shape('M-34-34Q0-14 34-34L36-22Q22-14 12-12L20 24L4 26L0-10Q-22-12-36-22Z', tone(c.red, 0.92)) + `<rect x="-36" y="-88" width="72" height="8" rx="4" fill="${tone('#26323A', 0.95)}"/><rect x="-23" y="-128" width="46" height="42" rx="4" fill="${tone('#26323A', 0.95)}"/><rect x="-23" y="-98" width="46" height="10" fill="${tone(c.red, 0.92)}"/>`
      + dot(-11, -64, 3.8, tone('#1B2329', 0.95)) + dot(11, -64, 3.8, tone('#1B2329', 0.95)) + shape('M-2-58L30-50L-2-48Z', tone(c.orange, 0.95)) + [-6, 12, 52, 72].map(y => dot(0, y, 4, tone('#1B2329', 0.9))).join(''));
    const banks = [[600, 40, -40, 0.9, 0.5], [690, 54, 120, 1, 0.42]].map(([y, rise, phase, day, dark]) => hill(y, rise, phase, tone(light ? '#E3EEF3' : '#BFD6E6', light ? day : dark))).join('');
    return sky(tone(light ? '#BBD8EA' : '#081327', light ? 0.75 : 0.95), tone(light ? '#FBF6EA' : '#17463A', 0.6))
      + (light ? '' : starfield(70, random, tone(c.white, 0.8), 260)) + halo('moonlight', 1010, 128, 190, tone(c.cream, 0.8), 0.5) + dot(1010, 128, 47, tone(c.cream, light ? 0.95 : 0.9))
      + hill(372, 96, 0, snow[0]) + forest(17, 372, 26, 92, light ? 0.42 : 0.5) + hill(424, 72, 120, snow[1]) + forest(10, 440, 34, 128, light ? 0.68 : 0.72) + cabin + hill(470, 44, 40, snow[2]) + banks + tree + gifts + snowman + pine(1130, 640, 190, tone(c.pine, 0.8), snow[2]) + pine(1500, 700, 260, tone(c.pine, 0.86), snow[2]) + pine(60, 690, 240, tone(c.pine, 0.86), snow[2])
      + [[[-20, 10], [560, 6]], [[560, 6], [1080, 10]], [[1080, 10], [1620, 4]]].map(([from, to], row) => garland(from, to, 28, 11, tone('#2B3A34', 0.7), (x, y, index) => shape(`M${n1(x)} ${n1(y)}c10 6 10 20 0 27c-10-7-10-21 0-27Z`, tone(lamps[(index + row * 2) % 5], 0.92), twinkle(index)))).join('')
      + falling('snow', random, 126, (x, y, seed, layer) => dot(x, y, 1.6 + layer * 1.1 + seed * 1.5, tone(light ? '#A9C6D6' : c.white, light ? 0.62 : 0.86)));
  },

  'spring-festival-2027'({ tone, random, light }) {
    const c = colors;
    const [gold, red] = [tone(light ? '#D99A2B' : '#FFC94F', 0.92), tone('#CF1F24', light ? 0.92 : 0.88)];
    const disc = light ? red : gold;
    const goat = light ? tone('#FFD98A', 0.96) : tone('#B5161D', 0.95);
    const cloudFill = tone(light ? '#F2B7A0' : '#8E1A20', light ? 0.6 : 0.85);
    const branch = stroke('M-20 470C70 452 118 402 190 392S300 340 352 344M118 418C140 372 176 352 204 300M232 380C270 392 300 418 344 420', tone(light ? '#5A2E22' : '#D9A56B', 0.72), 8);
    const plum = [[118, 414], [204, 300], [170, 344], [232, 380], [300, 350], [352, 344], [344, 420], [60, 446], [280, 402]].map(([x, y], index) =>
      bloom(x, y, 5, index % 2 ? 19 : 24, index % 2 ? 7.4 : 9.4, tone(index % 3 ? '#F4A0AE' : '#FFF0E6', 0.95), gold, index * 23)).join('');
    const waves = range(3, row => range(15, column => {
      const [x, y] = [column * 124 + (row % 2) * 62 - 30, 478 + row * 38];
      return [58, 42, 26, 10].map((r, ring) => dot(x, y, r, ring % 2 ? tone(light ? '#FDE3C4' : '#4A0E13', 0.9) : tone(light ? '#E98F72' : '#A41F24', light ? 0.6 : 0.78))).join('');
    }));
    return sky(tone(light ? '#FFE2B8' : '#5C0D12', 0.9), tone(light ? '#FDF1DF' : '#3A0A10', 0.8))
      + halo('blaze', 800, 206, 460, tone(light ? '#FFC55A' : '#E8452F', 0.8), light ? 0.55 : 0.5)
      + [[150, 262, 78], [452, 96, 96], [1146, 92, 104], [1452, 250, 82], [1290, 330, 52], [318, 220, 50]].map(([x, y, r], index) => firework(x, y, r, tone(index % 2 ? c.gold : '#FF7A50', light ? 0.72 : 0.86), tone(index % 2 ? '#FF9A4A' : '#FFE9A8', light ? 0.8 : 0.95), index)).join('')
      + dot(800, 206, 172, 'none', ` stroke="${gold}" stroke-width="3"`) + dot(800, 206, 156, disc) + dot(800, 206, 143, 'none', ` stroke="${goat}" stroke-width="2.6" stroke-dasharray="2 11" stroke-linecap="round"`)
      + at(790, 208, paperGoat(goat, disc), ' scale(1.12)')
      + cloud(626, 330, 1.05, cloudFill, gold) + cloud(986, 322, 1.15, cloudFill, gold) + cloud(800, 368, 1.35, cloudFill, gold) + cloud(1330, 404, 0.8, cloudFill, gold) + cloud(488, 402, 0.72, cloudFill, gold)
      + waves + branch + plum
      + [[96, 118, 44], [262, 74, 31], [1344, 80, 33], [1512, 128, 46]].map(([x, y, size], index) => roundLantern(x, y, size, red, gold, tone('#FF8A3C', 0.9), index)).join('')
      + falling('petal', random, 36, (x, y, seed) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(3 + seed * 3)}" ry="${n1(2 + seed * 2)}" fill="${seed > 0.5 ? gold : tone('#F4A0AE', 0.85)}"/>`);
  },

  'lantern-festival'({ tone, random, light }) {
    const c = colors;
    const lamps = [c.orange, c.red, c.gold, c.pink];
    return sky(tone(light ? '#F6C9B8' : '#0D0B2A', 0.8), tone(light ? '#FFF1E4' : '#3A2A66', 0.7)) + (light ? '' : starfield(70, random, tone(c.white, 0.7), 330))
      + halo('moonlight', 1180, 170, 300, tone(c.cream, 0.9), 0.55) + dot(1180, 170, 96, tone(light ? '#FFFDF4' : '#FFF0C9', 0.95)) + dot(1150, 146, 17, tone('#EBD3A0', 0.96)) + dot(1206, 196, 25, tone('#EBD3A0', 0.96))
      + range(30, index => { const depth = random(); return skyLantern(40 + random() * 1520, 60 + random() * 250, 14 + depth ** 2 * 44, tone(lamps[index % 4], 0.5 + depth * 0.4), tone('#FFF0B0', 0.95), index); })
      + range(9, index => { const [x, y, w] = [index * 200 + (index % 2) * 14, 420 + (index % 3) * 20, 118 + (index % 3) * 16]; const roof = tone(light ? '#C98A78' : '#1B1740', light ? 0.42 : 0.96);
        return shape(`M${x - w} ${y + 14}C${n1(x - w * 0.72)} ${y + 8} ${n1(x - w * 0.5)} ${y - 14} ${n1(x - w * 0.42)} ${y - 40}Q${x} ${y - 30} ${n1(x + w * 0.42)} ${y - 40}C${n1(x + w * 0.5)} ${y - 14} ${n1(x + w * 0.72)} ${y + 8} ${x + w} ${y + 14}Q${x} ${y + 34} ${x - w} ${y + 14}Z`, roof) + `<rect x="${n1(x - w * 0.7)}" y="${y + 18}" width="${n1(w * 1.4)}" height="500" fill="${roof}"/>`
          + range(4, k => `<rect x="${n1(x - w * 0.52 + k * w * 0.29)}" y="${y + 44}" width="${n1(w * 0.16)}" height="30" rx="2" fill="${tone(c.gold, light ? 0.62 : 0.72)}"${twinkle(index + k)}/>`); })
      + [[120, 92, 38], [330, 58, 27], [1420, 96, 36], [560, 78, 24]].map(([x, y, size], index) => roundLantern(x, y, size, tone(lamps[index % 2], 0.88), tone(c.gold, 0.9), tone(c.amber, 0.9), index)).join('');
  },

  'new-year'({ tone, random, light }) {
    const c = colors;
    const burst = [c.gold, c.pink, c.sky, '#FFE7A8', c.violet];
    const towers = range(26, index => { const [w, h] = [40 + random() * 40, 60 + random() * 150]; const x = index * 64 - 20;
      return `<rect x="${x}" y="${n1(470 - h)}" width="${n1(w)}" height="${n1(h + 40)}" fill="${tone(light ? '#8D86B8' : '#241E3C', light ? 0.4 : 0.95)}"/>`
        + range(Math.floor(h / 22), row => range(3, column => (random() > 0.55 ? `<rect x="${n1(x + 8 + column * (w / 3.4))}" y="${n1(478 - h + row * 22)}" width="6" height="9" fill="${tone(c.gold, light ? 0.8 : 0.85)}"${twinkle(row + column)}/>` : ''))); });
    const clock = at(800, 0, `<rect x="-26" y="208" width="52" height="280" fill="${tone(light ? '#6E66A2' : '#322A52', light ? 0.6 : 0.95)}"/>` + shape('M-34 210L0 128L34 210Z', tone(light ? '#6E66A2' : '#322A52', light ? 0.6 : 0.95)) + dot(0, 248, 34, tone(c.gold, 0.9)) + dot(0, 248, 28, tone(c.cream, 0.95)) + stroke('M0 248V226M0 248L-3 232', tone('#2A2344', 0.95), 4));
    return sky(tone(light ? '#D9D3F0' : '#0A0818', 0.85), tone(light ? '#FBF2DC' : '#3B2C55', 0.7)) + (light ? '' : starfield(50, random, tone(c.white, 0.65), 260))
      + [[250, 170, 132], [560, 96, 84], [1040, 104, 92], [1340, 176, 140], [90, 74, 62], [1530, 70, 66], [430, 292, 56], [1160, 300, 58]].map(([x, y, r], index) => halo(`flash${index}`, x, y, r * 1.35, tone(burst[index % 5], 0.8), 0.28) + firework(x, y, r, tone(burst[index % 5], light ? 0.75 : 0.88), tone(burst[(index + 3) % 5], 0.92), index)).join('')
      + towers + clock + shape('M0 470H1600V900H0Z', tone(light ? '#CFC8E6' : '#171229', 0.85)) + range(40, index => `<rect x="${n1(random() * 1560)}" y="${n1(480 + random() * 70)}" width="${n1(18 + random() * 40)}" height="2.4" rx="1.2" fill="${tone(burst[index % 5], 0.5)}"${twinkle(index)}/>`)
      + falling('petal', random, 60, (x, y, seed) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(4 + seed * 4)}" height="${n1(3 + seed * 6)}" rx="1" fill="${tone(burst[Math.floor(seed * 5)], 0.82)}"/>`);
  },

  'valentines-day'({ tone, random, light }) {
    const c = colors;
    const pinks = ['#E8335F', '#F4668A', '#F99BB3', '#C41E4B'];
    return sky(tone(light ? '#FFC9D6' : '#3A0D20', 0.8), tone(light ? '#FFF2F0' : '#6A1C3A', 0.55)) + halo('blush', 800, 170, 480, tone('#FF8FA8', 0.8), 0.4)
      + cloud(250, 390, 1.7, tone(light ? c.white : '#5A1B33', 0.85)) + cloud(1370, 372, 1.9, tone(light ? c.white : '#5A1B33', 0.85))
      + range(24, index => heart(random() * 1600, 40 + random() * 380, 0.2 + random() * 0.32, tone(pinks[index % 4], 0.35 + random() * 0.25), twinkle(index)))
      + [[300, 176, 2.1], [452, 262, 1.3], [170, 292, 1.15], [1284, 158, 2.3], [1130, 262, 1.35], [1442, 280, 1.4], [690, 92, 0.9], [930, 82, 1]].map(([x, y, size], index) =>
        `<g class="rise b${index % 4}">${stroke(`M${x} ${n1(y + size * 30)}q${index % 2 ? 16 : -16} 70 0 140`, tone(light ? '#B9748A' : '#E9A3B7', 0.6), 2)}${heart(x, y, size, tone(pinks[index % 4], 0.88))}${shape(`M${n1(x - size * 22)} ${n1(y - size * 12)}q2-${n1(size * 12)} ${n1(size * 11)}-${n1(size * 13)}`, 'none', ` stroke="${tone(c.white, 0.8)}" stroke-width="${n1(size * 3.4)}" stroke-linecap="round"`)}</g>`).join('')
      + falling('petal', random, 36, (x, y, seed) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(4 + seed * 4)}" ry="${n1(3 + seed * 2)}" fill="${tone(pinks[Math.floor(seed * 4)], 0.7)}"/>`);
  },

  carnival({ tone, random, light }) {
    const c = colors;
    const hues = [c.magenta, c.gold, c.teal, c.violet, c.orange, c.leaf];
    const plume = (angle, length, hue) => `<g transform="rotate(${angle})">${shape(`M0 0C-${n1(length * 0.17)}-${n1(length * 0.4)}-${n1(length * 0.15)}-${n1(length * 0.8)} 0-${length}C${n1(length * 0.15)}-${n1(length * 0.8)} ${n1(length * 0.17)}-${n1(length * 0.4)} 0 0Z`, tone(hue, 0.86))}${stroke(`M0-20V-${n1(length * 0.86)}`, tone(c.cream, 0.6), 2)}<ellipse cy="-${n1(length * 0.84)}" rx="${n1(length * 0.055)}" ry="${n1(length * 0.075)}" fill="${tone(c.gold, 0.95)}"/><ellipse cy="-${n1(length * 0.84)}" rx="${n1(length * 0.026)}" ry="${n1(length * 0.04)}" fill="${tone('#1E2F7A', 0.9)}"/></g>`;
    const mask = at(800, 292, range(13, index => plume(-84 + index * 14, 226 - Math.abs(index - 6) * 11, hues[index % 6]))
      + shape('M-128-22C-90-58-34-50 0-26C34-50 90-58 128-22C132 26 92 62 46 48C24 42 12 26 0 26C-12 26-24 42-46 48C-92 62-132 26-128-22Z', tone(c.gold, 0.95))
      + shape('M-92-6C-72-24-40-20-26 0C-40 22-76 22-92-6ZM92-6C72-24 40-20 26 0C40 22 76 22 92-6Z', tone(light ? '#3B1552' : '#1B0B30', 0.95))
      + [-112, -56, 0, 56, 112].map((x, index) => dot(x, index === 2 ? -10 : -32 + Math.abs(x) * 0.12, 7, tone(hues[index], 0.95), twinkle(index))).join(''));
    const streamer = (x, hue, flip) => stroke(`M${x}-10c${60 * flip} 50 ${-60 * flip} 90 0 140s${-60 * flip} 90 0 140s${-50 * flip} 70 0 110`, tone(hue, 0.78), 9);
    return sky(tone(light ? '#EBC6F2' : '#1A0833', 0.8), tone(light ? '#FFF3DC' : '#5A2280', 0.6)) + halo('stage', 800, 250, 520, tone(c.gold, 0.8), light ? 0.45 : 0.3)
      + [90, 210, 1390, 1510].map((x, index) => streamer(x, hues[index], index % 2 ? 1 : -1)).join('') + mask
      + garland([-20, 40], [620, 30], 40, 11, tone('#6A3A86', 0.6), (x, y, index) => shape(`M${n1(x - 20)} ${n1(y)}H${n1(x + 20)}L${n1(x)} ${n1(y + 38)}Z`, tone(hues[index % 6], 0.86)))
      + garland([980, 30], [1620, 40], 40, 11, tone('#6A3A86', 0.6), (x, y, index) => shape(`M${n1(x - 20)} ${n1(y)}H${n1(x + 20)}L${n1(x)} ${n1(y + 38)}Z`, tone(hues[(index + 3) % 6], 0.86)))
      + falling('petal', random, 108, (x, y, seed) => (seed > 0.5 ? dot(x, y, 2.5 + seed * 3, tone(hues[Math.floor(seed * 6)], 0.85)) : `<rect x="${n1(x)}" y="${n1(y)}" width="8" height="${n1(4 + seed * 10)}" fill="${tone(hues[Math.floor(seed * 12)], 0.85)}" transform="rotate(${n1(seed * 180)} ${n1(x)} ${n1(y)})"/>`));
  },

  holi({ tone, random, light }) {
    const hues = ['#E3127E', '#F9A31A', '#11A0C8', '#7DB928', '#8B3FC4', '#F2542D'];
    const puff = (x, y, size, hue, index) => `<radialGradient id="gulal${index}"><stop offset="0" stop-color="${tone(hue, 0.95)}" stop-opacity=".78"/><stop offset=".5" stop-color="${tone(hue, 0.9)}" stop-opacity=".4"/><stop offset="1" stop-color="${tone(hue, 0.8)}" stop-opacity="0"/></radialGradient><g class="glow">`
      + range(17, ring => { const angle = random() * Math.PI * 2; const reach = ring ? Math.sqrt(random()) * size * 1.15 : 0;
        return dot(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.8, size * (ring ? 0.34 + random() * 0.5 : 1.25), `url(#gulal${index})`); })
      + range(44, k => { const angle = random() * Math.PI * 2; const reach = size * (0.5 + random() * 1.3);
        return dot(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.8, 1.2 + random() ** 2 * 6, tone(hue, 0.85), k % 5 ? '' : twinkle(k)); }) + '</g>';
    return sky(tone(light ? '#FFF6E2' : '#0E1830', 0.9), tone(light ? '#FFFDF8' : '#1D2A45', 0.7))
      + [[180, 190, 142], [430, 330, 104], [650, 120, 92], [960, 128, 100], [1190, 318, 112], [1430, 178, 150], [800, 292, 78], [60, 392, 80], [1550, 398, 86]].map(([x, y, size], index) => puff(x, y, size, hues[index % 6], index)).join('')
      + falling('petal', random, 72, (x, y, seed) => dot(x, y, 1.4 + seed * 3.6, tone(hues[Math.floor(seed * 6)], 0.8)));
  },

  'st-patricks-day'({ tone, random, light }) {
    const c = colors;
    const bands = ['#E5484D', '#F28C38', '#F6CF4B', '#4FB55E', '#3E8EDB', '#7B57C4'];
    return sky(tone(light ? '#BFE3EE' : '#08201F', 0.75), tone(light ? '#F2FAEE' : '#1C4A34', 0.7)) + bands.map((hue, index) => `<path d="M${200 + index * 17} 520A${600 - index * 17} ${470 - index * 17} 0 0 1 ${1400 - index * 17} 520" fill="none" stroke="${tone(hue, light ? 0.5 : 0.44)}" stroke-width="17"/>`).join('')
      + cloud(214, 210, 1.2, tone(light ? c.white : '#2C5A48', 0.85), '') + cloud(1390, 190, 1.35, tone(light ? c.white : '#2C5A48', 0.85), '')
      + hill(402, 92, 40, tone('#3F9A58', light ? 0.42 : 0.42)) + hill(452, 72, -60, tone('#2C8448', light ? 0.6 : 0.56)) + hill(498, 46, 90, tone('#1D6A38', light ? 0.76 : 0.7))
      + at(1394, 418, shape('M-58-22C-78 40-42 70 0 70S78 40 58-22Z', tone('#26352C', 0.92)) + `<ellipse cy="-22" rx="66" ry="17" fill="${tone('#3A4C41', 0.95)}"/>` + range(15, index => dot(-46 + (index % 8) * 13, -28 - (index > 7 ? 12 : 0) + (index % 3) * 3, 11, tone(index % 2 ? c.gold : '#FFDC7A', 0.95), twinkle(index))))
      + [[150, 330, 1.45, -14], [300, 416, 1, 18], [62, 440, 0.9, 6], [466, 440, 0.72, -20], [1180, 438, 0.9, 12], [1534, 338, 1, -10]].map(([x, y, size, turn], index) => shamrock(x, y, size, turn, tone(index % 2 ? '#2FA04E' : '#3DB860', 0.92), tone('#0E4A26', 0.8))).join('')
      + falling('petal', random, 27, (x, y, seed) => heart(x, y, 0.12 + seed * 0.1, tone('#4DBE6C', 0.75)));
  },

  eid({ tone, random, light }) {
    const c = colors;
    const [stone, brass] = [tone(light ? '#7FB3A4' : '#1D5F68', light ? 0.5 : 0.92), tone(light ? '#C6932F' : '#F0C869', 0.9)];
    const lamp = (x, drop, size, index) => at(x, 0, `<g class="sway-top s${index % 3}">${stroke(`M0-20V${n1(drop - size * 1.3)}`, brass, 2.2)}${at(0, drop, halo(`fanous${index}`, 0, 0, size * 2.2, tone(c.amber, 0.9), 0.5)
      + dot(0, -size * 1.24, size * 0.14, 'none', ` stroke="${brass}" stroke-width="3"`) + shape(`M0 ${n1(-size * 1.12)}L${n1(size * 0.56)} ${n1(-size * 0.56)}H${n1(-size * 0.56)}Z`, brass) + shape(`M${n1(-size * 0.5)} ${n1(-size * 0.5)}H${n1(size * 0.5)}L${n1(size * 0.62)} ${n1(size * 0.36)}L${n1(size * 0.36)} ${n1(size * 0.72)}H${n1(-size * 0.36)}L${n1(-size * 0.62)} ${n1(size * 0.36)}Z`, tone('#FFD98A', 0.92))
      + stroke(`M0 ${n1(-size * 0.5)}V${n1(size * 0.72)}M${n1(-size * 0.5)} ${n1(-size * 0.5)}L${n1(size * 0.36)} ${n1(size * 0.72)}M${n1(size * 0.5)} ${n1(-size * 0.5)}L${n1(-size * 0.36)} ${n1(size * 0.72)}`, brass, 3) + `<rect x="${n1(-size * 0.44)}" y="${n1(size * 0.72)}" width="${n1(size * 0.88)}" height="${n1(size * 0.14)}" rx="2" fill="${brass}"/>`)}</g>`);
    const dome = (x, base, r) => shape(`M${x - r} ${base}C${x - r} ${n1(base - r * 0.8)} ${n1(x - r * 0.42)} ${n1(base - r * 1.05)} ${x} ${n1(base - r * 1.5)}C${n1(x + r * 0.42)} ${n1(base - r * 1.05)} ${x + r} ${n1(base - r * 0.8)} ${x + r} ${base}V560H${x - r}Z`, stone) + stroke(`M${x} ${n1(base - r * 1.5)}V${n1(base - r * 1.78)}`, brass, 4);
    const minaret = (x, top) => `<rect x="${x - 13}" y="${top}" width="26" height="${560 - top}" fill="${stone}"/><rect x="${x - 20}" y="${top + 62}" width="40" height="9" fill="${stone}"/>${shape(`M${x - 16} ${top}C${x - 14} ${top - 26} ${x - 4} ${top - 34} ${x} ${top - 52}C${x + 4} ${top - 34} ${x + 14} ${top - 26} ${x + 16} ${top}Z`, stone)}`;
    const star = (x, y, r, index) => `<path d="M${x - r} ${y - r}h${2 * r}v${2 * r}h-${2 * r}ZM${x} ${n1(y - r * 1.414)}L${n1(x + r * 1.414)} ${y}L${x} ${n1(y + r * 1.414)}L${n1(x - r * 1.414)} ${y}Z" fill="${brass}"${twinkle(index)}/>`;
    return sky(tone(light ? '#BFE0D8' : '#041722', 0.85), tone(light ? '#FFF6E0' : '#14505A', 0.65)) + (light ? '' : starfield(84, random, tone(c.white, 0.75), 330))
      + halo('crescent', 1130, 172, 300, tone('#FFE2A0', 0.9), 0.5) + shape('M1168 64A112 112 0 1 0 1236 238A92 92 0 1 1 1168 64Z', tone(light ? '#E0A93A' : '#FFE3A0', 0.95)) + star(1212, 148, 13, 0) + star(560, 92, 8, 1) + star(760, 58, 6, 2) + star(930, 122, 7, 3)
      + minaret(500, 292) + minaret(760, 292) + dome(630, 432, 78) + dome(548, 452, 38) + dome(712, 452, 38) + minaret(1420, 330) + dome(1510, 452, 56) + minaret(60, 340) + shape('M0 452H1600V900H0Z', stone)
      + range(13, index => shape(`M${46 + index * 126} 560V500C${46 + index * 126} 478 ${66 + index * 126} 474 ${74 + index * 126} 462C${82 + index * 126} 474 ${102 + index * 126} 478 ${102 + index * 126} 500V560Z`, tone(light ? '#FFE9B5' : '#FFCB69', light ? 0.85 : 0.6)))
      + [[130, 176, 52], [276, 112, 36], [404, 196, 30], [1340, 112, 32], [1490, 190, 50]].map(([x, drop, size], index) => lamp(x, drop, size, index)).join('');
  },

  nowruz({ tone, random, light }) {
    const c = colors;
    const sprouts = (x, y, width) => at(x, y, range(34, index => { const dx = -width / 2 + (index / 33) * width; return stroke(`M${n1(dx)} 0Q${n1(dx + (random() - 0.5) * 16)} -40 ${n1(dx + (random() - 0.5) * 34)} ${n1(-62 - random() * 34)}`, tone(index % 2 ? '#5FAE3A' : '#83C850', 0.88), 4.4); })
      + `<rect x="${-width / 2 - 8}" y="-34" width="${width + 16}" height="13" rx="4" fill="${tone(c.crimson, 0.85)}"/>${shape(`M12-22l22 26l-10 2l-16-24l-16 24l-10-2l22-26Z`, tone(c.crimson, 0.85))}` + shape(`M${-width / 2 - 16} 0H${width / 2 + 16}L${width / 2 - 4} 34H${-width / 2 + 4}Z`, tone('#2D7FA6', 0.85)) + stroke(`M${-width / 2} 14H${width / 2}`, tone(c.cream, 0.85), 4, ' stroke-dasharray="2 12"'));
    const hyacinth = (x, y, hue) => at(x, y, stroke('M0 0V-60', tone('#4B9440', 0.85), 8) + shape('M-4 0C-34-30-36-70-28-92C-14-66-6-40-2 0ZM4 0C34-30 36-70 28-92C14-66 6-40 2 0Z', tone('#4B9440', 0.8)) + range(24, index => bloom(Math.cos(index * 2.4) * (19 - index * 0.34), -58 - index * 4.4, 5, 11, 3.6, tone(hue, 0.7 + (index % 3) * 0.1), tone(c.cream, 0.9), index * 31)));
    const tulip = (x, y, hue, size) => at(x, y, stroke('M0 0C-4-30 4-52 0-78', tone('#4B9440', 0.85), 6) + shape('M0-2C-24-14-30-42-24-58C-10-44-2-24 0-2Z', tone('#5BA84E', 0.8)) + shape('M-24-78C-26-106-22-122-20-132L-8-112L0-136L8-112L20-132C22-122 26-106 24-78C18-62-18-62-24-78Z', tone(hue, 0.88)), ` scale(${size})`);
    return sky(tone(light ? '#CDE8F0' : '#121C2E', 0.8), tone(light ? '#FFF7DC' : '#3E4C5E', 0.6)) + halo('dawn', 800, 330, 520, tone('#FFC25A', 0.9), light ? 0.55 : 0.42)
      + range(24, index => `<path d="M800 330L${n1(800 + Math.cos((index / 24) * 6.283) * 330)} ${n1(330 + Math.sin((index / 24) * 6.283) * 330)}" stroke="${tone('#FFCF6B', light ? 0.6 : 0.42)}" stroke-width="${index % 2 ? 5 : 10}" stroke-linecap="round" stroke-dasharray="90 400" stroke-dashoffset="-190"/>`) + dot(800, 330, 142, tone(c.gold, light ? 0.82 : 0.8), ' class="glow"')
      + hill(430, 74, 40, tone('#7CB85A', light ? 0.45 : 0.36)) + hill(486, 48, -80, tone('#5B9C44', light ? 0.62 : 0.5))
      + sprouts(196, 432, 170) + hyacinth(372, 446, c.violet) + hyacinth(448, 462, c.magenta) + sprouts(1404, 432, 170) + hyacinth(1228, 446, '#4B79D8') + hyacinth(1154, 462, c.violet)
      + [[40, 480, c.red, 1], [92, 500, c.gold, 0.8], [304, 494, c.orange, 0.76], [1300, 494, c.red, 0.78], [1516, 500, c.gold, 0.84], [1566, 478, c.magenta, 1]].map(([x, y, hue, size]) => tulip(x, y, hue, size)).join('')
      + falling('petal', random, 30, (x, y, seed) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(4 + seed * 3)}" ry="3" fill="${tone(seed > 0.5 ? c.pink : c.cream, 0.8)}"/>`);
  },

  easter({ tone, random, light }) {
    const c = colors;
    const sets = [['#F7A8C0', '#FFFFFF', '#F6D365'], ['#9AD0F0', '#FFFFFF', '#F7A8C0'], ['#F9DC7C', '#F28FA8', '#FFFFFF'], ['#B9A3EA', '#FCE38A', '#FFFFFF'], ['#A6DDB0', '#FFFFFF', '#F28FA8']];
    const grass = (y, amount, step) => shape(`M0 ${y}${range(Math.ceil(1600 / step), index => `Q${n1((index + 0.3) * step)} ${n1(y - 8)} ${n1((index + 0.35 + random() * 0.4) * step)} ${n1(y - 22 - random() * 24)}Q${n1((index + 0.8) * step)} ${n1(y - 8)} ${n1((index + 1) * step)} ${y}`)}V900H0Z`, tone('#6DB35A', amount));
    const ears = (x, y, size, fur) => at(x, y, [-1, 1].map(side => `<g transform="rotate(${side * 13})"><ellipse cx="${side * 20}" cy="-62" rx="18" ry="66" fill="${fur}"/><ellipse cx="${side * 20}" cy="-58" rx="8.4" ry="48" fill="${tone('#F7A8C0', 0.85)}"/></g>`).join('') + `<ellipse cy="26" rx="52" ry="44" fill="${fur}"/>${dot(-18, 14, 4.8, tone('#3A2B4C', 0.9))}${dot(18, 14, 4.8, tone('#3A2B4C', 0.9))}${shape('M-6 26H6L0 33Z', tone('#F28FA8', 0.95))}`, ` scale(${size})`);
    return sky(tone(light ? '#C7DDF6' : '#1C1732', 0.8), tone(light ? '#FFF3E6' : '#5A4478', 0.6)) + (light ? '' : starfield(46, random, tone(c.white, 0.6), 240)) + halo('sun', 1220, 120, 260, tone('#FFE28A', 0.9), 0.6) + dot(1220, 120, 52, tone('#FFE28A', 0.92))
      + cloud(330, 124, 1.35, tone(light ? c.white : '#4A3B66', 0.88)) + cloud(900, 88, 0.95, tone(light ? c.white : '#4A3B66', 0.88)) + cloud(1480, 214, 1.1, tone(light ? c.white : '#4A3B66', 0.88))
      + hill(400, 82, 60, tone('#A9D88F', light ? 0.6 : 0.34)) + hill(446, 58, -80, tone('#8CC876', light ? 0.7 : 0.42))
      + ears(1196, 402, 1.15, tone(light ? '#FFFFFF' : '#E6DDF2', 0.95)) + grass(462, light ? 0.62 : 0.5, 46)
      + [[150, 428, 1.5, -14, 0], [262, 452, 1.1, 12, 1], [400, 440, 1.3, -6, 2], [1040, 448, 1.15, 10, 3], [1374, 438, 1.45, 12, 4], [1492, 454, 1.15, -12, 0], [560, 462, 0.9, 16, 3]].map(([x, y, size, turn, set]) => egg(x, y, size, turn, ...sets[set].map(hue => tone(hue, 0.92)))).join('')
      + grass(508, light ? 0.8 : 0.62, 58) + range(26, index => bloom(random() * 1600, 492 + random() * 40, 5, 13, 4.4, tone(sets[index % 5][0], 0.92), tone('#FCE38A', 0.95), index * 20));
  },

  songkran({ tone, random, light }) {
    const c = colors;
    const arc = (x1, y1, x2, y2, lift, size) => range(19, index => { const t = index / 18; const [x, y] = [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * lift];
      return shape(`M${n1(x)} ${n1(y - size * 1.5)}C${n1(x + size)} ${n1(y - size * 0.2)} ${n1(x + size * 0.9)} ${n1(y + size)} ${n1(x)} ${n1(y + size)}S${n1(x - size)} ${n1(y - size * 0.2)} ${n1(x)} ${n1(y - size * 1.5)}Z`, tone(index % 3 ? '#4FB9E4' : '#A8E3F7', 0.8), twinkle(index)); });
    const bowl = (x, y, flip) => at(x, y, shape('M-74 0H74C66 58 34 74 0 74S-66 58-74 0Z', tone('#D9A441', 0.88)) + `<ellipse rx="74" ry="15" fill="${tone('#F4CF7C', 0.92)}"/><ellipse rx="62" ry="10" fill="${tone('#6CC7E8', 0.9)}"/>` + stroke('M-60 26Q0 44 60 26', tone('#8A5A14', 0.7), 4, ' stroke-dasharray="3 11"') + bloom(-20, -4, 5, 15, 5, tone(c.white, 0.95), tone(c.gold, 0.95)) + bloom(18, 0, 5, 13, 4.4, tone(c.pink, 0.95), tone(c.gold, 0.95), 30), ` scale(${flip} 1)`);
    const cluster = (x, length, index) => at(x, -10, `<g class="sway-top s${index % 3}">${stroke(`M0 0V${length}`, tone('#6E9A3C', 0.8), 3)}${range(Math.floor(length / 7), k => bloom((random() - 0.5) * 60 * (1 - (k * 7) / length * 0.82), 10 + k * 7, 5, 13 + random() * 5, 6, tone(k % 3 ? '#FFD23F' : '#FFE584', 0.92), tone('#C98A12', 0.8), k * 27))}</g>`);
    return sky(tone(light ? '#9EDCF4' : '#052634', 0.8), tone(light ? '#F2FBFF' : '#0F5870', 0.65)) + halo('sun', 800, 60, 420, tone('#FFE38A', 0.9), light ? 0.65 : 0.36)
      + [[70, 210], [150, 150], [236, 240], [326, 130], [1290, 140], [1376, 230], [1462, 156], [1540, 216]].map(([x, length], index) => cluster(x, length, index)).join('')
      + arc(420, 388, 1010, 320, 220, 13) + arc(1180, 388, 590, 330, 250, 11) + arc(430, 392, 860, 430, 130, 9) + arc(1170, 392, 760, 420, 150, 8) + bowl(372, 402, 1) + bowl(1228, 402, -1)
      + [0, 1, 2].map(k => shape(`M0 ${474 + k * 30}${range(10, index => `q40-${26 - k * 4} 80 0t80 0`)}V900H0Z`, tone('#2FA3CF', (light ? 0.34 : 0.3) + k * 0.12))).join('')
      + falling('snow', random, 45, (x, y, seed) => shape(`M${n1(x)} ${n1(y - 9)}q5 8 0 11q-5-3 0-11Z`, tone('#8FD8F2', 0.5 + seed * 0.3)));
  },

  vesak({ tone, random, light }) {
    const c = colors;
    const pad = (x, y, rx) => shape(`M${x} ${y}L${n1(x + rx * 0.94)} ${n1(y - rx * 0.09)}A${rx} ${n1(rx * 0.27)} 0 1 1 ${n1(x + rx * 0.76)} ${n1(y - rx * 0.17)}Z`, tone('#3F8F6B', light ? 0.55 : 0.6));
    const paper = (x, drop, size, hue, index) => at(x, 0, `<g class="sway-top s${index % 3}">${stroke(`M0-20V${n1(drop - size)}`, tone(c.gold, 0.7), 2)}${at(0, drop, halo(`vesak${index}`, 0, 0, size * 2, tone(hue, 0.9), 0.45) + shape(`M0 ${-size}L${n1(size * 0.82)} ${n1(-size * 0.5)}V${n1(size * 0.5)}L0 ${size}L${n1(-size * 0.82)} ${n1(size * 0.5)}V${n1(-size * 0.5)}Z`, tone(hue, 0.85)) + stroke(`M0 ${-size}V${size}M${n1(-size * 0.82)} ${n1(-size * 0.5)}L${n1(size * 0.82)} ${n1(size * 0.5)}M${n1(size * 0.82)} ${n1(-size * 0.5)}L${n1(-size * 0.82)} ${n1(size * 0.5)}`, tone(c.cream, 0.85), 2.6) + range(5, k => stroke(`M${n1((k - 2) * size * 0.28)} ${n1(size * (0.66 + (2 - Math.abs(k - 2)) * 0.12))}v${n1(size * 0.8)}`, tone(hue, 0.75), 3.4)))}</g>`);
    return sky(tone(light ? '#F5CFC6' : '#110E2C', 0.8), tone(light ? '#FFF6EA' : '#4A3872', 0.65)) + (light ? '' : starfield(64, random, tone(c.white, 0.7), 280)) + halo('moonlight', 800, 196, 400, tone('#FFEBC2', 0.95), 0.6) + dot(800, 196, 118, tone(light ? '#FFFBEF' : '#FFEFCB', 0.96))
      + [[120, 150, 46, '#F39A2D'], [270, 92, 32, '#E85D8A'], [410, 156, 30, '#5A8FE0'], [1196, 156, 30, '#4FA96A'], [1334, 92, 34, '#F4C04A'], [1486, 152, 46, '#E85D8A']].map(([x, drop, size, hue], index) => paper(x, drop, size, hue, index)).join('')
      + shape('M0 402H1600V900H0Z', tone(light ? '#E9C4C8' : '#2A2358', light ? 0.55 : 0.9)) + range(18, index => `<rect x="${n1(800 - 90 - random() * 60 + (index % 5) * 26)}" y="${412 + index * 7}" width="${n1(60 + random() * 110)}" height="2.6" rx="1.3" fill="${tone('#FFEBC2', 0.7)}"${twinkle(index)}/>`)
      + pad(250, 470, 130) + pad(480, 502, 92) + pad(1350, 470, 134) + pad(1120, 504, 88) + pad(60, 506, 84) + pad(1552, 510, 80)
      + lotus(248, 440, 1.55, tone('#F07BA6', 0.88), tone('#F9B4CB', 0.94), tone(c.gold, 0.95)) + lotus(1352, 440, 1.6, tone('#F07BA6', 0.88), tone('#F9B4CB', 0.94), tone(c.gold, 0.95)) + lotus(480, 480, 0.95, tone('#FFFFFF', 0.85), tone('#FBD9E3', 0.94), tone(c.gold, 0.95)) + lotus(1120, 482, 0.95, tone('#FFFFFF', 0.85), tone('#FBD9E3', 0.94), tone(c.gold, 0.95));
  },

  'dragon-boat'({ tone, random, light }) {
    const c = colors;
    const stalk = (x, lean, amount) => range(7, index => `<rect x="${n1(x + index * lean - 9)}" y="${index * 74 - 16}" width="18" height="70" rx="6" fill="${tone('#4F9A52', amount)}"/>`) + range(9, index => { const [lx, ly] = [x + index * lean * 0.8, 30 + index * 44]; const side = index % 2 ? 1 : -1;
      return shape(`M${n1(lx)} ${ly}q${side * 46} -24 ${side * 104} 8q${side * -62} 22 ${side * -104} -8Z`, tone('#6DB65A', amount * 0.95)); });
    const boat = at(800, 372, shape('M-300-6C-220 46 220 46 300-10L286 36C210 82-210 82-282 38Z', tone(c.crimson, 0.9)) + stroke('M-292 12C-210 62 210 62 292 10', tone(c.gold, 0.9), 6) + range(24, index => stroke(`M${-242 + index * 21} ${n1(36 + Math.sin((index / 23) * Math.PI) * 16)}q10 12 20 0`, tone(c.gold, 0.75), 3))
      + range(8, index => { const x = -238 + index * 62 + (index ? 40 : 0); const [drummer, steerer] = [index === 0, index === 7]; return dot(x, -46, 12, tone('#E9B98A', 0.92)) + `<rect x="${x - 13}" y="-34" width="26" height="42" rx="9" fill="${tone(drummer ? c.red : index % 2 ? '#F4C04A' : '#2F7FBF', 0.9)}"/>` + stroke(`M${x - 13}-54H${x + 13}`, tone(c.red, 0.95), 5) + (drummer ? stroke(`M${x + 8}-20L${x + 34}-34M${x + 8}-14L${x + 32}-18`, tone('#E9B98A', 0.92), 5) : stroke(`M${x + 10}-18L${x + (steerer ? 78 : -24)} ${steerer ? 76 : 72}`, tone('#8A5A2C', 0.9), 5)); })
      + at(-190, 6, `<rect x="-19" y="-32" width="38" height="34" rx="6" fill="${tone(c.red, 0.95)}"/><ellipse cy="-32" rx="19" ry="6" fill="${tone(c.cream, 0.95)}"/>`)
      + at(-306, -30, shape('M18 40C-22 34-34-4-14-36C-34-34-52-26-62-12C-84-14-92-2-88 10C-72 4-58 10-46 14C-52 30-32 52 18 52Z', tone('#2F9A5B', 0.95)) + shape('M-14-36C-6-60-22-74-36-78C-28-64-30-52-34-40ZM2-28C16-50 6-68-4-76C-2-60-8-48-12-38Z', tone(c.gold, 0.95)) + dot(-38, -18, 7, tone(c.white, 0.98)) + dot(-40, -18, 3.6, tone('#1A1A1A', 0.95)) + stroke('M-84-4C-104-14-108-30-100-42M-80 12C-98 16-108 26-110 38', tone(c.gold, 0.95), 4) + shape('M8 34C30 14 26-14 12-26C34-18 48 14 34 44Z', tone(c.orange, 0.92)))
      + stroke('M296-8C338-40 330-84 300-92C322-70 306-44 284-24', tone('#2F9A5B', 0.95), 13) + `<g class="glow">${shape('M258-10V-104L212-90L258-72Z', tone(c.gold, 0.95))}</g>`);
    const wave = (y, amount, swell) => shape(`M-40 ${y}${range(14, () => `q30-${swell} 60 0t60 0`)}V900H-40Z`, tone('#2C8FA8', amount));
    const zongzi = (x, y, size, turn) => at(x, y, shape('M0-46L52 34Q0 50-52 34Z', tone('#3F7F3E', 0.92)) + shape('M0-46L16 40Q-6 45-20 42Z', tone('#5DA052', 0.92)) + stroke('M-36 10Q0 24 34 6M-22-12Q2 0 22-10', tone('#E9C97A', 0.95), 5), ` rotate(${turn}) scale(${size})`);
    return sky(tone(light ? '#CFE8DA' : '#0B2228', 0.8), tone(light ? '#FBF6DE' : '#2A5A48', 0.6)) + halo('sun', 1130, 150, 270, tone('#FFD98A', 0.9), 0.5) + dot(1130, 150, 66, tone(light ? '#F6A85C' : '#FFD27A', 0.8)) + hill(378, 124, 0, tone('#6FA58A', light ? 0.36 : 0.3)) + hill(408, 78, 160, tone('#4F8C72', light ? 0.44 : 0.36))
      + wave(412, light ? 0.32 : 0.34, 18) + boat + wave(446, light ? 0.46 : 0.46, 22) + wave(486, light ? 0.62 : 0.58, 20) + stalk(60, 5, 0.86) + stalk(166, -3, 0.6) + stalk(1540, -5, 0.86) + stalk(1436, 3, 0.6) + zongzi(262, 472, 1.05, -8) + zongzi(346, 490, 0.8, 10) + falling('petal', random, 21, (x, y, seed) => shape(`M${n1(x)} ${n1(y)}q16-9 32 2q-17 8-32-2Z`, tone('#7CBF63', 0.55 + seed * 0.3)));
  },

  midsummer({ tone, random, light }) {
    const c = colors;
    const hues = ['#FFFFFF', '#F9D24B', '#5B8DE0', '#F0719B', '#B48AE0'];
    const wreath = (x, y, r, count) => dot(x, y, r, 'none', ` stroke="${tone('#4E9A4A', 0.85)}" stroke-width="${n1(r * 0.3)}"`) + range(count, index => { const angle = (index / count) * 6.283; return bloom(x + Math.cos(angle) * r, y + Math.sin(angle) * r, 6, r * 0.27, r * 0.085, tone(hues[index % 5], 0.94), tone(index % 5 === 1 ? '#B8761A' : c.gold, 0.95), index * 17); });
    const pole = `<rect x="790" y="66" width="20" height="440" rx="6" fill="${tone('#4E9A4A', 0.88)}"/>` + stroke('M640 168H960', tone('#4E9A4A', 0.88), 18) + range(16, index => bloom(800 + (index % 2 ? 7 : -7), 82 + index * 26, 5, 14, 5, tone(hues[index % 5], 0.94), tone(c.gold, 0.95), index * 30)) + stroke('M664 168V190M936 168V190', tone('#4E9A4A', 0.88), 6) + wreath(664, 240, 48, 14) + wreath(936, 240, 48, 14) + bloom(800, 60, 8, 34, 9, tone(c.gold, 0.95), tone(c.orange, 0.95));
    const ribbons = [-300, -190, 190, 300].map((dx, index) => stroke(`M800 92Q${800 + dx * 0.4} 260 ${800 + dx} 452`, tone(hues[1 + (index % 4)], 0.7), 5)).join('');
    const birch = (x, top) => `<rect x="${x - 11}" y="${top}" width="22" height="${500 - top}" fill="${tone(light ? '#FFFFFF' : '#D9D6E8', 0.92)}"/>` + range(8, index => `<rect x="${x - 11 + (index % 2) * 9}" y="${top + 20 + index * 34}" width="13" height="4.4" fill="${tone('#3A3A44', 0.7)}"/>`) + range(13, index => dot(x - 74 + (index % 5) * 37, top - 40 + Math.floor(index / 5) * 38 + (index % 2) * 9, 34, tone(index % 2 ? '#7CBF63' : '#94CF78', light ? 0.72 : 0.5)));
    return sky(tone(light ? '#B4DDF2' : '#201C48', 0.8), tone(light ? '#FFF3CE' : '#B0708A', 0.55)) + halo('midnight', 1180, 372, 440, tone('#FFC46A', 0.95), 0.7) + dot(1180, 372, 72, tone('#FFD77A', 0.95), ' class="glow"')
      + hill(400, 60, 30, tone('#5E8FA0', light ? 0.36 : 0.4)) + hill(442, 46, -80, tone('#7DB968', light ? 0.6 : 0.42)) + birch(128, 130) + birch(258, 190) + birch(1452, 136) + ribbons + pole + hill(484, 36, 60, tone('#5DA04C', light ? 0.72 : 0.52))
      + range(74, index => bloom(random() * 1600, 470 + random() * 70, 6, 10 + random() * 11, 4, tone(hues[index % 5], 0.92), tone(index % 5 === 1 ? '#B8761A' : c.gold, 0.95), index * 13));
  },

  'inti-raymi'({ tone, random, light }) {
    const c = colors;
    const [gold, stone] = [tone(light ? '#E19A1C' : '#FFC62E', 0.94), tone(light ? '#A4551A' : '#7A3510', light ? 0.8 : 0.95)];
    const sun = at(800, 214, `<g class="turn">${range(24, index => `<g transform="rotate(${index * 15})">${index % 2 ? stroke('M0-132q14-18 0-36t0-34', gold, 9) : shape('M-15-126L0-218L15-126Z', gold)}</g>`)}</g>` + dot(0, 0, 124, gold) + dot(0, 0, 106, 'none', ` stroke="${stone}" stroke-width="5"`)
      + shape('M-58-34H-16V-14H-58ZM58-34H16V-14H58Z', stone) + shape('M-10-30H10V24H22V38H-22V24H-10Z', stone) + shape('M-44 56H44V74H-44Z', stone) + range(5, index => `<rect x="${-36 + index * 16}" y="60" width="8" height="10" fill="${gold}"/>`) + dot(-37, -24, 5, gold) + dot(37, -24, 5, gold) + stroke('M-76 8h22M54 8h22M-70 24h16M54 24h16', stone, 6));
    const peak = (x, top, half, amount) => shape(`M${x - half} 520L${n1(x - half * 0.3)} ${n1(top + 72)}L${x} ${top}L${n1(x + half * 0.34)} ${n1(top + 86)}L${x + half} 520Z`, tone(light ? '#8A6FA0' : '#5A3A5E', amount)) + shape(`M${n1(x - half * 0.22)} ${n1(top + 53)}L${x} ${top}L${n1(x + half * 0.25)} ${n1(top + 63)}L${n1(x + half * 0.1)} ${n1(top + 52)}L${x} ${n1(top + 76)}L${n1(x - half * 0.1)} ${n1(top + 50)}Z`, tone('#FFF6E4', 0.9));
    const terrace = range(5, row => shape(`M0 ${444 + row * 24}H${n1(560 - row * 26)}l14 24H0ZM1600 ${444 + row * 24}H${n1(1040 + row * 26)}l-14 24H1600Z`, tone(row % 2 ? '#8FA444' : '#6F8B38', light ? 0.66 : 0.52))) + shape('M0 564H456L470 588H1130L1144 564H1600V900H0Z', tone('#6F8B38', light ? 0.72 : 0.44));
    const chakana = (x, y, size, fill, core) => at(x, y, shape('M-12-36H12V-24H24V-12H36V12H24V24H12V36H-12V24H-24V12H-36V-12H-24V-24H-12Z', fill) + dot(0, 0, 9, core), ` scale(${size})`);
    const weave = range(27, index => { const x = index * 62; return shape(`M${x} 26L${x + 31} 0L${x + 62} 26L${x + 31} 52Z`, tone([c.red, c.gold, c.teal, c.magenta][index % 4], 0.84)) + shape(`M${x + 17} 26L${x + 31} 14L${x + 45} 26L${x + 31} 38Z`, tone(c.cream, 0.9)); });
    return sky(tone(light ? '#FFD98C' : '#4A1808', 0.8), tone(light ? '#FFF2D2' : '#A8481C', 0.55)) + halo('inti', 800, 214, 560, tone('#FFB52E', 0.95), light ? 0.6 : 0.5) + peak(180, 214, 300, light ? 0.5 : 0.7) + peak(1420, 200, 310, light ? 0.5 : 0.7) + peak(430, 288, 230, light ? 0.62 : 0.82) + peak(1180, 292, 230, light ? 0.62 : 0.82)
      + sun + terrace + weave + chakana(110, 150, 1.2, tone(c.red, 0.86), gold) + chakana(1490, 150, 1.2, tone(c.red, 0.86), gold) + chakana(318, 112, 0.72, tone(c.teal, 0.86), gold) + chakana(1282, 112, 0.72, tone(c.teal, 0.86), gold) + falling('petal', random, 24, (x, y, seed) => dot(x, y, 1.6 + seed * 2.6, gold));
  },

  qixi({ tone, random, light }) {
    const c = colors;
    const river = range(280, index => { const t = random(); const spread = (random() + random() - 1) * 150; return dot(t * 1700 - 50, 410 - t * 330 + spread, 0.8 + random() ** 2 * 3.2, tone(['#FFFFFF', '#BFD0FF', '#FFC6E6', '#FFE7A8'][index % 4], light ? 0.9 : 0.78), index % 4 ? '' : twinkle(index)); });
    const magpie = (x, y, size, flip, index) => at(x, y, `<g class="rise b${index % 4}">${shape('M-46 4C-24-10 0-14 24-4L46-8L30 6C16 20-14 20-30 12L-86 22Z', tone(light ? '#33306A' : '#C9CCFF', light ? 0.82 : 0.86))}${shape(index % 2 ? 'M-20-2C-26-40 2-62 22-68C16-44 20-22 14-2Z' : 'M-22 4C-30 34-6 54 10 62C8 38 16 22 14 6Z', tone(light ? '#5B57A8' : '#8F95EE', light ? 0.8 : 0.86))}${shape('M-4 6C6 14 18 12 26 4L10 0Z', tone(c.white, 0.95))}</g>`, ` scale(${size * flip} ${size})`);
    const bridge = range(13, index => { const t = index / 12; return magpie(420 + t * 760, 372 - Math.sin(t * Math.PI) * 128, 0.62 + (index % 3) * 0.08, index < 6.5 ? 1 : -1, index); });
    const bright = (x, y, r, hue, id) => halo(id, x, y, r * 5.4, tone(hue, 0.95), 0.65) + shape(`M${x} ${y - r * 2}Q${n1(x + r * 0.24)} ${n1(y - r * 0.24)} ${x + r * 2} ${y}Q${n1(x + r * 0.24)} ${n1(y + r * 0.24)} ${x} ${y + r * 2}Q${n1(x - r * 0.24)} ${n1(y + r * 0.24)} ${x - r * 2} ${y}Q${n1(x - r * 0.24)} ${n1(y - r * 0.24)} ${x} ${y - r * 2}Z`, tone(light ? hue : '#FFFFFF', 0.96), ' class="glow"');
    const figure = (x, robe, sash, tall) => at(x, 336, shape('M-9-22C-26 6-30 50-34 86H34C30 50 26 6 9-22Z', tone(robe, 0.92)) + shape('M-11-12C-34 6-44 26-46 46L-30 44C-24 24-14 12-4 4ZM11-12C34 6 44 26 46 46L30 44C24 24 14 12 4 4Z', tone(robe, 0.8)) + `<rect x="-15" y="12" width="30" height="8" fill="${tone(sash, 0.95)}"/>${dot(0, -36, 13, tone('#F6D3B8', 0.95))}${shape('M-14-36A14 14 0 0 1 14-36L10-44H-10Z', tone('#20183A', 0.95))}${tall ? dot(-8, -54, 8, tone('#20183A', 0.95)) + dot(8, -54, 8, tone('#20183A', 0.95)) + stroke('M-38 10C-70-30-52-66-22-70M38 10C70-30 52-66 22-70', tone('#FFC6E6', 0.8), 5) : dot(0, -54, 7, tone('#20183A', 0.95))}`);
    return sky(tone(light ? '#C9C6F5' : '#080A24', 0.85), tone(light ? '#FBEFF8' : '#352C72', 0.65)) + (light ? '' : starfield(80, random, tone(c.white, 0.55), 420)) + stroke('M-60 420C400 330 1000 260 1660 90', tone(light ? '#FFFFFF' : '#5A58B8', light ? 0.7 : 0.55), 210, ' stroke-opacity=".42"') + stroke('M-60 420C400 330 1000 260 1660 90', tone(light ? '#FFFFFF' : '#8F86E0', light ? 0.8 : 0.5), 110, ' stroke-opacity=".5"') + river
      + bright(320, 136, 15, '#7FB2FF', 'vega') + bright(1300, 250, 14, '#FFB37A', 'altair') + bridge + cloud(196, 432, 1.5, tone(light ? c.white : '#3A347A', 0.9), tone(light ? '#A9A3E6' : '#7C76CC', 0.7)) + cloud(1410, 432, 1.55, tone(light ? c.white : '#3A347A', 0.9), tone(light ? '#A9A3E6' : '#7C76CC', 0.7)) + figure(320, '#F083B6', '#F4C04A', true) + figure(1282, '#4C86D6', '#F4C04A', false);
  },

  'mid-autumn'({ tone, random, light }) {
    const c = colors;
    const moon = tone(light ? '#FFFBEA' : '#FFF0C4', 0.97);
    const shade = tone(light ? '#F2DDA2' : '#EBD08E', 0.96);
    const [cloudFill, cloudLine] = [tone(light ? '#FFFFFF' : '#2A4C68', light ? 0.88 : 0.9), tone(light ? '#D9B25C' : '#E8C878', 0.7)];
    const sprig = (x, y, flip) => at(x, y, stroke('M0 0C70 10 130 44 210 50C262 54 300 84 340 90M120 30C150 8 190 2 220 6M190 48C210 80 246 96 270 98', tone(light ? '#6B4A22' : '#B08C54', 0.75), 6) + [[60, 10, -30], [120, 26, 24], [170, 40, -36], [230, 50, 20], [280, 76, -28], [320, 88, 14], [206, 4, -14], [262, 98, 30]].map(([lx, ly, turn]) => `<g transform="translate(${lx} ${ly}) rotate(${turn})">${shape('M0 0C10-26 40-34 70-22C52 0 24 8 0 0Z', tone('#4F8A55', 0.82))}</g>`).join('') + range(42, index => { const k = index % 7; return bloom(50 + k * 42 + random() * 26, 14 + k * 11 + random() * 24, 4, 9, 3.8, tone(index % 3 ? '#FFC44A' : '#FFDD86', 0.95), tone('#D9861C', 0.9), index * 40); }), ` scale(${flip} 1)`);
    return sky(tone(light ? '#E8DDB6' : '#071A2C', 0.8), tone(light ? '#FFF8E6' : '#1F4E70', 0.65)) + (light ? '' : starfield(70, random, tone(c.white, 0.65), 380)) + halo('moonlight', 800, 214, 500, tone('#FFE7A6', 0.95), light ? 0.8 : 0.5)
      + dot(800, 214, 182, moon) + [[730, 140, 30], [872, 282, 38], [760, 300, 20], [900, 150, 22], [700, 236, 16]].map(([x, y, r]) => dot(x, y, r, shade)).join('') + at(838, 236, rabbit(tone(light ? '#FFFFFF' : '#FFFFFF', 0.98), tone('#F4A9B8', 0.9)) + at(-78, 46, shape('M-24-20H24L16 24H-16Z', tone('#8A6A3A', 0.9)) + stroke('M18-46L2-16', tone('#6B4A22', 0.9), 7)), ' scale(1.05)')
      + stroke('M986 352C960 300 996 250 960 196M962 262C990 250 1004 230 1010 206', tone('#7A5A2C', 0.72), 9) + range(18, index => dot(960 + Math.cos(index * 2.4) * (16 + index * 3), 176 + Math.sin(index * 2.4) * (12 + index * 2), 17, tone(index % 3 ? '#6E9A56' : '#F2C04E', 0.7)))
      + cloud(560, 362, 1.35, cloudFill, cloudLine) + cloud(1050, 372, 1.5, cloudFill, cloudLine) + cloud(800, 408, 1.7, cloudFill, cloudLine) + cloud(210, 398, 1.2, cloudFill, cloudLine) + cloud(1400, 402, 1.25, cloudFill, cloudLine) + sprig(-10, 40, 1) + sprig(1610, 40, -1)
      + falling('petal', random, 45, (x, y, seed) => dot(x, y, 1.8 + seed * 2.6, tone('#FFC44A', 0.82)));
  },

  diwali({ tone, random, light }) {
    const c = colors;
    const [outer, inner] = [tone('#FF9A2E', 0.95), tone('#FFF2B8', 0.98)];
    const ring = (count, r, draw) => range(count, index => `<g transform="rotate(${n1((index * 360) / count)}) translate(0 ${-r})">${draw(index)}</g>`);
    const rangoli = at(800, 214, halo('rangoli', 0, 0, 380, tone('#FFB03B', 0.9), light ? 0.55 : 0.42) + `<g class="turn">` + ring(24, 176, index => shape('M0-26C14-12 14 6 0 16C-14 6-14-12 0-26Z', tone([c.magenta, c.orange, c.teal][index % 3], 0.88))) + ring(12, 128, index => shape('M0-36C24-16 22 14 0 28C-22 14-24-16 0-36Z', tone(index % 2 ? '#F4C04A' : '#E8437F', 0.92)) + dot(0, 0, 6, inner)) + ring(12, 82, index => shape('M0-24C16-10 14 10 0 20C-14 10-16-10 0-24Z', tone(index % 2 ? c.violet : c.teal, 0.9))) + ring(8, 40, () => shape('M0-22C13-10 12 8 0 16C-12 8-13-10 0-22Z', tone(c.orange, 0.95))) + ring(36, 212, () => dot(0, 0, 4, tone('#FFD98A', 0.92))) + '</g>' + dot(0, 0, 20, tone(c.gold, 0.96)) + flame(0, -4, 1.3, outer, inner, 0));
    return sky(tone(light ? '#FFD9A6' : '#220A22', 0.8), tone(light ? '#FFF4E2' : '#6A1F4C', 0.6)) + (light ? '' : starfield(56, random, tone('#FFE2B0', 0.65), 380))
      + [[190, 146, 86], [1410, 142, 92], [420, 82, 54], [1180, 84, 56]].map(([x, y, r], index) => firework(x, y, r, tone([c.gold, c.magenta, c.teal, c.orange][index], light ? 0.72 : 0.82), inner, index)).join('') + rangoli
      + [[-20, 620], [980, 1620]].map(([from, to]) => garland([from, 8], [to, 8], 26, 14, tone('#7A8F3A', 0.7), (x, y, index) => marigold(x, y, 17, tone('#F07F13', 0.92), tone('#FFB72E', 0.94)) + (index % 3 ? '' : shape(`M${n1(x)} ${n1(y + 16)}q12 22 0 46q-12-24 0-46Z`, tone('#5C9A44', 0.85))))).join('')
      + range(11, index => (Math.abs(index - 5) < 3 ? '' : diya(70 + index * 146, 440 + (index % 2) * 34, 1.05, tone('#B8481E', 0.92), tone(c.gold, 0.95), outer, inner, index))) + range(5, index => diya(560 + index * 120, 502 + Math.abs(index - 2) * -8, 0.8, tone('#B8481E', 0.92), tone(c.gold, 0.95), outer, inner, index + 20));
  },

  halloween({ tone, random, light }) {
    const c = colors;
    const [ink, skin, rib, glow] = [tone(light ? '#4A2E4E' : '#07050C', light ? 0.82 : 0.97), tone('#EE7420', 0.92), tone('#A8430C', 0.9), tone('#FFE07A', 0.97)];
    const house = at(1150, 424, shape('M-92 60V-74H-40V-128H24V-74H88V60Z', ink) + shape('M-108-70L-66-136L-24-70ZM-54-122L-8-214L38-122ZM16-70L56-130L104-70Z', ink) + stroke('M-8-214V-242', ink, 5) + [[-76, -46], [-18, -100], [46, -46], [-18, -34]].map(([x, y], index) => shape(`M${x} ${y + 34}V${y + 10}A11 11 0 0 1 ${x + 22} ${y + 10}V${y + 34}Z`, glow, twinkle(index))).join('') + shape('M-18 60V18A17 17 0 0 1 16 18V60Z', tone('#C24F12', 0.9)));
    const deadTree = (x, flip) => at(x, 520, stroke('M0 0C-6-90 14-150 0-250M4-120C44-150 60-190 96-206M0-170C-34-196-44-236-78-250M60-176C70-206 66-226 78-250M2-236C16-268 40-276 46-306M-40-216C-50-236-44-256-54-276', ink, 13), ` scale(${flip} 1)`);
    const web = stroke('M0 0L230 40M0 0L190 130M0 0L110 200M0 0L20 230M96 16Q92 46 80 56Q70 78 46 86Q30 100 8 96M160 28Q152 74 134 92Q114 126 78 144Q50 164 14 160M222 40Q210 100 184 126Q152 172 106 194Q66 222 20 226', tone(light ? '#8A6A86' : '#8A78A8', 0.6), 2.4);
    return sky(tone(light ? '#E9C9A0' : '#0C0716', 0.8), tone(light ? '#FBE9CF' : '#4A2456', 0.65)) + (light ? '' : starfield(46, random, tone(c.white, 0.55), 280)) + halo('moonlight', 1010, 214, 420, tone('#FF9A3C', 0.95), 0.55) + dot(1010, 214, 152, tone(light ? '#F6A548' : '#FFB04E', 0.93)) + [[958, 160, 22], [1066, 252, 30], [968, 276, 15]].map(([x, y, r]) => dot(x, y, r, tone('#E08A30', 0.95))).join('')
      + cloud(420, 168, 1.3, tone(light ? '#D8B79A' : '#2E1B40', 0.75)) + cloud(1370, 124, 1.1, tone(light ? '#D8B79A' : '#2E1B40', 0.75)) + [[830, 112, 0.95], [930, 194, 0.62], [700, 184, 0.7], [1180, 96, 0.8], [560, 96, 0.6], [1280, 214, 0.55], [1090, 156, 0.5]].map(([x, y, size], index) => bat(x, y, size, ink, index)).join('')
      + hill(446, 66, 80, tone(light ? '#8A6286' : '#1E1230', light ? 0.6 : 0.95)) + house + deadTree(180, 1) + deadTree(1500, -1) + hill(498, 40, -60, ink) + web + at(1600, 0, web, ' scale(-1 1)')
      + pumpkin(330, 452, 1.28, skin, rib, glow, 1) + pumpkin(464, 480, 0.86, skin, rib, glow, 2) + pumpkin(676, 498, 0.62, skin, rib, glow, 0) + pumpkin(1330, 462, 1.05, skin, rib, glow, 3) + pumpkin(1436, 492, 0.7, skin, rib, glow, 0);
  },

  'dia-de-muertos'({ tone, random, light }) {
    const c = colors;
    const hues = [c.magenta, c.teal, c.gold, c.violet, c.orange, c.leaf];
    const [petal, core] = [tone('#F58A12', 0.92), tone('#FFC03A', 0.95)];
    const flag = (x, y, hue, index) => at(x, y, `<g class="sway-top s${index % 3}"><path fill-rule="evenodd" d="M-40 0H40V66L32 78L24 66L16 78L8 66L0 78L-8 66L-16 78L-24 66L-32 78L-40 66ZM-8 34A10 10 0 1 0-28 34A10 10 0 1 0-8 34ZM28 34A10 10 0 1 0 8 34A10 10 0 1 0 28 34ZM0 40L6 52H-6ZM-26 8L-20 16L-26 24L-32 16ZM26 8L32 16L26 24L20 16ZM0 8L6 16L0 24L-6 16Z" fill="${tone(hue, 0.86)}"/></g>`);
    const skull = at(800, 252, halo('altar', 0, 10, 330, tone('#FFB03B', 0.9), light ? 0.5 : 0.45) + shape('M0-122C78-122 116-70 112-8C110 26 92 44 70 54L64 96H-64L-70 54C-92 44-110 26-112-8C-116-70-78-122 0-122Z', tone('#FFF8EC', 0.97))
      + [-44, 44].map((x, side) => range(12, index => { const angle = (index / 12) * 6.283; return dot(x + Math.cos(angle) * 31, -8 + Math.sin(angle) * 31, 8.4, tone(hues[side ? 1 : 0], 0.9)); }) + dot(x, -8, 27, tone('#2A1830', 0.95)) + bloom(x, -8, 6, 17, 5, core, petal)).join('') + shape('M0 22C-13 34-14 46-6 48L0 40L6 48C14 46 13 34 0 22Z', tone('#2A1830', 0.95)) + stroke('M-52 70Q0 86 52 70M-34 64V84M-17 68V89M0 70V91M17 68V89M34 64V84', tone('#2A1830', 0.9), 4)
      + bloom(0, -74, 8, 30, 8, tone(c.magenta, 0.92), core) + [[-32, -92, 1], [32, -92, 1], [-62, -66, 3], [62, -66, 3]].map(([x, y, k]) => shape(`M${x} ${y - 11}q10 11 0 22q-10-11 0-22Z`, tone(hues[k], 0.9))).join('') + stroke('M-90 26q-10 16 6 24M90 26q10 16-6 24M-14 58q14 9 28 0', tone(c.teal, 0.9), 5) + [-1, 1].map(side => [0, 1, 2].map(k => marigold(side * (66 + k * 34), -112 + k * 34, 27 - k * 3, petal, core)).join('')).join('') + marigold(0, -136, 32, petal, core));
    return sky(tone(light ? '#FFD9B8' : '#0A1C28', 0.8), tone(light ? '#FFF3E0' : '#3A3458', 0.65)) + (light ? '' : starfield(50, random, tone('#FFE2B0', 0.6), 330)) + garland([-20, 14], [800, 10], 32, 9, tone('#8A6A4A', 0.7), (x, y, index) => flag(x, y, hues[index % 6], index)) + garland([800, 10], [1620, 14], 32, 9, tone('#8A6A4A', 0.7), (x, y, index) => flag(x, y, hues[(index + 3) % 6], index)) + skull
      + [[140, 470, 118, 30], [214, 478, 82, 26], [300, 474, 140, 30], [388, 482, 74, 24], [470, 486, 100, 24], [1130, 486, 98, 24], [1214, 482, 76, 24], [1300, 474, 142, 30], [1388, 478, 84, 26], [1464, 470, 120, 30]].map(([x, base, height, width], index) => halo(`vela${index}`, x, base - height - 14, 76, tone(c.amber, 0.9), 0.5) + candle(x, base, height, width, tone(['#FFF3DA', '#F490B4', '#8FD6CC'][index % 3], 0.9), tone('#FF9A2E', 0.95), tone('#FFF2B8', 0.98), index)).join('')
      + range(34, index => marigold(index * 49 + random() * 18, 488 + random() * 34 + (index % 2) * 22, 24 + random() * 12, petal, core)) + falling('petal', random, 45, (x, y, seed) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(4 + seed * 4)}" ry="3" fill="${seed > 0.5 ? petal : core}"/>`);
  },

  thanksgiving({ tone, random, light }) {
    const hues = ['#C8401C', '#E8821E', '#F0B03A', '#A32E1E', '#8A5A24'];
    const wheat = (x, y, turn, size) => at(x, y, stroke('M0 0C4-60-4-120 0-170', tone('#C8963A', 0.85), 5) + range(9, index => [-1, 1].map(side => `<ellipse cx="${side * 11}" cy="${-84 - index * 13}" rx="6" ry="13" fill="${tone(index % 2 ? '#E8B84E' : '#D9A23C', 0.92)}" transform="rotate(${side * 30} ${side * 11} ${-84 - index * 13})"/>`).join('')) + `<ellipse cy="-206" rx="6" ry="15" fill="${tone('#E8B84E', 0.92)}"/>`, ` rotate(${turn}) scale(${size})`);
    const bough = (x, flip) => at(x, -10, stroke('M0 0C120 30 230 26 330 90M150 22C190 70 230 90 260 150M70 10C90 60 96 100 130 140', tone('#6B4426', 0.8), 12) + [[60, 22, 1, 20], [118, 60, 1.15, -24], [176, 40, 1.2, 14], [132, 142, 1.05, 40], [232, 66, 1.1, -18], [262, 152, 1.15, 26], [322, 94, 1.25, -8], [214, 118, 0.85, 60], [292, 48, 0.85, 12], [20, 70, 0.95, -30]].map(([lx, ly, size, turn], index) => maple(lx, ly, size, turn, tone(hues[index % 4], 0.9), tone('#7A3A14', 0.6))).join(''), ` scale(${flip} 1)`);
    return sky(tone(light ? '#FBD9A0' : '#1C120C', 0.75), tone(light ? '#FFF3DE' : '#6E3A1C', 0.6)) + halo('harvest', 800, 300, 520, tone('#FFB84E', 0.95), light ? 0.65 : 0.45) + dot(800, 300, 108, tone(light ? '#FBB04A' : '#FFC462', 0.86), ' class="glow"')
      + hill(388, 78, 20, tone('#C98A3A', light ? 0.42 : 0.36)) + hill(430, 60, -90, tone('#A8642A', light ? 0.52 : 0.46)) + bough(-10, 1) + bough(1610, -1)
      + [[210, 500, -16, 1.1], [246, 504, -5, 1.2], [282, 502, 8, 1.1], [1322, 502, -8, 1.1], [1358, 504, 5, 1.2], [1394, 500, 16, 1.1]].map(args => wheat(...args)).join('') + hill(496, 34, 60, tone('#8A4E20', light ? 0.6 : 0.6))
      + pumpkin(420, 462, 1.2, tone('#E8751A', 0.92), tone('#A8480E', 0.9), '', 0) + pumpkin(548, 486, 0.78, tone('#F0A03A', 0.92), tone('#B86A14', 0.9), '', 0) + pumpkin(1180, 464, 1.15, tone('#E8751A', 0.92), tone('#A8480E', 0.9), '', 0) + pumpkin(1060, 488, 0.74, tone('#F7E3B8', 0.94), tone('#C9A05E', 0.9), '', 0)
      + falling('petal', random, 18, (x, y, seed, layer) => maple(x, y, 0.24 + seed * 0.24, seed * 360, tone(hues[layer], 0.85), tone('#7A3A14', 0.5)));
  },

  hanukkah({ tone, random, light }) {
    const c = colors;
    const [silver, outer, inner] = [tone(light ? '#3D66B8' : '#D9E4F7', 0.92), tone('#FFB03B', 0.95), tone('#FFF6CF', 0.98)];
    // Nine lights: eight branches at one height and the raised shamash in the middle.
    const arms = [1, 2, 3, 4].map(k => `M${800 - k * 62} 196V206A${k * 62} ${k * 40} 0 0 0 ${800 + k * 62} 206V196`).join('');
    const menorah = halo('menorah', 800, 170, 430, tone('#FFC76B', 0.95), light ? 0.6 : 0.45) + stroke(`${arms}M800 168V414`, silver, 13) + shape('M712 430C732 404 770 404 784 396H816C830 404 868 404 888 430Z', silver) + dot(800, 246, 13, silver) + dot(800, 326, 13, silver) + dot(800, 380, 13, silver)
      + range(9, index => { const x = 800 + (index - 4) * 62; const top = index === 4 ? 150 : 180; return `<rect x="${x - 15}" y="${top}" width="30" height="11" rx="4" fill="${silver}"/>` + candle(x, top, 58, 14, tone(index % 2 ? '#A9C6F5' : '#FFFFFF', 0.96), outer, inner, index); });
    const star = (x, y, r, index) => stroke(`M${x} ${y - r}L${n1(x + r * 0.866)} ${n1(y + r * 0.5)}H${n1(x - r * 0.866)}ZM${x} ${y + r}L${n1(x - r * 0.866)} ${n1(y - r * 0.5)}H${n1(x + r * 0.866)}Z`, tone(light ? '#5E86D6' : '#A9C6FF', 0.75), r > 24 ? 5 : 3, twinkle(index));
    const dreidel = (x, y, size, turn, hue) => at(x, y, `<rect x="-6" y="-66" width="12" height="30" rx="4" fill="${tone(hue, 0.95)}"/>` + shape('M-36-38H36V22L0 62L-36 22Z', tone(hue, 0.9)) + shape('M8-38H36V22L0 62L8 22Z', tone('#1E3F86', 0.6)) + `<rect x="-26" y="-24" width="24" height="34" rx="4" fill="none" stroke="${tone('#FFE2A0', 0.95)}" stroke-width="4"/>`, ` rotate(${turn}) scale(${size})`);
    return sky(tone(light ? '#C3D5F5' : '#061029', 0.85), tone(light ? '#F6F9FF' : '#1E4287', 0.6)) + (light ? '' : starfield(74, random, tone(c.white, 0.7), 420)) + [[150, 110, 40], [330, 220, 26], [470, 90, 18], [1130, 90, 18], [1278, 216, 28], [1450, 112, 42], [80, 300, 18], [1536, 296, 20]].map(([x, y, r], index) => star(x, y, r, index)).join('')
      + hill(436, 40, 60, tone(light ? '#FFFFFF' : '#2A4F92', light ? 0.8 : 0.6)) + hill(478, 34, -80, tone(light ? '#E3ECFB' : '#3A62A8', light ? 0.95 : 0.6)) + menorah + dreidel(330, 420, 1.15, 12, '#2F6BD0') + dreidel(1282, 424, 1.05, -14, '#4E8AE6') + range(12, index => dot((index < 6 ? 420 : 1080) + (index % 6) * 22, 458 + (index % 3) * 9, 12, tone(index % 2 ? '#F4C04A' : '#FFD97A', 0.94), twinkle(index)))
      + falling('snow', random, 72, (x, y, seed) => dot(x, y, 1.5 + seed * 2.4, tone(light ? '#8FAEE0' : c.white, light ? 0.6 : 0.8)));
  },

  kwanzaa({ tone, random, light }) {
    const c = colors;
    const [red, black, green] = [tone('#C8242B', 0.94), tone(light ? '#1E1A16' : '#3A342A', 0.96), tone('#2C8C46', 0.94)];
    const wood = tone('#8A5426', 0.92);
    // Three red candles on the left, one black in the center, three green on the right.
    const kinara = halo('kinara', 800, 180, 440, tone('#FFB44A', 0.95), light ? 0.62 : 0.45) + shape('M560 402L620 336H700L730 316H870L900 336H980L1040 402Z', wood) + shape('M540 402H1060V426H540Z', tone('#6B3E1A', 0.94)) + stroke('M600 384H1000', tone(c.gold, 0.9), 6, ' stroke-dasharray="16 12"')
      + [red, red, red, black, green, green, green].map((wax, index) => { const x = 800 + (index - 3) * 62; const base = 342 - (3 - Math.abs(index - 3)) * 9; return `<rect x="${x - 18}" y="${base - 6}" width="36" height="16" rx="4" fill="${tone(c.gold, 0.9)}"/>` + candle(x, base, 150, 24, wax, tone('#FF9A2E', 0.95), tone('#FFF2B8', 0.98), index); }).join('');
    const kente = (y, offset) => range(20, index => { const x = index * 82; const set = [c.red, c.gold, c.leaf, '#1E1A16'][(index + offset) % 4]; const alt = [c.gold, '#1E1A16', c.red, c.leaf][(index + offset) % 4];
      return `<rect x="${x}" y="${y}" width="82" height="46" fill="${tone(set, 0.84)}"/>` + (index % 2 ? shape(`M${x} ${y + 46}L${x + 41} ${y}L${x + 82} ${y + 46}Z`, tone(alt, 0.88)) + shape(`M${x + 22} ${y + 46}L${x + 41} ${y + 24}L${x + 60} ${y + 46}Z`, tone(set, 0.84)) : [0, 1, 2].map(k => `<rect x="${x + 10 + k * 24}" y="${y + 6}" width="13" height="34" fill="${tone(alt, 0.88)}"/>`).join('')); });
    const corn = (x, y, turn) => at(x, y, shape('M-24 40C-34-10-22-64 0-84C22-64 34-10 24 40Z', tone('#F2B93B', 0.94)) + range(5, row => range(4, column => dot(-14 + column * 9.4, -48 + row * 18, 4, tone('#D9901E', 0.85)))) + shape('M0 62C-44 40-46-4-38-34C-24-6-8 20 0 62ZM0 62C44 40 46-4 38-34C24-6 8 20 0 62Z', tone('#4F9A46', 0.9)), ` rotate(${turn})`);
    return sky(tone(light ? '#F4DFAE' : '#120F08', 0.8), tone(light ? '#FFF8E6' : '#4A3216', 0.65)) + (light ? '' : starfield(40, random, tone('#FFE2B0', 0.55), 300)) + kente(0, 0) + kinara + kente(476, 2) + at(330, 408, shape('M-86-10C-80 58 80 58 86-10Z', tone('#9A5C2A', 0.92)) + `<ellipse cy="-10" rx="86" ry="16" fill="${tone('#6B3E1A', 0.94)}"/>` + [[-50, -26, c.red], [-10, -34, c.orange], [32, -28, c.leaf], [58, -20, c.gold], [-28, -14, c.gold], [12, -12, c.red]].map(([x, y, hue]) => dot(x, y, 24, tone(hue, 0.92))).join('') + stroke('M-66 24H66', tone(c.gold, 0.85), 5, ' stroke-dasharray="8 9"')) + corn(1216, 400, -16) + corn(1286, 396, 4) + corn(1354, 402, 20);
  },
};

export const festivalMotionCss = [
  '.snow{animation:fall-layer 34s linear infinite}.snow.f1{animation-duration:25s}.snow.f2{animation-duration:18s}@keyframes fall-layer{from{transform:translate(0,0)}to{transform:translate(0,900px)}}',
  '.petal{animation:petal-layer 40s linear infinite}.petal.f1{animation-duration:31s}.petal.f2{animation-duration:26s}@keyframes petal-layer{from{transform:translate(0,0)}50%{transform:translate(26px,450px)}to{transform:translate(0,900px)}}',
  '.burst{animation:burst 6s ease-out infinite}.burst.b1{animation-delay:-1.5s}.burst.b2{animation-delay:-3.1s}.burst.b3{animation-delay:-4.6s}@keyframes burst{0%{transform:scale(.12);opacity:0}14%{opacity:1}55%{transform:scale(1);opacity:1}100%{transform:scale(1.06);opacity:.12}}',
  '.sway-top{animation:sway-top 6s ease-in-out infinite alternate}.sway-top.s1{animation-duration:7.4s;animation-direction:alternate-reverse}.sway-top.s2{animation-duration:8.6s}@keyframes sway-top{from{transform:rotate(-2.4deg)}to{transform:rotate(2.4deg)}}',
  '.flicker{animation:flicker 1.9s ease-in-out infinite alternate}.flicker.t1{animation-delay:-.5s}.flicker.t2{animation-delay:-1.1s}.flicker.t3{animation-delay:-1.6s}@keyframes flicker{from{transform:scale(1,1)}50%{transform:scale(.93,1.08)}to{transform:scale(1.05,.95)}}',
  '.turn{animation:turn 180s linear infinite}@keyframes turn{to{transform:rotate(360deg)}}',
];
