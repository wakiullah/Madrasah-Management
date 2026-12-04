"use server";

import mongoose from "mongoose";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { AcademicSession } from "@/modules/academics/session.model";
import { ClassRoom } from "@/modules/academics/class.model";
import { Exam } from "@/modules/results/exam.model";
import { ExamResult } from "@/modules/results/result.model";
import {
  computeStudentResult,
  rankClassResults,
} from "@/modules/results/grading";
import { Student } from "./student.model";

export interface PromotionSetupData {
  sessions: { id: string; name: string; isCurrent: boolean }[];
  classes: { id: string; name: string; numericOrder: number }[];
  exams: {
    id: string;
    sessionId: string;
    classId: string;
    name: string;
  }[];
}

export interface PromotionCandidate {
  studentId: string;
  roll: number;
  name: string;
  fatherName: string;
  section: string;
  hasExamData: boolean;
  isPassed: boolean;
  gpa: number;
  totalObtained: number;
  meritPosition: number | null;
}

export async function getPromotionSetupAction(): Promise<PromotionSetupData> {
  if (!isDatabaseConfigured()) {
    return { sessions: [], classes: [], exams: [] };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const [sessions, classes, exams] = await Promise.all([
      AcademicSession.find({ institutionId: institution.id })
        .sort({ createdAt: -1 })
        .lean(),
      ClassRoom.find({ institutionId: institution.id })
        .sort({ numericOrder: 1 })
        .lean(),
      Exam.find({ institutionId: institution.id })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return {
      sessions: sessions.map((s) => ({
        id: s._id.toString(),
        name: s.name,
        isCurrent: Boolean(s.isCurrent),
      })),
      classes: classes.map((c) => ({
        id: c._id.toString(),
        name: c.name,
        numericOrder: c.numericOrder,
      })),
      exams: exams.map((e) => ({
        id: e._id.toString(),
        sessionId: e.sessionId.toString(),
        classId: e.classId.toString(),
        name: e.name,
      })),
    };
  } catch (err) {
    console.error("Get promotion setup error:", err);
    return { sessions: [], classes: [], exams: [] };
  }
}

export async function getPromotionCandidatesAction(payload: {
  sourceSessionId: string;
  sourceClassId: string;
  examId?: string;
}): Promise<PromotionCandidate[]> {
  if (!isDatabaseConfigured()) return [];

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const students = await Student.find({
      institutionId: institution.id,
      sessionId: payload.sourceSessionId,
      classId: payload.sourceClassId,
      status: "ACTIVE",
    })
      .sort({ roll: 1 })
      .lean();

    if (students.length === 0) return [];

    if (!payload.examId) {
      return students.map((s) => ({
        studentId: s._id.toString(),
        roll: s.roll,
        name: s.name,
        fatherName: s.fatherName,
        section: s.section ?? "ক",
        hasExamData: false,
        isPassed: true,
        gpa: 0,
        totalObtained: 0,
        meritPosition: null,
      }));
    }

    const [examDoc, resultDocs] = await Promise.all([
      Exam.findOne({
        _id: payload.examId,
        institutionId: institution.id,
      }).lean(),
      ExamResult.find({
        institutionId: institution.id,
        examId: payload.examId,
      }).lean(),
    ]);

    if (!examDoc) {
      return students.map((s) => ({
        studentId: s._id.toString(),
        roll: s.roll,
        name: s.name,
        fatherName: s.fatherName,
        section: s.section ?? "ক",
        hasExamData: false,
        isPassed: true,
        gpa: 0,
        totalObtained: 0,
        meritPosition: null,
      }));
    }

    const marksMap = new Map(
      resultDocs.map((r) => [
        r.studentId.toString(),
        r.marks.map((m) => ({
          subjectName: m.subjectName,
          obtained: m.obtained,
          isAbsent: m.isAbsent,
        })),
      ])
    );

    const subjects = examDoc.subjects.map((s) => ({
      name: s.name,
      fullMarks: s.fullMarks,
      passMarks: s.passMarks,
      groupName: s.groupName ?? "",
      isOptional: Boolean(s.isOptional),
    }));

    const raw = students.map((st) =>
      computeStudentResult(
        {
          id: st._id.toString(),
          roll: st.roll,
          name: st.name,
          fatherName: st.fatherName ?? "",
          section: st.section ?? "ক",
        },
        subjects,
        marksMap.get(st._id.toString()) ?? []
      )
    );

    const ranked = rankClassResults(raw, examDoc.resultType);
    const rankedById = new Map(ranked.map((r) => [r.studentId, r]));

    return students
      .map((s) => {
        const comp = rankedById.get(s._id.toString());
        return {
          studentId: s._id.toString(),
          roll: s.roll,
          name: s.name,
          fatherName: s.fatherName,
          section: s.section ?? "ক",
          hasExamData: true,
          isPassed: comp?.isPassed ?? false,
          gpa: comp?.gpa ?? 0,
          totalObtained: comp?.totalObtained ?? 0,
          meritPosition: comp?.meritPosition ?? null,
        };
      })
      .sort((a, b) => {
        if (a.meritPosition && b.meritPosition) {
          return a.meritPosition - b.meritPosition;
        }
        if (a.meritPosition) return -1;
        if (b.meritPosition) return 1;
        return a.roll - b.roll;
      });
  } catch (err) {
    console.error("Get promotion candidates error:", err);
    return [];
  }
}

const promoteStudentsSchema = z.object({
  sourceSessionId: z.string().min(1),
  sourceClassId: z.string().min(1),
  targetSessionId: z.string().min(1),
  targetClassId: z.string().min(1), // "__GRADUATED__" অথবা ClassRoom ID
  markSourceAsPassed: z.boolean().optional().default(true),
  entries: z
    .array(
      z.object({
        studentId: z.string().min(1),
        newRoll: z.coerce.number().int().min(1),
      })
    )
    .min(1, "কমপক্ষে একজন শিক্ষার্থী নির্বাচন করুন"),
});

export async function promoteStudentsAction(
  payload: z.input<typeof promoteStudentsSchema>
): Promise<{ success: boolean; message: string }> {
  const parsed = promoteStudentsSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: false,
      message: "প্রিভিউ মোডে ডেটাবেস সংযুক্ত নেই।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const selectedIds = parsed.data.entries.map(
      (e) => new mongoose.Types.ObjectId(e.studentId)
    );

    const sourceStudents = await Student.find({
      _id: { $in: selectedIds },
      institutionId: institution.id,
      sessionId: parsed.data.sourceSessionId,
    }).lean();

    if (sourceStudents.length === 0) {
      return {
        success: false,
        message: "প্রমোশনের জন্য কোনো শিক্ষার্থী পাওয়া যায়নি।",
      };
    }

    if (parsed.data.targetClassId === "__GRADUATED__") {
      await Student.updateMany(
        { _id: { $in: selectedIds }, institutionId: institution.id },
        { $set: { status: "PASSED" } }
      );

      revalidatePath("/students");
      revalidatePath("/");

      return {
        success: true,
        message: `${sourceStudents.length} জন শিক্ষার্থীকে উত্তীর্ণ (PASSED) হিসেবে চিহ্নিত করা হয়েছে।`,
      };
    }

    if (
      parsed.data.sourceSessionId === parsed.data.targetSessionId &&
      parsed.data.sourceClassId === parsed.data.targetClassId
    ) {
      return {
        success: false,
        message: "উৎস ও গন্তব্য সেশন এবং শ্রেণি একই হতে পারবে না।",
      };
    }

    const rollByStudentId = new Map(
      parsed.data.entries.map((e) => [e.studentId, e.newRoll])
    );

    const targetInstId = new mongoose.Types.ObjectId(institution.id);
    const targetSessionObjId = new mongoose.Types.ObjectId(
      parsed.data.targetSessionId
    );
    const targetClassObjId = new mongoose.Types.ObjectId(
      parsed.data.targetClassId
    );

    const bulkOps = sourceStudents.map((stu) => {
      const assignedRoll = rollByStudentId.get(stu._id.toString()) ?? stu.roll;
      const section = stu.section || "ক";

      return {
        updateOne: {
          filter: {
            institutionId: targetInstId,
            sessionId: targetSessionObjId,
            classId: targetClassObjId,
            section,
            roll: assignedRoll,
          },
          update: {
            $set: {
              institutionId: targetInstId,
              sessionId: targetSessionObjId,
              classId: targetClassObjId,
              section,
              roll: assignedRoll,
              name: stu.name,
              fatherName: stu.fatherName,
              motherName: stu.motherName ?? "",
              phone: stu.phone,
              normalizedPhone: stu.normalizedPhone,
              address: stu.address,
              gender: stu.gender,
              status: "ACTIVE",
            },
          },
          upsert: true,
        },
      };
    });

    await Student.bulkWrite(
      bulkOps as unknown as Parameters<typeof Student.bulkWrite>[0]
    );

    if (parsed.data.markSourceAsPassed) {
      await Student.updateMany(
        { _id: { $in: selectedIds }, institutionId: institution.id },
        { $set: { status: "PASSED" } }
      );
    }

    revalidatePath("/");
    revalidatePath("/students");
    revalidatePath("/results");

    return {
      success: true,
      message: `${sourceStudents.length} জন শিক্ষার্থীকে সফলভাবে পরবর্তী শ্রেণিতে প্রমোশন দেওয়া হয়েছে।`,
    };
  } catch (err) {
    console.error("Promote students error:", err);
    return {
      success: false,
      message: "প্রমোশন সম্পন্ন করা যায়নি। রোল নম্বর ডুপ্লিকেট আছে কি না যাচাই করুন।",
    };
  }
}
