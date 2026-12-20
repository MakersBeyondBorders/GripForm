export const catalog = {};
for (let line of `Writing|Pencil:Hex:7:7:lead HB,Mechanical pencil:Round:9,Colored pencil:Hex:8,Ballpoint pen:Round:10:biro,Fountain pen:Round:13,Marker:Round:16:felt tip,Crayon:Round:9,Chalk:Round:10,Whiteboard marker:Round:18,Tablet stylus:Round:9,Touchscreen stylus:Round:8,Eraser:Flat:18:9
Table|Teaspoon:Flat:13:3:spoon,Dinner fork:Flat:15:3,Dessert fork:Flat:12:3,Tablespoon:Flat:16:4,Soup spoon:Flat:15:4,Single chopstick:Square:6,Straw holder:Round:8
Care|Toothbrush:Oval:14:9:manual brush,Electric toothbrush:Oval:25:23,Hairbrush:Oval:21:14,Comb:Flat:18:4,Makeup brush:Round:11,Lip balm:Round:16,Toothpaste tube tail:Flat:36:3
Studio|Paintbrush:Round:9,Detail paintbrush:Round:5,Crochet hook:Round:5:yarn,Knitting needle:Round:6,Embroidery tool:Round:8,Sculpting tool:Oval:11:8,Modeling tool:Round:9,Craft sponge:Rectangle:24:14,Stamp handle:Round:15,Pottery tool:Round:12
Home|Door key head:Flat:22:3,Zipper tab:Flat:8:2:pull,Drawer pull:Round:12,Remote control:Flat:40:15,Flashlight:Round:20:torch
Garden|Planting dibber:Round:20,Seed dispenser:Round:17,Watering can handle:Oval:21:15,Hose nozzle handle:Oval:24:18
Workshop|Inspection mirror:Round:7,Measuring tool:Flat:17:4,Small hand brush:Oval:18:12,Unpowered probe:Round:11,Precision screwdriver:Round:10,Standard screwdriver:Round:20,Hex key:Hex:6:6:allen,Tweezers:Flat:10:4
Writing|Jumbo pencil:Hex:10,Carpenter pencil:Flat:15:7,Graphite stick:Square:7,Wax pencil:Round:9,Grease pencil:Round:10,Rollerball:Round:11,Gel pen:Round:10,Brush pen:Round:12,Highlighter:Oval:17:12,Fineliner:Round:9,Charcoal stick:Square:8,Watercolor pencil:Hex:8,Calligraphy holder:Round:11,Oil pastel:Round:12,Chalk holder:Round:14,Interactive board pen:Round:17
Studio|Fan brush:Round:8,Wash brush:Oval:19:13,Filbert brush:Round:10,Round brush:Round:7,Stencil brush:Round:16,Foam brush:Round:13,Dotting stylus:Round:7,Clay roller:Round:21,Soft tip shaper:Round:10,Yarn loom pick:Round:8,Loom shuttle grip:Flat:18:6,Print roller handle:Round:20,Glue stick:Round:23,Rubber brayer:Oval:22:16,Handbell handle:Round:16,Conducting baton:Oval:13:10
Care|Face brush:Round:15,Blush brush:Round:14,Foundation brush:Oval:16:11,Travel brush:Flat:18:8,Wide tooth comb:Flat:16:6,Round comb:Round:18,Shampoo bottle sleeve:Round:54,Lotion bottle sleeve:Oval:49:31
Home|Cup handle segment:Oval:13:9,Mug handle segment:Flat:17:9,Bottle sleeve:Round:62,Jar sleeve:Round:65,Light switch simulator:Flat:11:7,Key fob:Flat:32:10,Curtain wand:Round:10,Radio dial mockup:Round:24,Drawer peg:Round:18,Dusting wand:Oval:19:15,TV remote sleeve:Flat:43:18,Toy block:Square:20,Board game pawn:Round:12,Game token:Flat:21:4
Other|Custom object:Round:12`.split('\n')) {
  let [group, list] = line.split('|');
  for (let row of list.split(',')) {
    let [name, section, w, h, alias] = row.split(':');
    catalog[name] = {
      group,
      section,
      w: +w,
      h: +h || +w,
      alias: alias || h || '',
    };
  }
}
export const shapes = [
  'Cylinder',
  'Oval',
  'Barrel',
  'Rounded triangle',
  'Rounded rectangle',
  'Hexagon',
  'Octagon',
  'Hourglass',
  'Taper',
  'Reverse taper',
  'Palm swell',
  'Egg',
  'Pear',
  'Mushroom',
  'Three lobes',
  'Anatomical',
  'Custom loft',
  'Ball',
  'Ellipsoid',
  'Saddle',
  'Winged',
  'T-handle',
  'L-handle',
  'Loop',
  'D-handle',
  'Palm support',
  'Angled handle',
];
export const sections = [
  'Round',
  'Hex',
  'Oval',
  'Flat',
  'Rectangle',
  'Square',
  'Octagon',
  'Triangle',
  'D',
  'Outline',
];
export const textures = [
  'Smooth',
  'Rings',
  'Vertical ribs',
  'Diagonal ribs',
  'Diamond',
  'Waves',
  'Dots',
  'Dimples',
  'Spiral',
  'Finger grooves',
  'Crosshatch',
  'Soft bumps',
];
export const mounts = [
  'Slip-on',
  'Slit',
  'Split shells',
  'M3 clamshell',
  'GripCore',
  'Flexible jacket',
  'Band channels',
  'GripCore 2',
  'Strap shells',
  'M4 clamshell',
];
export const materials = {
  PLA: 1.24,
  PETG: 1.27,
  TPU: 1.21,
  TPE: 1.15,
  ASA: 1.07,
  Nylon: 1.14,
  Custom: 1,
};
export const base = {
  schema: 2,
  photoFit: false,
  pin: 3,
  code: 1,
  strap: 10,
  sample: 0,
  outline: '0 0 9 0 10 4 7 6 0 6',
  stations: false,
  waist: 100,
  stationAt: 50,
  reach: 28,
  bridge: 8,
  lockD: false,
  lockL: false,
  thumb: 0,
  thumbAt: 62,
  thumbArc: 32,
  palmAt: 64,
  distal: 0,
  grooveCount: 0,
  grooveDepth: 1.4,
  grooveWidth: 6,
  spacing: 19,
  grooveAt: 15,
  reliefZone: 0,
  wrist: 0,

  object: 'Pencil',
  section: 'Hex',
  w: 7,
  h: 7,
  shape: 'Barrel',
  d: 32,
  l: 78,
  texture: 'Rings',
  pitch: 5,
  relief: 0.48,
  mount: 'Slip-on',
  material: 'PLA',
  clearance: 0.3,
  wall: 1.6,
  blind: false,
  depth: 45,
  angle: 0,
  side: 0,
  spin: 0,
  x: 0,
  y: 0,
  end: 100,
  hand: 'Either',
  twist: 0,
  swell: 3,
  front: 88,
  mid: 100,
  rear: 88,
  fit: 0.25,
  gap: 1.2,
  bed: 220,
  height: 240,
  price: 22,
  density: 1.24,
  fill: 28,
  rate: 5,
  uncertainty: 0.2,
  color: '#409782',
  insert: '#eda84c',
  orientation: 'Upright',
  rotation: 0,
  ratio: 80,
  flange: 0,
};
export function choose(object) {
  let { w, h, section } = catalog[object];
  return {
    ...base,
    object,
    w,
    h,
    section,
    d: Math.max(
      object === 'Pencil' ? 32 : 36,
      Math.ceil(Math.hypot(w, h) + 12),
    ),
    shape: object === 'Toothbrush' ? 'Oval' : 'Barrel',
    l: object === 'Pencil' ? 78 : 94,
  };
}
export const picks = {
  shape: shapes,
  section: sections,
  mount: mounts,
  texture: textures,
  material: Object.keys(materials),
  hand: ['Either', 'Left', 'Right', 'Two hands'],
  orientation: ['Upright', 'Side'],
  object: Object.keys(catalog),
};
export function clean(raw) {
  if (![1, 2].includes(raw?.schema)) throw Error('Expected a Gripform project');
  let p = {};
  for (let [k, v] of Object.entries(base)) {
    let a = raw[k] ?? v;
    if (
      typeof v !== typeof a ||
      (picks[k] && !picks[k].includes(a)) ||
      (typeof a === 'number' && !Number.isFinite(a)) ||
      (['color', 'insert'].includes(k) && !/^#[a-f0-9]{6}$/i.test(a))
    )
      throw Error('Invalid ' + k);
    p[k] = a;
  }
  p.schema = 2;
  return p;
}
