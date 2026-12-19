function delay(ms, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) { resolve(); return; }
    const timer = setTimeout(done, ms);
    function done() {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    }
    signal.addEventListener('abort', done, { once: true });
  });
}

async function remoteLock(name, { mode = 'exclusive', signal, order = 0 }, action) {
  if (signal.aborted) throw signal.reason;
  const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const lease = new AbortController();
  const abort = () => lease.abort(signal.reason);
  signal.addEventListener('abort', abort, { once: true });

  async function send(operation) {
    const release = operation === 'release';
    const query = new URLSearchParams({ name, mode, order, id, action: operation });
    const response = await fetch('api/projection-lock?' + query, {
      method: 'POST', keepalive: release || operation === 'renew',
      signal: release ? undefined : lease.signal,
    });
    if (!response.ok) throw new Error('Coordinamento delle proiezioni non disponibile.');
    return response.text();
  }

  try {
    while (await send('acquire') !== 'granted') await delay(350, lease.signal);
    if (lease.signal.aborted) throw lease.signal.reason;
    // Interrompe l'audio prima che il server possa assegnare un turno scaduto.
    let deadline = setTimeout(() => lease.abort(), 15000);
    try {
      return await Promise.race([
        action(lease.signal),
        (async () => {
          while (!lease.signal.aborted) {
            await delay(4000, lease.signal);
            if (lease.signal.aborted) return;
            if (await send('renew') !== 'granted') throw new Error('Turno di proiezione scaduto.');
            clearTimeout(deadline);
            deadline = setTimeout(() => lease.abort(), 15000);
          }
        })(),
      ]);
    } finally {
      clearTimeout(deadline);
    }
  } finally {
    signal.removeEventListener('abort', abort);
    lease.abort();
    await send('release').catch(() => {});
  }
}

export async function projectionLocks(prefix, signal) {
  // GitHub Pages coordina le finestre aperte nello stesso browser.
  if (!location.hostname.endsWith('.github.io')) {
    const response = await fetch('api/ping', { cache: 'no-store', signal }).catch(() => null);
    if (response?.headers.get('X-Projection-Locks') === '2') return remoteLock;
  }
  if (navigator.locks) {
    return (name, options, action) =>
      navigator.locks.request(prefix + name, { mode: options.mode, signal: options.signal }, () => action(options.signal));
  }
  return null;
}
