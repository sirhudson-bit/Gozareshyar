import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { emptyWorkspace, sanitizeWorkspace } from "@/lib/workspace";
import { WorkspaceClient } from "@/components/app/workspace-client";

export const dynamic = "force-dynamic";

export const metadata = { title: "میز کار" };

async function WorkspaceLoader() {
  const user = await requireUser("/app");
  const record = await prisma.workspace.findUnique({ where: { userId: user.id } });
  const initial = record ? sanitizeWorkspace(record.data) : emptyWorkspace();
  return <WorkspaceClient initial={initial} />;
}

export default function AppPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--line)] border-t-[var(--brand)]" />
            <p className="mt-3 text-[12.5px] text-[var(--ink-3)]">در حال آماده‌سازی میز کار…</p>
          </div>
        </div>
      }
    >
      <WorkspaceLoader />
    </Suspense>
  );
}
