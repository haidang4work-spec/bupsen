import { cookies } from "next/headers";
import { COOKIE, verifySession, type Role } from "./session";

export async function getRole(): Promise<Role | null> {
  const c = await cookies();
  return verifySession(c.get(COOKIE)?.value);
}

export async function requireAdmin(): Promise<void> {
  if ((await getRole()) !== "admin") throw new Error("Chỉ người quản lý mới được thay đổi dữ liệu.");
}
