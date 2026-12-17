import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { getRole } from "@/lib/auth";
import { coverage, currentMonthIdx, describeMonths, labelIdx, cellStatus } from "@/lib/months";
import { fmtDate, vnd, vndd } from "@/lib/format";
import { PageHead, Stat } from "@/components/Page";
import { MemberActions, ContributionRow } from "./MemberActions";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [m, settings, role, accounts] = await Promise.all([
    prisma.member.findUnique({ where: { id }, include: { contributions: { orderBy: { date: "desc" }, include: { account: true } } } }),
    getSettings(),
    getRole(),
    prisma.bankAccount.findMany({ orderBy: { createdAt: "asc" } }),
  ]);
  if (!m) notFound();
  const cur = currentMonthIdx();
  const cov = coverage(m, m.contributions, settings, cur);
  const canEdit = role === "admin";
  const showTo = Math.max(cur + 2, cov.paidThrough);
  const months: number[] = [];
  for (let i = Math.max(cov.start, showTo - 23); i <= showTo; i++) months.push(i);

  const tone = { before: "", paid: "bg-leaf-100 text-leaf-700", prepaid: "bg-sky-100 text-sky-700", owed: "bg-red-100 text-red-700", future: "bg-stone-100 text-stone-400" };

  return (
    <div className="space-y-4">
      <Link href="/thanh-vien" className="no-print text-sm text-lotus-600">← Thành viên</Link>
      <PageHead title={m.name} sub={[m.phone, m.note, !m.active && "Ngưng tham gia"].filter(Boolean).join(" · ") || undefined}>
        {canEdit && <Link href={`/nhap?m=${m.id}`} className="btn-primary">+ Ghi nhận</Link>}
        <Link href={`/cong-khai/tv/${m.publicToken}`} target="_blank" className="btn-ghost">Mã QR cá nhân</Link>
        {canEdit && (
          <MemberActions
            member={{ id: m.id, name: m.name, phone: m.phone, note: m.note, monthlyAmount: m.monthlyAmount, startMonth: m.startMonth, active: m.active }}
          />
        )}
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Đã đóng đến" value={cov.paidThrough >= cov.start ? labelIdx(cov.paidThrough) : "—"} tone="leaf" sub={cov.remainder ? `dư ${vndd(cov.remainder)}` : undefined} />
        <Stat label="Còn thiếu" value={vndd(cov.owedAmount)} tone={cov.owedAmount ? "red" : "leaf"} sub={describeMonths(cov.owedMonths) || "Không"} />
        <Stat label="Tổng cúng dường hằng tháng" value={vndd(cov.totalMonthly)} sub={`Mức ${vndd(cov.rate)}/tháng`} />
        <Stat label="Cúng dường thêm" value={vndd(cov.totalExtra)} />
      </div>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">Các tháng</h2>
        <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:grid-cols-12">
          {months.map((i) => {
            const s = cellStatus(cov, i, cur);
            return (
              <div key={i} className={`rounded-lg px-1 py-2 text-center text-xs font-semibold ${tone[s]} ${i === cur ? "ring-2 ring-lotus-500" : ""}`}>
                {labelIdx(i, true)}
                <div className="font-normal">{s === "paid" ? "✓" : s === "prepaid" ? "trước" : s === "owed" ? "thiếu" : ""}</div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-2 font-semibold">Lịch sử đóng ({m.contributions.length})</h2>
        <ul className="divide-y divide-stone-100">
          {m.contributions.map((c) => (
            <ContributionRow
              key={c.id}
              canEdit={canEdit}
              accounts={accounts.map((a) => ({ id: a.id, label: `${a.bankName} · ${a.accountNumber}` }))}
              c={{ id: c.id, amount: c.amount, date: c.date, kind: c.kind, note: c.note, accountId: c.accountId }}
            >
              <div>
                <div className="num font-semibold">{vnd(c.amount)}đ {c.kind === "EXTRA" && <span className="chip bg-amber-50 text-amber-700">thêm</span>}</div>
                <div className="text-xs text-stone-500">
                  {fmtDate(c.date)}
                  {c.account ? ` · ${c.account.bankName}` : ""}
                  {c.note ? ` · ${c.note}` : ""}
                </div>
              </div>
            </ContributionRow>
          ))}
          {m.contributions.length === 0 && <li className="py-3 text-sm text-stone-500">Chưa có khoản nào.</li>}
        </ul>
      </section>
    </div>
  );
}
