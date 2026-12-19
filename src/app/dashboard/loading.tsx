export default function DashboardLoading() {
  return (
    <div className="min-h-[80vh] bg-canvas">
      <div className="mx-auto max-w-5xl px-6 py-14">
        <div className="border-b border-slate-200 pb-6">
          <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-8 w-52 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="mt-8 space-y-5">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-6"
            >
              <div className="space-y-3">
                <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
                <div className="h-6 w-72 animate-pulse rounded bg-slate-200" />
                <div className="h-2 w-48 animate-pulse rounded-full bg-slate-100" />
              </div>
              <div className="h-10 w-24 animate-pulse rounded-md bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
