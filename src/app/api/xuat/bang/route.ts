import ExcelJS from "exceljs";
import { getMembersWithCoverage, getSettings } from "@/lib/data";
import { cellStatus, currentMonthIdx, dateToIdx, toIdx } from "@/lib/months";
import { MONEY, fill, styleHeader, xlsxResponse } from "@/lib/excel";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const [members, s] = await Promise.all([getMembersWithCoverage(), getSettings()]);
  const cur = currentMonthIdx();
  const from = toIdx(url.searchParams.get("from") ?? s.startMonth);
  const months = Array.from({ length: 12 }, (_, i) => from + i);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Cúng dường");
  ws.addRow([`Cúng Dường – ${s.groupName}`]).font = { bold: true, size: 14 };
  const head = ws.addRow(["STT", "Họ và tên", ...months.map((m) => `Tháng ${(m % 12) + 1}/${Math.floor(m / 12)}`), "Cộng", "Đã đóng đến", "Còn thiếu"]);
  styleHeader(head);
  const colors = { paid: "FFDCEFE0", prepaid: "FFE0F2FE", owed: "FFFEE2E2", before: "FFF5F5F4", future: "FFFFFFFF" } as const;
  members.forEach((m, i) => {
    const paid = months.map((mi) => m.contributions.filter((c) => dateToIdx(c.date) === mi).reduce((s2, c) => s2 + c.amount, 0));
    const r = ws.addRow([
      i + 1,
      m.name,
      ...paid.map((p) => p || null),
      paid.reduce((a, b) => a + b, 0),
      m.cov.paidThrough >= m.cov.start ? `T${(m.cov.paidThrough % 12) + 1}/${Math.floor(m.cov.paidThrough / 12)}` : "",
      m.cov.owedAmount || null,
    ]);
    months.forEach((mi, k) => {
      r.getCell(3 + k).fill = fill(colors[cellStatus(m.cov, mi, cur)]);
    });
  });
  const total = ws.addRow(["", "Tổng", ...months.map((_, k) => members.reduce((s2, m) => s2 + m.contributions.filter((c) => dateToIdx(c.date) === months[k]).reduce((a, c) => a + c.amount, 0), 0))]);
  total.font = { bold: true };
  ws.getColumn(1).width = 5;
  ws.getColumn(2).width = 28;
  for (let c = 3; c <= months.length + 5; c++) {
    ws.getColumn(c).width = 13;
    ws.getColumn(c).numFmt = MONEY;
  }
  ws.views = [{ state: "frozen", xSplit: 2, ySplit: 2 }];
  return xlsxResponse(wb, `cung-duong-${url.searchParams.get("from") ?? s.startMonth}.xlsx`);
}
