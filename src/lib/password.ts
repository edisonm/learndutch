import { scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, n, r, p, salt, hash] = stored.split(":");
  if (algorithm !== "scrypt" || !n || !r || !p || !salt || !hash) return false;

  const N = Number(n);
  const rValue = Number(r);
  const pValue = Number(p);
  if (!Number.isInteger(N) || !Number.isInteger(rValue) || !Number.isInteger(pValue)) return false;
  if (N < 1024 || N > 1 << 20 || rValue < 1 || pValue < 1) return false;

  const saltBuffer = Buffer.from(salt, "base64");
  const expected = Buffer.from(hash, "base64");
  if (expected.length === 0) return false;

  const derived = (await scryptAsync(password, saltBuffer, expected.length, {
    N,
    r: rValue,
    p: pValue,
    maxmem: 64 * 1024 * 1024,
  })) as Buffer;

  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
