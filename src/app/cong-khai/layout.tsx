import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <div className="min-h-screen bg-gradient-to-b from-lotus-50 to-[#f7f6f3]">
      <header className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-4">
        <img src="/icon.svg" alt="" className="h-9 w-9" />
        <div>
          <div className="font-bold text-lotus-700 leading-tight">Búp Sen</div>
          <div className="text-xs text-stone-500 leading-tight">{s.groupName}</div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-12">{children}</main>
    </div>
  );
}
