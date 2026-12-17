export function vnd(n: number): string {
  return new Intl.NumberFormat("vi-VN").format(Math.round(n));
}

export function vndd(n: number): string {
  return vnd(n) + "đ";
}

/** Bỏ dấu tiếng Việt, viết thường – dùng cho tìm kiếm */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

/** Chuỗi in hoa không dấu, dùng cho nội dung chuyển khoản */
export function transferText(s: string): string {
  return fold(s).toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

export function todayVN(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export function fmtDate(d: string): string {
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
}

/** Đọc số tiền người dùng gõ: "50k", "1.5tr", "600.000", "1tr2" */
export function parseMoney(input: string): number {
  let s = input.toLowerCase().replace(/\s/g, "").replace(/đ|vnd/g, "");
  if (!s) return 0;
  const tr = s.match(/^(\d+)(?:tr|m)(\d+)?$/);
  if (tr) {
    const rest = tr[2] ? Number(tr[2].padEnd(3, "0").slice(0, 3)) * 1000 : 0;
    return Number(tr[1]) * 1_000_000 + rest;
  }
  let mult = 1;
  if (/(tr|m|triệu)$/.test(s)) { mult = 1_000_000; s = s.replace(/(tr|m|triệu)$/, ""); }
  else if (/(k|ng|nghìn|ngàn)$/.test(s)) { mult = 1000; s = s.replace(/(k|ng|nghìn|ngàn)$/, ""); }
  if (mult > 1) return Math.round(Number(s.replace(",", ".")) * mult) || 0;
  return Number(s.replace(/[.,]/g, "")) || 0;
}
