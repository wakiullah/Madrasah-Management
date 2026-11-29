"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/utils";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Student } from "./student.model";

const studentSchema = z.object({
  name: z.string().trim().min(2, "শিক্ষার্থীর পূর্ণ নাম লিখুন"),
  fatherName: z.string().trim().min(2, "পিতার নাম লিখুন"),
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  section: z.string().trim().min(1).default("ক"),
  roll: z.coerce.number().int().min(1, "সঠিক রোল নম্বর লিখুন"),
  phone: z.string().trim().min(10, "সঠিক মোবাইল নম্বর লিখুন"),
  address: z.string().trim().min(2, "ঠিকানা লিখুন"),
});

export interface StudentActionResult {
  success: boolean;
  message: string;
  id?: string;
}

const bulkStudentRowSchema = z.object({
  roll: z.coerce.number().int().min(1, "সঠিক রোল নম্বর দিন"),
  name: z.string().trim().min(2, "শিক্ষার্থীর নাম লিখুন"),
  fatherName: z.string().trim().min(2, "পিতার নাম লিখুন"),
  phone: z.string().trim().min(10, "সঠিক মোবাইল নম্বর লিখুন"),
  address: z.string().trim().min(2, "ঠিকানা লিখুন"),
});

const bulkStudentsSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  section: z.string().trim().min(1).default("ক"),
  rows: z.array(bulkStudentRowSchema).min(1, "কমপক্ষে একজন শিক্ষার্থীর তথ্য দিন"),
});

export interface BulkStudentActionResult {
  success: boolean;
  message: string;
  inserted?: Array<{
    id: string;
    roll: number;
    classId: string;
    section: string;
    name: string;
    fatherName: string;
    phone: string;
    address: string;
  }>;
}

export async function createBulkStudentsAction(
  payload: z.input<typeof bulkStudentsSchema>
): Promise<BulkStudentActionResult> {
  const parsed = bulkStudentsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তালিকার কোনো তথ্য সঠিক নয়।",
    };
  }

  const rollSet = new Set<number>();
  for (const row of parsed.data.rows) {
    if (rollSet.has(row.roll)) {
      return {
        success: false,
        message: `একই তালিকায় রোল নম্বর ${row.roll} একাধিকবার দেওয়া হয়েছে।`,
      };
    }
    rollSet.add(row.roll);
  }

  if (!isDatabaseConfigured()) {
    const now = Date.now();
    return {
      success: true,
      message: `প্রিভিউ মোডে ${parsed.data.rows.length} জন শিক্ষার্থী যুক্ত হয়েছে।`,
      inserted: parsed.data.rows.map((r, i) => ({
        id: `${now}-${i}`,
        classId: parsed.data.classId,
        section: parsed.data.section,
        ...r,
      })),
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const docs = parsed.data.rows.map((row) => ({
      institutionId: institution.id,
      sessionId: institution.sessionId,
      classId: parsed.data.classId,
      section: parsed.data.section,
      roll: row.roll,
      name: row.name,
      fatherName: row.fatherName,
      phone: row.phone,
      normalizedPhone: normalizeBdPhone(row.phone),
      address: row.address,
    }));

    const created = await Student.insertMany(docs, { ordered: true });

    revalidatePath("/students");
    revalidatePath("/");

    return {
      success: true,
      message: `${created.length} জন শিক্ষার্থী সফলভাবে সংরক্ষিত হয়েছে।`,
      inserted: created.map((s) => ({
        id: s._id.toString(),
        roll: s.roll,
        classId: s.classId.toString(),
        section: s.section || "ক",
        name: s.name,
        fatherName: s.fatherName,
        phone: s.phone,
        address: s.address,
      })),
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message:
          "তালিকার কোনো একটি রোল নম্বর এই শ্রেণি ও শাখায় ইতিমধ্যে বিদ্যমান। অনুগ্রহ করে রোল নম্বর যাচাই করুন।",
      };
    }
    console.error("Bulk create students error:", err);
    return {
      success: false,
      message: "শিক্ষার্থীদের সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function createStudentAction(
  payload: z.input<typeof studentSchema>
): Promise<StudentActionResult> {
  const parsed = studentSchema.safeParse(payload);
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
      message: "প্রিভিউ মোডে শিক্ষার্থী যুক্ত হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const created = await Student.create({
      institutionId: institution.id,
      sessionId: institution.sessionId,
      classId: parsed.data.classId,
      section: parsed.data.section,
      roll: parsed.data.roll,
      name: parsed.data.name,
      fatherName: parsed.data.fatherName,
      phone: parsed.data.phone,
      normalizedPhone: normalizeBdPhone(parsed.data.phone),
      address: parsed.data.address,
    });

    revalidatePath("/students");
    revalidatePath("/");

    return {
      success: true,
      id: created._id.toString(),
      message: "শিক্ষার্থী সফলভাবে সংরক্ষিত হয়েছে।",
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই শ্রেণি ও শাখায় এই রোল নম্বরের শিক্ষার্থী ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Create student error:", err);
    return {
      success: false,
      message: "শিক্ষার্থী সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function updateStudentAction(
  id: string,
  payload: z.input<typeof studentSchema>
): Promise<StudentActionResult> {
  const parsed = studentSchema.safeParse(payload);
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
      message: "প্রিভিউ মোডে শিক্ষার্থীর তথ্য আপডেট হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await Student.findOneAndUpdate(
      { _id: id, institutionId: institution.id },
      {
        $set: {
          classId: parsed.data.classId,
          section: parsed.data.section,
          roll: parsed.data.roll,
          name: parsed.data.name,
          fatherName: parsed.data.fatherName,
          phone: parsed.data.phone,
          normalizedPhone: normalizeBdPhone(parsed.data.phone),
          address: parsed.data.address,
        },
      }
    );

    revalidatePath("/students");

    return {
      success: true,
      id,
      message: "শিক্ষার্থীর তথ্য সফলভাবে আপডেট হয়েছে।",
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই শ্রেণি ও শাখায় এই রোল নম্বরটি ইতিমধ্যে ব্যবহৃত হয়েছে।",
      };
    }
    console.error("Update student error:", err);
    return {
      success: false,
      message: "তথ্য আপডেট করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function deleteStudentAction(
  id: string
): Promise<StudentActionResult> {
  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে শিক্ষার্থী মুছে ফেলা হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await Student.findOneAndDelete({
      _id: id,
      institutionId: institution.id,
    });

    revalidatePath("/students");
    revalidatePath("/");

    return {
      success: true,
      message: "শিক্ষার্থী সফলভাবে মুছে ফেলা হয়েছে।",
    };
  } catch (err) {
    console.error("Delete student error:", err);
    return {
      success: false,
      message: "শিক্ষার্থী মুছে ফেলা যায়নি।",
    };
  }
}
