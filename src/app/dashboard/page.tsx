import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";
import { DashboardCatalog } from "@/components/DashboardCatalog";
import { getPublishedCatalog } from "@/lib/courses-catalog";

interface AssignedMentorRow {
  id: number;
  note: string | null;
  assigned_at: string;
  mentors: {
    id: number;
    name: string;
    title: string | null;
    email: string | null;
    bio: string | null;
    contact_url: string | null;
    avatar_url: string | null;
  } | null;
}

interface AssignedProjectRow {
  id: number;
  title: string;
  description: string | null;
  status: "assigned" | "in_progress" | "under_review" | "completed";
  due_date: string | null;
  resource_url: string | null;
  assigned_at: string;
  mentors: {
    name: string;
  } | null;
}

const STATUS_BADGE: Record<
  AssignedProjectRow["status"],
  { label: string; className: string }
> = {
  assigned: {
    label: "Assigned",
    className: "border-[#CFCDBB] bg-[#F2F1EA] text-[#141614]"
  },
  in_progress: {
    label: "In Progress",
    className: "border-blue-200 bg-blue-50 text-blue-800"
  },
  under_review: {
    label: "Under Review",
    className: "border-amber-200 bg-amber-50 text-amber-900"
  },
  completed: {
    label: "Completed",
    className: "border-[#156936]/30 bg-[#E5F0E8] text-[#0F4F28]"
  }
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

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

  // Parallel Supabase queries (catalog + assigned mentors + assigned projects)
  const [catalogItems, { data: mentorRows }, { data: projectRows }] = await Promise.all([
    getPublishedCatalog(supabase, user.id),
    supabase
      .from("student_mentors")
      .select("id, note, assigned_at, mentors(id, name, title, email, bio, contact_url, avatar_url)")
      .eq("student_id", user.id)
      .order("assigned_at", { ascending: false }),
    supabase
      .from("student_projects")
      .select("id, title, description, status, due_date, resource_url, assigned_at, mentors(name)")
      .eq("student_id", user.id)
      .order("assigned_at", { ascending: false })
  ]);

  const myMentors = ((mentorRows as unknown as AssignedMentorRow[]) ?? []).filter(
    (row) => row.mentors !== null
  );
  const myProjects = (projectRows as unknown as AssignedProjectRow[]) ?? [];

  return (
    <div className="editorial-hero-canvas min-h-[82vh] bg-[#F2F1EA]">
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
        {catalogItems.length === 0 ? (
          <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-8 text-sm text-[#5A5E58]">
            No published courses are available yet (
            <span className="font-mono text-xs text-[#141614]">{user.email}</span>). Check back soon
            or contact your HSTU Research Society coordinator.
          </div>
        ) : (
          <DashboardCatalog courses={catalogItems} initialQuery={initialQuery} />
        )}

        {/* MY MENTORS SECTION */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#141614] sm:text-xl">
              My Mentors
            </h2>
            <span className="rounded-full bg-[#E5F0E8] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#156936]">
              {myMentors.length}
            </span>
            <div className="h-px flex-1 bg-[#DCDAD0]" />
          </div>

          {myMentors.length === 0 ? (
            <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] px-6 py-7 text-sm text-[#5A5E58]">
              No mentor has been assigned to your account yet. When an HSTURS coordinator assigns a
              research mentor, their details will appear here.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myMentors.map((row) => {
                const m = row.mentors!;
                return (
                  <article
                    key={row.id}
                    className="flex flex-col rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5 shadow-[0_12px_30px_-22px_rgba(20,22,20,0.22)]"
                  >
                    <div className="flex items-center gap-3.5">
                      {m.avatar_url ? (
                        <img
                          src={m.avatar_url}
                          alt={m.name}
                          className="h-12 w-12 shrink-0 rounded-full border border-[#DCDAD0] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#156936] font-mono text-sm font-semibold text-white">
                          {getInitials(m.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-bold text-[#141614]">{m.name}</h3>
                        {m.title && (
                          <p className="truncate text-xs font-medium text-[#156936]">{m.title}</p>
                        )}
                      </div>
                    </div>

                    {m.bio && (
                      <p className="mt-3 text-sm leading-relaxed text-[#5A5E58]">{m.bio}</p>
                    )}

                    {row.note && (
                      <div className="mt-3 rounded-xl border border-[#E5E3D9] bg-[#F2F1EA]/70 px-3 py-2 text-xs text-[#141614]">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#5A5E58]">
                          Note:{" "}
                        </span>
                        {row.note}
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                      {m.email && (
                        <a
                          href={`mailto:${m.email}`}
                          className="rounded-full border border-[#CFCDBB] bg-white px-3.5 py-1.5 font-mono text-[11px] font-medium text-[#141614] transition hover:border-[#156936] hover:text-[#156936]"
                        >
                          {m.email}
                        </a>
                      )}
                      {m.contact_url && (
                        <a
                          href={m.contact_url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full bg-[#141614] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#F7F7F2] transition hover:bg-[#156936]"
                        >
                          Connect →
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* MY PROJECTS SECTION */}
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#141614] sm:text-xl">
              My Projects
            </h2>
            <span className="rounded-full bg-[#E5F0E8] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#156936]">
              {myProjects.length}
            </span>
            <div className="h-px flex-1 bg-[#DCDAD0]" />
          </div>

          {myProjects.length === 0 ? (
            <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] px-6 py-7 text-sm text-[#5A5E58]">
              No research projects have been assigned to you yet. Assigned projects, milestones, and
              briefs will appear here.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myProjects.map((project) => {
                const badge = STATUS_BADGE[project.status] ?? STATUS_BADGE.assigned;
                return (
                  <article
                    key={project.id}
                    className="flex flex-col rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5 shadow-[0_12px_30px_-22px_rgba(20,22,20,0.22)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold leading-snug text-[#141614]">
                        {project.title}
                      </h3>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {project.description && (
                      <p className="mt-2.5 text-sm leading-relaxed text-[#5A5E58]">
                        {project.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#666A63]">
                      {project.mentors?.name && <span>Mentor: {project.mentors.name}</span>}
                      {project.due_date && <span>Due: {formatDate(project.due_date)}</span>}
                    </div>

                    {project.resource_url && (
                      <div className="mt-auto pt-4">
                        <a
                          href={project.resource_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center rounded-full bg-[#141614] px-4 py-2 text-xs font-semibold text-[#F7F7F2] transition hover:bg-[#156936]"
                        >
                          Open Project Brief →
                        </a>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
