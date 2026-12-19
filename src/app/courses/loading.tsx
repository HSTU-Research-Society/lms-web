export default function CoursesLoading() {
  return (
    <div className="min-h-[80vh] bg-canvas">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-6 py-12 space-y-4">
          <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
          <div className="h-9 w-80 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-96 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
      <div className="mx-auto max-w-5xl space-y-5 px-6 py-10">
        <div className="h-48 animate-pulse rounded-lg border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
