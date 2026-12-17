import Link from "next/link";
import { prisma } from "@/lib/db";
import { getRole } from "@/lib/auth";
import { fmtDate, vndd } from "@/lib/format";
import { PageHead, Empty } from "@/components/Page";
import { NewCampaign } from "./CampaignForm";

export default async function Page() {
  const [campaigns, role, accounts] = await Promise.all([
    prisma.campaign.findMany({ orderBy: { date: "desc" }, include: { donations: { select: { amount: true } }, expenses: { select: { amount: true } } } }),
    getRole(),
    prisma.bankAccount.findMany({ where: { active: true } }),
  ]);
  return (
    <div className="space-y-4">
      <PageHead title="Đợt từ thiện" sub="Thu – chi – sao kê từng đợt">
        {role === "admin" && <NewCampaign accounts={accounts.map((a) => ({ id: a.id, label: `${a.bankName} · ${a.accountNumber}` }))} />}
      </PageHead>
      {campaigns.length === 0 && <Empty>Chưa có đợt từ thiện nào. Bấm “+ Tạo đợt” để bắt đầu.</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">
        {campaigns.map((c) => {
          const donated = c.donations.reduce((s, d) => s + d.amount, 0);
          const spent = c.expenses.reduce((s, d) => s + d.amount, 0);
          const sources = donated + c.fundAllocation;
          const pct = c.budget ? Math.min(100, Math.round((spent / c.budget) * 100)) : 0;
          return (
            <li key={c.id}>
              <Link href={`/dot/${c.id}`} className="card block p-4 hover:border-lotus-200">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-xs text-stone-500">{fmtDate(c.date)}{c.location ? ` · ${c.location}` : ""}</div>
                  </div>
                  <span className={`chip ${c.status === "DONE" ? "bg-leaf-50 text-leaf-700" : "bg-amber-50 text-amber-700"}`}>
                    {c.status === "DONE" ? "Đã quyết toán" : "Đang thực hiện"}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><div className="text-xs text-stone-500">Nguồn</div><div className="num font-semibold">{vndd(sources)}</div></div>
                  <div><div className="text-xs text-stone-500">Đã chi</div><div className="num font-semibold text-red-600">{vndd(spent)}</div></div>
                  <div><div className="text-xs text-stone-500">Còn</div><div className="num font-semibold text-leaf-700">{vndd(sources - spent)}</div></div>
                </div>
                {c.budget > 0 && (
                  <div className="mt-3">
                    <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                      <div className={`h-full ${spent > c.budget ? "bg-red-500" : "bg-lotus-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-1 text-xs text-stone-500">{pct}% ngân sách {vndd(c.budget)}</div>
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
