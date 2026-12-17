export function SkeletonBlock({ className = "h-4 w-full" }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-[#E9ECE6] ${className}`}
      aria-hidden="true"
    />
  );
}

export function SkeletonKpiGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-[#E4E7E2] bg-white p-5"
        >
          <SkeletonBlock className="h-3.5 w-24" />
          <SkeletonBlock className="mt-4 h-7 w-32" />
          <SkeletonBlock className="mt-3 h-3 w-40" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="rounded-xl border border-[#E4E7E2] bg-white p-5">
      <SkeletonBlock className="h-5 w-44" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: rows }).map((_, idx) => (
          <SkeletonBlock key={idx} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
