import { NewOrderForm } from "@/components/NewOrderForm";
import { getDefaultEstDoneInputValue } from "@/lib/date";
import { getActiveServices } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function BaruPage() {
  const services = await getActiveServices();
  const defaultEstDoneAt = getDefaultEstDoneInputValue();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-white">Order Baru</h1>
        <p className="text-xs text-slate-400">
          Catat order cuci satuan Helvix dengan hitung otomatis.
        </p>
      </div>

      <NewOrderForm
        services={services}
        defaultEstDoneAt={defaultEstDoneAt}
      />
    </div>
  );
}
