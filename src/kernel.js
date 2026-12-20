import { outline } from './outlines.js';
import init from 'manifold-3d';
import { clean } from './model.js';
const { sin, cos, PI, abs, pow, max, min, hypot } = Math,
  rad = PI / 180;
let M, C, Mesh;
export async function start(wasmBinary) {
  let api = await init(wasmBinary ? { wasmBinary, locateFile: (f) => f } : {});
  api.setup();
  M = api.Manifold;
  C = api.CrossSection;
  Mesh = api.Mesh;
}
function requireOK(ok, msg) {
  if (!ok) throw Error(msg);
}
function polygon(n, r) {
  return C.ofPolygons([
    Array.from({ length: n }, (_, i) => [
      (cos(((2 * i + 1) * PI) / n) * r) / cos(PI / n),
      (sin(((2 * i + 1) * PI) / n) * r) / cos(PI / n),
    ]),
  ]);
}
function profile(p) {
  let { w, h, section: s } = p;
  if (s === 'Outline') return C.ofPolygons([outline(p.outline, w, h)]);
  if (s === 'Hex' || s === 'Octagon')
    return polygon(s === 'Hex' ? 6 : 8, w / 2);
  if (s === 'Triangle')
    return C.ofPolygons([
      [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [0, h / 2],
      ],
    ]);
  if (s === 'Square' || s === 'Rectangle')
    return C.square([w, s === 'Square' ? w : h], true);
  if (s === 'Flat') {
    let r = min(w, h) * 0.32;
    return C.square([w - 2 * r, h - 2 * r], true).offset(r, 'Round', 2, 32);
  }
  if (s === 'D')
    return C.circle(1, 80)
      .intersect(C.square([2, 1], true).translate([0, 0.5]))
      .scale([w / 2, h])
      .translate([0, -h / 2]);
  return C.circle(1, 80).scale([w / 2, (s === 'Oval' ? h : w) / 2]);
}
// Extrude with extensions past both faces. Angles are independent slopes in XZ and YZ.
function shaft(p, extra, reference = false) {
  let sx = Math.tan(p.angle * rad),
    sy = Math.tan(p.side * rad),
    z = p.blind ? p.depth : p.l;
  let a = reference ? -18 : -1,
    b = p.blind ? z + (reference ? 0 : extra) : z + (reference ? 12 : 1);
  let f = (t) => 1 + ((p.end / 100 - 1) * t) / z;
  if (reference && f(b) <= 0) b = z;
  if (reference && f(a) <= 0) a = 0;
  let shape = profile(p).rotate(p.spin);
  if (p.stations) {
    let at = (z * p.stationAt) / 100;
    let nodes = [
      [a, 1],
      [0, 1],
      [at, p.waist / 100],
      [z, p.end / 100],
    ];
    if (b > z) nodes.push([b, p.end / 100]);
    if (extra)
      shape = shape.offset(
        extra / min(1, p.waist / 100, p.end / 100),
        'Round',
        2,
        32,
      );
    shape = shape.simplify(0.001);
    let pieces = nodes.slice(1).map(([high, finish], i) => {
      let [low, start] = nodes[i];
      return M.extrude(shape.scale(start), high - low, 0, 0, [
        finish / start,
        finish / start,
      ]).translate([0, 0, low]);
    });
    return M.union(pieces).warp((v) => {
      v[0] += p.x + sx * v[2];
      v[1] += p.y + sy * v[2];
    });
  }
  if (extra) shape = shape.offset(extra / min(1, p.end / 100), 'Round', 2, 32);
  return M.extrude(shape.simplify(0.001).scale(f(a)), b - a, 0, 0, [
    f(b) / f(a),
    f(b) / f(a),
  ])
    .warp((v) => {
      v[2] += a;
      v[0] += p.x + sx * v[2];
      v[1] += p.y + sy * v[2];
    })
    .simplify(0.0001);
}
function relief(p, t, a) {
  let u = (t * p.l * 2 * PI) / p.pitch,
    v = a * max(3, Math.round((PI * p.d) / p.pitch)),
    c = cos(u),
    b = cos(v);
  return (
    p.relief *
    min(1, (t * p.l) / 2, ((1 - t) * p.l) / 2) *
    {
      Smooth: 0,
      Crosshatch: max(0, cos(u + v), cos(u - v)) ** 3,
      'Soft bumps': ((1 + c) * (1 + b)) ** 0.65 / 4 ** 0.65,
      Rings: (1 + c) / 2,
      'Vertical ribs': (1 + b) / 2,
      'Diagonal ribs': (1 + cos(u + v)) / 2,
      Diamond: (1 + c * b) / 2,
      Waves: (1 + cos(u + 2 * sin(4 * a))) / 2,
      Dots: max(0, c + b - 1),
      Dimples: -max(0, c + b - 1),
      Spiral: (1 + cos(u + a)) / 2,
      'Finger grooves': -(1 + cos((t * p.l * PI) / 10)) / 2,
    }[p.texture]
  );
}
function contact(p, t, a) {
  let z = t * p.l,
    side = p.hand === 'Left' ? -1 : 1;
  let thumb =
    p.thumb *
    Math.exp(
      -(((t * 100 - p.thumbAt) / 14) ** 2) +
        5 * (side * cos(a - p.thumbArc * rad * side) - 1),
    );
  let groove = 0;
  for (let j = 0; j < p.grooveCount; j++) {
    let dist = abs(z - p.grooveAt - p.spacing * j);
    if (dist < p.grooveWidth)
      groove = max(
        groove,
        (p.grooveDepth * (1 + cos((PI * dist) / p.grooveWidth))) / 2,
      );
  }
  let unload =
    p.reliefZone * Math.exp(-(((t - 0.48) / 0.23) ** 2) + 4 * (sin(a) - 1));
  return (
    (thumb - (groove * (1 - sin(a))) / 2 - unload) *
    min(1, z / 2, (p.l - z) / 2)
  );
}
function loft(p) {
  let { shape: s, l, d, swell: g } = p,
    N = p.texture === 'Smooth' || p.texture === 'Rings' ? 96 : 192,
    H = Math.min(
      420,
      Math.max(
        48,
        Math.ceil((l * 9) / (p.texture === 'Smooth' ? 14 : p.pitch)),
      ),
    ),
    vs = [],
    fs = [];
  for (let j = 0; j <= H; j++) {
    let t = j / H,
      B = sin(PI * t),
      q = t * 2 - 1,
      r =
        d / 2 +
        ({
          Ball: (d / 2) * (Math.sqrt(1 - 0.79 * q * q) - 1),
          Ellipsoid: (d / 2) * (Math.sqrt(1 - 0.65 * q * q) - 1),
          Saddle: -g * B,
          'Palm support': g * B,
          Barrel: g * (B - 1),
          Hourglass: -g * B,
          Taper: -g * t,
          'Reverse taper': -g * (1 - t),
          'Palm swell': g * (Math.exp(-((t - p.palmAt / 100) ** 2) / 0.05) - 1),
          Egg: -g * (q * q + 0.45 * q),
          Pear: g * (sin(PI * t ** 1.7) - 1),
          Mushroom: g * (Math.exp((-t * t) / 0.023) - 1),
          'Custom loft':
            (d / 2) *
            ((p.mid +
              ((p.rear - p.front) * q) / 2 +
              ((p.rear + p.front) / 2 - p.mid) * q * q) /
              100 -
              1),
        }[s] || 0);
    r -= max(0, 1 - min(t, 1 - t) * l) ** 2 * 0.9;
    r += p.flange * max(0, 1 - (min(t, 1 - t) * l) / 4);
    for (let i = 0; i < N; i++) {
      let a = (2 * PI * i) / N,
        c = cos(a),
        b = sin(a),
        n = s === 'Hexagon' ? 6 : 8,
        k = 1;
      if (s === 'Hexagon' || s === 'Octagon')
        k = cos(PI / n) / cos((a % ((2 * PI) / n)) - PI / n);
      if (s === 'Rounded rectangle') k = pow(c ** 4 + b ** 4, -0.25);
      if (s === 'Rounded triangle' || s === 'Three lobes')
        k = 0.91 + (s === 'Three lobes' ? 0.14 : 0.075) * cos(3 * a);
      if (s === 'Winged') k = 1 + 0.52 * c ** 6 * B;
      if (s === 'Saddle') k = 1 + 0.3 * c * c;
      if (s === 'Palm support') k = 1 + ((0.46 * (1 + b)) / 2) * B;
      if (s === 'Angled handle') k = 1 + 0.52 * c * t;
      if (s === 'Anatomical')
        k = 1 + (p.hand === 'Left' ? -1 : 1) * 0.2 * c * B + 0.06 * cos(2 * a);
      let R =
          r * k +
          relief(p, t, a) +
          contact(p, t, a) +
          p.distal * max(0, 1 - ((1 - t) * l) / 5),
        x = R * c,
        y =
          R *
          b *
          (['Oval', 'Rounded rectangle'].includes(s) ? p.ratio / 100 : 1),
        A = (p.rotation + p.twist * t) * rad;
      requireOK(R > 1, 'Increase grip width or reduce shaping.');
      vs.push(x * cos(A) - y * sin(A), y * cos(A) + x * sin(A), t * l);
      let h = j * N + i,
        m = j * N + ((i + 1) % N);
      if (j) fs.push(h - N, m - N, h, h, m - N, m);
      if (!j || j === H)
        fs.push((H + 1) * N + (j ? 1 : 0), j ? h : m, j ? m : h);
    }
  }
  vs.push(0, 0, 0, 0, 0, l);
  return M.ofMesh(
    new Mesh({
      numProp: 3,
      vertProperties: new Float32Array(vs),
      triVerts: new Uint32Array(fs),
    }),
  );
}
function pack(s, name) {
  requireOK(
    s.status() === 'NoError' && s.volume() > 0 && s.decompose().length === 1,
    'Invalid or disconnected ' + name + '. Reduce the cut or enlarge the grip.',
  );
  let { vertProperties: v, triVerts: f } = s.getMesh(),
    { min: lo, max: hi } = s.boundingBox();
  if (name !== 'Reference')
    for (let i = 0; i < f.length; i += 3) {
      let a = 3 * f[i],
        b = 3 * f[i + 1],
        c = 3 * f[i + 2],
        u = v[b] - v[a],
        w = v[b + 1] - v[a + 1],
        t = v[b + 2] - v[a + 2],
        r = v[c] - v[a],
        s = v[c + 1] - v[a + 1],
        q = v[c + 2] - v[a + 2];
      requireOK(
        (w * q - t * s) ** 2 + (t * r - u * q) ** 2 + (u * s - w * r) ** 2 > 0,
        'Collapsed triangle. Adjust clearance or profile.',
      );
    }
  return {
    mid: name === 'Reference' ? [] : s.slice((lo[2] + hi[2]) / 2).toPolygons(),
    name,
    v,
    f,
    lo,
    hi,
    volume: s.volume(),
    area: s.surfaceArea(),
  };
}
function checkWall(tool, body, l) {
  let slab = M.cube([600, 600, l], true).translate([0, 0, l / 2]);
  requireOK(
    tool.intersect(slab).subtract(body).volume() < 0.00001,
    'Cavity crosses the wall allowance. Increase width, shorten depth or reduce angle and offset.',
  );
}
// Use a seven-segment digit and a matching count of pips on the end face.
// Only add a mark where the whole footprint bears on solid material.
function mark(body, id, p) {
  if (!id) return body;
  let digits = String(id);
  let glyphs = [
    'abcdef',
    'bc',
    'abged',
    'abgcd',
    'fgbc',
    'afgcd',
    'afgecd',
    'abc',
    'abcdefg',
    'abfgcd',
  ];
  let bits = [];
  for (let n = 0; n < digits.length; n++)
    for (let [key, x, y, horiz] of [
      ['a', 0, 2, 1],
      ['b', 1, 1],
      ['c', 1, -1],
      ['d', 0, -2, 1],
      ['e', -1, -1],
      ['f', -1, 1],
      ['g', 0, 0, 1],
    ]) {
      if (glyphs[digits[n]].includes(key))
        bits.push(
          M.cube(horiz ? [2.6, 0.65, 0.85] : [0.65, 2.5, 0.85], true).translate(
            [x + 3.6 * (n - (digits.length - 1) / 2), y, 0.225],
          ),
        );
    }
  for (let j = 0; j < 4; j++)
    if (id & (1 << j))
      bits.push(
        M.cylinder(0.85, 0.46, 0.46, 20).translate([
          (j - 1.5) * 1.6,
          -3.45,
          -0.2,
        ]),
      );
  let glyph = M.union(bits).rotate([0, 0, 90]);
  for (let a of [0, 180, 90, 270, 45, 135, 225, 315]) {
    for (let n of [0.33, 0.28, 0.38, 0.22, 0.4, 0.35, 0.36, 0.37]) {
      let place = (o) =>
        o
          .translate([p.d * n - 0.5, 0, 0])
          .rotate([0, 0, a])
          .translate([0, 0, p.l]);
      if (
        place(M.cube([6.5, 6.5, 0.21], true).translate([0.8, 0, -0.11]))
          .subtract(body)
          .volume() < 0.00001
      )
        return body.add(place(glyph));
    }
  }
  return body;
}

