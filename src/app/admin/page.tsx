export const dynamic = 'force-dynamic';
import AdminClient from "./AdminClient";
import { getAdminAnalytics } from "@/app/actions/analytics";
import { getCachedAdminDashboardSummary } from "@/lib/cache";

export default async function AdminDashboard() {
  const [summary, analytics] = await Promise.all([
    getCachedAdminDashboardSummary(),
    getAdminAnalytics(),
  ]);

  return (
    <AdminClient
      totalTeachers={summary.totalTeachers}
      totalMaterials={summary.totalMaterials}
      activeDepartments={summary.activeDepartments}
      recentMaterials={summary.recentMaterials}
      analytics={analytics}
    />
  );
}

