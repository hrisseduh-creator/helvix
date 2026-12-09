import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { getDashboardPathForRole } from "@/lib/auth";
import { getServerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage() {
  const session = await getServerSession();
  if (session) {
    redirect(getDashboardPathForRole(session.role));
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-4 py-8">
      <ForgotPasswordForm />
    </div>
  );
}
