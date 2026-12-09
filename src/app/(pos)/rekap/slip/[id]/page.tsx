import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { KaryawanSalarySlipCard } from "@/components/KaryawanSalarySlipCard";
import { PrintReceiptButton } from "@/components/PrintReceiptButton";
import { getSalarySlipById } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SalarySlipPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const slip = await getSalarySlipById(id);

  if (!slip) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/rekap"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-300 hover:bg-[#1E293B] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Rekap Keuangan &amp; Gaji
        </Link>
        <PrintReceiptButton />
      </div>

      <KaryawanSalarySlipCard slip={slip} />
    </div>
  );
}
