"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus, RotateCcw, Download, Upload, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, FieldHint, Input, Label, Select, Switch, Textarea } from "@/components/ui/field";
import { Dialog, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { useWorkspace } from "@/components/app/workspace-provider";
import { DEFAULT_RULES } from "@/lib/engine/defaults";
import { uid } from "@/lib/workspace";
import type { Rule } from "@/lib/types";

export function RulesPanel() {
  const { data, setData } = useWorkspace();
  const [editing, setEditing] = React.useState<Rule | null>(null);

  const structural = data.rules.filter((rule) => rule.type === "structural");
  const linguistic = data.rules.filter((rule) => rule.type === "linguistic");

  function toggle(key: string, enabled: boolean) {
    setData((draft) => ({
      ...draft,
      rules: draft.rules.map((rule) => (rule.key === key ? { ...rule, enabled } : rule))
    }));
  }

  function move(key: string, delta: number) {
    setData((draft) => {
      const index = draft.rules.findIndex((rule) => rule.key === key);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= draft.rules.length) return draft;
      const next = [...draft.rules];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...draft, rules: next };
    });
  }

  function resetRules() {
    setData((draft) => ({ ...draft, rules: JSON.parse(JSON.stringify(DEFAULT_RULES)) }));
    toast.success("قوانین پیش‌فرض بازگشت.");
  }

  function exportRules() {
    const blob = new Blob([JSON.stringify(data.rules, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "gozareshyar-rules.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2500);
  }

  function importRules(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]")) as Rule[];
        if (!Array.isArray(parsed) || !parsed.length) throw new Error("bad");
        setData((draft) => ({ ...draft, rules: parsed }));
        toast.success("قوانین بازیابی شد.");
      } catch {
        toast.error("فایل قوانین معتبر نبود.");
      }
    };
    reader.readAsText(file);
  }

  function addRule() {
    setEditing({
      id: uid("rule"),
      key: `custom-${uid("rule")}`,
      type: "structural",
      title: "",
      desc: "",
      enabled: true,
      custom: true,
      config: { find: "", replace: "" }
    });
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-1.5 text-[11.5px]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
          ساختاری: <b className="numeric">{structural.filter((rule) => rule.enabled).length}</b>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-1.5 text-[11.5px]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          زبانی: <b className="numeric">{linguistic.filter((rule) => rule.enabled).length}</b>
        </div>
        <div className="flex-1" />
        <Button variant="soft" size="sm" onClick={addRule}>
          <Plus className="h-3.5 w-3.5" />
          قانون جدید
        </Button>
        <Button variant="ghost" size="sm" onClick={resetRules}>
          <RotateCcw className="h-3.5 w-3.5" />
          پیش‌فرض
        </Button>
        <Button variant="ghost" size="sm" onClick={exportRules}>
          <Download className="h-3.5 w-3.5" />
          خروجی
        </Button>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--ink-2)] hover:bg-[var(--surface-2)]">
          <Upload className="h-3.5 w-3.5" />
          بازیابی
          <input
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) importRules(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>

      <div className="mb-4 flex items-start gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[12px]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]" />
        <div>
          <b>قوانین ساختاری همین‌جا و آفلاین اجرا می‌شوند.</b>{" "}
          <span className="text-[var(--ink-3)]">دستورهای زبانی فقط در بازنویسی هوشمند به کار می‌آیند و بدون فعال‌کردن آن، هیچ متنی به جایی فرستاده نمی‌شود.</span>
        </div>
      </div>

      <ul className="space-y-2">
        {data.rules.map((rule) => (
          <li key={rule.key} className="card p-3">
            <div className="flex items-start gap-2.5">
              <div className="flex flex-col items-center gap-1 pt-0.5">
                <Switch checked={rule.enabled} onCheckedChange={(value) => toggle(rule.key, value)} label={rule.title} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13px] font-bold">{rule.title}</span>
                  <Badge tone={rule.type === "structural" ? "brand" : "warn"}>
                    {rule.type === "structural" ? "ساختاری" : "زبانی"}
                  </Badge>
                  {rule.custom ? <Badge>سفارشی</Badge> : null}
                </div>
                <p className="mt-1 text-[12px] leading-6 text-[var(--ink-3)]">{rule.desc}</p>
                {typeof rule.config.find === "string" && rule.config.find ? (
                  <p className="mt-1 text-[11px] text-[var(--ink-4)]">
                    «{String(rule.config.find)}» ← «{String(rule.config.replace || "")}»
                  </p>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-0.5">
                <Button variant="ghost" size="icon-sm" onClick={() => move(rule.key, -1)} aria-label="بالا">
                  ↑
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => move(rule.key, 1)} aria-label="پایین">
                  ↓
                </Button>
                <Button variant="ghost" size="icon-sm" onClick={() => setEditing(rule)} aria-label="ویرایش">
                  <Sparkles className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <RuleEditor
        rule={editing}
        onClose={() => setEditing(null)}
        onSave={(rule) => {
          setData((draft) => {
            const exists = draft.rules.some((item) => item.key === rule.key);
            return {
              ...draft,
              rules: exists ? draft.rules.map((item) => (item.key === rule.key ? rule : item)) : [...draft.rules, rule]
            };
          });
          setEditing(null);
          toast.success("قانون ذخیره شد.");
        }}
      />
    </div>
  );
}

function RuleEditor({ rule, onClose, onSave }: { rule: Rule | null; onClose: () => void; onSave: (rule: Rule) => void }) {
  const [draft, setDraft] = React.useState<Rule | null>(rule);
  React.useEffect(() => setDraft(rule), [rule]);
  if (!draft) return null;

  const patch = (value: Partial<Rule>) => setDraft((current) => (current ? { ...current, ...value } : current));
  const isCustomStructural = draft.custom && draft.type === "structural";

  return (
    <Dialog open={Boolean(rule)} onOpenChange={(open) => (!open ? onClose() : undefined)}>
      <DialogContent size="md">
        <DialogHeader title={rule && rule.title ? "ویرایش قانون" : "قانون جدید"} description="قانون سفارشی ساختاری به‌صورت پیدا/جایگزین روی متن گزارش اجرا می‌شود." />
        <div className="space-y-3">
          <div>
            <Label htmlFor="rule-title">عنوان</Label>
            <Input id="rule-title" value={draft.title} onChange={(event) => patch({ title: event.target.value })} />
          </div>
          <div>
            <Label htmlFor="rule-desc">توضیح</Label>
            <Textarea id="rule-desc" value={draft.desc} onChange={(event) => patch({ desc: event.target.value })} className="min-h-[70px] text-[13px]" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="rule-type">نوع</Label>
              <Select
                id="rule-type"
                value={draft.type}
                onChange={(event) => patch({ type: event.target.value as Rule["type"] })}
              >
                <option value="structural">ساختاری (آفلاین)</option>
                <option value="linguistic">زبانی (فقط هوش مصنوعی)</option>
              </Select>
            </div>
            <div className="flex items-end gap-2 pb-1.5">
              <Switch checked={draft.enabled} onCheckedChange={(value) => patch({ enabled: value })} label="فعال" />
              <span className="text-[12.5px] text-[var(--ink-2)]">فعال باشد</span>
            </div>
          </div>

          {isCustomStructural ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="rule-find">پیدا</Label>
                <Input id="rule-find" value={String(draft.config.find || "")} onChange={(event) => patch({ config: { ...draft.config, find: event.target.value } })} />
              </div>
              <div>
                <Label htmlFor="rule-replace">جایگزین</Label>
                <Input id="rule-replace" value={String(draft.config.replace || "")} onChange={(event) => patch({ config: { ...draft.config, replace: event.target.value } })} />
              </div>
            </div>
          ) : null}

          {draft.type === "linguistic" ? (
            <div>
              <Label htmlFor="rule-instruction">دستور زبانی</Label>
              <Textarea
                id="rule-instruction"
                value={String(draft.config.instruction || "")}
                onChange={(event) => patch({ config: { ...draft.config, instruction: event.target.value } })}
                className="min-h-[80px] text-[13px]"
                placeholder="مثلاً: جمله‌ها رسمی و کوتاه باشند."
              />
              <FieldHint>فقط هنگام بازنویسی هوشمند به سرویس فرستاده می‌شود.</FieldHint>
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>انصراف</Button>
          <Button variant="primary" onClick={() => onSave(draft)} disabled={!draft.title.trim()}>ذخیره</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
