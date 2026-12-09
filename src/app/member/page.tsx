import Link from "next/link";
import { redirect } from "next/navigation";
import { HelvixLogo } from "@/components/HelvixLogo";
import { LogoutButton } from "@/components/LogoutButton";
import {
  MemberDashboardClient,
  type MemberOrderDto,
  type MemberPointLogDto,
} from "@/components/member/MemberDashboardClient";
import { getActiveServices, getMemberDashboardData } from "@/lib/queries";
import { getServerSession } from "@/lib/session";
import { getAppBaseUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

export default async function MemberPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?next=/member");
  }

  const [member, services, appBaseUrl] = await Promise.all([
    getMemberDashboardData(session.phone),
    getActiveServices(),
    getAppBaseUrl(),
  ]);

  if (!member) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-4 py-8 text-slate-50">
        <div className="w-full max-w-md rounded-3xl border border-slate-700/80 bg-[#1E293B] p-6 text-center space-y-4">
          <div className="flex justify-center">
            <HelvixLogo size={44} />
          </div>
          <h1 className="text-lg font-bold text-white">
            Akun Kasir / Belum Terdaftar Member
          </h1>
          <p className="text-xs text-slate-300">
            Nomor WhatsApp <strong>+{session.phone}</strong> saat ini masuk
            sebagai akun {session.role}. Silakan buka Dashboard Kasir POS atau
            daftar sebagai Member Helvix.
          </p>
          <div className="flex flex-col gap-2">
            {session.role === "admin" ? (
              <Link
                href="/orders"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#10B981] px-4 py-2 text-sm font-bold text-slate-950"
              >
                Buka Dashboard Kasir POS
              </Link>
            ) : session.role === "karyawan" ? (
              <Link
                href="/karyawan"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#10B981] px-4 py-2 text-sm font-bold text-slate-950"
              >
                Buka Dashboard Karyawan
              </Link>
            ) : null}
            <LogoutButton redirectTo="/register" label="Daftar Akun Member" className="w-full" />
          </div>
        </div>
      </div>
    );
  }

  const orders: MemberOrderDto[] = member.orders.map((order) => ({
    id: order.id,
    invoiceNo: order.invoiceNo,
    trackToken: order.trackToken,
    orderType: order.orderType,
    pickupArea: order.pickupArea,
    pickupAddress: order.pickupAddress,
    pickupLat: order.pickupLat,
    pickupLng: order.pickupLng,
    pickupSlot: order.pickupSlot,
    status: order.status,
    paymentStatus: order.paymentStatus,
    total: order.total,
    paidAmount: order.paidAmount,
    pointsEarned: order.pointsEarned,
    pointsRedeemed: order.pointsRedeemed,
    estDoneAtIso: order.estDoneAt ? order.estDoneAt.toISOString() : null,
    createdAtIso: order.createdAt.toISOString(),
    itemsSummary: order.items
      .map((i) => `${i.qty}x ${i.serviceName}`)
      .join(", "),
    items: order.items,
  }));

  const pointLogs: MemberPointLogDto[] = member.pointLogs.map((log) => ({
    id: log.id,
    points: log.points,
    type: log.type,
    description: log.description,
    createdAtIso: log.createdAt.toISOString(),
  }));

  return (
    <MemberDashboardClient
      appBaseUrl={appBaseUrl}
      member={{
        id: member.id,
        name: member.name,
        phone: member.phone,
        points: member.points,
        defaultAddress: member.defaultAddress,
      }}
      totalOrdersCount={member.totalOrdersCount}
      activeOrdersCount={member.activeOrdersCount}
      stampStats={member.stampStats}
      services={services}
      orders={orders}
      pointLogs={pointLogs}
    />
  );
}
