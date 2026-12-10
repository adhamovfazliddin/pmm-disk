export const dynamic = 'force-dynamic';
import AppLayout from "@/components/layout/AppLayout";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { ReactNode } from "react";
import { prisma } from "@/lib/db";
import { getCachedPendingMaterialsCount } from "@/lib/cache";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    redirect("/login");
  }
  
  let user: { email: string; name: string; department: { name: string } | null } | null = null;
  let pendingCount = 0;
  try {
    const [dbUser, count] = await Promise.all([
      prisma.user.findUnique({ 
        where: { id: session.userId as string },
        select: {
          email: true,
          name: true,
          department: { select: { name: true } }
        }
      }),
      getCachedPendingMaterialsCount(),
    ]);
    user = dbUser;
    pendingCount = count;
  } catch (err) {
    console.error("Database connection error in layout:", err);
  }
  
  return <AppLayout role={session.role as string} email={user?.email || ""} name={user?.name || ""} department={user?.department?.name || ""} pendingCount={pendingCount}>{children}</AppLayout>;
}

