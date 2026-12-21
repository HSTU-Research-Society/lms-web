import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";
import { DashboardCatalog } from "@/components/DashboardCatalog";
import { getPublishedCatalog } from "@/lib/courses-catalog";

export default async function CoursesPage({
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
            Course Catalog
          </p>
          <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-[#141614]">
            Sign in to view published courses
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5A5E58]">
            Sign in with your Google account to browse all published HSTU Research Society courses.
          </p>
          <div className="mt-7">
            <EnterAcademyButton
              label="Sign in with Google →"
              location="courses_gate"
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
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#DCDAD0] pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#156936]">
              HSTURS Learning Academy
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.025em] text-[#141614] sm:text-3xl">
              Published{" "}
              <span className="font-serif font-normal italic text-[#156936]">Courses</span>
            </h1>
          </div>
          <span className="font-mono text-xs text-[#5A5E58]">
            {catalogItems.length} {catalogItems.length === 1 ? "course" : "courses"} available
          </span>
        </div>

        {catalogItems.length === 0 ? (
          <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-8 text-sm text-[#5A5E58]">
            No published courses are available yet.
          </div>
        ) : (
          <DashboardCatalog courses={catalogItems} initialQuery={initialQuery} />
        )}
      </div>
    </div>
  );
}
