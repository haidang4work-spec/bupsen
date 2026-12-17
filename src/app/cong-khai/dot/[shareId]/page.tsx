import { notFound } from "next/navigation";
import { loadCampaign } from "@/lib/campaign";
import { fmtDate } from "@/lib/format";
import { CampaignReport } from "@/components/CampaignReport";
import { PrintButton } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  const c = await loadCampaign({ shareId });
  if (!c) notFound();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-lotus-700">Báo cáo công khai</div>
          <h1 className="text-2xl font-bold">{c.name}</h1>
          <p className="text-sm text-stone-500">
            {[fmtDate(c.date), c.location, c.leader && `Phụ trách: ${c.leader}`, c.status === "DONE" ? "Đã quyết toán" : "Đang thực hiện"].filter(Boolean).join(" · ")}
          </p>
        </div>
        <PrintButton />
      </div>
      {c.note && <p className="text-stone-600">{c.note}</p>}
      <CampaignReport c={c} />
    </div>
  );
}
