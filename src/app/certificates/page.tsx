import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { syncUserCertificates } from "@/lib/certificates";

interface CourseRow {
  id: number;
  slug: string;
  title: string;
  category?: string | null;
  lessons: { id: number; type: string }[] | null;
}

interface CertRow {
  id: number;
  certificate_code: string;
  course_id: number;
  student_name: string;
  course_title: string;
  instructor: string;
  issued_at: string;
}

export default async function CertificatesPage() {
  const supabase = await createClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) redirect("/");

  // Fetch courses + completed progress
  const [{ data: rawCourses }, { data: progressRows }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, slug, title, category, lessons(id, type)")
      .order("created_at", { ascending: false }),
    supabase
      .from("progress")
      .select("lesson_id")
      .eq("user_id", user.id)
      .eq("status", "completed")
  ]);

  const courses = (rawCourses as unknown as CourseRow[]) ?? [];
  const completedSet = new Set((progressRows ?? []).map((p) => p.lesson_id));

  // Automatically grant certificates for any 100%-completed courses (interactive lessons excluded)
  const fullyCompletedIds = courses
    .filter((c) => {
      const ids = (c.lessons ?? []).filter((l) => l.type !== "interactive").map((l) => l.id);
      return ids.length > 0 && ids.every((id) => completedSet.has(id));
    })
    .map((c) => c.id);

  if (fullyCompletedIds.length > 0) {
    await syncUserCertificates(user.id, fullyCompletedIds);
  }

  const { data: certRows } = await supabase
    .from("certificates")
    .select("*")
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });

  const certificates = (certRows as CertRow[]) ?? [];
  const earnedCourseIds = new Set(certificates.map((c) => c.course_id));
  const inProgressCourses = courses.filter((c) => !earnedCourseIds.has(c.id));

  return (
    <div className="min-h-[80vh] bg-canvas py-14">
      <div className="mx-auto max-w-5xl space-y-10 px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-cobalt">Credentials</p>
            <h1 className="phi-h2 mt-2 font-semibold text-ink">Your Certificates</h1>
            <p className="mt-2 text-sm text-muted">
              Certificates are automatically granted as downloadable PDFs the moment you complete
              100% of a cohort&apos;s modules.
            </p>
          </div>
          <Link
            href="/verify"
            className="rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-slate-surface"
          >
            Verify a Certificate →
          </Link>
        </div>

        {/* Earned Certificates */}
        {certificates.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-ink">No certificates earned yet.</p>
            <p className="mt-1.5 text-xs text-muted">
              Complete every module in an active cohort to unlock your verified PDF certificate
              automatically.
            </p>
            <Link
              href="/dashboard"
              className="mt-5 inline-block rounded-md bg-cobalt px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-cobalt-hover"
            >
              Go to My Learning →
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
              >
                {/* Formal Gold-Accented Certificate Header */}
                <div className="border-b border-warp-gold/40 bg-void px-6 py-5 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-warp-gold">
                      HSTU Research Society
                    </span>
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300">
                      VERIFIED
                    </span>
                  </div>
                  <h2 className="mt-2 font-serif text-2xl font-normal text-white">
                    {cert.course_title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">Awarded to {cert.student_name}</p>
                </div>

                {/* Metadata & PDF Actions */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted">Certificate ID</span>
                      <span className="font-mono font-semibold text-ink">
                        {cert.certificate_code}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Issued</span>
                      <span className="text-ink">
                        {new Date(cert.issued_at).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric"
                        })}
                      </span>
                    </div>
                    {cert.instructor && (
                      <div className="flex justify-between">
                        <span className="text-muted">Lead Mentor</span>
                        <span className="text-ink">{cert.instructor}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center gap-2.5 border-t border-slate-100 pt-4">
                    <a
                      href={`/api/certificates/${encodeURIComponent(cert.certificate_code)}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 rounded-md bg-cobalt px-4 py-2 text-center text-xs font-semibold text-white transition hover:bg-cobalt-hover"
                    >
                      Download PDF
                    </a>
                    <Link
                      href={`/verify?code=${encodeURIComponent(cert.certificate_code)}`}
                      className="rounded-md border border-slate-200 px-3.5 py-2 text-xs font-medium text-ink transition hover:bg-slate-surface"
                    >
                      Verify Link
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* In-Progress Cohorts toward Next Certificate */}
        {inProgressCourses.length > 0 && (
          <div className="space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              In Progress Toward Certification
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {inProgressCourses.map((course) => {
                const requiredLessons = (course.lessons ?? []).filter((l) => l.type !== "interactive");
                const total = requiredLessons.length;
                const done = requiredLessons.filter((l) => completedSet.has(l.id)).length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                const remaining = Math.max(0, total - done);

                return (
                  <Link
                    key={course.id}
                    href={`/courses/${course.slug}`}
                    className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-cobalt/40"
                  >
                    <p className="text-sm font-semibold text-ink">{course.title}</p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-surface">
                        <div className="h-full bg-cobalt" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="font-mono text-xs text-muted">{pct}%</span>
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      {total === 0
                        ? "No modules published yet"
                        : `${remaining} ${remaining === 1 ? "module" : "modules"} remaining to unlock certificate`}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
