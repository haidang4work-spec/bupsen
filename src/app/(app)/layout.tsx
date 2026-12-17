import { BottomNav, SideNav } from "@/components/Nav";
import { Toaster } from "@/components/ui";
import { getRole } from "@/lib/auth";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [role, settings] = await Promise.all([getRole(), getSettings()]);
  return (
    <div className="flex min-h-screen">
      <SideNav groupName={settings.groupName} role={role ?? ""} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-28 pt-4 md:px-8 md:pb-10 md:pt-8">{children}</main>
      <BottomNav />
      <Toaster />
    </div>
  );
}
