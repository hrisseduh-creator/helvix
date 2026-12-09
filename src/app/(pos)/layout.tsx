import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { DesktopSidebar } from "@/components/DesktopSidebar";
import { PosHeader } from "@/components/PosHeader";
import { getPosHeaderSummary } from "@/lib/queries";
import { getServerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function PosLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getServerSession();
  if (!session || session.role !== "admin") {
    redirect("/login?next=/orders");
  }

  const summary = await getPosHeaderSummary();

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-50 print:bg-white print:text-slate-900">
      <DesktopSidebar adminName={session.name} />
      <div className="flex min-h-screen flex-col md:pl-64 print:pl-0">
        <PosHeader
          activeOrdersCount={summary.activeOrdersCount}
          unpaidTotal={summary.unpaidTotal}
          adminName={session.name}
        />
        <main className="mx-auto w-full max-w-md flex-1 px-3.5 pb-28 pt-4 sm:px-4 md:mx-0 md:max-w-7xl md:px-6 md:pb-10 md:pt-6 lg:px-8 print:max-w-none print:p-0">
          {children}
        </main>
        <BottomNav />
      </div>
    </div>
  );
}
