import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";
import {
  ProjectsDirectory,
  type AssignedStudentProjectItem,
  type PublicProjectItem
} from "@/components/ProjectsDirectory";

export default async function ProjectsPage() {
  const supabase = await createClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) {
    return (
      <div className="editorial-hero-canvas min-h-[78vh] bg-[#F2F1EA] px-6 py-24">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-10 text-center shadow-sm">
          <img src="/hsturs-logo.svg" alt="HSTURS" className="mx-auto mb-4 h-16 w-auto object-contain" />
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#156936]">
            Research Projects
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#141614]">Sign in to view Projects</h1>
          <p className="mt-3 text-sm text-[#5A5E58]">
            Browse all recruiting and completed HSTU Research Society projects.
          </p>
          <div className="mt-6">
            <EnterAcademyButton
              label="Sign in with Google →"
              location="projects_gate"
              className="btn-editorial-primary inline-flex cursor-pointer items-center justify-center rounded-full px-7 py-3 text-sm font-semibold"
            />
          </div>
        </div>
      </div>
    );
  }

  const [{ data: publicRows }, { data: assignedRows }] = await Promise.all([
    supabase
      .from("projects")
      .select("id, title, summary, category, status, lead_name, team_size, apply_url, resource_url, start_date, end_date, mentors(name)")
      .order("created_at", { ascending: false }),
    supabase
      .from("student_projects")
      .select("id, title, description, status, due_date, resource_url, mentors(name)")
      .eq("student_id", user.id)
      .order("assigned_at", { ascending: false })
  ]);

  const projects: PublicProjectItem[] = (
    (publicRows as unknown as Array<
      Omit<PublicProjectItem, "mentor_name"> & { mentors: { name: string } | null }
    >) ?? []
  ).map((row) => ({
    id: row.id,
    title: row.title,
    summary: row.summary ?? "",
    category: row.category ?? "",
    status: row.status,
    lead_name: row.lead_name ?? "",
    team_size: row.team_size ?? "",
    apply_url: row.apply_url ?? "",
    resource_url: row.resource_url ?? "",
    start_date: row.start_date ?? null,
    end_date: row.end_date ?? null,
    mentor_name: row.mentors?.name ?? null
  }));

  const assignedProjects: AssignedStudentProjectItem[] = (
    (assignedRows as unknown as Array<
      Omit<AssignedStudentProjectItem, "mentor_name"> & { mentors: { name: string } | null }
    >) ?? []
  ).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? "",
    status: row.status,
    due_date: row.due_date ?? null,
    resource_url: row.resource_url ?? "",
    mentor_name: row.mentors?.name ?? null
  }));

  return (
    <div className="editorial-hero-canvas min-h-[82vh] bg-[#F2F1EA]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <ProjectsDirectory projects={projects} assignedProjects={assignedProjects} />
      </div>
    </div>
  );
}
