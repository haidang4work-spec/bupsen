/** Tháng được biểu diễn bằng số nguyên: year*12 + (month-1) */
export type MonthIdx = number;

export function toIdx(ym: string): MonthIdx {
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + (m - 1);
}
export function fromIdx(i: MonthIdx): string {
  const y = Math.floor(i / 12);
  const m = (i % 12) + 1;
  return `${y}-${String(m).padStart(2, "0")}`;
}
export function labelIdx(i: MonthIdx, short = false): string {
  const y = Math.floor(i / 12);
  const m = (i % 12) + 1;
  return short ? `T${m}/${String(y).slice(2)}` : `Tháng ${m}/${y}`;
}
export function dateToIdx(date: string): MonthIdx {
  return toIdx(date.slice(0, 7));
}

export type MemberLike = {
  monthlyAmount: number | null;
  startMonth: string | null;
  active: boolean;
};
export type ContributionLike = { amount: number; date: string; kind: "MONTHLY" | "EXTRA" };

export type Coverage = {
  rate: number;
  start: MonthIdx;
  /** Tổng tiền hằng tháng đã đóng */
  totalMonthly: number;
  totalExtra: number;
  /** Số tháng đã được phủ (đủ tiền) */
  coveredMonths: number;
  /** Tháng cuối cùng đã đóng đủ (start-1 nếu chưa có) */
  paidThrough: MonthIdx;
  /** Tiền lẻ chưa đủ một tháng */
  remainder: number;
  /** Các tháng còn thiếu tính đến tháng hiện tại */
  owedMonths: MonthIdx[];
  owedAmount: number;
};

/**
 * Tự động chia tiền: tổng tiền MONTHLY được phủ lần lượt từ tháng bắt đầu.
 * Ví dụ đóng 600.000 với mức 50.000 → phủ 12 tháng.
 */
export function coverage(
  member: MemberLike,
  contributions: ContributionLike[],
  settings: { monthlyAmount: number; startMonth: string },
  currentIdx: MonthIdx,
): Coverage {
  const rate = member.monthlyAmount ?? settings.monthlyAmount;
  const start = toIdx(member.startMonth ?? settings.startMonth);
  let totalMonthly = 0;
  let totalExtra = 0;
  for (const c of contributions) {
    if (c.kind === "EXTRA") totalExtra += c.amount;
    else totalMonthly += c.amount;
  }
  const coveredMonths = rate > 0 ? Math.floor(totalMonthly / rate) : 0;
  const remainder = rate > 0 ? totalMonthly - coveredMonths * rate : 0;
  const paidThrough = start + coveredMonths - 1;
  const owedMonths: MonthIdx[] = [];
  if (member.active) {
    for (let i = Math.max(start, paidThrough + 1); i <= currentIdx; i++) owedMonths.push(i);
  }
  const owedAmount = Math.max(0, owedMonths.length * rate - (owedMonths.length ? remainder : 0));
  return { rate, start, totalMonthly, totalExtra, coveredMonths, paidThrough, remainder, owedMonths, owedAmount };
}

export type CellStatus = "before" | "paid" | "prepaid" | "owed" | "future";

export function cellStatus(cov: Coverage, idx: MonthIdx, currentIdx: MonthIdx): CellStatus {
  if (idx < cov.start) return "before";
  if (idx <= cov.paidThrough) return idx > currentIdx ? "prepaid" : "paid";
  if (idx <= currentIdx) return "owed";
  return "future";
}

export function currentMonthIdx(): MonthIdx {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  return dateToIdx(d);
}

export function describeMonths(list: MonthIdx[]): string {
  if (!list.length) return "";
  // gom các tháng liên tiếp: T7–T9/2026, T12/2026
  const parts: string[] = [];
  let a = list[0];
  let b = list[0];
  const push = () => {
    if (a === b) parts.push(labelIdx(a, true).replace(/\/(\d\d)$/, "/20$1"));
    else {
      const ya = Math.floor(a / 12), yb = Math.floor(b / 12);
      parts.push(
        ya === yb
          ? `T${(a % 12) + 1}–T${(b % 12) + 1}/${ya}`
          : `T${(a % 12) + 1}/${ya}–T${(b % 12) + 1}/${yb}`,
      );
    }
  };
  for (let i = 1; i < list.length; i++) {
    if (list[i] === b + 1) b = list[i];
    else { push(); a = b = list[i]; }
  }
  push();
  return parts.join(", ");
}
