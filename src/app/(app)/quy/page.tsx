import Link from "next/link";
import { getLedger } from "@/lib/data";
import { prisma } from "@/lib/db";
import { getRole } from "@/lib/auth";
import { fmtDate, vnd, vndd } from "@/lib/format";
import { PageHead, Stat } from "@/components/Page";
import { PrintButton } from "@/components/ui";
import { FundEntryForm, DeleteFundEntry } from "./FundForms";

const TYPE_LABEL: Record<string, string> = {
  monthly: "Cúng dường",
  extra: "Cúng dường thêm",
  donation: "Đóng góp đợt",
  expense: "Chi từ thiện",
  fund: "Thu/chi khác",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; acc?: string; type?: string }> }) {
  const sp = await searchParams;
  const [ledger, accounts, role] = await Promise.all([getLedger(), prisma.bankAccount.findMany({ orderBy: { createdAt: "asc" } }), getRole()]);
  const canEdit = role === "admin";
  const accFilter = sp.acc ?? "";
  const scoped = ledger.filter((l) => !accFilter || (accFilter === "none" ? !l.accountId : l.accountId === accFilter));

  let running = 0;
  const withBal = scoped.map((l) => ({ ...l, balance: (running += l.amount) }));
  const from = sp.from ?? "";
  const to = sp.to ?? "";
  const opening = withBal.filter((l) => from && l.date < from).reduce((s, l) => s + l.amount, 0);
  const shown = withBal.filter((l) => (!from || l.date >= from) && (!to || l.date <= to) && (!sp.type || l.type === sp.type));
  const totalIn = shown.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0);
  const totalOut = shown.filter((l) => l.amount < 0).reduce((s, l) => s - l.amount, 0);
  const balance = withBal.filter((l) => !to || l.date <= to).reduce((s, l) => s + l.amount, 0);

  const byAccount = [
    ...accounts.map((a) => ({ label: `${a.bankName} · ${a.accountNumber} (${a.holderName})`, sum: ledger.filter((l) => l.accountId === a.id).reduce((s, l) => s + l.amount, 0) })),
    { label: "Tiền mặt / chưa gán tài khoản", sum: ledger.filter((l) => !l.accountId).reduce((s, l) => s + l.amount, 0) },
  ];
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <div className="space-y-4">
      <PageHead title="Sổ quỹ – Sao kê" sub="Mọi khoản thu (cúng dường, đóng góp) và chi (từ thiện, chi khác)">
        <a className="btn-green" href={`/api/xuat/quy?${qs}`}>Xuất Excel</a>
        <PrintButton />
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label={to ? `Số dư đến ${fmtDate(to)}` : "Số dư hiện tại"} value={vndd(balance)} tone="lotus" />
        <Stat label="Tổng thu (đang lọc)" value={vndd(totalIn)} tone="leaf" />
        <Stat label="Tổng chi (đang lọc)" value={vndd(totalOut)} tone="red" />
        <Stat label="Số dư đầu kỳ" value={from ? vndd(opening) : "—"} />
      </div>

      <form className="card no-print grid grid-cols-2 gap-3 p-4 md:grid-cols-5">
        <div>
          <label className="label">Từ ngày</label>
          <input type="date" name="from" defaultValue={from} className="input" />
        </div>
        <div>
          <label className="label">Đến ngày</label>
          <input type="date" name="to" defaultValue={to} className="input" />
        </div>
        <div>
          <label className="label">Tài khoản</label>
          <select name="acc" defaultValue={accFilter} className="input">
            <option value="">Tất cả</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.bankName} · {a.accountNumber}</option>)}
            <option value="none">Tiền mặt / chưa gán</option>
          </select>
        </div>
        <div>
          <label className="label">Loại</label>
          <select name="type" defaultValue={sp.type ?? ""} className="input">
            <option value="">Tất cả</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="col-span-2 flex items-end gap-2 md:col-span-1">
          <button className="btn-primary flex-1">Lọc</button>
          <Link href="/quy" className="btn-ghost">Xoá lọc</Link>
        </div>
      </form>

      {canEdit && <FundEntryForm accounts={accounts.map((a) => ({ id: a.id, label: `${a.bankName} · ${a.accountNumber}` }))} />}

      <section className="card overflow-hidden">
        <div className="hidden md:block">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-xs text-stone-500">
              <tr>
                <th className="px-3 py-2">Ngày</th>
                <th className="px-3 py-2">Nội dung</th>
                <th className="px-3 py-2">Loại</th>
                <th className="px-3 py-2 text-right">Thu</th>
                <th className="px-3 py-2 text-right">Chi</th>
                <th className="px-3 py-2 text-right">Số dư</th>
                {canEdit && <th className="no-print" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {from && (
                <tr className="bg-stone-50/50 text-stone-500">
                  <td className="px-3 py-2">{fmtDate(from)}</td>
                  <td className="px-3 py-2" colSpan={4}>Số dư đầu kỳ</td>
                  <td className="num px-3 py-2 text-right">{vnd(opening)}</td>
                  {canEdit && <td />}
                </tr>
              )}
              {[...shown].reverse().map((l) => (
                <tr key={l.id}>
                  <td className="px-3 py-2 whitespace-nowrap">{fmtDate(l.date)}</td>
                  <td className="px-3 py-2">{l.link ? <Link href={l.link} className="hover:text-lotus-600">{l.description}</Link> : l.description}</td>
                  <td className="px-3 py-2 text-xs text-stone-500">{TYPE_LABEL[l.type]}</td>
                  <td className="num px-3 py-2 text-right text-leaf-700">{l.amount > 0 ? vnd(l.amount) : ""}</td>
                  <td className="num px-3 py-2 text-right text-red-600">{l.amount < 0 ? vnd(-l.amount) : ""}</td>
                  <td className="num px-3 py-2 text-right font-semibold">{vnd(l.balance)}</td>
                  {canEdit && <td className="no-print px-2">{l.type === "fund" && <DeleteFundEntry id={l.id} />}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="divide-y divide-stone-100 md:hidden">
          {[...shown].reverse().map((l) => (
            <li key={l.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <div>{l.description}</div>
                <div className="text-xs text-stone-400">{fmtDate(l.date)} · {TYPE_LABEL[l.type]} · dư {vnd(l.balance)}</div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className={`num font-semibold ${l.amount >= 0 ? "text-leaf-700" : "text-red-600"}`}>{l.amount >= 0 ? "+" : ""}{vnd(l.amount)}</span>
                {canEdit && l.type === "fund" && <DeleteFundEntry id={l.id} />}
              </div>
            </li>
          ))}
        </ul>
        {shown.length === 0 && <div className="p-6 text-center text-sm text-stone-500">Không có giao dịch.</div>}
      </section>

      <section className="card p-4">
        <h2 className="mb-2 font-semibold">Số dư theo tài khoản</h2>
        <ul className="divide-y divide-stone-100 text-sm">
          {byAccount.map((a) => (
            <li key={a.label} className="flex justify-between py-2"><span>{a.label}</span><span className="num font-semibold">{vndd(a.sum)}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
