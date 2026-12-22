"use client";

import { useMemo, useState } from "react";

export interface PublicProjectItem {
  id: number;
  title: string;
  summary: string;
  category: string;
  status: "recruiting" | "in_progress" | "completed";
  lead_name: string;
  team_size: string;
  apply_url: string;
  resource_url: string;
  start_date: string | null;
  end_date: string | null;
  mentor_name: string | null;
}

export interface AssignedStudentProjectItem {
  id: number;
  title: string;
  description: string;
  status: "assigned" | "in_progress" | "under_review" | "completed";
  due_date: string | null;
  resource_url: string;
  mentor_name: string | null;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const PUBLIC_BADGE: Record<
  PublicProjectItem["status"],
  { label: string; className: string }
> = {
  recruiting: {
    label: "Recruiting",
    className: "border-[#156936]/30 bg-[#E5F0E8] text-[#0F4F28]"
  },
  in_progress: {
    label: "In Progress",
    className: "border-blue-200 bg-blue-50 text-blue-800"
  },
  completed: {
    label: "Completed",
    className: "border-zinc-300 bg-zinc-100 text-zinc-700"
  }
};

export function ProjectsDirectory({
  projects,
  assignedProjects
}: {
  projects: PublicProjectItem[];
  assignedProjects: AssignedStudentProjectItem[];
}) {
  const [filter, setFilter] = useState<"all" | "recruiting" | "in_progress" | "completed">("all");
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    return {
      all: projects.length,
      recruiting: projects.filter((p) => p.status === "recruiting").length,
      in_progress: projects.filter((p) => p.status === "in_progress").length,
      completed: projects.filter((p) => p.status === "completed").length
    };
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      if (q) {
        const hay = [p.title, p.summary, p.category, p.lead_name, p.mentor_name]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, filter, search]);

  return (
    <div className="space-y-10">
      {/* Header & Filter Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#156936]">
            HSTURS Research Projects
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#141614] sm:text-3xl">
            Projects Directory
          </h1>
          <p className="mt-1.5 text-sm text-[#5A5E58]">
            Explore open research projects currently recruiting members alongside completed society work.
          </p>
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects, topics, mentors..."
          className="w-full rounded-full border border-[#D4D2C7] bg-[#FCFBF7] px-4 py-2 text-xs text-[#141614] placeholder-[#7D817A] focus:border-[#156936] focus:outline-none sm:w-64"
        />
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", `All (${counts.all})`],
            ["recruiting", `Recruiting (${counts.recruiting})`],
            ["in_progress", `In Progress (${counts.in_progress})`],
            ["completed", `Completed (${counts.completed})`]
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={
              filter === key
                ? "rounded-full bg-[#156936] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-white transition"
                : "rounded-full border border-[#DCDAD0] bg-[#FCFBF7] px-3.5 py-1.5 font-mono text-[11px] text-[#5A5E58] transition hover:border-[#156936]/50 hover:text-[#141614]"
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* Public Recruiting & Completed Projects Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-8 text-center text-sm text-[#5A5E58]">
          No projects match this filter yet.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const badge = PUBLIC_BADGE[project.status];
            return (
              <article
                key={project.id}
                className="flex flex-col rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5 shadow-[0_12px_30px_-22px_rgba(20,22,20,0.24)] transition hover:border-[#156936]/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    {project.category && (
                      <span className="rounded-full bg-[#F2F1EA] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#5A5E58]">
                        {project.category}
                      </span>
                    )}
                  </div>
                </div>

                <h2 className="mt-3 text-lg font-bold leading-snug text-[#141614]">
                  {project.title}
                </h2>

                {project.summary && (
                  <p className="mt-2 text-sm leading-relaxed text-[#5A5E58]">{project.summary}</p>
                )}

                <div className="mt-4 space-y-1 font-mono text-[11px] text-[#666A63]">
                  {(project.mentor_name || project.lead_name) && (
                    <p>Lead / Mentor: {project.mentor_name || project.lead_name}</p>
                  )}
                  {project.team_size && <p>Team: {project.team_size}</p>}
                  {(project.start_date || project.end_date) && (
                    <p>
                      Timeline: {project.start_date ? formatDate(project.start_date) : "TBD"} –{" "}
                      {project.end_date ? formatDate(project.end_date) : "Ongoing"}
                    </p>
                  )}
                </div>

                {(project.apply_url || project.resource_url) && (
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                    {project.status === "recruiting" && project.apply_url && (
                      <a
                        href={project.apply_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-[#156936] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0F4F28]"
                      >
                        Apply to Join →
                      </a>
                    )}
                    {project.resource_url && (
                      <a
                        href={project.resource_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-[#141614] bg-white px-4 py-2 text-xs font-semibold text-[#141614] transition hover:bg-[#141614] hover:text-[#F7F7F2]"
                      >
                        {project.status === "completed" ? "View Output →" : "Project Brief →"}
                      </a>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Personal Assigned Projects Section */}
      {assignedProjects.length > 0 && (
        <section className="space-y-4 border-t border-[#DCDAD0] pt-8">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#141614]">
              Assigned to Me
            </h2>
            <span className="rounded-full bg-[#E5F0E8] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#156936]">
              {assignedProjects.length}
            </span>
            <div className="h-px flex-1 bg-[#DCDAD0]" />
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {assignedProjects.map((ap) => (
              <article
                key={ap.id}
                className="flex flex-col rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-bold text-[#141614]">{ap.title}</h3>
                  <span className="shrink-0 rounded-full border border-[#CFCDBB] bg-[#F2F1EA] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#141614]">
                    {ap.status.replace("_", " ")}
                  </span>
                </div>
                {ap.description && (
                  <p className="mt-2 text-sm text-[#5A5E58]">{ap.description}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px] text-[#666A63]">
                  {ap.mentor_name && <span>Mentor: {ap.mentor_name}</span>}
                  {ap.due_date && <span>Due: {formatDate(ap.due_date)}</span>}
                </div>
                {ap.resource_url && (
                  <div className="mt-auto pt-4">
                    <a
                      href={ap.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex rounded-full bg-[#141614] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#156936]"
                    >
                      Open Brief →
                    </a>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
