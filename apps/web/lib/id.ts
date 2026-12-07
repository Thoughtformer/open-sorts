/**
 * Generates collision-resistant non-security local identifiers that work in BOTH
 * secure contexts (HTTPS, localhost, Workers, Node) AND non-loopback HTTP LAN
 * previews (where `window.isSecureContext === false` and `crypto.randomUUID` is absent).
 *
 * Do NOT use this for cryptographic secrets, session tokens, or auth nonces.
 */
export function createLocalUuid(): string {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (c && typeof c.randomUUID === "function") {
    return c.randomUUID();
  }
  if (c && typeof c.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    c.getRandomValues(bytes);
    // RFC 4122 version 4 & variant 1 bits
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
    return [
      hex.slice(0, 4).join(""),
      hex.slice(4, 6).join(""),
      hex.slice(6, 8).join(""),
      hex.slice(8, 10).join(""),
      hex.slice(10, 16).join(""),
    ].join("-");
  }
  // Last-resort fallback for minimal environments without Web Crypto
  const timePart = Date.now().toString(16).padStart(12, "0").slice(-12);
  const randHex = (len: number) => {
    let out = "";
    while (out.length < len) {
      out += Math.floor(Math.random() * 0x10000)
        .toString(16)
        .padStart(4, "0");
    }
    return out.slice(0, len);
  };
  return `${randHex(8)}-${randHex(4)}-4${randHex(3)}-a${randHex(3)}-${timePart}`;
}

export function createPrefixedId(prefix: string, sliceLength = 12): string {
  const raw = createLocalUuid();
  return `${prefix}-${sliceLength > 0 ? raw.slice(0, sliceLength) : raw}`;
}
