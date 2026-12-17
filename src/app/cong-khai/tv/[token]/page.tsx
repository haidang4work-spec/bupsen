import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getDefaultAccount, getSettings } from "@/lib/data";
import { coverage, currentMonthIdx, describeMonths, labelIdx } from "@/lib/months";
import { transferText, vndd } from "@/lib/format";
import { VietQr } from "@/components/Qr";
import { CopyButton } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const m = await prisma.member.findUnique({ where: { publicToken: token }, include: { contributions: true } });
  if (!m) notFound();
  const [s, acc] = await Promise.all([getSettings(), getDefaultAccount()]);
  const cur = currentMonthIdx();
  const cov = coverage(m, m.contributions, s, cur);
  const amount = cov.owedAmount || cov.rate;
  const message = `${s.transferPrefix} ${transferText(m.name)}`.slice(0, 50);
  return (
    <div className="mx-auto max-w-md space-y-4 text-center">
      <h1 className="text-xl font-bold">🪷 {m.name}</h1>
      {cov.owedMonths.length > 0 ? (
        <div className="rounded-2xl bg-red-50 p-4 text-red-700">
          Còn thiếu <b>{describeMonths(cov.owedMonths)}</b>
          <div className="num text-2xl font-bold">{vndd(cov.owedAmount)}</div>
        </div>
      ) : (
        <div className="rounded-2xl bg-leaf-50 p-4 text-leaf-700">
          Đã cúng dường đến <b>{labelIdx(cov.paidThrough)}</b>. Xin tuỳ hỷ công đức 🙏
          <div className="text-sm">Mã QR dưới đây điền sẵn 1 tháng ({vndd(cov.rate)}) nếu bạn muốn đóng trước.</div>
        </div>
      )}
      {acc ? (
        <div className="card space-y-2 p-5">
          <div className="flex justify-center"><VietQr bin={acc.bankBin} accountNumber={acc.accountNumber} amount={amount} message={message} size={240} /></div>
          <div className="text-sm text-stone-500">Quét bằng app ngân hàng – đã điền sẵn số tiền và nội dung</div>
          <div className="font-semibold">{acc.bankName}</div>
          <div className="num text-xl font-bold">{acc.accountNumber}</div>
          <div>{acc.accountName}</div>
          <div className="text-sm">Số tiền: <b>{vndd(amount)}</b></div>
          <div className="text-sm">Nội dung: <b>{message}</b></div>
          <div className="flex justify-center gap-2">
            <CopyButton text={acc.accountNumber} label="Copy STK" />
            <CopyButton text={message} label="Copy nội dung" />
          </div>
        </div>
      ) : (
        <p className="text-stone-500">Chưa có thông tin tài khoản.</p>
      )}
    </div>
  );
}
