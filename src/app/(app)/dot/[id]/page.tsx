import Link from "next/link";
import { notFound } from "next/navigation";
import { loadCampaign, CATEGORIES } from "@/lib/campaign";
import { prisma } from "@/lib/db";
import { getRole } from "@/lib/auth";
import { baseUrl } from "@/lib/data";
import { fmtDate } from "@/lib/format";
import { PageHead } from "@/components/Page";
import { CopyButton, PrintButton } from "@/components/ui";
import { CampaignReport } from "@/components/CampaignReport";
import { CampaignAdmin, ExpenseActions, DonationDelete } from "./CampaignAdmin";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c, role, accounts, base] = await Promise.all([
    loadCampaign({ id }),
    getRole(),
    prisma.bankAccount.findMany({ where: { active: true }, orderBy: { createdAt: "asc" } }),
    baseUrl(),
  ]);
  if (!c) notFound();
  const canEdit = role === "admin";
  const acc = accounts.map((a) => ({ id: a.id, label: `${a.bankName} · ${a.accountNumber}` }));
  const shareUrl = `${base}/cong-khai/dot/${c.shareId}`;

  return (
    <div className="space-y-4">
      <Link href="/dot" className="no-print text-sm text-lotus-600">← Đợt từ thiện</Link>
      <PageHead
        title={c.name}
        sub={[fmtDate(c.date), c.location, c.leader && `Phụ trách: ${c.leader}`, c.status === "DONE" ? "Đã quyết toán" : "Đang thực hiện"].filter(Boolean).join(" · ")}
      >
        <CopyButton text={shareUrl} label="Copy link công khai" />
        <a className="btn-green" href={`/api/xuat/dot/${c.id}`}>Xuất Excel</a>
        <PrintButton />
      </PageHead>
      {c.note && <p className="text-sm text-stone-600">{c.note}</p>}

      {canEdit && (
        <CampaignAdmin
          accounts={acc}
          categories={CATEGORIES}
          campaign={{
            id: c.id,
            name: c.name,
            date: c.date,
            location: c.location,
            leader: c.leader,
            budget: c.budget,
            fundAllocation: c.fundAllocation,
            note: c.note,
            transferCode: c.transferCode,
            accountId: c.accountId,
            status: c.status,
          }}
          remaining={c.remaining}
        />
      )}

      <CampaignReport
        c={c}
        expenseActions={canEdit ? (x) => <ExpenseActions expense={{ ...x }} categories={CATEGORIES} accounts={acc} campaignId={c.id} /> : undefined}
        donationActions={canEdit ? (d) => <DonationDelete id={d.id} /> : undefined}
      />
    </div>
  );
}
