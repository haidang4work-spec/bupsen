import { getMembersWithCoverage, getDefaultAccount } from "@/lib/data";
import { prisma } from "@/lib/db";
import { getRole } from "@/lib/auth";
import { currentMonthIdx } from "@/lib/months";
import { todayVN } from "@/lib/format";
import { QuickEntry } from "./QuickEntry";
import { redirect } from "next/navigation";

export default async function Page({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  if ((await getRole()) !== "admin") redirect("/");
  const { m } = await searchParams;
  const [members, accounts, def] = await Promise.all([
    getMembersWithCoverage(),
    prisma.bankAccount.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }),
    getDefaultAccount(),
  ]);
  return (
    <QuickEntry
      initialMemberId={m ?? null}
      today={todayVN()}
      currentIdx={currentMonthIdx()}
      defaultAccountId={def?.id ?? null}
      accounts={accounts.map((a) => ({ id: a.id, label: `${a.bankName} · ${a.accountNumber} (${a.holderName})` }))}
      members={members.map((x) => ({
        id: x.id,
        name: x.name,
        active: x.active,
        rate: x.cov.rate,
        paidThrough: x.cov.paidThrough,
        start: x.cov.start,
        remainder: x.cov.remainder,
        owedMonths: x.cov.owedMonths,
        owedAmount: x.cov.owedAmount,
      }))}
    />
  );
}
