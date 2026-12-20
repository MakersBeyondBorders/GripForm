import { studio } from './studio.js';
import { field as workshop, initLanguage } from './field.js';
import { capture } from './capture.js';
import { series, collection, describe, favorite } from './kit.js';
import {
  FolderOpen,
  Undo2,
  Redo2,
  Save,
  Settings2,
  CircleHelp,
  Download,
  Layers,
  Maximize,
  Box,
  Minus,
  Plus,
  Slice,
  Eye,
  Camera,
  Ruler,
  X,
  UserRound,
  Boxes,
  Wrench,
  Pencil,
  Hand,
  Shapes,
  Link,
  Grip,
  Printer,
} from 'lucide';
import { outline, svgPolygon } from './outlines.js';
import { cards, picture, overhang } from './assist.js';
import { base, catalog, choose, clean, picks, materials } from './model.js';
import { viewport } from './view.js';
import {
  zip,
  save,
  plate,
  arrange,
  stl,
  mf,
  report,
  bundle,
  paths,
  caution,
  checks,
} from './files.js';
import { unzipSync, strFromU8 } from 'fflate';
import { local } from './store.js';
const icons = {
  folder: FolderOpen,
  undo: Undo2,
  redo: Redo2,
  save: Save,
  settings: Settings2,
  help: CircleHelp,
  download: Download,
  layers: Layers,
  full: Maximize,
  cube: Box,
  minus: Minus,
  plus: Plus,
  cut: Slice,
  eye: Eye,
  camera: Camera,
  ruler: Ruler,
  close: X,
  user: UserRound,
  kit: Boxes,
  tools: Wrench,
};
const $ = (id) => document.getElementById(id),
  dialog = document.querySelector('dialog'),
  html = (id, v) => ($(id).innerHTML = v),
  txt = (id, v) => ($(id).textContent = v),
  click = (id, f) => ($(id).onclick = f),
  esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('"', '&quot;');
function icon(nodes) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    nodes
      .map(
        ([tag, attr]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(attr)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          '/>',
      )
      .join('') +
    '</svg>'
  );
}
document.querySelectorAll('[data-i]').forEach((b) => {
  b.insertAdjacentHTML('afterbegin', icon(icons[b.dataset.i]));
  if (b.title) b.setAttribute('aria-label', b.title);
});
let p = { ...base },
  result,
  undo = [],
  redo = [],
  idx = 0,
  advanced = false,
  units = 1,
  settings = {},
  vault = {
    projects: [],
    grips: [],
    objects: [],
    recent: [],
    stars: [],
    history: [],
  },
  timer,
  toastTimer,
  worker,
  view,
  meta,
  autosave = true;
const url = URL.createObjectURL(
  new Blob([WORKER], { type: 'text/javascript' }),
);
function compute(q, live = false) {
  return new Promise((resolve, reject) => {
    let w = new Worker(url);
    if (live) {
      worker?.terminate();
      worker = w;
    }
    w.onmessage = (e) => {
      w.terminate();
      e.data.error ? reject(Error(e.data.error)) : resolve(e.data);
    };
    w.onerror = (e) => {
      w.terminate();
      reject(Error(e.message || 'Geometry worker failed.'));
    };
    w.postMessage(q);
  });
}
function notify(v) {
  clearTimeout(toastTimer);
  txt('toast', v);
  if (dialog.open) txt('msg', v);
  toastTimer = setTimeout(() => txt('toast', ''), 3600);
}
window.onunhandledrejection = (e) => notify(e.reason.message);
function modal(title, body) {
  txt('title', title);
  html('content', '<div role=status id=msg></div>' + body);
  dialog.showModal();
  dialog.scrollTop = 0;
}
click('tour', () => {
  modal(
    'Your first grip',
    '<p>Start with a measured object. Each step can be revisited without losing changes.</p>' +
      cards('object', p.object, ['Pencil', 'Teaspoon', 'Toothbrush']) +
      '<ol><li>Measure the widest point that must slide into the grip. Enter the actual size.</li><li>Choose the shape and width. If you are unsure, print short samples first.</li><li>Check the amber reference and print a fit coupon before the full build.</li></ol>' +
      btn('begin', 'Continue current design'),
  );
  document.querySelectorAll('#content [data-pick]').forEach(
    (el) =>
      (el.onclick = () => {
        change(choose(el.dataset.v));
        dialog.close();
        go(0);
      }),
  );
  click('begin', () => {
    dialog.close();
    go(0);
  });
});
click('close', () => dialog.close());
function panel(id) {
  document.body.classList.remove('design', 'edit', 'preview', 'focus');
  document.body.classList.add(id);
  for (let k of ['design', 'preview', 'edit'])
    $(k).classList.toggle('active', k === id);
}
for (let k of ['design', 'preview', 'edit']) click(k, () => panel(k));
function persist() {
  local('vault', vault).catch(() => txt('saved', 'Storage unavailable'));
}
function change(o, history = true, redraw = true) {
  if (history) {
    undo.push(p);
    if (undo.length > 50) undo.shift();
    redo = [];
  }
  let reset = (p.l !== o.l && o.l !== undefined) || o.object !== undefined;
  if (history && !('schema' in o)) {
    o = { ...o };
    for (let k of ['d', 'l'])
      if (p['lock' + k.toUpperCase()] && o[k] != null && p[k] !== o[k]) {
        delete o[k];
        notify('Dimension locked in Grip shape.');
      }
  }
  if (o.mount && o.mount !== p.mount && opts.explode) {
    opts.explode = false;
    view?.change({ explode: false });
  }
  p = clean({ ...p, ...o });
  if (redraw) fields();
  steps();
  run(reset);
  if (autosave) {
    txt('saved', 'Saving…');
    local('draft', p)
      .then(() => txt('saved', '✓ Saved locally'))
      .catch(() => txt('saved', 'Save JSON to keep work'));
  }
}
click('undo', () => {
  if (undo.length) {
    redo.push(p);
    change(undo.pop(), false);
  }
});
click('redo', () => {
  if (redo.length) {
    undo.push(p);
    change(redo.pop(), false);
  }
});
function mode(a) {
  advanced = a;
  $('easy').classList.toggle('active', !a);
  $('adv').classList.toggle('active', a);
  fields();
  panel('edit');
}
click('easy', () => mode(false));
click('adv', () => mode(true));
const unit = () => (units === 1 ? 'mm' : 'in'),
  num = (n) => +(n / units).toFixed(units === 1 ? 3 : 4),
  dim = (n) => num(n) + ' ' + unit();
