import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { VietQr } from "@/components/Qr";
import { CopyButton } from "@/components/ui";
import { vndd } from "@/lib/format";

export default async function Page() {
  const [accounts, s] = await Promise.all([
    prisma.bankAccount.findMany({ where: { active: true }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }),
    getSettings(),
  ]);
  return (
    <div className="mx-auto max-w-md space-y-4 text-center">
      <h1 className="text-2xl font-bold">Cúng dường Búp Sen 🪷</h1>
      <p className="text-stone-600">Mỗi tháng {vndd(s.monthlyAmount)} dành cho hoạt động từ thiện. Quét mã QR bằng app ngân hàng bất kỳ.</p>
      {accounts.length === 0 && <p className="text-stone-500">Chưa có thông tin tài khoản.</p>}
      {accounts.map((a) => (
        <div key={a.id} className="card space-y-2 p-5">
          {a.purpose && <div className="text-sm font-semibold text-lotus-700">{a.purpose}</div>}
          <div className="flex justify-center"><VietQr bin={a.bankBin} accountNumber={a.accountNumber} message={s.transferPrefix} size={240} /></div>
          <div className="font-semibold">{a.bankName}</div>
          <div className="num text-xl font-bold">{a.accountNumber}</div>
          <div>{a.accountName}</div>
          <div className="text-sm text-stone-500">Người giữ quỹ: {a.holderName}</div>
          <CopyButton text={a.accountNumber} label="Copy số tài khoản" />
          <p className="text-xs text-stone-500">Nội dung: {s.transferPrefix} + họ tên của bạn</p>
        </div>
      ))}
    </div>
  );
}
