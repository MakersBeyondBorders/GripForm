// FormCore 1. Projects travel with their complete ancestry. All IDs are opaque.
export const stages = [
  'Design',
  'Review',
  'Fabrication',
  'Trial',
  'Rework',
  'Closed',
];
export const apps = ['Gripform', 'Frameform', 'BrailleForm'];
export const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
const assert = (ok, msg = 'Invalid FormCore data') => {
  if (!ok) throw Error(msg);
};
const text = (s, n) => typeof s === 'string' && s.length <= n;
const key = (s) => text(s, 24) && /^[0-9a-f]{24}$/.test(s);
const json = JSON.stringify;
export function inspect(raw) {
  assert(text(raw, 1048576), 'Choose native project JSON up to 1 MB.');
  const a = JSON.parse(raw);
  if (
    a?.app === 'Frameform' &&
    [1, 2, 3].includes(a.schema) &&
    a.units === 'mm' &&
    [a.design?.width, a.design?.height, a.design?.bridge].every(Number.isFinite)
  )
    return 'Frameform';
  if ([1, 2].includes(a?.schema)) {
    if (Array.isArray(a.objects) && typeof a.text === 'string')
      return 'BrailleForm';
    if (
      typeof a.object === 'string' &&
      typeof a.mount === 'string' &&
      [a.w, a.h, a.d, a.l].every(Number.isFinite)
    )
      return 'Gripform';
  }
  throw Error(
    'Expected native Gripform, Frameform or BrailleForm project JSON.',
  );
}
export function check(book) {
  assert(
    book?.format === 'FormCore' &&
      book.schema === 1 &&
      key(book.id) &&
      text(book.name, 72) &&
      book.name.trim() &&
      Array.isArray(book.revisions) &&
      book.revisions.length > 0,
  );
  assert(
    book.revisions.length <= 200 &&
      new TextEncoder().encode(json(book)).length <= 12000000,
    'Project limit reached. Start a fresh project from the chosen revision.',
  );
  const ids = new Set();
  for (const r of book.revisions) {
    assert(
      key(r.id) &&
        !ids.has(r.id) &&
        Array.isArray(r.parents) &&
        r.parents.length < 3 &&
        new Set(r.parents).size === r.parents.length &&
        r.parents.every((id) => ids.has(id)) &&
        !!ids.size === !!r.parents.length,
      'Invalid or missing revision ancestry.',
    );
    assert(
      text(r.time, 30) &&
        Number.isFinite(Date.parse(r.time)) &&
        stages.includes(r.stage) &&
        text(r.by, 48) &&
        r.by.trim() &&
        text(r.owner, 48) &&
        text(r.note, 500) &&
        r.note.trim(),
    );
    assert(
      r.files?.Gripform &&
        Object.keys(r.files).every(
          (k) => apps.includes(k) && inspect(r.files[k]) === k,
        ),
      'Invalid project attachment.',
    );
    ids.add(r.id);
  }
  return book;
}
export function heads(book) {
  const used = new Set(book.revisions.flatMap((r) => r.parents));
  return book.revisions.filter((r) => !used.has(r.id));
}
export function combine(a, b) {
  check(b);
  if (!a) return b;
  assert(
    a.id === b.id && a.name === b.name,
    'Project identity conflict. Original kept.',
  );
  const map = new Map(a.revisions.map((r) => [r.id, r]));
  for (const r of b.revisions) {
    assert(
      !map.has(r.id) || json(map.get(r.id)) === json(r),
      'Revision identity conflict. Original kept.',
    );
    map.set(r.id, r);
  }
  return check({ ...a, revisions: [...map.values()] });
}
export function append(book, parents, files, by, owner, stage, note) {
  return check({
    ...book,
    revisions: [
      ...book.revisions,
      {
        id: uid(),
        parents,
        time: new Date().toISOString(),
        by,
        owner,
        stage,
        note,
        files,
      },
    ],
  });
}
export function diff(a, b) {
  const changes = [];
  for (const app of apps) {
    if (a[app] === b[app]) continue;
    if (!a[app] || !b[app]) {
      changes.push([app, a[app] ? 'Linked' : '—', b[app] ? 'Linked' : '—']);
      continue;
    }
    const project = (raw) => {
      const p = JSON.parse(raw);
      return app === 'Frameform' ? p.design : p;
    };
    const x = project(a[app]),
      y = project(b[app]);
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      if (json(x[k]) !== json(y[k]))
        changes.push([app + ' · ' + k, json(x[k]) ?? '—', json(y[k]) ?? '—']);
    }
  }
  return changes;
}
