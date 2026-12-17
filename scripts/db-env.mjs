// Neon/Vercel đặt tên biến môi trường khác nhau tuỳ cách kết nối.
// File này tìm URL database theo các tên phổ biến (kể cả có tiền tố, vd. STORAGE_DATABASE_URL).
const env = process.env;

function find(names) {
  for (const n of names) if (env[n]) return env[n];
  // tên có tiền tố tuỳ chọn, vd. "BUPSEN_DATABASE_URL"
  for (const n of names) {
    const k = Object.keys(env).find((key) => key.endsWith("_" + n) && env[key]);
    if (k) return env[k];
  }
  return undefined;
}

export function pooledUrl() {
  return find(["DATABASE_URL", "POSTGRES_PRISMA_URL", "POSTGRES_URL"]);
}

export function directUrl() {
  return find(["DATABASE_URL_UNPOOLED", "POSTGRES_URL_NON_POOLING", "DATABASE_URL_NON_POOLING"]) ?? pooledUrl();
}
