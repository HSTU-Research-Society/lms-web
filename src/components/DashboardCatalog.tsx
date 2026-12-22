"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SelfEnrollButton } from "@/components/SelfEnrollButton";

export interface DashboardCourseItem {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  image_url: string | null;
  instructor: string | null;
  duration: string | null;
  start_date?: string | null;
  end_date?: string | null;
  level: string | null;
  category: string | null;
  totalLessons: number;
  completedLessons: number;
  pct: number;
  nextLessonId: number | null;
  prerequisiteTitle?: string | null;
  isEnrolled: boolean;
  openEnrollment?: boolean;
  isCompleted: boolean;
}

function formatLabel(value: string | null | undefined): string {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return "";
  if (/^foundation(al)?$/i.test(trimmed)) return "Beginner";
  return trimmed;
}

function formatShortDate(iso: string): string {
  const parsed = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function getTimelineBadge(
  startDate?: string | null,
  endDate?: string | null
): { text: string; status: "upcoming" | "active" | "ended" } | null {
  if (!startDate && !endDate) return null;
  const today = new Date().toISOString().slice(0, 10);
  let status: "upcoming" | "active" | "ended" = "active";
  if (endDate && today > endDate) status = "ended";
  else if (startDate && today < startDate) status = "upcoming";

  let text = "";
  if (startDate && endDate) {
    text = `${formatShortDate(startDate)} – ${formatShortDate(endDate)}`;
  } else if (startDate) {
    text = `Starts ${formatShortDate(startDate)}`;
  } else if (endDate) {
    text = `Ends ${formatShortDate(endDate)}`;
  }
  return { text, status };
}

export function DashboardCatalog({
  courses,
  initialQuery = ""
}: {
  courses: DashboardCourseItem[];
  initialQuery?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [localQuery, setLocalQuery] = useState<string>(initialQuery);

  useEffect(() => {
    setLocalQuery(initialQuery);
  }, [initialQuery]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => {
      const cat = formatLabel(c.category);
      if (cat) set.add(cat);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const filtered = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    return courses.filter((c) => {
      const cat = formatLabel(c.category);
      if (selectedCategory !== "all" && cat !== selectedCategory) return false;
      if (q) {
        const hay = [c.title, c.description, cat, c.instructor, formatLabel(c.level)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [courses, selectedCategory, localQuery]);

  // Group filtered courses by category so every category starts with its heading
  const groupedSections = useMemo(() => {
    const map = new Map<string, DashboardCourseItem[]>();
    for (const course of filtered) {
      const groupName = formatLabel(course.category) || "General";
      const list = map.get(groupName);
      if (list) {
        list.push(course);
      } else {
        map.set(groupName, [course]);
      }
    }
    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "General") return 1;
      if (b === "General") return -1;
      return a.localeCompare(b);
    });
  }, [filtered]);

  return (
    <div className="space-y-8">
      {/* Category Track Pills + Active Search Badge */}
      {(categories.length > 0 || localQuery.trim().length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={
                  selectedCategory === "all"
                    ? "rounded-full bg-[#156936] px-3.5 py-1.5 font-mono text-[11px] font-medium text-white transition"
                    : "rounded-full border border-[#DCDAD0] bg-[#FCFBF7] px-3.5 py-1.5 font-mono text-[11px] text-[#5A5E58] transition hover:border-[#156936]/50 hover:text-[#141614]"
                }
              >
                All Tracks
              </button>
              {categories.map((cat) => {
                const count = courses.filter((c) => formatLabel(c.category) === cat).length;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={
                      active
                        ? "rounded-full bg-[#156936] px-3.5 py-1.5 font-mono text-[11px] font-medium text-white transition"
                        : "rounded-full border border-[#DCDAD0] bg-[#FCFBF7] px-3.5 py-1.5 font-mono text-[11px] text-[#5A5E58] transition hover:border-[#156936]/50 hover:text-[#141614]"
                    }
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {localQuery.trim() && (
            <div className="flex items-center gap-2 rounded-full border border-[#156936]/30 bg-[#E5F0E8] px-3.5 py-1 font-mono text-[11px] text-[#0F4F28]">
              <span>Search: &ldquo;{localQuery.trim()}&rdquo;</span>
              <button
                type="button"
                onClick={() => setLocalQuery("")}
                className="font-bold hover:text-[#141614]"
                aria-label="Clear filter"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      )}

      {/* Published Courses Grouped by Category */}
      {groupedSections.length === 0 ? (
        <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-10 text-center text-sm text-[#5A5E58]">
          No courses match your current filter.{" "}
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setLocalQuery("");
            }}
            className="font-semibold text-[#156936] underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedSections.map(([categoryName, items]) => (
            <section key={categoryName} className="space-y-4">
              {/* Category Header Always Shown Before Each Category Group */}
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[#141614] sm:text-xl">
                  {categoryName}
                </h2>
                <span className="rounded-full bg-[#E5F0E8] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#156936]">
                  {items.length}
                </span>
                <div className="h-px flex-1 bg-[#DCDAD0]" />
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((course, idx) => {
                  const displayCategory = formatLabel(course.category);
                  const displayLevel = formatLabel(course.level);
                  const timeline = getTimelineBadge(course.start_date, course.end_date);

                  return (
                    <article
                      key={course.id}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] shadow-[0_12px_30px_-22px_rgba(20,22,20,0.28)] transition duration-200 hover:-translate-y-0.5 hover:border-[#156936]/50 hover:shadow-[0_20px_42px_-22px_rgba(21,105,54,0.25)]"
                    >
                      <Link
                        href={`/courses/${course.slug}`}
                        className="relative block h-44 w-full overflow-hidden bg-[#141614]"
                      >
                        {course.image_url ? (
                          <img
                            src={course.image_url}
                            alt={course.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full items-end justify-between p-5"
                            style={{
                              background:
                                "linear-gradient(135deg, #141614 0%, #1B2920 55%, #156936 140%)"
                            }}
                          >
                            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#E5F0E8]/90">
                              COHORT {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="font-serif text-lg italic text-white/30">HSTURS</span>
                          </div>
                        )}

                        {/* Top-left Track & Level Badges */}
                        {(displayCategory || displayLevel) && (
                          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                            {displayCategory && (
                              <span className="rounded-md bg-[#141614]/85 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-xs">
                                {displayCategory}
                              </span>
                            )}
                            {displayLevel && displayLevel !== displayCategory && (
                              <span className="rounded-md bg-[#FCFBF7]/95 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#141614]">
                                {displayLevel}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Top-right Enrollment Status Pill */}
                        <div className="absolute right-3 top-3">
                          {course.isCompleted ? (
                            <span className="rounded-full bg-[#156936] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white shadow-xs">
                              Completed ✓
                            </span>
                          ) : course.isEnrolled ? (
                            <span className="rounded-full bg-[#E5F0E8] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0F4F28] shadow-xs">
                              Enrolled
                            </span>
                          ) : course.openEnrollment ? (
                            <span className="rounded-full bg-[#156936]/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-white shadow-xs">
                              Open
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#FCFBF7]/95 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5A5E58] shadow-xs">
                              Invite Only
                            </span>
                          )}
                        </div>
                      </Link>

                      <div className="flex flex-1 flex-col p-5">
                        <Link
                          href={`/courses/${course.slug}`}
                          className="text-lg font-bold leading-snug tracking-[-0.015em] text-[#141614] transition hover:text-[#156936]"
                        >
                          {course.title}
                        </Link>

                        {course.description && (
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#5A5E58]">
                            {course.description}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[#666A63]">
                          {course.instructor && <span>{course.instructor}</span>}
                          {course.instructor && (course.duration || course.totalLessons > 0) && (
                            <span>·</span>
                          )}
                          {course.duration && <span>{course.duration}</span>}
                          {course.duration && course.totalLessons > 0 && <span>·</span>}
                          {course.totalLessons > 0 && (
                            <span>
                              {course.totalLessons}{" "}
                              {course.totalLessons === 1 ? "Lesson" : "Lessons"}
                            </span>
                          )}
                        </div>

                        {timeline && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                            <span
                              className={`rounded-full px-2 py-0.5 font-semibold uppercase tracking-wider ${
                                timeline.status === "ended"
                                  ? "bg-zinc-200/80 text-zinc-700"
                                  : timeline.status === "upcoming"
                                    ? "bg-amber-100 text-amber-900"
                                    : "bg-[#E5F0E8] text-[#0F4F28]"
                              }`}
                            >
                              {timeline.status === "ended"
                                ? "Ended"
                                : timeline.status === "upcoming"
                                  ? "Upcoming"
                                  : "Active"}
                            </span>
                            <span className="text-[#5A5E58]">{timeline.text}</span>
                          </div>
                        )}

                        <div className="mt-auto pt-5">
                          {course.isEnrolled ? (
                            <>
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-mono text-[11px] text-[#5A5E58]">
                                  {course.completedLessons} / {course.totalLessons} completed
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-[#156936]">
                                  {course.pct}%
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E3D9]">
                                <div
                                  className="h-full rounded-full bg-[#156936] transition-all"
                                  style={{ width: `${course.pct}%` }}
                                />
                              </div>

                              {course.prerequisiteTitle && (
                                <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                                  🔒 Requires: {course.prerequisiteTitle}
                                </p>
                              )}

                              <div className="mt-4 flex items-center gap-2.5">
                                {course.prerequisiteTitle ? (
                                  <Link
                                    href={`/courses/${course.slug}`}
                                    className="flex-1 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                                  >
                                    View Prerequisite
                                  </Link>
                                ) : (
                                  <Link
                                    href={
                                      course.nextLessonId
                                        ? `/courses/${course.slug}/${course.nextLessonId}`
                                        : `/courses/${course.slug}`
                                    }
                                    className="flex-1 rounded-full bg-[#141614] px-4 py-2 text-center text-xs font-semibold text-[#F7F7F2] transition hover:bg-[#156936]"
                                  >
                                    {course.isCompleted
                                      ? "Review Course"
                                      : course.completedLessons > 0
                                        ? "Resume →"
                                        : "Start Course →"}
                                  </Link>
                                )}
                                <Link
                                  href={`/courses/${course.slug}`}
                                  className="rounded-full border border-[#CFCDBB] bg-white px-3.5 py-2 text-xs font-medium text-[#141614] transition hover:border-[#141614] hover:bg-[#F2F1EA]"
                                >
                                  Details
                                </Link>
                              </div>
                            </>
                          ) : course.openEnrollment ? (
                            <div className="border-t border-[#E5E3D9] pt-4">
                              <p className="mb-3 font-mono text-[10.5px] text-[#156936]">
                                Open enrollment — instant access for all LMS members.
                              </p>
                              <div className="flex items-center gap-2.5">
                                <SelfEnrollButton
                                  courseId={course.id}
                                  courseSlug={course.slug}
                                  redirectAfter
                                  className="flex-1 cursor-pointer rounded-full bg-[#156936] px-4 py-2 text-center text-xs font-semibold text-white transition hover:bg-[#0F4F28] disabled:opacity-50"
                                />
                                <Link
                                  href={`/courses/${course.slug}`}
                                  className="rounded-full border border-[#CFCDBB] bg-white px-3.5 py-2 text-xs font-medium text-[#141614] transition hover:border-[#141614] hover:bg-[#F2F1EA]"
                                >
                                  Details
                                </Link>
                              </div>
                            </div>
                          ) : (
                            <div className="border-t border-[#E5E3D9] pt-4">
                              <p className="mb-3 font-mono text-[10.5px] text-[#666A63]">
                                Enrollment managed via HSTURS cohort allowlist.
                              </p>
                              <div className="flex items-center gap-2.5">
                                <Link
                                  href={`/courses/${course.slug}`}
                                  className="flex-1 rounded-full border border-[#141614] bg-white px-4 py-2 text-center text-xs font-semibold text-[#141614] transition hover:bg-[#141614] hover:text-[#F7F7F2]"
                                >
                                  View Course
                                </Link>
                                <Link
                                  href="/support"
                                  className="rounded-full border border-[#CFCDBB] px-3.5 py-2 text-xs font-medium text-[#5A5E58] transition hover:border-[#156936] hover:text-[#156936]"
                                >
                                  Request Access
                                </Link>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
