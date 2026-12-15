// Draws the Christmas garland tile and the logo wreath as SVG files in
// public/images/seasonal/. Run with `node scripts/generate-christmas-art.mjs`
// after changing a shape or colour here; the output is committed.
import { mkdirSync, writeFileSync } from "node:fs";

// Seeded, so a rerun draws the same picture.
let seed = 20261225;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const between = (low, high) => low + (high - low) * random();
const round = (value) => Math.round(value);

// Needle colours from the shadowed back of a bough to its lit tips.
const greens = ["#0a241b", "#113a2a", "#1a553b", "#27734c", "#5aa272"];

// One evergreen bough: a stem with needles down both sides, as line segments
// grouped by colour so each colour becomes a single path.
const bough = (layers, x, y, angle, length, depth) => {
  const count = Math.round(length / 2.4);
  for (let index = 0; index < count; index++) {
    const along = (index + 0.5) / count;
    const stemX = x + Math.cos(angle) * length * along;
    const stemY = y + Math.sin(angle) * length * along;
    const side = index % 2 ? 1 : -1;
    const needleAngle = angle + side * between(0.55, 0.95);
    const needle = between(8.5, 13.5) * (1.05 - along * 0.55);
    // Needles get lighter toward the tip of the bough.
    const shade = Math.min(
      greens.length - 1,
      Math.max(0, depth + (along > 0.6 ? 1 : 0) + (random() > 0.9 ? 1 : 0)),
    );
    layers[shade].push(
      `M${round(stemX)} ${round(stemY)}l${round(Math.cos(needleAngle) * needle)} ${round(Math.sin(needleAngle) * needle)}`,
    );
  }
};

const foliage = (layers) =>
  layers
    .map(
      (segments, shade) =>
        `<path d="${segments.join("")}" stroke="${greens[shade]}" stroke-width="${shade < 2 ? 2.3 : 1.6}" stroke-linecap="round" fill="none"/>`,
    )
    .join("");

const defs = `<defs>
<radialGradient id="cherry" cx="36%" cy="32%" r="70%"><stop offset="0" stop-color="#f0655a"/><stop offset=".45" stop-color="#b81f2e"/><stop offset="1" stop-color="#5f0a17"/></radialGradient>
<radialGradient id="gold" cx="38%" cy="34%" r="70%"><stop offset="0" stop-color="#fffbe8"/><stop offset=".55" stop-color="#ffd978"/><stop offset="1" stop-color="#c8922e"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#ffdf9c" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc861" stop-opacity=".45"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<linearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c62a3a"/><stop offset="1" stop-color="#7d0f20"/></linearGradient>
<filter id="shade" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>`;

