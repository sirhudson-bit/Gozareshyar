import { describe, expect, it } from "vitest";
import { buildReport, reportToCsv, taskWarnings, type EngineCtx } from "@/lib/engine/report";
import { parseQuickText, extractMeta } from "@/lib/engine/parse";
import { sanitizeWorkspace, emptyWorkspace } from "@/lib/workspace";
import { normalizePersian, parseJalaliInput, jalaliISO, jalaliMonthLength } from "@/lib/fa";

function ctx(overrides: Partial<EngineCtx> = {}): EngineCtx {
  const base = emptyWorkspace();
  return {
    settings: { ...base.settings, author: "سارا محمدی", role: "کارشناس", team: "توسعه", defaultProject: "" },
    tasks: [],
    projects: [],
    rules: base.rules,
    ...overrides
  };
}

describe("quick paste parser", () => {
  it("extracts status, hours, percent and metadata from one line", () => {
    const meta = extractMeta("پیاده‌سازی صفحه‌ی ورود — انجام شد — ۳ ساعت — ۸۰٪ — پروژه: سامانه");
    expect(meta.title).toContain("پیاده‌سازی صفحه");
    expect(meta.status).toBe("done");
    expect(meta.hours).toBe(3);
    expect(meta.progress).toBe(80);
    expect(meta.project).toBe("سامانه");
  });

  it("reads a blocker and the next step", () => {
    const meta = extractMeta("اتصال به درگاه — مسدود — مانع: دسترسی به کلید تولید — گام بعدی: هماهنگی با زیرساخت");
    expect(meta.status).toBe("blocked");
    expect(meta.blocker).toContain("کلید تولید");
    expect(meta.nextStep).toContain("هماهنگی");
  });

  it("turns every line into a task and skips a header row", () => {
    const tasks = parseQuickText("عنوان\tوضعیت\tساعت\nرفع خطای گزارش\tانجام شد\t۲ ساعت\nتست پرداخت\tفردا\t");
    expect(tasks).toHaveLength(2);
    expect(tasks[0].status).toBe("done");
    expect(tasks[0].hours).toBe(2);
    expect(tasks[1].status).toBe("planned");
  });

  it("strips bullets and numbering", () => {
    const tasks = parseQuickText("- رفع خطای ورود — انجام شد\n۲. تست گزارش");
    expect(tasks[0].title).toBe("رفع خطای ورود");
    expect(tasks[1].title).toBe("تست گزارش");
  });

  it("applies the default project", () => {
    const tasks = parseQuickText("رفع خطا", "پروژه‌ی من");
    expect(tasks[0].project).toBe("پروژه‌ی من");
  });
});

describe("persian helpers", () => {
  it("normalizes Arabic letters and half-spaces", () => {
    expect(normalizePersian("برنامه نويسي")).toContain("برنامه‌نویسی");
    expect(normalizePersian("مي  روم")).toBe("می‌روم");
    expect(normalizePersian("ي")).toBe("ی");
  });

  it("round-trips Jalali dates", () => {
    const parsed = parseJalaliInput("۱۴۰۵/۰۲/۱۵");
    expect(parsed).toEqual({ jy: 1405, jm: 2, jd: 15 });
    expect(jalaliISO(parsed)).toBe("1405-02-15");
    expect(jalaliMonthLength(1405, 12)).toBeGreaterThanOrEqual(29);
  });
});

