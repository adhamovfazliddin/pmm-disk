export const dynamic = "force-dynamic";

import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import SettingsClient from "./SettingsClient";

export default async function AdminSettingsPage() {
  const session = await getSession();

  if (!session || session.role !== "SUPERADMIN") {
    redirect("/login");
  }

  let currentEmail = typeof session.email === "string" ? session.email : "";
  if (!currentEmail && session.userId) {
    try {
      const adminUser = await prisma.user.findUnique({
        where: { id: String(session.userId) },
        select: { email: true },
      });
      if (adminUser?.email) {
        currentEmail = adminUser.email;
      }
    } catch (err) {
      console.error("Failed to fetch admin email:", err);
    }
  }

  return <SettingsClient currentEmail={currentEmail} />;
}
