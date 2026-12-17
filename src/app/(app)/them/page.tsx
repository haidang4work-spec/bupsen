import Link from "next/link";
import { moreLinks } from "@/components/links";
import { logout } from "../../actions";
import { getRole } from "@/lib/auth";

export default async function Page() {
  const role = await getRole();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Thêm</h1>
      <ul className="card divide-y divide-stone-100">
        {moreLinks.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="flex items-center justify-between px-4 py-3.5 font-medium">
              {l.label} <span className="text-stone-300">›</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/cong-khai" target="_blank" className="flex items-center justify-between px-4 py-3.5 font-medium">
            Trang đóng góp công khai (QR) <span className="text-stone-300">›</span>
          </Link>
        </li>
      </ul>
      <form action={logout}>
        <button className="btn-ghost w-full">Đăng xuất ({role === "admin" ? "Người quản lý" : "Chỉ xem"})</button>
      </form>
    </div>
  );
}
