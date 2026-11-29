"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { ClassRoom } from "./class.model";
import { Student } from "@/modules/students/student.model";

const classSchema = z.object({
  name: z.string().trim().min(2, "শ্রেণি বা বিভাগের নাম লিখুন"),
  numericOrder: z.coerce.number().int().min(1).default(1),
  sections: z
    .array(z.string().trim().min(1))
    .min(1, "কমপক্ষে একটি শাখা দিন")
    .default(["ক"]),
});

export interface ClassActionResult {
  success: boolean;
  message: string;
  classItem?: {
    id: string;
    name: string;
    numericOrder: number;
    sections: string[];
  };
}

export async function createClassAction(
  payload: z.input<typeof classSchema>
): Promise<ClassActionResult> {
  const parsed = classSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে নতুন শ্রেণি যুক্ত হয়েছে।",
      classItem: {
        id: `cls-${Date.now()}`,
        name: parsed.data.name,
        numericOrder: parsed.data.numericOrder,
        sections: parsed.data.sections,
      },
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const created = await ClassRoom.create({
      institutionId: institution.id,
      name: parsed.data.name,
      numericOrder: parsed.data.numericOrder,
      sections: parsed.data.sections,
    });

    revalidatePath("/students");

    return {
      success: true,
      message: "নতুন শ্রেণি সফলভাবে যুক্ত হয়েছে।",
      classItem: {
        id: created._id.toString(),
        name: created.name,
        numericOrder: created.numericOrder,
        sections: created.sections,
      },
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই নামে একটি শ্রেণি ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Create class error:", err);
    return {
      success: false,
      message: "শ্রেণি তৈরি করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

export async function updateClassAction(
  id: string,
  payload: z.input<typeof classSchema>
): Promise<ClassActionResult> {
  const parsed = classSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়।",
    };
  }

  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে শ্রেণি আপডেট হয়েছে।",
      classItem: {
        id,
        name: parsed.data.name,
        numericOrder: parsed.data.numericOrder,
        sections: parsed.data.sections,
      },
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    await ClassRoom.findOneAndUpdate(
      { _id: id, institutionId: institution.id },
      {
        $set: {
          name: parsed.data.name,
          numericOrder: parsed.data.numericOrder,
          sections: parsed.data.sections,
        },
      }
    );

    revalidatePath("/students");

    return {
      success: true,
      message: "শ্রেণির তথ্য আপডেট হয়েছে।",
      classItem: {
        id,
        name: parsed.data.name,
        numericOrder: parsed.data.numericOrder,
        sections: parsed.data.sections,
      },
    };
  } catch (err: unknown) {
    const mongoErr = err as { code?: number };
    if (mongoErr?.code === 11000) {
      return {
        success: false,
        message: "এই নামে অন্য একটি শ্রেণি ইতিমধ্যে রয়েছে।",
      };
    }
    console.error("Update class error:", err);
    return {
      success: false,
      message: "শ্রেণি আপডেট করা যায়নি।",
    };
  }
}

export async function deleteClassAction(
  id: string
): Promise<ClassActionResult> {
  if (!isDatabaseConfigured()) {
    return {
      success: true,
      message: "প্রিভিউ মোডে শ্রেণি মুছে ফেলা হয়েছে।",
    };
  }

  try {
    await connectDB();
    const institution = await getActiveInstitution();

    const studentCount = await Student.countDocuments({
      institutionId: institution.id,
      classId: id,
    });

    if (studentCount > 0) {
      return {
        success: false,
        message:
          "এই শ্রেণিতে শিক্ষার্থী রয়েছে। আগে শিক্ষার্থীদের সরিয়ে বা মুছে তারপর শ্রেণি মুছুন।",
      };
    }

    await ClassRoom.findOneAndDelete({
      _id: id,
      institutionId: institution.id,
    });

    revalidatePath("/students");

    return {
      success: true,
      message: "শ্রেণি সফলভাবে মুছে ফেলা হয়েছে।",
    };
  } catch (err) {
    console.error("Delete class error:", err);
    return {
      success: false,
      message: "শ্রেণি মুছে ফেলা যায়নি।",
    };
  }
}
