// Collect mode, inside a page the person opened on a site they switched it on for. It waits until the page is on screen,
// then until its content has been still for a moment, and tells the extension once ("settled"); the extension decides
// whether the page may be saved. It reads nothing itself, changes nothing, and opens nothing.
//
// Still: no change to the page for STILL_MS, watched with a MutationObserver. A page that never stops moving (a clock, a
// live feed) is told once anyway after LONGEST_MS, marked as not settled. These two one-shot waits are the only ones in
// the extension; nothing repeats, and nothing runs after the page has been told. A page that changes its address without
// loading anew (choom.gg does) counts as a new page: the browser's own navigation event starts the wait again.
(() => {
  if (globalThis.nctClipperCollect) return;
  globalThis.nctClipperCollect = true;
  const STILL_MS = 1500;
  const LONGEST_MS = 15000;
  let round = 0;
  let told = '';
  const address = () => location.href.split('#')[0];
  const tell = (type, extra) => chrome.runtime.sendMessage({ to: 'background', type, ...extra }).catch(() => null);

  function whenOnScreen(then) {
    if (!document.prerendering && document.visibilityState === 'visible') return then();
    const look = () => {
      if (document.prerendering || document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', look);
      document.removeEventListener('prerenderingchange', look);
      then();
    };
    document.addEventListener('visibilitychange', look);
    document.addEventListener('prerenderingchange', look);
  }

  async function watch() {
    const mine = ++round;
    const url = address();
    if (url === told) return;
    const answer = await tell('ask');
    if (!answer || !answer.watch || mine !== round) return;
    let still = null;
    let longest = null;
    const end = (settled) => {
      observer.disconnect();
      clearTimeout(still);
      clearTimeout(longest);
      if (mine !== round || address() !== url || document.visibilityState !== 'visible') return;
      told = url;
      tell('settled', { still: settled });
    };
    const again = () => {
      clearTimeout(still);
      still = setTimeout(() => end(true), STILL_MS);
    };
    const observer = new MutationObserver(again);
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    longest = setTimeout(() => end(false), LONGEST_MS);
    again();
  }

  whenOnScreen(watch);
  if (globalThis.navigation) globalThis.navigation.addEventListener('currententrychange', () => whenOnScreen(watch));
})();
