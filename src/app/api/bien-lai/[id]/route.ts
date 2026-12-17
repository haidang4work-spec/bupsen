import { prisma } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const x = await prisma.campaignExpense.findUnique({ where: { id }, select: { receipt: true } });
  const m = x?.receipt?.match(/^data:(image\/[a-z+]+);base64,(.*)$/);
  if (!m) return new Response("Không có hoá đơn", { status: 404 });
  return new Response(Buffer.from(m[2], "base64"), {
    headers: { "Content-Type": m[1], "Cache-Control": "private, max-age=3600" },
  });
}
