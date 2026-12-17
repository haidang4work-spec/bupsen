"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteContribution, deleteMember, updateContribution } from "../../../actions";
import { Modal, useRun } from "@/components/ui";
import { MemberForm, type MemberFormValue } from "../MemberForm";
import { vnd } from "@/lib/format";

export function MemberActions({ member }: { member: MemberFormValue & { id: string } }) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useRun();
  const router = useRouter();
  return (
    <>
      <button className="btn-ghost" onClick={() => setOpen(true)}>Sửa</button>
      <button
        className="btn-danger"
        disabled={pending}
        onClick={() =>
          run(() => deleteMember(member.id), {
            confirm: `Xoá ${member.name} và toàn bộ lịch sử đóng? (Nếu người này chỉ tạm nghỉ, hãy chọn "Ngưng tham gia" thay vì xoá.)`,
            success: "Đã xoá",
            then: (r) => r.ok && router.push("/thanh-vien"),
          })
        }
      >
        Xoá
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Sửa thành viên">
        <MemberForm value={member} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}

type C = { id: string; amount: number; date: string; kind: "MONTHLY" | "EXTRA"; note: string | null; accountId: string | null };

export function ContributionRow({ c, canEdit, accounts, children }: { c: C; canEdit: boolean; accounts: { id: string; label: string }[]; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const { run, pending } = useRun();
  return (
    <li className="flex items-center justify-between gap-2 py-2">
      {children}
      {canEdit && (
        <div className="flex gap-1">
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setOpen(true)}>Sửa</button>
          <button
            className="btn-danger px-3 py-1.5 text-xs"
            disabled={pending}
            onClick={() => run(() => deleteContribution(c.id), { confirm: `Xoá khoản ${vnd(c.amount)}đ ngày ${c.date}?`, success: "Đã xoá" })}
          >
            Xoá
          </button>
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Sửa khoản đóng">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            run(() => updateContribution(c.id, fd), { success: "Đã lưu", then: (r) => r.ok && setOpen(false) });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Số tiền</label>
              <input name="amount" className="input" defaultValue={vnd(c.amount)} inputMode="numeric" />
            </div>
            <div>
              <label className="label">Ngày</label>
              <input name="date" type="date" className="input" defaultValue={c.date} />
            </div>
            <div>
              <label className="label">Loại</label>
              <select name="kind" className="input" defaultValue={c.kind}>
                <option value="MONTHLY">Hằng tháng</option>
                <option value="EXTRA">Cúng dường thêm</option>
              </select>
            </div>
            <div>
              <label className="label">Tài khoản</label>
              <select name="accountId" className="input" defaultValue={c.accountId ?? ""}>
                <option value="">Tiền mặt / không rõ</option>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Ghi chú</label>
            <input name="note" className="input" defaultValue={c.note ?? ""} />
          </div>
          <button className="btn-primary w-full" disabled={pending}>Lưu</button>
        </form>
      </Modal>
    </li>
  );
}
