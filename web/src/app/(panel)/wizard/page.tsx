import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { emptyWorkspace, sanitizeWorkspace } from "@/lib/workspace";
import { WorkspaceProvider } from "@/components/app/workspace-provider";
import { WizardBridge } from "@/components/app/wizard-bridge";

export const dynamic = "force-dynamic";
export const metadata = { title: "ویزارد گزارش" };

export default async function WizardPage() {
  const user = await requireUser("/wizard");
  const record = await prisma.workspace.findUnique({ where: { userId: user.id } });
  const initial = record ? sanitizeWorkspace(record.data) : emptyWorkspace();

  return (
    <WorkspaceProvider initial={initial}>
      <WizardBridge />
    </WorkspaceProvider>
  );
}
