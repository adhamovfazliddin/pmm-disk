"use server";

import { unstable_cache } from "next/cache";
import { prisma as db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { TAGS } from "@/lib/cache";

export async function recordMaterialActivity(materialId: string, actionType: 'VIEW' | 'DOWNLOAD') {
  try {
    const session = await getSession() as { userId: string } | null;
    const teacherId = session?.userId;

    await db.materialActivity.create({
      data: {
        materialId,
        teacherId,
        actionType,
      },
    });
    return { success: true };
  } catch (error) {
    console.error(`Failed to record ${actionType} activity for material ${materialId}:`, error);
    return { success: false };
  }
}

export async function recordDriveActivity(driveFileId: string, actionType: 'VIEW' | 'DOWNLOAD') {
  try {
    const session = await getSession() as { userId: string } | null;
    const userId = session?.userId;

    await db.driveActivity.create({
      data: {
        driveFileId,
        actionType,
        userId,
      },
    });
    return { success: true };
  } catch (error) {
    console.error(`Failed to record ${actionType} drive activity for ${driveFileId}:`, error);
    return { success: false };
  }
}

export async function getDriveStats(driveFileIds: string[]) {
  if (!driveFileIds || driveFileIds.length === 0) return { views: 0, downloads: 0 };
  
  try {
    const stats = await db.driveActivity.groupBy({
      by: ['actionType'],
      where: { driveFileId: { in: driveFileIds } },
      _count: { _all: true }
    });

    let views = 0;
    let downloads = 0;

    stats.forEach(stat => {
      if (stat.actionType === 'VIEW') views = stat._count._all;
      if (stat.actionType === 'DOWNLOAD') downloads = stat._count._all;
    });

    return { views, downloads };
  } catch (error) {
    console.error("Failed to fetch drive stats:", error);
    return { views: 0, downloads: 0 };
  }
}

const fetchCachedAdminAnalytics = unstable_cache(
  async () => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // Parallel so'rovlar: TOP-5 material va 7 kunlik timeline bazaning o'zida agregatsiya qilinadi
    const [
      actionTotals,
      topMaterialCounts,
      topTeachersRaw,
      timelineRaw,
      subjectDistributionRaw,
      formatDistributionRaw,
    ] = await Promise.all([
      db.materialActivity.groupBy({
        by: ["actionType"],
        _count: { _all: true },
      }),
      db.materialActivity.groupBy({
        by: ["materialId"],
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 5,
      }),
      db.user.findMany({
        where: { role: "TEACHER" },
        select: { id: true, name: true, email: true, _count: { select: { activities: true } } },
        orderBy: { activities: { _count: "desc" } },
        take: 5,
      }),
      db.$queryRaw<Array<{ day: string; actionType: string; cnt: bigint }>>`
        SELECT to_char("createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
               "actionType"::text AS "actionType",
               COUNT(*)::bigint AS cnt
        FROM "MaterialActivity"
        WHERE "createdAt" >= ${sevenDaysAgo}
        GROUP BY 1, 2
      `,
      db.material.groupBy({
        by: ["subject"],
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
        take: 8,
      }),
      db.material.groupBy({
        by: ["format"],
        _count: { id: true },
        orderBy: { _count: { id: "desc" } },
      }),
    ]);

    let totalViews = 0;
    let totalDownloads = 0;
    actionTotals.forEach((row) => {
      if (row.actionType === "VIEW") totalViews = row._count._all;
      if (row.actionType === "DOWNLOAD") totalDownloads = row._count._all;
    });

    const topIds = topMaterialCounts.map((m) => m.materialId);

    const [topMaterialBreakdown, topMaterialDetails] =
      topIds.length > 0
        ? await Promise.all([
            db.materialActivity.groupBy({
              by: ["materialId", "actionType"],
              where: { materialId: { in: topIds } },
              _count: { id: true },
            }),
            db.material.findMany({
              where: { id: { in: topIds } },
              select: { id: true, title: true, subject: true },
            }),
          ])
        : [[], []];

    const breakdownMap = new Map<string, { views: number; downloads: number }>();
    topMaterialBreakdown.forEach((row) => {
      const entry = breakdownMap.get(row.materialId) ?? { views: 0, downloads: 0 };
      if (row.actionType === "VIEW") entry.views += row._count.id;
      if (row.actionType === "DOWNLOAD") entry.downloads += row._count.id;
      breakdownMap.set(row.materialId, entry);
    });

    const detailsMap = new Map(topMaterialDetails.map((d) => [d.id, d]));

    const topMaterials = topMaterialCounts.map((m) => {
      const stats = breakdownMap.get(m.materialId) ?? { views: 0, downloads: 0 };
      const detail = detailsMap.get(m.materialId);
      return {
        id: m.materialId,
        title: detail?.title ?? "",
        subject: detail?.subject ?? "",
        views: stats.views,
        downloads: stats.downloads,
        totalInteractions: stats.views + stats.downloads,
      };
    });

    // 7 kunlik timeline xaritasi
    const timelineMap = new Map<string, { name: string; views: number; downloads: number }>();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      timelineMap.set(dateStr, { name: dateStr, views: 0, downloads: 0 });
    }
    timelineRaw.forEach((row) => {
      const item = timelineMap.get(row.day);
      if (item) {
        const count = Number(row.cnt);
        if (row.actionType === "VIEW") item.views += count;
        if (row.actionType === "DOWNLOAD") item.downloads += count;
      }
    });

    return {
      totalViews,
      totalDownloads,
      topMaterials,
      topTeachers: topTeachersRaw.map((t) => ({
        id: t.id,
        name: t.name,
        email: t.email,
        activityCount: t._count.activities,
      })),
      timeline: Array.from(timelineMap.values()).reverse(),
      subjectDistribution: subjectDistributionRaw.map((item) => ({ name: item.subject, count: item._count.id })),
      formatDistribution: formatDistributionRaw.map((item) => ({ name: item.format, count: item._count.id })),
    };
  },
  ["admin-analytics-v1"],
  { tags: [TAGS.analytics], revalidate: 300 }
);

export async function getAdminAnalytics() {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return null;

  try {
    return await fetchCachedAdminAnalytics();
  } catch (error) {
    console.error("Failed to fetch admin analytics:", error);
    return null;
  }
}

