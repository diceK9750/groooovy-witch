// A Web Lock serializes writers. The checkpoint prevents a renderer with a
// stale localStorage cache from using an older revision inside that lock.
const databaseName = 'groooovy-witch:record-revision:v1';
const checkpointKey = 'last-write';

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
    });
  }
  async function transaction(mode, run) {
    const database = await open();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction('metadata', mode);
      const request = run(transaction.objectStore('metadata'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
  }
  return {
    read: () => transaction('readonly', store => store.get(checkpointKey)),
    write: revision => transaction('readwrite', store => revision === undefined
      ? store.delete(checkpointKey) : store.put(revision, checkpointKey)),
    next: () => crypto.randomUUID(),
  };
}
