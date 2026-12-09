import { CheckCircle2, MapPin, Phone } from "lucide-react";
import { HELVIX_BRAND } from "@/lib/constants";
import { formatTanggalWIB } from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import type { SalarySlipDto } from "@/lib/queries";

function SlipSawtoothEdge({ flip = false }: { flip?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`h-3 w-full overflow-hidden ${flip ? "rotate-180" : ""}`}
      style={{
        backgroundImage:
          "linear-gradient(135deg, #ffffff 50%, transparent 50%), linear-gradient(225deg, #ffffff 50%, transparent 50%)",
        backgroundPosition: "bottom left",
        backgroundSize: "14px 14px",
        backgroundRepeat: "repeat-x",
      }}
    />
  );
}

interface KaryawanSalarySlipCardProps {
  slip: SalarySlipDto;
}

export function KaryawanSalarySlipCard({ slip }: KaryawanSalarySlipCardProps) {
  const paidDateLabel = formatTanggalWIB(slip.paidAtIso, {
    includeDay: true,
    includeTime: true,
  });

  return (
    <article
      aria-label={`Slip Gaji ${slip.slipNo}`}
      className="mx-auto w-full max-w-[460px] select-text text-slate-900 drop-shadow-2xl print:max-w-none print:drop-shadow-none"
    >
      <SlipSawtoothEdge flip />

      <div className="bg-white px-5 py-5 sm:px-7 sm:py-6 space-y-4">
        <header className="flex flex-col items-center text-center">
          <p className="text-2xl font-black tracking-[0.14em] text-slate-950">
            HELVIX
          </p>
          <p className="text-[11px] font-bold tracking-[0.22em] text-slate-700">
            SHOE CARE &amp; TREATMENT
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            GAJI SUDAH DIBAYAR / LUNAS
          </div>
        </header>

        <div className="border-t border-dashed border-slate-400 pt-3 text-center">
          <h2 className="text-sm font-black tracking-[0.18em] text-slate-950">
            SLIP GAJI KARYAWAN
          </h2>
        </div>

        <dl className="grid grid-cols-[118px_10px_1fr] gap-y-1.5 text-xs">
          <dt className="font-medium text-slate-600">No. Slip Gaji</dt>
          <dd className="text-slate-600">:</dd>
          <dd className="font-mono font-bold text-slate-950">{slip.slipNo}</dd>

          <dt className="font-medium text-slate-600">Karyawan</dt>
          <dd className="text-slate-600">:</dd>
          <dd className="font-bold text-slate-950">{slip.employeeName}</dd>

          <dt className="font-medium text-slate-600">No. WhatsApp</dt>
          <dd className="text-slate-600">:</dd>
          <dd className="font-mono text-slate-800">+{slip.employeePhone}</dd>

          <dt className="font-medium text-slate-600">Periode</dt>
          <dd className="text-slate-600">:</dd>
          <dd className="text-slate-800">{slip.periodLabel}</dd>

          <dt className="font-medium text-slate-600">Tanggal Bayar</dt>
          <dd className="text-slate-600">:</dd>
          <dd className="text-slate-800">{paidDateLabel}</dd>

          <dt className="font-medium text-slate-600">Dibayarkan Oleh</dt>
          <dd className="text-slate-600">:</dd>
          <dd className="font-semibold text-slate-900">{slip.paidByName}</dd>
        </dl>

        <div className="border-t border-dashed border-slate-400 pt-3">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-700">
            Rincian Pekerjaan ({slip.itemCount} Item ×{" "}
            {formatRupiah(slip.ratePerItem)})
          </p>

          <div className="overflow-x-auto rounded-lg border border-slate-300">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-100 text-slate-800">
                <tr>
                  <th className="px-2.5 py-1.5 font-bold">Order</th>
                  <th className="px-2 py-1.5 font-bold">Rincian Item</th>
                  <th className="px-2 py-1.5 text-center font-bold">Qty</th>
                  <th className="px-2.5 py-1.5 text-right font-bold">Upah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {slip.orders.map((ord) => (
                  <tr key={ord.id} className="align-top">
                    <td className="px-2.5 py-1.5 font-mono font-bold text-slate-900">
                      #{ord.invoiceNo}
                      <span className="block font-sans text-[10px] font-normal text-slate-600">
                        {ord.customerName}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-slate-700">
                      {ord.itemsSummary}
                    </td>
                    <td className="px-2 py-1.5 text-center font-bold tabular-nums text-slate-900">
                      {ord.totalQty}
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-bold tabular-nums text-slate-900">
                      {formatRupiah(ord.salary)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-slate-300 bg-slate-100 px-3.5 py-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
              Total Gaji Dibayarkan
            </p>
            <p className="text-[11px] text-slate-600">
              {slip.itemCount} item × {formatRupiah(slip.ratePerItem)}
            </p>
          </div>
          <span className="rounded-xl bg-slate-950 px-3.5 py-2 text-base font-black text-white tabular-nums">
            {formatRupiah(slip.totalAmount)}
          </span>
        </div>

        {slip.notes ? (
          <p className="text-[11px] italic text-slate-600">
            Catatan: {slip.notes}
          </p>
        ) : null}

        <div className="grid grid-cols-2 gap-4 border-t border-dashed border-slate-400 pt-4 text-center text-[11px] text-slate-700">
          <div>
            <p className="font-semibold">Admin / Owner</p>
            <div className="mt-8 border-t border-slate-300 pt-1 font-bold text-slate-900">
              {slip.paidByName}
            </div>
          </div>
          <div>
            <p className="font-semibold">Penerima (Karyawan)</p>
            <div className="mt-8 border-t border-slate-300 pt-1 font-bold text-slate-900">
              {slip.employeeName}
            </div>
          </div>
        </div>

        <footer className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" aria-hidden="true" />
            {HELVIX_BRAND.address}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold">
            <Phone className="h-3 w-3" aria-hidden="true" />
            {HELVIX_BRAND.adminWaDisplay}
          </span>
        </footer>
      </div>

      <SlipSawtoothEdge />
    </article>
  );
}
