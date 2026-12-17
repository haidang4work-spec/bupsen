"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { COOKIE, signSession } from "@/lib/session";
import { audit, getSettings } from "@/lib/data";
import { parseMoney, todayVN, vndd, fold } from "@/lib/format";
import { SEED_ROWS, SEED_YEAR } from "@/lib/seed-data";

type Result = { ok: true; id?: string; message?: string } | { ok: false; error: string };

function str(fd: FormData, k: string): string {
  return String(fd.get(k) ?? "").trim();
}
function opt(fd: FormData, k: string): string | null {
  const v = str(fd, k);
  return v ? v : null;
}
function money(fd: FormData, k: string): number {
  return parseMoney(str(fd, k));
}
function done() {
  revalidatePath("/", "layout");
}
async function guard<T>(fn: () => Promise<T>): Promise<T | { ok: false; error: string }> {
  try {
    await requireAdmin();
    return await fn();
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/* ---------------- Đăng nhập ---------------- */

export async function login(_: unknown, fd: FormData): Promise<{ error?: string }> {
  const pw = str(fd, "password");
  const next = str(fd, "next") || "/";
  let role: "admin" | "viewer" | null = null;
  if (process.env.ADMIN_PASSWORD && pw === process.env.ADMIN_PASSWORD) role = "admin";
  else if (process.env.VIEWER_PASSWORD && pw === process.env.VIEWER_PASSWORD) role = "viewer";
  if (!role) return { error: "Mật khẩu không đúng." };
  const c = await cookies();
  c.set(COOKIE, await signSession(role), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 86400,
  });
  redirect(next.startsWith("/") ? next : "/");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/dang-nhap");
}

/* ---------------- Cúng dường ---------------- */

export async function addContribution(input: {
  memberId: string;
  amount: number;
  date?: string;
  kind?: "MONTHLY" | "EXTRA";
  accountId?: string | null;
  note?: string;
}): Promise<Result> {
  return guard(async () => {
    if (!input.amount || input.amount <= 0) return { ok: false as const, error: "Số tiền không hợp lệ." };
    const m = await prisma.member.findUnique({ where: { id: input.memberId } });
    if (!m) return { ok: false as const, error: "Không tìm thấy thành viên." };
    const c = await prisma.contribution.create({
      data: {
        memberId: m.id,
        amount: Math.round(input.amount),
        date: input.date || todayVN(),
        kind: input.kind ?? "MONTHLY",
        accountId: input.accountId || null,
        note: input.note || null,
      },
    });
    await audit("Ghi nhận cúng dường", `${m.name}: ${vndd(c.amount)} (${c.date})`);
    done();
    return { ok: true as const, id: c.id, message: `Đã ghi ${vndd(c.amount)} cho ${m.name}` };
  });
}

export async function deleteContribution(id: string): Promise<Result> {
  return guard(async () => {
    const c = await prisma.contribution.delete({ where: { id }, include: { member: true } });
    await audit("Xoá khoản cúng dường", `${c.member.name}: ${vndd(c.amount)} (${c.date})`);
    done();
    return { ok: true as const };
  });
}

export async function updateContribution(id: string, fd: FormData): Promise<Result> {
  return guard(async () => {
    const amount = money(fd, "amount");
    if (amount <= 0) return { ok: false as const, error: "Số tiền không hợp lệ." };
    const c = await prisma.contribution.update({
      where: { id },
      data: {
        amount,
        date: str(fd, "date") || todayVN(),
        kind: str(fd, "kind") === "EXTRA" ? "EXTRA" : "MONTHLY",
        accountId: opt(fd, "accountId"),
        note: opt(fd, "note"),
      },
      include: { member: true },
    });
    await audit("Sửa khoản cúng dường", `${c.member.name}: ${vndd(c.amount)} (${c.date})`);
    done();
    return { ok: true as const };
  });
}

/* ---------------- Thành viên ---------------- */

export async function saveMember(id: string | null, fd: FormData): Promise<Result> {
  return guard(async () => {
    const name = str(fd, "name");
    if (!name) return { ok: false as const, error: "Vui lòng nhập họ tên." };
    const rate = str(fd, "monthlyAmount") ? money(fd, "monthlyAmount") : null;
    const data = {
      name,
      phone: opt(fd, "phone"),
      note: opt(fd, "note"),
      monthlyAmount: rate,
      startMonth: opt(fd, "startMonth"),
      active: fd.get("active") !== null ? str(fd, "active") !== "false" : true,
    };
    if (id) {
      await prisma.member.update({ where: { id }, data });
      await audit("Sửa thành viên", name);
      done();
      return { ok: true as const, id };
    }
    const max = await prisma.member.aggregate({ _max: { sortOrder: true } });
    const m = await prisma.member.create({ data: { ...data, sortOrder: (max._max.sortOrder ?? 0) + 1 } });
    await audit("Thêm thành viên", name);
    done();
    return { ok: true as const, id: m.id };
  });
}

export async function deleteMember(id: string): Promise<Result> {
  return guard(async () => {
    const m = await prisma.member.delete({ where: { id } });
    await audit("Xoá thành viên", m.name);
    done();
    return { ok: true as const };
  });
}

/* ---------------- Cài đặt & tài khoản ---------------- */

export async function saveSettings(fd: FormData): Promise<Result> {
  return guard(async () => {
    await getSettings();
    await prisma.setting.update({
      where: { id: 1 },
      data: {
        groupName: str(fd, "groupName") || "Nhóm Búp Sen",
        monthlyAmount: money(fd, "monthlyAmount") || 50000,
        startMonth: str(fd, "startMonth") || "2026-07",
        transferPrefix: (str(fd, "transferPrefix") || "BUPSEN").toUpperCase(),
      },
    });
    await audit("Sửa cài đặt", "");
    done();
    return { ok: true as const };
  });
}

export async function saveAccount(id: string | null, fd: FormData): Promise<Result> {
  return guard(async () => {
    const accountNumber = str(fd, "accountNumber").replace(/\s/g, "");
    const bankBin = str(fd, "bankBin");
    if (!accountNumber || !bankBin) return { ok: false as const, error: "Thiếu ngân hàng hoặc số tài khoản." };
    const isDefault = str(fd, "isDefault") === "on";
    const data = {
      bankBin,
      bankName: str(fd, "bankName"),
      accountNumber,
      accountName: fold(str(fd, "accountName")).toUpperCase(),
      holderName: str(fd, "holderName"),
      purpose: opt(fd, "purpose"),
      fromDate: opt(fd, "fromDate"),
      toDate: opt(fd, "toDate"),
      handoverNote: opt(fd, "handoverNote"),
      active: str(fd, "active") !== "false",
      isDefault,
    };
    const count = await prisma.bankAccount.count();
    if (count === 0) data.isDefault = true;
    if (data.isDefault) await prisma.bankAccount.updateMany({ data: { isDefault: false } });
    const acc = id
      ? await prisma.bankAccount.update({ where: { id }, data })
      : await prisma.bankAccount.create({ data });
    await audit(id ? "Sửa tài khoản" : "Thêm tài khoản", `${acc.bankName} ${acc.accountNumber} – ${acc.holderName}`);
    done();
    return { ok: true as const, id: acc.id };
  });
}

export async function deleteAccount(id: string): Promise<Result> {
  return guard(async () => {
    const a = await prisma.bankAccount.delete({ where: { id } });
    await audit("Xoá tài khoản", `${a.bankName} ${a.accountNumber}`);
    done();
    return { ok: true as const };
  });
}

/* ---------------- Sổ quỹ ---------------- */

export async function addFundEntry(fd: FormData): Promise<Result> {
  return guard(async () => {
    const amt = money(fd, "amount");
    const description = str(fd, "description");
    if (!amt || !description) return { ok: false as const, error: "Nhập nội dung và số tiền." };
    const sign = str(fd, "direction") === "out" ? -1 : 1;
    const e = await prisma.fundEntry.create({
      data: { amount: sign * Math.abs(amt), description, date: str(fd, "date") || todayVN(), accountId: opt(fd, "accountId") },
    });
    await audit("Thu/chi quỹ", `${description}: ${vndd(e.amount)}`);
    done();
    return { ok: true as const };
  });
}

export async function deleteFundEntry(id: string): Promise<Result> {
  return guard(async () => {
    const e = await prisma.fundEntry.delete({ where: { id } });
    await audit("Xoá thu/chi quỹ", `${e.description}: ${vndd(e.amount)}`);
    done();
    return { ok: true as const };
  });
}

/* ---------------- Đợt từ thiện ---------------- */

export async function saveCampaign(id: string | null, fd: FormData): Promise<Result> {
  return guard(async () => {
    const name = str(fd, "name");
    if (!name) return { ok: false as const, error: "Vui lòng nhập tên đợt." };
    const data = {
      name,
      date: str(fd, "date") || todayVN(),
      location: opt(fd, "location"),
      leader: opt(fd, "leader"),
      budget: money(fd, "budget"),
      fundAllocation: money(fd, "fundAllocation"),
      note: opt(fd, "note"),
      transferCode: opt(fd, "transferCode")?.toUpperCase() ?? null,
      accountId: opt(fd, "accountId"),
      status: str(fd, "status") === "DONE" ? ("DONE" as const) : ("PLANNING" as const),
    };
    const c = id
      ? await prisma.campaign.update({ where: { id }, data })
      : await prisma.campaign.create({ data });
    await audit(id ? "Sửa đợt từ thiện" : "Tạo đợt từ thiện", name);
    done();
    return { ok: true as const, id: c.id };
  });
}

export async function deleteCampaign(id: string): Promise<Result> {
  return guard(async () => {
    const c = await prisma.campaign.delete({ where: { id } });
    await audit("Xoá đợt từ thiện", c.name);
    done();
    return { ok: true as const };
  });
}

/** Trả phần dư về quỹ: giảm số tiền lấy từ quỹ xuống đúng bằng phần còn thiếu */
export async function settleCampaign(id: string): Promise<Result> {
  return guard(async () => {
    const c = await prisma.campaign.findUniqueOrThrow({ where: { id }, include: { donations: true, expenses: true } });
    const donated = c.donations.reduce((s, d) => s + d.amount, 0);
    const spent = c.expenses.reduce((s, x) => s + x.amount, 0);
    const need = Math.max(0, spent - donated);
    const returned = c.fundAllocation - need;
    await prisma.campaign.update({ where: { id }, data: { fundAllocation: need, status: "DONE" } });
    await audit("Quyết toán đợt", `${c.name}: trả lại quỹ ${vndd(Math.max(0, returned))}`);
    done();
    return { ok: true as const, message: returned > 0 ? `Đã trả lại quỹ ${vndd(returned)}` : "Đã quyết toán" };
  });
}

export async function addDonation(campaignId: string, fd: FormData): Promise<Result> {
  return guard(async () => {
    const amount = money(fd, "amount");
    const donorName = str(fd, "donorName");
    if (!amount || !donorName) return { ok: false as const, error: "Nhập tên và số tiền." };
    await prisma.campaignDonation.create({
      data: { campaignId, amount, donorName, date: str(fd, "date") || todayVN(), accountId: opt(fd, "accountId"), note: opt(fd, "note") },
    });
    await audit("Đóng góp đợt", `${donorName}: ${vndd(amount)}`);
    done();
    return { ok: true as const };
  });
}

export async function deleteDonation(id: string): Promise<Result> {
  return guard(async () => {
    const d = await prisma.campaignDonation.delete({ where: { id } });
    await audit("Xoá đóng góp đợt", `${d.donorName}: ${vndd(d.amount)}`);
    done();
    return { ok: true as const };
  });
}

export async function saveExpense(campaignId: string, id: string | null, fd: FormData): Promise<Result> {
  return guard(async () => {
    const description = str(fd, "description");
    const quantity = Number(str(fd, "quantity").replace(",", ".")) || 1;
    const unitPrice = money(fd, "unitPrice");
    const amount = str(fd, "amount") ? money(fd, "amount") : Math.round(quantity * unitPrice);
    if (!description || amount <= 0) return { ok: false as const, error: "Nhập nội dung và số tiền." };
    const receipt = str(fd, "receipt");
    const data = {
      campaignId,
      description,
      category: str(fd, "category") || "Khác",
      quantity,
      unitPrice: unitPrice || amount,
      amount,
      paidBy: opt(fd, "paidBy"),
      date: str(fd, "date") || todayVN(),
      accountId: opt(fd, "accountId"),
      note: opt(fd, "note"),
      ...(receipt === "__remove__" ? { receipt: null } : receipt ? { receipt } : {}),
    };
    if (receipt && receipt !== "__remove__" && receipt.length > 2_500_000)
      return { ok: false as const, error: "Ảnh hoá đơn quá lớn." };
    if (id) await prisma.campaignExpense.update({ where: { id }, data });
    else await prisma.campaignExpense.create({ data });
    await audit(id ? "Sửa khoản chi" : "Thêm khoản chi", `${description}: ${vndd(amount)}`);
    done();
    return { ok: true as const };
  });
}

export async function deleteExpense(id: string): Promise<Result> {
  return guard(async () => {
    const x = await prisma.campaignExpense.delete({ where: { id } });
    await audit("Xoá khoản chi", `${x.description}: ${vndd(x.amount)}`);
    done();
    return { ok: true as const };
  });
}

/* ---------------- Nhập dữ liệu ---------------- */

export async function seedInitialData(): Promise<Result> {
  return guard(async () => {
    if ((await prisma.member.count()) > 0) return { ok: false as const, error: "Đã có dữ liệu thành viên, không nạp lại." };
    await getSettings();
    let i = 0;
    for (const [name, months] of SEED_ROWS) {
      i++;
      await prisma.member.create({
        data: {
          name,
          sortOrder: i,
          contributions: {
            create: Object.entries(months).map(([m, amount]) => ({
              amount,
              date: `${SEED_YEAR}-${String(m).padStart(2, "0")}-10`,
              note: "Nhập từ bảng Excel",
            })),
          },
        },
      });
    }
    await audit("Nạp dữ liệu ban đầu", `${SEED_ROWS.length} thành viên từ bảng Excel 2026`);
    done();
    return { ok: true as const, message: `Đã nạp ${SEED_ROWS.length} thành viên` };
  });
}

function cellNumber(v: ExcelJS.CellValue): number {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  if (typeof v === "object" && "result" in v && typeof v.result === "number") return v.result;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s || s === "/") return 0;
    return parseMoney(s);
  }
  return 0;
}
function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return "";
  if (typeof v === "object" && "richText" in v) return v.richText.map((r) => r.text).join("");
  if (typeof v === "object" && "result" in v) return String(v.result ?? "");
  return String(v).trim();
}

