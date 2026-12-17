import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifySession } from "@/lib/session";

const PUBLIC = ["/dang-nhap", "/cong-khai", "/api/bien-lai", "/api/qr", "/_next", "/favicon", "/icon", "/manifest"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();
  const role = await verifySession(req.cookies.get(COOKIE)?.value);
  if (!role) {
    const url = req.nextUrl.clone();
    url.pathname = "/dang-nhap";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/static|_next/image|.*\\.(?:png|jpg|svg|ico|webmanifest)$).*)"] };
