"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ListTodo, FileText, History, Settings, Loader2, CloudUpload, CloudOff, Check } from "lucide-react";
import { WorkspaceProvider, useWorkspace } from "@/components/app/workspace-provider";
import { TasksPanel } from "@/components/app/tasks-panel";
import { PreviewPanel } from "@/components/app/preview-panel";
import { HistoryPanel } from "@/components/app/history-panel";
import { RulesPanel } from "@/components/app/rules-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { datetimeFa, faDigits, todayJalali, jalaliLabel } from "@/lib/fa";
import type { WorkspaceData } from "@/lib/types";

type TabKey = "tasks" | "preview" | "history" | "rules";

export function WorkspaceClient({ initial }: { initial: WorkspaceData }) {
  return (
    <WorkspaceProvider initial={initial}>
      <WorkspaceShell />
    </WorkspaceProvider>
  );
}

function WorkspaceShell() {
  const router = useRouter();
  const params = useSearchParams();
  const urlTab = params.get("tab");
  const normalized: TabKey = (["tasks", "preview", "history", "rules"] as const).includes(urlTab as TabKey)
    ? (urlTab as TabKey)
    : "tasks";
  const [tab, setTab] = React.useState<TabKey>(normalized);
  const { data, saveState, lastSavedAt, saveNow, dirty } = useWorkspace();

  // لینک‌های سایدبار با ?tab=… می‌آیند؛ state باید با URL هم‌گام بماند
  React.useEffect(() => {
    setTab(normalized);
  }, [normalized]);

  const today = todayJalali();

  function onTabChange(value: string) {
    setTab(value as TabKey);
    router.replace(`/app?tab=${value}`, { scroll: false });
  }

  return (
    <div className="mx-auto max-w-[1180px] px-3 py-4 sm:px-5 sm:py-5">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="kicker">میز کار</p>
          <h1 className="display-2 mt-0.5">تسک‌ها را بریز؛ گزارش را من می‌سازم.</h1>
          <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
            امروز، {jalaliLabel(today, true, true)} · {faDigits(data.tasks.length)} تسک در فضای کاری
          </p>
        </div>

        <div className="flex items-center gap-2">
          <SaveIndicator state={saveState} lastSavedAt={lastSavedAt} dirty={dirty} />
          <Button variant="secondary" size="sm" onClick={() => void saveNow()} disabled={saveState === "saving"}>
            {saveState === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            ذخیره
          </Button>
        </div>
      </header>

      <Tabs value={tab} onValueChange={onTabChange} className="w-full">
        <TabsList className="mb-4 w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="tasks">
            <ListTodo className="h-3.5 w-3.5" />
            تسک‌ها
          </TabsTrigger>
          <TabsTrigger value="preview">
            <FileText className="h-3.5 w-3.5" />
            گزارش و خروجی
          </TabsTrigger>
          <TabsTrigger value="rules">
            <Settings className="h-3.5 w-3.5" />
            قوانین نگارش
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="h-3.5 w-3.5" />
            تاریخچه و تنظیمات
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tasks">
          <TasksPanel />
        </TabsContent>
        <TabsContent value="preview">
          <PreviewPanel />
        </TabsContent>
        <TabsContent value="rules">
          <RulesPanel />
        </TabsContent>
        <TabsContent value="history">
          <HistoryPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SaveIndicator({
  state,
  lastSavedAt,
  dirty
}: {
  state: "idle" | "saving" | "saved" | "error";
  lastSavedAt: Date | null;
  dirty: boolean;
}) {
  const config = {
    idle: { icon: CloudOff, label: "ذخیره‌ی خودکار", tone: "text-[var(--ink-4)]" },
    saving: { icon: CloudUpload, label: "در حال ذخیره…", tone: "text-[var(--brand)]" },
    saved: { icon: Check, label: "ذخیره شد", tone: "text-[var(--ok)]" },
    error: { icon: CloudOff, label: "ذخیره نشد", tone: "text-[var(--danger)]" }
  }[state];
  const Icon = config.icon;

  return (
    <div className={`hidden items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11.5px] font-semibold sm:inline-flex ${config.tone}`} role="status" aria-live="polite">
      {state === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
      <span>{config.label}</span>
      {lastSavedAt && !dirty ? (
        <span className="numeric text-[10.5px] font-normal text-[var(--ink-4)]">
          {datetimeFa(lastSavedAt).split("—")[1]?.trim()}
        </span>
      ) : null}
    </div>
  );
}
