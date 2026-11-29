import { getResultsWorkspaceData } from "@/modules/results/result.service";
import { ResultsWorkspace } from "@/modules/results/components/results-workspace";

export const dynamic = "force-dynamic";

export default async function ResultsPage() {
  const data = await getResultsWorkspaceData();

  return (
    <div className="mx-auto max-w-7xl">
      <ResultsWorkspace data={data} />
    </div>
  );
}
