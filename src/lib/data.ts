import { prisma } from "./db";
import { coverage, currentMonthIdx, type Coverage } from "./months";

export async function getSettings() {
  const s = await prisma.setting.findUnique({ where: { id: 1 } });
  if (s) return s;
  try {
    return await prisma.setting.create({ data: { id: 1 } });
  } catch {
    // tạo đồng thời từ request khác
    return prisma.setting.findUniqueOrThrow({ where: { id: 1 } });
  }
}

export type MemberRow = Awaited<ReturnType<typeof getMembersWithCoverage>>[number];

export async function getMembersWithCoverage() {
  const [settings, members] = await Promise.all([
    getSettings(),
    prisma.member.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { contributions: { orderBy: { date: "asc" } } },
    }),
  ]);
  const cur = currentMonthIdx();
  return members.map((m) => ({
    ...m,
    cov: coverage(m, m.contributions, settings, cur) as Coverage,
  }));
}

export async function getDefaultAccount() {
  return (
    (await prisma.bankAccount.findFirst({ where: { isDefault: true, active: true } })) ??
    (await prisma.bankAccount.findFirst({ where: { active: true }, orderBy: { createdAt: "asc" } }))
  );
}

export type LedgerLine = {
  id: string;
  date: string;
  type: "monthly" | "extra" | "donation" | "expense" | "fund";
  description: string;
  amount: number; // + thu, - chi
  accountId: string | null;
  link?: string;
};

/** Sổ quỹ: mọi khoản tiền thật đi vào / đi ra */
export async function getLedger(): Promise<LedgerLine[]> {
  const [contribs, entries, donations, expenses] = await Promise.all([
    prisma.contribution.findMany({ include: { member: { select: { name: true, id: true } } } }),
    prisma.fundEntry.findMany(),
    prisma.campaignDonation.findMany({ include: { campaign: { select: { name: true, id: true } } } }),
    prisma.campaignExpense.findMany({ include: { campaign: { select: { name: true, id: true } } } }),
  ]);
  const lines: LedgerLine[] = [
    ...contribs.map((c) => ({
      id: c.id,
      date: c.date,
      type: (c.kind === "EXTRA" ? "extra" : "monthly") as LedgerLine["type"],
      description: `${c.kind === "EXTRA" ? "Cúng dường thêm" : "Cúng dường"} – ${c.member.name}${c.note ? ` (${c.note})` : ""}`,
      amount: c.amount,
      accountId: c.accountId,
      link: `/thanh-vien/${c.member.id}`,
    })),
    ...entries.map((e) => ({
      id: e.id,
      date: e.date,
      type: "fund" as const,
      description: e.description,
      amount: e.amount,
      accountId: e.accountId,
    })),
    ...donations.map((d) => ({
      id: d.id,
      date: d.date,
      type: "donation" as const,
      description: `Đóng góp đợt "${d.campaign.name}" – ${d.donorName}`,
      amount: d.amount,
      accountId: d.accountId,
      link: `/dot/${d.campaign.id}`,
    })),
    ...expenses.map((x) => ({
      id: x.id,
      date: x.date,
      type: "expense" as const,
      description: `Chi đợt "${x.campaign.name}" – ${x.description}`,
      amount: -x.amount,
      accountId: x.accountId,
      link: `/dot/${x.campaign.id}`,
    })),
  ];
  lines.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? -1 : 1));
  return lines;
}

export async function audit(action: string, detail: string) {
  await prisma.auditLog.create({ data: { action, detail } });
}

export async function baseUrl(): Promise<string> {
  const { headers } = await import("next/headers");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
