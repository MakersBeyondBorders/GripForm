import { start, build, jig } from './kernel.js';
let ready = start(Uint8Array.from(atob(WASM), (c) => c.charCodeAt(0)));
onmessage = async ({ data }) => {
  try {
    await ready;
    postMessage(data.task === 'jig' ? jig(data) : build(data));
  } catch (e) {
    postMessage({ error: e.message || 'Model failed. Simplify geometry.' });
  }
};
