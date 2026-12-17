import Link from "next/link";
import { getLedger, getMembersWithCoverage, getSettings } from "@/lib/data";
import { prisma } from "@/lib/db";
import { currentMonthIdx, dateToIdx, labelIdx } from "@/lib/months";
import { vnd, vndd, fmtDate } from "@/lib/format";
import { PageHead, Stat } from "@/components/Page";
import { getRole } from "@/lib/auth";
import { SeedButton } from "./SeedButton";

export default async function Dashboard() {
  const [members, ledger, settings, campaigns, role] = await Promise.all([
    getMembersWithCoverage(),
    getLedger(),
    getSettings(),
    prisma.campaign.findMany({ orderBy: { date: "desc" }, take: 3, include: { expenses: true, donations: true } }),
    getRole(),
  ]);
  const cur = currentMonthIdx();
  const balance = ledger.reduce((s, l) => s + l.amount, 0);
  const active = members.filter((m) => m.active);
  const paidThisMonth = active.filter((m) => m.cov.paidThrough >= cur).length;
  const owing = active.filter((m) => m.cov.owedMonths.length > 0);
  const owedTotal = owing.reduce((s, m) => s + m.cov.owedAmount, 0);
  const thisMonthIn = ledger
    .filter((l) => l.amount > 0 && dateToIdx(l.date) === cur && (l.type === "monthly" || l.type === "extra"))
    .reduce((s, l) => s + l.amount, 0);

  // thu cúng dường 12 tháng gần nhất
  const bars: { idx: number; total: number }[] = [];
  for (let i = cur - 11; i <= cur; i++) bars.push({ idx: i, total: 0 });
  for (const l of ledger) {
    if (l.type !== "monthly" && l.type !== "extra") continue;
    const b = bars.find((x) => x.idx === dateToIdx(l.date));
    if (b) b.total += l.amount;
  }
  const maxBar = Math.max(1, ...bars.map((b) => b.total));
  const recent = [...ledger].reverse().slice(0, 6);

  if (members.length === 0 && role === "admin") {
    return (
      <div>
        <PageHead title="Chào mừng đến Búp Sen 🌸" sub={settings.groupName} />
        <div className="card space-y-3 p-5">
          <p>Chưa có thành viên nào. Bạn có thể nạp sẵn 40 thành viên và các khoản đã đóng (Tháng 7–12/2026) từ bảng Excel hiện tại:</p>
          <SeedButton />
          <p className="text-sm text-stone-500">
            Hoặc vào <Link className="text-lotus-600 underline" href="/cai-dat">Cài đặt</Link> để nhập file Excel khác, hay <Link className="text-lotus-600 underline" href="/thanh-vien">thêm thành viên</Link> thủ công.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHead title="Tổng quan" sub={`${labelIdx(cur)} · ${settings.groupName}`}>
        {role === "admin" && <Link href="/nhap" className="btn-primary">+ Ghi nhận</Link>}
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Số dư Quỹ Búp Sen" value={vndd(balance)} tone="lotus" sub={<Link href="/quy" className="underline">Xem sao kê</Link>} />
        <Stat label={`Đã đóng đủ ${labelIdx(cur, true)}`} value={`${paidThisMonth}/${active.length}`} tone="leaf" sub="người" />
        <Stat label="Còn thiếu" value={vndd(owedTotal)} tone="red" sub={<Link href="/no" className="underline">{owing.length} người – nhắc ngay</Link>} />
        <Stat label={`Thu trong ${labelIdx(cur, true)}`} value={vndd(thisMonthIn)} />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Thu cúng dường 12 tháng gần nhất</h2>
          <div className="flex h-40 items-end gap-1.5">
            {bars.map((b) => (
              <div key={b.idx} className="flex flex-1 flex-col items-center gap-1">
                <div className="num text-[9px] text-stone-500">{b.total ? vnd(b.total / 1000) + "k" : ""}</div>
                <div
                  className={`w-full rounded-t-md ${b.idx === cur ? "bg-lotus-500" : "bg-lotus-200"}`}
                  style={{ height: `${(b.total / maxBar) * 100}%`, minHeight: b.total ? 3 : 0 }}
                  title={`${labelIdx(b.idx)}: ${vndd(b.total)}`}
                />
                <div className="text-[10px] text-stone-500">T{(b.idx % 12) + 1}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">Còn thiếu nhiều nhất</h2>
            <Link href="/no" className="text-sm text-lotus-600">Tất cả →</Link>
          </div>
          <ul className="divide-y divide-stone-100">
            {owing
              .sort((a, b) => b.cov.owedAmount - a.cov.owedAmount)
              .slice(0, 6)
              .map((m) => (
                <li key={m.id} className="flex items-center justify-between py-2 text-sm">
                  <Link href={`/thanh-vien/${m.id}`} className="font-medium">{m.name}</Link>
                  <span className="num text-red-600">{m.cov.owedMonths.length} tháng · {vndd(m.cov.owedAmount)}</span>
                </li>
              ))}
            {owing.length === 0 && <li className="py-3 text-sm text-leaf-600">Mọi người đã đóng đủ 🙏</li>}
          </ul>
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">Giao dịch gần đây</h2>
            <Link href="/quy" className="text-sm text-lotus-600">Sổ quỹ →</Link>
          </div>
          <ul className="divide-y divide-stone-100">
            {recent.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <div className="truncate">{l.description}</div>
                  <div className="text-xs text-stone-400">{fmtDate(l.date)}</div>
                </div>
                <span className={`num shrink-0 font-semibold ${l.amount >= 0 ? "text-leaf-600" : "text-red-600"}`}>
                  {l.amount >= 0 ? "+" : ""}{vnd(l.amount)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-semibold">Đợt từ thiện</h2>
            <Link href="/dot" className="text-sm text-lotus-600">Tất cả →</Link>
          </div>
          <ul className="divide-y divide-stone-100">
            {campaigns.map((c) => {
              const spent = c.expenses.reduce((s, x) => s + x.amount, 0);
              return (
                <li key={c.id} className="py-2 text-sm">
                  <Link href={`/dot/${c.id}`} className="flex items-center justify-between">
                    <span className="font-medium">{c.name}</span>
                    <span className="num text-stone-500">{vndd(spent)}</span>
                  </Link>
                  <div className="text-xs text-stone-400">{fmtDate(c.date)}{c.location ? ` · ${c.location}` : ""}</div>
                </li>
              );
            })}
            {campaigns.length === 0 && <li className="py-3 text-sm text-stone-500">Chưa có đợt nào.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
