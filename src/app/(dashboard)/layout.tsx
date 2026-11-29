import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getCurrentSession } from "@/lib/auth";
import { getActiveInstitution } from "@/modules/institution/institution.service";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [institution, session] = await Promise.all([
    getActiveInstitution(),
    getCurrentSession(),
  ]);

  return (
    <DashboardShell
      institutionName={institution.nameBn}
      activeSession={institution.activeSession}
      isDbConnected={institution.isDbConnected}
      user={session ? { name: session.name, role: session.role } : null}
    >
      {children}
    </DashboardShell>
  );
}
