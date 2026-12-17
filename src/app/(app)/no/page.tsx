import Link from "next/link";
import { baseUrl, getDefaultAccount, getMembersWithCoverage, getSettings } from "@/lib/data";
import { describeMonths, currentMonthIdx, labelIdx } from "@/lib/months";
import { transferText, vndd } from "@/lib/format";
import { PageHead, Empty } from "@/components/Page";
import { CopyButton } from "@/components/ui";

export default async function Page() {
  const [members, acc, settings, base] = await Promise.all([getMembersWithCoverage(), getDefaultAccount(), getSettings(), baseUrl()]);
  const cur = currentMonthIdx();
  const owing = members
    .filter((m) => m.active && m.cov.owedMonths.length > 0)
    .sort((a, b) => b.cov.owedAmount - a.cov.owedAmount);
  const total = owing.reduce((s, m) => s + m.cov.owedAmount, 0);

  const bank = acc ? `\n💳 ${acc.bankName} – STK ${acc.accountNumber} – ${acc.accountName}` : "";
  const msg = (m: (typeof owing)[number]) =>
    `🪷 Kính gửi ${m.name},\n` +
    `Nhóm Búp Sen xin phép nhắc khoản cúng dường hằng tháng còn thiếu: ${describeMonths(m.cov.owedMonths)} – tổng ${vndd(m.cov.owedAmount)}.` +
    bank +
    `\n📝 Nội dung: ${settings.transferPrefix} ${transferText(m.name)}` +
    `\n📱 Quét mã QR (đã điền sẵn số tiền): ${base}/cong-khai/tv/${m.publicToken}` +
    `\nXin tuỳ hỷ và cảm ơn quý đạo hữu. Nam Mô A Di Đà Phật 🙏`;

  const groupMsg =
    `🪷 Nhóm Búp Sen – Danh sách cúng dường còn thiếu đến ${labelIdx(cur)}:\n` +
    owing.map((m, i) => `${i + 1}. ${m.name}: ${describeMonths(m.cov.owedMonths)} (${vndd(m.cov.owedAmount)})`).join("\n") +
    bank +
    `\nMỗi người có mã QR riêng, xin nhắn để nhận link. Nam Mô A Di Đà Phật 🙏`;

  return (
    <div className="space-y-4">
      <PageHead title="Nhắc cúng dường" sub={`${owing.length} người còn thiếu · tổng ${vndd(total)}`}>
        {owing.length > 0 && <CopyButton text={groupMsg} label="Copy tin nhắn cho cả nhóm" className="btn-primary" />}
      </PageHead>
      {!acc && (
        <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Chưa có tài khoản ngân hàng — <Link href="/cai-dat" className="underline">thêm tại Cài đặt</Link> để tin nhắn kèm số tài khoản và mã QR.
        </div>
      )}
      {owing.length === 0 ? (
        <Empty>Tất cả mọi người đã đóng đủ đến {labelIdx(cur)} 🙏</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {owing.map((m) => (
            <li key={m.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Link href={`/thanh-vien/${m.id}`} className="font-semibold">{m.name}</Link>
                  <div className="text-sm text-stone-500">{describeMonths(m.cov.owedMonths)}</div>
                </div>
                <div className="num text-right font-bold text-red-600">{vndd(m.cov.owedAmount)}<div className="text-xs font-normal text-stone-500">{m.cov.owedMonths.length} tháng</div></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={msg(m)} label="Copy tin nhắc" className="btn-ghost" />
                {m.phone && (
                  <a className="btn-ghost" href={`https://zalo.me/${m.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">Mở Zalo</a>
                )}
                <Link className="btn-ghost" href={`/cong-khai/tv/${m.publicToken}`} target="_blank">Mã QR</Link>
                <Link className="btn-ghost" href={`/nhap?m=${m.id}`}>Ghi nhận</Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