export function build(raw) {
  let p = clean(raw),
    { l, d, w, h, wall, mount: m, clearance: c, fit, blind } = p;
  for (let [k, a, b] of [
    ['thumb', 0, 12],
    ['thumbAt', 5, 95],
    ['thumbArc', -180, 180],
    ['palmAt', 10, 90],
    ['distal', 0, 8],
    ['grooveCount', 0, 5],
    ['spacing', 6, 45],
    ['grooveAt', 0, 300],
    ['grooveDepth', 0, 5],
    ['grooveWidth', 2, 16],
    ['reliefZone', 0, 5],
    ['stationAt', 10, 90],
    ['waist', 40, 160],
    ['reach', 10, 80],
    ['bridge', 4, 20],
    ['w', 1, 90],
    ['h', 1, 90],
    ['d', 8, 120],
    ['l', 6, 300],
    ['pitch', 2, 40],
    ['relief', 0, 3],
    ['wall', 0.6, 10],
    ['clearance', 0, 4],
    ['fit', 0.05, 1],
    ['gap', 0.4, 6],
    ['angle', -45, 45],
    ['side', -45, 45],
    ['end', 40, 160],
    ['twist', -90, 90],
    ['ratio', 45, 150],
    ['swell', 0, 15],
    ['flange', 0, 8],
    ['front', 50, 150],
    ['mid', 50, 150],
    ['rear', 50, 150],
    ['x', -60, 60],
    ['y', -60, 60],
    ['density', 0.1, 6],
    ['rate', 0.1, 50],
    ['fill', 0, 100],
    ['price', 0, 9999],
    ['bed', 10, 1000],
    ['height', 10, 1000],
    ['uncertainty', 0, 10],
  ])
    requireOK(
      p[k] >= a && p[k] <= b,
      k + ' must be between ' + a + ' and ' + b + ' (metric).',
    );
  requireOK(
    !blind || (p.depth >= 4 && p.depth + wall <= l),
    'Leave a solid end at least as thick as the wall.',
  );
  requireOK(
    Number.isInteger(p.sample) && p.sample >= 0 && p.sample <= 12,
    'Invalid sample ID',
  );
  requireOK(
    Number.isInteger(p.grooveCount) &&
      (!p.grooveCount || p.grooveAt + (p.grooveCount - 1) * p.spacing < p.l),
    'Move grooves closer together or reduce their count.',
  );
  requireOK(
    [2, 3].includes(p.pin) &&
      Number.isInteger(p.code) &&
      p.code >= 1 &&
      p.code <= 5 &&
      p.strap >= 4 &&
      p.strap <= 20,
    'Use a 2 or 3 mm pin, 1–5 ID dots and 4–20 mm strap.',
  );
  let outer = loft(p),
    tool = shaft(p, c),
    ref = shaft(p, 0, true),
    guard = shaft(p, c + wall),
    parts = [],
    notes = [];
  if (['T-handle', 'L-handle'].includes(p.shape)) {
    requireOK(
      m === 'Slip-on' &&
        !p.angle &&
        !p.side &&
        !p.x &&
        !p.y &&
        !blind &&
        p.end === 100 &&
        !p.stations,
      'Cross handles need a centered straight through profile and slip-on attachment.',
    );
    const z =
      p.shape === 'T-handle'
        ? l / 2
        : min(l / 2, max(l * 0.18, w / 2 + wall + 3));
    const across = (margin, extend) =>
      M.extrude(
        profile(p).rotate(p.spin).offset(margin).simplify(0.001),
        2 * extend,
      )
        .translate([0, 0, -extend])
        .rotate([0, 90, 0])
        .translate([0, 0, z]);
    tool = across(c, d * 2);
    ref = across(0, d / 2 + 17);
    guard = across(c + wall, d * 0.28);
    requireOK(
      guard.subtract(outer).volume() < 0.00001,
      'Cross opening needs more surrounding material. Increase width or length.',
    );
    notes.push(
      'Perpendicular opening along X. Check both exits. The coupon tests the profile only.',
    );
  } else {
    if (['Loop', 'D-handle'].includes(p.shape)) {
      requireOK(
        l > 4 * p.bridge + 8 && p.bridge < d * 0.65,
        'Increase length or reduce loop thickness.',
      );
      let t = p.bridge,
        x = d / 2 + p.reach,
        low = t / 2 + 1,
        high = l - low;
      let bar = (a, b) =>
        M.hull(
          [a, b].map(([u, v]) => M.sphere(t / 2, 24).translate([u, 0, v])),
        );
      let path =
        p.shape === 'Loop'
          ? [
              [0, low],
              [d / 2, low],
              [x, l * 0.31],
              [x, l * 0.69],
              [d / 2, high],
              [0, high],
            ]
          : [
              [0, low],
              [x, low],
              [x, high],
              [0, high],
            ];
      outer = M.union([outer, ...path.slice(1).map((a, i) => bar(path[i], a))]);
      notes.push(
        'Loop prototype. Inspect bridges and hand clearance. Do not use for lifting or restraint.',
      );
    }
    checkWall(guard, outer, l);
    // Distance to the side surface, excluding the intentional entry and exit.
    let outside = M.cube([600, 600, l], true)
      .translate([0, 0, l / 2])
      .subtract(outer);
    let gap = tool.minGap(outside, wall + 0.1);
    requireOK(
      gap + 0.001 >= wall,
      'Side wall below minimum. Increase width or reduce tilt.',
    );
    if (blind)
      requireOK(
        l - p.depth - c >= wall,
        'Increase the thickness behind the blind socket.',
      );
    if (p.stations && p.mount !== 'Split shells')
      requireOK(
        p.end <= p.waist && p.waist <= 100,
        'Use decreasing station sizes or split shells to allow insertion.',
      );
    if (
      p.end > 100 &&
      ![
        'Split shells',
        'Strap shells',
        'M3 clamshell',
        'M4 clamshell',
        'Slit',
      ].includes(m)
    ) {
      let inlet = tool.slice(0.001);
      let far = shaft(p, 0)
        .slice((blind ? p.depth : l) - 0.001)
        .translate([
          -Math.tan(p.angle * rad) * (blind ? p.depth : l),
          -Math.tan(p.side * rad) * (blind ? p.depth : l),
        ]);
      requireOK(
        far.subtract(inlet).area() < 0.001,
        'Far end cannot pass the entry. Reduce exit scale or select split shells.',
      );
    }
  }
  let body = outer.subtract(tool),
    solids = [];
  if (m === 'GripCore 2') {
    requireOK(
      !p.stations && !p.angle && !p.side && p.end === 100,
      'GripCore 2 needs a straight constant section.',
    );
    const key = polygon(6, 14.5).add(C.square([3, 5], true).translate([15, 0]));
    const socket = M.extrude(key.offset(fit), l + 2).translate([0, 0, -1]);
    checkWall(M.extrude(key.offset(fit + wall), l), outer, l);
    const blank = M.extrude(key, l + 7);
    checkWall(guard, blank, l);
    let collar = M.extrude(polygon(6, 17.5), 2.3).translate([0, 0, -2.2]);
    let pinHole = M.cylinder(50, p.pin / 2 + 0.2, p.pin / 2 + 0.2, 40)
      .rotate([-90, 0, 0])
      .translate([11.1, -25, l + p.pin / 2 + 0.35]);
    let channel = M.extrude(
      profile(p).rotate(p.spin).offset(c).simplify(0.001),
      blind ? p.depth + 4 : l + 13,
    ).translate([p.x, p.y, -4]);
    requireOK(
      channel.minGap(pinHole, wall + 0.1) >= wall - 0.001,
      'Pin crosses shaft allowance. Use a smaller profile or shift the bore toward negative X.',
    );
    let plug = blank.add(collar).subtract(channel).subtract(pinHole);
    for (let i = 0; i < p.code; i++)
      plug = plug.add(
        M.cylinder(0.85, 0.72, 0.72, 24).translate([
          15.8,
          (i - (p.code - 1) / 2) * 2.45,
          -2.9,
        ]),
      );
    solids = [mark(outer.subtract(socket), p.sample, p), plug];
    parts.push(
      pack(solids[0], 'Receiver-2'),
      pack(plug, 'Cartridge-' + p.code),
    );
    notes.push(
      'Experimental GripCore 2. Match the rib, slide to the flange, then fit a ' +
        p.pin +
        ' mm removable cross pin and keeper beyond the rear. Remove keeper and pin before sliding out. Review contact with projecting hardware. No load rating.',
    );
  } else if (m === 'GripCore' || m === 'Flexible jacket') {
    let gc = m === 'GripCore',
      key = polygon(6, gc ? 10 : d * 0.28),
      core = M.extrude(key, l),
      socket = M.extrude(key.offset(fit), l + 2).translate([0, 0, -1]);
    checkWall(M.extrude(key.offset(fit + wall), l), outer, l);
    checkWall(guard, core, l);
    if (gc) {
      requireOK(
        !p.angle && !p.side && p.end === 100 && !p.stations,
        'Use a straight constant bore with GripCore.',
      );
      core = core
        .add(M.extrude(polygon(6, 12), 2.1).translate([0, 0, -2]))
        .add(M.cylinder(1, 1, 1, 24).translate([10.7, 0, -2.7]));
      tool = M.extrude(
        profile(p).rotate(p.spin).offset(c).simplify(0.001),
        blind ? p.depth + 4 : l + 6,
      ).translate([p.x, p.y, -4]);
    }
    solids = [mark(outer.subtract(socket), p.sample, p), core.subtract(tool)];
    parts.push(
      pack(solids[0], gc ? 'Receiver' : 'Jacket'),
      pack(solids[1], gc ? 'Cartridge' : 'Rigid-core'),
    );
    notes.push('Check sliding fit and axial movement. No axial latch.');
  } else if (
    ['Split shells', 'Strap shells', 'M3 clamshell', 'M4 clamshell'].includes(m)
  ) {
    requireOK(!p.y && !p.side, 'Center the bore on the split plane.');
    if (m === 'Strap shells') {
      requireOK(
        p.shape === 'Cylinder' && l > 2 * p.strap + 24,
        'Use a longer cylinder or narrower straps.',
      );
      for (let z of [5, l - 6 - p.strap]) {
        let cut = M.cylinder(p.strap + 1, d, d)
          .subtract(
            M.cylinder(p.strap + 3, d / 2 - 1.3, d / 2 - 1.3, 96).translate([
              0, 0, -1,
            ]),
          )
          .translate([0, 0, z]);
        body = body.subtract(cut);
        outer = outer.subtract(cut);
      }
      checkWall(guard, outer, l);
      notes.push(
        'Seat two removable ' +
          p.strap +
          ' mm straps in the recesses. Check seam pinch.',
      );
    } else if (m.endsWith('clamshell')) {
      let big = m.startsWith('M4'),
        head = big ? 4.4 : 3.5,
        nut = big ? 4.35 : 3.45,
        seat = big ? 6 : 5;
      requireOK(!big || d >= 44, 'M4 needs at least 44 mm width.');
      requireOK(wall <= 2.2, 'Hardware edge allowance limited to 2.2 mm.');
      requireOK(
        p.shape === 'Cylinder' &&
          d >= 36 &&
          l >= 44 &&
          p.texture === 'Smooth' &&
          !p.flange &&
          !p.grooveCount &&
          !p.thumb &&
          !p.distal &&
          !p.reliefZone,
        'Choose a smooth cylinder at least 36 × 44 mm without flanges.',
      );
      let X = d / 2 - (big ? 8 : 6.6);
      for (let x of [-X, X])
        for (let z of [11, l - 11]) {
          let bore = (r, y, t, n = 48) =>
            M.cylinder(t, r, r, n).rotate([-90, 0, 0]).translate([x, y, z]);
          requireOK(
            bore(head + wall, -d, 2 * d)
              .intersect(tool)
              .volume() < 1e-6,
            'Hardware too close to object. Increase diameter.',
          );
          body = body
            .subtract(bore(big ? 2.25 : 1.75, -d, 2 * d))
            .subtract(bore(head, seat, d))
            .subtract(bore(nut, -d, d - seat, 6));
        }
      notes.push(
        big
          ? 'Experimental • four M4 × 16 screws with matching nuts. Check head dimensions, thread protrusion and seam pinch.'
          : 'Experimental • 4 M3 × 12 screws and 4 M3 thin nuts. Verify head, thread engagement and access. Check seam pinch.',
      );
    } else notes.push('Use external straps. Inspect the seam for pinching.');
    parts.push(
      pack(body.trimByPlane([0, 1, 0], 0), 'Upper'),
      pack(body.trimByPlane([0, -1, 0], 0), 'Lower'),
    );
  } else {
    if (m === 'Slit') {
      requireOK(
        !p.x && !p.y && !p.angle && !p.side,
        'Center and straighten the bore for a slit.',
      );
      body = body.subtract(
        M.cube([d * 2, p.gap, l + 2]).translate([0, -p.gap / 2, -1]),
      );
      notes.push('Experimental slit • inspect for cracks and pinch hazards.');
    }
    if (m === 'Band channels') {
      requireOK(
        p.shape === 'Cylinder' && l >= 35,
        'Use a cylinder at least 35 mm long.',
      );
      for (let z of [8, l - 12]) {
        let cut = M.cylinder(4, d, d)
          .subtract(
            M.cylinder(6, d / 2 - 1, d / 2 - 1, 96).translate([0, 0, -1]),
          )
          .translate([0, 0, z]);
        outer = outer.subtract(cut);
        body = body.subtract(cut);
      }
      checkWall(guard, outer, l);
      // Distance to the side surface, excluding the intentional entry and exit.
      let outside = M.cube([600, 600, l], true)
        .translate([0, 0, l / 2])
        .subtract(outer);
      let gap = tool.minGap(outside, wall + 0.1);
      requireOK(
        gap + 0.001 >= wall,
        'Side wall below minimum. Increase width or reduce tilt.',
      );
      if (blind)
        requireOK(
          l - p.depth - c >= wall,
          'Increase the thickness behind the blind socket.',
        );
      if (p.stations && p.mount !== 'Split shells')
        requireOK(
          p.end <= p.waist && p.waist <= 100,
          'Use decreasing station sizes or split shells to allow insertion.',
        );
      if (
        p.end > 100 &&
        ![
          'Split shells',
          'Strap shells',
          'M3 clamshell',
          'M4 clamshell',
          'Slit',
        ].includes(m)
      ) {
        let inlet = tool.slice(0.001);
        let far = shaft(p, 0)
          .slice((blind ? p.depth : l) - 0.001)
          .translate([
            -Math.tan(p.angle * rad) * (blind ? p.depth : l),
            -Math.tan(p.side * rad) * (blind ? p.depth : l),
          ]);
        requireOK(
          far.subtract(inlet).area() < 0.001,
          'Far end cannot pass the entry. Reduce exit scale or select split shells.',
        );
      }
      notes.push('Two external bands for surface traction only.');
    }
    body = mark(body, p.sample, p);
    parts.push(pack(body, 'Grip'));
  }
  if (
    blind ||
    p.orientation === 'Side' ||
    p.flange ||
    m === 'M3 clamshell' ||
    m === 'GripCore'
  )
    notes.push(
      'Review overhangs, pockets and bed contact in the slicer. Supports may be needed.',
    );
  if (blind)
    notes.push(
      'Blind pocket can trap moisture. Check cleaning and drying access.',
    );
  if (p.end > 100)
    notes.push(
      'Wider inside than at entry. Check insertion path or use split shells.',
    );
  if (p.texture !== 'Smooth')
    notes.push('Inspect raised edges, pressure and residue in texture.');
  if (p.photoFit)
    notes.unshift(
      'Photo-derived dimensions. Check with a ruler or calipers, print the coupon and verify the full insertion path before use.',
    );
  if (c <= p.uncertainty)
    notes.push(
      'Clearance is within measurement uncertainty. Print a coupon first.',
    );
  if (wall < 1.2 || p.relief > 1)
    notes.push('Thin wall or pronounced texture. Inspect slicer paths.');
  if (p.angle || p.side)
    notes.push(
      'Angled bore uses horizontal sections. Verify with the actual shaft.',
    );
  if (!solids.length) solids = [body];
  return {
    parts,
    notes,
    reference: pack(ref, 'Reference'),
    section: solids.flatMap((a) => a.slice(l / 2).toPolygons()),
    side: solids.flatMap((a) =>
      a.rotate([90, 0, 0]).rotate([0, 0, 90]).slice(0).toPolygons(),
    ),
  };
}

// A bench cradle for aligning a round blank. The groove opens along X.
export function jig({ diameter }) {
  const half = diameter * 0.45,
    h = half + 5;
  return pack(
    M.cube([50, 2 * half + 10, h], true)
      .translate([0, 0, h / 2])
      .subtract(
        M.cube([54, half * Math.SQRT2, half * Math.SQRT2], true)
          .rotate([45, 0, 0])
          .translate([0, 0, h]),
      ),
    'Cradle',
  );
}
