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
  groupName: z.string().trim().optional().default(""),
  isOptional: z.boolean().optional().default(false),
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

const updateQuickExamSchema = z.object({
  id: z.string().min(1),
  className: z.string().trim().min(1, "শ্রেণির নাম লিখুন"),
  name: z.string().trim().min(2, "পরীক্ষার নাম লিখুন"),
  examDate: z.string().trim().optional().default(""),
  subjects: z
    .array(quickSubjectSchema)
    .min(1, "কমপক্ষে একটি বিষয় যুক্ত করুন"),
  renamedSubjects: z
    .array(
      z.object({
        from: z.string(),
        to: z.string(),
      })
    )
    .optional()
    .default([]),
});

export async function updateQuickExamAction(
  payload: z.input<typeof updateQuickExamSchema>
): Promise<QuickExamActionResult> {
  const parsed = updateQuickExamSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  const seenNames = new Set<string>();
  for (const sub of parsed.data.subjects) {
    if (sub.passMarks > sub.fullMarks) {
      return {
        success: false,
        message: `"${sub.name}" বিষয়ের পাস নম্বর পূর্ণমানের চেয়ে বেশি হতে পারবে না।`,
      };
    }
    if (seenNames.has(sub.name)) {
      return {
        success: false,
        message: `"${sub.name}" বিষয়টি একাধিকবার দেওয়া হয়েছে। প্রতিটি বিষয়ের নাম আলাদা হতে হবে।`,
      };
    }
    seenNames.add(sub.name);
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে পরীক্ষা হালনাগাদ হয়েছে।",
      exam: {
        id: parsed.data.id,
        className: parsed.data.className,
        name: parsed.data.name,
        resultType: "GRADE",
        subjects: parsed.data.subjects,
        examDate: parsed.data.examDate,
      },
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const updated = await QuickExam.findOneAndUpdate(
      { _id: parsed.data.id, institutionId: institution.id },
      {
        $set: {
          className: parsed.data.className,
          name: parsed.data.name,
          examDate: parsed.data.examDate,
          subjects: parsed.data.subjects,
        },
      },
      { new: true }
    );

    if (!updated) {
      return {
        success: false,
        message: "পরীক্ষাটি খুঁজে পাওয়া যায়নি।",
      };
    }

    // বিদ্যমান শিক্ষার্থীদের নম্বরে রিনেম ও পুনঃহিসাব প্রয়োগ
    const renameMap = new Map<string, string>();
    for (const r of parsed.data.renamedSubjects) {
      if (r.from && r.to && r.from !== r.to) {
        renameMap.set(r.from, r.to);
      }
    }

    const existingEntries = await QuickResultEntry.find({
      institutionId: institution.id,
      quickExamId: updated._id,
    });

    if (existingEntries.length > 0) {
      const bulkOps = existingEntries.map((entry) => {
        const mappedMarks = entry.marks.map((m) => ({
          subjectName: renameMap.get(m.subjectName) ?? m.subjectName,
          obtained: m.obtained,
          isAbsent: m.isAbsent,
        }));

        const computed = computeStudentResult(
          {
            id: entry._id.toString(),
            roll: entry.roll,
            name: entry.studentName,
            fatherName: entry.fatherName ?? "",
            section: entry.section ?? "",
          },
          parsed.data.subjects,
          mappedMarks
        );

        return {
          updateOne: {
            filter: { _id: entry._id },
            update: {
              $set: {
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
          },
        };
      });

      await QuickResultEntry.bulkWrite(
        bulkOps as unknown as Parameters<typeof QuickResultEntry.bulkWrite>[0]
      );
    }

    revalidatePath("/results/quick");

    return {
      success: true,
      message: "পরীক্ষা ও বিষয়সমূহ সফলভাবে হালনাগাদ হয়েছে।",
      exam: {
        id: updated._id.toString(),
        className: updated.className,
        name: updated.name,
        resultType: updated.resultType,
        subjects: updated.subjects.map((s) => ({
          name: s.name,
          fullMarks: s.fullMarks,
          passMarks: s.passMarks,
          groupName: s.groupName ?? "",
          isOptional: Boolean(s.isOptional),
        })),
        examDate: updated.examDate ?? "",
      },
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই শ্রেণিতে একই নামে আরেকটি কুইক পরীক্ষা ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Update quick exam error:", err);
    return {
      success: false,
      message: "পরীক্ষা হালনাগাদ করা যায়নি। পুনরায় চেষ্টা করুন।",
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

const upsertQuickExamSchema = z.object({
  id: z.string().optional().default(""),
  className: z.string().trim().min(1, "শ্রেণির নাম লিখুন"),
  name: z.string().trim().min(2, "পরীক্ষার নাম লিখুন"),
  examDate: z.string().trim().optional().default(""),
  subjects: z
    .array(quickSubjectSchema)
    .min(1, "কমপক্ষে একটি বিষয় যুক্ত করুন"),
  renamedSubjects: z
    .array(
      z.object({
        from: z.string(),
        to: z.string(),
      })
    )
    .optional()
    .default([]),
});

export async function upsertQuickClassExamAction(
  payload: z.input<typeof upsertQuickExamSchema>
): Promise<QuickExamActionResult> {
  const parsed = upsertQuickExamSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  const seenNames = new Set<string>();
  for (const sub of parsed.data.subjects) {
    if (sub.passMarks > sub.fullMarks) {
      return {
        success: false,
        message: `"${sub.name}" বিষয়ের পাস নম্বর পূর্ণমানের চেয়ে বেশি হতে পারবে না।`,
      };
    }
    if (seenNames.has(sub.name)) {
      return {
        success: false,
        message: `"${sub.name}" বিষয়টি একাধিকবার দেওয়া হয়েছে।`,
      };
    }
    seenNames.add(sub.name);
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে পরীক্ষার তথ্য হালনাগাদ হয়েছে।",
      exam: {
        id: parsed.data.id || `qexam-${Date.now()}`,
        className: parsed.data.className,
        name: parsed.data.name,
        resultType: "GRADE",
        subjects: parsed.data.subjects,
        examDate: parsed.data.examDate,
      },
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const filter =
      parsed.data.id && mongoose.isValidObjectId(parsed.data.id)
        ? { _id: new mongoose.Types.ObjectId(parsed.data.id), institutionId: institution.id }
        : {
            institutionId: institution.id,
            sessionId: institution.sessionId,
            className: parsed.data.className,
            isArchived: { $ne: true },
          };

    const upserted = await QuickExam.findOneAndUpdate(
      filter,
      {
        $set: {
          institutionId: institution.id,
          sessionId: institution.sessionId,
          className: parsed.data.className,
          name: parsed.data.name,
          examDate: parsed.data.examDate,
          subjects: parsed.data.subjects,
        },
      },
      { new: true, upsert: true }
    );

    const renameMap = new Map<string, string>();
    for (const r of parsed.data.renamedSubjects) {
      if (r.from && r.to && r.from !== r.to) {
        renameMap.set(r.from, r.to);
      }
    }

    const existingEntries = await QuickResultEntry.find({
      institutionId: institution.id,
      quickExamId: upserted._id,
    });

    if (existingEntries.length > 0) {
      const bulkOps = existingEntries.map((entry) => {
        const mappedMarks = entry.marks.map((m) => ({
          subjectName: renameMap.get(m.subjectName) ?? m.subjectName,
          obtained: m.obtained,
          isAbsent: m.isAbsent,
        }));

        const computed = computeStudentResult(
          {
            id: entry._id.toString(),
            roll: entry.roll,
            name: entry.studentName,
            fatherName: entry.fatherName ?? "",
            section: entry.section ?? "",
          },
          parsed.data.subjects,
          mappedMarks
        );

        return {
          updateOne: {
            filter: { _id: entry._id },
            update: {
              $set: {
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
          },
        };
      });

      await QuickResultEntry.bulkWrite(
        bulkOps as unknown as Parameters<typeof QuickResultEntry.bulkWrite>[0]
      );
    }

    revalidatePath("/results/quick");

    return {
      success: true,
      message: "পরীক্ষার তথ্য ও বিষয়সমূহ সংরক্ষিত হয়েছে।",
      exam: {
        id: upserted._id.toString(),
        className: upserted.className,
        name: upserted.name,
        resultType: upserted.resultType,
        subjects: upserted.subjects.map((s) => ({
          name: s.name,
          fullMarks: s.fullMarks,
          passMarks: s.passMarks,
          groupName: s.groupName ?? "",
          isOptional: Boolean(s.isOptional),
        })),
        examDate: upserted.examDate ?? "",
      },
    };
  } catch (err) {
    console.error("Upsert quick class exam error:", err);
    return {
      success: false,
      message: "পরীক্ষার তথ্য সংরক্ষণ করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

const saveQuickEntriesSchema = z.object({
  quickExamId: z.string().optional().default(""),
  className: z.string().trim().min(1),
  examName: z.string().trim().min(2, "পরীক্ষার নাম লিখুন"),
  examDate: z.string().trim().optional().default(""),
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
  quickExamId?: string;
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
    const fallbackExamId = parsed.data.quickExamId || `qexam-${Date.now()}`;
    return {
      success: true,
      message: "প্রিভিউ মোডে কুইক ফলাফল হালনাগাদ হয়েছে।",
      quickExamId: fallbackExamId,
      entries: parsed.data.entries.map((e, idx) => ({
        id: e.id || `qentry-${Date.now()}-${idx}`,
        quickExamId: fallbackExamId,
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

    let examObjectId: mongoose.Types.ObjectId;
    if (
      parsed.data.quickExamId &&
      mongoose.isValidObjectId(parsed.data.quickExamId)
    ) {
      examObjectId = new mongoose.Types.ObjectId(parsed.data.quickExamId);
      await QuickExam.findOneAndUpdate(
        { _id: examObjectId, institutionId: instObjectId },
        {
          $set: {
            name: parsed.data.examName,
            examDate: parsed.data.examDate,
            subjects: parsed.data.subjects,
          },
        }
      );
    } else {
      const upsertedExam = await QuickExam.findOneAndUpdate(
        {
          institutionId: instObjectId,
          sessionId: sessionObjectId,
          className: parsed.data.className,
          isArchived: { $ne: true },
        },
        {
          $set: {
            institutionId: instObjectId,
            sessionId: sessionObjectId,
            className: parsed.data.className,
            name: parsed.data.examName,
            examDate: parsed.data.examDate,
            subjects: parsed.data.subjects,
          },
        },
        { new: true, upsert: true }
      );
      examObjectId = upsertedExam._id;
    }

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
      quickExamId: examObjectId.toString(),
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

const archiveExamSchema = z.object({
  currentExamId: z.string().optional().default(""),
  className: z.string().trim().min(1),
  newExamName: z.string().trim().min(2, "নতুন পরীক্ষার নাম লিখুন"),
  newExamDate: z.string().trim().optional().default(""),
  subjects: z.array(quickSubjectSchema).min(1),
  copyStudents: z.boolean().optional().default(true),
  entries: z
    .array(
      z.object({
        roll: z.number(),
        studentName: z.string(),
        fatherName: z.string().optional().default(""),
        section: z.string().optional().default(""),
      })
    )
    .optional()
    .default([]),
});

export async function archiveAndStartNewQuickExamAction(
  payload: z.input<typeof archiveExamSchema>
): Promise<{
  success: boolean;
  message: string;
  newExam?: QuickExamItem;
  newEntries?: QuickStudentEntry[];
}> {
  const parsed = archiveExamSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    const newId = `qexam-${Date.now()}`;
    return {
      success: true,
      message: "প্রিভিউ মোডে আগের পরীক্ষা আর্কাইভ করে নতুন পরীক্ষা শুরু হয়েছে।",
      newExam: {
        id: newId,
        className: parsed.data.className,
        name: parsed.data.newExamName,
        resultType: "GRADE",
        subjects: parsed.data.subjects,
        examDate: parsed.data.newExamDate,
        isArchived: false,
      },
      newEntries: parsed.data.copyStudents
        ? parsed.data.entries.map((e, idx) => ({
            id: `temp-${Date.now()}-${idx}`,
            quickExamId: newId,
            roll: e.roll,
            studentName: e.studentName,
            fatherName: e.fatherName,
            section: e.section,
            marks: parsed.data.subjects.map((s) => ({
              subjectName: s.name,
              obtained: 0,
              isAbsent: false,
            })),
          }))
        : [],
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    // বর্তমান পরীক্ষাটিকে আর্কাইভ হিসেবে চিহ্নিত করা
    if (
      parsed.data.currentExamId &&
      mongoose.isValidObjectId(parsed.data.currentExamId)
    ) {
      await QuickExam.findOneAndUpdate(
        { _id: parsed.data.currentExamId, institutionId: institution.id },
        { $set: { isArchived: true } }
      );
    }

    const created = await QuickExam.create({
      institutionId: institution.id,
      sessionId: institution.sessionId,
      className: parsed.data.className,
      name: parsed.data.newExamName,
      examDate: parsed.data.newExamDate,
      subjects: parsed.data.subjects,
      isArchived: false,
    });

    let newEntries: QuickStudentEntry[] = [];
    if (parsed.data.copyStudents && parsed.data.entries.length > 0) {
      const zeroMarks = parsed.data.subjects.map((s) => ({
        subjectName: s.name,
        obtained: 0,
        isAbsent: false,
      }));
      const totalFullMarks = parsed.data.subjects.reduce(
        (sum, s) => sum + s.fullMarks,
        0
      );

      const docsToInsert = parsed.data.entries.map((e) => ({
        institutionId: institution.id,
        sessionId: institution.sessionId,
        quickExamId: created._id,
        roll: e.roll,
        studentName: e.studentName,
        fatherName: e.fatherName,
        section: e.section,
        marks: zeroMarks,
        totalObtained: 0,
        totalFullMarks,
        percentage: 0,
        gpa: 0,
        letterGrade: "F",
        isPassed: false,
      }));

      const inserted = await QuickResultEntry.insertMany(docsToInsert);
      newEntries = inserted.map((r) => ({
        id: r._id.toString(),
        quickExamId: created._id.toString(),
        roll: r.roll,
        studentName: r.studentName,
        fatherName: r.fatherName ?? "",
        section: r.section ?? "",
        marks: r.marks.map((m) => ({
          subjectName: m.subjectName,
          obtained: m.obtained,
          isAbsent: m.isAbsent,
        })),
      }));
    }

    revalidatePath("/results/quick");
    revalidatePath("/std/result");

    return {
      success: true,
      message: "আগের পরীক্ষাটি আর্কাইভে সংরক্ষণ করে নতুন পরীক্ষা শুরু করা হয়েছে।",
      newExam: {
        id: created._id.toString(),
        className: created.className,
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
        isArchived: false,
      },
      newEntries,
    };
  } catch (err) {
    console.error("Archive and start new quick exam error:", err);
    return {
      success: false,
      message: "নতুন পরীক্ষা শুরু করা যায়নি। পুনরায় চেষ্টা করুন।",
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
