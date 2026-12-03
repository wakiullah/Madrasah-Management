"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { Institution } from "./institution.model";
import { getActiveInstitution } from "./institution.service";

const institutionUpdateSchema = z.object({
  nameBn: z.string().trim().min(2, "প্রতিষ্ঠানের বাংলা নাম লিখুন"),
  nameEn: z.string().trim().optional().default(""),
  nameAr: z.string().trim().optional().default(""),
  eiinOrCode: z.string().trim().optional().default(""),
  establishedYear: z.string().trim().optional().default(""),
  address: z.string().trim().min(2, "প্রতিষ্ঠানের ঠিকানা লিখুন"),
  phone: z.string().trim().min(6, "সঠিক মোবাইল নম্বর লিখুন"),
  email: z.string().trim().optional().default(""),
  logoUrl: z.string().optional().default(""),
  headSignatureUrl: z.string().optional().default(""),
  padTopText: z.string().trim().optional().default(""),
  headTitle: z.string().trim().optional().default(""),
  headName: z.string().trim().optional().default(""),
});

export interface ActionResult {
  success: boolean;
  message: string;
}

export async function updateInstitutionAction(
  payload: z.input<typeof institutionUpdateSchema>
): Promise<ActionResult> {
  const parsed = institutionUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message:
        "প্রিভিউ মোডে আপডেট হয়েছে। স্থায়ীভাবে সেভ করতে .env.local-এ MONGODB_URI যুক্ত করুন।",
    };
  }

  try {
    await connectDB();
    const active = await getActiveInstitution();

    await Institution.findByIdAndUpdate(active.id, {
      $set: parsed.data,
    });

    revalidatePath("/");
    revalidatePath("/settings");
    revalidatePath("/documents");
    revalidatePath("/results");
    revalidatePath("/results/quick");
    revalidatePath("/std/result");

    return {
      success: true,
      message: "প্রতিষ্ঠানের তথ্য সফলভাবে ডেটাবেসে সংরক্ষিত হয়েছে।",
    };
  } catch (err) {
    console.error("Update institution error:", err);
    return {
      success: false,
      message: "তথ্য সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}
