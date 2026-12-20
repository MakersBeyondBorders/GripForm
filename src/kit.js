import { materials, textures } from './model.js';
export const series = [
  'Starter assortment',
  'Diameter · 8',
  'Shape · 10',
  'Texture · 12',
  'Finger grooves · 6',
  'Thumb support · 6',
  'Angle · 7',
  'Material · 4',
  'Fit clearance · 8',
  'GripCore calibration · 6',
];
export function collection(p, k, d, b, full = false) {
  if (!Number.isFinite(d) || d < 8 || !Number.isFinite(b) || b <= 0)
    throw Error('Enter a width ≥ 8 mm and positive step.');
  let l = full ? p.l : 28;
  return Array.from({ length: [5, 8, 10, 12, 6, 6, 7, 4, 8, 6][k] }, (_, i) => {
    let a = {
      ...p,
      l,
      sample: i + 1,
      blind: false,
      angle: 0,
      side: 0,
      end: 100,
      x: 0,
      y: 0,
      stations: false,
      grooveCount: 0,
      thumb: 0,
      distal: 0,
      reliefZone: 0,
      flange: 0,
      twist: 0,
      rotation: 0,
      mount: 'Slip-on',
      shape: 'Cylinder',
      texture: 'Smooth',
      d: d + b,
      ratio: 80,
      swell: 3,
      thumbAt: 58,
      lockD: false,
      lockL: false,
    };
    switch (k) {
      case 0:
        a.d = d + (i % 3) * b;
        a.shape = [
          'Cylinder',
          'Cylinder',
          'Cylinder',
          'Oval',
          'Rounded triangle',
        ][i];
        break;
      case 1:
        a.d = d + b * i;
        break;
      case 2:
        a.shape = [
          'Cylinder',
          'Oval',
          'Rounded rectangle',
          'Rounded triangle',
          'Barrel',
          'Hourglass',
          'Palm swell',
          'Three lobes',
          'Saddle',
          'Anatomical',
        ][i];
        break;
      case 3:
        a.texture = textures[i];
        a.pitch = 6;
        a.relief = 0.55;
        break;
      case 4:
        a.spacing = 12 + 2 * i;
        a.l = full ? p.l : 50;
        a.grooveCount = 2;
        a.grooveDepth = 1.8;
        a.grooveWidth = 5;
        a.grooveAt = (a.l - a.spacing) / 2;
        break;
      case 5:
        a.thumb = i + 1;
        break;
      case 6:
        a.angle = (i - 3) * 3;
        a.d = Math.max(
          d + b,
          Math.ceil(
            Math.hypot(a.w, a.h) + 2 * (p.wall + p.clearance + 2 + l * 0.16),
          ),
        );
        break;
      case 7:
        a.material = ['PLA', 'PETG', 'TPU', 'TPE'][i];
        a.density = materials[a.material];
        break;
      case 8:
        a.clearance = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5][i];
        a.l = full ? p.l : 12;
        break;
      case 9:
        a.mount = i < 3 ? 'GripCore' : 'GripCore 2';
        a.code = (i % 3) + 1;
        a.fit = [0.15, 0.25, 0.4][i % 3];
        a.d = Math.max(48, d + b);
        a.l = full ? p.l : 14;
        break;
    }
    return a;
  });
}
export const describe = (a, k) =>
  [
    a.shape,
    'Diameter',
    a.shape,
    a.texture,
    a.spacing + ' mm spacing',
    a.thumb + ' mm support',
    a.angle + '°',
    a.material,
    a.clearance + ' mm offset',
    a.mount + ' / ' + a.fit + ' mm',
  ][k];
export function favorite(a, l) {
  let o = { ...a, l, sample: 0 };
  if (o.grooveCount) o.grooveAt = (l - a.spacing) / 2;
  return o;
}
