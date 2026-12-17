import { prisma } from "./db";

export const CATEGORIES = ["Quà tặng", "Gạo & thực phẩm", "Tiền mặt trao tay", "Xe / đi lại", "Ăn uống", "Vật dụng", "Thuốc men", "Khác"];

export async function loadCampaign(where: { id: string } | { shareId: string }) {
  const c = await prisma.campaign.findUnique({
    where,
    include: {
      donations: { orderBy: { date: "asc" } },
      expenses: {
        orderBy: [{ date: "asc" }, { createdAt: "asc" }],
        omit: { receipt: true },
      },
    },
  });
  if (!c) return null;
  const withReceipt = new Set(
    (await prisma.campaignExpense.findMany({ where: { campaignId: c.id, receipt: { not: null } }, select: { id: true } })).map((x) => x.id),
  );
  const account = c.accountId
    ? await prisma.bankAccount.findUnique({ where: { id: c.accountId } })
    : await prisma.bankAccount.findFirst({ where: { isDefault: true } });
  const donated = c.donations.reduce((s, d) => s + d.amount, 0);
  const spent = c.expenses.reduce((s, x) => s + x.amount, 0);
  const sources = c.fundAllocation + donated;
  const byCategory = new Map<string, number>();
  for (const x of c.expenses) byCategory.set(x.category, (byCategory.get(x.category) ?? 0) + x.amount);
  return {
    ...c,
    account,
    expenses: c.expenses.map((x) => ({ ...x, hasReceipt: withReceipt.has(x.id) })),
    donated,
    spent,
    sources,
    remaining: sources - spent,
    byCategory: [...byCategory.entries()].sort((a, b) => b[1] - a[1]),
  };
}

export type CampaignData = NonNullable<Awaited<ReturnType<typeof loadCampaign>>>;
