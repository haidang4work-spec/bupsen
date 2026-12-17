import type { CampaignData } from "@/lib/campaign";
import { fmtDate, vnd, vndd } from "@/lib/format";
import { VietQr } from "./Qr";
import { Stat } from "./Page";
import { transferText } from "@/lib/format";

export async function CampaignReport({
  c,
  expenseActions,
  donationActions,
}: {
  c: CampaignData;
  expenseActions?: (x: CampaignData["expenses"][number]) => React.ReactNode;
  donationActions?: (d: CampaignData["donations"][number]) => React.ReactNode;
}) {
  const maxCat = Math.max(1, ...c.byCategory.map(([, v]) => v));
  const code = c.transferCode || `TUTHIEN ${transferText(c.name)}`.slice(0, 40);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Tổng nguồn" value={vndd(c.sources)} sub={`Quỹ ${vndd(c.fundAllocation)} + đóng góp ${vndd(c.donated)}`} />
        <Stat label="Đã chi" value={vndd(c.spent)} tone="red" sub={`${c.expenses.length} khoản`} />
        <Stat label={c.remaining >= 0 ? "Còn dư" : "Thiếu"} value={vndd(Math.abs(c.remaining))} tone={c.remaining >= 0 ? "leaf" : "red"} />
        <Stat
          label="Ngân sách"
          value={c.budget ? vndd(c.budget) : "—"}
          tone={c.budget && c.spent > c.budget ? "red" : "stone"}
          sub={c.budget ? (c.spent > c.budget ? `Vượt ${vndd(c.spent - c.budget)}` : `Còn ${vndd(c.budget - c.spent)} so với dự kiến`) : undefined}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="card p-4 md:col-span-2">
          <h2 className="mb-2 font-semibold">Chi tiết chi ({c.expenses.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-stone-500">
                <tr className="border-b border-stone-100">
                  <th className="py-2 pr-2">Ngày</th>
                  <th className="py-2 pr-2">Nội dung</th>
                  <th className="py-2 pr-2 text-right">SL × Đơn giá</th>
                  <th className="py-2 text-right">Thành tiền</th>
                  {expenseActions && <th className="no-print" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {c.expenses.map((x) => (
                  <tr key={x.id} className="align-top">
                    <td className="py-2 pr-2 whitespace-nowrap text-stone-500">{fmtDate(x.date).slice(0, 5)}</td>
                    <td className="py-2 pr-2">
                      <div className="font-medium">{x.description}</div>
                      <div className="text-xs text-stone-500">
                        {x.category}
                        {x.paidBy ? ` · ${x.paidBy} chi` : ""}
                        {x.note ? ` · ${x.note}` : ""}
                        {x.hasReceipt && (
                          <>
                            {" · "}
                            <a href={`/api/bien-lai/${x.id}`} target="_blank" className="text-lotus-600 underline">hoá đơn</a>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="num py-2 pr-2 text-right whitespace-nowrap text-stone-500">
                      {x.quantity !== 1 ? `${vnd(x.quantity)} × ${vnd(x.unitPrice)}` : ""}
                    </td>
                    <td className="num py-2 text-right font-semibold whitespace-nowrap">{vnd(x.amount)}</td>
                    {expenseActions && <td className="no-print pl-2 text-right whitespace-nowrap">{expenseActions(x)}</td>}
                  </tr>
                ))}
                {c.expenses.length === 0 && (
                  <tr><td colSpan={5} className="py-4 text-center text-stone-500">Chưa có khoản chi.</td></tr>
                )}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-stone-200 font-bold">
                  <td colSpan={3} className="py-2">Tổng chi</td>
                  <td className="num py-2 text-right">{vnd(c.spent)}</td>
                  {expenseActions && <td />}
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <div className="space-y-4">
          <section className="card p-4">
            <h2 className="mb-2 font-semibold">Chi theo danh mục</h2>
            <ul className="space-y-2 text-sm">
              {c.byCategory.map(([cat, v]) => (
                <li key={cat}>
                  <div className="flex justify-between"><span>{cat}</span><span className="num font-semibold">{vnd(v)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-stone-100"><div className="h-full rounded-full bg-lotus-500" style={{ width: `${(v / maxCat) * 100}%` }} /></div>
                </li>
              ))}
              {c.byCategory.length === 0 && <li className="text-stone-500">—</li>}
            </ul>
          </section>

          <section className="card p-4">
            <h2 className="mb-2 font-semibold">Nguồn tiền</h2>
            <ul className="divide-y divide-stone-100 text-sm">
              <li className="flex justify-between py-2"><span>Quỹ Búp Sen</span><span className="num font-semibold">{vnd(c.fundAllocation)}</span></li>
              {c.donations.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 py-2">
                  <span>
                    {d.donorName}
                    <span className="block text-xs text-stone-400">{fmtDate(d.date)}{d.note ? ` · ${d.note}` : ""}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="num font-semibold">{vnd(d.amount)}</span>
                    {donationActions?.(d)}
                  </span>
                </li>
              ))}
              <li className="flex justify-between py-2 font-bold"><span>Tổng</span><span className="num">{vnd(c.sources)}</span></li>
            </ul>
          </section>

          {c.account && (
            <section className="card p-4 text-center">
              <h2 className="mb-2 font-semibold">Đóng góp cho đợt này</h2>
              <div className="flex justify-center"><VietQr bin={c.account.bankBin} accountNumber={c.account.accountNumber} message={code} size={180} /></div>
              <div className="mt-2 text-sm">
                <div className="font-semibold">{c.account.bankName} · {c.account.accountNumber}</div>
                <div>{c.account.accountName}</div>
                <div className="text-stone-500">Nội dung: <b>{code}</b></div>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
