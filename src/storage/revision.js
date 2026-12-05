// The Web Lock serializes writers. IndexedDB holds one checkpoint, which can
// also carry an update awaiting its localStorage write or final confirmation.
const databaseName = 'groooovy-witch:record-revision:v1';
const checkpointKey = 'last-write';

export function createRecordId(cryptoApi = globalThis.crypto) {
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID();
  if (typeof cryptoApi?.getRandomValues !== 'function') return undefined;
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function createRevisionGuard() {
  let connection;
  function open() {
    return connection ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore('metadata');
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(new Error('Record checkpoint unavailable'));
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => { database.close(); connection = undefined; };
        resolve(database);
      };
    }).catch(error => { connection = undefined; throw error; });
  }
  async function transaction(mode, run) {
    const database = await open();
    return new Promise((resolve, reject) => {
      const transaction = mode === 'readwrite' ? database.transaction('metadata', mode, { durability: 'strict' })
        : database.transaction('metadata', mode);
      const request = run(transaction.objectStore('metadata'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }
  return {
    read: () => transaction('readonly', store => store.get(checkpointKey)),
    write: checkpoint => transaction('readwrite', store => store.put(checkpoint, checkpointKey)),
    next: createRecordId,
  };
}
