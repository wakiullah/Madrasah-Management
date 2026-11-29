import { toBnDigits } from "@/lib/utils";
import { getDocumentsWorkspaceData } from "@/modules/documents/document.service";
import { DocumentsWorkspace } from "@/modules/documents/components/documents-workspace";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const data = await getDocumentsWorkspaceData();

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = String(now.getFullYear());

  return (
    <div className="mx-auto max-w-7xl print:m-0 print:max-w-none print:p-0">
      <DocumentsWorkspace
        data={data}
        initialDateBn={toBnDigits(`${dd}/${mm}/${yyyy}`)}
        initialYearBn={toBnDigits(yyyy)}
      />
    </div>
  );
}
