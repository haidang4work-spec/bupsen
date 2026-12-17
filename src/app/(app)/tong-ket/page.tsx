import Link from "next/link";
import { getLedger, getMembersWithCoverage } from "@/lib/data";
import { prisma } from "@/lib/db";
import { fmtDate, vnd, vndd } from "@/lib/format";
import { PageHead, Stat } from "@/components/Page";
import { PrintButton } from "@/components/ui";

export default async function Page({ searchParams }: { searchParams: Promise<{ y?: string }> }) {
  const sp = await searchParams;
  const [ledger, members] = await Promise.all([getLedger(), getMembersWithCoverage()]);
  const years = [...new Set(ledger.map((l) => Number(l.date.slice(0, 4))))].sort((a, b) => b - a);
  const y = Number(sp.y) || years[0] || new Date().getFullYear();
  const inYear = ledger.filter((l) => l.date.startsWith(String(y)));
  const opening = ledger.filter((l) => l.date < `${y}-01-01`).reduce((s, l) => s + l.amount, 0);
  const sum = (t: string[]) => inYear.filter((l) => t.includes(l.type)).reduce((s, l) => s + l.amount, 0);
  const monthly = sum(["monthly"]);
  const extra = sum(["extra"]);
  const donations = sum(["donation"]);
  const expenses = -sum(["expense"]);
  const otherIn = inYear.filter((l) => l.type === "fund" && l.amount > 0).reduce((s, l) => s + l.amount, 0);
  const otherOut = -inYear.filter((l) => l.type === "fund" && l.amount < 0).reduce((s, l) => s + l.amount, 0);
  const closing = opening + inYear.reduce((s, l) => s + l.amount, 0);

  const campaigns = await prisma.campaign.findMany({
    where: { date: { gte: `${y}-01-01`, lte: `${y}-12-31` } },
    orderBy: { date: "asc" },
    include: { expenses: { select: { amount: true, category: true } }, donations: { select: { amount: true } } },
  });
  const cats = new Map<string, number>();
  campaigns.forEach((c) => c.expenses.forEach((x) => cats.set(x.category, (cats.get(x.category) ?? 0) + x.amount)));
  const catList = [...cats.entries()].sort((a, b) => b[1] - a[1]);
  const catMax = Math.max(1, ...catList.map(([, v]) => v));

  const months = Array.from({ length: 12 }, (_, i) => {
    const p = `${y}-${String(i + 1).padStart(2, "0")}`;
    const l = inYear.filter((x) => x.date.startsWith(p));
    return { m: i + 1, inc: l.filter((x) => x.amount > 0).reduce((s, x) => s + x.amount, 0), out: -l.filter((x) => x.amount < 0).reduce((s, x) => s + x.amount, 0) };
  });
  const mMax = Math.max(1, ...months.map((x) => Math.max(x.inc, x.out)));

  const topDonors = members
    .map((m) => ({ id: m.id, name: m.name, total: m.contributions.filter((c) => c.date.startsWith(String(y))).reduce((s, c) => s + c.amount, 0) }))
    .filter((x) => x.total > 0)
    .sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-4">
      <PageHead title={`Tổng kết năm ${y}`} sub="Thu chi quỹ và các đợt từ thiện trong năm">
        {years.map((yy) => (
          <Link key={yy} href={`/tong-ket?y=${yy}`} className={yy === y ? "btn-primary" : "btn-ghost"}>{yy}</Link>
        ))}
        <PrintButton />
      </PageHead>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Số dư đầu năm" value={vndd(opening)} />
        <Stat label="Tổng thu" value={vndd(monthly + extra + donations + otherIn)} tone="leaf" sub={`Cúng dường ${vnd(monthly + extra)} · Đóng góp đợt ${vnd(donations)}`} />
        <Stat label="Tổng chi" value={vndd(expenses + otherOut)} tone="red" sub={`${campaigns.length} đợt từ thiện`} />
        <Stat label="Số dư cuối năm" value={vndd(closing)} tone="lotus" />
      </div>

      <section className="card p-4">
        <h2 className="mb-3 font-semibold">Thu / chi theo tháng</h2>
        <div className="flex h-44 items-end gap-1">
          {months.map((x) => (
            <div key={x.m} className="flex flex-1 flex-col items-center">
              <div className="flex h-36 w-full items-end justify-center gap-0.5">
                <div className="w-1/2 rounded-t bg-leaf-500" style={{ height: `${(x.inc / mMax) * 100}%` }} title={`Thu ${vndd(x.inc)}`} />
                <div className="w-1/2 rounded-t bg-red-400" style={{ height: `${(x.out / mMax) * 100}%` }} title={`Chi ${vndd(x.out)}`} />
              </div>
              <div className="mt-1 text-[10px] text-stone-500">T{x.m}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-4 text-xs text-stone-600">
          <span><i className="mr-1 inline-block h-3 w-3 rounded bg-leaf-500 align-middle" />Thu</span>
          <span><i className="mr-1 inline-block h-3 w-3 rounded bg-red-400 align-middle" />Chi</span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">Các đợt từ thiện</h2>
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-stone-500">
              <tr><th className="py-1">Đợt</th><th className="py-1 text-right">Nguồn</th><th className="py-1 text-right">Chi</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="py-2"><Link href={`/dot/${c.id}`} className="font-medium">{c.name}</Link><div className="text-xs text-stone-400">{fmtDate(c.date)}</div></td>
                  <td className="num py-2 text-right">{vnd(c.fundAllocation + c.donations.reduce((s, d) => s + d.amount, 0))}</td>
                  <td className="num py-2 text-right font-semibold">{vnd(c.expenses.reduce((s, x) => s + x.amount, 0))}</td>
                </tr>
              ))}
              {campaigns.length === 0 && <tr><td colSpan={3} className="py-3 text-stone-500">Chưa có đợt nào trong năm.</td></tr>}
            </tbody>
          </table>
        </section>
        <section className="card p-4">
          <h2 className="mb-2 font-semibold">Chi từ thiện theo danh mục</h2>
          <ul className="space-y-2 text-sm">
            {catList.map(([cat, v]) => (
              <li key={cat}>
                <div className="flex justify-between"><span>{cat}</span><span className="num font-semibold">{vnd(v)}</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-stone-100"><div className="h-full rounded-full bg-lotus-500" style={{ width: `${(v / catMax) * 100}%` }} /></div>
              </li>
            ))}
            {catList.length === 0 && <li className="text-stone-500">—</li>}
          </ul>
        </section>
        <section className="card p-4 md:col-span-2">
          <h2 className="mb-2 font-semibold">Cúng dường của thành viên trong năm ({topDonors.length} người)</h2>
          <ul className="grid gap-x-6 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {topDonors.map((d, i) => (
              <li key={d.id} className="flex justify-between border-b border-stone-100 py-1.5">
                <span>{i + 1}. {d.name}</span><span className="num">{vnd(d.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
