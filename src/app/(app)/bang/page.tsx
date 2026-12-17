import Link from "next/link";
import { getMembersWithCoverage, getSettings } from "@/lib/data";
import { currentMonthIdx, dateToIdx, fromIdx, labelIdx, toIdx, cellStatus } from "@/lib/months";
import { getRole } from "@/lib/auth";
import { PageHead } from "@/components/Page";
import { Grid } from "./Grid";

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const sp = await searchParams;
  const [members, settings, role] = await Promise.all([getMembersWithCoverage(), getSettings(), getRole()]);
  const cur = currentMonthIdx();
  const base = toIdx(settings.startMonth);
  const defFrom = base + Math.floor((cur - base) / 12) * 12;
  const from = sp.from && /^\d{4}-\d{2}$/.test(sp.from) ? toIdx(sp.from) : defFrom;
  const months = Array.from({ length: 12 }, (_, i) => from + i);

  const rows = members.map((m) => {
    const paid: Record<number, number> = {};
    for (const c of m.contributions) {
      const i = dateToIdx(c.date);
      if (i >= from && i < from + 12) paid[i] = (paid[i] ?? 0) + c.amount;
    }
    return {
      id: m.id,
      name: m.name,
      active: m.active,
      owed: m.cov.owedMonths.length,
      owedAmount: m.cov.owedAmount,
      cells: months.map((i) => ({ amount: paid[i] ?? 0, status: cellStatus(m.cov, i, cur) })),
      total: Object.values(paid).reduce((s, v) => s + v, 0),
    };
  });

  return (
    <div>
      <PageHead
        title="Bảng cúng dường"
        sub={`${labelIdx(from)} → ${labelIdx(from + 11)}`}
      >
        <Link className="btn-ghost" href={`/bang?from=${fromIdx(from - 12)}`}>← Kỳ trước</Link>
        <Link className="btn-ghost" href={`/bang?from=${fromIdx(from + 12)}`}>Kỳ sau →</Link>
        <a className="btn-green" href={`/api/xuat/bang?from=${fromIdx(from)}`}>Xuất Excel</a>
      </PageHead>
      <Grid rows={rows} months={months} currentIdx={cur} canEdit={role === "admin"} />
    </div>
  );
}
