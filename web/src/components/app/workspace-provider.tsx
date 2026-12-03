"use client";

import * as React from "react";
import { toast } from "sonner";
import { saveWorkspace } from "@/app/actions/workspace";
import { sanitizeWorkspace } from "@/lib/workspace";
import type { WorkspaceData } from "@/lib/types";

export type SaveState = "idle" | "saving" | "saved" | "error";

export type WorkspaceContextValue = {
  data: WorkspaceData;
  setData: (updater: (draft: WorkspaceData) => WorkspaceData) => void;
  saveState: SaveState;
  lastSavedAt: Date | null;
  saveNow: () => Promise<boolean>;
  dirty: boolean;
};

const WorkspaceContext = React.createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  initial,
  children
}: {
  initial: WorkspaceData;
  children: React.ReactNode;
}) {
  const [data, setDataState] = React.useState<WorkspaceData>(initial);
  const [saveState, setSaveState] = React.useState<SaveState>("idle");
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null);
  const [dirty, setDirty] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = React.useRef(data);
  const saveFailedRef = React.useRef(false);

  latest.current = data;

  const setData = React.useCallback((updater: (draft: WorkspaceData) => WorkspaceData) => {
    setDataState((current) => {
      const next = updater(current);
      latest.current = next;
      return next;
    });
    setDirty(true);
    setSaveState("saving");
  }, []);

  const saveNow = React.useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    setSaveState("saving");
    const sanitized = sanitizeWorkspace(latest.current);
    const result = await saveWorkspace(sanitized);
    if (!result.ok) {
      setSaveState("error");
      if (!saveFailedRef.current) {
        saveFailedRef.current = true;
        toast.error(result.message || "ذخیره‌سازی انجام نشد.");
      }
      return false;
    }
    saveFailedRef.current = false;
    setSaveState("saved");
    setDirty(false);
    setLastSavedAt(new Date());
    return true;
  }, []);

  // ذخیره‌ی خودکار با تأخیر
  React.useEffect(() => {
    if (!dirty) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void saveNow();
    }, 900);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [data, dirty, saveNow]);

  // ذخیره در پنهان‌شدن صفحه / بستن
  React.useEffect(() => {
    const flush = () => {
      if (!dirty) return;
      const payload = JSON.stringify({ d: sanitizeWorkspace(latest.current) });
      navigator.sendBeacon?.("/api/workspace/beacon", new Blob([payload], { type: "application/json" }));
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [dirty]);

  // هشدار خروج با تغییر ذخیره‌نشده
  React.useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const value = React.useMemo(
    () => ({ data, setData, saveState, lastSavedAt, saveNow, dirty }),
    [data, setData, saveState, lastSavedAt, saveNow, dirty]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = React.useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return context;
}