/**
 * Nhập file Excel theo mẫu cũ: có cột "Họ và tên" và các cột "Tháng 7", "Tháng 8"...
 * Tháng 7–12 thuộc năm bắt đầu, tháng 1–6 thuộc năm sau.
 */
export async function importExcel(fd: FormData): Promise<Result> {
  return guard(async () => {
    const file = fd.get("file");
    const year = Number(str(fd, "year")) || new Date().getFullYear();
    const firstMonth = Number(str(fd, "firstMonth")) || 7;
    if (!(file instanceof File)) return { ok: false as const, error: "Chưa chọn file." };
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as unknown as ArrayBuffer);
    const ws = wb.worksheets[0];
    let headerRow = 0;
    let nameCol = 0;
    const monthCols: { col: number; month: number }[] = [];
    ws.eachRow((row, r) => {
      if (headerRow) return;
      row.eachCell((cell, c) => {
        const t = fold(cellText(cell.value));
        if (t.includes("ho va ten") || t === "ho ten" || t === "ten") nameCol = c;
        const mm = t.match(/^thang\s*(\d{1,2})/);
        if (mm) monthCols.push({ col: c, month: Number(mm[1]) });
      });
      if (nameCol && monthCols.length) headerRow = r;
      else { nameCol = 0; monthCols.length = 0; }
    });
    if (!headerRow) return { ok: false as const, error: 'Không tìm thấy dòng tiêu đề có "Họ và tên" và "Tháng ...".' };

    const existing = await prisma.member.findMany();
    const byName = new Map(existing.map((m) => [fold(m.name), m]));
    let order = existing.reduce((s, m) => Math.max(s, m.sortOrder), 0);
    let members = 0, payments = 0;
    for (let r = headerRow + 1; r <= ws.rowCount; r++) {
      const row = ws.getRow(r);
      const name = cellText(row.getCell(nameCol).value);
      if (!name || fold(name).startsWith("tong")) continue;
      let m = byName.get(fold(name));
      if (!m) {
        m = await prisma.member.create({ data: { name, sortOrder: ++order } });
        byName.set(fold(name), m);
        members++;
      }
      for (const { col, month } of monthCols) {
        const amount = cellNumber(row.getCell(col).value);
        if (amount <= 0) continue;
        const y = month >= firstMonth ? year : year + 1;
        await prisma.contribution.create({
          data: { memberId: m.id, amount, date: `${y}-${String(month).padStart(2, "0")}-10`, note: "Nhập từ Excel" },
        });
        payments++;
      }
    }
    await audit("Nhập Excel", `${members} thành viên mới, ${payments} khoản đóng`);
    done();
    return { ok: true as const, message: `Đã nhập ${members} thành viên mới và ${payments} khoản đóng.` };
  });
}
