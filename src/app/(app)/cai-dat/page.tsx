import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { getRole } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { BANKS } from "@/lib/vietqr";
import { PageHead } from "@/components/Page";
import { VietQr } from "@/components/Qr";
import { AccountEditor, SettingsForm, ImportForm } from "./SettingsForms";
import { SeedButton } from "../SeedButton";

export default async function Page() {
  const [settings, accounts, role, logs, memberCount] = await Promise.all([
    getSettings(),
    prisma.bankAccount.findMany({ orderBy: [{ active: "desc" }, { createdAt: "asc" }] }),
    getRole(),
    prisma.auditLog.findMany({ orderBy: { at: "desc" }, take: 50 }),
    prisma.member.count(),
  ]);
  const canEdit = role === "admin";
  return (
    <div className="space-y-6">
      <PageHead title="Cài đặt & Tài khoản" />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Tài khoản ngân hàng người giữ quỹ</h2>
          {canEdit && <AccountEditor banks={BANKS} />}
        </div>
        {accounts.length === 0 && <p className="text-sm text-stone-500">Chưa có tài khoản. Thêm để tạo mã QR chuyển khoản.</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {accounts.map((a) => (
            <li key={a.id} className={`card flex gap-4 p-4 ${a.active ? "" : "opacity-60"}`}>
              <VietQr bin={a.bankBin} accountNumber={a.accountNumber} message={settings.transferPrefix} size={110} />
              <div className="min-w-0 flex-1 text-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  <b>{a.bankName}</b>
                  {a.isDefault && <span className="chip bg-lotus-50 text-lotus-700">Mặc định</span>}
                  {!a.active && <span className="chip bg-stone-100 text-stone-500">Đã bàn giao</span>}
                </div>
                <div className="num text-base font-semibold">{a.accountNumber}</div>
                <div>{a.accountName}</div>
                <div className="text-stone-500">Người giữ quỹ: {a.holderName}</div>
                {a.purpose && <div className="text-stone-500">Mục đích: {a.purpose}</div>}
                {(a.fromDate || a.toDate) && (
                  <div className="text-stone-500">
                    Giữ quỹ: {a.fromDate ? fmtDate(a.fromDate) : "…"} → {a.toDate ? fmtDate(a.toDate) : "nay"}
                  </div>
                )}
                {a.handoverNote && <div className="text-stone-500">Bàn giao: {a.handoverNote}</div>}
                {canEdit && (
                  <div className="mt-2">
                    <AccountEditor banks={BANKS} value={a} />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {canEdit && (
        <>
          <section className="card space-y-3 p-4">
            <h2 className="text-lg font-semibold">Cài đặt chung</h2>
            <SettingsForm value={settings} />
          </section>

          <section className="card space-y-3 p-4">
            <h2 className="text-lg font-semibold">Nhập dữ liệu từ Excel</h2>
            <p className="text-sm text-stone-600">
              File theo mẫu bảng cũ: có cột <b>Họ và tên</b> và các cột <b>Tháng 7</b>, <b>Tháng 8</b>… Ô có số tiền sẽ được ghi thành khoản đóng của tháng đó; ô “/” hoặc trống được bỏ qua. Người đã có (trùng tên) sẽ được cộng thêm, không tạo trùng.
            </p>
            <ImportForm />
            {memberCount === 0 && (
              <div className="border-t border-stone-100 pt-3">
                <p className="mb-2 text-sm text-stone-600">Hoặc nạp sẵn dữ liệu từ ảnh bảng Excel 2026 (40 người, Tháng 7–12):</p>
                <SeedButton />
              </div>
            )}
          </section>

          <section className="card p-4">
            <h2 className="mb-2 text-lg font-semibold">Lịch sử thay đổi (50 gần nhất)</h2>
            <ul className="divide-y divide-stone-100 text-sm">
              {logs.map((l) => (
                <li key={l.id} className="py-2">
                  <span className="text-stone-400">{l.at.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</span> · <b>{l.action}</b> {l.detail && `– ${l.detail}`}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