function drawing(polys, cx, cy, w, h) {
  return (
    '<svg aria-hidden="true" viewBox="' +
    [cx - w / 2, cy - h / 2, w, h].join(' ') +
    '"><path d="' +
    paths(polys) +
    '" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.3" vector-effect="non-scaling-stroke" fill-rule="evenodd"/><path d="M' +
    (cx - w / 2) +
    ' ' +
    cy +
    'h' +
    w +
    '" stroke="currentColor" stroke-width=".8" vector-effect="non-scaling-stroke" stroke-dasharray="6 4"/></svg>'
  );
}
function run(reset) {
  if (idx === 3 && $('explode'))
    $('explode').disabled =
      !view ||
      ![
        'Split shells',
        'M3 clamshell',
        'M4 clamshell',
        'GripCore 2',
        'Strap shells',
        'GripCore',
        'Flexible jacket',
      ].includes(p.mount);
  clearTimeout(timer);
  worker?.terminate();
  result = null;
  for (let id of ['download', 'mobileDownload', 'exports', 'coupon', 'png'])
    $(id).disabled = true;
  txt('status', 'Building…');
  txt('error', '');
  txt('dims', '');
  txt('stats', '');
  txt('validation', 'Checking solid…');
  $('canvas').style.visibility = 'hidden';
  let q = p;
  timer = setTimeout(async () => {
    try {
      let r = await compute(q, true);
      if (p !== q) return;
      let a = plate(p, r.parts),
        oversize = a.some(
          (x) => x.right > p.bed || x.size[1] > p.bed || x.size[2] > p.height,
        );
      let danger = overhang(a);
      if (danger > 2)
        r.notes.push(
          'Support review · ' +
            danger.toFixed(1) +
            ' mm² projected steep downward faces. Inspect in slicer.',
        );
      let body = r.parts[0];
      txt(
        'dims',
        body.name +
          '   ' +
          body.hi.map((x, i) => num(x - body.lo[i])).join(' × ') +
          ' ' +
          unit(),
      );
      if (oversize)
        r.notes.push(
          'Plate exceeds printer bounds. Rearrange or resize before slicing.',
        );
      let mass = a.reduce(
        (m, x) =>
          m +
          ((x.name === 'Jacket' ? 1.21 : p.density) *
            Math.min(
              x.volume,
              x.area * 1.2 +
                (Math.max(0, x.volume - x.area * 1.2) * p.fill) / 100,
            )) /
            1000,
        0,
      );
      let summary =
        a.length +
        ' part' +
        (a.length > 1 ? 's' : '') +
        '   ·   ~' +
        mass.toFixed(1) +
        ' g   ·   $' +
        ((mass * p.price) / 1000).toFixed(2) +
        '   ·   ~' +
        Math.ceil((mass * 1000) / p.density / p.rate / 60) +
        ' min';
      meta = {
        id: crypto.randomUUID?.() || Date.now(),
        created: new Date().toISOString(),
        version: '2.0.0-rc.1',
        design: p,
        geometry: 'Manifold kernel and wall envelope passed',
        advisories: r.notes,
        estimate: summary,
        physical: 'Unverified',
        license: 'MIT',
      };
      txt('stats', summary);
      txt('status', '✓ Solid checked   ·   ' + dim(p.l));
      $('validation').classList.toggle('warning', oversize);
      html(
        'validation',
        (oversize ? '<b>Warning · Plate too large</b><br>' : '') +
          '<b>✓ Closed solid' +
          (a.length > 1 ? 's' : '') +
          ' · Bore envelope checked</b><small>' +
          summary +
          '</small>' +
          (r.notes.length
            ? '<details><summary>' +
              r.notes.length +
              ' build notes</summary>' +
              r.notes.join('<br>') +
              '</details>'
            : '') +
          '<small>Verify fit with a coupon before use.</small>',
      );
      let size = Math.max(
        p.d * 1.28 + 6,
        ...r.parts.flatMap((a) =>
          [a.hi[0], a.hi[1], a.lo[0], a.lo[1]].map(
            (n) => 2.1 * Math.abs(n) + 2,
          ),
        ),
      );
      html(
        'sections',
        '<div><div class=eyebrow>MIDSECTION</div>' +
          drawing(r.section, 0, 0, size, size) +
          '<small>' +
          dim(p.d) +
          ' nominal</small></div><div><div class=eyebrow>LONGITUDINAL</div>' +
          drawing(r.side, p.l / 2, 0, p.l + 10, size) +
          '<small>' +
          dim(p.l) +
          ' · ' +
          (p.blind ? 'Blind' : 'Through') +
          ' · ' +
          (['T-handle', 'L-handle'].includes(p.shape) ? 90 : p.angle) +
          '° / ' +
          p.side +
          '°</small></div>',
      );
      result = r;
      if (view) view.show(p, r, reset);
      else
        html(
          'canvas',
          drawing(r.side, p.l / 2, 0, p.l + 10, size) +
            'WebGL unavailable • axial section',
        );
      for (let id of ['download', 'mobileDownload', 'exports', 'coupon', 'png'])
        $(id).disabled = !view && id === 'png';
    } catch (e) {
      if (p !== q) return;
      txt('status', 'Check design');
      txt('error', e.message);
      txt('sections', '');
      html(
        'validation',
        '<b>Error</b> · ' +
          esc(e.message) +
          '<button class=wide id=repair>Find a wider fit</button><button class=wide id=fix>Review reset to template</button>',
      );
      click('repair', async () => {
        let before = p;
        if (p.lockD) return notify('Unlock width in Grip shape first.');
        for (let d = Math.ceil(p.d + 2); d <= 120; d += 4) {
          if (p !== before) return;
          txt('repair', 'Checking ' + dim(d) + '…');
          try {
            await compute({ ...before, d });
          } catch {
            continue;
          }
          if (p !== before) return;
          txt('repair', 'Review ' + dim(d));
          if (
            confirm(
              'Increase width from ' +
                dim(p.d) +
                ' to ' +
                dim(d) +
                '? Other settings stay unchanged. Undo is available.',
            )
          )
            change({ d });
          return;
        }
        if (p === before) txt('repair', 'Width alone cannot resolve this');
      });
      click('fix', () => {
        let a = choose(p.object);
        if (
          confirm(
            'Restore ' +
              a.shape +
              ', ' +
              a.d +
              ' × ' +
              a.l +
              ' mm and default object measurements? Undo is available.',
          )
        )
          change(a);
      });
    }
    $('canvas').style.visibility = result ? 'visible' : 'hidden';
  }, 75);
}
const labels = [
  'Object',
  'How you hold it',
  'Grip shape',
  'Attachment',
  'Surface',
  'Manufacturing',
];
function steps() {
  txt('name', p.object + ' · ' + p.shape);
  $('undo').disabled = !undo.length;
  $('redo').disabled = !redo.length;
  html(
    'steps',
    labels
      .map(
        (s, i) =>
          '<button id="step' +
          i +
          '" class="' +
          (idx === i ? 'active' : '') +
          '">' +
          icon([Pencil, Hand, Shapes, Link, Grip, Printer][i]) +
          '<span><small>' +
          s +
          '</small><b>' +
          [
            p.object,
            p.hand === 'Either' ? 'Either hand' : p.hand,
            p.shape,
            p.mount,
            p.texture,
            p.material,
          ][i] +
          '</b></span></button>',
      )
      .join(''),
  );
  labels.forEach((s, i) => click('step' + i, () => go(i)));
}
function go(i) {
  idx = i;
  steps();
  fields();
  panel('edit');
  $('properties').scrollTop = 0;
}
const field = (k, label, suffix = unit(), type = 'number') =>
  '<label>' +
  label +
  (suffix ? ' · ' + suffix : '') +
  '<input data-k="' +
  k +
  '" type=' +
  type +
  ' step=any value="' +
  (suffix === unit() ? num(p[k]) : p[k]) +
  '" data-factor="' +
  (suffix === unit() ? units : 1) +
  '"></label>';
