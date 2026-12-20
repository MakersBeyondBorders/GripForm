const db = new Promise((resolve, reject) => {
  let req = indexedDB.open('Gripform1', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('store');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
export async function local(key, value) {
  let store = (await db)
    .transaction('store', value === undefined ? 'readonly' : 'readwrite')
    .objectStore('store');
  return new Promise((resolve, reject) => {
    let req =
      value === undefined
        ? store.get(key)
        : value === null
          ? store.delete(key)
          : store.put(value, key);
    store.transaction.oncomplete = () => resolve(req.result);
    store.transaction.onabort = () =>
      reject(Error('Local save failed. Export JSON.'));
  });
}

// Serialize read/merge/write across tabs in the same origin.
export async function updateBooks(merge) {
  const database = await db;
  return new Promise((resolve, reject) => {
    const tx = database.transaction('store', 'readwrite'),
      store = tx.objectStore('store'),
      req = store.get('formcore1');
    let result;
    req.onsuccess = () => {
      try {
        result = merge(req.result || []);
        store.put(result, 'formcore1');
      } catch (e) {
        reject(e);
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () =>
      reject(Error('Could not save locally. Check available storage.'));
  });
}
