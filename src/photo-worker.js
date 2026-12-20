import { detect, rectify, trace } from './optics.js';
onmessage = ({ data: { action, source, args } }) => {
  try {
    const result = { detect, rectify, trace }[action](source, ...args);
    postMessage({ result }, result?.data ? [result.data.buffer] : []);
  } catch (e) {
    postMessage({ error: e.message });
  }
};
