export const dynamic = 'force-dynamic';
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import DashboardClient from "./DashboardClient";
import { getCachedGlobalApprovedMaterials, getCachedGlobalResources } from "@/lib/cache";

export default async function DashboardPage() {
  const session = (await getSession()) as { userId: string; role: string; name: string; email: string } | null;
  
  if (!session || (session.role !== "TEACHER" && session.role !== "DEPARTMENT")) {
    redirect("/login");
  }

  // 1-bosqich: foydalanuvchi + umumiy (keshlangan) materiallar va resurslar parallel olinadi
  const [user, globalMaterials, cachedGlobalResources] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        name: true,
        description: true,
        driveFolderId: true,
        departmentId: true,
        role: true,
        department: { select: { driveFolderId: true, name: true } },
        teachers: { select: { id: true } },
      },
    }),
    getCachedGlobalApprovedMaterials().catch(() => []),
    getCachedGlobalResources().catch(() => []),
  ]);

  if (!user) {
    redirect("/login");
  }

  const currentTeacherId = String(session.userId);
  const currentDepartmentId = user.role === 'DEPARTMENT'
    ? String(session.userId)
    : (user.departmentId ? String(user.departmentId) : null);

  const uploaderIds = user.role === 'DEPARTMENT'
    ? [session.userId, ...user.teachers.map((t) => t.id)]
    : [session.userId];

  // 2-bosqich: faqat foydalanuvchiga xos ma'lumotlar va statistika bitta parallel to'plamda
  const [
    restrictedMaterials,
    restrictedResources,
    dbBookmarks,
    personalResources,
    personalMaterialsCount,
    activityStats,
  ] = await Promise.all([
    prisma.material.findMany({
      where: {
        status: "APPROVED",
        visibility: "RESTRICTED",
        OR: [
          { assignments: { some: { teacherId: session.userId } } },
          ...(user.departmentId ? [{ assignments: { some: { teacherId: user.departmentId } } }] : []),
        ],
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        subject: true,
        format: true,
        driveFileId: true,
        visibility: true,
        createdAt: true,
        createdBy: { select: { name: true } },
        assignments: { select: { teacherId: true } },
      },
    }),
    prisma.resource.findMany({
      where: {
        visibility: "RESTRICTED",
        OR: [
          { teachers: { some: { id: currentTeacherId } } },
          ...(currentDepartmentId ? [{ departments: { some: { id: currentDepartmentId } } }] : []),
        ],
      },
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        url: true,
        category: true,
        visibility: true,
        createdAt: true,
        departments: { select: { id: true } },
        teachers: { select: { id: true } },
      },
      orderBy: { createdAt: "asc" },
    }).catch(() => []),
    prisma.bookmark.findMany({
      where: { userId: currentTeacherId },
      select: { itemId: true },
    }).catch(() => []),
    prisma.personalResource.findMany({
      where: { ownerId: session.userId },
      orderBy: { createdAt: "asc" },
    }).catch(() => []),
    prisma.material.count({
      where: {
        uploadedById: { in: uploaderIds },
        status: "APPROVED",
      },
    }).catch(() => 0),
    prisma.materialActivity.groupBy({
      by: ["actionType"],
      where: {
        material: {
          uploadedById: { in: uploaderIds },
          status: "APPROVED",
        },
      },
      _count: { _all: true },
    }).catch(() => []),
  ]);

  // Global + restricted materiallarni birlashtirish va createdAt asc bo'yicha tartiblash
  const materialMap = new Map<string, (typeof globalMaterials)[number]>();
  for (const m of globalMaterials) materialMap.set(m.id, m);
  for (const m of restrictedMaterials) materialMap.set(m.id, m);
  const materials = Array.from(materialMap.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Global + restricted resurslarni birlashtirish
  const resourceMap = new Map<string, (typeof cachedGlobalResources)[number]>();
  for (const r of cachedGlobalResources) resourceMap.set(r.id, r);
  for (const r of restrictedResources) resourceMap.set(r.id, r);
  const globalResources = Array.from(resourceMap.values())
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((res: any) => ({
      ...res,
      departmentIds: res.departments.map((d: { id: string }) => d.id),
      teacherIds: res.teachers.map((t: { id: string }) => t.id),
    }));

  const initialBookmarks = dbBookmarks.map((b) => b.itemId);

  let totalViews = 0;
  let totalDownloads = 0;
  activityStats.forEach((stat) => {
    if (stat.actionType === "VIEW") totalViews = stat._count._all;
    if (stat.actionType === "DOWNLOAD") totalDownloads = stat._count._all;
  });

  const personalStats = {
    materials: personalMaterialsCount,
    views: totalViews,
    downloads: totalDownloads,
  };

  return (
    <DashboardClient 
      initialMaterials={materials} 
      sessionName={user.name} 
      role={user.role}
      departmentName={user.department?.name}
      description={user.description} 
      driveFolderId={user.driveFolderId || user.department?.driveFolderId} 
      initialGlobalResources={globalResources}
      initialBookmarks={initialBookmarks}
      personalStats={personalStats}
      initialPersonalResources={personalResources}
    />
  );
}


