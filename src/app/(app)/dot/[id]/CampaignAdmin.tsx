"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { addDonation, deleteCampaign, deleteDonation, deleteExpense, saveExpense, settleCampaign } from "../../../actions";
import { Modal, toast, useRun } from "@/components/ui";
import { CampaignForm, type CampaignValue } from "../CampaignForm";
import { parseMoney, todayVN, vnd, vndd } from "@/lib/format";

type Acc = { id: string; label: string };

export function CampaignAdmin({ campaign, accounts, categories, remaining }: { campaign: CampaignValue & { id: string }; accounts: Acc[]; categories: string[]; remaining: number }) {
  const [modal, setModal] = useState<"" | "edit" | "expense" | "donation">("");
  const { pending, run } = useRun();
  const router = useRouter();
  const close = () => setModal("");
  return (
    <div className="no-print flex flex-wrap gap-2">
      <button className="btn-primary" onClick={() => setModal("expense")}>+ Khoản chi</button>
      <button className="btn-green" onClick={() => setModal("donation")}>+ Đóng góp</button>
      <button className="btn-ghost" onClick={() => setModal("edit")}>Sửa thông tin</button>
      {campaign.status !== "DONE" && (
        <button
          className="btn-ghost"
          disabled={pending}
          onClick={() =>
            run(() => settleCampaign(campaign.id), {
              confirm:
                remaining > 0
                  ? `Quyết toán đợt: phần dư ${vndd(remaining)} sẽ được trả lại Quỹ Búp Sen (giảm số tiền lấy từ quỹ). Đồng ý?`
                  : "Đánh dấu đợt này đã quyết toán?",
            })
          }
        >
          Quyết toán{remaining > 0 ? ` & trả dư về quỹ` : ""}
        </button>
      )}
      <button
        className="btn-danger"
        disabled={pending}
        onClick={() =>
          run(() => deleteCampaign(campaign.id), {
            confirm: `Xoá đợt "${campaign.name}" cùng mọi khoản thu chi?`,
            success: "Đã xoá",
            then: (r) => r.ok && router.push("/dot"),
          })
        }
      >
        Xoá đợt
      </button>

      <Modal open={modal === "edit"} onClose={close} title="Sửa đợt từ thiện">
        <CampaignForm value={campaign} accounts={accounts} onDone={close} />
      </Modal>
      <Modal open={modal === "expense"} onClose={close} title="Thêm khoản chi">
        <ExpenseForm campaignId={campaign.id} categories={categories} accounts={accounts} onDone={close} keepOpen />
      </Modal>
      <Modal open={modal === "donation"} onClose={close} title="Thêm đóng góp cho đợt">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            run(() => addDonation(campaign.id, new FormData(form)), { success: "Đã ghi", then: (r) => r.ok && form.reset() });
          }}
        >
          <div>
            <label className="label">Người / nhóm đóng góp *</label>
            <input name="donorName" className="input" required autoFocus />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Số tiền *</label>
              <input name="amount" className="input" inputMode="numeric" required placeholder="500k" />
            </div>
            <div>
              <label className="label">Ngày</label>
              <input name="date" type="date" className="input" defaultValue={todayVN()} />
            </div>
          </div>
          <div>
            <label className="label">Vào tài khoản</label>
            <select name="accountId" className="input">
              <option value="">Tiền mặt</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Ghi chú</label>
            <input name="note" className="input" />
          </div>
          <div className="flex gap-2">
            <button className="btn-green flex-1" disabled={pending}>Ghi & nhập tiếp</button>
            <button type="button" className="btn-ghost" onClick={close}>Xong</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/** Nén ảnh ngay trên điện thoại trước khi gửi (≈100–300KB) */
async function compressImage(file: File, max = 1280, quality = 0.72): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, err) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = err;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

type Expense = {
  id: string;
  description: string;
  category: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  paidBy: string | null;
  date: string;
  accountId: string | null;
  note: string | null;
  hasReceipt: boolean;
};

