import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { OrderReceiptCard } from "@/components/OrderReceiptCard";
import { PrintReceiptButton } from "@/components/PrintReceiptButton";
import { getOrderDetailById } from "@/lib/queries";
import { getAppBaseUrl } from "@/lib/url";
import { buildTrackingUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function OrderNotaPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [order, baseUrl] = await Promise.all([
    getOrderDetailById(id),
    getAppBaseUrl(),
  ]);

  if (!order) {
    notFound();
  }

  const trackingUrl = buildTrackingUrl(baseUrl, order.trackToken);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/orders/${order.id}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-slate-300 hover:bg-[#1E293B] hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Detail Order
        </Link>
        <PrintReceiptButton />
      </div>

      <OrderReceiptCard order={order} trackingUrl={trackingUrl} />
    </div>
  );
}
