import { local, updateBooks } from './store.js';
import { save, zip, bundle } from './files.js';
import { clean } from './model.js';
import {
  heads,
  inspect,
  combine,
  check,
  append,
  uid,
  diff,
  stages,
  apps,
} from './formcore.js';
const $ = (id) => document.getElementById(id),
  val = (id) => $(id).value.trim();
const label = (r) => r.id.slice(0, 7) + ' · ' + r.stage + ' · ' + r.by;
const native = {
  Gripform: 'project.json',
  Frameform: 'frame.frameform.json',
  BrailleForm: 'label.json',
};
const pretty = (x) => JSON.stringify(x, null, 2);
function design(files) {
  return clean(JSON.parse(files.Gripform));
}
export async function studio({
  p,
  modal,
  change,
  compute,
  esc,
  notify,
  coupon,
}) {
  modal('Makerspace', '<div id=studio>Loading projects…</div>');
  const root = $('studio');
  let books,
    book,
    rev,
    who = '',
    pending = false;
  try {
    books = (await local('formcore1')) || [];
  } catch {
    root.textContent =
      'Local storage is unavailable. Enable site storage or use Projects to save JSON.';
    return;
  }
  const btn = (id, text, cls = '') =>
    '<button class="' + cls + '" id="' + id + '">' + text + '</button>';
  function show(v) {
    root.innerHTML = v;
    $('msg').textContent = '';
    root.closest('dialog').scrollTop = 0;
  }
  function on(id, fn, event = 'onclick') {
    $(id)[event] = async (e) => {
      if (pending) return;
      pending = true;
      root.inert = true;
      try {
        await fn(e);
      } catch (err) {
        if (root.isConnected) notify(err.message);
      } finally {
        pending = false;
        root.inert = false;
      }
    };
  }
  async function store(incoming) {
    books = await updateBooks((list) => {
      const merged = combine(
        list.find((b) => b.id === incoming.id),
        incoming,
      );
      return [merged, ...list.filter((b) => b.id !== merged.id)];
    });
    book = books[0];
  }
  function home() {
    show(`<div class=fcHero><b>FormCore · Offline projects</b><p>Keep a design history, assign the next step and exchange work by file. Use project codes instead of personal details.</p>${btn('fcNew', 'Start with current grip', 'primary')}</div>
 <label>Import a team exchange<input type=file accept=".json" id=fcImport></label>
 <p>Open the FormCore JSON inside a handoff ZIP. Matching projects keep both histories. Your editor stays unchanged.</p>
 <div class=fcPair><label>Find a project<input id=fcSearch placeholder="Name or assignee"></label><label>Stage<select id=fcFilter><option value="">All stages</option>${stages.map((s) => '<option>' + s + '</option>').join('')}</select></label></div><div id=fcList></div>`);
    function list() {
      $('fcList').innerHTML =
        books
          .map((b, i) => {
            const tips = heads(b);
            if (
              !tips.some(
                (r) =>
                  (!val('fcFilter') || r.stage === val('fcFilter')) &&
                  (b.name + ' ' + r.owner)
                    .toLowerCase()
                    .includes(val('fcSearch').toLowerCase()),
              )
            )
              return '';
            return btn(
              'fcProject' + i,
              `<strong>${esc(b.name)}</strong><small>${b.revisions.length} revisions · ${tips.length > 1 ? 'Branches to review · ' : ''}${tips.map((r) => esc(r.stage + ' / ' + (r.owner || 'Unassigned'))).join(' · ')}</small>`,
              'fcCard',
            );
          })
          .join('') || '<p>No matching projects on this device.</p>';
      books.forEach((b, i) => {
        if ($('fcProject' + i))
          on('fcProject' + i, () => detail(b, heads(b).at(-1)));
      });
    }
    $('fcSearch').oninput = $('fcFilter').onchange = list;
    list();
    on('fcNew', () => edit(null, null));
    on(
      'fcImport',
      async () => {
        const f = $('fcImport').files[0];
        if (!f) return;
        $('fcImport').value = '';
        if (f.size > 12000000)
          throw Error('Choose a FormCore JSON up to 12 MB.');
        const incoming = check(JSON.parse(await f.text()));
        incoming.revisions.forEach((r) => design(r.files));
        const previous = books.find((b) => b.id === incoming.id);
        const preview = combine(previous, incoming);
        const added =
          preview.revisions.length - (previous?.revisions.length || 0);
        if (
          !confirm(
            incoming.name +
              ' — add ' +
              added +
              ' revisions locally? ' +
              heads(preview).length +
              ' active branches.',
          )
        )
          return;
        await store(incoming);
        detail(book, heads(book).at(-1));
        notify('Exchange imported. Existing revisions kept.');
      },
      'onchange',
    );
  }
  const options = (rows, selected) =>
    rows
      .map(
        (r) =>
          `<option value="${r.id}" ${r === selected ? 'selected' : ''}>${esc(label(r))}</option>`,
      )
      .join('');
  function compare(a, b) {
    let changes = diff(a, b);
    return changes.length
      ? '<div class=fcDiff>' +
          changes
            .map(
              (row) =>
                '<div>' +
                row
                  .map(
                    (v, i) =>
                      '<span>' +
                      (i === 0 ? '' : i === 1 ? 'From  ' : 'To  ') +
                      esc(v.slice(0, 300)) +
                      (v.length > 300 ? '…' : '') +
                      '</span>',
                  )
                  .join('') +
                '</div>',
            )
            .join('') +
          '</div>'
      : '<small>No design fields changed.</small>';
  }
  function detail(b, r) {
    book = b;
    rev = r;
    const tips = heads(b),
      rows = [...b.revisions].reverse(),
      q = design(r.files);
    const find = (id) => rows.find((x) => x.id === id);
    const parent = find(r.parents[0]);
    show(`<div class=fcTools>${btn('fcHome', 'All projects')}<b>${esc(b.name)}</b></div>
 ${tips.length > 1 ? '<p class=fcAlert>Parallel revisions found. Compare each branch before resolving. Both histories are preserved.</p>' : ''}
 <label>Revision history · ${rows.length}<select id=fcRev>${options(rows, r)}</select></label>
 <section class=fcHero><small>${tips.includes(r) ? 'ACTIVE BRANCH' : 'EARLIER REVISION'} · ${esc(new Date(r.time).toLocaleString())}</small>
 <h3>${esc(q.object)} · ${esc(q.shape)} · ${q.d} × ${q.l} mm</h3>
 <p>${esc(r.note)}</p><b>${esc(r.stage)} · Next up · ${esc(r.owner || 'Unassigned')}</b>
 <p>${Object.keys(r.files).join(' + ')} · Parents · ${r.parents.map((i) => i.slice(0, 7)).join(', ') || 'First revision'}</p>
 <div class=fcTools>${btn('fcEdit', 'New revision', 'primary')}${btn('fcLoad', 'Load this grip')}${tips.includes(r) && tips.length > 1 ? btn('fcMerge', 'Resolve branches') : ''}</div></section>
 <label>Compare selected revision against<select id=fcAgainst><option value="">Current editor</option>${options(
   rows.filter((x) => x !== r),
   parent,
 )}</select></label><div id=fcChanges></div>
 <h3>Share a copy</h3><p>The exchange contains all revisions, notes, assignments and linked files. The handoff adds the selected revision’s native files and grip manufacturing outputs. Review before sharing.</p>
 <div class=fcTools>${btn('fcExchange', 'FormCore JSON')}${btn('fcPack', 'Handoff ZIP', 'primary')}</div>`);
    const changes = () => {
      $('fcChanges').innerHTML = compare(
        find(val('fcAgainst'))?.files || { Gripform: pretty(p) },
        r.files,
      );
    };
    $('fcAgainst').onchange = changes;
    changes();
    on('fcHome', home);
    on('fcRev', () => detail(b, find(val('fcRev'))), 'onchange');
    on('fcEdit', () => edit(b, r));
    if ($('fcMerge')) on('fcMerge', () => edit(b, r, true));
    on('fcLoad', async () => {
      await compute(q);
      change(q);
      $('close').click();
      notify('Revision loaded. Undo returns to your prior design.');
    });
    on('fcExchange', () => save(b.id + '.formcore.json', JSON.stringify(b)));
    on('fcPack', async () => {
      notify('Rebuilding selected revision…');
      const model = await compute(q);
      const outputs = bundle(q, model, {
        version: '2.0.0-rc.1',
        id: r.id,
        created: r.time,
        design: q,
        advisories: model.notes,
        physical: 'Unverified',
        license: 'MIT',
      });
      try {
        outputs['Fit-coupon.stl'] = await coupon(q);
      } catch {
        outputs['coupon-note.txt'] =
          'Gauge unavailable. Check a physical prototype.';
      }
      const files = {
        'team.formcore.json': JSON.stringify(b),
        'Work-order.txt': [
          b.name,
          'Revision ' + r.id,
          r.stage,
          'Recorded by ' + r.by,
          'Assigned to ' + (r.owner || 'Unassigned'),
          r.note,
          'Prototype only. Review geometry and material settings before fabrication.',
          'Open team.formcore.json in Gripform > Projects > Makerspace. Choose revision ' +
            r.id.slice(0, 7) +
            '. Open the files in native/ in their matching editors.',
        ].join('\n'),
      };
      for (const [name, data] of Object.entries(outputs))
        files['grip/' + name] = data;
      for (const [app, raw] of Object.entries(r.files))
        files['native/' + native[app]] = raw;
      save('Handoff-' + r.id.slice(0, 7) + '.zip', zip(files));
      notify('Handoff built.');
    });
  }
  function edit(b, r, merge = false) {
    const others = merge ? heads(b).filter((x) => x !== r) : [];
    let files = { ...r?.files },
      other = others[0];
    if (!r) files.Gripform = pretty(p);
    show(`<div class=fcTools>${btn('fcBack', 'Back')}<b>${merge ? 'Resolve two branches' : r ? 'Record revision · ' + esc(b.name) : 'New team project'}</b></div>
 ${!r ? '<label>Project code or name<input maxlength=72 id=fcName></label>' : ''}
 ${merge ? `<p>Keep both histories. Pick the file to carry forward for each app. A missing file removes that link from the result.</p><label>Second branch<select id=fcOther>${options(others, other)}</select></label><div id=fcSides></div>` : ''}
 ${r && !merge ? '<label>Grip source<select id=fcSource><option>Selected revision</option><option>Current editor</option></select></label>' : ''}
 <div class=fcHero id=fcFiles></div>
 ${!merge ? '<label>Link or replace a Frameform or BrailleForm project<input id=fcLink type=file accept=".json"></label>' : ''}
 <div class=fcPair><label>Recorded by<input id=fcBy maxlength=48 value="${esc(who)}" placeholder="Maker alias"></label><label>Assigned to<input id=fcOwner maxlength=48 value="${esc(r?.owner || '')}" placeholder="Optional alias"></label></div>
 <label>Stage<select id=fcStage>${stages.map((s) => '<option ' + (r?.stage === s ? 'selected' : '') + '>' + s + '</option>').join('')}</select></label>
 <label>Revision note<textarea id=fcNote maxlength=500 rows=2 placeholder="What changed? What should the next maker check?"></textarea></label>
 <div id=fcPreview></div><div class=fcTools>${btn('fcCommit', merge ? 'Save resolution' : 'Save revision', 'primary')}</div>`);
    function preview() {
      const q = design(files);
      $('fcFiles').innerHTML =
        '<b>' +
        esc(q.object + ' · ' + q.shape + ' · ' + q.d + ' × ' + q.l + ' mm') +
        '</b>' +
        apps
          .slice(1)
          .filter((a) => files[a])
          .map(
            (a) =>
              '<div class=fcTools>' +
              a +
              ' · ' +
              files[a].length +
              ' chars ' +
              (merge ? '' : btn('drop' + a, 'Unlink')) +
              '</div>',
          )
          .join('');
      if (!merge)
        for (const a of apps.slice(1))
          if (files[a])
            on('drop' + a, () => {
              delete files[a];
              preview();
            });
      $('fcPreview').innerHTML = r ? compare(r.files, files) : '';
    }
    function sides() {
      files = { ...r.files };
      $('fcSides').innerHTML =
        compare(r.files, other.files) +
        apps
          .filter((a) => r.files[a] !== other.files[a])
          .map(
            (a) =>
              `<label>${a}<select id="pick${a}">${[r, other].map((x) => '<option>' + esc(label(x)) + (x.files[a] ? ' · keep' : ' · absent') + '</option>').join('')}</select></label>`,
          )
          .join('');
      for (const a of apps)
        if ($('pick' + a))
          $('pick' + a).onchange = (e) => {
            const raw = [r, other][e.target.selectedIndex].files[a];
            if (raw) files[a] = raw;
            else delete files[a];
            preview();
          };
      preview();
    }
    if (merge) {
      sides();
      $('fcOther').onchange = (e) => {
        other = others[e.target.selectedIndex];
        sides();
      };
    }
    if ($('fcSource'))
      $('fcSource').onchange = (e) => {
        files.Gripform = e.target.selectedIndex ? pretty(p) : r.files.Gripform;
        preview();
      };
    if (!merge)
      on(
        'fcLink',
        async () => {
          const f = $('fcLink').files[0];
          if (!f) return;
          $('fcLink').value = '';
          if (f.size > 1048576) throw Error('Choose JSON up to 1 MB.');
          const raw = await f.text(),
            app = inspect(raw);
          if (app === 'Gripform')
            throw Error(
              'Open the grip in Projects first and choose Current editor.',
            );
          files[app] = raw;
          preview();
        },
        'onchange',
      );
    on('fcBack', () => (r ? detail(b, r) : home()));
    on('fcCommit', async () => {
      who = val('fcBy');
      if (!who || !val('fcNote') || (!r && !val('fcName')))
        throw Error('Enter a project name, maker alias and revision note.');
      await compute(design(files));
      const next = append(
        b || {
          format: 'FormCore',
          schema: 1,
          id: uid(),
          name: val('fcName'),
          revisions: [],
        },
        [r, other].filter(Boolean).map((x) => x.id),
        files,
        who,
        val('fcOwner'),
        val('fcStage'),
        val('fcNote'),
      );
      await store(next);
      detail(book, book.revisions.at(-1));
      notify('Revision saved locally.');
    });
    preview();
  }
  if (root.isConnected) home();
}
