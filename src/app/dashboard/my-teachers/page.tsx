export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import MyTeachersClient from "./MyTeachersClient";

export interface DepartmentTeacherRow {
  id: string;
  name: string;
  email: string;
  description: string | null;
  phone: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  approvedMaterials: number;
  pendingMaterials: number;
  views: number;
  downloads: number;
}

export default async function MyTeachersPage() {
  const session = (await getSession()) as { userId: string; role: string } | null;

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "DEPARTMENT") {
    redirect("/dashboard");
  }

  const departmentId = String(session.userId);

  const [department, teachers] = await Promise.all([
    prisma.user.findUnique({
      where: { id: departmentId },
      select: { name: true },
    }),
    prisma.user.findMany({
      where: {
        role: "TEACHER",
        departmentId,
      },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        description: true,
        phone: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
      },
    }),
  ]);

  const teacherIds = teachers.map((t) => t.id);

  const [materialCounts, activityCounts] =
    teacherIds.length > 0
      ? await Promise.all([
          prisma.material.groupBy({
            by: ["uploadedById", "status"],
            where: {
              uploadedById: { in: teacherIds },
            },
            _count: { _all: true },
          }),
          prisma.$queryRaw<Array<{ uploadedById: string; actionType: string; cnt: bigint }>>`
            SELECT m."uploadedById" AS "uploadedById",
                   a."actionType"::text AS "actionType",
                   COUNT(*)::bigint AS cnt
            FROM "MaterialActivity" a
            INNER JOIN "Material" m ON m.id = a."materialId"
            WHERE m."uploadedById" IN (${Prisma.join(teacherIds)})
              AND m.status = 'APPROVED'
            GROUP BY m."uploadedById", a."actionType"
          `.catch(() => []),
        ])
      : [[], []];

  const statsMap = new Map<
    string,
    { approved: number; pending: number; views: number; downloads: number }
  >();

  for (const row of materialCounts) {
    if (!row.uploadedById) continue;
    const entry = statsMap.get(row.uploadedById) ?? {
      approved: 0,
      pending: 0,
      views: 0,
      downloads: 0,
    };
    if (row.status === "APPROVED") entry.approved += row._count._all;
    if (row.status === "PENDING") entry.pending += row._count._all;
    statsMap.set(row.uploadedById, entry);
  }

  for (const row of activityCounts) {
    if (!row.uploadedById) continue;
    const entry = statsMap.get(row.uploadedById) ?? {
      approved: 0,
      pending: 0,
      views: 0,
      downloads: 0,
    };
    const count = Number(row.cnt);
    if (row.actionType === "VIEW") entry.views += count;
    if (row.actionType === "DOWNLOAD") entry.downloads += count;
    statsMap.set(row.uploadedById, entry);
  }

  const rows: DepartmentTeacherRow[] = teachers.map((t) => {
    const stat = statsMap.get(t.id) ?? { approved: 0, pending: 0, views: 0, downloads: 0 };
    return {
      id: t.id,
      name: t.name,
      email: t.email,
      description: t.description,
      phone: t.phone,
      isActive: t.isActive,
      lastLoginAt: t.lastLoginAt ? t.lastLoginAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
      approvedMaterials: stat.approved,
      pendingMaterials: stat.pending,
      views: stat.views,
      downloads: stat.downloads,
    };
  });

  return (
    <MyTeachersClient
      departmentName={department?.name || ""}
      teachers={rows}
    />
  );
}
