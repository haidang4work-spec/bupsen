// Tạo chuỗi VietQR (chuẩn EMVCo / NAPAS 247) – quét được bằng mọi app ngân hàng VN.
export const BANKS: { bin: string; name: string }[] = [
  { bin: "970436", name: "Vietcombank" },
  { bin: "970415", name: "VietinBank" },
  { bin: "970418", name: "BIDV" },
  { bin: "970405", name: "Agribank" },
  { bin: "970407", name: "Techcombank" },
  { bin: "970422", name: "MB Bank" },
  { bin: "970416", name: "ACB" },
  { bin: "970432", name: "VPBank" },
  { bin: "970423", name: "TPBank" },
  { bin: "970403", name: "Sacombank" },
  { bin: "970437", name: "HDBank" },
  { bin: "970441", name: "VIB" },
  { bin: "970443", name: "SHB" },
  { bin: "970448", name: "OCB" },
  { bin: "970426", name: "MSB" },
  { bin: "970440", name: "SeABank" },
  { bin: "970431", name: "Eximbank" },
  { bin: "970449", name: "LPBank" },
  { bin: "970428", name: "Nam A Bank" },
  { bin: "970409", name: "Bac A Bank" },
  { bin: "970425", name: "ABBANK" },
  { bin: "970427", name: "VietABank" },
  { bin: "970452", name: "Kienlongbank" },
  { bin: "970412", name: "PVcomBank" },
  { bin: "970438", name: "BaoViet Bank" },
  { bin: "970429", name: "SCB" },
  { bin: "970400", name: "Saigonbank" },
  { bin: "970454", name: "Viet Capital Bank" },
  { bin: "970419", name: "NCB" },
  { bin: "970430", name: "PG Bank" },
  { bin: "970433", name: "VietBank" },
  { bin: "970406", name: "Vikki Bank (DongA)" },
  { bin: "970414", name: "MBV (OceanBank)" },
  { bin: "970434", name: "Indovina Bank" },
  { bin: "970457", name: "Woori Bank" },
  { bin: "970424", name: "Shinhan Bank" },
  { bin: "970458", name: "UOB" },
  { bin: "422589", name: "CIMB" },
  { bin: "546034", name: "CAKE by VPBank" },
  { bin: "546035", name: "Ubank by VPBank" },
  { bin: "963388", name: "Timo" },
];

function tlv(id: string, value: string): string {
  return id + String(value.length).padStart(2, "0") + value;
}

function crc16(s: string): string {
  let crc = 0xffff;
  for (let i = 0; i < s.length; i++) {
    crc ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function vietQrPayload(opts: {
  bin: string;
  accountNumber: string;
  amount?: number;
  message?: string;
}): string {
  const beneficiary = tlv("00", opts.bin) + tlv("01", opts.accountNumber);
  const merchant = tlv("00", "A000000727") + tlv("01", beneficiary) + tlv("02", "QRIBFTTA");
  let s =
    tlv("00", "01") +
    tlv("01", opts.amount ? "12" : "11") +
    tlv("38", merchant) +
    tlv("53", "704");
  if (opts.amount && opts.amount > 0) s += tlv("54", String(Math.round(opts.amount)));
  s += tlv("58", "VN");
  if (opts.message) s += tlv("62", tlv("08", opts.message.slice(0, 50)));
  s += "6304";
  return s + crc16(s);
}
