export const dynamic = 'force-dynamic';
import AppLayout from "@/components/layout/AppLayout";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { ReactNode } from "react";
import { prisma } from "@/lib/db";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  
  let user: { email: string; name: string; department: { name: string } | null } | null = null;
  try {
    user = await prisma.user.findUnique({ 
      where: { id: session.userId as string },
      select: {
        email: true,
        name: true,
        department: { select: { name: true } }
      }
    });
  } catch (err) {
    console.error("Database connection error in layout:", err);
  }
  
  return <AppLayout role={session.role as string} email={user?.email || ""} name={user?.name || ""} department={user?.department?.name || ""}>{children}</AppLayout>;
}

