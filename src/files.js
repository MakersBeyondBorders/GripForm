import { targetPDF } from './target.js';
import { zipSync, strToU8 as bytes } from 'fflate';
import { jsPDF } from 'jspdf';
export const zip = (files) =>
  zipSync(
    Object.fromEntries(
      Object.entries(files).map(([k, v]) => [
        k,
        typeof v === 'string' ? bytes(v) : v,
      ]),
    ),
    { level: 3 },
  );
export function save(name, data) {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function plate(p, parts) {
  let x = 0;
  return parts.map((a) => {
    let v = a.v.slice(),
      lo = [Infinity, Infinity, Infinity],
      hi = lo.map(() => -Infinity);
    for (let i = 0; i < v.length; i += 3) {
      if (p.orientation === 'Side') {
        let y = v[i + 1];
        v[i + 1] = -v[i + 2];
        v[i + 2] = y;
      }
      for (let j = 0; j < 3; j++) {
        lo[j] = Math.min(lo[j], v[i + j]);
        hi[j] = Math.max(hi[j], v[i + j]);
      }
    }
    for (let i = 0; i < v.length; i++)
      v[i] = v[i] - lo[i % 3] + (i % 3 === 0 ? x : 0);
    let size = hi.map((n, i) => n - lo[i]);
    x += size[0] + 6;
    return { ...a, v, size, right: x - 6 };
  });
}
export function stl(parts) {
  let count = parts.reduce((n, a) => n + a.f.length / 3, 0),
    out = new Uint8Array(84 + 50 * count),
    dv = new DataView(out.buffer),
    pos = 84;
  dv.setUint32(80, count, true);
  for (let { v, f } of parts)
    for (let i = 0; i < f.length; i += 3) {
      let a = f[i] * 3,
        b = f[i + 1] * 3,
        c = f[i + 2] * 3,
        u = v[b] - v[a],
        w = v[b + 1] - v[a + 1],
        t = v[b + 2] - v[a + 2],
        r = v[c] - v[a],
        s = v[c + 1] - v[a + 1],
        q = v[c + 2] - v[a + 2],
        x = w * q - t * s,
        y = t * r - u * q,
        z = u * s - w * r,
        L = Math.hypot(x, y, z);
      if (!L) throw Error('Collapsed facet. Adjust dimensions.');
      for (let val of [
        x / L,
        y / L,
        z / L,
        v[a],
        v[a + 1],
        v[a + 2],
        v[b],
        v[b + 1],
        v[b + 2],
        v[c],
        v[c + 1],
        v[c + 2],
      ]) {
        dv.setFloat32(pos, val, true);
        pos += 4;
      }
      pos += 2;
    }
  return out;
}
export function mf(p, parts) {
  let xml =
    '<?xml version="1.0" encoding="UTF-8"?><model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources><basematerials id="1">';
  parts.forEach(
    (a, i) =>
      (xml +=
        '<base name="' +
        (a.name === 'Jacket' ? 'TPU' : p.material) +
        '" displaycolor="' +
        (i ? p.insert : p.color).toUpperCase() +
        '"/>'),
  );
  xml += '</basematerials>';
  parts.forEach(({ name, v, f }, i) => {
    xml +=
      '<object id="' +
      (i + 2) +
      '" type="model" name="' +
      name +
      '" pid="1" pindex="' +
      i +
      '"><mesh><vertices>';
    for (let j = 0; j < v.length; j += 3)
      xml +=
        '<vertex x="' + v[j] + '" y="' + v[j + 1] + '" z="' + v[j + 2] + '"/>';
    xml += '</vertices><triangles>';
    for (let j = 0; j < f.length; j += 3)
      xml +=
        '<triangle v1="' +
        f[j] +
        '" v2="' +
        f[j + 1] +
        '" v3="' +
        f[j + 2] +
        '"/>';
    xml += '</triangles></mesh></object>';
  });
  return zip({
    '[Content_Types].xml':
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
    '_rels/.rels':
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
    '3D/3dmodel.model':
      xml +
      '</resources><build>' +
      parts.map((a, i) => '<item objectid="' + (i + 2) + '"/>').join('') +
      '</build></model>',
  });
}
export function paths(polys) {
  return polys
    .map((poly) => 'M' + poly.map(([x, y]) => x + ',' + -y).join('L') + 'Z')
    .join('');
}
export function dxf(polys) {
  return (
    '0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n' +
    polys
      .map((poly) =>
        poly
          .map(([x, y], i) => {
            let [u, v] = poly[(i + 1) % poly.length];
            return (
              '0\nLINE\n8\n0\n10\n' +
              x +
              '\n20\n' +
              y +
              '\n11\n' +
              u +
              '\n21\n' +
              v +
              '\n'
            );
          })
          .join(''),
      )
      .join('') +
    '0\nENDSEC\n0\nEOF\n'
  );
}
export const caution =
  'Begin with an unloaded stationary object over a soft surface. Stop for discomfort, numbness, irritation, unexpected movement or loss of control. No food-contact, clinical, load or durability assurance. Keep away from mouth, food, heat, blades and live circuits. For personal care and utensils remove after trials, clean separately, inspect grooves and dry fully. Discard cracked or degraded parts. Seek professional review for significant limitations or risks.';
export const checks = [
  'Dimensions',
  'Insertion',
  'Removal',
  'Rotation',
  'Retention',
  'Edges',
  'Pressure',
  'Comfort',
  'Cleaning',
  'Drying',
  'Cracks',
  'Wear',
  'Repeated fitting',
  'User feedback',
];
export function report(p, r, kit = false) {
  let doc = new jsPDF({ unit: 'mm', format: 'a4' }),
    line = (y, s, n = 11) =>
      doc.setFontSize(n).text(doc.splitTextToSize(s, 172), 18, y),
    title = (t) => {
      doc.setTextColor(20, 75, 64);
      line(
        20,
        'GRIPFORM    /    MAKERS BEYOND BORDERS                                      v2.0.0 RC1',
        10,
      );
      line(36, t, 21);
    };
  title(
    kit ? 'Discovery kit   /   Field notes' : p.object + '   /   ' + p.shape,
  );
  if (!kit) {
    line(
      48,
      p.mount +
        '    |    ' +
        p.material +
        '    |    ' +
        p.l +
        ' mm long    |    ' +
        p.d +
        ' mm nominal width',
    );
    line(
      56,
      p.section +
        '   /   ' +
        p.w +
        ' mm across   /   ' +
        p.clearance +
        ' mm offset   /   X ' +
        (['T-handle', 'L-handle'].includes(p.shape) ? 90 : p.angle) +
        ' deg   Y ' +
        p.side +
        ' deg',
    );
    let draw = (polys, x, y, k) => {
      for (let poly of polys)
        poly.forEach(([a, b], i) => {
          let [c, d] = poly[(i + 1) % poly.length];
          doc.line(x + a * k, y - b * k, x + c * k, y - d * k);
        });
    };
    let rad = Math.max(
      ...r.parts.flatMap((a) =>
        [a.hi[0], a.hi[1], a.lo[0], a.lo[1]].map(Math.abs),
      ),
    );
    let scale = Math.min(1, 150 / (p.l + 15), 30 / rad);
    line(
      70,
      'Midsection and axial cut   /   scale ' +
        scale.toFixed(3) +
        '   /   section through Y = 0',
      10,
    );
    draw(r.section, 105, 109, scale);
    draw(r.side, 105 - (p.l * scale) / 2, 181, scale);
    line(226, 'Part bounds in mm   /   assembled axes', 12);
    r.parts.forEach((a, i) =>
      line(
        237 + i * 7,
        a.name +
          '   ' +
          a.hi.map((h, j) => (h - a.lo[j]).toFixed(2)).join(' x '),
      ),
    );
    line(
      263,
      'Verify the coupon before building. See assembly.txt for the fitting sequence and limits.',
    );
    doc.addPage();
    title(
      rad <= 85
        ? 'Full scale   /   print at 100%'
        : 'Reduced section   /   1 to 2',
    );
    line(
      48,
      'Check the 50 mm line. Midsection only. Verify actual fit with a short print.',
    );
    doc.line(18, 55, 68, 55);
    draw(r.section, 105, 151, rad <= 85 ? 1 : 0.5);
    doc.addPage();
    title('Measurement sheet');
    line(
      51,
      'Lay the object flat. Measure the largest width and thickness along the insertion length. Repeat at both ends. For a round shaft divide string circumference by 3.1416.',
    );
    doc.rect(30, 84, 100, 100);
    line(76, '100 mm photo target   /   check scale after printing');
    for (let i = 0; i <= 150; i++)
      doc.line(25 + i, 206, 25 + i, 206 - (i % 10 ? 3 : 7));
    line(215, '150 mm ruler     /     major divisions 10 mm');
    line(
      235,
      'Palm width ______    Palm length ______    Hand length ______\nFinger spacing ______    Thumb position ______    Relaxed grip diameter ______\nPreferred wrist angle ______    Hand ______    Comfortable length ______',
    );
    doc.addPage();
    title('Hand measurements   /   optional');
    line(
      50,
      "Use a relaxed position. Measure on the intended hand in millimeters. Record preferences in the person's own words. Keep this sheet private.",
      10,
    );
    let points = [
      [60, 164],
      [50, 142],
      [29, 119],
      [30, 112],
      [39, 113],
      [53, 126],
      [48, 85],
      [54, 80],
      [60, 84],
      [66, 113],
      [67, 70],
      [74, 68],
      [80, 72],
      [80, 110],
      [86, 78],
      [93, 77],
      [97, 82],
      [95, 115],
      [105, 95],
      [111, 97],
      [106, 136],
      [94, 164],
      [60, 164],
    ];
    points.slice(1).forEach(([x, y], i) => doc.line(...points[i], x, y));
    doc.line(51, 132, 106, 132);
    doc.text('Palm width', 69, 139);
    doc.line(115, 115, 115, 164);
    doc.text('Palm length', 119, 151);
    doc.line(125, 68, 125, 135);
    doc.text('Hand length', 129, 93);
    line(
      179,
      'Hand ________     Palm width ________    Palm length ________    Full length ________',
    );
    line(
      192,
      'Thumb ________     Index ________     Middle ________     Ring ________     Little ________',
    );
    line(
      205,
      'Finger spacing ________     Thumb center from grip entry ________    Wrist angle ________',
    );
    line(
      218,
      'Comfortable circumference ________      Preferred grip length ________',
    );
    line(
      237,
      'Where do you want support or less pressure? How do you want to let go?',
    );
    for (let i = 0; i < 3; i++) doc.line(18, 246 + 10 * i, 190, 246 + 10 * i);
    doc.addPage();
    title('Field evaluation');
  }
  line(50, caution, 10);
  if (kit) {
    line(
      84,
      'Write sample IDs above the columns. Rate 1 to 5, with 5 most preferred.',
    );
    [
      'Sample ID',
      'Grasp',
      'Comfort',
      'Control',
      'Pressure relief',
      'Release',
      'Surface',
      'Stability',
      'Low fatigue',
      'Overall',
    ].forEach((s, i) => {
      line(99 + i * 12, s);
      for (let j = 0; j < 5; j++) doc.rect(65 + j * 25, 91 + i * 12, 25, 12);
    });
  } else
    checks.forEach((s, i) => {
      doc.rect(18, 85 + i * 9, 4, 4);
      doc.text(s, 27, 89 + i * 9);
      doc.line(77, 89 + i * 9, 190, 89 + i * 9);
    });
  line(227, 'Observations, changes and preferred sample');
  for (let i = 0; i < 5; i++) doc.line(18, 238 + i * 9, 190, 238 + i * 9);
  return new Uint8Array(doc.output('arraybuffer'));
}
export function bundle(p, r, meta) {
  let a = plate(p, r.parts),
    files = {
      'project.json': JSON.stringify(p, null, 2),
      'passport.json': JSON.stringify(meta, null, 2),
      'plate.stl': stl(a),
      'plate.3mf': mf(p, a),
      'guide.pdf': report(p, r),
      'Photo-target.pdf': targetPDF(),
      'section.svg':
        '<svg xmlns="http://www.w3.org/2000/svg" width="220mm" height="220mm" viewBox="-110 -110 220 220"><path fill="none" stroke="black" stroke-width=".15" d="' +
        paths(r.section) +
        '"/></svg>',
      'section.dxf': dxf(r.section),
      'BOM.csv':
        'Part,Quantity,Material\n' +
        a
          .map(
            (x) => x.name + ',1,' + (x.name === 'Jacket' ? 'TPU' : p.material),
          )
          .join('\n') +
        (p.mount === 'GripCore 2'
          ? '\n' + p.pin + ' mm removable pin with keeper,1,hardware'
          : p.mount === 'Strap shells'
            ? '\n' + p.strap + ' mm strap,2,fabric'
            : p.mount === 'M4 clamshell'
              ? '\nM4x16,4,steel\nM4 nut,4,steel'
              : p.mount === 'M3 clamshell'
                ? '\nM3x12,4,steel\nM3 thin nut,4,steel'
                : p.mount === 'Split shells'
                  ? '\nStrap,2,fabric'
                  : p.mount === 'Band channels'
                    ? '\nBands,2,rubber'
                    : ''),
    };
  files['assembly.txt'] = [
    p.object,
    p.mount,
    'Slice in millimeters. Start with 0.2 mm layers, 3 perimeters, ' +
      p.fill +
      '% infill. Use the spool profile. Check bridges, overhangs, first layer and bed fit. Print coupon first. Remove support and inspect the entire bore.',
    {
      'GripCore 2':
        'Align the key and seat the stop. Install the transverse pin and its keeper. Release both before withdrawing the cartridge.',
      'Strap shells':
        'Position both halves and fasten one removable strap in each channel.',
      'M4 clamshell':
        'Seat the nuts below the shaft. Align Upper and seat screws gradually in diagonal pairs. Check thread ends.',
      GripCore:
        'Align hex flats. Slide cartridge from the marked flange end to the stop. Push out from the opposite end.',
      'Flexible jacket':
        'Print Jacket in TPU separately. Align flats and slide over the rigid core.',
      'M3 clamshell':
        'Seat nuts in Lower, place shaft, align Upper and fit screws gradually in diagonal pairs. Do not force.',
      'Split shells':
        'Place halves around shaft and secure both ends with removable straps.',
      'Band channels':
        'Slide over shaft. Seat one rubber band in each channel.',
    }[p.mount] ||
      'Align with the opening at Z=0. Slide gently. Never force a tight fit.',
    'Check rotation, axial slip and removal before any task. Reverse steps for removal.',
    ...r.notes,
    caution,
  ].join('\n\n');
  for (let part of r.parts) files[part.name + '.stl'] = stl(plate(p, [part]));
  return files;
}
// Deterministic shelf packing with 6 mm part separation and 3 mm edge margins.
export function arrange(p, solids) {
  let sheets = [[]],
    x = 3,
    y = 3,
    row = 0;
  for (let part of solids) {
    let a = plate(p, [part])[0],
      [w, h, z] = a.size;
    if (w + 6 > p.bed || h + 6 > p.bed || z > p.height)
      throw Error(
        part.name +
          ' exceeds usable bed or height. Reorient or change printer.',
      );
    if (x + w > p.bed - 3) {
      y += row + 6;
      x = 3;
      row = 0;
    }
    if (y + h > p.bed - 3) {
      sheets.push([]);
      x = y = 3;
      row = 0;
    }
    for (let i = 0; i < a.v.length; i += 3) {
      a.v[i] += x;
      a.v[i + 1] += y;
    }
    sheets.at(-1).push(a);
    x += w + 6;
    row = Math.max(row, h);
  }
  return sheets;
}
