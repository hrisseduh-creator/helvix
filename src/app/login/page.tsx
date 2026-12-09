import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/LoginForm";
import { getServerSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ next }, session] = await Promise.all([
    searchParams,
    getServerSession(),
  ]);

  if (session) {
    const dest =
      session.role === "admin"
        ? "/orders"
        : session.role === "karyawan"
          ? "/karyawan"
          : "/member";
    redirect(dest);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-4 py-8">
      <LoginForm nextPath={next} />
    </div>
  );
}
