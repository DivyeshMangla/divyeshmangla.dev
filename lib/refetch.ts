/**
 * Runs inside the page itself, before any other file. A connection that drops loses every file on it at once,
 * and then nothing on the page would start, so this asks for each lost script, stylesheet and picture again.
 */
export const REFETCH = `(() => {
  const tries = {};
  const again = (e) => {
    const url = e.src || e.href, n = (tries[url] = (tries[url] || 0) + 1);
    if (n > 6) return;
    setTimeout(() => {
      if (e.tagName === 'IMG') return e.setAttribute('src', e.getAttribute('src'));
      const next = document.createElement(e.tagName);
      for (const a of e.attributes) next.setAttribute(a.name, a.value);
      e.replaceWith(next);
    }, 250 * 2 ** (n - 1));
  };
  const files = 'script[src^="/_next/"]:not([nomodule]), link[rel="stylesheet"], img';
  addEventListener('error', (event) => {
    const e = event.target;
    if (e instanceof Element && e.matches(files) && !e.onerror) again(e);
  }, true);
  addEventListener('load', () => {
    // files that were lost before this script could listen
    for (const e of document.querySelectorAll(files)) {
      const url = e.src || e.href;
      const lost = e.tagName === 'IMG' ? e.complete && !e.naturalWidth : !performance.getEntriesByName(url).some((f) => f.decodedBodySize);
      if (lost && !tries[url]) again(e);
    }
  });
})()`;
