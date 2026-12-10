const encoder = new TextEncoder();
const PBKDF2_ITERATIONS = 310000;
const LEGACY_PASSWORD_SALT = "atrium-pwd-salt";

async function key(): Promise<CryptoKey> {
  const SECRET = process.env.AUTH_SECRET;
  if (!SECRET) {
    throw new Error("AUTH_SECRET is required");
  }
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
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), { name: "PBKDF2" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-512" }, key, 512);
  const hash = Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `pbkdf2-sha512$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${hash}`;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (hash.startsWith("pbkdf2-sha512$")) {
    const [, iterationsText, saltText, expectedHash] = hash.split("$");
    const iterations = Number(iterationsText);
    if (!Number.isSafeInteger(iterations) || iterations < 1) return false;
    const saltBuffer = fromBase64(saltText);
    const salt = new Uint8Array(saltBuffer);
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), { name: "PBKDF2" }, false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-512" }, key, 512);
    const actualHash = Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
    return actualHash === expectedHash;
  }

  const legacySalt = encoder.encode(LEGACY_PASSWORD_SALT);
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), { name: "PBKDF2" }, false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: legacySalt, iterations: 10000, hash: "SHA-512" }, key, 512);
  const legacyHash = Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return legacyHash === hash;
}

export function isPasswordHashCurrent(hash: string): boolean {
  return hash.startsWith("pbkdf2-sha512$");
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
