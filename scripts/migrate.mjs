// Chạy "prisma migrate deploy" bằng kết nối trực tiếp (không qua pooler).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { directUrl } from "./db-env.mjs";

if (existsSync(".env")) process.loadEnvFile(".env"); // chạy trên máy

const url = directUrl();
if (!url) {
  console.error(
    "\n❌ Không tìm thấy URL database. Trên Vercel: Storage → Neon → Connect Project (tích cả Production và Preview),\n" +
      "   hoặc tự thêm biến DATABASE_URL trong Settings → Environment Variables.\n",
  );
  process.exit(1);
}
const r = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url },
});
process.exit(r.status ?? 1);
