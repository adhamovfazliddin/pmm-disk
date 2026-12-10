"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { invalidateTags, TAGS } from "@/lib/cache";
import { extractDriveId } from "@/lib/drive";
import { getSession } from "@/lib/session";

const materialSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  subject: z.string().optional(), // Make subject optional since it's removed from form
  format: z.string().min(1),
  driveUrl: z.string().min(1),
  visibility: z.enum(["GLOBAL", "RESTRICTED"]).optional(),
  assignedTeacherIds: z.array(z.string()).optional(),
});

export async function createMaterial(data: unknown) {
  const session = await getSession();
  if (!session) {
    return { error: "Unauthorized" };
  }

  const parsed = materialSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "Invalid data.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const driveFileId = extractDriveId(parsed.data.driveUrl);
  if (!driveFileId) {
    return { error: "Could not parse Google Drive URL." };
  }

  const isSuperAdmin = session.role === "SUPERADMIN";
  const initialStatus = isSuperAdmin ? "APPROVED" : "PENDING";
  const uploadedById = isSuperAdmin ? undefined : (session.userId as string);
  const visibility = isSuperAdmin ? (parsed.data.visibility || "GLOBAL") : "RESTRICTED";
  const subject = parsed.data.subject || "Umumiy";

  try {
    await prisma.material.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        subject,
        format: parsed.data.format,
        visibility,
        status: initialStatus,
        driveFileId,
        createdById: session.userId as string,
        uploadedById,
        assignments: isSuperAdmin
          ? (visibility === "RESTRICTED" && parsed.data.assignedTeacherIds
              ? { create: parsed.data.assignedTeacherIds.map(teacherId => ({ teacherId })) }
              : undefined)
          : { create: [{ teacherId: session.userId as string }] },
      }
    });
    invalidateTags(TAGS.materials, TAGS.analytics);
    revalidatePath("/admin/materials");
    revalidatePath("/admin/materials/pending");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/my-materials");
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "Failed to create material." };
  }
}

export async function approveMaterial(id: string) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  try {
    await prisma.material.update({
      where: { id },
      data: {
        status: "APPROVED",
        reviewedById: session.userId as string,
        reviewedAt: new Date(),
        rejectionReason: null,
      }
    });
    invalidateTags(TAGS.materials, TAGS.analytics);
    revalidatePath("/admin/materials");
    revalidatePath("/admin/materials/pending");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/my-materials");
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "Materialni tasdiqlashda xatolik yuz berdi." };
  }
}

export async function rejectMaterial(id: string, reason: string) {
  const session = await getSession();
  if (!session || session.role !== "SUPERADMIN") return { error: "Unauthorized" };

  if (!reason || reason.trim() === "") {
    return { error: "Rad etish sababini kiritish majburiy." };
  }

  try {
    await prisma.material.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
        reviewedById: session.userId as string,
        reviewedAt: new Date(),
      }
    });
    invalidateTags(TAGS.materials, TAGS.analytics);
    revalidatePath("/admin/materials");
    revalidatePath("/admin/materials/pending");
    revalidatePath("/dashboard/my-materials");
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "Materialni rad etishda xatolik yuz berdi." };
  }
}

export async function deleteMaterial(id: string) {
  const session = await getSession();
  if (!session) return { error: "Unauthorized" };

  try {
    const material = await prisma.material.findUnique({ where: { id } });
    if (!material) return { error: "Material topilmadi" };

    // Check permissions
    if (session.role !== "SUPERADMIN" && material.uploadedById !== session.userId) {
      return { error: "Siz faqat o'zingiz yuklagan materialni o'chira olasiz." };
    }

    await prisma.material.delete({ where: { id } });
    
    invalidateTags(TAGS.materials, TAGS.analytics);
    revalidatePath("/admin/materials");
    revalidatePath("/admin/materials/pending");
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/my-materials");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete material:", error);
    return { error: "Materialni o'chirishda xatolik yuz berdi." };
  }
}

const materialUpdateSchema = materialSchema.extend({
  id: z.string().min(1),
});

export async function updateMaterial(data: unknown) {
  const session = await getSession();
  if (!session) {
    return { error: "Unauthorized" };
  }

  const parsed = materialUpdateSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "Invalid data.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const material = await prisma.material.findUnique({ where: { id: parsed.data.id } });
    if (!material) return { error: "Material topilmadi" };

    if (session.role !== "SUPERADMIN" && material.uploadedById !== session.userId) {
      return { error: "Siz faqat o'zingiz yuklagan materialni tahrirlay olasiz." };
    }

    const driveFileId = extractDriveId(parsed.data.driveUrl);
    if (!driveFileId) {
      return { error: "Could not parse Google Drive URL." };
    }

    await prisma.material.update({
      where: { id: parsed.data.id },
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        subject: parsed.data.subject,
        format: parsed.data.format,
        visibility: parsed.data.visibility,
        driveFileId,
        assignments: {
          deleteMany: {},
          create: parsed.data.visibility === "RESTRICTED" && parsed.data.assignedTeacherIds
            ? parsed.data.assignedTeacherIds.map(teacherId => ({ teacherId }))
            : []
        }
      }
    });
    invalidateTags(TAGS.materials, TAGS.analytics);
    revalidatePath("/admin/materials");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "Failed to update material." };
  }
}