function select(k, label, options = picks[k], val = p[k]) {
  return (
    '<label>' +
    label +
    '<select id="' +
    k +
    '" ' +
    (k in p ? 'data-k="' + k + '"' : '') +
    '>' +
    options
      .map(
        (s) =>
          '<option ' +
          (val === s ? 'selected' : '') +
          '>' +
          esc(s) +
          '</option>',
      )
      .join('') +
    '</select></label>'
  );
}
const grid = (s) => '<div class=grid>' + s + '</div>',
  btn = (id, label, cls = 'wide') =>
    '<button class="' + cls + '" id=' + id + '>' + label + '</button>',
  check = (id, label, on = false) =>
    '<label><input type=checkbox id="' +
    id +
    '" ' +
    (on ? 'checked' : '') +
    '>' +
    label +
    '</label>';
const guide = () =>
  '<svg class=measure viewBox="0 0 260 100" role=img aria-label="Measure across opposite sides and perpendicular thickness"><g fill="currentColor" fill-opacity=".15" stroke="currentColor" stroke-width="1.6"><path d="M28 42L161 23L211 38L78 59Z M78 59v19L211 57V38 M28 42v18L78 78V59"/><path d="M16 49L65 86M16 43V55M65 79V92M223 38V57M217 38H229M217 57H229"/></g><g font-size="12" fill="currentColor"><text x="13" y="89">W</text><text x="232" y="52">H</text><text x="81" y="18">Insertion →</text></g></svg>';
