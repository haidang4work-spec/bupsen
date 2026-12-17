"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { moreLinks } from "./links";

const items = [
  { href: "/", label: "Tổng quan", icon: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10" },
  { href: "/bang", label: "Bảng tháng", icon: "M4 5h16v14H4zM4 10h16M4 15h16M10 5v14" },
  { href: "/nhap", label: "Ghi nhận", icon: "M12 5v14M5 12h14", main: true },
  { href: "/dot", label: "Từ thiện", icon: "M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z" },
  { href: "/them", label: "Thêm", icon: "M5 7h14M5 12h14M5 17h14" },
];

const more = moreLinks;

function active(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 backdrop-blur md:hidden pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-5">
        {items.map((it) => {
          const on = active(path, it.href) || (it.href === "/them" && more.some((m) => active(path, m.href)));
          return (
            <li key={it.href}>
              <Link href={it.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${on ? "text-lotus-600" : "text-stone-500"}`}>
                {it.main ? (
                  <span className="-mt-5 grid h-12 w-12 place-items-center rounded-full bg-lotus-600 text-white shadow-lg ring-4 ring-white">
                    <Icon d={it.icon} className="h-6 w-6" />
                  </span>
                ) : (
                  <Icon d={it.icon} />
                )}
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SideNav({ groupName, role }: { groupName: string; role: string }) {
  const path = usePathname();
  const all = [...items.filter((i) => i.href !== "/them"), ...more.map((m) => ({ ...m, icon: "" }))];
  return (
    <aside className="no-print hidden md:flex md:w-60 shrink-0 flex-col gap-1 border-r border-stone-200 bg-white p-4 sticky top-0 h-screen">
      <Link href="/" className="mb-4 flex items-center gap-2">
        <img src="/icon.svg" alt="" className="h-9 w-9" />
        <div>
          <div className="font-bold text-lotus-700 leading-tight">Búp Sen</div>
          <div className="text-[11px] text-stone-500 leading-tight">{groupName}</div>
        </div>
      </Link>
      {all.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className={`rounded-xl px-3 py-2 text-sm font-medium ${active(path, it.href) ? "bg-lotus-50 text-lotus-700" : "text-stone-600 hover:bg-stone-100"}`}
        >
          {it.label}
        </Link>
      ))}
      <div className="mt-auto text-xs text-stone-400">
        Đăng nhập: {role === "admin" ? "Người quản lý" : "Chỉ xem"}
      </div>
    </aside>
  );
}

