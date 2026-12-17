"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { saveCampaign } from "../../actions";
import { Modal, useRun } from "@/components/ui";
import { vnd } from "@/lib/format";

export type CampaignValue = {
  id?: string;
  name?: string;
  date?: string;
  location?: string | null;
  leader?: string | null;
  budget?: number;
  fundAllocation?: number;
  note?: string | null;
  transferCode?: string | null;
  accountId?: string | null;
  status?: "PLANNING" | "DONE";
};

export function CampaignForm({ value, accounts, onDone }: { value: CampaignValue; accounts: { id: string; label: string }[]; onDone?: () => void }) {
  const { pending, run } = useRun();
  const router = useRouter();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        run(() => saveCampaign(value.id ?? null, fd), {
          success: "Đã lưu",
          then: (r) => {
            if (!r.ok) return;
            onDone?.();
            if (!value.id && r.id) router.push(`/dot/${r.id}`);
          },
        });
      }}
    >
      <div>
        <label className="label">Tên đợt *</label>
        <input name="name" className="input" defaultValue={value.name} placeholder="VD: Trung thu 2026 – Bình Phước" required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Ngày đi</label>
          <input name="date" type="date" className="input" defaultValue={value.date} />
        </div>
        <div>
          <label className="label">Địa điểm</label>
          <input name="location" className="input" defaultValue={value.location ?? ""} />
        </div>
        <div>
          <label className="label">Người phụ trách</label>
          <input name="leader" className="input" defaultValue={value.leader ?? ""} />
        </div>
        <div>
          <label className="label">Trạng thái</label>
          <select name="status" className="input" defaultValue={value.status ?? "PLANNING"}>
            <option value="PLANNING">Đang thực hiện</option>
            <option value="DONE">Đã quyết toán</option>
          </select>
        </div>
        <div>
          <label className="label">Ngân sách dự kiến</label>
          <input name="budget" className="input" inputMode="numeric" defaultValue={value.budget ? vnd(value.budget) : ""} placeholder="10.000.000" />
        </div>
        <div>
          <label className="label">Lấy từ Quỹ Búp Sen</label>
          <input name="fundAllocation" className="input" inputMode="numeric" defaultValue={value.fundAllocation ? vnd(value.fundAllocation) : ""} placeholder="5.000.000" />
        </div>
        <div>
          <label className="label">Nội dung CK riêng</label>
          <input name="transferCode" className="input uppercase" defaultValue={value.transferCode ?? ""} placeholder="TUTHIEN TRUNGTHU2026" />
        </div>
        <div>
          <label className="label">Tài khoản nhận</label>
          <select name="accountId" className="input" defaultValue={value.accountId ?? ""}>
            <option value="">Tài khoản mặc định</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Ghi chú</label>
        <textarea name="note" className="input" rows={2} defaultValue={value.note ?? ""} />
      </div>
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</button>
    </form>
  );
}

export function NewCampaign({ accounts }: { accounts: { id: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn-primary" onClick={() => setOpen(true)}>+ Tạo đợt</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Đợt từ thiện mới">
        <CampaignForm value={{}} accounts={accounts} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}
