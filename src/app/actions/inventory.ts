"use server";

import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { revalidatePath } from "next/cache";
import { invalidateTags, TAGS } from "@/lib/cache";
import { z } from "zod";

// --- Middleware/Auth check ---
async function checkAdmin() {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") {
    throw new Error("Unauthorized");
  }
  return session;
}

// ==========================================
// KATEGORIYALAR (DeviceCategory)
// ==========================================

export async function getCategories() {
  await checkAdmin();
  return prisma.deviceCategory.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: { devices: true }
      }
    }
  });
}

export async function createCategory(name: string, defaultName?: string, defaultModel?: string, specTemplate?: string) {
  await checkAdmin();
  if (!name || name.trim() === "") return { error: "Kategoriya nomi kiritilmagan" };
  
  try {
    const existing = await prisma.deviceCategory.findUnique({ where: { name: name.trim() } });
    if (existing) return { error: "Bunday kategoriya mavjud" };

    const category = await prisma.deviceCategory.create({
      data: { 
        name: name.trim(), 
        defaultName: defaultName?.trim() || null,
        defaultModel: defaultModel?.trim() || null,
        specTemplate: specTemplate?.trim() || null 
      }
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: category };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function updateCategory(
  id: string, 
  name: string, 
  defaultName?: string, 
  defaultModel?: string, 
  specTemplate?: string,
  syncDevices: boolean = false
) {
  await checkAdmin();
  if (!name || name.trim() === "") return { error: "Kategoriya nomi kiritilmagan" };
  
  try {
    const existing = await prisma.deviceCategory.findFirst({ 
      where: { 
        name: name.trim(),
        id: { not: id }
      } 
    });
    if (existing) return { error: "Bunday kategoriya allaqachon mavjud" };

    const category = await prisma.deviceCategory.update({
      where: { id },
      data: { 
        name: name.trim(), 
        defaultName: defaultName?.trim() || null,
        defaultModel: defaultModel?.trim() || null,
        specTemplate: specTemplate?.trim() || null 
      }
    });

    if (syncDevices) {
      const updateData: { specifications: string | null; model?: string; name?: string } = {
        specifications: specTemplate?.trim() || null,
      };
      if (defaultModel && defaultModel.trim()) {
        updateData.model = defaultModel.trim();
      }
      if (defaultName && defaultName.trim()) {
        updateData.name = defaultName.trim();
      }

      await prisma.device.updateMany({
        where: { categoryId: id },
        data: updateData
      });
    }

    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: category };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function deleteCategory(id: string) {
  await checkAdmin();
  try {
    const category = await prisma.deviceCategory.findUnique({
      where: { id },
      include: { _count: { select: { devices: true } } }
    });
    
    if (!category) return { error: "Kategoriya topilmadi" };
    if (category._count.devices > 0) return { error: "Bu kategoriyada qurilmalar mavjud. Avval ularni o'chiring yoki o'zgartiring." };

    await prisma.deviceCategory.delete({ where: { id } });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

// Dastlabki kategoriyalarni kiritish (Seed)
export async function seedDefaultCategories() {
  await checkAdmin();
  const defaults = [
    "Kompyuter", "Monoblok", "Monitor", "Printer", "Proyektor", 
    "Elektron doskalar", "OPS", "Switch", "Wi-Fi Router", 
    "Konditsioner", "NVR/Kamera", "Keys", "Boshqa"
  ];

  for (const name of defaults) {
    await prisma.deviceCategory.upsert({
      where: { name },
      update: {},
      create: { name }
    });
  }
  invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
  return { success: true };
}

// ==========================================
// BINOLAR (Building)
// ==========================================

const buildingSchema = z.object({
  name: z.string().min(1, "Bino nomi kiritilishi shart"),
  address: z.string().optional(),
  description: z.string().optional(),
});

export async function getBuildings() {
  await checkAdmin();
  return prisma.building.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { rooms: true }
      },
      rooms: {
        include: {
          _count: {
            select: { devices: true }
          }
        }
      }
    }
  });
}

export async function createBuilding(data: unknown) {
  await checkAdmin();
  const parsed = buildingSchema.safeParse(data);
  if (!parsed.success) return { error: "Noto'g'ri ma'lumotlar", fieldErrors: parsed.error.flatten().fieldErrors };

  try {
    const building = await prisma.building.create({
      data: parsed.data
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: building };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function updateBuilding(id: string, data: unknown) {
  await checkAdmin();
  const parsed = buildingSchema.safeParse(data);
  if (!parsed.success) return { error: "Noto'g'ri ma'lumotlar", fieldErrors: parsed.error.flatten().fieldErrors };

  try {
    const building = await prisma.building.update({
      where: { id },
      data: parsed.data
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: building };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function deleteBuilding(id: string) {
  await checkAdmin();
  try {
    await prisma.building.delete({ where: { id } });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

// ==========================================
// XONALAR (Room)
// ==========================================

const roomSchema = z.object({
  name: z.string().min(1, "Xona nomi kiritilishi shart"),
  floor: z.coerce.number().optional().nullable(),
  description: z.string().optional(),
  responsiblePerson: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  buildingId: z.string().min(1, "Bino tanlanishi shart"),
});

export async function getRooms() {
  await checkAdmin();
  return prisma.room.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      building: true,
      _count: {
        select: { devices: true }
      }
    }
  });
}

export async function createRoom(data: unknown) {
  await checkAdmin();
  const parsed = roomSchema.safeParse(data);
  if (!parsed.success) return { error: "Noto'g'ri ma'lumotlar", fieldErrors: parsed.error.flatten().fieldErrors };

  try {
    const room = await prisma.room.create({
      data: {
        name: parsed.data.name,
        floor: parsed.data.floor,
        description: parsed.data.description,
        responsiblePerson: parsed.data.responsiblePerson,
        department: parsed.data.department || null,
        buildingId: parsed.data.buildingId,
      }
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: room };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function updateRoom(id: string, data: unknown) {
  await checkAdmin();
  const parsed = roomSchema.safeParse(data);
  if (!parsed.success) return { error: "Noto'g'ri ma'lumotlar", fieldErrors: parsed.error.flatten().fieldErrors };

  try {
    const room = await prisma.room.update({
      where: { id },
      data: {
        name: parsed.data.name,
        floor: parsed.data.floor,
        description: parsed.data.description,
        responsiblePerson: parsed.data.responsiblePerson,
        department: parsed.data.department || null,
        buildingId: parsed.data.buildingId,
      }
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: room };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function deleteRoom(id: string) {
  await checkAdmin();
  try {
    await prisma.room.delete({ where: { id } });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

// ==========================================
// QURILMALAR (Device)
// ==========================================

const deviceConditionSchema = z.enum(["WORKING", "BROKEN"]).default("WORKING");

const deviceSchema = z.object({
  name: z.string().min(1, "Qurilma nomi kiritilishi shart"),
  model: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  inventoryCode: z.string().optional().nullable(),
  specifications: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  purchaseDate: z.string().optional().nullable().transform(val => val ? new Date(val) : null),
  condition: deviceConditionSchema.optional(),
  statusNote: z.string().max(300, "Izoh 300 belgidan oshmasligi kerak").optional().nullable(),
  categoryId: z.string().min(1, "Kategoriya tanlanishi shart"),
  roomId: z.string().optional().nullable(),
});

const bulkRoomDeviceRowSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(1),
  model: z.string().optional().nullable(),
  specifications: z.string().optional().nullable(),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
  condition: deviceConditionSchema.optional(),
  statusNote: z.string().max(300).optional().nullable(),
});

export async function getDevices() {
  await checkAdmin();
  return prisma.device.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      category: true,
      room: {
        include: {
          building: true
        }
      }
    }
  });
}

export async function createDevice(data: unknown) {
  await checkAdmin();
  const parsed = deviceSchema.safeParse(data);
  if (!parsed.success) return { error: "Noto'g'ri ma'lumotlar", fieldErrors: parsed.error.flatten().fieldErrors };

  const condition = parsed.data.condition ?? "WORKING";
  const statusNote = condition === "BROKEN" ? (parsed.data.statusNote?.trim() || null) : null;

  try {
    const device = await prisma.device.create({
      data: {
        name: parsed.data.name,
        model: parsed.data.model || null,
        serialNumber: parsed.data.serialNumber || null,
        inventoryCode: parsed.data.inventoryCode || null,
        specifications: parsed.data.specifications || null,
        description: parsed.data.description || null,
        purchaseDate: parsed.data.purchaseDate,
        condition,
        statusNote,
        categoryId: parsed.data.categoryId,
        roomId: parsed.data.roomId || null,
      }
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: device };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function updateDevice(id: string, data: unknown) {
  await checkAdmin();
  const parsed = deviceSchema.safeParse(data);
  if (!parsed.success) return { error: "Noto'g'ri ma'lumotlar", fieldErrors: parsed.error.flatten().fieldErrors };

  const condition = parsed.data.condition ?? "WORKING";
  const statusNote = condition === "BROKEN" ? (parsed.data.statusNote?.trim() || null) : null;

  try {
    const device = await prisma.device.update({
      where: { id },
      data: {
        name: parsed.data.name,
        model: parsed.data.model || null,
        serialNumber: parsed.data.serialNumber || null,
        inventoryCode: parsed.data.inventoryCode || null,
        specifications: parsed.data.specifications || null,
        description: parsed.data.description || null,
        purchaseDate: parsed.data.purchaseDate,
        condition,
        statusNote,
        categoryId: parsed.data.categoryId,
        roomId: parsed.data.roomId || null,
      }
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, data: device };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function bulkCreateRoomDevices(roomId: string, rows: unknown) {
  await checkAdmin();
  if (!roomId || typeof roomId !== "string") {
    return { error: "Xona tanlanmagan" };
  }

  const parsedRows = z.array(bulkRoomDeviceRowSchema).min(1).safeParse(rows);
  if (!parsedRows.success) {
    return { error: "Qurilma satrlari noto'g'ri to'ldirilgan" };
  }

  try {
    const createPayload: Array<{
      name: string;
      model: string | null;
      specifications: string | null;
      categoryId: string;
      roomId: string;
      condition: "WORKING" | "BROKEN";
      statusNote: string | null;
    }> = [];

    for (const row of parsedRows.data) {
      const condition = row.condition ?? "WORKING";
      const statusNote = condition === "BROKEN" ? (row.statusNote?.trim() || null) : null;
      for (let i = 0; i < row.quantity; i++) {
        createPayload.push({
          name: row.name.trim(),
          model: row.model?.trim() || null,
          specifications: row.specifications?.trim() || null,
          categoryId: row.categoryId,
          roomId,
          condition,
          statusNote,
        });
      }
    }

    const created = await prisma.device.createMany({
      data: createPayload,
    });

    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, count: created.count };
  } catch (error: any) {
    return { error: error.message || "Qurilmalarni qo'shishda xatolik yuz berdi" };
  }
}

export async function bulkUpdateDeviceCondition(
  deviceIds: string[],
  condition: "WORKING" | "BROKEN",
  statusNote?: string | null
) {
  await checkAdmin();
  const parsed = z
    .object({
      deviceIds: z.array(z.string().min(1)).min(1),
      condition: z.enum(["WORKING", "BROKEN"]),
      statusNote: z.string().max(300).optional().nullable(),
    })
    .safeParse({ deviceIds, condition, statusNote });

  if (!parsed.success) {
    return { error: "Noto'g'ri ma'lumotlar kiritildi" };
  }

  try {
    const updated = await prisma.device.updateMany({
      where: {
        id: { in: parsed.data.deviceIds },
      },
      data: {
        condition: parsed.data.condition,
        statusNote:
          parsed.data.condition === "BROKEN"
            ? parsed.data.statusNote?.trim() || null
            : null,
      },
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, count: updated.count };
  } catch (error: any) {
    return { error: error.message || "Holatni o'zgartirishda xatolik yuz berdi" };
  }
}

export async function deleteDevice(id: string) {
  await checkAdmin();
  try {
    await prisma.device.delete({ where: { id } });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function bulkMoveDevices(deviceIds: string[], targetRoomId: string | null) {
  await checkAdmin();
  try {
    await prisma.device.updateMany({
      where: {
        id: { in: deviceIds }
      },
      data: {
        roomId: targetRoomId
      }
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function bulkDeleteDevices(deviceIds: string[]) {
  await checkAdmin();
  try {
    const deleted = await prisma.device.deleteMany({
      where: {
        id: { in: deviceIds }
      }
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, count: deleted.count };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}

export async function bulkImportDevices(devicesData: any[]) {
  await checkAdmin();
  try {
    const created = await prisma.device.createMany({
      data: devicesData.map(d => {
        const condition = d.condition === "BROKEN" ? "BROKEN" : "WORKING";
        return {
          name: d.name,
          model: d.model || null,
          serialNumber: d.serialNumber || null,
          inventoryCode: d.inventoryCode || null,
          specifications: d.specifications || null,
          condition,
          statusNote: condition === "BROKEN" ? (d.statusNote?.trim() || null) : null,
          categoryId: d.categoryId,
          roomId: d.roomId || null,
        };
      })
    });
    invalidateTags(TAGS.inventory);
    revalidatePath("/admin/inventory");
    return { success: true, count: created.count };
  } catch (error: any) {
    return { error: error.message || "Xatolik yuz berdi" };
  }
}