const cherry = (x, y, radius) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${round(radius)}" fill="url(#cherry)"/>` +
  `<ellipse cx="${round(x - radius * 0.32)}" cy="${round(y - radius * 0.38)}" rx="${round(radius * 0.3)}" ry="${round(radius * 0.2)}" fill="#fff" opacity=".55"/>`;

const cherryCluster = (x, y, size) =>
  [
    [0, 0, 1],
    [size * 1.5, size * 0.5, 0.9],
    [size * 0.5, size * 1.5, 0.85],
  ]
    .map(([dx, dy, scale]) => cherry(x + dx, y + dy, size * scale))
    .join("");

const bulb = (x, y, radius) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${radius}" fill="url(#gold)"/>`;

const glow = (x, y, radius) =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${radius * 5}" fill="url(#halo)"/>`;

// The garland: a strip that repeats sideways. Each tile is one swag hung from
// its two top corners, so the joins fall under the pins.
const garland = () => {
  const width = 420;
  const height = 138;
  const sag = 62;
  const curve = (x) => 22 + sag * Math.sin((Math.PI * x) / width) ** 2;
  const slope = (x) =>
    Math.atan(((sag * Math.PI) / width) * Math.sin((2 * Math.PI * x) / width));

  const layers = greens.map(() => []);
  // Three passes, back to front, each lighter and a little thinner.
  for (const [depth, spread, step] of [
    [0, 26, 5],
    [1, 18, 6],
    [2, 10, 8],
  ]) {
    for (let x = -30; x < width + 30; x += step) {
      const forward = random() > 0.5 ? 0 : Math.PI;
      const angle = slope(x) + forward + between(-0.75, 0.75);
      const y = curve(x) + between(-spread, spread) * 0.5;
      // Drawn three times, a tile apart, so boughs crossing an edge wrap round.
      const length = between(20, 32);
      const state = seed;
      for (const shift of [-width, 0, width]) {
        seed = state;
        bough(layers, x + shift, y, angle, length, depth);
      }
    }
  }

  let ornaments = "";
  for (const x of [52, 148, 262, 358]) {
    ornaments += cherryCluster(x - 4, curve(x) + 2, 5.2);
  }
  // Bulbs alternate between two glow files, which twinkle out of step.
  const glows = ["", ""];
  [70, 175, 245, 350].forEach((x, index) => {
    ornaments += bulb(x, curve(x) + 11, 5);
    glows[index % 2] += glow(x, curve(x) + 11, 5);
  });
  // A cluster on the pin, split across the tile edge.
  for (const x of [0, width]) {
    ornaments += cherryCluster(x - 5, curve(0) + 1, 5.6);
  }

  const frame = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${defs}`;
  return [
    `${frame}<g filter="url(#shade)" opacity=".6" transform="translate(0 6)">${foliage(layers.map((segments, shade) => (shade < 1 ? segments : [])))}</g>
${foliage(layers)}${ornaments}</svg>`,
    ...glows.map((circles) => `${frame}${circles}</svg>`),
  ];
};

// The wreath: a ring of boughs sized to sit around the round logo, with a bow.
const wreath = () => {
  // Wider than the ring so the outermost needles are not cut off.
  const size = 270;
  const centre = size / 2;
  const layers = greens.map(() => []);
  for (const [depth, spread, count] of [
    [0, 13, 80],
    [1, 10, 70],
    [2, 6, 54],
  ]) {
    for (let index = 0; index < count; index++) {
      const turn = (index / count) * Math.PI * 2 + between(-0.03, 0.03);
      const radius = 92 + between(-spread, spread);
      // Boughs sweep down both sides from the top, as a hung wreath does.
      const flow = Math.sin(turn) >= 0 ? 1 : -1;
      const angle = turn + (flow * Math.PI) / 2 + between(-0.6, 0.6);
      bough(
        layers,
        centre + Math.sin(turn) * radius,
        centre - Math.cos(turn) * radius,
        angle - Math.PI / 2,
        between(15, 24),
        depth,
      );
    }
  }

  let ornaments = "";
  for (const turn of [0.55, 1.6, 2.5, 3.9, 4.75, 5.7]) {
    ornaments += cherryCluster(
      centre + Math.sin(turn) * 92 - 4,
      centre - Math.cos(turn) * 92 - 4,
      4.6,
    );
  }
  for (const turn of [1.05, 2.05, 4.3, 5.25, 0]) {
    const x = centre + Math.sin(turn) * 93;
    const y = centre - Math.cos(turn) * 93;
    ornaments += glow(x, y, 4.4) + bulb(x, y, 4.4);
  }

  const bowY = centre + 94;
  const bow = `<g transform="translate(${centre} ${bowY})">
<path d="M-3 4C-8 14-13 24-18 33l8-2 3 6C-4 28 0 17 2 6z" fill="url(#ribbon)"/>
<path d="M3 4C8 14 13 24 18 33l-8-2-3 6C4 28 0 17-2 6z" fill="url(#ribbon)"/>
<path d="M0 0C-12-16-34-18-38-6c-3 10 12 16 38 6z" fill="url(#ribbon)"/>
<path d="M0 0C12-16 34-18 38-6c3 10-12 16-38 6z" fill="url(#ribbon)"/>
<path d="M-4 1C-14-6-26-8-31-4c6 1 16 3 27 5zM4 1C14-6 26-8 31-4c-6 1-16 3-27 5z" fill="#5f0a17" opacity=".55"/>
<rect x="-6.5" y="-6" width="13" height="13" rx="4" fill="#d43a48"/>
<rect x="-6.5" y="-6" width="13" height="13" rx="4" fill="url(#ribbon)" opacity=".6"/>
</g>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size + 16}" width="${size}" height="${size + 16}">${defs}
<g filter="url(#shade)" opacity=".4" transform="translate(0 4)">${foliage(layers.map((segments, shade) => (shade < 2 ? segments : [])))}</g>
${foliage(layers)}${ornaments}${bow}</svg>`;
};

mkdirSync("public/images/seasonal", { recursive: true });
const [boughs, glowA, glowB] = garland();
writeFileSync("public/images/seasonal/garland.svg", boughs);
writeFileSync("public/images/seasonal/garland-glow-a.svg", glowA);
writeFileSync("public/images/seasonal/garland-glow-b.svg", glowB);
writeFileSync("public/images/seasonal/wreath.svg", wreath());
