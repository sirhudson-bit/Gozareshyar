"use client";

import { useWorkspace } from "@/components/app/workspace-provider";
import { ReportWizard } from "@/components/app/report-wizard";

/** پل کوچک تا ویزارد به context دسترسی داشته باشد. */
export function WizardBridge() {
  const workspace = useWorkspace();
  return <ReportWizard workspace={workspace} />;
}
