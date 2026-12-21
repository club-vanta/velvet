/** Decodes a base64url string (the VAPID public key) into bytes. */
export function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** True when a subscription's `applicationServerKey` is the given base64url key. */
export function sameKey(buffer: ArrayBuffer | null, key: string): boolean {
  if (!buffer) return false;
  const have = new Uint8Array(buffer);
  const want = base64UrlToBytes(key);
  return have.length === want.length && have.every((b, i) => b === want[i]);
}
