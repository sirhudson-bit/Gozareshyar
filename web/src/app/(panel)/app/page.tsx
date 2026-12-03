import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { emptyWorkspace, sanitizeWorkspace } from "@/lib/workspace";
import { WorkspaceClient } from "@/components/app/workspace-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "میز کار" };

export default async function AppPage() {
  const user = await requireUser("/app");
  const record = await prisma.workspace.findUnique({ where: { userId: user.id } });
  const initial = record ? sanitizeWorkspace(record.data) : emptyWorkspace();
  return <WorkspaceClient initial={initial} />;
}
