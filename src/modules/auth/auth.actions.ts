"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { connectDB, isDatabaseConfigured } from "@/lib/db";
import {
  clearSessionCookie,
  getCurrentSession,
  setSessionCookie,
} from "@/lib/auth";
import { User } from "./user.model";
import { Institution } from "@/modules/institution/institution.model";
import { AcademicSession } from "@/modules/academics/session.model";
import { ClassRoom } from "@/modules/academics/class.model";

export interface AuthActionState {
  error?: string;
}

const loginSchema = z.object({
  email: z.string().trim().email("সঠিক ইমেইল ঠিকানা লিখুন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

const setupSchema = z.object({
  institutionName: z
    .string()
    .trim()
    .min(3, "প্রতিষ্ঠানের নাম কমপক্ষে ৩ অক্ষরের হতে হবে"),
  address: z.string().trim().min(3, "প্রতিষ্ঠানের ঠিকানা লিখুন"),
  phone: z.string().trim().min(10, "সঠিক মোবাইল নম্বর লিখুন"),
  adminName: z.string().trim().min(2, "এডমিনের নাম লিখুন"),
  email: z.string().trim().email("সঠিক ইমেইল ঠিকানা লিখুন"),
  password: z.string().min(6, "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
});

const DEFAULT_CLASSES = [
  { name: "প্লে / নূরানী", numericOrder: 1 },
  { name: "প্রথম শ্রেণি", numericOrder: 2 },
  { name: "দ্বিতীয় শ্রেণি", numericOrder: 3 },
  { name: "তৃতীয় শ্রেণি", numericOrder: 4 },
  { name: "চতুর্থ শ্রেণি", numericOrder: 5 },
  { name: "পঞ্চম শ্রেণি", numericOrder: 6 },
  { name: "ষষ্ঠ শ্রেণি", numericOrder: 7 },
  { name: "সপ্তম শ্রেণি", numericOrder: 8 },
  { name: "অষ্টম শ্রেণি", numericOrder: 9 },
  { name: "নবম শ্রেণি", numericOrder: 10 },
  { name: "দশম শ্রেণি", numericOrder: 11 },
  { name: "হিফজ বিভাগ", numericOrder: 12 },
];

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isDatabaseConfigured()) {
    return {
      error:
        "MongoDB এখনো সংযুক্ত হয়নি। .env.local ফাইলে MONGODB_URI সেট করে পুনরায় চেষ্টা করুন।",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়" };
  }

  try {
    await connectDB();
    const user = await User.findOne({
      email: parsed.data.email.toLowerCase(),
      isActive: true,
    }).lean();

    if (!user) {
      return { error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" };
    }

    const validPassword = await bcrypt.compare(
      parsed.data.password,
      user.passwordHash
    );
    if (!validPassword) {
      return { error: "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।" };
    }

    const institution = await Institution.findById(user.institutionId).lean();
    if (!institution || !institution.isActive) {
      return { error: "আপনার প্রতিষ্ঠানের অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয়।" };
    }

    await setSessionCookie({
      userId: user._id.toString(),
      institutionId: institution._id.toString(),
      institutionName: institution.nameBn,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    console.error("Login error:", err);
    return { error: "সার্ভারে সংযোগে সমস্যা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" };
  }

  redirect("/");
}

export async function setupInstitutionAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isDatabaseConfigured()) {
    return {
      error:
        "MongoDB এখনো সংযুক্ত হয়নি। .env.local ফাইলে MONGODB_URI সেট করে পুনরায় চেষ্টা করুন।",
    };
  }

  const parsed = setupSchema.safeParse({
    institutionName: formData.get("institutionName"),
    address: formData.get("address"),
    phone: formData.get("phone"),
    adminName: formData.get("adminName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "তথ্য সঠিক নয়" };
  }

  try {
    await connectDB();

    const existingUser = await User.findOne({
      email: parsed.data.email.toLowerCase(),
    }).lean();
    if (existingUser) {
      return { error: "এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে।" };
    }

    const slug = `inst-${Date.now().toString(36)}`;
    const institution = await Institution.create({
      slug,
      nameBn: parsed.data.institutionName,
      address: parsed.data.address,
      phone: parsed.data.phone,
      type: "MADRASA",
    });

    await AcademicSession.create({
      institutionId: institution._id,
      name: "২০২৬",
      isCurrent: true,
    });

    await ClassRoom.insertMany(
      DEFAULT_CLASSES.map((c) => ({
        institutionId: institution._id,
        name: c.name,
        numericOrder: c.numericOrder,
        sections: ["ক"],
      }))
    );

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await User.create({
      institutionId: institution._id,
      name: parsed.data.adminName,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone,
      passwordHash,
      role: "SUPER_ADMIN",
    });

    await setSessionCookie({
      userId: user._id.toString(),
      institutionId: institution._id.toString(),
      institutionName: institution.nameBn,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (err) {
    console.error("Institution setup error:", err);
    return { error: "প্রতিষ্ঠান নিবন্ধন করা যায়নি। পুনরায় চেষ্টা করুন।" };
  }

  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/login");
}

const changeEmailSchema = z.object({
  newEmail: z.string().trim().email("সঠিক নতুন ইমেইল ঠিকানা লিখুন"),
  currentPassword: z.string().min(1, "বর্তমান পাসওয়ার্ড লিখুন"),
});

export async function changeAccountEmailAction(payload: {
  newEmail: string;
  currentPassword: string;
}): Promise<{ success: boolean; message: string; newEmail?: string }> {
  const parsed = changeEmailSchema.safeParse(payload);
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
    const session = await getCurrentSession();
    if (!session) {
      return {
        success: false,
        message: "ইমেইল পরিবর্তন করতে অনুগ্রহ করে লগইন করুন।",
      };
    }

    await connectDB();
    const user = await User.findById(session.userId);
    if (!user) {
      return { success: false, message: "ব্যবহারকারী খুঁজে পাওয়া যায়নি।" };
    }

    const validPassword = await bcrypt.compare(
      parsed.data.currentPassword,
      user.passwordHash
    );
    if (!validPassword) {
      return { success: false, message: "বর্তমান পাসওয়ার্ড সঠিক নয়।" };
    }

    const normalizedEmail = parsed.data.newEmail.toLowerCase();
    if (normalizedEmail === user.email) {
      return {
        success: false,
        message: "নতুন ইমেইলটি বর্তমান ইমেইলের মতোই।",
      };
    }

    const duplicate = await User.findOne({
      institutionId: user.institutionId,
      email: normalizedEmail,
      _id: { $ne: user._id },
    }).lean();

    if (duplicate) {
      return {
        success: false,
        message: "এই ইমেইলটি ইতিমধ্যে অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে।",
      };
    }

    user.email = normalizedEmail;
    await user.save();

    await setSessionCookie({
      ...session,
      email: normalizedEmail,
    });

    revalidatePath("/settings");

    return {
      success: true,
      message: "লগইন ইমেইল সফলভাবে পরিবর্তন হয়েছে।",
      newEmail: normalizedEmail,
    };
  } catch (err) {
    console.error("Change email error:", err);
    return {
      success: false,
      message: "ইমেইল পরিবর্তন করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "বর্তমান পাসওয়ার্ড লিখুন"),
    newPassword: z
      .string()
      .min(6, "নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে"),
    confirmPassword: z.string().min(1, "নতুন পাসওয়ার্ড নিশ্চিত করুন"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "নতুন পাসওয়ার্ড ও নিশ্চিতকরণ পাসওয়ার্ড মিলছে না।",
    path: ["confirmPassword"],
  });

export async function changeAccountPasswordAction(payload: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ success: boolean; message: string }> {
  const parsed = changePasswordSchema.safeParse(payload);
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
    const session = await getCurrentSession();
    if (!session) {
      return {
        success: false,
        message: "পাসওয়ার্ড পরিবর্তন করতে অনুগ্রহ করে লগইন করুন।",
      };
    }

    await connectDB();
    const user = await User.findById(session.userId);
    if (!user) {
      return { success: false, message: "ব্যবহারকারী খুঁজে পাওয়া যায়নি।" };
    }

    const validPassword = await bcrypt.compare(
      parsed.data.currentPassword,
      user.passwordHash
    );
    if (!validPassword) {
      return { success: false, message: "বর্তমান পাসওয়ার্ড সঠিক নয়।" };
    }

    user.passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await user.save();

    return {
      success: true,
      message: "পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।",
    };
  } catch (err) {
    console.error("Change password error:", err);
    return {
      success: false,
      message: "পাসওয়ার্ড পরিবর্তন করা যায়নি। পুনরায় চেষ্টা করুন।",
    };
  }
}
