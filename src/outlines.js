// Numeric polygon data only. Never mount an imported document or execute SVG.
export function outline(data, w, h) {
  if (
    typeof data !== 'string' ||
    data.length > 5000 ||
    !/^[0-9.,+eE\s-]+$/.test(data)
  )
    throw Error('Enter numeric X,Y pairs.');
  let a = data
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (
    a.length < 6 ||
    a.length > 256 ||
    a.length % 2 ||
    a.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e6)
  )
    throw Error('Use 3–128 finite coordinate pairs.');
  let pts = [];
  for (let i = 0; i < a.length; i += 2) pts.push([a[i], a[i + 1]]);
  if (String(pts[0]) === String(pts.at(-1))) pts.pop();
  let area = 0;
  for (let j = 0; j < 2; j++) {
    let lo = Math.min(...pts.map((v) => v[j])),
      hi = Math.max(...pts.map((v) => v[j]));
    if (hi <= lo) throw Error('Outline needs width and thickness.');
    for (let pt of pts) pt[j] = ((pt[j] - lo) / (hi - lo) - 0.5) * (j ? h : w);
  }
  const cross = (a, b, c) =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  pts.forEach((a, i) => {
    let b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - a[1] * b[0];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02)
      throw Error('Duplicate or very short outline edge.');
    for (let j = i + 2; j < pts.length; j++) {
      if (i === 0 && j === pts.length - 1) continue;
      let c = pts[j],
        d = pts[(j + 1) % pts.length];
      if (
        cross(a, b, c) * cross(a, b, d) <= 0 &&
        cross(c, d, a) * cross(c, d, b) <= 0 &&
        [0, 1].every(
          (k) =>
            Math.max(Math.min(a[k], b[k]), Math.min(c[k], d[k])) <=
            Math.min(Math.max(a[k], b[k]), Math.max(c[k], d[k])),
        )
      )
        throw Error('Remove crossing edges.');
    }
  });
  if (Math.abs(area) < 0.01) throw Error('Outline area is too small.');
  return area < 0 ? pts.reverse() : pts;
}
export function svgPolygon(text) {
  if (text.length > 100000 || /transform\s*=|<!DOCTYPE/i.test(text))
    throw Error('Export an untransformed SVG polygon.');
  const matches = [...text.matchAll(/<(polygon|path)\b[^>]*>/gi)];
  if (matches.length !== 1)
    throw Error('Choose a single SVG polygon or closed straight path.');
  let tag = matches[0][0],
    path = matches[0][1] === 'path';
  let coords = tag
    .match(
      path ? /\sd\s*=\s*["']([^"']*)["']/i : /\spoints\s*=\s*["']([^"']*)["']/i,
    )?.[1]
    ?.trim();
  if (!coords || (path && !/^M[^M]+[zZ]$/.test(coords)))
    throw Error('Use one closed path with absolute M and L commands.');
  if (path) coords = coords.slice(1, -1).replaceAll('L', ' ').trim();
  outline(coords, 50, 50);
  return coords
    .split(/[\s,]+/)
    .map((x, i) => (i % 2 ? -Number(x) : Number(x)))
    .join(' ');
}
