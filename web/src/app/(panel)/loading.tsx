import { Skeleton } from "@/components/ui/skeleton";

/** اسکلت لودینگ پنل: همان چیدمان صفحه تا پرش محتوا (CLS) نداشته باشیم. */
export default function PanelLoading() {
  return (
    <div className="mx-auto max-w-[1180px] px-3 py-5 sm:px-5" aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری…</span>

      <div className="mb-5 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-7 w-72 max-w-full" />
        <Skeleton className="h-3 w-56" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card p-4">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-2.5 h-7 w-12" />
            <Skeleton className="mt-2 h-2.5 w-24" />
          </div>
        ))}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-4">
          <Skeleton className="h-4 w-28" />
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-14 rounded-xl" />
            ))}
          </div>
          <Skeleton className="mt-3 h-40 rounded-xl" />
        </div>
        <div className="space-y-3">
          <div className="card p-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-3 w-full" />
            <Skeleton className="mt-1.5 h-3 w-3/4" />
          </div>
          <div className="card space-y-2 p-4">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-9 rounded-lg" />
            <Skeleton className="h-9 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}