function fields() {
  let f = field,
    A = advanced,
    s = '',
    next = idx === 5 ? 'Inspect model' : 'Next · ' + labels[idx + 1];
  if (idx === 0)
    s =
      btn('browse', p.object + '   ▾   Browse objects') +
      guide() +
      '<small>Measure the widest part that must pass through. Check both ends. Hex size is across flats.</small>' +
      select('section', 'Object profile') +
      grid(
        f('w', ['Round'].includes(p.section) ? 'Diameter' : 'Width') +
          (['Oval', 'Rectangle', 'Flat', 'Triangle', 'D', 'Outline'].includes(
            p.section,
          )
            ? f('h', 'Thickness')
            : ''),
      ) +
      (p.section === 'Outline'
        ? btn('trace', 'Edit points or import SVG')
        : '') +
      f('clearance', 'Clearance per side') +
      (A
        ? grid(
            f('uncertainty', 'Uncertainty') +
              f('spin', 'Rotation', '°') +
              f('angle', 'Tilt X', '°') +
              f('side', 'Tilt Y', '°') +
              f('x', 'Offset X') +
              f('y', 'Offset Y') +
              f('end', 'Exit scale', '%'),
          ) +
          check('stations', 'Intermediate section', p.stations) +
          (p.stations
            ? grid(
                f('stationAt', 'Position', '%') +
                  f('waist', 'Section scale', '%'),
              )
            : '') +
          check('blind', 'Blind socket', p.blind) +
          (p.blind ? f('depth', 'Depth') : '')
        : '') +
      btn('measure', 'Photo measurement') +
      (p.photoFit
        ? '<small>Photo-derived fit · Print a coupon and check the actual object. Measurement allowance ' +
          dim(p.uncertainty) +
          '.</small>'
        : '');
  if (idx === 1)
    s =
      select('hand', 'Preferred hand') +
      '<p>Try a starting shape, then adjust it for comfort. The anatomical shape mirrors with handedness.</p>' +
      select('pref', 'I prefer…', [
        'More to hold',
        'Less to hold',
        'Palm support',
        'Help with rotation',
        'A soft surface',
        'A smooth surface',
        'A lighter grip',
        'An angled object',
        'Finger spacing',
        'A thumb-side swell',
        'Less finger closure',
        'Less pinching',
        'Whole-palm contact',
        'Spread pressure',
      ]) +
      btn('apply', 'Apply suggestion') +
      btn('wizard', 'Measure my hand') +
      btn('discover', 'Compare physical samples');
  if (idx === 2)
    s =
      select('shape', 'Family') +
      grid(f('d', 'Nominal width') + f('l', 'Length')) +
      (['Oval', 'Rounded rectangle'].includes(p.shape)
        ? f('ratio', 'Height / width', '%')
        : '') +
      ([
        'Saddle',
        'Palm support',
        'Barrel',
        'Hourglass',
        'Taper',
        'Reverse taper',
        'Palm swell',
        'Egg',
        'Pear',
        'Mushroom',
      ].includes(p.shape)
        ? f('swell', 'Shaping radius')
        : '') +
      (['Loop', 'D-handle'].includes(p.shape)
        ? grid(f('reach', 'Loop reach') + f('bridge', 'Bar thickness'))
        : '') +
      (A
        ? grid(
            check('lockD', 'Lock width', p.lockD) +
              check('lockL', 'Lock length', p.lockL),
          )
        : '') +
      (p.shape === 'Custom loft'
        ? grid(
            f('front', 'Start', '%') +
              f('mid', 'Middle', '%') +
              f('rear', 'End', '%'),
          )
        : '') +
      (A
        ? grid(
            f('rotation', 'Rotation', '°') +
              f('twist', 'Twist', '°') +
              f('flange', 'End flare') +
              f('wall', 'Min. wall'),
          )
        : '') +
      '<small>Width is the base profile before texture and sculpting. See the drawing for finished bounds.</small>';
  if (idx === 3)
    s =
      select('mount', 'Connection') +
      '<p>' +
      [
        'Slide over a free end. Check for slipping.',
        'Open seam for flex trials. Check for sharp edges.',
        'Use two removable external straps.',
        'Experimental. Four M3 × 12 screws and thin nuts. Smooth cylinder required.',
        'One hex socket, replaceable inserts. Hold the outer settings and length constant.',
        'Print the jacket in TPU and the inner part separately in a rigid material.',
        'Two 4 mm grooves for external traction bands. Use a cylinder.',
        'Keyed socket with rear pin and removable keeper. Experimental. The pin is purchased separately. Incompatible with GripCore 1.',
        'Split body with recessed channels for two fabric straps.',
        'Experimental. Four M4 × 16 screws and nuts. Verify seating before installation.',
      ][picks.mount.indexOf(p.mount)] +
      '</p>' +
      (['GripCore', 'GripCore 2', 'Flexible jacket'].includes(p.mount)
        ? f('fit', 'Interface offset') +
          f('insert', 'Second color', '', 'color')
        : '') +
      (p.mount === 'Slit' ? f('gap', 'Slit width') : '') +
      (p.mount === 'GripCore 2'
        ? grid(
            f('pin', 'Pin 2 or 3', 'mm fixed') + f('code', 'ID dots', 'count'),
          ) + btn('bank', 'Make a cartridge set')
        : '') +
      (p.mount === 'Strap shells' ? f('strap', 'Strap width') : '') +
      btn('explode', 'Toggle exploded view');
  if (idx === 4)
    s =
      select('texture', 'Texture') +
      (p.texture !== 'Smooth'
        ? f('relief', 'Relief') +
          (p.texture === 'Finger grooves' ? '' : f('pitch', 'Pattern pitch'))
        : '') +
      f('color', 'Outer color', '', 'color') +
      '<p>Patterns change the printed surface. Check edges, pressure points and cleaning access.</p>';
  if (idx === 5)
    s =
      select('material', 'Main filament') +
      select('orientation', 'Print orientation') +
      grid(f('fill', 'Infill', '%') + f('price', 'Cost', 'USD/kg')) +
      (A
        ? grid(
            f('density', 'Density', 'g/cm³') +
              f('rate', 'Flow', 'mm³/s') +
              f('bed', 'Square bed') +
              f('height', 'Build height'),
          )
        : '') +
      '<p>Estimates use a 1.2 mm shell approximation. Check supports, time and material in your slicer.</p>' +
      btn('test', 'Field test checklist');
  if (idx === 2 && ['T-handle', 'L-handle'].includes(p.shape))
    s +=
      '<p class=note>90° transverse hole. The shaft enters from the side. Width runs along the grip axis at zero rotation.</p>';
  if (idx === 2)
    s +=
      '<details ' +
      (A ? 'open' : '') +
      '><summary>Thumb, palm and finger contact</summary>' +
      grid(
        f('thumb', 'Thumb rest') +
          f('thumbAt', 'Position', '%') +
          f('thumbArc', 'Side angle', '°') +
          f('reliefZone', 'Palm relief') +
          f('grooveCount', 'Grooves', 'count') +
          f('grooveAt', 'First center') +
          f('spacing', 'Spacing') +
          f('grooveDepth', 'Depth') +
          f('grooveWidth', 'Half width') +
          f('distal', 'Extra end flare') +
          (p.shape === 'Palm swell' ? f('palmAt', 'Swell center', '%') : ''),
      ) +
      '</details>';
  if (!A && idx === 2)
    s =
      cards('shape', p.shape, [
        'Cylinder',
        'Barrel',
        'Oval',
        'Rounded triangle',
        'Palm swell',
        'Anatomical',
      ]) + s;
  if (!A && idx === 3)
    s =
      cards('mount', p.mount, [
        'Slip-on',
        'Split shells',
        'GripCore',
        'Slit',
        'Flexible jacket',
        'M3 clamshell',
      ]) + s;
  html(
    'fields',
    '<div class=eyebrow>0' +
      (idx + 1) +
      ' / 06</div><div class=progress><div style="width:' +
      ((idx + 1) * 100) / 6 +
      '%"></div></div><h2>' +
      [
        'Measure object',
        'Choose a hold',
        'Size your grip',
        'Attach object',
        'Choose a finish',
        'Plan the print',
      ][idx] +
      '</h2>' +
      s +
      btn('next', next + ' →', 'wide primary'),
  );
  click('next', () => {
    if (idx === 5) {
      panel('preview');
      $('views').focus();
    } else {
      go(idx + 1);
      $('fields')
        .querySelector('button,select,input')
        ?.focus({ preventScroll: true });
    }
  });
  document.querySelectorAll('#fields [data-k]').forEach(
    (el) =>
      (el.onchange = () => {
        let k = el.dataset.k,
          v =
            el.type === 'number'
              ? el.valueAsNumber * Number(el.dataset.factor)
              : el.value;
        if (!Number.isFinite(v) && el.type === 'number') {
          el.value = num(p[k]);
          notify('Enter a number');
          return;
        }
        let o = { [k]: v };
        if (k === 'material') o.density = materials[v];
        if (k === 'mount' && v.endsWith('clamshell'))
          Object.assign(o, {
            shape: 'Cylinder',
            texture: 'Smooth',
            d: Math.max(v === 'M4 clamshell' ? 46 : 40, p.d),
            flange: 0,
            grooveCount: 0,
            thumb: 0,
            distal: 0,
            reliefZone: 0,
          });
        if (k === 'mount' && ['Strap shells', 'Band channels'].includes(v))
          o.shape = 'Cylinder';
        if (k === 'mount' && v.startsWith('GripCore'))
          Object.assign(o, {
            d: Math.max(v === 'GripCore 2' ? 46 : 36, p.d),
            stations: false,
            angle: 0,
            side: 0,
            end: 100,
          });
        change(o, true, el.tagName === 'SELECT');
      }),
  );
  document.querySelectorAll('#fields [data-pick]').forEach(
    (el) =>
      (el.onclick = () => {
        let target = $(el.dataset.pick);
        target.value = el.dataset.v;
        target.onchange();
        $(el.dataset.pick).focus({ preventScroll: true });
      }),
  );
  for (let k of ['stations', 'lockD', 'lockL'])
    if ($(k)) $(k).onchange = () => change({ [k]: $(k).checked });
  if (idx === 2)
    for (let k of ['d', 'l']) {
      let el = document.querySelector('[data-k="' + k + '"]');
      if (el) el.disabled = p['lock' + k.toUpperCase()];
    }
  if ($('trace')) click('trace', editOutline);
  if (idx === 0) {
    click('browse', browse);
    click('measure', measure);
    if (A) $('blind').onchange = () => change({ blind: $('blind').checked });
  }
  if (idx === 1) {
    click('apply', () => {
      change(
        [
          { d: p.d + 6 },
          { d: p.d - 4 },
          { shape: 'Palm swell' },
          { shape: 'Rounded triangle' },
          { mount: 'Flexible jacket' },
          { texture: 'Smooth' },
          { fill: 12 },
          { angle: 4 },
          { texture: 'Finger grooves', relief: 1 },
          { shape: 'Anatomical', thumb: 3 },
          { shape: 'Oval', d: p.d + 5 },
          { shape: 'Barrel', d: p.d + 4 },
          { shape: 'Palm swell', swell: 4 },
          { shape: 'Oval', texture: 'Smooth', reliefZone: 1 },
        ][$('pref').selectedIndex],
      );
      go(2);
    });
    click('wizard', wizard);
    click('discover', discovery);
  }
  if ($('bank')) click('bank', bank);
  if (idx === 3) {
    $('explode').disabled =
      !view ||
      ![
        'Split shells',
        'M3 clamshell',
        'M4 clamshell',
        'GripCore 2',
        'Strap shells',
        'GripCore',
        'Flexible jacket',
      ].includes(p.mount);
    click('explode', () => {
      toggle('explode');
      panel('preview');
    });
  }
  if (idx === 5) click('test', testing);
}
function editOutline() {
  modal(
    'Custom cross section',
    '<p>Use X,Y points around one boundary. Width and thickness set the finished size. Import one polygon or a closed SVG path with absolute M and L commands.</p><input type=file id=svgFile aria-label="SVG file" accept=".svg"><label>Outline points<textarea rows=5 id=points></textarea></label><div id=outlinePreview></div>' +
      btn('commit', 'Apply outline'),
  );
  $('points').value = p.outline;
  function redraw() {
    try {
      let poly = outline($('points').value, p.w, p.h);
      html('outlinePreview', drawing([poly], 0, 0, p.w * 1.2, p.h * 1.2));
      $('commit').disabled = false;
    } catch (e) {
      txt('outlinePreview', e.message);
      $('commit').disabled = true;
    }
  }
  $('points').oninput = redraw;
  redraw();
  $('svgFile').onchange = async () => {
    let file = $('svgFile').files[0];
    if (!file) return;
    try {
      if (file.size > 100000) throw Error('Choose a file under 100 KB.');
      $('points').value = svgPolygon(await file.text());
      redraw();
    } catch (e) {
      notify(e.message);
    }
  };
  click('commit', () => {
    change({ outline: $('points').value });
    dialog.close();
  });
}
function browse() {
  modal(
    'Choose an object',
    '<input id=search aria-label="Search objects" placeholder="Search objects and synonyms">' +
      select('group', 'Collection', [
        'All',
        'Popular',
        'Recent',
        'Favorites',
        ...new Set(Object.values(catalog).map((a) => a.group)),
      ]) +
      check(
        'keep',
        'Keep current grip and attachment',
        p.mount.startsWith('GripCore'),
      ) +
      '<p class=hint>Example sizes only. Review home, garden and workshop fits with an engineer. Use unloaded objects only.</p><div id=list></div>',
  );
  function list() {
    let g = $('group').value,
      items = (
        {
          Popular: [
            'Pencil',
            'Teaspoon',
            'Toothbrush',
            'Ballpoint pen',
            'Paintbrush',
            'Crochet hook',
          ],
          Recent: vault.recent,
          Favorites: vault.stars,
        }[g] ||
        Object.keys(catalog).filter(
          (k) => g === 'All' || catalog[k].group === g,
        )
      ).filter((k) =>
        (k + ' ' + catalog[k].alias)
          .toLowerCase()
          .includes($('search').value.toLowerCase()),
      );
    html(
      'list',
      items
        .map(
          (k, i) =>
            '<div class=row>' +
            btn(
              'obj' + i,
              picture(
                ['Pencil', 'Teaspoon', 'Toothbrush'].includes(k)
                  ? k
                  : catalog[k].section,
              ) +
                k +
                '<small>' +
                dim(catalog[k].w) +
                '</small>',
              'grow',
            ) +
            btn('star' + i, vault.stars.includes(k) ? '★' : '☆', '') +
            '</div>',
        )
        .join('') || 'No matches in this collection.',
    );
    items.forEach((k, i) => {
      $('star' + i).setAttribute('aria-label', 'Toggle favorite ' + k);
      click('star' + i, () => {
        vault.stars = vault.stars.includes(k)
          ? vault.stars.filter((v) => v !== k)
          : [k, ...vault.stars];
        persist();
        list();
      });
      click('obj' + i, () => {
        vault.recent = [k, ...vault.recent.filter((v) => v !== k)].slice(0, 10);
        persist();
        let { w, h, section } = catalog[k];
        change(
          $('keep').checked
            ? { object: k, w, h, section, photoFit: false }
            : choose(k),
        );
        dialog.close();
        go(0);
      });
    });
  }
  $('search').oninput = list;
  $('group').onchange = list;
  list();
}
function wizard() {
  const keys = [
    'Palm width',
    'Palm length',
    'Hand length',
    'Thumb length',
    'Index length',
    'Middle length',
    'Ring length',
    'Little finger length',
    'Preferred finger spacing',
    'Thumb center from entry',
    'Comfortable circumference',
    'Preferred handle length',
    'Wrist preference (degrees)',
  ];
  let recent = vault.hands || [];
  modal(
    'Measure your hand',
    handGuide +
      '<p>Measure gently in mm. Use a comfortable object to measure circumference. Entries are optional. Raw measurements stay in this browser when saved.</p>' +
      select('reuse', 'Recall a hand', [
        'New worksheet',
        ...recent.map((a, i) => 'No. ' + (i + 1) + ' · ' + a.name),
      ]) +
      grid(
        keys
          .map(
            (k, i) =>
              '<label>' +
              k +
              '<input id="hm' +
              i +
              '" type=number step=any></label>',
          )
          .join(''),
      ) +
      '<label>Local alias<input maxlength=35 id=alias></label>' +
      check('saveHand', 'Keep local worksheet') +
      check('contact', 'Add finger channels and thumb support') +
      btn('use', 'Review starting grip') +
      btn('eraseHand', 'Delete selected worksheet'),
  );
  function populate() {
    let a = recent[$('reuse').selectedIndex - 1];
    keys.forEach(
      (k, i) =>
        ($('hm' + i).value =
          a?.v[i] ??
          {
            8: p.spacing,
            9: Math.round((p.l * p.thumbAt) / 100),
            10: (p.d * Math.PI).toFixed(2),
            11: p.l,
          }[i] ??
          ''),
    );
    $('alias').value = a?.name || '';
    $('eraseHand').disabled = !a;
  }
  $('reuse').onchange = populate;
  populate();
  click('eraseHand', () => {
    if (confirm('Remove this local worksheet?')) {
      recent.splice($('reuse').selectedIndex - 1, 1);
      persist();
      wizard();
    }
  });
  click('use', () => {
    let v = keys.map((k, i) =>
      $('hm' + i).value === '' ? null : +$('hm' + i).value,
    );
    if (
      v.some(
        (n, i) =>
          n != null && (i === 12 ? Math.abs(n) > 180 : n <= 0 || n > 500),
      )
    )
      return notify('Check measurements and wrist angle.');
    let l = v[11] || v[0] || p.l,
      d = v[10] ? +(v[10] / Math.PI).toFixed(1) : p.d,
      spacing = v[8] || p.spacing;
    let q = { l, d };
    if ($('contact').checked)
      Object.assign(q, {
        thumb: 3,
        thumbAt: Math.max(5, Math.min(95, (100 * (v[9] || l * 0.62)) / l)),
        spacing,
        grooveAt: spacing / 2,
        grooveCount: Math.min(4, Math.floor(l / spacing)),
      });
    if (
      !confirm(
        'Apply ' +
          dim(d) +
          ' width × ' +
          dim(l) +
          ' length' +
          (q.thumb
            ? ' with ' + q.grooveCount + ' channels and thumb support'
            : '') +
          '? Other hand dimensions are notes only.',
      )
    )
      return;
    if ($('saveHand').checked) {
      recent.unshift({ v, name: $('alias').value || 'Anonymous' });
      vault.hands = recent;
      persist();
    }
    change(q);
    dialog.close();
    go(2);
  });
}
const handGuide =
  '<svg class=measure style="height:160px" viewBox="0 0 300 160" role="img" aria-label="Measure across the palm, from wrist to finger base, then to middle fingertip"><g stroke="currentColor" fill="none" stroke-width="2"><path d="M93 149L80 125 51 85Q42 67 61 76L82 94 75 36Q78 17 90 32L99 70 99 16Q106 3 114 16L116 70 122 24Q129 10 137 27L134 75 146 47Q158 38 159 53L150 113 140 149"/><path stroke-dasharray="4 2" d="M79 101H151 M168 77V148 M185 12V148 M161 77H175M178 12H192M160 148H193"/></g><g fill="currentColor" font-size="11"><text x="87" y="116">Palm width</text><text x="195" y="25">Hand length</text><text x="195" y="84">Palm length</text></g></svg>';
