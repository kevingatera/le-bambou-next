// Renders the Christmas art in public/images/seasonal/ with three.js in a
// headless Chrome: the hero garland and its two glow layers, the sprig over
// the greeting, and the wreath round the logo. The images are committed;
// three.js is not a dependency of the site.
//
// From the repo root, with Chrome and the site's dependencies installed:
// corepack pnpm --dir /tmp/lb4render add three@0.187.0 playwright-core@1.66.0
// CHROME=/path/to/chrome node scripts/generate-christmas-art.mjs
import { chromium } from "/tmp/lb4render/node_modules/playwright-core/index.mjs";
import sharp from "sharp";

// Runs in the page. Scene units are CSS pixels at desktop size, y down.
const render = async (kind) => {
  const T = await import("/three.module.js");
  const [width, height] = {
    garland: [800, 170],
    sprig: [240, 84],
    wreath: [300, 300],
  }[kind];
  const tiles = kind === "garland";
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(width * 2, height * 2);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(0, width, 0, -height, 1, 500);
  camera.position.z = 250;

  // Overcast daylight from above and a little to the left, as in the hero
  // photo, with a cool sky and a green bounce from the grove.
  const sky = new T.DirectionalLight(0xfff6e3, 2.6);
  sky.position.set(width / 2 - 90, 190, 210);
  sky.target.position.set(width / 2, -height / 2, 0);
  sky.castShadow = true;
  Object.assign(sky.shadow.camera, {
    left: -width * 0.62,
    right: width * 0.62,
    top: 260,
    bottom: -260,
    far: 700,
  });
  sky.shadow.mapSize.set(tiles ? 4096 : 2048, 2048);
  sky.shadow.normalBias = 0.22;
  sky.shadow.radius = 3;
  const fill = new T.HemisphereLight(0xd7efff, 0x7c9377, 0.9);
  scene.add(sky, sky.target, fill);

  // What the berries and needles reflect: a bright overcast sky above, the
  // grove around and dark ground below.
  const dome = new T.SphereGeometry(100, 32, 16);
  const tints = [];
  for (let index = 0; index < dome.attributes.position.count; index++) {
    const lift = dome.attributes.position.getY(index) / 100;
    const tint =
      lift > 0.35
        ? new T.Color(0xf4f8ff).multiplyScalar(1.5 + lift)
        : lift > -0.2
          ? new T.Color(0x6f8f74)
          : new T.Color(0x1c2a20);
    tints.push(tint.r, tint.g, tint.b);
  }
  dome.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  const surroundings = new T.Scene();
  surroundings.add(
    new T.Mesh(
      dome,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }),
    ),
  );
  const reflections = new T.PMREMGenerator(renderer).fromScene(surroundings, 0.04);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.75;

  // Seeded, so a rerun draws the same picture.
  let seed = { garland: 462, sprig: 77, wreath: 1225 }[kind];
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const between = (low, high) => low + (high - low) * random();
  const { sin, cos, PI } = Math;
  const matrix = new T.Matrix4();
  const up = new T.Vector3(0, 1, 0);
  const foliage = [];
  const fruit = [];
  const bulbs = [];
  const lights = [];

  // Queues one instance of a unit shape stretched from a point along a vector.
  const place = (batch, x, y, z, dx, dy, dz, radius, color) => {
    const vector = new T.Vector3(dx, -dy, dz);
    matrix.compose(
      new T.Vector3(x + dx / 2, -y - dy / 2, z + dz / 2),
      new T.Quaternion().setFromUnitVectors(up, vector.clone().normalize()),
      new T.Vector3(radius, vector.length(), radius),
    );
    batch.push([matrix.clone(), new T.Color(color)]);
  };

  // One fir shoot: a twig with needles down both sides, shorter and lighter
  // toward the tip.
  const shoot = (x, y, z, angle, length, depth, scale = 1) => {
    const shade = between(0.52, 1.17) * (0.9 + z * 0.02);
    place(
      foliage,
      x,
      y,
      z,
      length * cos(angle),
      length * sin(angle),
      depth,
      1.1 * scale,
      0x634632,
    );
    const count = Math.round((length * 3) / scale);
    for (let index = 0; index < count; index++) {
      const along = index / count;
      const side = index % 2 ? 1 : -1;
      const needleAngle =
        angle + side * between(0.45, 1.4) * (1 - 0.6 * along);
      const needle = between(7, 16) * (1 - 0.35 * along) * scale;
      const color = new T.Color().setHSL(
        between(0.215, 0.36),
        between(0.24, 0.51),
        between(0.06, 0.21) * shade * (0.65 + along * 0.7),
      );
      place(
        foliage,
        x + along * length * cos(angle),
        y + along * length * sin(angle),
        z + along * depth,
        needle * cos(needleAngle),
        needle * sin(needleAngle),
        between(-6, 6) * scale,
        between(0.48, 1.03) * scale,
        color,
      );
    }
  };

  // A loose bunch of berries, each with its dark calyx. The reds are kept
  // deep, as they would be under an overcast sky.
  const reds = [0x7a0f18, 0x5e0b13, 0x8f1a20, 0x6a0d15];
  const cluster = (x, y, z, count, scale = 1) => {
    const turn = between(0, 6);
    for (let index = 0; index < count; index++) {
      const angle = index * 2.4 + turn;
      const distance = between(3.6, 5.4) * Math.sqrt(index) * scale;
      const radius = between(2.4, 5.2) * scale;
      const cx = x + distance * cos(angle);
      const cy = y + distance * sin(angle) * 0.9 + index * 0.8 * scale;
      const cz = z + 5 - index * 1.4;
      place(
        fruit,
        cx + radius * 0.42 * cos(angle),
        cy + radius * 0.42 * sin(angle) - 0.75,
        cz + radius * 0.89,
        0,
        1.5,
        0,
        0.76 * scale,
        0x3b1812,
      );
      // Its stalk, back to the middle of the bunch.
      place(foliage, x, y, z - 3, cx - x, cy - y, cz - z + 3, 0.55 * scale, 0x4a3524);
      // Slightly oblong, and tilted its own way.
      place(
        fruit,
        cx,
        cy - radius,
        cz,
        between(-0.5, 0.5) * radius,
        2 * radius * between(0.92, 1.14),
        between(-0.5, 0.5) * radius,
        radius,
        reds[Math.floor(between(0, reds.length))],
      );
    }
  };

  // Each bulb is a real warm light, so it lights the needles and berries
  // next to it.
  const lamps = [];
  const bulb = (x, y, z, radius = 2.5) => {
    const lamp = new T.PointLight(0xffb057, 900, 70, 2);
    lamp.position.set(x, -y, z + 4);
    scene.add(lamp);
    lamps.push(lamp);
    lights.push([x, y]);
    place(bulbs, x, y - radius * 1.2, z, 0, radius * 2.4, 0, radius, 0xffe6a1);
  };

  // A small satin bow: two pinched loops, two notched tails and a knot.
  const bow = (x, y, z, size) => {
    const satin = new T.MeshPhysicalMaterial({
      color: 0x8a1620,
      roughness: 0.42,
      sheen: 1,
      sheenColor: 0xff9a9a,
      sheenRoughness: 0.35,
      side: T.DoubleSide,
    });
    const add = (geometry, px, py, pz, turn) => {
      const mesh = new T.Mesh(geometry, satin);
      mesh.position.set(x + px * size, -y - py * size, z + pz * size);
      mesh.rotation.z = turn;
      mesh.castShadow = mesh.receiveShadow = true;
      scene.add(mesh);
    };
    for (const side of [-1, 1]) {
      // A loop: a ball squeezed thin at the knot and flattened front to back.
      const loop = new T.SphereGeometry(1, 40, 20);
      const points = loop.attributes.position;
      for (let index = 0; index < points.count; index++) {
        const along = (points.getX(index) + 1) / 2;
        const girth = 0.2 + 0.8 * along ** 0.75;
        // A crease down the middle of the loop, where the ribbon folds.
        const crease =
          1 - 0.5 * Math.exp(-((points.getY(index) * 3.2) ** 2)) * along;
        points.setXYZ(
          index,
          (along * 2 - 0.04) * 0.5,
          points.getY(index) * girth * 0.31,
          points.getZ(index) * girth * 0.16 * crease,
        );
      }
      loop.computeVertexNormals();
      loop.scale(size, size, size);
      add(loop, 0, 0, 0, side > 0 ? 0.3 : PI - 0.3);

      const tail = new T.Shape();
      tail.moveTo(-0.1, 0);
      tail.lineTo(0.1, 0);
      tail.lineTo(0.2, -0.86);
      tail.lineTo(0.02, -0.7);
      tail.lineTo(-0.16, -0.9);
      tail.closePath();
      const ribbon = new T.ExtrudeGeometry(tail, {
        depth: 0.03,
        bevelEnabled: false,
      });
      ribbon.scale(size, size, size);
      add(ribbon, 0, 0.04, -0.06, side * 0.42);
    }
    const knot = new T.SphereGeometry(1, 24, 16);
    knot.scale(size * 0.15, size * 0.17, size * 0.14);
    add(knot, 0, 0, 0.08, 0);
  };

  if (kind === "garland") {
    // Two swags to a tile, each hanging in a curve from pin to pin; they sag
    // by different amounts so the repeat is less obvious.
    const span = width / 2;
    const sags = [92, 72];
    const hang = (x) => {
      const pin = Math.min(1, Math.floor(x / span));
      const along = x / span - pin;
      return {
        y: 14 + sags[pin] * 4 * along * (1 - along),
        angle: Math.atan((sags[pin] * 4 * (1 - 2 * along)) / span),
      };
    };
    for (let index = 0; index < 340; index++) {
      const x = between(0, width);
      const { y, angle } = hang(x);
      shoot(
        x,
        y + between(-12, 12),
        between(-21, 21),
        angle + (random() > 0.5 ? PI : 0) + between(-0.9, 0.9),
        between(28, 64),
        between(-10, 10),
      );
    }
    // Unevenly spaced bunches of different sizes; the ones at 0 and 400 sit
    // on the pins.
    for (const [x, count, scale] of [
      [0, 6, 1.1],
      [118, 3, 0.9],
      [205, 7, 1],
      [262, 2, 0.8],
      [400, 5, 1.05],
      [471, 3, 0.85],
      [612, 6, 1],
      [707, 2, 0.9],
    ]) {
      cluster(x, hang(x).y + between(2, 16), 24, count, scale);
    }
    for (const x of [
      38, 83, 150, 232, 301, 352, 437, 508, 561, 648, 676, 745, 772,
    ]) {
      bulb(x, hang(x).y + between(-12, 20), 32);
    }
  }

  if (kind === "sprig") {
    const centre = width / 2;
    for (const side of [-1, 1]) {
      for (let index = 0; index < 5; index++) {
        shoot(
          centre + side * 4,
          42,
          8,
          (side < 0 ? PI : 0) + (index - 2) * 0.15,
          between(52, 88),
          between(-4, 8),
        );
      }
    }
    cluster(centre - 2, 39, 24, 6, 0.95);
  }

  if (kind === "wreath") {
    const centre = width / 2;
    const ring = 114;
    const at = (turn, radius) => [
      centre + sin(turn) * radius,
      centre - cos(turn) * radius,
    ];
    for (let index = 0; index < 88; index++) {
      const turn = ((index + random()) / 88) * PI * 2;
      const [x, y] = at(turn, ring + between(-4, 4));
      // Shoots sweep down both sides from the top, as on a hung wreath.
      // Near the top they cross over, so the ring has no parting.
      const flow = random() < 0.5 + 2 * sin(turn) ? turn : turn + PI;
      shoot(
        x,
        y,
        between(-10, 10),
        flow + between(-0.6, 0.6),
        between(28, 44),
        between(-6, 6),
        1.25,
      );
    }
    for (const [turn, count] of [
      [0.75, 4],
      [1.95, 3],
      [4.35, 5],
      [5.5, 3],
    ]) {
      cluster(...at(turn, ring), 24, count, 1.25);
    }
    for (const turn of [0.2, 1.35, 2.5, 3.75, 4.95, 5.95]) {
      bulb(...at(turn, ring + between(-4, 4)), 32, 3.4);
    }
    bow(centre, centre + ring - 4, 34, 40);
  }

  const draw = (batch, geometry, material) => {
    if (!batch.length) return;
    const mesh = new T.InstancedMesh(geometry, material, batch.length * 2);
    mesh.count = 0;
    for (const [transform, color] of batch) {
      const add = (offset) => {
        const copy = transform.clone();
        copy.elements[12] += offset;
        mesh.setMatrixAt(mesh.count, copy);
        mesh.setColorAt(mesh.count++, color);
      };
      // Shapes near a tile edge are drawn again on the far side, so the
      // tiles meet and shade each other.
      add(0);
      if (tiles && transform.elements[12] > width - 100) add(-width);
      if (tiles && transform.elements[12] < 100) add(width);
    }
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  };
  draw(
    foliage,
    new T.CylinderGeometry(0.12, 1, 1, 5),
    new T.MeshStandardMaterial({ roughness: 0.79 }),
  );
  draw(
    fruit,
    new T.SphereGeometry(1, 24, 16).scale(1, 0.5, 1),
    new T.MeshPhysicalMaterial({
      roughness: 0.5,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.45,
    }),
  );
  draw(bulbs, new T.SphereGeometry(1).scale(1, 0.5, 1), new T.MeshBasicMaterial());
  // On the garland the bulbs twinkle, so the picture itself has them dim and
  // each glow layer adds the rest of one group's light.
  const dim = tiles ? 0.3 : 1;
  for (const lamp of lamps) lamp.intensity = 900 * dim;
  renderer.render(scene, camera);

  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext("2d");
  context.scale(2, 2);
  context.drawImage(renderer.domElement, 0, 0, width, height);
  const glow = (group, radius) => {
    lights.forEach(([x, y], index) => {
      if (group !== -1 && index % 2 !== group) return;
      for (const centre of tiles ? [x - width, x, x + width] : [x]) {
        const reach = radius * (0.67 + 0.33 * cos(index * 4) ** 2);
        const gradient = context.createRadialGradient(centre, y, 0, centre, y, reach);
        gradient.addColorStop(0, "#fffae0");
        gradient.addColorStop(0.16, "#ffcc6888");
        gradient.addColorStop(0.44, "#ff962c40");
        gradient.addColorStop(1, "#ff922000");
        context.fillStyle = gradient;
        context.fillRect(centre - radius, y - radius, 2 * radius, 2 * radius);
      }
    });
  };
  glow(-1, kind === "wreath" ? 17 : 15);
  const result = { [kind]: canvas.toDataURL() };
  if (tiles) {
    // The bulbs alternate between two glow layers, which twinkle out of step.
    sky.visible = fill.visible = false;
    scene.environmentIntensity = 0;
    for (const group of [0, 1]) {
      lamps.forEach((lamp, index) => {
        lamp.intensity = index % 2 === group ? 900 * (1 - dim) : 0;
      });
      renderer.render(scene, camera);
      context.clearRect(0, 0, width, height);
      context.drawImage(renderer.domElement, 0, 0, width, height);
      // Light adds to what is under it, so the unlit parts become clear
      // instead of black.
      const lit = context.getImageData(0, 0, width * 2, height * 2);
      for (let offset = 0; offset < lit.data.length; offset += 4) {
        const peak = Math.max(
          lit.data[offset],
          lit.data[offset + 1],
          lit.data[offset + 2],
        );
        for (let channel = 0; channel < 3; channel++) {
          lit.data[offset + channel] = peak
            ? (lit.data[offset + channel] * 255) / peak
            : 0;
        }
        lit.data[offset + 3] = (lit.data[offset + 3] * peak) / 255;
      }
      context.putImageData(lit, 0, 0);
      glow(group, 24);
      result[`garland-glow-${group}`] = canvas.toDataURL();
    }
  }
  renderer.dispose();
  return result;
};

const only = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.route("http://render.local/**", (route) => {
    const name = new URL(route.request().url()).pathname;
    return name === "/"
      ? route.fulfill({ contentType: "text/html", body: "<body></body>" })
      : route.fulfill({
          path: "/tmp/lb4render/node_modules/three/build" + name,
          contentType: "text/javascript",
        });
  });
  await page.goto("http://render.local/");
  for (const kind of ["garland", "sprig", "wreath"]) {
    if (only.length && !only.includes(kind)) continue;
    const images = await page.evaluate(render, kind);
    for (const [name, png] of Object.entries(images)) {
      const image = sharp(Buffer.from(png.split(",")[1], "base64"));
      const soft = name.includes("glow");
      if (soft) image.resize(800);
      await image
        .webp({ quality: soft ? 60 : 82, alphaQuality: soft ? 70 : 85 })
        .toFile(`public/images/seasonal/${name}.webp`);
    }
  }
} finally {
  await browser.close();
}