describe("report builder", () => {
  it("groups tasks into the four daily sections", () => {
    const tasks = parseQuickText(
      "پیاده‌سازی ورود — انجام شد — ۳ ساعت\nتوسعه داشبورد — ۶۰٪\nاتصال درگاه — مسدود — مانع: کلید تولید\nتست پرداخت — فردا"
    );
    const report = buildReport(ctx({ tasks }));
    expect(report.counts.done).toBe(1);
    expect(report.counts.doing).toBe(1);
    expect(report.counts.blocked).toBe(1);
    expect(report.counts.planned).toBe(1);
    const keys = report.sections.map((section) => section.key);
    expect(keys).toEqual(["done", "doing", "blocked", "tomorrow"]);
  });

  it("uses Persian digits and the hours unit", () => {
    const tasks = parseQuickText("رفع خطا — انجام شد — ۳ ساعت");
    const report = buildReport(ctx({ tasks }));
    expect(report.text).toContain("۳ ساعت");
    expect(report.text).not.toMatch(/[0-9]{1,2} ساعت/);
  });

  it("builds the six-part admin template", () => {
    const tasks = parseQuickText("توسعه داشبورد — در حال انجام — ۶۰٪\nاتصال درگاه — مسدود — مانع: کلید");
    const base = ctx({ tasks });
    const report = buildReport({ ...base, settings: { ...base.settings, template: "admin" } });
    const keys = report.sections.map((section) => section.key);
    expect(keys).toContain("activities");
    expect(keys).toContain("results");
    expect(keys).toContain("challenges");
    expect(keys).toContain("conclusion");
    expect(report.text).toContain("شرح فعالیت‌ها");
  });

  it("renders the brief template with four summary lines", () => {
    const tasks = parseQuickText("رفع خطا — انجام شد — ۲ ساعت");
    const base = ctx({ tasks });
    const report = buildReport({ ...base, settings: { ...base.settings, template: "brief" } });
    expect(report.text).toContain("انجام‌شده:");
    expect(report.text).toContain("در حال انجام:");
    expect(report.text).toContain("موانع:");
    expect(report.text).toContain("برنامه‌ی فردا:");
  });

  it("warns about a blocked task with no blocker and a done task with progress < 100", () => {
    const tasks = parseQuickText("تست دستی — انجام شد — ۴۰٪");
    const blockedTask = { ...tasks[0], id: "b1", title: "اتصال درگاه", status: "blocked" as const, blocker: "", nextStep: "" };
    const warnings = [...tasks, blockedTask].flatMap((task) => taskWarnings(ctx().rules, task));
    expect(warnings.join(" ")).toContain("درصد پیشرفت");
    expect(warnings.join(" ")).toContain("مانعش نوشته نشده");
  });

  it("exports CSV with a BOM and quoted cells", () => {
    const tasks = parseQuickText('رفع خطا — انجام شد\nتست "نقل قول"');
    const csv = reportToCsv(buildReport(ctx({ tasks })));
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"بخش"');
    expect(csv).toContain('""نقل قول""');
  });

  it("respects a disabled structural rule", () => {
    const base = ctx({ tasks: parseQuickText("رفع خطا — انجام شد — ۳ ساعت") });
    const rules = base.rules.map((rule) => (rule.key === "persianDigits" ? { ...rule, enabled: false } : rule));
    const report = buildReport({ ...base, rules });
    expect(report.text).toContain("3");
  });
});

describe("workspace sanitizer", () => {
  it("migrates the static app's localStorage payload", () => {
    const legacy = {
      app: "gozaresh-yar",
      version: 1,
      settings: { author: "سارا", template: "admin", theme: "light", aiKey: "sk-old" },
      tasks: [
        {
          title: "رفع خطای گزارش",
          status: "done",
          hours: "۲",
          checklist: [{ text: "تست", done: true }],
          futurePlans: [{ text: "بررسی", date: "1405-02-01" }]
        }
      ],
      projects: [{ name: "سامانه" }],
      rules: [],
      history: [{ title: "گزارش روزانه", text: "متن", tasks: [] }]
    };
    const clean = sanitizeWorkspace(legacy);
    expect(clean.settings.author).toBe("سارا");
    expect(clean.settings.template).toBe("admin");
    expect(clean.settings.theme).toBe("light");
    expect(clean.tasks[0].hours).toBe(2);
    expect(clean.tasks[0].checklist[0].id).toBeTruthy();
    expect(clean.projects[0].name).toBe("سامانه");
    expect(clean.rules.length).toBeGreaterThan(10);
    expect(clean.history).toHaveLength(1);
  });

  it("drops junk tasks instead of crashing", () => {
    const clean = sanitizeWorkspace({ tasks: [null, 42, { title: "x", status: "nope" }] });
    expect(clean.tasks).toHaveLength(3);
    expect(clean.tasks[2].status).toBe("doing");
  });
});
