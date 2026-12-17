// Phiên đăng nhập đơn giản: cookie "role.expiry.signature" ký HMAC-SHA256.
// Dùng Web Crypto nên chạy được cả trong middleware (edge).
export type Role = "admin" | "viewer";
export const COOKIE = "bupsen_session";

function secret(): string {
  return process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || "bupsen-dev-secret";
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signSession(role: Role, days = 60): Promise<string> {
  const exp = Date.now() + days * 86400_000;
  const data = `${role}.${exp}`;
  return `${data}.${await hmac(data)}`;
}

export async function verifySession(token: string | undefined): Promise<Role | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [role, exp, sig] = parts;
  if (role !== "admin" && role !== "viewer") return null;
  if (Number(exp) < Date.now()) return null;
  const expected = await hmac(`${role}.${exp}`);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0 ? (role as Role) : null;
}
