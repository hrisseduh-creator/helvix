import { redirect } from "next/navigation";
import {
  KaryawanDashboardClient,
  type KaryawanOrderDto,
} from "@/components/karyawan/KaryawanDashboardClient";
import { formatTanggalWIB, getWibDateKey } from "@/lib/date";
import { buildGoogleMapsPinUrl } from "@/lib/map";
import { getWorkPriorityInfo } from "@/lib/orders";
import { calculateKaryawanSalary } from "@/lib/payroll";
import { getKaryawanDashboardData } from "@/lib/queries";
import { getServerSession } from "@/lib/session";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

function resolveMapsUrl(order: {
  pickupLat: number | null;
  pickupLng: number | null;
  pickupAddress: string | null;
}): string | null {
  if (order.pickupLat !== null && order.pickupLng !== null) {
    return buildGoogleMapsPinUrl(order.pickupLat, order.pickupLng);
  }
  if (order.pickupAddress) {
    return `https://maps.google.com/?q=${encodeURIComponent(
      `${order.pickupAddress}, Kota Madiun`
    )}`;
  }
  return null;
}

export default async function KaryawanPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/karyawan");
  }
  if (session.role !== "karyawan" && session.role !== "admin") {
    redirect("/member");
  }

  const now = new Date();
  const todayKey = getWibDateKey(now);
  const { availableOrders, myOrders } = await getKaryawanDashboardData(
    session.userId
  );

  const mappedAvailable: KaryawanOrderDto[] = availableOrders.map((order) => {
    const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);
    const remaining = Math.max(0, order.total - order.paidAmount);
    return {
      id: order.id,
      invoiceNo: order.invoiceNo,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      orderType: order.orderType,
      pickupArea: order.pickupArea,
      pickupAddress: order.pickupAddress,
      pickupSlot: order.pickupSlot,
      mapsUrl: resolveMapsUrl(order),
      waCustomerUrl: buildWhatsAppUrl(
        order.customerPhone,
        `Halo Kak ${order.customerName} 👋 Kami dari tim Helvix ingin koordinasi pesanan #${order.invoiceNo}.`
      ),
      rackCode: order.rackCode,
      notes: order.notes,
      total: order.total,
      paidAmount: order.paidAmount,
      remaining,
      paymentStatus: order.paymentStatus,
      status: order.status,
      createdAtIso: order.createdAt.toISOString(),
      estDoneAtIso: order.estDoneAt ? order.estDoneAt.toISOString() : null,
      assignedAtIso: null,
      finishedAtIso: null,
      isFinishedToday: false,
      payoutSlipNo: null,
      totalQty,
      salary: calculateKaryawanSalary(totalQty),
      items: order.items,
      workPriority: getWorkPriorityInfo(
        order.status,
        order.createdAt,
        order.estDoneAt,
        now
      ),
    };
  });

  const mappedMyOrders: KaryawanOrderDto[] = myOrders.map((order) => {
    const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);
    const remaining = Math.max(0, order.total - order.paidAmount);
    const readyLog = order.statusLogs.find(
      (log) => log.status === "siap_diambil" || log.status === "diambil"
    );
    const finishedAt = readyLog?.changedAt ?? null;
    const isFinishedToday = finishedAt
      ? getWibDateKey(finishedAt) === todayKey
      : false;

    return {
      id: order.id,
      invoiceNo: order.invoiceNo,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      orderType: order.orderType,
      pickupArea: order.pickupArea,
      pickupAddress: order.pickupAddress,
      pickupSlot: order.pickupSlot,
      mapsUrl: resolveMapsUrl(order),
      waCustomerUrl: buildWhatsAppUrl(
        order.customerPhone,
        `Halo Kak ${order.customerName} 👋 Kami dari tim Helvix ingin menginformasikan pesanan #${order.invoiceNo}.`
      ),
      rackCode: order.rackCode,
      notes: order.notes,
      total: order.total,
      paidAmount: order.paidAmount,
      remaining,
      paymentStatus: order.paymentStatus,
      status: order.status,
      createdAtIso: order.createdAt.toISOString(),
      estDoneAtIso: order.estDoneAt ? order.estDoneAt.toISOString() : null,
      assignedAtIso: order.assignedAt ? order.assignedAt.toISOString() : null,
      finishedAtIso: finishedAt ? finishedAt.toISOString() : null,
      isFinishedToday,
      payoutSlipNo: order.payout?.slipNo ?? null,
      totalQty,
      salary: calculateKaryawanSalary(totalQty),
      items: order.items,
      workPriority: getWorkPriorityInfo(
        order.status,
        order.createdAt,
        order.estDoneAt,
        now
      ),
    };
  });

  return (
    <KaryawanDashboardClient
      employee={{
        id: session.userId,
        name: session.name,
        phone: session.phone,
        role: session.role === "admin" ? "admin" : "karyawan",
      }}
      todayLabel={formatTanggalWIB(now, { includeDay: true, includeTime: false })}
      availableOrders={mappedAvailable}
      myOrders={mappedMyOrders}
    />
  );
}
