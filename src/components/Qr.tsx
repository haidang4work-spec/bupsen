import QRCode from "qrcode";
import { vietQrPayload } from "@/lib/vietqr";

export async function VietQr({
  bin,
  accountNumber,
  amount,
  message,
  size = 220,
}: {
  bin: string;
  accountNumber: string;
  amount?: number;
  message?: string;
  size?: number;
}) {
  const payload = vietQrPayload({ bin, accountNumber, amount, message });
  const url = await QRCode.toDataURL(payload, { margin: 1, width: size * 2, errorCorrectionLevel: "M" });
  return <img src={url} width={size} height={size} alt="Mã QR chuyển khoản" className="rounded-xl" />;
}
