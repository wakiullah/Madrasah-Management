"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { computeStudentResult } from "../grading";
import { QuickExam } from "./quick-exam.model";
import { QuickResultEntry } from "./quick-result.model";
import type { QuickExamItem, QuickStudentEntry } from "./quick-result.service";

const quickSubjectSchema = z.object({
  name: z.string().trim().min(1, "বিষয়ের নাম লিখুন"),
  fullMarks: z.coerce.number().min(1, "পূর্ণমান কমপক্ষে ১ হতে হবে"),
  passMarks: z.coerce.number().min(0, "পাস নম্বর ০ বা তার বেশি হতে হবে"),
});

const createQuickExamSchema = z.object({
  className: z.string().trim().min(1, "শ্রেণির নাম লিখুন"),
  name: z.string().trim().min(2, "পরীক্ষার নাম লিখুন"),
  resultType: z.enum(["GRADE", "NON_GRADE"]).optional().default("GRADE"),
  examDate: z.string().trim().optional().default(""),
  subjects: z
    .array(quickSubjectSchema)
    .min(1, "কমপক্ষে একটি বিষয় যুক্ত করুন"),
});

export interface QuickExamActionResult {
  success: boolean;
  message: string;
  exam?: QuickExamItem;
}

export async function createQuickExamAction(
  payload: z.input<typeof createQuickExamSchema>
): Promise<QuickExamActionResult> {
  const parsed = createQuickExamSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  for (const sub of parsed.data.subjects) {
    if (sub.passMarks > sub.fullMarks) {
      return {
        success: false,
        message: `"${sub.name}" বিষয়ের পাস নম্বর পূর্ণমানের চেয়ে বেশি হতে পারবে না।`,
      };
    }
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে নতুন কুইক পরীক্ষা তৈরি হয়েছে।",
      exam: {
        id: `qexam-${Date.now()}`,
        className: parsed.data.className,
        name: parsed.data.name,
        resultType: parsed.data.resultType,
        subjects: parsed.data.subjects,
        examDate: parsed.data.examDate,
      },
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const created = await QuickExam.create({
      institutionId: institution.id,
      sessionId: institution.sessionId,
      className: parsed.data.className,
      name: parsed.data.name,
      resultType: parsed.data.resultType,
      subjects: parsed.data.subjects,
      examDate: parsed.data.examDate,
    });

    revalidatePath("/results/quick");

    return {
      success: true,
      message: "কুইক পরীক্ষা সফলভাবে তৈরি হয়েছে।",
      exam: {
        id: created._id.toString(),
        className: created.className,
        name: created.name,
        resultType: created.resultType,
        subjects: created.subjects.map((s) => ({
          name: s.name,
          fullMarks: s.fullMarks,
          passMarks: s.passMarks,
        })),
        examDate: created.examDate ?? "",
      },
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই শ্রেণিতে একই নামে একটি কুইক পরীক্ষা ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Create quick exam error:", err);
    return {
      success: false,
      message: "পরীক্ষা তৈরি করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function deleteQuickExamAction(
  quickExamId: string
): Promise<{ success: boolean; message: string }> {
  if (!isDatabaseConfigured()) {
    return { success: true, message: "প্রিভিউ মোডে পরীক্ষা মুছে ফেলা হয়েছে।" };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await Promise.all([
      QuickExam.findOneAndDelete({
        _id: quickExamId,
        institutionId: institution.id,
      }),
      QuickResultEntry.deleteMany({
        quickExamId,
        institutionId: institution.id,
      }),
    ]);

    revalidatePath("/results/quick");

    return { success: true, message: "কুইক পরীক্ষা ও এর ফলাফল মুছে ফেলা হয়েছে।" };
  } catch (err) {
    console.error("Delete quick exam error:", err);
    return { success: false, message: "পরীক্ষা মুছে ফেলা যায়নি।" };
  }
}

const saveQuickEntriesSchema = z.object({
  quickExamId: z.string().min(1),
  subjects: z.array(quickSubjectSchema).min(1),
  entries: z.array(
    z.object({
      id: z.string().optional(),
      roll: z.coerce.number().int().min(1, "রোল নম্বর কমপক্ষে ১ হতে হবে"),
      studentName: z.string().trim().min(1, "শিক্ষার্থীর নাম লিখুন"),
      fatherName: z.string().trim().optional().default(""),
      section: z.string().trim().optional().default(""),
      marks: z.array(
        z.object({
          subjectName: z.string(),
          obtained: z.coerce.number().min(0),
          isAbsent: z.boolean().default(false),
        })
      ),
    })
  ),
});

export async function saveQuickResultsAction(
  payload: z.input<typeof saveQuickEntriesSchema>
): Promise<{
  success: boolean;
  message: string;
  entries?: QuickStudentEntry[];
}> {
  const parsed = saveQuickEntriesSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message:
        parsed.error.issues[0]?.message || "নম্বর সংরক্ষণের তথ্য সঠিক নয়।",
    };
  }

  // রোল নম্বর ডুপ্লিকেট আছে কি না যাচাই
  const seenRolls = new Set<number>();
  for (const entry of parsed.data.entries) {
    if (seenRolls.has(entry.roll)) {
      return {
        success: false,
        message: `রোল নম্বর ${entry.roll} একাধিকবার দেওয়া হয়েছে। প্রতিটি শিক্ষার্থীর রোল আলাদা হতে হবে।`,
      };
    }
    seenRolls.add(entry.roll);
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে কুইক ফলাফল হালনাগাদ হয়েছে।",
      entries: parsed.data.entries.map((e, idx) => ({
        id: e.id || `qentry-${Date.now()}-${idx}`,
        quickExamId: parsed.data.quickExamId,
        roll: e.roll,
        studentName: e.studentName,
        fatherName: e.fatherName,
        section: e.section,
        marks: e.marks,
      })),
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const instObjectId = new mongoose.Types.ObjectId(institution.id);
    const sessionObjectId = new mongoose.Types.ObjectId(institution.sessionId);
    const examObjectId = new mongoose.Types.ObjectId(parsed.data.quickExamId);

    const ops = parsed.data.entries.map((entry) => {
      const computed = computeStudentResult(
        {
          id: entry.id || String(entry.roll),
          roll: entry.roll,
          name: entry.studentName,
          fatherName: entry.fatherName,
          section: entry.section,
        },
        parsed.data.subjects,
        entry.marks
      );

      const filter =
        entry.id && mongoose.isValidObjectId(entry.id)
          ? { _id: new mongoose.Types.ObjectId(entry.id), institutionId: instObjectId }
          : { institutionId: instObjectId, quickExamId: examObjectId, roll: entry.roll };

      return {
        updateOne: {
          filter,
          update: {
            $set: {
              institutionId: instObjectId,
              sessionId: sessionObjectId,
              quickExamId: examObjectId,
              roll: entry.roll,
              studentName: entry.studentName,
              fatherName: entry.fatherName,
              section: entry.section,
              marks: computed.subjects.map((s) => ({
                subjectName: s.subjectName,
                obtained: s.obtained,
                isAbsent: s.isAbsent,
              })),
              totalObtained: computed.totalObtained,
              totalFullMarks: computed.totalFullMarks,
              percentage: computed.percentage,
              gpa: computed.gpa,
              letterGrade: computed.letterGrade,
              isPassed: computed.isPassed,
            },
          },
          upsert: true,
        },
      };
    });

    if (ops.length > 0) {
      await QuickResultEntry.bulkWrite(
        ops as unknown as Parameters<typeof QuickResultEntry.bulkWrite>[0]
      );
    }

    const updatedDocs = await QuickResultEntry.find({
      institutionId: instObjectId,
      quickExamId: examObjectId,
    })
      .sort({ roll: 1 })
      .lean();

    revalidatePath("/results/quick");

    return {
      success: true,
      message: `${ops.length} জন শিক্ষার্থীর ফলাফল সফলভাবে সংরক্ষিত হয়েছে।`,
      entries: updatedDocs.map((r) => ({
        id: r._id.toString(),
        quickExamId: r.quickExamId.toString(),
        roll: r.roll,
        studentName: r.studentName,
        fatherName: r.fatherName ?? "",
        section: r.section ?? "",
        marks: r.marks.map((m) => ({
          subjectName: m.subjectName,
          obtained: m.obtained,
          isAbsent: m.isAbsent,
        })),
      })),
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "একই রোল নম্বর ইতিমধ্যে অন্য শিক্ষার্থীর জন্য সংরক্ষিত আছে।",
      };
    }
    console.error("Save quick results error:", err);
    return {
      success: false,
      message: "ফলাফল সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function deleteQuickResultEntryAction(
  entryId: string
): Promise<{ success: boolean; message: string }> {
  if (!isDatabaseConfigured() || !mongoose.isValidObjectId(entryId)) {
    return { success: true, message: "শিক্ষার্থীর এন্ট্রি মুছে ফেলা হয়েছে।" };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await QuickResultEntry.findOneAndDelete({
      _id: entryId,
      institutionId: institution.id,
    });

    revalidatePath("/results/quick");

    return { success: true, message: "শিক্ষার্থীর ফলাফল ডেটাবেস থেকে মুছে ফেলা হয়েছে।" };
  } catch (err) {
    console.error("Delete quick result entry error:", err);
    return { success: false, message: "এন্ট্রি মুছে ফেলা যায়নি।" };
  }
}
