"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Institution } from "@/modules/institution/institution.model";
import { DocumentRecord } from "./document.model";
import type { SavedDocumentItem } from "./document.service";

const saveDocumentSchema = z.object({
  type: z.enum([
    "PAD",
    "TESTIMONIAL",
    "CERTIFICATE",
    "FORWARDING",
    "ADMIT_CARD",
  ]),
  memoNo: z.string().trim().min(1, "স্মারক নম্বর লিখুন"),
  issueDate: z.string().trim().min(1, "তারিখ লিখুন"),
  title: z.string().trim().min(1, "শিরোনাম লিখুন"),
  studentName: z.string().trim().optional().default(""),
  recipient: z.string().trim().optional().default(""),
  body: z.string().min(1, "ডকুমেন্টের বিষয়বস্তু লিখুন"),
  languagePreset: z.enum(["BN", "EN", "AR", "MIXED"]).default("MIXED"),
});

export async function saveDocumentAction(
  payload: z.input<typeof saveDocumentSchema>
): Promise<{
  success: boolean;
  message: string;
  record?: SavedDocumentItem;
}> {
  const parsed = saveDocumentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে ডকুমেন্ট সংরক্ষিত হয়েছে।",
      record: {
        id: `doc-${Date.now()}`,
        ...parsed.data,
        createdAt: new Date().toISOString(),
      },
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const created = await DocumentRecord.create({
      institutionId: institution.id,
      sessionId: institution.sessionId,
      ...parsed.data,
    });

    revalidatePath("/documents");

    return {
      success: true,
      message: "ডকুমেন্ট সফলভাবে সংরক্ষিত হয়েছে।",
      record: {
        id: created._id.toString(),
        type: created.type,
        memoNo: created.memoNo,
        issueDate: created.issueDate,
        title: created.title,
        studentName: created.studentName ?? "",
        recipient: created.recipient ?? "",
        body: created.body,
        languagePreset: created.languagePreset,
        createdAt: created.createdAt.toISOString(),
      },
    };
  } catch (err) {
    console.error("Save document error:", err);
    return {
      success: false,
      message: "ডকুমেন্ট সংরক্ষণ করা যায়নি।",
    };
  }
}

export async function deleteDocumentAction(
  id: string
): Promise<{ success: boolean; message: string }> {
  if (!isDatabaseConfigured()) {
    return { success: true, message: "প্রিভিউ মোডে মুছে ফেলা হয়েছে।" };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await DocumentRecord.findOneAndDelete({
      _id: id,
      institutionId: institution.id,
    });

    revalidatePath("/documents");
    return { success: true, message: "ডকুমেন্ট মুছে ফেলা হয়েছে।" };
  } catch (err) {
    console.error("Delete document error:", err);
    return { success: false, message: "ডকুমেন্ট মুছে ফেলা যায়নি।" };
  }
}

export async function saveInstitutionPadDefaultsAction(payload: {
  nameBn: string;
  nameEn: string;
  nameAr: string;
  address: string;
  phone: string;
  padTopText: string;
  logoUrl: string;
}): Promise<{ success: boolean; message: string }> {
  if (!isDatabaseConfigured()) {
    return { success: true, message: "প্রিভিউ মোডে প্যাড সেটিংস আপডেট হয়েছে।" };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await Institution.findByIdAndUpdate(institution.id, {
      $set: {
        nameBn: payload.nameBn,
        nameEn: payload.nameEn,
        nameAr: payload.nameAr,
        address: payload.address,
        phone: payload.phone,
        padTopText: payload.padTopText,
        logoUrl: payload.logoUrl,
      },
    });

    revalidatePath("/documents");
    revalidatePath("/settings");
    revalidatePath("/");

    return {
      success: true,
      message: "প্রতিষ্ঠানের প্যাড ও লোগো সফলভাবে ডেটাবেসে সংরক্ষিত হয়েছে।",
    };
  } catch (err) {
    console.error("Save pad defaults error:", err);
    return { success: false, message: "প্যাড সেটিংস সংরক্ষণ করা যায়নি।" };
  }
}
