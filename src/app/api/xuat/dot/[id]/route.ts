import ExcelJS from "exceljs";
import { loadCampaign } from "@/lib/campaign";
import { fmtDate, transferText } from "@/lib/format";
import { MONEY, styleHeader, xlsxResponse } from "@/lib/excel";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await loadCampaign({ id });
  if (!c) return new Response("Not found", { status: 404 });
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Báo cáo");
  ws.addRow([`Báo cáo đợt từ thiện: ${c.name}`]).font = { bold: true, size: 14 };
  ws.addRow([`Ngày: ${fmtDate(c.date)}${c.location ? " · " + c.location : ""}${c.leader ? " · Phụ trách: " + c.leader : ""}`]);
  ws.addRow([]);
  ws.addRow(["TỔNG HỢP"]).font = { bold: true };
  ws.addRow(["Lấy từ Quỹ Búp Sen", c.fundAllocation]);
  ws.addRow(["Đóng góp riêng", c.donated]);
  ws.addRow(["Tổng nguồn", c.sources]).font = { bold: true };
  ws.addRow(["Tổng chi", c.spent]).font = { bold: true };
  ws.addRow([c.remaining >= 0 ? "Còn dư" : "Thiếu", Math.abs(c.remaining)]).font = { bold: true };
  if (c.budget) ws.addRow(["Ngân sách dự kiến", c.budget]);
  ws.addRow([]);
  ws.addRow(["CHI TIẾT CHI"]).font = { bold: true };
  styleHeader(ws.addRow(["Ngày", "Nội dung", "Danh mục", "Số lượng", "Đơn giá", "Thành tiền", "Người chi", "Ghi chú"]));
  for (const x of c.expenses) ws.addRow([fmtDate(x.date), x.description, x.category, x.quantity, x.unitPrice, x.amount, x.paidBy ?? "", x.note ?? ""]);
  ws.addRow(["", "Tổng chi", "", "", "", c.spent]).font = { bold: true };
  ws.addRow([]);
  ws.addRow(["NGUỒN ĐÓNG GÓP"]).font = { bold: true };
  styleHeader(ws.addRow(["Ngày", "Người đóng góp", "Số tiền", "Ghi chú"]));
  ws.addRow(["", "Quỹ Búp Sen", c.fundAllocation]);
  for (const d of c.donations) ws.addRow([fmtDate(d.date), d.donorName, d.amount, d.note ?? ""]);
  ws.addRow([]);
  ws.addRow(["CHI THEO DANH MỤC"]).font = { bold: true };
  for (const [cat, v] of c.byCategory) ws.addRow([cat, v]);
  [14, 40, 18, 12, 14, 14, 18, 24].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  ws.eachRow((r) => r.eachCell((cell) => typeof cell.value === "number" && cell.value >= 1000 && (cell.numFmt = MONEY)));
  return xlsxResponse(wb, `bao-cao-${transferText(c.name).replace(/ /g, "-").toLowerCase()}.xlsx`);
}
