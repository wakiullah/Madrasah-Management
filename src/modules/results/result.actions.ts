"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Exam } from "./exam.model";
import { ExamResult } from "./result.model";
import { computeStudentResult } from "./grading";
import type { ExamItem } from "./result.service";

const subjectSchema = z.object({
  name: z.string().trim().min(1, "বিষয়ের নাম লিখুন"),
  fullMarks: z.coerce.number().min(1, "পূর্ণমান কমপক্ষে ১ হতে হবে"),
  passMarks: z.coerce.number().min(0, "পাস নম্বর ০ বা তার বেশি হতে হবে"),
  groupName: z.string().trim().optional().default(""),
  isOptional: z.boolean().optional().default(false),
});

const createExamSchema = z.object({
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  className: z.string().optional().default(""),
  name: z.string().trim().min(2, "পরীক্ষার নাম লিখুন"),
  resultType: z.enum(["GRADE", "NON_GRADE"]),
  examDate: z.string().trim().optional().default(""),
  subjects: z
    .array(subjectSchema)
    .min(1, "কমপক্ষে একটি বিষয় যুক্ত করুন"),
});

export interface ExamActionResult {
  success: boolean;
  message: string;
  exam?: ExamItem;
}

export async function createExamAction(
  payload: z.input<typeof createExamSchema>
): Promise<ExamActionResult> {
  const parsed = createExamSchema.safeParse(payload);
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
      message: "প্রিভিউ মোডে নতুন পরীক্ষা তৈরি হয়েছে।",
      exam: {
        id: `exam-${Date.now()}`,
        classId: parsed.data.classId,
        className: parsed.data.className || "অনির্ধারিত",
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

    const created = await Exam.create({
      institutionId: institution.id,
      sessionId: institution.sessionId,
      classId: parsed.data.classId,
      name: parsed.data.name,
      resultType: parsed.data.resultType,
      subjects: parsed.data.subjects,
      examDate: parsed.data.examDate,
    });

    revalidatePath("/results");

    return {
      success: true,
      message: "পরীক্ষা সফলভাবে তৈরি হয়েছে।",
      exam: {
        id: created._id.toString(),
        classId: created.classId.toString(),
        className: parsed.data.className || "অনির্ধারিত",
        name: created.name,
        resultType: created.resultType,
        subjects: created.subjects.map((s) => ({
          name: s.name,
          fullMarks: s.fullMarks,
          passMarks: s.passMarks,
          groupName: s.groupName ?? "",
          isOptional: Boolean(s.isOptional),
        })),
        examDate: created.examDate ?? "",
      },
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই শ্রেণিতে একই নামে একটি পরীক্ষা ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Create exam error:", err);
    return {
      success: false,
      message: "পরীক্ষা তৈরি করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function deleteExamAction(
  examId: string
): Promise<{ success: boolean; message: string }> {
  if (!isDatabaseConfigured()) {
    return { success: true, message: "প্রিভিউ মোডে পরীক্ষা মুছে ফেলা হয়েছে।" };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await Promise.all([
      Exam.findOneAndDelete({ _id: examId, institutionId: institution.id }),
      ExamResult.deleteMany({ examId, institutionId: institution.id }),
    ]);

    revalidatePath("/results");

    return { success: true, message: "পরীক্ষা ও এর ফলাফল মুছে ফেলা হয়েছে।" };
  } catch (err) {
    console.error("Delete exam error:", err);
    return { success: false, message: "পরীক্ষা মুছে ফেলা যায়নি।" };
  }
}

const saveMarksSchema = z.object({
  examId: z.string().min(1),
  classId: z.string().min(1),
  subjects: z.array(subjectSchema).min(1),
  entries: z.array(
    z.object({
      studentId: z.string().min(1),
      roll: z.number(),
      name: z.string(),
      fatherName: z.string(),
      section: z.string(),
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

export async function saveClassMarksAction(
  payload: z.input<typeof saveMarksSchema>
): Promise<{ success: boolean; message: string }> {
  const parsed = saveMarksSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: "নম্বর সংরক্ষণের তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে নম্বর হালনাগাদ হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const instObjectId = new mongoose.Types.ObjectId(institution.id);
    const sessionObjectId = new mongoose.Types.ObjectId(institution.sessionId);
    const examObjectId = new mongoose.Types.ObjectId(parsed.data.examId);
    const classObjectId = new mongoose.Types.ObjectId(parsed.data.classId);

    const ops = parsed.data.entries.map((entry) => {
      const studentObjectId = new mongoose.Types.ObjectId(entry.studentId);
      const computed = computeStudentResult(
        {
          id: entry.studentId,
          roll: entry.roll,
          name: entry.name,
          fatherName: entry.fatherName,
          section: entry.section,
        },
        parsed.data.subjects,
        entry.marks
      );

      return {
        updateOne: {
          filter: {
            institutionId: instObjectId,
            examId: examObjectId,
            studentId: studentObjectId,
          },
          update: {
            $set: {
              institutionId: instObjectId,
              sessionId: sessionObjectId,
              examId: examObjectId,
              classId: classObjectId,
              studentId: studentObjectId,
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
      await ExamResult.bulkWrite(
        ops as unknown as Parameters<typeof ExamResult.bulkWrite>[0]
      );
    }

    revalidatePath("/results");

    return {
      success: true,
      message: `${ops.length} জন শিক্ষার্থীর নম্বর সফলভাবে সংরক্ষিত হয়েছে।`,
    };
  } catch (err) {
    console.error("Save class marks error:", err);
    return {
      success: false,
      message: "নম্বর সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}
