import { detect, rectify, trace, squareMap, distance } from '../src/optics.js';
import { outline } from '../src/outlines.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { encode, decode } from 'fast-png';
import { execFileSync } from 'node:child_process';
import { targetPDF } from '../src/target.js';
// Independent inverse projection: output pixel -> normalized target coordinates.
function chart(g, h, scale, skew, kind) {
  const width = 1200,
    height = 1200,
    data = new Uint8ClampedArray(width * height * 4);
  const expected = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([u, v]) => [
    140 + (scale * (u + skew * v)) / (1 + g * u + h * v),
    140 + (scale * (v - 0.055 * u)) / (1 + g * u + h * v),
  ]);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let xx = (x + 0.5 - 140) / scale,
        yy = (y + 0.5 - 140) / scale;
      let a = 1 - xx * g,
        b = skew - xx * h,
        c = -0.055 - yy * g,
        d = 1 - yy * h;
      let u = (d * xx - b * yy) / (a * d - b * c),
        v = (a * yy - c * xx) / (a * d - b * c);
      let radius = (u - Math.round(u)) ** 2 + (v - Math.round(v)) ** 2;
      let inside =
        kind === 0
          ? Math.abs(u - 0.5) < 0.09 && Math.abs(v - 0.5) < 0.05
          : kind === 1
            ? Math.abs(u - 0.5) < 0.04 && Math.abs(v - 0.5) < 0.28
            : Math.abs(u - 0.5) < 0.1 &&
              Math.abs(v - 0.5) < 0.09 &&
              !(u > 0.52 && v < 0.51);
      let shade =
        (inside ||
        (radius < 0.0025 &&
          radius > 0.00050625 &&
          u > -0.1 &&
          v > -0.1 &&
          u < 1.1 &&
          v < 1.1)
          ? 19
          : 224) +
        Math.sin(x * 45 + y * 13) * 7 +
        x / 80;
      let k = 4 * (y * width + x);
      data[k] = shade;
      data[k + 1] = shade;
      data[k + 2] = shade;
      data[k + 3] = 255;
    }
  return { data, width, height, expected };
}
fs.mkdirSync('examples/Photo', { recursive: true });
let count = 0,
  worst = 0;
for (let [g, h, scale, skew] of [
  [0, 0, 845, 0.04],
  [0.22, -0.07, 820, 0.08],
  [-0.12, 0.24, 780, -0.04],
  [0.1, 0.2, 630, 0.12],
])
  for (let kind = 0; kind < 3; kind++) {
    let src = chart(g, h, scale, skew, kind);
    let points = detect(src);
    assert.equal(points.length, 4);
    let err = Math.max(...points.map((v, i) => distance(v, src.expected[i])));
    assert(err < 2.5);
    let rect = rectify(src, points);
    let pts = trace(rect, 130, null, 1.6);
    outline(pts.flat().join(' '), 15, 10);
    let sizes = [0, 1].map((j) => {
      let vs = pts.map((p) => p[j]);
      return (Math.max(...vs) - Math.min(...vs)) / 10;
    });
    let target = [
      [18, 10],
      [8, 56],
      [20, 18],
    ][kind];
    let diff = Math.max(...sizes.map((n, j) => Math.abs(n - target[j])));
    worst = Math.max(diff, worst);
    assert(diff <= 0.4);
    console.log(++count, 'known', target, 'detected', sizes, 'mm');
    if (g === 0.22)
      fs.writeFileSync(
        'examples/Photo/' + ['End', 'Side', 'Concave'][kind] + '.png',
        encode({
          width: src.width,
          height: src.height,
          data: Uint8Array.from(src.data),
          channels: 4,
        }),
      );
  }
let pdf = targetPDF();
fs.writeFileSync('docs/Gripform-Photo-Target.pdf', pdf);
execFileSync('pdftoppm', [
  '-r',
  '120',
  '-png',
  '-singlefile',
  'docs/Gripform-Photo-Target.pdf',
  'target-test',
]);
let img = decode(fs.readFileSync('target-test.png')),
  rgba = new Uint8ClampedArray(img.width * img.height * 4);
for (let i = 0; i < rgba.length / 4; i++)
  for (let j = 0; j < 3; j++) rgba[i * 4 + j] = img.data[i * img.channels + j];
let rings = detect({ ...img, data: rgba });
console.log('Target ring centers', rings);
assert.equal(rings.length, 4);
for (let i = 0; i < 4; i++)
  assert(
    Math.abs((distance(rings[i], rings[(i + 1) % 4]) * 25.4) / 120 - 100) < 0.3,
  );
assert.throws(() =>
  squareMap([
    [0, 0],
    [100, 100],
    [100, 0],
    [0, 100],
  ]),
);
assert.throws(() =>
  squareMap([
    [0, 0],
    [100, 0],
    [100, 1],
    [0, 1],
  ]),
);
assert.throws(() =>
  trace(rectify({ ...img, data: rgba }, rings), 100, null, 1.6),
);
console.log(
  'PASS · worst absolute synthetic span error',
  worst.toFixed(2),
  'mm',
);
