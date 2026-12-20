import fs from 'node:fs';
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
const read = (f) => fs.readFileSync(f, 'utf8'),
  data = (f) => fs.readFileSync(f).toString('base64'),
  out = (k, v) => fs.writeFileSync('gripform/' + k, v);
const bundle = async (name, define) =>
  (
    await build({
      entryPoints: ['src/' + name + '.js'],
      bundle: true,
      write: false,
      minify: true,
      define,
      external: ['node:*', 'fs', 'path', 'module'],
      legalComments: 'inline',
    })
  ).outputFiles[0].text;
let worker = await bundle('worker', {
  WASM: JSON.stringify(data('node_modules/manifold-3d/manifold.wasm')),
});
let optics = await bundle('photo-worker', {});
let app = await bundle('app', {
  PHOTO_WORKER: JSON.stringify(optics),
  WORKER: JSON.stringify(worker),
});
let html = read('src/index.html')
  .replace(
    '</html>',
    () =>
      '<template id=third-party>' +
      fs
        .readdirSync('notices')
        .map(
          (f) =>
            f +
            '\n' +
            read('notices/' + f)
              .replaceAll('&', '&amp;')
              .replaceAll('<', '&lt;'),
        )
        .join('\n') +
      '</template></html>',
  )
  .replaceAll('ICON', 'data:image/svg+xml;base64,' + data('src/icon.svg'))
  .replace('CSS', () => read('src/style.css'))
  .replace('JS', () => app.replace(/<\/script/gi, '<\\/script'));
out(
  'index.html',
  html.replace(
    '<title>',
    '<link rel="manifest" href="./app.webmanifest"><title>',
  ),
);
fs.writeFileSync('Gripform-Offline.html', html);
out(
  'app.webmanifest',
  JSON.stringify({
    name: 'Gripform',
    short_name: 'Gripform',
    start_url: './',
    display: 'standalone',
    theme_color: '#105448',
    background_color: '#f5f7f5',
    icons: [192, 512].map((n) => ({
      src: n + '.png',
      sizes: n + 'x' + n,
      type: 'image/png',
    })),
  }),
);
out(
  'sw.js',
  `const cache='gripform-${createHash('sha256').update(html).digest('hex').slice(0, 12)}'
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./','./index.html','./app.webmanifest','./192.png','./512.png'])).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('gripform-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(cache).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)))}`,
);
