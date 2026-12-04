"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { AcademicSession } from "./session.model";
import type { AcademicSessionItem } from "./session.service";

const createSessionSchema = z.object({
  name: z.string().trim().min(2, "শিক্ষাবর্ষের নাম লিখুন (যেমন: ২০২৭)"),
  setAsCurrent: z.boolean().optional().default(true),
});

function revalidateAllSessionPaths() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/settings");
  revalidatePath("/students");
  revalidatePath("/results");
  revalidatePath("/results/quick");
  revalidatePath("/routines");
  revalidatePath("/std/result");
}

export async function createAcademicSessionAction(
  payload: z.input<typeof createSessionSchema>
): Promise<{
  success: boolean;
  message: string;
  session?: AcademicSessionItem;
}> {
  const parsed = createSessionSchema.safeParse(payload);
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

    if (parsed.data.setAsCurrent) {
      await AcademicSession.updateMany(
        { institutionId: institution.id },
        { $set: { isCurrent: false } }
      );
    }

    const created = await AcademicSession.create({
      institutionId: institution.id,
      name: parsed.data.name,
      isCurrent: parsed.data.setAsCurrent,
    });

    revalidateAllSessionPaths();

    return {
      success: true,
      message: parsed.data.setAsCurrent
        ? `"${created.name}" শিক্ষাবর্ষ তৈরি করে সক্রিয় করা হয়েছে।`
        : `"${created.name}" শিক্ষাবর্ষ তৈরি হয়েছে।`,
      session: {
        id: created._id.toString(),
        name: created.name,
        isCurrent: Boolean(created.isCurrent),
        studentCount: 0,
      },
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই নামে একটি শিক্ষাবর্ষ ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Create academic session error:", err);
    return {
      success: false,
      message: "শিক্ষাবর্ষ তৈরি করা যায়নি।",
    };
  }
}

export async function switchActiveSessionAction(
  sessionId: string
): Promise<{ success: boolean; message: string }> {
  if (!isDatabaseConfigured()) {
    return {
      success: false,
      message: "প্রিভিউ মোডে ডেটাবেস সংযুক্ত নেই।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const target = await AcademicSession.findOne({
      _id: sessionId,
      institutionId: institution.id,
    });

    if (!target) {
      return { success: false, message: "শিক্ষাবর্ষটি খুঁজে পাওয়া যায়নি।" };
    }

    await AcademicSession.updateMany(
      { institutionId: institution.id },
      { $set: { isCurrent: false } }
    );

    target.isCurrent = true;
    await target.save();

    revalidateAllSessionPaths();

    return {
      success: true,
      message: `বর্তমান শিক্ষাবর্ষ "${target.name}"-এ পরিবর্তন করা হয়েছে।`,
    };
  } catch (err) {
    console.error("Switch academic session error:", err);
    return {
      success: false,
      message: "শিক্ষাবর্ষ পরিবর্তন করা যায়নি।",
    };
  }
}
