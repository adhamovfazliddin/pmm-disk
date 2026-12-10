import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getCachedAdminResourcesData } from "@/lib/cache";
import ResourcesClient from "./ResourcesClient";

export const dynamic = 'force-dynamic';

export default async function AdminResourcesPage() {
  const session = (await getSession()) as { userId: string; role: string; name: string; email: string } | null;
  
  if (!session || session.role !== 'SUPERADMIN') {
    redirect('/');
  }

  let departments: any[] = [];
  let teachers: any[] = [];
  let globalResources: any[] = [];

  try {
    const data = await getCachedAdminResourcesData();
    globalResources = data.globalResources;
    departments = data.departments;
    teachers = data.teachers;
  } catch (error) {
    console.error("Failed to load resources data", error);
  }

  return (
    <ResourcesClient
      initialGlobalResources={globalResources}
      departments={departments}
      teachers={teachers}
    />
  );
}
