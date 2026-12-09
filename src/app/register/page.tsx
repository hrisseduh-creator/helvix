import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getDashboardPathForRole } from "@/lib/auth";
import { getServerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await getServerSession();
  if (session) {
    redirect(getDashboardPathForRole(session.role));
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-4 py-8">
      <RegisterForm />
    </div>
  );
}
