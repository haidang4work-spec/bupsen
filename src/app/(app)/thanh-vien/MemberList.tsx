"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { fold, vndd } from "@/lib/format";
import { labelIdx } from "@/lib/months";
import { Modal } from "@/components/ui";
import { MemberForm } from "./MemberForm";

type M = { id: string; name: string; phone: string | null; active: boolean; owed: number; paidThrough: number; start: number; total: number };

export function MemberList({ members, canEdit }: { members: M[]; canEdit: boolean }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const shown = useMemo(() => members.filter((m) => fold(m.name).includes(fold(q))), [members, q]);
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input className="input" placeholder="🔍 Tìm tên…" value={q} onChange={(e) => setQ(e.target.value)} />
        {canEdit && <button className="btn-primary shrink-0" onClick={() => setOpen(true)}>+ Thêm</button>}
      </div>
      <ul className="card divide-y divide-stone-100">
        {shown.map((m) => (
          <li key={m.id}>
            <Link href={`/thanh-vien/${m.id}`} className={`flex items-center justify-between gap-3 px-4 py-3 hover:bg-stone-50 ${m.active ? "" : "opacity-50"}`}>
              <div>
                <div className="font-medium">{m.name}</div>
                <div className="text-xs text-stone-500">
                  {m.paidThrough >= m.start ? `Đã đóng đến ${labelIdx(m.paidThrough)}` : "Chưa đóng"} · Tổng {vndd(m.total)}
                  {!m.active && " · ngưng"}
                </div>
              </div>
              {m.owed > 0 ? <span className="chip bg-red-50 text-red-600">thiếu {m.owed}</span> : <span className="chip bg-leaf-50 text-leaf-700">đủ</span>}
            </Link>
          </li>
        ))}
      </ul>
      <Modal open={open} onClose={() => setOpen(false)} title="Thêm thành viên">
        <MemberForm value={{}} onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}
