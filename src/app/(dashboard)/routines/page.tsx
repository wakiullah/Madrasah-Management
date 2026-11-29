import { getRoutinesWorkspaceData } from "@/modules/routines/routine.service";
import { RoutinesWorkspace } from "@/modules/routines/components/routines-workspace";

export const dynamic = "force-dynamic";

export default async function RoutinesPage() {
  const data = await getRoutinesWorkspaceData();

  return (
    <div className="mx-auto max-w-7xl print:m-0 print:max-w-none print:p-0">
      <RoutinesWorkspace data={data} />
    </div>
  );
}
