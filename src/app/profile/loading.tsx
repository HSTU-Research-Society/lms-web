export default function ProfileLoading() {
  return (
    <div className="min-h-[80vh] bg-canvas">
      <div className="mx-auto max-w-4xl px-6 py-14">
        <div className="mb-8 flex items-center justify-between rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 animate-pulse rounded-full bg-slate-200" />
            <div className="space-y-2">
              <div className="h-5 w-36 animate-pulse rounded bg-slate-200" />
              <div className="h-3.5 w-48 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
          <div className="flex gap-8">
            <div className="h-10 w-16 animate-pulse rounded bg-slate-100" />
            <div className="h-10 w-16 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
        <div className="h-56 animate-pulse rounded-lg border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
