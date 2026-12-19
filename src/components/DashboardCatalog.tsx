"use client";

import { useMemo, useState } from "react";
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
}

export function DashboardCatalog({ courses }: { courses: DashboardCourseItem[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const categories = useMemo(() => {
    const set = new Set<string>();
    courses.forEach((c) => {
      if (c.category && c.category.trim()) set.add(c.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const filtered = useMemo(() => {
    if (selectedCategory === "all") return courses;
    return courses.filter((c) => (c.category ?? "").trim() === selectedCategory);
  }, [courses, selectedCategory]);

  return (
    <div className="mt-8 space-y-6">
      {/* Category Track Filter Pills (only shown when courses have categories) */}
      {categories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={
              selectedCategory === "all"
                ? "rounded-full bg-void px-4 py-1.5 font-mono text-xs font-medium text-white transition"
                : "rounded-full border border-slate-200 bg-white px-4 py-1.5 font-mono text-xs text-muted transition hover:border-cobalt/40 hover:text-ink"
            }
          >
            All Tracks ({courses.length})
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
                    ? "rounded-full bg-cobalt px-4 py-1.5 font-mono text-xs font-medium text-white transition"
                    : "rounded-full border border-slate-200 bg-white px-4 py-1.5 font-mono text-xs text-muted transition hover:border-cobalt/40 hover:text-ink"
                }
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Course Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course, idx) => (
          <article
            key={course.id}
            className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-cobalt/50 hover:shadow-sm"
          >
            <Link
              href={`/courses/${course.slug}`}
              className="relative block h-44 w-full overflow-hidden bg-void"
            >
              {course.image_url ? (
                <img
                  src={course.image_url}
                  alt={course.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div
                  className="flex h-full w-full items-end p-5"
                  style={{
                    background:
                      "linear-gradient(135deg, #070B14 0%, #101829 55%, #0056D2 140%)"
                  }}
                >
                  <span className="font-mono text-xs uppercase tracking-[0.2em] text-warp-gold/90">
                    COHORT {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
              )}

              {(course.category || course.level) && (
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  {course.category && (
                    <span className="rounded bg-void/85 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">
                      {course.category}
                    </span>
                  )}
                  {course.level && (
                    <span className="rounded bg-white/95 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink">
                      {course.level}
                    </span>
                  )}
                </div>
              )}
            </Link>

            <div className="flex flex-1 flex-col p-5">
              <Link
                href={`/courses/${course.slug}`}
                className="text-lg font-semibold leading-snug text-ink transition hover:text-cobalt"
              >
                {course.title}
              </Link>

              {course.description && (
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                  {course.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
                {course.instructor && <span>{course.instructor}</span>}
                {course.instructor && (course.duration || course.totalLessons > 0) && <span>·</span>}
                {course.duration && <span>{course.duration}</span>}
                {course.duration && <span>·</span>}
                <span>
                  {course.totalLessons} {course.totalLessons === 1 ? "Lesson" : "Lessons"}
                </span>
              </div>

              <div className="mt-auto pt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[11px] text-muted">
                    {course.completedLessons} / {course.totalLessons} completed
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-cobalt">
                    {course.pct}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-surface">
                  <div
                    className="h-full bg-cobalt transition-all"
                    style={{ width: `${course.pct}%` }}
                  />
                </div>

                {course.prerequisiteTitle && (
                  <p className="mt-3 rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                    🔒 Requires: {course.prerequisiteTitle}
                  </p>
                )}

                <div className="mt-4 flex items-center gap-2.5">
                  {course.prerequisiteTitle ? (
                    <Link
                      href={`/courses/${course.slug}`}
                      className="flex-1 rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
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
                      className="flex-1 rounded-md bg-cobalt px-4 py-2 text-center text-xs font-semibold text-white transition hover:bg-cobalt-hover"
                    >
                      {course.completedLessons > 0 ? "Resume" : "Start Cohort"}
                    </Link>
                  )}
                  <Link
                    href={`/courses/${course.slug}`}
                    className="rounded-md border border-slate-200 px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-slate-surface"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
