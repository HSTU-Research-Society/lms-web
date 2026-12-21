import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";
import { DashboardCatalog } from "@/components/DashboardCatalog";
import { getPublishedCatalog } from "@/lib/courses-catalog";

export default async function DashboardPage({
  searchParams
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const initialQuery = (q ?? "").trim();

  const supabase = await createClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) {
    return (
      <div className="editorial-hero-canvas min-h-[78vh] bg-[#F2F1EA] px-6 py-24">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-10 text-center shadow-sm">
          <img
            src="/hsturs-logo.svg"
            alt="HSTURS"
            className="mx-auto mb-4 h-16 w-auto object-contain"
          />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#156936]">
            Invite-Only Portal
          </p>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#141614]">
            Sign in to explore the Academy
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5A5E58]">
            Use your Google account to browse all published HSTU Research Society courses and resume
            your enrolled cohorts.
          </p>
          <div className="mt-7">
            <EnterAcademyButton
              label="Sign in with Google →"
              location="dashboard_gate"
              className="btn-editorial-primary inline-flex cursor-pointer items-center justify-center rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
            />
          </div>
        </div>
      </div>
    );
  }

  const catalogItems = await getPublishedCatalog(supabase, user.id);

  return (
    <div className="editorial-hero-canvas min-h-[82vh] bg-[#F2F1EA]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        {catalogItems.length === 0 ? (
          <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-8 text-sm text-[#5A5E58]">
            No published courses are available yet (
            <span className="font-mono text-xs text-[#141614]">{user.email}</span>). Check back soon
            or contact your HSTU Research Society coordinator.
          </div>
        ) : (
          <DashboardCatalog courses={catalogItems} initialQuery={initialQuery} />
        )}
      </div>
    </div>
  );
}