export function ExpenseForm({
  campaignId,
  categories,
  accounts,
  value,
  onDone,
  keepOpen,
}: {
  campaignId: string;
  categories: string[];
  accounts: Acc[];
  value?: Expense;
  onDone: () => void;
  keepOpen?: boolean;
}) {
  const { pending, run } = useRun();
  const [qty, setQty] = useState(value ? String(value.quantity) : "1");
  const [price, setPrice] = useState(value ? vnd(value.unitPrice) : "");
  const [receipt, setReceipt] = useState<string>("");
  const total = Math.round((Number(qty.replace(",", ".")) || 0) * parseMoney(price));
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        fd.set("receipt", receipt);
        run(() => saveExpense(campaignId, value?.id ?? null, fd), {
          success: "Đã lưu khoản chi",
          then: (r) => {
            if (!r.ok) return;
            if (keepOpen && !value) {
              form.reset();
              setQty("1");
              setPrice("");
              setReceipt("");
              (form.elements.namedItem("description") as HTMLInputElement)?.focus();
            } else onDone();
          },
        });
      }}
    >
      <div>
        <label className="label">Nội dung chi *</label>
        <input name="description" className="input" defaultValue={value?.description} placeholder="VD: 100 phần quà Trung thu" required autoFocus />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Danh mục</label>
          <select name="category" className="input" defaultValue={value?.category ?? categories[0]}>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Ngày</label>
          <input name="date" type="date" className="input" defaultValue={value?.date ?? todayVN()} />
        </div>
        <div>
          <label className="label">Số lượng</label>
          <input name="quantity" className="input" inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
        <div>
          <label className="label">Đơn giá *</label>
          <input name="unitPrice" className="input" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="150k" required />
        </div>
      </div>
      <div className="rounded-xl bg-lotus-50 p-3 text-sm">
        Thành tiền: <b className="num text-lotus-700">{vndd(total)}</b>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Người chi</label>
          <input name="paidBy" className="input" defaultValue={value?.paidBy ?? ""} />
        </div>
        <div>
          <label className="label">Chi từ tài khoản</label>
          <select name="accountId" className="input" defaultValue={value?.accountId ?? ""}>
            <option value="">Tiền mặt</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Ảnh hoá đơn / chứng từ</label>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2 file:font-semibold"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              setReceipt(await compressImage(f));
            } catch {
              toast("Không đọc được ảnh", "err");
            }
          }}
        />
        {receipt && receipt !== "__remove__" && <img src={receipt} alt="" className="mt-2 max-h-40 rounded-lg" />}
        {value?.hasReceipt && !receipt && (
          <div className="mt-1 text-xs text-stone-500">
            Đã có hoá đơn.{" "}
            <button type="button" className="text-red-600 underline" onClick={() => setReceipt("__remove__")}>Gỡ ảnh</button>
          </div>
        )}
        {receipt === "__remove__" && <div className="mt-1 text-xs text-red-600">Ảnh sẽ được gỡ khi lưu.</div>}
      </div>
      <div>
        <label className="label">Ghi chú</label>
        <input name="note" className="input" defaultValue={value?.note ?? ""} />
      </div>
      <div className="flex gap-2">
        <button className="btn-primary flex-1" disabled={pending}>{pending ? "Đang lưu…" : value ? "Lưu" : "Lưu & nhập tiếp"}</button>
        <button type="button" className="btn-ghost" onClick={onDone}>{value ? "Huỷ" : "Xong"}</button>
      </div>
    </form>
  );
}

export function ExpenseActions({ expense, categories, accounts, campaignId }: { expense: Expense; categories: string[]; accounts: Acc[]; campaignId: string }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useRun();
  return (
    <span className="inline-flex gap-2 text-xs font-semibold">
      <button className="text-stone-500" onClick={() => setOpen(true)}>Sửa</button>
      <button className="text-red-600" disabled={pending} onClick={() => run(() => deleteExpense(expense.id), { confirm: `Xoá "${expense.description}"?`, success: "Đã xoá" })}>
        Xoá
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Sửa khoản chi">
        <ExpenseForm campaignId={campaignId} categories={categories} accounts={accounts} value={expense} onDone={() => setOpen(false)} />
      </Modal>
    </span>
  );
}

export function DonationDelete({ id }: { id: string }) {
  const { pending, run } = useRun();
  return (
    <button className="no-print text-xs text-red-600" disabled={pending} onClick={() => run(() => deleteDonation(id), { confirm: "Xoá khoản đóng góp này?", success: "Đã xoá" })}>
      ✕
    </button>
  );
}
