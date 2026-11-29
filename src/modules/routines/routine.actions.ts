"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { ClassRoutine } from "./class-routine.model";
import { ExamRoutine } from "./exam-routine.model";
import type { ExamRoutineItem } from "./routine.service";

const saveClassRoutineSchema = z.object({
  classId: z.string().min(1),
  section: z.string().trim().min(1).default("ক"),
  periods: z.array(
    z.object({
      periodNo: z.number(),
      label: z.string().trim().min(1),
      startTime: z.string().trim().min(1),
      endTime: z.string().trim().min(1),
      isBreak: z.boolean().default(false),
    })
  ),
  entries: z.array(
    z.object({
      day: z.string().trim().min(1),
      periodNo: z.number(),
      subject: z.string().trim().default(""),
      teacherId: z.string().trim().default(""),
      teacherName: z.string().trim().default(""),
      room: z.string().trim().default(""),
    })
  ),
});

export async function saveClassRoutineAction(
  payload: z.input<typeof saveClassRoutineSchema>
): Promise<{ success: boolean; message: string; id?: string }> {
  const parsed = saveClassRoutineSchema.safeParse(payload);
  if (!parsed.success) {
    return { success: false, message: "ক্লাস রুটিনের তথ্য সঠিক নয়।" };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      id: `cr-${Date.now()}`,
      message: "প্রিভিউ মোডে ক্লাস রুটিন সংরক্ষিত হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const saved = await ClassRoutine.findOneAndUpdate(
      {
        institutionId: institution.id,
        sessionId: institution.sessionId,
        classId: parsed.data.classId,
        section: parsed.data.section,
      },
      {
        $set: {
          periods: parsed.data.periods,
          entries: parsed.data.entries.filter(
            (e) => e.subject || e.teacherName || e.room
          ),
        },
      },
      { upsert: true, new: true }
    );

    revalidatePath("/routines");

    return {
      success: true,
      id: saved._id.toString(),
      message: "ক্লাস রুটিন সফলভাবে সংরক্ষিত হয়েছে।",
    };
  } catch (err) {
    console.error("Save class routine error:", err);
    return { success: false, message: "ক্লাস রুটিন সংরক্ষণ করা যায়নি।" };
  }
}

const saveExamRoutineSchema = z.object({
  id: z.string().optional(),
  classId: z.string().min(1, "শ্রেণি নির্বাচন করুন"),
  className: z.string().optional().default(""),
  examName: z.string().trim().min(2, "পরীক্ষার নাম লিখুন"),
  instructions: z.string().trim().optional().default(""),
  entries: z
    .array(
      z.object({
        date: z.string().trim().min(1, "তারিখ লিখুন"),
        dayName: z.string().trim().min(1, "বার লিখুন"),
        time: z.string().trim().min(1, "সময় লিখুন"),
        subject: z.string().trim().min(1, "বিষয়ের নাম লিখুন"),
        room: z.string().trim().optional().default(""),
      })
    )
    .min(1, "কমপক্ষে একটি পরীক্ষার তারিখ ও বিষয় যুক্ত করুন"),
});

export async function saveExamRoutineAction(
  payload: z.input<typeof saveExamRoutineSchema>
): Promise<{ success: boolean; message: string; routine?: ExamRoutineItem }> {
  const parsed = saveExamRoutineSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে পরীক্ষার রুটিন সংরক্ষিত হয়েছে।",
      routine: {
        id: parsed.data.id || `er-${Date.now()}`,
        classId: parsed.data.classId,
        className: parsed.data.className || "অনির্ধারিত",
        examName: parsed.data.examName,
        instructions: parsed.data.instructions,
        entries: parsed.data.entries,
      },
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const saved = parsed.data.id
      ? await ExamRoutine.findOneAndUpdate(
          { _id: parsed.data.id, institutionId: institution.id },
          {
            $set: {
              classId: parsed.data.classId,
              examName: parsed.data.examName,
              instructions: parsed.data.instructions,
              entries: parsed.data.entries,
            },
          },
          { new: true }
        )
      : await ExamRoutine.create({
          institutionId: institution.id,
          sessionId: institution.sessionId,
          classId: parsed.data.classId,
          examName: parsed.data.examName,
          instructions: parsed.data.instructions,
          entries: parsed.data.entries,
        });

    if (!saved) {
      return { success: false, message: "রুটিনটি খুঁজে পাওয়া যায়নি।" };
    }

    revalidatePath("/routines");

    return {
      success: true,
      message: "পরীক্ষার রুটিন সফলভাবে সংরক্ষিত হয়েছে।",
      routine: {
        id: saved._id.toString(),
        classId: saved.classId.toString(),
        className: parsed.data.className || "অনির্ধারিত",
        examName: saved.examName,
        instructions: saved.instructions ?? "",
        entries: saved.entries.map((e) => ({
          date: e.date,
          dayName: e.dayName,
          time: e.time,
          subject: e.subject,
          room: e.room ?? "",
        })),
      },
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই শ্রেণিতে একই নামে একটি পরীক্ষার রুটিন ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Save exam routine error:", err);
    return { success: false, message: "পরীক্ষার রুটিন সংরক্ষণ করা যায়নি।" };
  }
}

export async function deleteExamRoutineAction(
  id: string
): Promise<{ success: boolean; message: string }> {
  if (!isDatabaseConfigured()) {
    return { success: true, message: "প্রিভিউ মোডে মুছে ফেলা হয়েছে।" };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await ExamRoutine.findOneAndDelete({
      _id: id,
      institutionId: institution.id,
    });

    revalidatePath("/routines");
    return { success: true, message: "পরীক্ষার রুটিন মুছে ফেলা হয়েছে।" };
  } catch (err) {
    console.error("Delete exam routine error:", err);
    return { success: false, message: "পরীক্ষার রুটিন মুছে ফেলা যায়নি।" };
  }
}
