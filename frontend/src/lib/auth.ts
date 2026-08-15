const SECRET = process.env.AUTH_SECRET || "atrium-dev-secret-change-in-production";
const encoder = new TextEncoder();

async function key(): Promise<CryptoKey> {
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(SECRET));
  return crypto.subtle.importKey("raw", hash, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function toBase64(buf: ArrayBuffer | Uint8Array): string {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return btoa(String.fromCharCode(...u8)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function fromBase64(s: string): ArrayBuffer {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer as ArrayBuffer;
}

export interface SessionPayload {
  id: string;
  name: string;
  role: string;
  exp: number;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = encoder.encode("atrium-pwd-salt");
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), { name: "PBKDF2" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 10000, hash: "SHA-512" }, key, 512);
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return (await hashPassword(password)) === hash;
}

export async function signToken(payload: Omit<SessionPayload, "exp">): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + 86400;
  const data = toBase64(encoder.encode(JSON.stringify({ ...payload, exp })));
  const sig = toBase64(new Uint8Array(await crypto.subtle.sign("HMAC", await key(), encoder.encode(data))));
  return `${data}.${sig}`;
}

export function requireRole(user: { role: string } | null, allowed: string[]): boolean {
  return user !== null && allowed.includes(user.role);
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  try {
    const valid = await crypto.subtle.verify("HMAC", await key(), fromBase64(sig), encoder.encode(data));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64(data))) as SessionPayload;
    if (payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}
