function remoteLock(name, { mode = 'exclusive', signal }, action) {
  if (signal.aborted) return Promise.reject(signal.reason);
  const query = new URLSearchParams({ name, mode });
  const stream = new EventSource('api/projection-lock?' + query);
  const lease = new AbortController();
  return new Promise((resolve, reject) => {
    function close() {
      signal.removeEventListener('abort', abort);
      stream.close();
    }
    function abort() {
      lease.abort();
      close();
      reject(signal.reason ?? new Error('Connessione al server di proiezione interrotta.'));
    }
    signal.addEventListener('abort', abort, { once: true });
    stream.onerror = abort;
    stream.addEventListener('grant', async () => {
      try {
        resolve(await action(lease.signal));
      } catch (error) {
        reject(error);
      } finally {
        close();
      }
    }, { once: true });
  });
}

export async function projectionLocks(prefix, signal) {
  // GitHub Pages non ha il server Node. In quel caso si coordinano le finestre del browser.
  if (!location.hostname.endsWith('.github.io')) {
    const response = await fetch('api/ping', { cache: 'no-store', signal }).catch(() => null);
    if (response?.headers.get('X-Projection-Locks') === '1') return remoteLock;
  }
  if (navigator.locks) {
    return (name, options, action) =>
      navigator.locks.request(prefix + name, options, () => action(options.signal));
  }
  return null;
}
