import { dictionary } from './languages.js';
import { jsPDF } from 'jspdf';
import { dxf, zip, save, arrange, mf, stl } from './files.js';
const el = (id) => document.getElementById(id),
  languages = ['en', 'es', 'fr', 'pt'];
let translations = new Map();
const t = (s) => translations.get(s) || s;
export function initLanguage() {
  const menu = el('language'),
    originals = new WeakMap();
  try {
    const code = localStorage.getItem('gripform.language');
    if (languages.includes(code)) menu.value = code;
  } catch {}
  function repaint() {
    for (const selector of [
      'header',
      '#library',
      'nav',
      '#properties',
      '#views',
      '#stage .eyebrow',
    ]) {
      const walker = document.createTreeWalker(
        document.querySelector(selector),
        NodeFilter.SHOW_TEXT,
      );
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement.closest('select,svg,b:not(.kit b),#validation'))
          continue;
        let original = originals.get(node);
        if (!original || node.data !== original.last)
          original = { first: node.data };
        let key = original.first.trim();
        original.last = key
          ? original.first.replace(key, t(key))
          : original.first;
        if (original.last !== node.data) node.data = original.last;
        originals.set(node, original);
      }
    }
  }
  menu.onchange = () => {
    translations = new Map(
      dictionary.map((row) => [row[0], row[menu.selectedIndex]]),
    );
    document.documentElement.lang = menu.value;
    try {
      localStorage.setItem('gripform.language', menu.value);
    } catch {}
    repaint();
  };
  menu.onchange();
  const obs = new MutationObserver(repaint);
  for (const id of ['steps', 'fields'])
    obs.observe(el(id), { childList: true, subtree: true });
}
const names = [
  'Foam sheet',
  'Fabric sleeve',
  'Cork sheet',
  'Cardboard',
  'Bicycle inner tube',
  'Foam tubing',
  'Silicone tubing',
  'PVC tubing',
  'Wood blank',
  'Separate prints',
  'Combined plate',
];
const instructions = dictionary
  .filter((a) =>
    /^(Cut one|Hem both|Use the strip|Trace both|Check material|Test unloaded|Print at|Measure the|Example prices)/.test(
      a[0],
    ),
  )
  .map((a) => a[0]);
