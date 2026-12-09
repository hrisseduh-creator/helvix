import {
  OrderBoardClient,
  type BoardOrderCardDto,
} from "@/components/OrderBoardClient";
import { getWibDateKey } from "@/lib/date";
import { buildGoogleMapsPinUrl } from "@/lib/map";
import { getStaleReadyInfo, getWorkPriorityInfo } from "@/lib/orders";
import { getOrdersForBoard } from "@/lib/queries";
import { getAppBaseUrl } from "@/lib/url";
import {
  buildPickupReminderMessage,
  buildTrackingUrl,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function OrderBoardPage() {
  const [orders, baseUrl] = await Promise.all([
    getOrdersForBoard(),
    getAppBaseUrl(),
  ]);
  const now = new Date();
  const todayDateKey = getWibDateKey(now);
  const yesterdayDateKey = getWibDateKey(
    new Date(now.getTime() - 24 * 60 * 60 * 1000)
  );

  const boardOrders: BoardOrderCardDto[] = orders.map((order) => {
    const stale = getStaleReadyInfo(
      order.status,
      order.statusLogs,
      order.createdAt,
      now
    );
    const workPriority = getWorkPriorityInfo(
      order.status,
      order.createdAt,
      order.estDoneAt,
      now
    );

    const trackingUrl = buildTrackingUrl(baseUrl, order.trackToken);
    const reminderMessage = buildPickupReminderMessage(
      order,
      stale.daysReady,
      trackingUrl
    );
    const reminderWaUrl = buildWhatsAppUrl(
      order.customerPhone,
      reminderMessage
    );

    const mapsUrl =
      order.pickupLat !== null && order.pickupLng !== null
        ? buildGoogleMapsPinUrl(order.pickupLat, order.pickupLng)
        : order.pickupAddress
          ? `https://maps.google.com/?q=${encodeURIComponent(
              `${order.pickupAddress}, Kota Madiun`
            )}`
          : null;

    const itemsSummary = order.items
      .map((item) => `${item.qty}x ${item.serviceName}`)
      .join(", ");
    const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);

    return {
      id: order.id,
      invoiceNo: order.invoiceNo,
      customerName: order.customerName,
      rackCode: order.rackCode,
      orderType: order.orderType,
      pickupArea: order.pickupArea,
      pickupAddress: order.pickupAddress,
      mapsUrl,
      total: order.total,
      paidAmount: order.paidAmount,
      paymentStatus: order.paymentStatus,
      status: order.status,
      createdAtIso: order.createdAt.toISOString(),
      createdDateKey: getWibDateKey(order.createdAt),
      estDoneAtIso: order.estDoneAt ? order.estDoneAt.toISOString() : null,
      itemsSummary,
      totalQty,
      assignedEmployeeName: order.assignedAdmin?.name ?? null,
      isStaleReady: stale.isStale,
      daysReady: stale.daysReady,
      reminderWaUrl,
      workPriority,
    };
  });

  return (
    <OrderBoardClient
      orders={boardOrders}
      todayDateKey={todayDateKey}
      yesterdayDateKey={yesterdayDateKey}
    />
  );
}
