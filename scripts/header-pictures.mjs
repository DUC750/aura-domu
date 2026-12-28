// Runs inside the demo page (also reaches into the phone frame). Waits until every visible header picture is
// loaded and decoded, because a screenshot taken earlier shows an empty header.
// `expected` = this tab must have a header picture. Returns '' when ready, otherwise what is wrong.
export async function headerPicturesReady(expected, timeout = 15000) {
  const sleep = ms => new Promise(done => setTimeout(done, ms));
  const find = root => [...root.querySelectorAll('*')].flatMap(el => [
    ...(el.matches('img[data-header-img], .scene-placeholder, .heat-live, .scene-live') && el.getClientRects().length ? [el] : []),
    ...(el.shadowRoot ? find(el.shadowRoot) : []),
    ...(el.localName === 'iframe' && el.contentDocument ? find(el.contentDocument) : []),
  ]);
  const end = Date.now() + timeout;
  let problem = '';
  do {
    // A moving picture is drawn inside an SVG (.heat-live while it heats, .scene-live in the other tabs): decode() below checks the file it uses.
    const pictures = find(document).map(el => el.matches('.heat-live, .scene-live') ? Object.assign(new Image(), {src: el.querySelector('image').href.baseVal}) : el);
    // Aura puts an empty .scene-placeholder where a picture failed to load; it does not come back by itself.
    if (pictures.some(el => el.localName !== 'img')) return 'header picture failed to load';
    const waiting = pictures.filter(img => img.isConnected && (!img.complete || !img.naturalWidth));
    problem = waiting.length ? `not loaded: ${waiting.map(img => img.src.split('/').pop()).join(', ')}`
      : expected && !pictures.length ? 'no header picture on the page' : '';
    if (!problem) {
      try { await Promise.all(pictures.map(img => img.decode())); return ''; }
      catch { problem = 'header picture could not be decoded'; }
    }
    await sleep(100);
  } while (Date.now() < end);
  return problem;
}
