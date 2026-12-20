import { build, start } from '../src/kernel.js';
import { base } from '../src/model.js';
import { collection, series, describe } from '../src/kit.js';
import { stl, plate, mf, arrange, zip, report } from '../src/files.js';
import fs from 'node:fs';
let total = 0;
for (let k = 1; k <= 9; k++) {
  await start();
  let files = { 'Evaluation.pdf': report(null, null, true) },
    parts = [],
    index = ['Number,Variable,Nominal width mm,Material,Mark'];
  for (let a of collection(base, k, 28, 4)) {
    try {
      let r = build(a),
        id = String(a.sample).padStart(2, '0');
      files[id + '.stl'] = stl(plate(a, r.parts));
      files[id + '.json'] = JSON.stringify(a);
      parts.push(
        ...r.parts.map((v) => ({
          ...v,
          name: id + '-' + v.name,
          stock: a.material,
        })),
      );
      index.push(
        [
          id,
          describe(a, k),
          a.d,
          a.material,
          r.parts[0].hi[2] > a.l + 0.4 ? 'raised' : 'file only',
        ].join(','),
      );
      total++;
    } catch (e) {
      console.log('FAIL', k, a.sample, e.message);
      process.exitCode = 1;
    }
  }
  files['Index.csv'] = index.join('\n');
  for (let stock of new Set(parts.map((a) => a.stock)))
    arrange(
      base,
      parts.filter((a) => a.stock === stock),
    ).forEach(
      (sheet, i) =>
        (files[stock + '-' + (i + 1) + '.3mf'] = mf(
          { ...base, material: stock },
          sheet,
        )),
    );
  fs.mkdirSync('examples/Discovery', { recursive: true });
  fs.writeFileSync(
    'examples/Discovery/' +
      k +
      '-' +
      series[k].split(' ·')[0].replaceAll(' ', '-') +
      '.zip',
    zip(files),
  );
  console.log(
    series[k],
    parts.length,
    index.filter((a) => a.includes('file only')).length,
    'unmarked',
  );
}
console.log(total);
