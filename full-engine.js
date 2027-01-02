/* =========================================================================
   KnightReview — The full Stockfish 19: an optional download, for computers only
   ========================================================================= */
// It is stored apart from the app's own files, so a new version of the app doesn't download it again.
(function () {
  const STORE = 'knightreview-full-19.0.2'; // also in sw.js, which keeps it when it clears old versions
  const NAME = 'Stockfish 19 full';
  const SCRIPT = 'stockfish-19-single.js', WASM = 'stockfish-19-single.wasm';
  const SIZE = 99169054, SHA256 = '991bede2f253ebb08ff01fcc48270f4b9c8e66b12d5bd5f8d6f52eb3e3b3a740';
  const STALL_MS = 30000; // give up when nothing arrives for this long

  let saved = false;      // is it stored on this device?
  let download = null;    // { abort, pct } while it is being downloaded
  let problem = '';       // why the last download failed, or why Lite runs instead
  let urls = null;        // the stored files, as addresses a worker can load

  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

  const found = (async () => {
    try {
      if (!await caches.has(STORE)) return;
      const store = await caches.open(STORE);
      saved = !!await store.match(SCRIPT) && !!await store.match(WASM);
    } catch (_) {}
  })();

  const wanted = () => isComputer() && state.settings.engine === 'full' && saved;

  // The address for a worker: its script, then the engine file after the #
  async function address() {
    urls ||= (async () => {
      const store = await caches.open(STORE);
      const [script, wasm] = await Promise.all([SCRIPT, WASM].map(async f => URL.createObjectURL(await (await store.match(f)).blob())));
      return { script, wasm };
    })().catch(err => { urls = null; throw err; });
    const { script, wasm } = await urls;
    return script + '#' + encodeURIComponent(wasm);
  }

  async function fetchWasm(mine) {
    let stall;
    const alive = () => { clearTimeout(stall); stall = setTimeout(() => mine.abort.abort(), STALL_MS); };
    try {
      alive();
      const res = await fetch(WASM, { cache: 'no-store', signal: mine.abort.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const bytes = new Uint8Array(SIZE), reader = res.body.getReader();
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (got + value.length > SIZE) throw new Error('Wrong file');
        bytes.set(value, got);
        got += value.length;
        alive();
        const pct = Math.floor(got / SIZE * 100);
        if (pct !== mine.pct) { mine.pct = pct; render(); }
      }
      if (got !== SIZE || hex(await crypto.subtle.digest('SHA-256', bytes)) !== SHA256) throw new Error('Wrong file');
      return bytes;
    } finally { clearTimeout(stall); }
  }

  async function start() {
    const mine = download = { abort: new AbortController(), pct: 0, cancelled: false };
    problem = '';
    render();
    try {
      const script = await fetch(SCRIPT, { cache: 'no-store', signal: mine.abort.signal });
      if (!script.ok) throw new Error('HTTP ' + script.status);
      const text = await script.text(), bytes = await fetchWasm(mine);
      if (mine.cancelled) return;
      const store = await caches.open(STORE);
      await store.put(SCRIPT, new Response(text, { headers: { 'Content-Type': 'text/javascript' } }));
      await store.put(WASM, new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } }));
      if (mine.cancelled) return void await caches.delete(STORE);
      saved = true;
      choose('full');
      showToast('The full engine is ready. It is used from the next review.');
      // Ask the browser not to clear it when the disk fills up
      try { navigator.storage.persist().catch(() => {}); } catch (_) {}
    } catch (err) {
      if (mine.cancelled) return;
      console.warn('The full engine could not be downloaded', err);
      caches.delete(STORE).catch(() => {});
      problem = err.name === 'QuotaExceededError' ? 'There is not enough space on this computer for the full engine.'
        : 'The download did not finish. Choose Full to try again.';
    } finally {
      if (download === mine) { download = null; render(); }
    }
  }

  function cancel() {
    if (!download) return;
    download.cancelled = true;
    download.abort.abort();
    download = null;
    render();
  }

  function choose(engine) {
    state.settings.engine = engine;
    saveJsonLS(LS_SETTINGS_KEY, state.settings);
    render();
  }

  async function remove() {
    saved = false;
    problem = '';
    choose('lite');
    const old = urls;
    urls = null;
    await caches.delete(STORE).catch(() => {});
    // A review that is running may still start copies from it, so let go of it only when none is
    const release = () => state.isAnalyzing ? setTimeout(release, 5000) : old && old.then(u => { URL.revokeObjectURL(u.script); URL.revokeObjectURL(u.wasm); }, () => {});
    release();
  }

  function render() {
    const box = document.getElementById('fullEngineSetting');
    box.classList.toggle('hidden', !isComputer());
    const on = wanted();
    box.querySelectorAll('[data-engine]').forEach(btn => btn.classList.toggle('active', btn.dataset.engine === (on ? 'full' : 'lite')));
    const memory = (.2 + engineCopies() * .33).toFixed(1);
    document.getElementById('fullEngineStatus').textContent = download
      ? (download.pct < 100 ? `Downloading the full engine: ${download.pct}% of 95 MB. Lite is used until it is ready.` : 'Checking the download...')
      : problem || (on ? `The full engine is used from the next review. At this review speed it needs about ${memory} GB of memory.`
        : saved ? 'The full engine is saved on this computer. Choose Full to use it.'
          : 'Full is stronger, but reviews take longer. It is a 95 MB download, once.');
    const btn = document.getElementById('btnFullEngine');
    btn.textContent = download ? 'Cancel download' : 'Delete download';
    btn.classList.toggle('hidden', !download && !saved);
  }

  window.fullEngine = {
    NAME, render,
    // The engine to try first, or nothing if Lite is chosen
    async choice() { await found; return wanted() ? [[address, NAME]] : []; },
    // It was chosen and is stored, but would not start here
    failed() {
      problem = 'The full engine could not start, so Lite is used. A lower review speed needs less memory.';
      render();
      showToast('The full engine could not start, so Lite is used.');
    }
  };

  window.addEventListener('load', () => {
    document.querySelectorAll('#fullEngineSetting [data-engine]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.dataset.engine === 'lite') { cancel(); problem = ''; return choose('lite'); }
      if (saved) { problem = ''; choose('full'); } else if (!download) start();
    }));
    document.getElementById('btnFullEngine').addEventListener('click', () => download ? cancel() : remove());
    found.then(render);
  });
})();
