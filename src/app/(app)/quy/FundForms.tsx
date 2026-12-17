"use client";

import { useRef, useState } from "react";
import { addFundEntry, deleteFundEntry } from "../../actions";
import { useRun } from "@/components/ui";

export function FundEntryForm({ accounts }: { accounts: { id: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useRun();
  const ref = useRef<HTMLFormElement>(null);
  if (!open)
    return (
      <button className="btn-ghost no-print" onClick={() => setOpen(true)}>
        + Thu/chi khác (số dư đầu kỳ, lãi, chi phí khác…)
      </button>
    );
  return (
    <form
      ref={ref}
      className="card no-print grid grid-cols-2 gap-3 p-4 md:grid-cols-6"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        run(() => addFundEntry(fd), { success: "Đã ghi", then: (r) => r.ok && ref.current?.reset() });
      }}
    >
      <div>
        <label className="label">Loại</label>
        <select name="direction" className="input">
          <option value="in">Thu</option>
          <option value="out">Chi</option>
        </select>
      </div>
      <div className="col-span-2">
        <label className="label">Nội dung</label>
        <input name="description" className="input" placeholder="VD: Số dư quỹ chuyển sang" required />
      </div>
      <div>
        <label className="label">Số tiền</label>
        <input name="amount" className="input" inputMode="numeric" placeholder="3.500.000" required />
      </div>
      <div>
        <label className="label">Ngày</label>
        <input name="date" type="date" className="input" />
      </div>
      <div>
        <label className="label">Tài khoản</label>
        <select name="accountId" className="input">
          <option value="">Tiền mặt</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </div>
      <div className="col-span-2 flex gap-2 md:col-span-6">
        <button className="btn-primary" disabled={pending}>Ghi</button>
        <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Đóng</button>
      </div>
    </form>
  );
}

export function DeleteFundEntry({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <button className="text-xs text-red-600" disabled={pending} onClick={() => run(() => deleteFundEntry(id), { confirm: "Xoá khoản này?", success: "Đã xoá" })}>
      Xoá
    </button>
  );
}