function measure() {
  capture({
    modal,
    compute,
    project: p,
    sections: picks.section,
    apply: (q) => {
      change(q);
      go(0);
    },
  });
}
let opts = { reference: true, cut: 100, lighting: 2.6 };
function toggle(k) {
  opts[k] = !opts[k];
  view?.change({ [k]: opts[k] });
  if ($(k)) $(k).classList.toggle('active', opts[k]);
}
click('home', () => view?.fit());
click('full', () => document.body.classList.toggle('focus'));
click('minus', () => view?.zoom(0.8));
click('plus', () => view?.zoom(1.25));
click('glass', () => toggle('glass'));
click('cut', () => {
  opts.cut = opts.cut === 100 ? 50 : 100;
  view?.change({ cut: opts.cut });
  $('cut').classList.toggle('active', opts.cut !== 100);
});
click('png', () =>
  save(
    'Gripform.png',
    Uint8Array.from(atob(view.png().split(',')[1]), (c) => c.charCodeAt(0)),
  ),
);
click('views', () => {
  let choices = ['Iso', 'Front', 'Rear', 'Top', 'Bottom', 'Left', 'Right'],
    bool = {
      handModel: 'Illustrative grasp · assembled only',
      reference: 'Reference shaft',
      glass: 'Transparent',
      wire: 'Wireframe',
      explode: 'Explode parts',
      perspective: 'Perspective',
      hide0: 'Hide first part',
      hide1: 'Hide second part',
    };
  modal(
    'Model view',
    '<p>Drag to orbit, right-drag to pan, pinch or scroll to zoom. The amber shaft represents the measured profile.</p>' +
      grid(choices.map((k) => btn(k, k)).join('')) +
      grid(
        Object.entries(bool)
          .map(([k, v]) => check('opt' + k, v, opts[k]))
          .join(''),
      ) +
      '<label>Section position (%)<input id=slice type=number min=0 max=100 value="' +
      opts.cut +
      '"></label><label>Lighting (0–8)<input type=number id=light min=0 max=8 step=.1 value="' +
      opts.lighting +
      '"></label>',
  );
  choices.forEach((k) =>
    click(k, () => {
      view?.fit(k);
      dialog.close();
    }),
  );
  for (let k in bool) $('opt' + k).onchange = () => toggle(k);
  for (let [id, k] of [
    ['slice', 'cut'],
    ['light', 'lighting'],
  ])
    $(id).onchange = () => {
      if ($(id).checkValidity()) {
        opts[k] = +$(id).value;
        view?.change({ [k]: opts[k] });
      }
    };
});
function theme() {
  document.body.classList.toggle('dark', settings.theme === 'Dark');
  document.body.classList.toggle('high', settings.theme === 'High contrast');
  document.body.classList.toggle('large', !!settings.large);
  document.documentElement.style.fontSize = (settings.size || 100) + '%';
  units = settings.units === 'Inches' ? 25.4 : 1;
}
click('settings', () => {
  modal(
    'Display and units',
    select(
      'theme',
      'Appearance',
      ['Light', 'Dark', 'High contrast'],
      settings.theme,
    ) +
      select('units', 'Dimensions', ['Millimeters', 'Inches'], settings.units) +
      select(
        'size',
        'Text size (%)',
        ['100', '110', '125', '150'],
        String(settings.size),
      ) +
      check('large', 'Large controls', settings.large) +
      '<p>No automatic animation. Project files always use millimeters.</p>' +
      btn('display', 'Apply'),
  );
  click('display', () => {
    settings = {
      theme: $('theme').value,
      units: $('units').value,
      size: $('size').value,
      large: $('large').checked,
    };
    local('settings', settings);
    theme();
    fields();
    run();
    dialog.close();
  });
});
const objkeys = [
  'photoFit',
  'outline',
  'stations',
  'waist',
  'stationAt',
  'object',
  'section',
  'w',
  'h',
  'x',
  'y',
  'angle',
  'side',
  'spin',
  'end',
  'blind',
  'depth',
  'uncertainty',
  'clearance',
];
function manage(profiles = false) {
  let keys = profiles ? ['grips', 'objects'] : ['projects', 'history'];
  modal(
    profiles ? 'Personal & object profiles' : 'Projects on this device',
    (profiles
      ? 'Grip profiles keep the outside, surface and manufacturing settings.'
      : '<p>Save a named snapshot or open a project JSON or complete ZIP. Undo restores the prior design.</p>' +
        btn(
          'makerspace',
          'Makerspace · Projects and revisions',
          'wide primary',
        ) +
        grid(btn('new', 'New custom') + btn('json', 'Save JSON')) +
        '<label>Open file<input id=open type=file accept=".json,.zip"></label>') +
      '<label>Local name<input id=nickname placeholder="Anonymous label" maxlength=48></label>' +
      grid(
        keys
          .filter((k) => k !== 'history')
          .map((k) => btn('save' + k, 'Save ' + k.slice(0, -1)))
          .join(''),
      ) +
      '<div id=records></div>',
  );
  function records() {
    html(
      'records',
      keys
        .map(
          (k) =>
            '<h3>' +
            {
              projects: 'Snapshots',
              history: 'Previous sessions',
              grips: 'Grip profiles',
              objects: 'Object profiles',
            }[k] +
            '</h3>' +
            vault[k]
              .map(
                ({ name }, i) =>
                  '<div class=row>' +
                  btn(k + i, esc(name), 'grow') +
                  btn('del' + k + i, 'Delete', '') +
                  '</div>',
              )
              .join(''),
        )
        .join(''),
    );
    keys.forEach((k) =>
      vault[k].forEach(({ data }, i) => {
        click(k + i, () => {
          change(data);
          dialog.close();
        });
        click('del' + k + i, () => {
          if (confirm('Delete this local snapshot?')) {
            vault[k].splice(i, 1);
            persist();
            records();
          }
        });
      }),
    );
  }
  records();
  for (let k of keys.filter((k) => k !== 'history'))
    click('save' + k, () => {
      let data = Object.fromEntries(
        Object.entries(p).filter(
          ([key]) =>
            k === 'projects' || objkeys.includes(key) === (k === 'objects'),
        ),
      );
      vault[k].unshift({
        name:
          $('nickname').value || p.object + ' · ' + p.shape + ' ' + dim(p.d),
        data,
      });
      persist();
      records();
      notify('Snapshot added');
    });
  if (!profiles) {
    click('makerspace', () =>
      studio({ p, modal, change, compute, esc, notify, coupon }),
    );
    click('json', () => save('project.json', JSON.stringify(p, null, 2)));
    click('new', () => {
      change(choose('Custom object'));
      dialog.close();
      go(0);
    });
    $('open').onchange = async () => {
      let file = $('open').files[0];
      if (!file) return;
      try {
        if (file.size > 50000000) throw Error('File too large');
        let raw = file.name.toLowerCase().endsWith('.zip')
          ? strFromU8(
              unzipSync(new Uint8Array(await file.arrayBuffer()), {
                filter: (f) =>
                  f.name === 'project.json' && f.originalSize < 100000,
              })['project.json'],
            )
          : await file.text();
        const input = JSON.parse(raw);
        if (!input.object || !input.mount || input.objects)
          throw Error('Wrong app');
        change(clean(input));
        dialog.close();
      } catch (e) {
        notify('Could not open a Gripform project. Current design kept.');
      }
    };
  }
}
click('projects', () => manage());
click('profiles', () => manage(true));
click('save', () => {
  manage();
  $('nickname').focus();
});
function testing() {
  modal(
    'Unloaded trial checklist',
    '<p>' +
      caution +
      '</p>' +
      checks.map((s, i) => check('t' + i, s)).join('') +
      '<label>Changes and observations<textarea id=notes></textarea></label>' +
      btn('record', 'Download separate test record'),
  );
  click('record', () =>
    save(
      'trial.json',
      JSON.stringify(
        {
          project: p,
          observations: $('notes').value,
          checked: checks.filter((s, i) => $('t' + i).checked),
        },
        null,
        2,
      ),
    ),
  );
}
click('help', () => {
  modal(
    'Gripform · v2.0.0-rc.1',
    '<p>Make the world easier to hold.</p><ol><li>Choose a template and replace its sample sizes.</li><li>Choose a hold, shape and attachment. Advanced exposes angles, walls and printing details.</li><li>Inspect the model and notes. Print a short coupon before making a full grip.</li><li>Download the complete ZIP. Use guide.pdf and assembly.txt alongside your slicer.</li></ol><p>' +
      caution +
      '</p><p>Designs stay in this browser. Export a backup before clearing site data. Install from your browser menu over HTTPS or keep the standalone file.</p>' +
      btn('trial', 'Field evaluation') +
      btn('guide', 'Print drawing & worksheet') +
      '<a href="https://makersbeyondborders.org" target=_blank rel=noopener>Makers Beyond Borders ↗</a>',
  );
  click('trial', testing);
  $('guide').disabled = !result;
  click('guide', () => save('Guide.pdf', report(p, result)));
});
initLanguage();
click('local', () =>
  workshop({ p, r: result, modal, compute, notify, change }),
);
function short(p) {
  return {
    ...p,
    stations: false,
    sample: 0,
    grooveCount: 0,
    thumb: 0,
    distal: 0,
    reliefZone: 0,
    l: 12,
    depth: 10,
    blind: false,
    end: 100,
    shape: 'Cylinder',
    texture: 'Smooth',
    flange: 0,
    twist: 0,
    mount: p.mount.startsWith('GripCore') ? p.mount : 'Slip-on',
    d: Math.min(
      p.d,
      Math.max(
        p.mount === 'GripCore 2' ? 41 : p.mount === 'GripCore' ? 29 : 12,
        Math.hypot(p.w, p.h) + 2 * p.wall + 5 + 2 * Math.hypot(p.x, p.y),
      ),
    ),
  };
}
async function coupon(q) {
  let sample = short(q),
    r = await compute(sample);
  return stl(plate(sample, r.parts));
}
click('coupon', async () => {
  try {
    save('Fit-coupon.stl', await coupon(p));
  } catch (e) {
    notify(e.message);
  }
});
function discovery() {
  modal(
    'Grip Discovery Kit',
    '<p>Compare three sizes and three shapes using the same object. Raised numbers and dots are added where the end face has room. Keep samples in filename order. Use the worksheet to record comfort and control.</p>' +
      grid(
        '<label>Smallest (mm)<input id=start type=number value="' +
          Math.max(Math.ceil(Math.hypot(p.w, p.h) + 12), p.d - 4) +
          '"></label><label>Step (mm)<input id=inc type=number value=4></label>',
      ) +
      check('long', 'Full length samples') +
      select('series', 'Compare', series) +
      '<p class=hint>Eight collections · 67 trials. Choose a series and download its plate files. Dots below the number use binary weights 1, 2, 4 and 8 from left to right.</p>' +
      '<div id=samples></div>' +
      btn('generate', 'Download kit ZIP', 'wide primary') +
      btn('sheet', 'Evaluation worksheet'),
  );
  let samples = [];
  $('sheet').insertAdjacentHTML(
    'afterend',
    '<details><summary>Compare two trials</summary><div id=rating></div></details>',
  );
  let measures = [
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
    'Notes',
  ];
  html(
    'rating',
    '<p>Use 1–5, higher is preferred. Download to keep your notes before closing.</p>' +
      grid(
        ['A', 'B']
          .map(
            (k) =>
              '<div><b>Trial ' +
              k +
              '</b>' +
              measures
                .map(
                  (m, i) =>
                    '<label>' +
                    m +
                    '<input id="trial' +
                    k +
                    i +
                    '" ' +
                    (i > 0 && i < 10 ? 'type=number min=1 max=5' : '') +
                    '></label>',
                )
                .join('') +
              '</div>',
          )
          .join(''),
      ) +
      btn('scores', 'Save comparison JSON'),
  );
  click('scores', () =>
    save(
      'Comparison.json',
      JSON.stringify(
        ['A', 'B'].map((k) =>
          Object.fromEntries(
            measures.map((m, i) => [m, $('trial' + k + i).value]),
          ),
        ),
        null,
        2,
      ),
    ),
  );

  $('rating').insertAdjacentHTML(
    'beforeend',
    btn('logTrial', 'Keep comparison locally') + '<div id=trials></div>',
  );
  function logs() {
    let list = vault.trials || [];
    html(
      'trials',
      list.map((a, i) => btn('trialOpen' + i, esc(a.title))).join('') +
        (list.length ? btn('clearTrials', 'Clear comparisons') : ''),
    );
    list.forEach((a, i) =>
      click('trialOpen' + i, () => {
        ['A', 'B'].forEach((k, n) =>
          a.values[n].forEach((v, j) => ($('trial' + k + j).value = v)),
        );
        $('series').selectedIndex = a.k;
        $('start').value = a.start;
        $('inc').value = a.step;
        $('long').checked = a.long;
        update();
        notify('Scores recalled. Sample dimensions use the active object.');
      }),
    );
    if (list.length)
      click('clearTrials', () => {
        if (confirm('Delete all saved comparisons?')) {
          vault.trials = [];
          persist();
          logs();
        }
      });
  }
  logs();
  click('logTrial', () => {
    let k = $('series').selectedIndex;
    vault.trials = [
      {
        k,
        start: $('start').value,
        step: $('inc').value,
        long: $('long').checked,
        title:
          p.object + ' · ' + series[k] + ' · ' + new Date().toLocaleString(),
        values: ['A', 'B'].map((k) =>
          measures.map((m, i) => $('trial' + k + i).value),
        ),
      },
      ...(vault.trials || []),
    ];
    persist();
    logs();
  });
  function update() {
    let k = $('series').selectedIndex;
    try {
      samples = collection(
        p,
        k,
        +$('start').value,
        +$('inc').value,
        $('long').checked,
      );
      $('generate').disabled = false;
      html(
        'samples',
        '<h3>Use a sample at full length</h3>' +
          samples
            .map((a, i) =>
              btn('sam' + i, i + 1 + ' · ' + describe(a, k) + ' · ' + dim(a.d)),
            )
            .join(''),
      );
      samples.forEach((a, i) =>
        click('sam' + i, async () => {
          let q = favorite(a, p.l);
          try {
            await compute(q);
          } catch (e) {
            return notify('Full length · ' + e.message);
          }
          change(q);
          vault.grips.unshift({
            name: 'Sample ' + (i + 1) + ' · ' + describe(a, k) + ' ' + dim(a.d),
            data: Object.fromEntries(
              Object.entries(p).filter(([key]) => !objkeys.includes(key)),
            ),
          });
          persist();
          dialog.close();
          go(2);
        }),
      );
    } catch (e) {
      txt('samples', e.message);
      $('generate').disabled = true;
    }
  }
  for (let id of ['series', 'long', 'inc', 'start']) $(id).onchange = update;
  update();
  click('sheet', () => save('Evaluation.pdf', report(null, null, true)));
  click('generate', async () => {
    let files = { 'Evaluation.pdf': report(null, null, true) },
      batch = samples,
      k = $('series').selectedIndex,
      parts = [],
      index = ['ID,Variable,Width mm,Length mm,Material,Solid cm3,End marking'],
      button = $('generate');
    button.disabled = true;
    try {
      for (let [i, a] of batch.entries()) {
        if (!dialog.open || button !== $('generate')) return;
        txt('msg', 'Building ' + (i + 1) + ' / ' + batch.length);
        let r = await compute(a);
        let id = String(i + 1).padStart(2, '0');
        files[id + '-' + a.shape + '.stl'] = stl(plate(a, r.parts));
        files[id + '-project.json'] = JSON.stringify(a, null, 2);
        index.push(
          [
            id,
            describe(a, k),
            a.d,
            a.l,
            a.material,
            (r.parts.reduce((s, v) => s + v.volume, 0) / 1000).toFixed(2),
            r.parts[0].hi[2] > a.l + 0.4 ? 'raised' : 'use filename',
          ].join(','),
        );
        parts.push(
          ...r.parts.map((v) => ({
            ...v,
            name: id + '-' + v.name,
            stock: a.material,
          })),
        );
      }
      if (button !== $('generate') || !dialog.open) return;
      files['Index.csv'] = index.join('\n');
      for (let stock of new Set(parts.map((a) => a.stock)))
        arrange(
          p,
          parts.filter((a) => a.stock === stock),
        ).forEach(
          (sheet, i) =>
            (files[stock + '-Plate-' + (i + 1) + '.3mf'] = mf(
              { ...p, material: stock },
              sheet,
            )),
        );
      files['Readme.txt'] =
        'Print at 100% in mm. Use separate plates by material. Index.csv lists the comparison variable. A raised number and four binary dot positions (1, 2, 4, 8 from left to right) identify samples where space permits. Keep in order. Reprint at full length and check retention independently. ' +
        caution;
      save('Discovery-Kit.zip', zip(files));
      notify('Kit ready');
    } catch (e) {
      notify(e.message);
    } finally {
      button.disabled = false;
    }
  });
}
click('kit', discovery);
click('exports', () => {
  let q = p,
    r = result,
    a = plate(q, r.parts);
  modal(
    'Manufacturing files',
    btn('stl', 'Build plate · STL') +
      btn('mf', 'Build plate · 3MF') +
      r.parts.map((x, i) => btn('part' + i, x.name + ' · STL')).join('') +
      btn('drawing', 'Drawing & worksheets · PDF') +
      btn('project', 'Editable project · JSON') +
      '<p>' +
      caution +
      '</p>',
  );
  click('stl', () => save('plate.stl', stl(a)));
  click('mf', () => save('plate.3mf', mf(q, a)));
  click('drawing', () => save('guide.pdf', report(q, r)));
  click('project', () => save('project.json', JSON.stringify(q, null, 2)));
  r.parts.forEach((x, i) =>
    click('part' + i, () => save(x.name + '.stl', stl(plate(q, [x])))),
  );
});
async function complete() {
  let q = p,
    r = result,
    m = meta;
  if (!r) return;
  notify('Packaging grip…');
  try {
    let png = view?.png(),
      files = bundle(q, r, m);
    if (png)
      files['preview.png'] = Uint8Array.from(atob(png.split(',')[1]), (c) =>
        c.charCodeAt(0),
      );
    try {
      files['Fit-coupon.stl'] = await coupon(q);
    } catch {
      files['coupon-note.txt'] =
        'Short straight gauge unavailable for these dimensions. Check the full design with a test print.';
    }
    save('Gripform-' + q.object + '.zip', zip(files));
    notify('Complete ZIP ready');
  } catch (e) {
    notify(e.message);
  }
}
click('download', complete);
click('mobileDownload', complete);
async function boot() {
  try {
    view = viewport($('canvas'));
  } catch (e) {
    console.warn(e);
    for (let id of ['home', 'minus', 'plus', 'cut', 'glass', 'views', 'png'])
      $(id).disabled = true;
  }
  try {
    settings = (await local('settings')) || {};
    theme();
    Object.assign(vault, await local('vault'));
    let draft = await local('draft');
    if (draft) {
      p = clean(draft);
      vault.history = [
        { name: p.object + ' · ' + new Date().toLocaleString(), data: p },
        ...vault.history,
      ].slice(0, 8);
      persist();
      txt('saved', 'Recovered local draft');
    }
  } catch {
    autosave = false;
    txt('saved', 'Use JSON backup');
  }
  panel('preview');
  steps();
  fields();
  run(true);
  if (location.protocol !== 'file:' && 'serviceWorker' in navigator)
    navigator.serviceWorker
      .register('./sw.js')
      .catch(() => notify('Offline cache unavailable'));
}
boot();
function bank() {
  let group = [
    p.object,
    ...[
      'Pencil',
      'Teaspoon',
      'Toothbrush',
      'Paintbrush',
      'Crochet hook',
      'Tablet stylus',
    ].filter((k) => k !== p.object),
  ];
  modal(
    'GripCore 2 · replacement set',
    '<p>One receiver, up to five inserts. The first uses your current measurements. Adjust the other templates before printing. Each insert has a different dot count.</p>' +
      group
        .map((k, i) => {
          let a = i ? catalog[k] : p;
          return (
            '<details ' +
            (i < 3 ? 'open' : '') +
            '><summary>' +
            k +
            ' · ' +
            a.section +
            '</summary>' +
            check('add' + i, 'Include ' + k, i < 3) +
            grid(
              '<label>Width mm<input id=w' +
                i +
                ' type=number step=any value="' +
                a.w +
                '"></label><label>Thickness mm<input id=h' +
                i +
                ' type=number step=any value="' +
                a.h +
                '"></label>',
            ) +
            '</details>'
          );
        })
        .join('') +
      btn('makeBank', 'Download receiver and inserts', 'wide primary'),
  );
  click('makeBank', async () => {
    let batch = group.flatMap((object, i) =>
      $('add' + i).checked
        ? [
            {
              ...p,
              object,
              section: i ? catalog[object].section : p.section,
              w: +$('w' + i).value,
              h: +$('h' + i).value,
            },
          ]
        : [],
    );
    if (!batch.length || batch.length > 5)
      return notify('Select 1 to 5 cartridges.');
    let files = {},
      parts = [],
      manifest = ['ID,Object,Section,Width mm,Thickness mm'];
    $('makeBank').disabled = true;
    try {
      for (let [i, a] of batch.entries()) {
        if (!dialog.open || !$('makeBank')) return;
        a.code = i + 1;
        txt('msg', 'Checking ' + a.object);
        let r = await compute(a);
        if (!i) {
          parts.push(r.parts[0]);
          files['Receiver.stl'] = stl(plate(a, [parts[0]]));
          files['Assembly.txt'] = r.notes.join('\n');
        }
        let plug = r.parts[1];
        parts.push(plug);
        let id = a.code + '-' + a.object;
        files[id + '.stl'] = stl(plate(a, [plug]));
        files[id + '.json'] = JSON.stringify(a);
        manifest.push([a.code, a.object, a.section, a.w, a.h].join(','));
      }
      files['Index.csv'] = manifest.join('\n');
      if (!dialog.open || !$('makeBank')) return;
      let sheets = arrange(p, parts);
      sheets.forEach(
        (sheet, i) => (files['Plate-' + (i + 1) + '.3mf'] = mf(p, sheet)),
      );
      save('GripCore-2.zip', zip(files));
      notify('Set ready');
    } catch (e) {
      notify(e.message);
    } finally {
      if ($('makeBank')) $('makeBank').disabled = false;
    }
  });
}
