export function CourseCardSkeleton() {
  return (
    <div
      className="course-card-skeleton flex flex-col rounded-2xl border border-border bg-surface overflow-hidden shadow-sm animate-pulse"
      aria-hidden="true"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-surface-subtle">
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <div className="h-6 w-20 rounded-md bg-surface-hover" />
        </div>
        <div className="absolute top-3 right-3">
          <div className="w-8 h-8 rounded-lg bg-surface-hover" />
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <div className="w-3.5 h-3.5 rounded-sm bg-surface-subtle shrink-0" />
            <div className="h-3.5 w-24 rounded bg-surface-subtle" />
          </div>
          <div className="h-5 w-4/5 rounded-md bg-surface-hover mt-0.5" />
        </div>

        <div className="rounded-xl bg-surface-subtle/80 p-3.5 border border-border/70 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="h-3.5 w-32 rounded bg-surface-hover" />
            <div className="h-3.5 w-8 rounded bg-surface-hover" />
          </div>
          <div className="h-4 w-3/4 rounded bg-surface-hover" />
          <div className="w-full h-1.5 bg-border/60 rounded-full overflow-hidden">
            <div className="h-full w-1/3 bg-surface-hover rounded-full" />
          </div>
        </div>

        <div className="w-full py-2.5 px-4 rounded-xl bg-surface-subtle border border-border flex items-center justify-center">
          <div className="h-4 sm:h-5 w-28 rounded bg-surface-hover" />
        </div>
      </div>
    </div>
  );
}
