"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { fold, vnd } from "@/lib/format";
import type { CellStatus } from "@/lib/months";

type Row = {
  id: string;
  name: string;
  active: boolean;
  owed: number;
  owedAmount: number;
  cells: { amount: number; status: CellStatus }[];
  total: number;
};

const bg: Record<CellStatus, string> = {
  before: "bg-stone-50 text-stone-300",
  paid: "bg-leaf-50 text-leaf-700",
  prepaid: "bg-sky-50 text-sky-700",
  owed: "bg-red-50 text-red-600",
  future: "bg-white text-stone-300",
};

export function Grid({ rows, months, currentIdx, canEdit }: { rows: Row[]; months: number[]; currentIdx: number; canEdit: boolean }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "owed" | "ok">("all");
  const router = useRouter();
  const shown = useMemo(() => {
    const f = fold(q);
    return rows.filter(
      (r) =>
        (!f || fold(r.name).includes(f)) &&
        (filter === "all" || (filter === "owed" ? r.owed > 0 : r.owed === 0 && r.active)),
    );
  }, [rows, q, filter]);
  const totals = months.map((_, i) => shown.reduce((s, r) => s + r.cells[i].amount, 0));
  const counts = months.map((_, i) => shown.filter((r) => r.cells[i].amount > 0).length);

  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-center gap-2">
        <input className="input max-w-xs" placeholder="🔍 Tìm tên…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex rounded-xl bg-stone-100 p-1 text-sm font-semibold">
          {([["all", "Tất cả"], ["owed", "Còn thiếu"], ["ok", "Đã đủ"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-lg px-3 py-1.5 ${filter === k ? "bg-white shadow text-lotus-700" : "text-stone-500"}`}>
              {l}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-stone-600">
        <span><i className="mr-1 inline-block h-3 w-3 rounded bg-leaf-100 align-middle" />Đã đóng</span>
        <span><i className="mr-1 inline-block h-3 w-3 rounded bg-sky-100 align-middle" />Đóng trước</span>
        <span><i className="mr-1 inline-block h-3 w-3 rounded bg-red-100 align-middle" />Còn thiếu</span>
        <span className="text-stone-400">Số trong ô = tiền nhận trong tháng đó{canEdit ? " · chạm ô để ghi nhận" : ""}</span>
      </div>
      <div className="card overflow-auto max-h-[70vh]">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-20">
            <tr className="bg-lotus-600 text-white">
              <th className="sticky left-0 z-30 bg-lotus-600 px-2 py-2 text-left font-semibold">#</th>
              <th className="sticky left-8 z-30 min-w-36 bg-lotus-600 px-2 py-2 text-left font-semibold">Họ và tên</th>
              {months.map((m) => (
                <th key={m} className={`px-2 py-2 text-right font-semibold whitespace-nowrap ${m === currentIdx ? "bg-lotus-700" : ""}`}>
                  T{(m % 12) + 1}/{String(Math.floor(m / 12)).slice(2)}
                </th>
              ))}
              <th className="px-2 py-2 text-right font-semibold">Cộng</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, ri) => (
              <tr key={r.id} className={r.active ? "" : "opacity-50"}>
                <td className="sticky left-0 z-10 w-8 border-b border-stone-100 bg-white px-2 py-1.5 text-stone-400">{ri + 1}</td>
                <td className="sticky left-8 z-10 border-b border-r border-stone-100 bg-white px-2 py-1.5 whitespace-nowrap">
                  <Link href={`/thanh-vien/${r.id}`} className="font-medium hover:text-lotus-600">{r.name}</Link>
                </td>
                {r.cells.map((c, i) => (
                  <td
                    key={i}
                    onClick={canEdit ? () => router.push(`/nhap?m=${r.id}`) : undefined}
                    className={`num border-b border-white px-2 py-1.5 text-right whitespace-nowrap ${bg[c.status]} ${canEdit ? "cursor-pointer" : ""}`}
                  >
                    {c.amount ? vnd(c.amount) : c.status === "paid" || c.status === "prepaid" ? "✓" : c.status === "owed" ? "–" : ""}
                  </td>
                ))}
                <td className="num border-b border-stone-100 px-2 py-1.5 text-right font-semibold">{r.total ? vnd(r.total) : ""}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="sticky bottom-0 z-20">
            <tr className="bg-stone-100 font-bold">
              <td className="sticky left-0 z-30 bg-stone-100 px-2 py-2" />
              <td className="sticky left-8 z-30 bg-stone-100 px-2 py-2">Tổng</td>
              {totals.map((t, i) => (
                <td key={i} className="num px-2 py-2 text-right whitespace-nowrap">
                  {t ? vnd(t) : ""}
                  <div className="text-[10px] font-normal text-stone-500">{counts[i] ? `${counts[i]} người` : ""}</div>
                </td>
              ))}
              <td className="num px-2 py-2 text-right">{vnd(totals.reduce((a, b) => a + b, 0))}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
