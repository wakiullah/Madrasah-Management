"use server";

import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Student } from "@/modules/students/student.model";
import { ClassRoom } from "@/modules/academics/class.model";
import { Exam } from "./exam.model";
import { ExamResult } from "./result.model";
import { QuickExam } from "./quick/quick-exam.model";
import { QuickResultEntry } from "./quick/quick-result.model";
import {
  computeStudentResult,
  rankClassResults,
  type ComputedStudentResult,
} from "./grading";
import type { ExamItem } from "./result.service";

function toEnDigits(str: string): string {
  const bn = "০১২৩৪৫৬৭৮৯";
  return str.replace(/[০-৯]/g, (d) => String(bn.indexOf(d)));
}

export interface PublicResultSearchResponse {
  success: boolean;
  message?: string;
  exam?: ExamItem;
  student?: ComputedStudentResult;
}

export async function searchPublicStudentResultAction(payload: {
  examKey: string;
  rollInput: string;
}): Promise<PublicResultSearchResponse> {
  const rollNum = Number(toEnDigits(payload.rollInput.trim()));
  if (!rollNum || rollNum < 1 || !Number.isInteger(rollNum)) {
    return {
      success: false,
      message: "সঠিক রোল নম্বর লিখুন (যেমন: ১ বা 1)।",
    };
  }

  const [source, examId] = payload.examKey.split(":");
  if (!source || !examId) {
    return {
      success: false,
      message: "অনুগ্রহ করে পরীক্ষা নির্বাচন করুন।",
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

    if (source === "quick") {
      const quickExam = await QuickExam.findOne({
        _id: examId,
        institutionId: institution.id,
      }).lean();

      if (!quickExam) {
        return { success: false, message: "পরীক্ষাটি খুঁজে পাওয়া যায়নি।" };
      }

      const entries = await QuickResultEntry.find({
        institutionId: institution.id,
        quickExamId: quickExam._id,
      }).lean();

      const subjects = quickExam.subjects.map((s) => ({
        name: s.name,
        fullMarks: s.fullMarks,
        passMarks: s.passMarks,
        groupName: s.groupName ?? "",
        isOptional: Boolean(s.isOptional),
      }));

      const raw = entries.map((e) =>
        computeStudentResult(
          {
            id: e._id.toString(),
            roll: e.roll,
            name: e.studentName,
            fatherName: e.fatherName ?? "",
            section: e.section || "—",
          },
          subjects,
          e.marks.map((m) => ({
            subjectName: m.subjectName,
            obtained: m.obtained,
            isAbsent: m.isAbsent,
          }))
        )
      );

      const ranked = rankClassResults(raw, quickExam.resultType);
      const matched = ranked.find((r) => r.roll === rollNum);

      if (!matched) {
        return {
          success: false,
          message: `রোল ${payload.rollInput}-এর কোনো ফলাফল এই পরীক্ষায় পাওয়া যায়নি।`,
        };
      }

      return {
        success: true,
        exam: {
          id: quickExam._id.toString(),
          classId: quickExam.className,
          className: quickExam.className,
          name: quickExam.name,
          resultType: quickExam.resultType,
          subjects,
          examDate: quickExam.examDate ?? "",
        },
        student: matched,
      };
    }

    // মূল ফলাফল মডিউল থেকে খোঁজা
    const mainExam = await Exam.findOne({
      _id: examId,
      institutionId: institution.id,
    }).lean();

    if (!mainExam) {
      return { success: false, message: "পরীক্ষাটি খুঁজে পাওয়া যায়নি।" };
    }

    const [classDoc, students, resultDocs] = await Promise.all([
      ClassRoom.findById(mainExam.classId).lean(),
      Student.find({
        institutionId: institution.id,
        sessionId: institution.sessionId,
        classId: mainExam.classId,
      }).lean(),
      ExamResult.find({
        institutionId: institution.id,
        examId: mainExam._id,
      }).lean(),
    ]);

    const marksByStudent = new Map(
      resultDocs.map((r) => [
        r.studentId.toString(),
        r.marks.map((m) => ({
          subjectName: m.subjectName,
          obtained: m.obtained,
          isAbsent: m.isAbsent,
        })),
      ])
    );

    const subjects = mainExam.subjects.map((s) => ({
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
        marksByStudent.get(st._id.toString()) ?? []
      )
    );

    const ranked = rankClassResults(raw, mainExam.resultType);
    const matched = ranked.find((r) => r.roll === rollNum);

    if (!matched) {
      return {
        success: false,
        message: `রোল ${payload.rollInput}-এর কোনো ফলাফল এই পরীক্ষায় পাওয়া যায়নি।`,
      };
    }

    return {
      success: true,
      exam: {
        id: mainExam._id.toString(),
        classId: mainExam.classId.toString(),
        className: classDoc?.name ?? "অনির্ধারিত",
        name: mainExam.name,
        resultType: mainExam.resultType,
        subjects,
        examDate: mainExam.examDate ?? "",
      },
      student: matched,
    };
  } catch (err) {
    console.error("Public result search error:", err);
    return {
      success: false,
      message: "ফলাফল অনুসন্ধান করতে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    };
  }
}
