export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import RoomsViewClient from "./RoomsViewClient";

export interface DepartmentRoomItem {
  id: string;
  name: string;
  floor: number | null;
  responsiblePerson: string | null;
  buildingName: string;
  workingCount: number;
  brokenCount: number;
  categorySummary: Array<{ categoryName: string; count: number }>;
  devices: Array<{
    id: string;
    name: string;
    model: string;
    categoryName: string;
    serialNumber: string | null;
    inventoryCode: string | null;
    specifications: string | null;
    condition: "WORKING" | "BROKEN";
    statusNote: string | null;
  }>;
}

export default async function DepartmentRoomsPage() {
  const session = (await getSession()) as { userId: string; role: string } | null;

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "DEPARTMENT") {
    redirect("/dashboard");
  }

  const department = await prisma.user.findUnique({
    where: { id: String(session.userId) },
    select: { name: true },
  });

  if (!department) {
    redirect("/login");
  }

  // Faqat o'z kafedrasiga biriktirilgan xonalar (serverda filtrlanadi, faqat o'qish rejimi)
  const rooms = await prisma.room.findMany({
    where: { department: department.name },
    select: {
      id: true,
      name: true,
      floor: true,
      responsiblePerson: true,
      building: { select: { name: true } },
      devices: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          model: true,
          serialNumber: true,
          inventoryCode: true,
          specifications: true,
          condition: true,
          statusNote: true,
          category: {
            select: {
              name: true,
              defaultModel: true,
              specTemplate: true,
            },
          },
        },
      },
    },
  });

  const formattedRooms: DepartmentRoomItem[] = rooms
    .map((room) => {
      const countsMap = new Map<string, number>();
      let workingCount = 0;
      let brokenCount = 0;
      const devices = room.devices.map((d) => {
        const categoryName = d.category?.name || "Boshqa";
        countsMap.set(categoryName, (countsMap.get(categoryName) ?? 0) + 1);
        const condition: "WORKING" | "BROKEN" = d.condition === "BROKEN" ? "BROKEN" : "WORKING";
        if (condition === "BROKEN") brokenCount += 1;
        else workingCount += 1;
        return {
          id: d.id,
          name: d.name,
          model: d.model?.trim() || d.category?.defaultModel?.trim() || "-",
          categoryName,
          serialNumber: d.serialNumber,
          inventoryCode: d.inventoryCode,
          specifications: d.specifications?.trim() || d.category?.specTemplate?.trim() || null,
          condition,
          statusNote: d.statusNote || null,
        };
      });

      const categorySummary = Array.from(countsMap.entries())
        .map(([categoryName, count]) => ({ categoryName, count }))
        .sort((a, b) => b.count - a.count || a.categoryName.localeCompare(b.categoryName));

      return {
        id: room.id,
        name: room.name,
        floor: room.floor,
        responsiblePerson: room.responsiblePerson,
        buildingName: room.building?.name || "-",
        workingCount,
        brokenCount,
        categorySummary,
        devices,
      };
    })
    .sort((a, b) => {
      const bComp = a.buildingName.localeCompare(b.buildingName, undefined, {
        numeric: true,
        sensitivity: "base",
      });
      if (bComp !== 0) return bComp;
      const fA = a.floor ?? 999;
      const fB = b.floor ?? 999;
      if (fA !== fB) return fA - fB;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
    });

  return (
    <RoomsViewClient
      departmentName={department.name}
      rooms={formattedRooms}
    />
  );
}
