import crypto from "node:crypto";

const DEFAULT_DEV_SECRET = "anchorpass-local-dev-secret-change-in-production";

function getAppSecret(): string {
  return (process.env.APP_SECRET || "").trim() || DEFAULT_DEV_SECRET;
}

export function sha256Hex(value: string, scope = "anchorpass"): string {
  return crypto
    .createHash("sha256")
    .update(`${scope}:${getAppSecret()}:${value.trim().toLowerCase()}`)
    .digest("hex");
}

export function randomToken(prefix: string, bytes = 12): string {
  return `${prefix}${crypto.randomBytes(bytes).toString("base64url")}`;
}

export function generateSixDigitOtp(): string {
  return String(crypto.randomInt(100_000, 1_000_000));
}

export function encryptSecretField(plain: string): string {
  const key = crypto.createHash("sha256").update(`enc:${getAppSecret()}`).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${enc.toString("base64url")}`;
}

export function decryptSecretField(encoded: string): string | null {
  try {
    const [ivB64, tagB64, dataB64] = encoded.split(".");
    if (!ivB64 || !tagB64 || !dataB64) return null;
    const key = crypto.createHash("sha256").update(`enc:${getAppSecret()}`).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64url"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataB64, "base64url")), decipher.final()]);
    return dec.toString("utf8");
  } catch {
    return null;
  }
}

export function signPayloadToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getAppSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyPayloadToken<T extends Record<string, unknown>>(token: string): T | null {
  try {
    const [body, sig] = token.split(".");
    if (!body || !sig) return null;
    const expected = crypto.createHmac("sha256", getAppSecret()).update(body).digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { exp?: number };
    if (typeof parsed.exp === "number" && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}
