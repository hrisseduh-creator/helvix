import Link from "next/link";
import { Plus } from "lucide-react";
import { ServiceCatalogList } from "@/components/ServiceCatalogList";
import { getActiveServices } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function LayananPage() {
  const services = await getActiveServices();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-white">Daftar Layanan</h1>
          <p className="text-xs text-slate-400">
            7 layanan tetap Helvix (cuci satuan)
          </p>
        </div>
        <Link
          href="/baru"
          className="liquid-btn-primary inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Buat Order
        </Link>
      </div>

      <ServiceCatalogList services={services} />
    </div>
  );
}
