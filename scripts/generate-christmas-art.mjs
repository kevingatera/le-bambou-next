// From the repo root, with Chrome and the site's dependencies installed:
// corepack pnpm --dir /tmp/lb4render add three@0.187.0 playwright-core@1.66.0
// CHROME=/path/to/chrome node scripts/generate-christmas-art.mjs
import { chromium } from "/tmp/lb4render/node_modules/playwright-core/index.mjs";
import sharp from "sharp";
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
  for (const sprig of [true, false]) {
    const images = await page.evaluate(async (sprig) => {
      const T = await import("/three.module.js");
      const width = sprig ? 100 : 800,
        height = sprig ? 68 : 170;
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(width * 2, height * 2);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      const scene = new T.Scene(),
        camera = new T.OrthographicCamera(0, width, 0, -height, 1, 500);
      camera.position.z = 250;
      const sky = new T.DirectionalLight(0xfff6e3, 2.6);
      sky.position.set(width / 2 - 90, 190, 210);
      sky.target.position.set(width / 2, -height / 2, 0);
      sky.castShadow = true;
      Object.assign(sky.shadow.camera, {
        left: -width * 0.62,
        right: width * 0.62,
        top: 200,
        bottom: -200,
        far: 600,
      });
      sky.shadow.mapSize.set(sprig ? 1024 : 4096, 1536);
      sky.shadow.normalBias = 0.22;
      sky.shadow.radius = 3;
      scene.add(
        sky,
        sky.target,
        new T.HemisphereLight(0xd7efff, 0x7c9377, 1.75),
      );
      let seed = 462;
      function random() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      }
      const { sin, cos, PI } = Math;
      const matrix = new T.Matrix4(),
        up = new T.Vector3(0, 1, 0);
      const foliage = [],
        fruit = [],
        bulbs = [],
        lights = [];
      function place(batch, x, y, z, dx, dy, dz, r, color) {
        const vector = new T.Vector3(dx, -dy, dz);
        matrix.compose(
          new T.Vector3(x + dx / 2, -y - dy / 2, z + dz / 2),
          new T.Quaternion().setFromUnitVectors(up, vector.clone().normalize()),
          new T.Vector3(r, vector.length(), r),
        );
        batch.push([matrix.clone(), new T.Color(color)]);
      }
      function shoot(x, y, z, angle, length, depth) {
        const shade = (0.52 + random() * 0.65) * (0.93 + z * 0.012);
        place(
          foliage,
          x,
          y,
          z,
          length * cos(angle),
          length * sin(angle),
          depth,
          1.1,
          0x634632,
        );
        for (let i = 0; i < length * 3; i++) {
          const t = i / (length * 3),
            a =
              angle +
              (i % 2 ? 1 : -1) * (0.45 + random() * 0.95) * (1 - 0.6 * t);
          const n = (7 + random() * 9) * (1 - 0.35 * t);
          const color = new T.Color().setHSL(
            0.215 + random() * 0.145,
            0.24 + random() * 0.27,
            (0.045 + random() * 0.115) * shade * (0.65 + t * 0.7),
          );
          place(
            foliage,
            x + t * length * cos(angle),
            y + t * length * sin(angle),
            z + t * depth,
            n * cos(a),
            n * sin(a),
            random() * 12 - 6,
            0.48 + random() * 0.55,
            color,
          );
        }
      }
      function cluster(x, y, z) {
        for (let i = 0; i < 4 + Math.round(2 * sin(x) ** 2); i++) {
          const a = i * 2.4 + x,
            d = 4.6 * Math.sqrt(i),
            r = 3.3 + random() * 2.7;
          const cx = x + d * cos(a),
            cy = y + d * sin(a),
            cz = z + 5 - i * 1.4;
          place(
            fruit,
            cx + r * 0.42 * cos(a),
            cy + r * 0.42 * sin(a) - 0.75,
            cz + r * 0.89,
            0,
            1.5,
            0,
            0.76,
            0x3b1812,
          );
          place(
            fruit,
            cx,
            cy - r,
            cz,
            0,
            2 * r,
            0,
            r,
            [0xaa1720, 0x86101b, 0xca2520][i % 3],
          );
        }
      }
      if (sprig) {
        for (let i = 0; i < 6; i++)
          shoot(10, 51, 8, -0.95 + i * 0.22, 48 + random() * 34, random() * 10);
        cluster(33, 41, 23);
      } else {
        const curve = (x) => 5 + 99 * sin((PI * x) / width) ** 2;
        for (let i = 0; i < 245; i++) {
          const x = random() * width;
          const angle =
            Math.atan(0.39 * sin((2 * PI * x) / width)) +
            (random() - 0.5) * 1.85;
          shoot(
            x,
            curve(x) + random() * 25 - 13,
            random() * 42 - 21,
            angle,
            28 + random() * 39,
            random() * 20 - 10,
          );
        }
        for (const x of [48, 182, 291, 449, 518, 661, 771])
          cluster(x, Math.max(14, curve(x) + random() * 36 - 14), 24);
        // Thread the lights through gaps between the fruit.
        for (const x of [
          17, 99, 147, 220, 266, 321, 373, 416, 479, 551, 590, 629, 702, 739,
        ]) {
          const y = Math.max(6, curve(x) + random() * 40 - 14);
          lights.push([x, y]);
          place(bulbs, x, y - 3, 32, 0, 6, 0, 2.5, 0xffe6a1);
        }
      }
      function draw(batch, geometry, material) {
        const mesh = new T.InstancedMesh(geometry, material, batch.length * 2);
        mesh.count = 0;
        for (const [transform, color] of batch) {
          function add(offset) {
            const copy = transform.clone();
            copy.elements[12] += offset;
            mesh.setMatrixAt(mesh.count, copy);
            mesh.setColorAt(mesh.count++, color);
          }
          // Wrap the edge geometry before shadow mapping so adjacent tiles meet.
          add(0);
          if (!sprig && transform.elements[12] > width - 100) add(-width);
          if (!sprig && transform.elements[12] < 100) add(width);
        }
        mesh.castShadow = mesh.receiveShadow = true;
        scene.add(mesh);
      }
      draw(
        foliage,
        new T.CylinderGeometry(0.12, 1, 1, 5),
        new T.MeshStandardMaterial({ roughness: 0.79 }),
      );
      draw(
        fruit,
        new T.SphereGeometry(1, 24, 16).scale(1, 0.5, 1),
        new T.MeshStandardMaterial({ roughness: 0.32 }),
      );
      draw(
        bulbs,
        new T.SphereGeometry(1).scale(1, 0.5, 1),
        new T.MeshBasicMaterial(),
      );
      renderer.render(scene, camera);
      const canvas = document.createElement("canvas");
      canvas.width = width * 2;
      canvas.height = height * 2;
      const ctx = canvas.getContext("2d");
      ctx.scale(2, 2);
      ctx.drawImage(renderer.domElement, 0, 0, width, height);
      function glow(group, radius) {
        lights.forEach(([x, y], i) => {
          if (group !== -1 && i % 2 !== group) return;
          for (const center of [x - width, x, x + width]) {
            const gradient = ctx.createRadialGradient(
              center,
              y,
              0,
              center,
              y,
              radius * (0.67 + 0.33 * cos(i * 4) ** 2),
            );
            gradient.addColorStop(0, "#fffae0");
            gradient.addColorStop(0.16, "#ffcc6888");
            gradient.addColorStop(0.44, "#ff962c40");
            gradient.addColorStop(1, "#ff922000");
            ctx.fillStyle = gradient;
            ctx.fillRect(center - radius, y - radius, 2 * radius, 2 * radius);
          }
        });
      }
      glow(-1, 15);
      const result = { [sprig ? "sprig" : "garland"]: canvas.toDataURL() };
      if (!sprig)
        for (const group of [0, 1]) {
          ctx.clearRect(0, 0, width, height);
          glow(group, 24);
          result["garland-glow-" + group] = canvas.toDataURL();
        }
      renderer.dispose();
      return result;
    }, sprig);
    for (const [name, png] of Object.entries(images)) {
      const image = sharp(Buffer.from(png.split(",")[1], "base64"));
      if (name.includes("glow")) image.resize(800);
      await image
        .webp({ quality: 88, alphaQuality: 85 })
        .toFile("public/images/seasonal/" + name + ".webp");
    }
  }
} finally {
  await browser.close();
}
