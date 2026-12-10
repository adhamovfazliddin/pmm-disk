"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { invalidateTags, TAGS } from "@/lib/cache";
import { getSession } from "@/lib/session";
import { extractDriveFolderId } from "@/lib/drive";
import bcrypt from "bcryptjs";

const departmentSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6).optional(),
  description: z.string().optional(),
  driveFolderId: z.string().optional(),
});

export async function createDepartment(data: unknown) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  const parsed = departmentSchema.safeParse(data);
  if (!parsed.success) return { error: "Invalid data.", fieldErrors: parsed.error.flatten().fieldErrors };

  const { name, email, password, description, driveFolderId } = parsed.data;
  
  if (!password) {
    return { error: "Password is required for a new department." };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "User or Department with this email already exists." };

  const hashedPassword = await bcrypt.hash(password, 10);
  
  const driveId = driveFolderId ? extractDriveFolderId(driveFolderId) : null;

  try {
    await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        description,
        driveFolderId: driveId || null,
        role: "DEPARTMENT",
      }
    });
    invalidateTags(TAGS.users, TAGS.inventory);
    revalidatePath("/admin/departments");
    return { success: true };
  } catch (error) {
    return { error: "Failed to create department." };
  }
}

export async function updateDepartment(data: unknown) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  const updateSchema = departmentSchema.extend({
    id: z.string().min(1),
  });

  const parsed = updateSchema.safeParse(data);
  if (!parsed.success) return { error: "Invalid data." };

  const { id, name, email, password, description, driveFolderId } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing && existing.id !== id) {
    return { error: "Email is already taken." };
  }

  const updateData: any = {
    name,
    email,
    description,
    driveFolderId: driveFolderId ? extractDriveFolderId(driveFolderId) : null,
  };

  if (password && password.trim() !== "") {
    updateData.password = await bcrypt.hash(password, 10);
  }

  try {
    const oldDept = await prisma.user.findUnique({
      where: { id },
      select: { name: true },
    });

    await prisma.user.update({
      where: { id },
      data: updateData,
    });

    if (oldDept && oldDept.name !== name) {
      await prisma.room.updateMany({
        where: { department: oldDept.name },
        data: { department: name },
      });
    }

    invalidateTags(TAGS.users, TAGS.inventory);
    revalidatePath("/admin/departments");
    revalidatePath("/admin/inventory");
    return { success: true };
  } catch (error) {
    return { error: "Failed to update department." };
  }
}

export async function toggleDepartmentStatus(id: string, isActive: boolean) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  await prisma.user.update({
    where: { id },
    data: { isActive }
  });
  invalidateTags(TAGS.users, TAGS.inventory);
  revalidatePath("/admin/departments");
  return { success: true };
}

export async function deleteDepartment(id: string) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  await prisma.user.delete({
    where: { id }
  });
  invalidateTags(TAGS.users, TAGS.inventory);
  revalidatePath("/admin/departments");
  return { success: true };
}

// ✅ Bulk — ko'p kafedrani bir vaqtda faollashtirish/bloklash
export async function bulkToggleDepartmentStatus(ids: string[], isActive: boolean) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  await prisma.user.updateMany({
    where: { id: { in: ids }, role: "DEPARTMENT" },
    data: { isActive },
  });
  invalidateTags(TAGS.users, TAGS.inventory);
  revalidatePath("/admin/departments");
  return { success: true };
}

// ✅ Bulk — ko'p kafedrani o'chirish
export async function bulkDeleteDepartments(ids: string[]) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  try {
    await prisma.user.deleteMany({
      where: { id: { in: ids }, role: "DEPARTMENT" },
    });
    invalidateTags(TAGS.users, TAGS.inventory);
    revalidatePath("/admin/departments");
    return { success: true };
  } catch (error) {
    console.error("Bulk delete departments error:", error);
    return { error: "O'chirishda xatolik yuz berdi" };
  }
}
