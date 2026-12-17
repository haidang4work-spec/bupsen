"use client";

import { useState } from "react";
import { deleteAccount, importExcel, saveAccount, saveSettings } from "../../actions";
import { Modal, useRun } from "@/components/ui";
import { vnd } from "@/lib/format";

type Account = {
  id: string;
  bankBin: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  holderName: string;
  purpose: string | null;
  isDefault: boolean;
  active: boolean;
  fromDate: string | null;
  toDate: string | null;
  handoverNote: string | null;
};

export function AccountEditor({ banks, value }: { banks: { bin: string; name: string }[]; value?: Account }) {
  const [open, setOpen] = useState(false);
  const [bin, setBin] = useState(value?.bankBin ?? banks[0].bin);
  const { pending, run } = useRun();
  return (
    <>
      <button className={value ? "btn-ghost px-3 py-1.5 text-xs" : "btn-primary"} onClick={() => setOpen(true)}>
        {value ? "Sửa / bàn giao" : "+ Thêm tài khoản"}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={value ? "Sửa tài khoản" : "Thêm tài khoản"}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            fd.set("bankName", banks.find((b) => b.bin === bin)?.name ?? "");
            run(() => saveAccount(value?.id ?? null, fd), { success: "Đã lưu", then: (r) => r.ok && setOpen(false) });
          }}
        >
          <div>
            <label className="label">Ngân hàng</label>
            <select name="bankBin" className="input" value={bin} onChange={(e) => setBin(e.target.value)}>
              {banks.map((b) => <option key={b.bin} value={b.bin}>{b.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Số tài khoản *</label>
              <input name="accountNumber" className="input" inputMode="numeric" defaultValue={value?.accountNumber} required />
            </div>
            <div>
              <label className="label">Tên chủ tài khoản *</label>
              <input name="accountName" className="input uppercase" defaultValue={value?.accountName} required />
            </div>
            <div>
              <label className="label">Người giữ quỹ *</label>
              <input name="holderName" className="input" defaultValue={value?.holderName} required />
            </div>
            <div>
              <label className="label">Mục đích</label>
              <input name="purpose" className="input" defaultValue={value?.purpose ?? ""} placeholder="Cúng dường / Từ thiện" />
            </div>
            <div>
              <label className="label">Giữ quỹ từ ngày</label>
              <input name="fromDate" type="date" className="input" defaultValue={value?.fromDate ?? ""} />
            </div>
            <div>
              <label className="label">Đến ngày (bàn giao)</label>
              <input name="toDate" type="date" className="input" defaultValue={value?.toDate ?? ""} />
            </div>
          </div>
          <div>
            <label className="label">Ghi chú bàn giao</label>
            <input name="handoverNote" className="input" defaultValue={value?.handoverNote ?? ""} placeholder="VD: Bàn giao cho chị B, số dư 3.500.000" />
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="isDefault" defaultChecked={value?.isDefault} /> Tài khoản mặc định</label>
            <label className="flex items-center gap-2">
              <select name="active" defaultValue={value?.active === false ? "false" : "true"} className="rounded-lg border border-stone-300 px-2 py-1">
                <option value="true">Đang dùng</option>
                <option value="false">Đã bàn giao / ngưng</option>
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={pending}>Lưu</button>
            {value && (
              <button
                type="button"
                className="btn-danger"
                onClick={() =>
                  run(() => deleteAccount(value.id), {
                    confirm: "Xoá tài khoản? (Các giao dịch cũ vẫn giữ, chỉ mất liên kết tài khoản. Nếu đã bàn giao, nên chọn “Đã bàn giao” thay vì xoá.)",
                    success: "Đã xoá",
                    then: (r) => r.ok && setOpen(false),
                  })
                }
              >
                Xoá
              </button>
            )}
          </div>
        </form>
      </Modal>
    </>
  );
}

export function SettingsForm({ value }: { value: { groupName: string; monthlyAmount: number; startMonth: string; transferPrefix: string } }) {
  const { pending, run } = useRun();
  return (
    <form
      className="grid gap-3 md:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        run(() => saveSettings(fd), { success: "Đã lưu cài đặt" });
      }}
    >
      <div className="md:col-span-2">
        <label className="label">Tên nhóm</label>
        <input name="groupName" className="input" defaultValue={value.groupName} />
      </div>
      <div>
        <label className="label">Mức cúng dường mỗi tháng</label>
        <input name="monthlyAmount" className="input" inputMode="numeric" defaultValue={vnd(value.monthlyAmount)} />
      </div>
      <div>
        <label className="label">Tháng bắt đầu kỳ (mặc định cho mọi người)</label>
        <input name="startMonth" type="month" className="input" defaultValue={value.startMonth} />
      </div>
      <div>
        <label className="label">Tiền tố nội dung chuyển khoản</label>
        <input name="transferPrefix" className="input uppercase" defaultValue={value.transferPrefix} />
      </div>
      <div className="flex items-end">
        <button className="btn-primary w-full" disabled={pending}>Lưu cài đặt</button>
      </div>
    </form>
  );
}

export function ImportForm() {
  const { pending, run } = useRun();
  return (
    <form
      className="grid gap-3 md:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        run(() => importExcel(fd), { then: (r) => r.ok && form.reset() });
      }}
    >
      <div className="md:col-span-2">
        <label className="label">File .xlsx</label>
        <input name="file" type="file" accept=".xlsx" required className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:font-semibold" />
      </div>
      <div>
        <label className="label">Năm của tháng đầu tiên</label>
        <input name="year" className="input" inputMode="numeric" defaultValue={new Date().getFullYear()} />
      </div>
      <div>
        <label className="label">Kỳ bắt đầu từ tháng</label>
        <input name="firstMonth" className="input" inputMode="numeric" defaultValue={7} />
      </div>
      <button className="btn-green md:col-span-4" disabled={pending}>{pending ? "Đang nhập…" : "Nhập file"}</button>
    </form>
  );
}
