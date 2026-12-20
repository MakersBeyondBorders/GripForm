// Coordinates are image pixels with Y down. The four centers span a 100 mm square.
export const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export function squareMap(pts) {
  if (pts.length !== 4) throw Error('Select all four target centers.');
  for (let i = 0; i < 4; i++) {
    let a = pts[i],
      b = pts[(i + 1) % 4],
      c = pts[(i + 2) % 4];
    if (
      distance(a, b) < 60 ||
      (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <
        0.22 * distance(a, b) * distance(b, c)
    )
      throw Error(
        'Use a larger target, clockwise from upper left. Avoid extreme angles.',
      );
  }
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = pts;
  const a = x1 - x2,
    b = x3 - x2,
    c = x0 - x1 + x2 - x3,
    d = y1 - y2,
    e = y3 - y2,
    f = y0 - y1 + y2 - y3;
  const det = a * e - b * d,
    g = (c * e - b * f) / det,
    h = (a * f - c * d) / det;
  let denominators = [1, 1 + g, 1 + h, 1 + g + h];
  if (
    Math.min(...denominators) <= 0 ||
    Math.max(...denominators) > 3 * Math.min(...denominators)
  )
    throw Error('Perspective is too steep. Take a more direct photo.');
  return (u, v) => [
    (x0 + (x1 * (1 + g) - x0) * u + (x3 * (1 + h) - x0) * v) /
      (1 + g * u + h * v),
    (y0 + (y1 * (1 + g) - y0) * u + (y3 * (1 + h) - y0) * v) /
      (1 + g * u + h * v),
  ];
}
export function rectify(src, pts, size = 1000) {
  const map = squareMap(pts),
    { data, width: w, height: h } = src,
    out = new Uint8ClampedArray(size * size * 4);
  let pitch = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / size,
        v = (y + 0.5) / size,
        [px, py] = map(u, v);
      if (x % 50 === 0 && y % 50 === 0) {
        let [a, b] = map(u + 0.001, v),
          [c, d] = map(u, v + 0.001);
        a -= px;
        b -= py;
        c -= px;
        d -= py;
        let det = Math.abs(a * d - b * c);
        pitch = Math.max(pitch, (0.1 * Math.hypot(a, b, c, d)) / det);
      }
      let ix = Math.max(0, Math.min(w - 1.001, px - 0.5)),
        iy = Math.max(0, Math.min(h - 1.001, py - 0.5));
      let i = Math.floor(ix),
        j = Math.floor(iy),
        fx = ix - i,
        fy = iy - j,
        k = (j * w + i) * 4,
        t = (y * size + x) * 4;
      for (let m = 0; m < 3; m++, k++)
        out[t + m] =
          (1 - fy) * ((1 - fx) * data[k] + fx * data[k + 4]) +
          fy * ((1 - fx) * data[k + 4 * w] + fx * data[k + 4 * w + 4]);
      out[t + 3] = 255;
    }
  return {
    data: out,
    width: size,
    height: size,
    pitch: Math.max(100 / size, pitch),
  };
}
function gray({ data, width, height }) {
  const a = new Uint8Array(width * height);
  for (let i = 0; i < a.length; i++)
    a[i] =
      (data[4 * i] * 77 + data[4 * i + 1] * 150 + data[4 * i + 2] * 29) >> 8;
  return a;
}
// Four-neighbor flood fill on a threshold mask. Each component is consumed once.
function flood(mask, w, h, first, queue) {
  let n = 1,
    left = w,
    right = 0,
    top = h,
    bottom = 0;
  mask[first] = 0;
  queue[0] = first;
  function visit(j) {
    if (mask[j]) {
      queue[n++] = j;
      mask[j] = 0;
    }
  }
  for (let i = 0; i < n; i++) {
    let j = queue[i],
      x = j % w,
      y = (j / w) | 0;
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
    if (x) visit(j - 1);
    if (x + 1 < w) visit(j + 1);
    if (y) visit(j - w);
    if (y + 1 < h) visit(j + w);
  }
  return { n, left, right, top, bottom };
}
export function detect(src) {
  let { width: w, height: h } = src,
    a = gray(src),
    q = new Int32Array(a.length),
    min = Math.min(w, h);
  let hist = new Uint32Array(256);
  for (let v of a) hist[v]++;
  let v = 255,
    total = 0;
  while (v > 0 && total < a.length * 0.15) total += hist[v--];
  let cut = Math.min(165, v * 0.64),
    mask = a.map((x) => +(x < cut)),
    rings = [];
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    let { left, right, top, bottom, n } = flood(mask, w, h, i, q);
    let dx = right - left + 1,
      dy = bottom - top + 1,
      x = (left + right + 1) / 2,
      y = (top + bottom + 1) / 2;
    if (
      Math.min(dx, dy) < 8 ||
      Math.max(dx, dy) > 0.24 * min ||
      dx / dy < 0.48 ||
      dx / dy > 2.1 ||
      n / (dx * dy) < 0.32 ||
      n / (dx * dy) > 0.82 ||
      a[Math.floor(y) * w + Math.floor(x)] < cut
    )
      continue;
    let count = 0;
    for (let j = 0; j < 24; j++) {
      let t = (2 * Math.PI * j) / 24;
      if (
        a[
          Math.floor(y + 0.36 * dy * Math.sin(t)) * w +
            Math.floor(x + 0.36 * dx * Math.cos(t))
        ] < cut
      )
        count++;
    }
    if (count >= 19) rings.push({ x, y, r: Math.sqrt(dx * dy) });
  }
  let corners = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  let group = corners.map(
    (c) =>
      rings
        .slice()
        .sort((a, b) => distance(c, [a.x, a.y]) - distance(c, [b.x, b.y]))[0],
  );
  if (new Set(group).size !== 4) return [];
  let pts = group.map((o) => [o.x, o.y]);
  try {
    squareMap(pts);
  } catch {
    return [];
  }
  for (let i = 0; i < 4; i++) {
    let r =
      (group[i].r * 2) /
      (distance(pts[i], pts[(i + 1) % 4]) + distance(pts[i], pts[(i + 3) % 4]));
    if (r < 0.054 || r > 0.15) return [];
  }
  return pts;
}
function simplifyLine(p, tol) {
  let keep = new Set([0, p.length - 1]),
    todo = [[0, p.length - 1]];
  while (todo.length) {
    let [lo, hi] = todo.pop(),
      [x, y] = p[lo],
      dx = p[hi][0] - x,
      dy = p[hi][1] - y,
      len = dx * dx + dy * dy,
      best = tol,
      idx;
    for (let j = lo + 1; j < hi; j++) {
      let u = p[j][0] - x,
        v = p[j][1] - y,
        t = len ? Math.max(0, Math.min(1, (u * dx + v * dy) / len)) : 0,
        d = Math.hypot(u - dx * t, v - dy * t);
      if (d > best) {
        idx = j;
        best = d;
      }
    }
    if (idx !== undefined) {
      keep.add(idx);
      todo.push([lo, idx], [idx, hi]);
    }
  }
  return p.filter((_, i) => keep.has(i));
}
export function simplify(points, tol) {
  let p = [...points, points[0]];
  for (let i = 0; i < 18; i++) {
    let out = simplifyLine(p, tol).slice(0, -1);
    if (out.length < 3)
      throw Error('Reduce simplification or trace a larger outline.');
    if (out.length <= 128) return out;
    tol *= 1.4;
  }
  throw Error('Too many points. Use a cleaner background.');
}
export function trace(src, threshold, seed, tolerance) {
  let { width: w, height: h } = src,
    mask = gray(src).map((x) => +(x < threshold)),
    q = new Int32Array(mask.length);
  let best;
  function examine(i) {
    let b = flood(mask, w, h, i, q);
    if (
      b.n < 40 ||
      b.left < 2 ||
      b.top < 2 ||
      b.right > w - 3 ||
      b.bottom > h - 3 ||
      b.n > w * h * 0.8
    )
      return;
    if (!best || b.n > best.length) best = q.slice(0, b.n);
  }
  if (seed) {
    let i = Math.floor(seed[1]) * w + Math.floor(seed[0]);
    if (mask[i]) examine(i);
  } else for (let i = 0; i < mask.length; i++) if (mask[i]) examine(i);
  if (!best)
    throw Error(
      'No complete silhouette. Center a dark object on white and adjust the threshold.',
    );
  // Follow the outside pixel edges in clockwise order. Preserve concave features.
  let solid = new Uint8Array(w * h);
  for (let i of best) solid[i] = 1;
  let stride = w + 1,
    edges = new Map(),
    start = Infinity;
  function edge(a, b) {
    if (edges.has(a))
      throw Error('Ambiguous outline. Adjust the threshold or trace manually.');
    edges.set(a, b);
    start = Math.min(start, a);
  }
  for (let i of best) {
    let a = i + Math.floor(i / w);
    if (!solid[i - w]) edge(a, a + 1);
    if (!solid[i + 1]) edge(a + 1, a + stride + 1);
    if (!solid[i + w]) edge(a + stride + 1, a + stride);
    if (!solid[i - 1]) edge(a + stride, a);
  }
  let a = start,
    pts = [];
  do {
    pts.push([a % stride, Math.floor(a / stride)]);
    a = edges.get(a);
    if (a == null || pts.length > 20000)
      throw Error('Outline too complex. Try a higher contrast image.');
  } while (a !== start);
  return simplify(pts, tolerance);
}