const rect = (w, h, x = 0, y = 0) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
function normalize(polys) {
  let x = Infinity,
    y = Infinity,
    u = -Infinity,
    v = -Infinity;
  for (const poly of polys)
    for (const [i, j] of poly) {
      x = Math.min(x, i);
      y = Math.min(y, j);
      u = Math.max(u, i);
      v = Math.max(v, j);
    }
  return {
    w: u - x,
    h: v - y,
    lines: polys.map((poly) => poly.map(([i, j]) => [i - x, v - j])),
  };
}
const round = (n) => +n.toFixed(2);
function svg({ lines, w, h, marks = [] }) {
  function path(polys) {
    return polys
      .map((poly) => 'M' + poly.map((a) => a.join(' ')).join('L') + 'Z')
      .join('');
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    (w + 4) +
    'mm" height="' +
    (h + 4) +
    'mm" viewBox="-2 -2 ' +
    (w + 4) +
    ' ' +
    (h + 4) +
    '" fill="none" stroke="#10382c" stroke-width=".25"><path d="' +
    path(lines) +
    '"/><path stroke-dasharray="2 1" d="' +
    path(marks) +
    '"/></svg>'
  );
}
function pdf(plan, r, p) {
  let doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  function head(title) {
    doc
      .setTextColor(19, 74, 60)
      .setDrawColor(19, 74, 60)
      .setFont('helvetica', 'bold')
      .setFontSize(11)
      .text('GRIPFORM   /   2.0     +     ' + t('Prototype only'), 15, 17)
      .setFontSize(19)
      .text(title, 15, 30)
      .setFontSize(11)
      .setFont('helvetica', 'normal');
  }
  function plot(lines, x, y, k = 1) {
    for (let poly of lines)
      if (poly.length > 1) {
        doc.lines(
          poly
            .slice(1)
            .map(([a, b], i) => [(a - poly[i][0]) * k, (b - poly[i][1]) * k]),
          x + poly[0][0] * k,
          y + poly[0][1] * k,
          [1, 1],
          'S',
          true,
        );
      }
  }
  head(plan.name);
  doc.text(plan.size + '     /     USD ' + plan.cost, 15, 42);
  doc.setLineWidth(0.55);
  // Tape, material, fit check.
  for (let x of [15, 78, 141]) doc.roundedRect(x, 50, 54, 32, 3, 3);
  doc.rect(26, 61, 32, 10);
  for (let i = 0; i <= 10; i++)
    doc.line(27 + i * 3, 61, 27 + i * 3, 61 + (i % 5 ? 4 : 7));
  if (plan.kind === 0 || plan.kind === 1) {
    doc.rect(91, 56, 28, 20);
    doc.setLineDashPattern([2, 1], 0);
    doc.line(95, 56, 95, 76);
    doc.line(115, 56, 115, 76);
    doc.setLineDashPattern([], 0);
  } else if (plan.kind === 2) {
    doc.ellipse(96, 66, 5, 10);
    doc.ellipse(96, 66, 3, 6);
    doc.line(96, 56, 116, 56);
    doc.line(96, 76, 116, 76);
    doc.ellipse(116, 66, 5, 10);
  } else {
    const section = normalize(r.section);
    plot(section.lines, 94, 55, 21 / Math.max(section.w, section.h));
  }
  doc.circle(164, 66, 11);
  doc.circle(164, 66, 4);
  doc.line(176, 67, 180, 71);
  doc.line(180, 71, 187, 59);
  doc.text('1', 18, 56);
  doc.text('2', 81, 56);
  doc.text('3', 144, 56);
  doc.text(doc.splitTextToSize(plan.tip, 175), 15, 92);
  doc.text(doc.splitTextToSize(t(instructions[6]), 175), 15, 111);
  doc
    .setFont('helvetica', 'bold')
    .text(t('Material list'), 15, 133)
    .setFont('helvetica', 'normal');
  doc.text(plan.items, 15, 142);
  doc.text(
    t('Model sections') + '    /    ' + p.mount + '    /    ' + p.l + ' mm',
    15,
    183,
  );
  let sections = r.parts.map((a) => normalize(a.mid)),
    scale = Math.min(
      1,
      54 / Math.max(...sections.map((a) => a.h)),
      145 / sections.reduce((n, a) => n + a.w, 0),
    );
  let x = 15;
  for (const [i, a] of sections.entries()) {
    plot(a.lines, x, 218 - (a.h * scale) / 2, scale);
    doc.text(r.parts[i].name, x, 255);
    x += Math.max(a.w * scale + 12, 35);
  }
  doc.text(
    '1 : ' + round(1 / scale) + '     /     ' + t('Model sections'),
    15,
    270,
  );
  doc.setLineWidth(0.24);
  for (let pattern of plan.patterns) {
    let { title, w, h, lines, marks = [] } = pattern,
      cols = Math.ceil(w / 176),
      rows = Math.ceil(h / 220);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        doc.addPage();
        head(
          title + '    ' + (i + 1) + '/' + cols + '    ' + (j + 1) + '/' + rows,
        );
        doc.text(t(instructions[7]), 15, 39);
        doc.line(16, 46, 66, 46);
        doc.line(16, 44, 16, 48);
        doc.line(66, 44, 66, 48);
        doc.text(round(w) + ' x ' + round(h) + ' mm', 85, 47);
        doc.setDrawColor(175).rect(17, 56, 176, 220).setDrawColor(10);
        doc
          .saveGraphicsState()
          .rect(16, 55, 178, 222, null)
          .clip()
          .discardPath();
        const X = 17 - i * 176,
          Y = 56 - j * 220;
        plot(lines, X, Y);
        doc.setLineDashPattern([2, 1], 0);
        plot(marks, X, Y);
        doc.restoreGraphicsState();
        doc.text('X ' + 176 * i + ' mm   /   Y ' + 220 * j + ' mm', 16, 285);
      }
  }
  return new Uint8Array(doc.output('arraybuffer'));
}
export function field({ p, r, modal, compute, notify, change }) {
  if (!r) return notify('Check model first');
  const prices = [12, 8, 22, 1, 3, 2, 6, 3, 2, p.price, p.price],
    gauges = [3, 1, 2, 1, 1.5, 6, 3, 2, 0, 0, 0];
  const input = (id, label, n, min, max) =>
    '<label>' +
    t(label) +
    '<input type=number required step=any id="' +
    id +
    '" value="' +
    n +
    '" min="' +
    min +
    '" max="' +
    max +
    '"></label>';
  modal(
    t('Build with what I have'),
    '<div id=fieldShop><div><label>' +
      t('Material') +
      '<select id=stock>' +
      names.map((n) => '<option>' + t(n) + '</option>').join('') +
      '</select></label><div id=stockFields></div><div id=costs></div></div><div id=pattern aria-live=polite></div></div>',
  );
  let k = 0,
    c = round(Math.PI * Math.max(p.w, p.h)),
    seam = 8,
    bore = round(c / Math.PI + 2 * p.clearance),
    bed = p.bed,
    height = p.height;
  const mass = r.parts.reduce(
    (n, a) =>
      n +
      ((a.name === 'Jacket' ? 1.21 : p.density) *
        Math.min(
          a.volume,
          a.area * 1.2 + (Math.max(0, a.volume - a.area * 1.2) * p.fill) / 100,
        )) /
        1000,
    0,
  );
  const unit = (i) => (i < 5 ? 'm²' : i < 8 ? 'm' : i === 8 ? '1' : 'kg');
  function dimensions(i) {
    let margin = i === 1 ? seam : 0,
      w = c + Math.PI * gauges[i] + 2 * margin,
      h = p.l + 2 * margin;
    return {
      w,
      h,
      cost: (
        (i < 5
          ? (w * h) / 1e6
          : i < 8
            ? p.l / 1000
            : i === 8
              ? 1
              : mass / 1000) * prices[i]
      ).toFixed(3),
    };
  }
  function setup() {
    k = el('stock').selectedIndex;
    el('stockFields').innerHTML =
      (k < 8
        ? input('circ', 'Base circumference (mm)', c, 1, 1000) +
          input('gauge', 'Stock thickness (mm)', gauges[k], 0.05, 50) +
          (k === 1
            ? input('seam', 'Seam per edge (mm)', seam, 1, 50)
            : k >= 5
              ? input('bore', 'Tube ID (mm)', bore, 0.1, 300)
              : '')
        : '') +
      (k >= 9
        ? input('fieldBed', 'Square bed (mm)', bed, 10, 1000) +
          input('fieldHeight', 'Height (mm)', height, 10, 1000)
        : '') +
      input('priceField', 'Unit price', prices[k], 0, 9999) +
      '<small>USD / ' +
      unit(k) +
      '</small>';
    update();
  }
  function update() {
    el('costs').innerHTML = '';
    if (
      [...el('stockFields').querySelectorAll('input')].some(
        (x) => !x.checkValidity(),
      )
    ) {
      el('pattern').innerText = t('Review measurements');
      return;
    }
    if (k < 8) {
      c = +el('circ').value;
      gauges[k] = +el('gauge').value;
      if (k === 1) seam = +el('seam').value;
      if (k >= 5) bore = +el('bore').value;
    }
    if (k >= 9) {
      bed = +el('fieldBed').value;
      height = +el('fieldHeight').value;
    }
    prices[k] = +el('priceField').value;
    el('costs').innerHTML =
      '<details><summary>' +
      t('Material cost') +
      ' · USD</summary><small>' +
      t(instructions[8]) +
      '</small>' +
      names
        .map(
          (name, i) =>
            '<button data-price="' +
            i +
            '">' +
            t(name) +
            ' <b>' +
            dimensions(i).cost +
            '</b></button>',
        )
        .join('') +
      '</details>';
    el('costs')
      .querySelectorAll('button')
      .forEach(
        (b) =>
          (b.onclick = () => {
            el('stock').selectedIndex = +b.dataset.price;
            setup();
          }),
      );
    const { w, h, cost } = dimensions(k),
      kind = k < 5 ? +(k === 1) : k < 8 ? 2 : k === 8 ? 3 : 4;
    let name = t(names[k]),
      patterns = [],
      items = [],
      tip = t(instructions[kind + 1]),
      size = '',
      q = { ...p, bed, height },
      plates = [];
    const add = (key, title, a) =>
      patterns.push({ key, title: t(title), ...a });
    if (kind < 2) {
      add('wrap', names[k], {
        w,
        h,
        lines: [rect(w, h)],
        marks: k === 1 ? [rect(w - 2 * seam, p.l, seam, seam)] : [],
      });
      size = round(w) + ' × ' + round(h) + ' mm';
      items = [
        name + '   ' + size + '   /   ' + gauges[k] + ' mm',
        k === 1 ? t('Thread') : '2 × ' + t('Removable ties'),
        t('Outer diameter') +
          ' ~ ' +
          round(c / Math.PI + 2 * gauges[k]) +
          ' mm',
      ];
    } else if (kind === 2) {
      size = 'ID ' + bore + ' × ' + p.l + ' mm';
      add('length', names[k], { w: 18, h: p.l, lines: [rect(18, p.l)] });
      items = [
        name + '   ' + size,
        t('Outer diameter') + ' ' + round(bore + 2 * gauges[k]) + ' mm',
        t('Check tube clearance') + '   ' + round(bore - c / Math.PI) + ' mm',
      ];
    } else if (kind === 3) {
      let bounds = [0, 1, 2].map((i) =>
        Math.ceil(
          Math.max(...r.parts.map((a) => a.hi[i])) -
            Math.min(...r.parts.map((a) => a.lo[i])),
        ),
      );
      size = bounds.join(' × ') + ' mm';
      items = [name + '   1 × ' + size + ' (' + t('Prototype only') + ')'];
      add('axial', 'Model sections', normalize(r.side));
      add('cross', 'Model sections', normalize(r.section));
    } else {
      size =
        round(mass) + ' g   /   ' + bed + ' × ' + bed + ' × ' + height + ' mm';
      items = r.parts.map(
        (a) =>
          '1 × ' + a.name + '   ' + (a.name === 'Jacket' ? 'TPU' : p.material),
      );
      if (/^M[34]/.test(p.mount))
        items.push(
          '4 × ' + (p.mount.startsWith('M3') ? 'M3 × 12 + M3' : 'M4 × 16 + M4'),
        );
      if (p.mount.includes('shells')) items.push('2 × ' + t('Removable ties'));
      if (p.mount === 'GripCore 2')
        items.push('1 × pin + keeper Ø ' + p.pin + ' mm');
      try {
        plates =
          k === 9
            ? r.parts.flatMap((part) => arrange(q, [part]))
            : arrange(q, r.parts);
      } catch {
        el('pattern').innerText = t('Plate too small');
        return;
      }
      add('cross', 'Model sections', normalize(r.section));
    }
    if (/^M[34]/.test(p.mount) && k >= 8) {
      let big = p.mount.startsWith('M4'),
        lines = [rect(p.d, p.l)];
      for (let x of [big ? 8 : 6.6, p.d - (big ? 8 : 6.6)])
        for (let y of [11, p.l - 11])
          lines.push(
            Array.from({ length: 64 }, (_, i) => [
              x + (big ? 2.25 : 1.75) * Math.cos((i * Math.PI) / 32),
              y + (big ? 2.25 : 1.75) * Math.sin((i * Math.PI) / 32),
            ]),
          );
      add('bolt-layout', 'Fastener centers', { w: p.d, h: p.l, lines });
    }
    let plan = { name, tip, items, size, cost, patterns, kind };
    el('pattern').innerHTML =
      '<strong>' +
      size +
      ' · USD ' +
      cost +
      '</strong><div class=stockPreview>' +
      patterns.map(svg).join('') +
      '</div>' +
      items.map((i) => '<div>' + i + '</div>').join('') +
      '<p>' +
      (k < 8 ? t(instructions[0]) + ' ' : '') +
      tip +
      '</p><small>' +
      t(instructions[6]) +
      '</small><div class=fieldActions><button class=primary id=fieldZip>' +
      t('Workshop pack') +
      ' · ZIP</button><button id=fieldPDF>PDF · A4</button><button id=cradle>' +
      t('Assembly cradle') +
      ' · STL</button>' +
      (k >= 9
        ? '<button id=applyPrinter>' + t('Apply to project') + '</button>'
        : '') +
      '</div>';
    if (k >= 9)
      el('applyPrinter').onclick = () => {
        el('close').click();
        change({ bed, height, price: prices[k] });
      };
    el('cradle').onclick = async () => {
      try {
        let diameter =
          k < 5
            ? c / Math.PI + 2 * gauges[k]
            : k < 8
              ? bore + 2 * gauges[k]
              : p.d;
        save(
          'Cradle-' + round(diameter) + 'mm.stl',
          stl([await compute({ task: 'jig', diameter })]),
        );
      } catch (e) {
        notify(e.message);
      }
    };
    el('fieldPDF').onclick = () => save('Workshop.pdf', pdf(plan, r, p));
    el('fieldZip').onclick = () => {
      let files = {
        'Workshop.pdf': pdf(plan, r, p),
        'Materials.txt': [
          name,
          size,
          ...items,
          tip,
          t(instructions[6]),
          t(instructions[7]),
        ].join('\n'),
        'Comparison.csv':
          'Material,USD,Unit,USD per unit\n' +
          names
            .map((n, i) =>
              [t(n), dimensions(i).cost, unit(i), prices[i]].join(','),
            )
            .join('\n'),
      };
      for (let a of patterns) {
        files[a.key + '.svg'] = svg(a);
        files[a.key + '.dxf'] = dxf(
          a.lines.map((poly) => poly.map(([x, y]) => [x, a.h - y])),
        );
      }
      plates.forEach((parts, i) => {
        files['Plate-' + (i + 1) + '.3mf'] = mf(
          {
            ...q,
            color: parts[0].name === r.parts[0].name ? p.color : p.insert,
          },
          parts,
        );
      });
      files['Setup.json'] = JSON.stringify(
        {
          method: names[k],
          lengthMM: p.l,
          circumferenceMM: k < 8 ? c : undefined,
          stockMM: gauges[k] || undefined,
          seamMM: k === 1 ? seam : undefined,
          tubeIDmm: kind === 2 ? bore : undefined,
          bedMM: plates.length ? bed : undefined,
          heightMM: plates.length ? height : undefined,
          unitUSD: prices[k],
        },
        null,
        2,
      );
      if (plates.length)
        files['Slicer.txt'] = [
          'Bambu Studio / 3MF',
          'Import each plate as geometry in a separate project. Confirm scale in mm, select your own machine and map each part to its filament. Check bed exclusions, clearances and supports. Slice and inspect each layer before printing. No machine settings are embedded.',
          ...r.notes,
        ].join('\n');
      save('Gripform-Workshop-' + k + '.zip', zip(files));
    };
  }
  el('stock').onchange = setup;
  el('stockFields').oninput = update;
  setup();
}
