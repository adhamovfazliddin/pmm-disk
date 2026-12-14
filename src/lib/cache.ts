import { unstable_cache, updateTag, revalidateTag } from "next/cache";
import { prisma } from "@/lib/db";

export const TAGS = {
  inventory: "inventory",
  materials: "materials",
  users: "users",
  resources: "resources",
  analytics: "analytics",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

/**
 * Server Action ichidan kesh teglarini darhol tozalash (read-your-own-writes).
 * Agar Server Action tashqarisida chaqirilsa, revalidateTag ga o'tadi.
 */
export function invalidateTags(...tags: CacheTag[]) {
  for (const tag of tags) {
    try {
      updateTag(tag);
    } catch {
      try {
        revalidateTag(tag, { expire: 0 });
      } catch (err) {
        console.error(`Failed to invalidate cache tag "${tag}":`, err);
      }
    }
  }
}

export const getCachedPendingMaterialsCount = unstable_cache(
  async () => {
    return prisma.material.count({
      where: { status: "PENDING" },
    });
  },
  ["pending-materials-count"],
  { tags: [TAGS.materials], revalidate: 300 }
);

export const getCachedInventoryData = unstable_cache(
  async () => {
    const [categories, buildings, rooms, devices, departments] = await Promise.all([
      prisma.deviceCategory.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          defaultName: true,
          defaultModel: true,
          specTemplate: true,
          createdAt: true,
          _count: { select: { devices: true } },
        },
      }),
      prisma.building.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          address: true,
          description: true,
          _count: { select: { rooms: true } },
        },
      }),
      prisma.room.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          floor: true,
          description: true,
          responsiblePerson: true,
          department: true,
          buildingId: true,
          building: { select: { id: true, name: true } },
          _count: { select: { devices: true } },
        },
      }),
      prisma.device.findMany({
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          model: true,
          serialNumber: true,
          inventoryCode: true,
          specifications: true,
          description: true,
          condition: true,
          statusNote: true,
          categoryId: true,
          roomId: true,
          createdAt: true,
        },
      }),
      prisma.user.findMany({
        where: { role: "DEPARTMENT" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return { categories, buildings, rooms, devices, departments };
  },
  ["inventory-page-data-v3"],
  { tags: [TAGS.inventory, TAGS.users], revalidate: 300 }
);

export const getCachedGlobalApprovedMaterials = unstable_cache(
  async () => {
    return prisma.material.findMany({
      where: {
        status: "APPROVED",
        visibility: "GLOBAL",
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
    });
  },
  ["global-approved-materials"],
  { tags: [TAGS.materials], revalidate: 300 }
);

export const getCachedGlobalResources = unstable_cache(
  async () => {
    return prisma.resource.findMany({
      where: { visibility: "GLOBAL" },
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
    });
  },
  ["global-resources"],
  { tags: [TAGS.resources], revalidate: 300 }
);

export const getCachedAdminDashboardSummary = unstable_cache(
  async () => {
    const [totalTeachers, totalMaterials, subjectsGroupBy, recentMaterials] = await Promise.all([
      prisma.user.count({ where: { role: "TEACHER" } }),
      prisma.material.count(),
      prisma.material.groupBy({ by: ["subject"] }),
      prisma.material.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          subject: true,
          format: true,
          createdAt: true,
          createdBy: { select: { name: true } },
        },
      }),
    ]);

    return {
      totalTeachers,
      totalMaterials,
      activeDepartments: subjectsGroupBy.length,
      recentMaterials,
    };
  },
  ["admin-dashboard-summary"],
  { tags: [TAGS.users, TAGS.materials], revalidate: 300 }
);

export const getCachedAdminResourcesData = unstable_cache(
  async () => {
    const [dbResources, dbDepartments, dbTeachers] = await Promise.all([
      prisma.resource.findMany({
        select: {
          id: true,
          title: true,
          description: true,
          type: true,
          url: true,
          category: true,
          visibility: true,
          createdAt: true,
          updatedAt: true,
          departments: { select: { id: true } },
          teachers: { select: { id: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { role: "DEPARTMENT" },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.user.findMany({
        where: { role: "TEACHER" },
        select: { id: true, name: true, department: { select: { name: true } } },
        orderBy: { name: "asc" },
      }),
    ]);

    const globalResources = dbResources.map((res) => ({
      ...res,
      departmentIds: res.departments.map((d) => d.id),
      teacherIds: res.teachers.map((t) => t.id),
    }));

    return { globalResources, departments: dbDepartments, teachers: dbTeachers };
  },
  ["admin-resources-data"],
  { tags: [TAGS.resources, TAGS.users], revalidate: 300 }
);
