import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  append,
  combine,
  check,
  heads,
  uid,
  diff,
  inspect,
} from '../src/formcore.js';
let files = { Gripform: readFileSync('examples/Pencil.json', 'utf8') };
const root = append(
  { format: 'FormCore', schema: 1, id: uid(), name: 'Workshop', revisions: [] },
  [],
  files,
  'A',
  '',
  'Design',
  'Start',
);
const first = root.revisions[0].id;
let a = append(root, [first], files, 'B', 'C', 'Review', 'First branch');
let b = append(
  root,
  [first],
  { Gripform: readFileSync('examples/Jacket.json', 'utf8') },
  'C',
  'B',
  'Trial',
  'Second branch',
);
const merged = combine(a, b);
assert.equal(heads(merged).length, 2);
assert.deepEqual(combine(merged, b), merged);
assert(diff(a.revisions[1].files, b.revisions[1].files).length > 0);
assert.equal(
  heads(
    append(
      merged,
      heads(merged).map((r) => r.id),
      files,
      'D',
      '',
      'Review',
      'Keep original',
    ),
  ).length,
  1,
);
const conflict = structuredClone(a);
conflict.revisions[1].note = 'Changed';
assert.throws(() => combine(a, conflict));
for (const patch of [
  { parents: [uid()] },
  { files: {} },
  { stage: 'bad' },
  { id: first },
  { by: '' },
]) {
  const invalid = structuredClone(a);
  Object.assign(invalid.revisions[1], patch);
  assert.throws(() => check(invalid));
}
assert.throws(() => inspect('{"schema":2}'));
console.log(
  'PASS · branches, duplicate import, conflicts, resolution, ancestry, native format and required fields',
);
