import ExcelJS from "exceljs";
import { getLedger } from "@/lib/data";
import { prisma } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { MONEY, styleHeader, xlsxResponse } from "@/lib/excel";

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const from = sp.get("from") ?? "";
  const to = sp.get("to") ?? "";
  const acc = sp.get("acc") ?? "";
  const type = sp.get("type") ?? "";
  const [ledger, accounts] = await Promise.all([getLedger(), prisma.bankAccount.findMany()]);
  const accName = new Map(accounts.map((a) => [a.id, `${a.bankName} ${a.accountNumber}`]));
  const scoped = ledger.filter((l) => !acc || (acc === "none" ? !l.accountId : l.accountId === acc));
  let bal = 0;
  const rows = scoped.map((l) => ({ ...l, balance: (bal += l.amount) }));
  const opening = rows.filter((l) => from && l.date < from).reduce((s, l) => s + l.amount, 0);
  const shown = rows.filter((l) => (!from || l.date >= from) && (!to || l.date <= to) && (!type || l.type === type));

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Sao kê quỹ");
  ws.addRow([`Sao kê Quỹ Búp Sen ${from ? "từ " + fmtDate(from) : ""} ${to ? "đến " + fmtDate(to) : ""}`]).font = { bold: true, size: 14 };
  styleHeader(ws.addRow(["Ngày", "Nội dung", "Tài khoản", "Thu", "Chi", "Số dư"]));
  if (from) ws.addRow([fmtDate(from), "Số dư đầu kỳ", "", null, null, opening]).font = { italic: true };
  for (const l of shown) {
    ws.addRow([fmtDate(l.date), l.description, l.accountId ? accName.get(l.accountId) ?? "" : "Tiền mặt", l.amount > 0 ? l.amount : null, l.amount < 0 ? -l.amount : null, l.balance]);
  }
  const t = ws.addRow(["", "Cộng", "", shown.filter((l) => l.amount > 0).reduce((s, l) => s + l.amount, 0), shown.filter((l) => l.amount < 0).reduce((s, l) => s - l.amount, 0), shown.at(-1)?.balance ?? opening]);
  t.font = { bold: true };
  [12, 60, 26, 14, 14, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  [4, 5, 6].forEach((c) => (ws.getColumn(c).numFmt = MONEY));
  return xlsxResponse(wb, `sao-ke-quy${from ? "-" + from : ""}${to ? "-" + to : ""}.xlsx`);
}
