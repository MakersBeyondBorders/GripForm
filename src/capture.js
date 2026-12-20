import { distance, squareMap, simplify } from './optics.js';
import { outline } from './outlines.js';
import { targetPDF } from './target.js';
import { save } from './files.js';
const $ = (id) => document.getElementById(id);
const page = `
<div id="capture">
<div class="photohead"><div><b>Measure in millimeters</b><small>Images stay in this window. Closing discards both photos.</small></div>
<button id="printTarget">Print target · PDF</button></div>
<div class="photoSteps"><button id="front">1 · Width / end</button><button id="sidePhoto">2 · Thickness</button><button id="reviewPhoto">3 · Review</button></div>
<div id="photoEdit">
<div class="photoActions"><button id="cameraIn">Camera</button><button id="fileIn">Open image</button><button id="samplePhoto">Try example</button><span class="hint">or drop / paste</span><button id="forgetPhoto">Discard view</button></div>
<input hidden type=file accept="image/*" capture=environment id="cam"><input hidden type=file accept="image/*" id="photo">
<div class="photoGrid">
<div>
<div id="dropPhoto"><div id="photoEmpty">
<svg viewBox="0 0 240 160" width="215" aria-hidden="true"><g fill="none" stroke="currentColor"><rect x="46" y="6" width="148" height="148" rx="6" opacity=".4"/><g stroke-width="6"><circle cx="62" cy="22" r="6"/><circle cx="178" cy="22" r="6"/><circle cx="178" cy="138" r="6"/><circle cx="62" cy="138" r="6"/></g><g transform="rotate(-30 120 80)"><rect x="74" y="69" width="92" height="22" rx="8" fill="#469b88"/><path d="M74 58H166M74 52V64M166 52V64"/></g></g></svg>
<b>Photograph a flat outline</b>
<p>Place the object or tracing inside all four rings. Use even light and a plain background. Keep the measured edges level with the printed target.</p>
</div><canvas hidden id="photoCanvas" tabindex="0" aria-label="Photo editor. Move cursor with arrows, Shift for larger steps. Enter places a point."></canvas></div>
<div class="photoActions" id="zoomControls"><button id="zoomOut" aria-label="Zoom out">−</button><button id="zoomFit">Fit</button><button id="zoomIn" aria-label="Zoom in">+</button><button id="photoUndo">Undo point</button><button id="resetPts">Clear</button></div>
<div class="photoRead" id="photoRead" role="status"></div>
</div>
<div class="photoPanel">
<div id="calibrate"><div class="eyebrow">SCALE</div>
<label>Reference<select id="calMode"><option value="target">Four-ring target</option><option value="ruler">Two-point ruler</option></select></label>
<div id="ringBox"><small>Verify the centers clockwise from the upper left. If missed, tap them in order.</small><button class="wide" id="autoMarks">Find four markers</button></div>
<label id="rulerBox" hidden>Known length · mm<input id="known" type=number value="50" min="1" max="1000" step=any><small>Pick the two ends. Use a square-on photo. This mode cannot correct perspective.</small></label>
<button id="correct" class="wide primary">Confirm scale</button></div>
<div id="measureTools" hidden><div class="eyebrow" id="scaleText"></div>
<button id="recal" class="wide">Change calibration</button>
<label>What to measure<select id="method"><option value="line">Distance between two edges</option><option value="shape">End-on outline</option></select></label>
<div id="edgeTools" hidden><small>Trace the perimeter in order or detect a dark silhouette. Align width horizontally. Internal holes are ignored.</small>
<div class="grid"><label>Dark cutoff<input type=number min=1 max=254 step=1 value=130 id="cutoff"></label><label>Simplify · mm<input type=number min=.02 max=3 step=.02 value=.16 id="tolerance"></label></div>
<button id="detectEdge" class="wide">Find outline</button><button id="reduce" class="wide">Simplify current trace</button>
</div></div>
<div id="commitTools" hidden><button id="recordPhoto" class="primary wide">Keep measurement</button></div>
<div id="pointTools" hidden>
<label>Active point<select id="pointList"></select></label>
<div class="grid"><label>X · px<input id="photoX" type=number step=.1></label><label>Y · px<input id="photoY" type=number step=.1></label></div>
<div class="photoActions"><button id="putPoint">Set point</button><button id="deletePoint">Remove</button><button id="insertPoint">Insert after</button></div>
</div>

</div></div>
<details><summary>Measurement tips and keyboard controls</summary><p>Check a printed 100 mm span on each axis with a ruler. For an object above the paper, transfer the end shape to a flat tracing. Measure the widest section along the insertion path. For hexagonal objects measure across flats. Use string circumference divided by π for a round shaft.</p><p>Use arrows on the photo to move the cursor, Shift for 10 pixels and Enter to set a point. Select a point to move it with numeric X and Y, or drag on the image. Use the plus button for detail. A second image needs its own scale.</p></details>
</div>
<div id="resultsPhoto" hidden>
<div class="photoSummary" id="photoSummary"></div>
<div class="grid"><label>Width · mm<input id="photoWidth" type=number min=1 max=90 step=any></label><label>Thickness · mm<input id="photoHeight" type=number min=1 max=90 step=any></label></div>
<label>Cross section<select id="photoSection"></select></label>
<small id="photoRule"></small>
<label>Measurement allowance · mm<input type=number id="photoError" step=.01 min=0 max=10></label>
<p class=hint id="errorText"></p>
<p class="note">Compare with a ruler or calipers. A photo cannot establish full 3D geometry. Print a fit coupon, then verify insertion and removal with the unloaded object.</p>
<label><input type=checkbox id="confirmed">I checked the dimensions and will test the physical fit.</label>
<button class="primary wide" id="applyPhoto">Apply to object</button><button hidden class="wide" id="widerPhoto"></button>
</div>
<div id="photoMsg" role="alert"></div></div>`;
const round = (v) => Math.round(v * 100) / 100;
function screen(data) {
  let c = document.createElement('canvas');
  c.width = data.width;
  c.height = data.height;
  c.getContext('2d').putImageData(
    new ImageData(data.data, c.width, c.height),
    0,
    0,
  );
  return c;
}
function demo(side) {
  let canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1200;
  let g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 1200, 1200);
  for (let x of [100, 1100])
    for (let y of [100, 1100])
      for (let r of [50, 22.5]) {
        g.fillStyle = r === 50 ? '#1a2825' : 'white';
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
  g.fillStyle = '#125244';
  if (side) g.fillRect(560, 250, 80, 700);
  else {
    g.beginPath();
    g.roundRect(510, 550, 180, 100, 22);
    g.fill();
  }
  return g.getImageData(0, 0, 1200, 1200);
}
function fresh() {
  return {
    mode: 'target',
    known: 50,
    points: [],
    history: [],
    sel: -1,
    zoom: 1,
    kind: 'line',
    cursor: [0, 0],
    mark: [],
    cut: 130,
    tol: 0.16,
  };
}
export function capture({ modal, project, sections, apply, compute }) {
  const dialog = document.querySelector('dialog');
  modal('Photo measurement', page);
  dialog.classList.add('photoDialog');
  let slots = [fresh(), fresh()],
    slot = 0,
    s = slots[0],
    busy = false,
    robot,
    drag,
    closed = false,
    review = false;
  const c = $('photoCanvas'),
    ctx = c.getContext('2d'),
    zone = $('dropPhoto');
  const url = URL.createObjectURL(
    new Blob([PHOTO_WORKER], { type: 'text/javascript' }),
  );
  const say = (t) => ($('photoMsg').textContent = t);
  const hide = (id, yes) => ($(id).hidden = yes);
  const on = (id, f) =>
    ($(id).onclick = async () => {
      if (busy) return;
      try {
        say('');
        await f();
      } catch (e) {
        say(e.message);
      }
    });
  function task(action, ...args) {
    let source = s.image;
    return new Promise((ok, fail) => {
      robot = new Worker(url);
      robot.onmessage = ({ data }) => {
        robot.terminate();
        if (data.error) fail(Error(data.error));
        else ok(data.result);
      };
      robot.onerror = () => {
        robot.terminate();
        fail(Error('Image processing failed. Try a smaller photo.'));
      };
      robot.postMessage({ action, source, args });
    });
  }
  async function process(f) {
    if (busy) return;
    busy = true;
    $('capture').inert = true;
    say('Processing locally…');
    try {
      await f();
      if (!closed && $('photoMsg').textContent === 'Processing locally…')
        say('');
    } catch (e) {
      if (!closed) say(e.message);
    } finally {
      busy = false;
      if (!closed) {
        $('capture').inert = false;
        render();
      }
    }
  }
  function source(img) {
    s.image = img;
    s.bitmap = screen(img);
    c.width = img.width;
    c.height = img.height;
    s.cursor = [Math.round(c.width / 2), Math.round(c.height / 2)];
    s.zoom = 1;
    zone.scrollTo(0, 0);
  }
  function restore(i) {
    s = slots[(slot = i)];
    review = false;
    say('');
    drag = null;
    if (s.image) source(s.image);
    render();
  }
  function snapshot() {
    s.history.push({
      approx: s.approx,
      points: s.points.map((p) => [...p]),
      sel: s.sel,
    });
    if (s.history.length > 80) s.history.shift();
    s.read = null;
  }
  function reset() {
    s.points = [];
    s.sel = -1;
    s.read = null;
    s.history = [];
  }
  function limit() {
    return !s.pitch
      ? s.mode === 'target'
        ? 4
        : 2
      : s.kind === 'line'
        ? 2
        : 128;
  }
  function estimate() {
    if (!s.pitch || s.points.length < (s.kind === 'line' ? 2 : 3)) return;
    let w, h, profile;
    if (s.kind === 'line') {
      w = round(distance(...s.points) * s.pitch);
    } else {
      let bounds = (j) => {
        let xs = s.points.map((p) => p[j]);
        return round((Math.max(...xs) - Math.min(...xs)) * s.pitch);
      };
      w = bounds(0);
      h = bounds(1);
      profile = s.points.map(([x, y]) => round(x) + ' ' + round(-y)).join(' ');
      outline(profile, w, h);
    }
    if (w < 1 || w > 90 || (h !== undefined && (h < 1 || h > 90)))
      throw Error('The measured span must be 1–90 mm. Check scale and points.');
    let allowance =
      Math.ceil(
        100 *
          (2 * s.resolution +
            Math.max(w, h || 0) * s.scaleError +
            (profile ? s.approx || 0 : 0)),
      ) / 100;
    return { w, h, profile, allowance, mode: s.mode, example: s.example };
  }
  function draw() {
    if (closed || !s.image) return;
    ctx.drawImage(s.bitmap, 0, 0);
    const radius = Math.max(
        3,
        (6 * c.width) / Math.max(1, c.getBoundingClientRect().width),
      ),
      pts = s.points;
    ctx.lineWidth = radius * 0.4;
    if (pts.length) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (
        (s.pitch && s.kind === 'shape' && pts.length >= 3) ||
        (!s.pitch && pts.length === 4)
      )
        ctx.closePath();
      ctx.strokeStyle = '#085ce5';
      ctx.stroke();
      pts.forEach(([x, y], i) => {
        ctx.fillStyle = i === s.sel ? '#ed9e17' : '#1352c6';
        ctx.strokeStyle = 'white';
        ctx.lineWidth = radius * 0.23;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 7);
        ctx.fill();
        ctx.stroke();
        if (!s.pitch) {
          ctx.font = 'bold ' + radius * 2.4 + 'px system-ui';
          ctx.fillStyle = '#16428c';
          ctx.fillText(i + 1, x + radius * 1.6, y - radius);
        }
      });
    }
    if (document.activeElement === c) {
      let [x, y] = s.cursor;
      ctx.beginPath();
      ctx.moveTo(x - radius * 2, y);
      ctx.lineTo(x + radius * 2, y);
      ctx.moveTo(x, y - radius * 2);
      ctx.lineTo(x, y + radius * 2);
      ctx.strokeStyle = '#de481e';
      ctx.lineWidth = radius * 0.26;
      ctx.stroke();
    }
  }
  function render() {
    hide('photoEdit', review);
    hide('resultsPhoto', !review);
    ['front', 'sidePhoto', 'reviewPhoto'].forEach((id, i) =>
      $(id).setAttribute('aria-pressed', i === (review ? 2 : slot)),
    );
    $('front').textContent = slots[0].read
      ? '✓ Width · ' + slots[0].read.w + ' mm'
      : '1 · Width / end';
    $('sidePhoto').textContent = slots[1].read
      ? '✓ Side · ' + slots[1].read.w + ' mm'
      : '2 · Thickness';
    if (review) return;
    let loaded = !!s.image;
    hide('forgetPhoto', !loaded);
    hide('photoEmpty', loaded);
    hide('photoCanvas', !loaded);
    hide('zoomControls', !loaded);
    hide('pointTools', !loaded);
    hide('commitTools', !s.pitch);
    hide('calibrate', !!s.pitch);
    hide('measureTools', !s.pitch);
    hide('ringBox', s.mode !== 'target');
    hide('rulerBox', s.mode !== 'ruler');
    $('calMode').value = s.mode;
    $('known').value = s.known;
    $('autoMarks').disabled = !loaded;
    $('correct').disabled = !loaded || s.points.length !== limit();
    $('correct').textContent =
      s.mode === 'target' ? 'Confirm & straighten' : 'Confirm ruler scale';
    $('method').value = s.kind;
    $('method').disabled = slot === 1;
    $('cutoff').value = s.cut;
    $('tolerance').value = s.tol;
    hide('edgeTools', s.kind !== 'shape');
    if (!loaded) {
      $('photoRead').textContent = slot
        ? 'Load a second image of the same section from the side.'
        : 'No image loaded. Try the built-in example.';
      return;
    }
    c.style.width = 100 * s.zoom + '%';
    c.style.maxHeight = s.zoom === 1 ? '48vh' : 'none';
    c.style.objectFit = 'fill';
    // Set both dimensions proportionally, including portrait photos.
    let fit = Math.min(
      zone.clientWidth,
      (innerHeight * 0.48 * c.width) / c.height,
    );
    c.style.width = Math.round(fit * s.zoom) + 'px';
    c.style.height = 'auto';
    $('zoomIn').disabled = s.zoom >= 8;
    $('zoomOut').disabled = s.zoom <= 1;
    $('photoUndo').disabled = !s.history.length;
    $('pointList').replaceChildren(
      ...s.points.map((_, i) => new Option('Point ' + (i + 1), i)),
    );
    if (s.points.length < limit())
      $('pointList').add(new Option('Add next point', '-1'));
    $('pointList').value = s.sel;
    $('photoX').value = round(s.cursor[0]);
    $('photoY').value = round(s.cursor[1]);
    $('deletePoint').disabled = s.sel < 0;
    hide('insertPoint', !s.pitch || s.kind !== 'shape' || s.sel < 0);
    $('putPoint').textContent = s.sel < 0 ? 'Add point' : 'Move point';
    let t;
    if (!s.pitch)
      t =
        s.points.length === limit()
          ? 'Check the marked points, then confirm the scale.'
          : s.mode === 'target'
            ? 'Tap ' +
              ['upper left', 'upper right', 'lower right', 'lower left'][
                s.points.length
              ] +
              ' ring center.'
            : 'Pick ruler endpoint ' + (s.points.length + 1) + '.';
    else {
      $('scaleText').textContent =
        (s.mode === 'target' ? 'Rectified' : 'Ruler') +
        ' · ' +
        s.pitch.toFixed(3) +
        ' mm/px';
      $('recordPhoto').disabled = true;
      t =
        s.kind === 'shape'
          ? 'Trace at least three points or choose Find outline.'
          : 'Choose two edges across the ' +
            (slot ? 'thickness' : 'width') +
            '.';
      try {
        let a = estimate();
        if (a) {
          t =
            a.w +
            (a.h ? ' × ' + a.h : '') +
            ' mm · Estimated allowance ' +
            a.allowance +
            ' mm';
          $('recordPhoto').disabled = false;
        }
      } catch (e) {
        t = e.message;
      }
      $('recordPhoto').textContent = slot
        ? 'Keep thickness & review'
        : s.kind === 'shape'
          ? 'Keep end profile & review'
          : 'Keep width & continue';
    }
    $('photoRead').textContent = (s.example ? 'Example · ' : '') + t;
    draw();
  }
  async function detect() {
    let a = await task('detect');
    if (a.length !== 4) {
      say('Could not identify all four rings. Mark their centers manually.');
      return;
    }
    snapshot();
    s.points = a;
    s.sel = 0;
    s.cursor = a[0];
    say('Four candidates found. Check their positions before confirming.');
  }
  async function load(img, example = false) {
    if (closed) return;
    let old = s;
    s = slots[slot] = {
      ...fresh(),
      mode: example ? 'target' : old.mode,
      known: old.known,
      original: img,
      example,
    };
    source(img);
    if (s.mode === 'target') await detect();
  }
  async function file(f) {
    if (!f) return;
    await process(async () => {
      if (
        !/^image\/(jpeg|png|webp|bmp|avif|gif|heic|heif)$/i.test(f.type) ||
        f.size > 30000000
      )
        throw Error('Choose a supported raster photo under 30 MB.');
      let bitmap;
      try {
        bitmap = await createImageBitmap(f);
      } catch {
        throw Error(
          'Cannot decode this image. Export JPEG or PNG and try again.',
        );
      }
      let scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height)),
        tmp = document.createElement('canvas');
      tmp.width = Math.round(bitmap.width * scale);
      tmp.height = Math.round(bitmap.height * scale);
      if (Math.min(tmp.width, tmp.height) < 80) {
        bitmap.close();
        throw Error('Choose a larger image.');
      }
      let g = tmp.getContext('2d');
      g.fillStyle = 'white';
      g.fillRect(0, 0, tmp.width, tmp.height);
      g.drawImage(bitmap, 0, 0, tmp.width, tmp.height);
      bitmap.close();
      await load(g.getImageData(0, 0, tmp.width, tmp.height));
    });
  }
  on('fileIn', () => $('photo').click());
  on('cameraIn', () => $('cam').click());
  for (let id of ['photo', 'cam'])
    $(id).onchange = (e) => {
      let f = e.target.files[0];
      e.target.value = '';
      file(f);
    };
  zone.ondragover = (e) => {
    e.preventDefault();
    zone.classList.add('over');
  };
  zone.ondragleave = () => zone.classList.remove('over');
  zone.ondrop = (e) => {
    e.preventDefault();
    zone.classList.remove('over');
    file(e.dataTransfer.files[0]);
  };
  const paste = (e) => {
    if (!review && e.clipboardData.files[0]) {
      e.preventDefault();
      file(e.clipboardData.files[0]);
    }
  };
  document.addEventListener('paste', paste);
  on('printTarget', () => save('Gripform-Photo-Target.pdf', targetPDF()));
  on('forgetPhoto', () => {
    slots[slot] = fresh();
    restore(slot);
  });
  on('front', () => restore(0));
  on('sidePhoto', () => restore(1));
  on('samplePhoto', () => process(() => load(demo(slot), true)));
  on('autoMarks', () => process(detect));
  $('calMode').onchange = () => {
    s.mode = $('calMode').value;
    reset();
    say('');
    render();
  };
  $('known').oninput = () => (s.known = +$('known').value);
  on('correct', async () => {
    let pts = s.points;
    if (s.mode === 'target') {
      squareMap(pts);
      await process(async () => {
        let img = await task('rectify', pts);
        s.pitch = 0.1;
        s.resolution = img.pitch;
        s.scaleError =
          2 / Math.min(...pts.map((a, i) => distance(a, pts[(i + 1) % 4])));
        source(img);
      });
      if (closed || !s.pitch) return;
    } else {
      const length = distance(...pts);
      if (length < 20 || s.known < 1 || s.known > 1000)
        throw Error(
          'Choose at least 20 pixels and enter a 1–1000 mm reference.',
        );
      s.pitch = s.resolution = s.known / length;
      s.scaleError = 2 / length;
    }
    s.mark = pts;
    reset();
    s.kind = 'line';
    s.approx = 0;
    say(
      s.example
        ? slot
          ? 'Example thickness is 8 mm. Mark opposite edges.'
          : 'Example end is 18 × 10 mm. Choose End-on outline, then Find outline.'
        : '',
    );
    render();
  });
  on('recal', () => {
    s.pitch = null;
    reset();
    s.points = s.mark;
    s.sel = 0;
    source(s.original);
    s.cursor = s.points[0];
    render();
  });
  $('method').onchange = () => {
    s.kind = $('method').value;
    reset();
    s.approx = 0;
    render();
  };
  $('cutoff').onchange = () => (s.cut = +$('cutoff').value);
  $('tolerance').onchange = () => (s.tol = +$('tolerance').value);
  function replace(pts) {
    snapshot();
    s.approx = s.tol;
    s.points = pts;
    s.sel = 0;
    s.cursor = pts[0];
    render();
  }
  on('detectEdge', async () => {
    if (s.tol < 0.02 || s.tol > 3 || s.cut < 1 || s.cut > 254)
      throw Error('Use cutoff 1–254 and simplification 0.02–3 mm.');
    await process(async () => {
      let pts = await task('trace', s.cut, null, s.tol / s.pitch);
      if (!closed) replace(pts);
    });
  });
  on('reduce', () => {
    if (s.points.length < 4 || s.tol < 0.02 || s.tol > 3)
      throw Error('Use four or more points and 0.02–3 mm tolerance.');
    replace(simplify(s.points, s.tol / s.pitch));
  });
  function zoom(n) {
    let fx = (zone.scrollLeft + zone.clientWidth / 2) / c.clientWidth,
      fy = (zone.scrollTop + zone.clientHeight / 2) / c.clientHeight;
    s.zoom = n;
    render();
    zone.scrollTo(
      fx * c.clientWidth - zone.clientWidth / 2,
      fy * c.clientHeight - zone.clientHeight / 2,
    );
  }
  on('zoomFit', () => zoom(1));
  on('zoomIn', () => zoom(s.zoom * 2));
  on('zoomOut', () => zoom(s.zoom / 2));
  function put(v, i) {
    if (
      !v.every(Number.isFinite) ||
      v[0] < 0 ||
      v[1] < 0 ||
      v[0] >= c.width ||
      v[1] >= c.height
    )
      throw Error('Set a point inside the image.');
    snapshot();
    s.cursor = v;
    if (i < 0) {
      s.points.push(v);
      s.sel = s.points.length < limit() ? -1 : s.points.length - 1;
    } else {
      s.points[i] = v;
      s.sel = i;
    }
    render();
  }
  $('pointList').onchange = () => {
    s.sel = +$('pointList').value;
    if (s.sel >= 0) s.cursor = s.points[s.sel];
    render();
  };
  on('putPoint', () =>
    put([$('photoX').valueAsNumber, $('photoY').valueAsNumber], s.sel),
  );
  on('insertPoint', () => {
    if (s.points.length >= 128) throw Error('Simplify first.');
    let a = s.points[s.sel],
      b = s.points[(s.sel + 1) % s.points.length];
    snapshot();
    s.cursor = a.map((v, i) => (v + b[i]) / 2);
    s.points.splice(++s.sel, 0, s.cursor);
    render();
  });
  on('deletePoint', () => {
    snapshot();
    s.points.splice(s.sel, 1);
    s.sel = -1;
    render();
  });
  on('resetPts', () => {
    snapshot();
    s.points = [];
    s.sel = -1;
    render();
  });
  on('photoUndo', () => {
    Object.assign(s, s.history.pop());
    s.read = null;
    if (s.sel >= 0) s.cursor = s.points[s.sel];
    render();
  });
  function coords(e) {
    const r = c.getBoundingClientRect();
    return [
      Math.max(
        0,
        Math.min(c.width - 0.01, ((e.clientX - r.left) * c.width) / r.width),
      ),
      Math.max(
        0,
        Math.min(c.height - 0.01, ((e.clientY - r.top) * c.height) / r.height),
      ),
    ];
  }
  c.onpointerdown = (e) => {
    if (busy || e.button !== 0) return;
    let v = coords(e),
      nearest = -1,
      dist = (12 * c.width) / c.clientWidth;
    s.points.forEach((p, i) => {
      let d = distance(p, v);
      if (d < dist) {
        nearest = i;
        dist = d;
      }
    });
    drag = { i: nearest, start: v };
    c.setPointerCapture(e.pointerId);
  };
  c.onpointerup = (e) => {
    if (!drag) return;
    let { i, start } = drag,
      v = coords(e);
    drag = null;
    if (i >= 0 && distance(start, v) < (2 * c.width) / c.clientWidth) {
      s.sel = i;
      s.cursor = s.points[i];
      render();
      return;
    }
    if (i < 0 && s.points.length >= limit()) {
      say('Drag a marker, edit its coordinates, or clear points.');
      return;
    }
    put(v, i);
  };
  c.onpointercancel = () => (drag = null);
  c.onfocus = c.onblur = draw;
  c.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      put(s.cursor, s.sel);
      return;
    }
    let d = {
      ArrowRight: [1, 0],
      ArrowLeft: [-1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (d) {
      e.preventDefault();
      s.cursor = s.cursor.map((v, i) =>
        Math.max(
          0,
          Math.min(
            (i ? c.height : c.width) - 1,
            v + d[i] * (e.shiftKey ? 10 : 1),
          ),
        ),
      );
      render();
    }
  };
  on('recordPhoto', () => {
    s.read = estimate();
    if (!s.read) return;
    if (slot === 0 && !s.read.profile && !slots[1].read) restore(1);
    else summary();
  });
  function summary() {
    let a = slots[0].read,
      b = slots[1].read;
    if (!a && !b) throw Error('Keep at least one measurement before review.');
    if (slots.some((v) => v.image && !v.read && v.points.length && v.pitch))
      throw Error('Keep the edited measurement or clear its points first.');
    let sec = a?.profile ? 'Outline' : project.section;
    let single = ['Round', 'Square', 'Hex', 'Octagon'];
    if (b && single.includes(sec)) sec = 'Oval';
    let w = a?.w ?? project.w,
      h = b?.w ?? a?.h ?? project.h;
    let allowance = Math.max(a?.allowance || 0, b?.allowance || 0);
    review = true;
    render();
    dialog.scrollTop = 0;
    hide('widerPhoto', true);
    $('applyPhoto').disabled = false;
    $('photoWidth').value = w;
    $('photoHeight').value = h;
    $('photoError').value = Math.max(project.uncertainty, allowance);
    $('photoSection').replaceChildren(
      ...sections
        .filter(
          (k) => k !== 'Outline' || a?.profile || project.section === 'Outline',
        )
        .map((k) => new Option(k, k)),
    );
    $('photoSection').value = sec;
    $('photoSummary').textContent =
      (a?.example || b?.example ? 'DEMO DATA · ' : '') +
      (a
        ? 'Width ' + a.w + ' mm' + (a.h ? ' · End height ' + a.h + ' mm' : '')
        : 'Existing width ' + w + ' mm') +
      (b ? ' · Side ' + b.w + ' mm' : '');
    $('confirmed').checked = false;
    $('errorText').textContent =
      'Estimated allowance ' +
      allowance +
      ' mm from pixel spacing and reference placement. It excludes lens distortion, shadows, printing errors and differences in height. Increase it when appropriate.';
    function rule() {
      const k = $('photoSection').value,
        one = single.includes(k);
      $('photoHeight').disabled = one;
      $('photoRule').textContent = one
        ? 'This profile uses width alone. Hex and octagon dimensions run across flats.'
        : (k === 'Outline'
            ? 'The outline will be scaled to these dimensions. '
            : '') +
          (b
            ? 'Side measurement sets thickness.'
            : a?.profile
              ? 'Thickness comes from the end outline.'
              : 'Confirm the existing thickness or add a side view.');
    }
    $('photoSection').onchange = rule;
    rule();
    for (let id of ['photoWidth', 'photoHeight', 'photoSection', 'photoError'])
      $(id).oninput = () => {
        $('confirmed').checked = false;
        hide('widerPhoto', true);
        say('');
      };
    on('applyPhoto', async () => {
      if (!$('confirmed').checked)
        throw Error('Confirm the dimensions and physical fit check first.');
      let section = $('photoSection').value,
        w = +$('photoWidth').value,
        h = single.includes(section) ? w : +$('photoHeight').value,
        uncertainty = $('photoError').valueAsNumber;
      if (
        !(
          w >= 1 &&
          w <= 90 &&
          h >= 1 &&
          h <= 90 &&
          uncertainty >= 0 &&
          uncertainty <= 10
        )
      )
        throw Error('Use 1–90 mm dimensions and a 0–10 mm allowance.');
      let q = { w, h, section, uncertainty, photoFit: true };
      if (section === 'Outline') {
        q.outline = a?.profile || project.outline;
        outline(q.outline, w, h);
      }
      let btn = $('applyPhoto');
      btn.disabled = true;
      hide('widerPhoto', true);
      busy = true;
      $('capture').inert = true;
      say('Checking the grip against these dimensions…');
      let conflict, wider;
      try {
        await compute({ ...project, ...q });
      } catch (e) {
        conflict = e.message;
        if (
          !closed &&
          !project.lockD &&
          /wall|width|increase diameter/i.test(conflict)
        ) {
          say('Checking whether a wider grip can keep the measured opening…');
          for (let d of [
            ...new Set([
              Math.ceil(project.d + 4),
              Math.ceil(Math.hypot(q.w, q.h) + 14),
              Math.ceil(project.d + 20),
              Math.ceil(project.d + 36),
            ]),
          ].sort((x, y) => x - y)) {
            if (closed || d <= project.d || d > 120) continue;
            try {
              await compute({ ...project, ...q, d });
              wider = d;
              break;
            } catch {}
          }
        }
      }
      if (closed) return;
      btn.disabled = false;
      busy = false;
      $('capture').inert = false;
      if (wider) {
        say(
          conflict +
            ' The measured opening fits a ' +
            wider +
            ' mm grip. The current grip is ' +
            project.d +
            ' mm.',
        );
        hide('widerPhoto', false);
        $('widerPhoto').textContent =
          'Apply measurements and widen grip to ' + wider + ' mm';
        on('widerPhoto', () => {
          if (!$('confirmed').checked)
            throw Error('Confirm the dimensions first.');
          apply({ ...q, d: wider });
          dialog.close();
        });
        $('widerPhoto').scrollIntoView({ block: 'nearest' });
        return;
      }
      if (
        conflict &&
        !confirm(
          conflict +
            ' Apply these dimensions anyway and resolve the error in the grip editor? Export stays disabled until corrected.',
        )
      )
        return say('Current design unchanged.');
      apply(q);
      dialog.close();
    });
  }
  on('reviewPhoto', summary);
  const resize = () => {
    if (!closed && !busy && !review && s.image) render();
  };
  window.addEventListener('resize', resize);
  dialog.addEventListener(
    'close',
    () => {
      closed = true;
      robot?.terminate();
      URL.revokeObjectURL(url);
      document.removeEventListener('paste', paste);
      window.removeEventListener('resize', resize);
      dialog.classList.remove('photoDialog');
      c.width = 1;
      slots = [];
      s = null;
      $('content').replaceChildren();
    },
    { once: true },
  );
  render();
}
