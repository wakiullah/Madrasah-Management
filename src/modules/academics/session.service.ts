import { connectDB, isDatabaseConfigured } from "@/lib/db";
import { getActiveInstitution } from "@/modules/institution/institution.service";
import { Student } from "@/modules/students/student.model";
import { AcademicSession } from "./session.model";

export interface AcademicSessionItem {
  id: string;
  name: string;
  isCurrent: boolean;
  studentCount: number;
}

export async function getAcademicSessionsSummary(): Promise<
  AcademicSessionItem[]
> {
  const institution = await getActiveInstitution();

  if (!isDatabaseConfigured()) {
    return [
      {
        id: institution.sessionId,
        name: institution.activeSession,
        isCurrent: true,
        studentCount: 0,
      },
    ];
  }

  try {
    await connectDB();
    const [sessions, counts] = await Promise.all([
      AcademicSession.find({ institutionId: institution.id })
        .sort({ isCurrent: -1, createdAt: -1 })
        .lean(),
      Student.aggregate<{ _id: unknown; count: number }>([
        {
          $match: {
            institutionId: new (await import("mongoose")).default.Types.ObjectId(
              institution.id
            ),
          },
        },
        { $group: { _id: "$sessionId", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const c of counts) {
      if (c._id) {
        countMap.set(String(c._id), c.count);
      }
    }

    return sessions.map((s) => ({
      id: s._id.toString(),
      name: s.name,
      isCurrent: Boolean(s.isCurrent),
      studentCount: countMap.get(s._id.toString()) ?? 0,
    }));
  } catch (err) {
    console.error("Failed to load academic sessions:", err);
    return [
      {
        id: institution.sessionId,
        name: institution.activeSession,
        isCurrent: true,
        studentCount: 0,
      },
    ];
  }
}
