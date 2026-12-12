/** URL-safe random id (not cryptographically unique across space/time, used for file paths). */
export function randomId(length = 20): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

/** Human-friendly invitation code, e.g. `FAM-4K9X-2QPL`. */
export function invitationCode(prefix = "FAM"): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const seg = (n: number) => {
    const bytes = new Uint8Array(n);
    crypto.getRandomValues(bytes);
    let s = "";
    for (let i = 0; i < n; i++) s += alphabet[bytes[i] % alphabet.length];
    return s;
  };
  return `${prefix}-${seg(4)}-${seg(4)}`;
}

/** Deterministic direct-conversation id for two user ids. */
export function directConversationId(a: string, b: string): string {
  return ["dm", ...[a, b].sort()].join("_");
}
