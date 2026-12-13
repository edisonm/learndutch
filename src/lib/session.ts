export const SESSION_COOKIE = "learndutch_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export type Session = {
  /** Internal user id (not the username). */
  u: string;
  /** User session version; a mismatch revokes the session. */
  sv: number;
  /** Issued at, milliseconds since epoch. */
  iat: number;
  exp: number;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createSessionToken(
  userId: string,
  sessionVersion: number,
  secret: string,
): Promise<string> {
  const now = Date.now();
  const payload = toBase64Url(
    encoder.encode(JSON.stringify({ u: userId, sv: sessionVersion, iat: now, exp: now + SESSION_MAX_AGE * 1000 })),
  );
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), encoder.encode(payload));
  return `${payload}.${toBase64Url(new Uint8Array(signature))}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string | undefined,
): Promise<Session | null> {
  if (!token || !secret) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const valid = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(secret),
    fromBase64Url(signature),
    encoder.encode(payload),
  );
  if (!valid) return null;

  try {
    const data = JSON.parse(decoder.decode(fromBase64Url(payload))) as Partial<Session>;
    if (typeof data.u !== "string" || !data.u) return null;
    if (typeof data.sv !== "number" || !Number.isInteger(data.sv)) return null;
    if (typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    return {
      u: data.u,
      sv: data.sv,
      iat: typeof data.iat === "number" ? data.iat : 0,
      exp: data.exp,
    };
  } catch {
    return null;
  }
}
