import { build, start } from '../src/kernel.js';
import {
  base,
  choose,
  catalog,
  shapes,
  sections,
  textures,
  mounts,
} from '../src/model.js';
import { plate, stl, mf } from '../src/files.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
await start();
let n = 0;
function test(o, label) {
  let p = { ...base, ...o };
  try {
    let r = build(p);
    let a = plate(p, r.parts);
    let bytes = stl(a);
    for (let x of a)
      assert(
        (x.volume > 0 && Math.abs(x.size[2] - p.l) < 0.001) ||
          x.name.startsWith('Cartridge'),
      );
    if (label) {
      fs.writeFileSync('examples/' + label + '.stl', bytes);
      fs.writeFileSync('examples/' + label + '.3mf', mf(p, a));
      fs.writeFileSync(
        'examples/' + label + '.json',
        JSON.stringify(p, null, 2),
      );
    }
    n++;
    return r;
  } catch (e) {
    console.error(
      o.object || o.shape || o.mount || o.section || o.texture,
      e.message,
    );
    process.exitCode = 1;
  }
}
for (let k in catalog) {
  if (n % 10 === 0) await start();
  test(choose(k));
}
await start();
for (let shape of shapes) test({ shape, texture: 'Smooth' });
for (let section of sections) test({ section });
await start();
for (let texture of textures) test({ texture });
await start();
for (let mount of mounts)
  test(
    {
      mount,
      shape: 'Cylinder',
      texture: 'Smooth',
      d: mount === 'M4 clamshell' || mount === 'GripCore 2' ? 46 : 40,
    },
    mount === 'M3 clamshell'
      ? 'Clamshell'
      : mount === 'Flexible jacket'
        ? 'Jacket'
        : null,
  );
await start();
test({ shape: 'Cylinder' }, 'Pencil');
test(choose('Teaspoon'), 'Spoon');
test(choose('Toothbrush'), 'Toothbrush');
for (let hand of ['Left', 'Right']) test({ hand, shape: 'Anatomical' }, hand);
test({ w: 9, angle: 3, end: 85, blind: true }, 'Angled');
for (let object of ['Pencil', 'Teaspoon', 'Toothbrush'])
  test(
    {
      ...choose(object),
      l: 80,
      d: 38,
      shape: 'Cylinder',
      texture: 'Smooth',
      mount: 'GripCore',
    },
    'Core-' + object,
  );
for (let o of [
  { w: 60 },
  { wall: 10, d: 15 },
  { angle: 28 },
  { depth: 84, blind: true },
  { clearance: -1 },
  { w: 0 },
  { mount: 'GripCore', w: 24 },
  { d: 0 },
])
  assert.throws(() => build({ ...base, ...o }));
console.log(n, 'valid and 8 negative cases');
await start();
for (let [label, o] of Object.entries({
  Keyed: {
    ...choose('Toothbrush'),
    mount: 'GripCore 2',
    d: 48,
    shape: 'Barrel',
    code: 3,
  },
  Strap: { shape: 'Cylinder', mount: 'Strap shells' },
  M4: { shape: 'Cylinder', mount: 'M4 clamshell', texture: 'Smooth', d: 46 },
  Personal: { shape: 'Anatomical', grooveCount: 4, thumb: 5, hand: 'Left' },
  Multi: { stations: true, waist: 90, end: 78, section: 'Outline' },
  Loop: { shape: 'Loop' },
  Cross: { shape: 'T-handle' },
}))
  test(o, label);
for (let o of [
  { mount: 'GripCore 2', d: 48, w: 20 },
  { end: 150 },
  { stations: true, waist: 90, end: 110 },
  { section: 'Outline', outline: '0 0 1 1 0 1 1 0' },
  { shape: 'T-handle', blind: true },
  { grooveCount: 5, spacing: 40 },
])
  assert.throws(() => build({ ...base, ...o }));
console.log(n, 'total positive and 14 total negative cases');
