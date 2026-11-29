import { getActiveInstitution } from "@/modules/institution/institution.service";
import { getStudentsAndClasses } from "@/modules/students/student.service";
import { StudentDirectory } from "@/modules/students/components/student-directory";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const [{ students, classes }, institution] = await Promise.all([
    getStudentsAndClasses(),
    getActiveInstitution(),
  ]);

  return (
    <div className="mx-auto max-w-7xl">
      <StudentDirectory
        initialStudents={students}
        initialClasses={classes}
        institutionName={institution.nameBn}
        institutionAddress={institution.address}
        activeSession={institution.activeSession}
      />
    </div>
  );
}
