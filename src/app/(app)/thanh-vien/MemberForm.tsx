"use client";

import { saveMember } from "../../actions";
import { useRun } from "@/components/ui";
import { useRouter } from "next/navigation";

export type MemberFormValue = {
  id?: string;
  name?: string;
  phone?: string | null;
  note?: string | null;
  monthlyAmount?: number | null;
  startMonth?: string | null;
  active?: boolean;
};

export function MemberForm({ value, onDone }: { value: MemberFormValue; onDone?: () => void }) {
  const { pending, run } = useRun();
  const router = useRouter();
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        run(() => saveMember(value.id ?? null, fd), {
          success: "Đã lưu",
          then: (r) => {
            if (!r.ok) return;
            onDone?.();
            if (!value.id && r.id) router.push(`/thanh-vien/${r.id}`);
          },
        });
      }}
    >
      <div>
        <label className="label">Họ và tên *</label>
        <input name="name" className="input" defaultValue={value.name} required autoFocus />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Số điện thoại (Zalo)</label>
          <input name="phone" className="input" inputMode="tel" defaultValue={value.phone ?? ""} />
        </div>
        <div>
          <label className="label">Trạng thái</label>
          <select name="active" className="input" defaultValue={value.active === false ? "false" : "true"}>
            <option value="true">Đang tham gia</option>
            <option value="false">Ngưng tham gia</option>
          </select>
        </div>
        <div>
          <label className="label">Mức/tháng (trống = 50k chung)</label>
          <input name="monthlyAmount" className="input" inputMode="numeric" defaultValue={value.monthlyAmount ?? ""} placeholder="50000" />
        </div>
        <div>
          <label className="label">Bắt đầu từ tháng</label>
          <input name="startMonth" type="month" className="input" defaultValue={value.startMonth ?? ""} />
        </div>
      </div>
      <div>
        <label className="label">Ghi chú</label>
        <input name="note" className="input" defaultValue={value.note ?? ""} />
      </div>
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</button>
    </form>
  );
}
