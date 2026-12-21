"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

export interface DashboardCourseItem {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  image_url: string | null;
  instructor: string | null;
  duration: string | null;
  level: string | null;
  category: string | null;
  totalLessons: number;
  completedLessons: number;
  pct: number;
  nextLessonId: number | null;
  prerequisiteTitle?: string | null;
  isEnrolled: boolean;
  isCompleted: boolean;
}

export function DashboardCatalog({
  courses,
  initialQuery = ""
}: {
  courses: DashboardCourseItem[];
  initialQuery?: string;
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [scope, setScope] = useState<"all" | "enrolled">("all");
  const [localQuery, setLocalQuery] = useState<string>(initialQuery);

  useEffect(() => {
    setLocalQuery(initialQuery);
  }, [initialQuery]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => {
      if (c.category && c.category.trim()) set.add(c.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const inProgressCourses = useMemo(
    () =>
      courses
        .filter((c) => c.isEnrolled && !c.isCompleted && !c.prerequisiteTitle && c.completedLessons > 0)
        .slice(0, 2),
    [courses]
  );

  const enrolledCount = useMemo(() => courses.filter((c) => c.isEnrolled).length, [courses]);

  const filtered = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    return courses.filter((c) => {
      if (scope === "enrolled" && !c.isEnrolled) return false;
      if (selectedCategory !== "all" && (c.category ?? "").trim() !== selectedCategory) return false;
      if (q) {
        const hay = [c.title, c.description, c.category, c.instructor, c.level]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [courses, scope, selectedCategory, localQuery]);

  return (
    <div className="mt-8 space-y-8">
      {/* Coursera-Style "Continue Learning" Resume Strip */}
      {inProgressCourses.length > 0 && !localQuery.trim() && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5A5E58]">
              Continue Learning
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {inProgressCourses.map((course) => (
              <div
                key={course.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-4 shadow-xs transition hover:border-[#156936]/50 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E2E0D6] bg-[#141614]">
                    {course.image_url ? (
                      <img
                        src={course.image_url}
                        alt={course.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#141614] to-[#156936] font-mono text-[10px] text-white/85">
                        HSTURS
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    {course.category && (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#156936]">
                        {course.category}
                      </span>
                    )}
                    <h3 className="truncate text-base font-bold text-[#141614]">{course.title}</h3>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E5E3D9]">
                        <div
                          className="h-full rounded-full bg-[#156936]"
                          style={{ width: `${course.pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#156936]">
                        {course.pct}%
                      </span>
                    </div>
                  </div>
                </div>
                <Link
                  href={
                    course.nextLessonId
                      ? `/courses/${course.slug}/${course.nextLessonId}`
                      : `/courses/${course.slug}`
                  }
                  className="shrink-0 rounded-full bg-[#141614] px-5 py-2.5 text-center text-xs font-semibold text-[#F7F7F2] transition hover:bg-[#156936]"
                >
                  Resume →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filter Bar: Scope Tabs + Category Track Pills + Active Search Badge */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCDAD0] pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScope("all")}
              className={
                scope === "all"
                  ? "rounded-full bg-[#141614] px-4 py-1.5 text-xs font-semibold text-[#F7F7F2] transition"
                  : "rounded-full border border-[#D4D2C7] bg-[#FCFBF7] px-4 py-1.5 text-xs font-medium text-[#5A5E58] transition hover:border-[#141614] hover:text-[#141614]"
              }
            >
              All Published ({courses.length})
            </button>
            <button
              type="button"
              onClick={() => setScope("enrolled")}
              className={
                scope === "enrolled"
                  ? "rounded-full bg-[#156936] px-4 py-1.5 text-xs font-semibold text-white transition"
                  : "rounded-full border border-[#D4D2C7] bg-[#FCFBF7] px-4 py-1.5 text-xs font-medium text-[#5A5E58] transition hover:border-[#156936] hover:text-[#156936]"
              }
            >
              My Enrolled ({enrolledCount})
            </button>
          </div>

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
              const count = courses.filter((c) => (c.category ?? "").trim() === cat).length;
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
      </div>

      {/* Coursera-Style Published Courses Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-10 text-center text-sm text-[#5A5E58]">
          No courses match your current filter.{" "}
          <button
            type="button"
            onClick={() => {
              setScope("all");
              setSelectedCategory("all");
              setLocalQuery("");
            }}
            className="font-semibold text-[#156936] underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course, idx) => (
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
                {(course.category || course.level) && (
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {course.category && (
                      <span className="rounded-md bg-[#141614]/85 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white backdrop-blur-xs">
                        {course.category}
                      </span>
                    )}
                    {course.level && (
                      <span className="rounded-md bg-[#FCFBF7]/95 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#141614]">
                        {course.level}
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
                  {course.instructor && (course.duration || course.totalLessons > 0) && <span>·</span>}
                  {course.duration && <span>{course.duration}</span>}
                  {course.duration && course.totalLessons > 0 && <span>·</span>}
                  {course.totalLessons > 0 && (
                    <span>
                      {course.totalLessons} {course.totalLessons === 1 ? "Lesson" : "Lessons"}
                    </span>
                  )}
                </div>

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
          ))}
        </div>
      )}
    </div>
  );
}
