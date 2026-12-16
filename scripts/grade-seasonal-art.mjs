// Grades the seasonal decoration images so they sit in the hero photo instead
// of on top of it, and writes them to public/images/seasonal/<theme>/.
// Run from the repo root after changing a master or a number here:
//   node scripts/grade-seasonal-art.mjs
//
// The masters in scripts/seasonal-art/<theme>/ are crisp, saturated cut-outs.
// The hero photo is soft, hazy and blue-green as the page shows it: it is
// drawn at 70% over slate grey, and it is only about as detailed as a 2x or
// 3x screen. Each number below was fitted by measuring, in screenshots, the
// decorations against the bamboo directly behind them (sharpness as the
// ratio of fine to medium detail, grain in flat areas, the hue, saturation
// and brightness of the greens, and the darkest and lightest tones).
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const theme = "christmas";

// The page draws the photo at this strength over this colour (opacity-70 on
// bg-gray-700 in HeroSection), which is where its lifted, cool haze comes from.
const veil = { strength: 0.3, color: [55, 65, 81] };

const grade = {
  // Degrees added to leaf greens, toward the photo's blue-green.
  greenHueShift: 58,
  // Saturation kept in the greens. Reds and golds keep all of theirs, so the
  // decorations still read as Christmas.
  greenSaturation: 0.56,
  // Greens are brightened a little: the photo's foliage is paler than the art's.
  greenLift: 1.25,
  // Standard deviation, in 8-bit steps, of the grain added to match the photo.
  grain: 3.2,
  // Reds and golds take this share of the haze, so they stay rich.
  warmHaze: 0.5,
  // Added to the darkest tones, fading out by mid-grey: the photo's shadows
  // are lifted and blue-green, the art's are near black and warm.
  shadowTint: [3, 13, 20],
};

// One set of files per kind of screen, because the photo is not equally sharp
// on each: an ordinary desktop screen shows it at about half its own size,
// and a 2x desktop or a 3x phone shows it at about full size, where it is
// soft. `blur` is in pixels of the file written, which is sized to the
// screen's own pixels.
const screens = {
  "": { blur: 0.75, widths: { corner: 430, lights: 864, bow: 380 } },
  "-2x": { blur: 1.8, widths: { corner: 860, lights: 1728, bow: 760 } },
  "-phone": { blur: 1.8, widths: { corner: 492, lights: 702, bow: 780 } },
};

// `haze` and `green` scale the veil and the change to the greens for a piece.
// The corners sit in the bamboo and take all of both. The lights shine, so
// they take half the haze. The bow sits on the green card as much as on the
// photo, so its fir takes most of the green change.
const pieces = [
  ["corner-left", "corner", { haze: 1, green: 1 }],
  ["corner-right", "corner", { haze: 1, green: 1 }],
  ["lights", "lights", { haze: 0.5, green: 1 }],
  ["bow", "bow", { haze: 1, green: 0.7 }],
];

// Seeded, so a rerun writes the same files.
let seed = 20261225;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const noise = () =>
  Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random());

const ramp = (value, from, to) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

// Moves one pixel's colour toward the photo's.
const gradePixel = (pixel, offset, { haze, green: greenShare }) => {
  let [r, g, b] = [pixel[offset], pixel[offset + 1], pixel[offset + 2]];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const chroma = max - min;
  let warm = 0;
  if (chroma > 0) {
    let hue =
      max === r
        ? ((g - b) / chroma + 6) % 6
        : max === g
          ? (b - r) / chroma + 2
          : (r - g) / chroma + 4;
    hue *= 60;
    warm =
      (1 - ramp(hue, 40, 62) + ramp(hue, 320, 340)) *
      ramp(chroma / max, 0.25, 0.5);
    // How much of a leaf green this pixel is: full between 75 and 150
    // degrees, fading out toward gold on one side and blue on the other.
    const green = ramp(hue, 52, 75) * (1 - ramp(hue, 150, 185)) * greenShare;
    if (green > 0) {
      hue += green * grade.greenHueShift;
      const saturation =
        (chroma / max) * (1 - green * (1 - grade.greenSaturation));
      const value = Math.min(255, max * (1 + green * (grade.greenLift - 1)));
      const c = value * saturation;
      const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
      const m = value - c;
      [r, g, b] = [
        [c, x, 0],
        [x, c, 0],
        [0, c, x],
        [0, x, c],
        [x, 0, c],
        [c, 0, x],
      ][Math.floor(hue / 60) % 6].map((channel) => channel + m);
    }
  }
  const shadow = 1 - ramp(Math.max(r, g, b), 0, 110);
  const strength = veil.strength * haze * (1 - warm * (1 - grade.warmHaze));
  const speck = grade.grain * noise();
  [r, g, b].forEach((channel, index) => {
    const hazed =
      (channel + shadow * grade.shadowTint[index]) * (1 - strength) +
      veil.color[index] * strength;
    pixel[offset + index] = Math.min(
      255,
      Math.max(0, Math.round(hazed + speck)),
    );
  });
};

const write = async (name, suffix, width, blur, look, quality) => {
  const { data, info } = await sharp(
    `scripts/seasonal-art/${theme}/${name}.webp`,
  )
    .resize({ width })
    .blur(blur)
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let offset = 0; offset < data.length; offset += 4) {
    if (data[offset + 3]) gradePixel(data, offset, look);
  }
  await sharp(data, { raw: info })
    .webp({ quality, alphaQuality: 80 })
    .toFile(`public/images/seasonal/${theme}/${name}${suffix}.webp`);
};

mkdirSync(`public/images/seasonal/${theme}`, { recursive: true });
for (const [suffix, screen] of Object.entries(screens)) {
  for (const [name, kind, look] of pieces) {
    await write(name, suffix, screen.widths[kind], screen.blur, look, 78);
  }
}
// The wreath sits on the nav bar, not the photo. It takes a third of the
// green change and a fifth of the haze, with a light blur, so it agrees with
// the corners but still reads at logo size.
await write("wreath", "", 400, 0.6, { haze: 0.2, green: 0.35 }, 80);
