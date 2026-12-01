// A service worker cannot hold a file for the downloads to read, so this page does, for as long as one save takes.
chrome.runtime.onMessage.addListener((msg, sender, answer) => {
  if (sender.id !== chrome.runtime.id || msg?.to !== 'offscreen') return;
  answer({ url: URL.createObjectURL(new Blob([msg.json], { type: 'application/json' })) });
});
