import { Footprints, HardHat, Info, ShoppingBag } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { ServiceDto } from "@/lib/queries";

interface ServiceCatalogListProps {
  services: ServiceDto[];
}

function getCategoryIcon(category: string) {
  switch (category) {
    case "Shoes":
      return Footprints;
    case "Helmet":
      return HardHat;
    default:
      return ShoppingBag;
  }
}

export function ServiceCatalogList({ services }: ServiceCatalogListProps) {
  if (services.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-700/80 bg-[#1E293B] p-6 text-center">
        <p className="text-sm font-medium text-slate-200">
          Belum ada layanan aktif di database.
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Jalankan seed database untuk mengisi 7 layanan tetap Helvix.
        </p>
      </div>
    );
  }

  const grouped = new Map<string, ServiceDto[]>();
  for (const service of services) {
    const existing = grouped.get(service.category) ?? [];
    existing.push(service);
    grouped.set(service.category, existing);
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from(grouped.entries()).map(([category, items]) => {
          const CategoryIcon = getCategoryIcon(category);

          return (
            <section key={category} aria-label={`Kategori ${category}`}>
              <div className="mb-2 flex items-center gap-2 px-1">
                <CategoryIcon
                  className="h-4 w-4 text-[#10B981]"
                  aria-hidden="true"
                />
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  {category}
                </h2>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-400">
                  {items.length} layanan
                </span>
              </div>

              <div className="space-y-2.5">
                {items.map((service) => (
                  <div
                    key={service.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700/70 bg-[#1E293B] px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {service.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        Cuci satuan • per {service.unit}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[#10B981] tabular-nums">
                        {formatRupiah(service.price)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        / {service.unit}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-700/70 bg-[#1E293B]/60 p-3.5 text-xs text-slate-300">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]"
          aria-hidden="true"
        />
        <p>
          Daftar layanan &amp; harga bersifat tetap (read-only v1) dan hanya
          melayani cuci satuan tanpa kiloan atau treatment tambahan.
        </p>
      </div>
    </div>
  );
}
