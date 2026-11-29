"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/utils";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Staff } from "./staff.model";

const staffSchema = z.object({
  name: z.string().trim().min(2, "পূর্ণ নাম লিখুন"),
  designation: z.string().trim().min(2, "পদবি লিখুন"),
  type: z.enum(["TEACHER", "STAFF"]),
  phone: z.string().trim().min(10, "সঠিক মোবাইল নম্বর লিখুন"),
  address: z.string().trim().optional().default(""),
  monthlySalary: z.coerce.number().min(0, "সঠিক বেতন লিখুন").default(0),
});

export interface StaffActionResult {
  success: boolean;
  message: string;
  id?: string;
}

export async function createStaffAction(
  payload: z.input<typeof staffSchema>
): Promise<StaffActionResult> {
  const parsed = staffSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      id: String(Date.now()),
      message: "প্রিভিউ মোডে যুক্ত হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const created = await Staff.create({
      institutionId: institution.id,
      name: parsed.data.name,
      designation: parsed.data.designation,
      type: parsed.data.type,
      phone: parsed.data.phone,
      normalizedPhone: normalizeBdPhone(parsed.data.phone),
      address: parsed.data.address,
      monthlySalary: parsed.data.monthlySalary,
    });

    revalidatePath("/staff");
    revalidatePath("/");

    return {
      success: true,
      id: created._id.toString(),
      message: "তথ্য সফলভাবে সংরক্ষিত হয়েছে।",
    };
  } catch (err) {
    console.error("Create staff error:", err);
    return {
      success: false,
      message: "সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function updateStaffAction(
  id: string,
  payload: z.input<typeof staffSchema>
): Promise<StaffActionResult> {
  const parsed = staffSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      id,
      message: "প্রিভিউ মোডে আপডেট হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await Staff.findOneAndUpdate(
      { _id: id, institutionId: institution.id },
      {
        $set: {
          name: parsed.data.name,
          designation: parsed.data.designation,
          type: parsed.data.type,
          phone: parsed.data.phone,
          normalizedPhone: normalizeBdPhone(parsed.data.phone),
          address: parsed.data.address,
          monthlySalary: parsed.data.monthlySalary,
        },
      }
    );

    revalidatePath("/staff");

    return {
      success: true,
      id,
      message: "তথ্য সফলভাবে আপডেট হয়েছে।",
    };
  } catch (err) {
    console.error("Update staff error:", err);
    return {
      success: false,
      message: "তথ্য আপডেট করা যায়নি।",
    };
  }
}

export async function deleteStaffAction(
  id: string
): Promise<StaffActionResult> {
  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে মুছে ফেলা হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await Staff.findOneAndDelete({
      _id: id,
      institutionId: institution.id,
    });

    revalidatePath("/staff");
    revalidatePath("/");

    return {
      success: true,
      message: "সফলভাবে মুছে ফেলা হয়েছে।",
    };
  } catch (err) {
    console.error("Delete staff error:", err);
    return {
      success: false,
      message: "মুছে ফেলা যায়নি।",
    };
  }
}
