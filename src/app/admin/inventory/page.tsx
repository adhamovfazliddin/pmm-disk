import { prisma } from "@/lib/db";
import InventoryClient from "./InventoryClient";

export default async function InventoryPage() {
  // Barcha boshlang'ich ma'lumotlarni serverda yuklaymiz
  const [categories, buildings, rooms, devices, departments] = await Promise.all([
    prisma.deviceCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { devices: true } } }
    }),
    prisma.building.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { rooms: true } },
        rooms: {
          include: { _count: { select: { devices: true } } }
        }
      }
    }),
    prisma.room.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        building: true,
        _count: { select: { devices: true } }
      }
    }),
    prisma.device.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        room: {
          include: { building: true }
        }
      }
    }),
    prisma.user.findMany({
      where: { role: 'DEPARTMENT' },
      select: { id: true, name: true },
      orderBy: { name: 'asc' }
    })
  ]);

  return (
    <InventoryClient 
      initialCategories={categories}
      initialBuildings={buildings}
      initialRooms={rooms}
      initialDevices={devices}
      initialDepartments={departments}
    />
  );
}
