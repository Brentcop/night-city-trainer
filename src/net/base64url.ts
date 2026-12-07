// Bytes as base64url (no padding), and back. One copy for the live codes (webrtc.ts, which re-exports it for
// relayTransport.ts and the tests) and the turn packets (packet.ts); until 2026-12-07 each had its own
// (REVIEW_2026-12-07-code finding 5). profileShare.ts keeps its own on purpose. Pure, no imports.

/** Bytes as base64url, no padding. */
export const b64url = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** base64url (padded or not) back to bytes; throws on a character that is not base64. */
export const unb64url = (s: string) => {
  const t = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) out[i] = t.charCodeAt(i);
  return out;
};
