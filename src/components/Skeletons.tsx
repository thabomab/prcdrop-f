export function KpiStripSkeleton() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-white dark:bg-[#111113] divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB] dark:divide-[#27272A] overflow-hidden">
      {[0, 1, 2, 3].map((idx) => (
        <div
          key={idx}
          className={`p-4 space-y-2.5 ${idx % 2 === 1 ? 'border-l lg:border-l-0 border-[#E5E7EB] dark:border-[#27272A]' : ''}`}
        >
          <div className="h-3 w-20 rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
          <div className="h-7 w-24 rounded bg-[#E5E7EB]/80 dark:bg-[#27272A]/80 animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function TrackListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-white dark:bg-[#111113] divide-y divide-[#E5E7EB] dark:divide-[#27272A] overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5">
          <div className="w-11 h-11 rounded-lg bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="h-4 w-2/3 rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
            <div className="h-3 w-1/3 rounded bg-[#E5E7EB]/70 dark:bg-[#27272A]/70 animate-pulse" />
          </div>
          <div className="hidden md:block w-24 h-7 rounded bg-[#E5E7EB]/60 dark:bg-[#27272A]/60 animate-pulse" />
          <div className="space-y-1.5 text-right shrink-0 w-24">
            <div className="h-4 w-20 ml-auto rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
            <div className="h-3 w-12 ml-auto rounded bg-[#E5E7EB]/70 dark:bg-[#27272A]/70 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TrackGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-lg bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-full rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
              <div className="h-3 w-1/2 rounded bg-[#E5E7EB]/70 dark:bg-[#27272A]/70 animate-pulse" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div className="space-y-1.5">
              <div className="h-6 w-24 rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
              <div className="h-3 w-16 rounded bg-[#E5E7EB]/70 dark:bg-[#27272A]/70 animate-pulse" />
            </div>
            <div className="w-20 h-8 rounded bg-[#E5E7EB]/60 dark:bg-[#27272A]/60 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatusDashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E7EB] dark:border-[#27272A] rounded-xl bg-white dark:bg-[#111113] divide-y lg:divide-y-0 lg:divide-x divide-[#E5E7EB] dark:divide-[#27272A] overflow-hidden">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className="p-4 space-y-2">
            <div className="h-3 w-24 rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
            <div className="h-7 w-20 rounded bg-[#E5E7EB]/80 dark:bg-[#27272A]/80 animate-pulse" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[0, 1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="rounded-xl border border-[#E5E7EB] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 flex items-center justify-between"
          >
            <div className="space-y-2 flex-1">
              <div className="h-4 w-36 rounded bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
              <div className="h-3 w-56 rounded bg-[#E5E7EB]/70 dark:bg-[#27272A]/70 animate-pulse" />
            </div>
            <div className="h-6 w-20 rounded-md bg-[#E5E7EB] dark:bg-[#27272A] animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
