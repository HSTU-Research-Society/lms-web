import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  // Local JWT cookie read (0ms); Postgres RLS verifies JWT on both parallel queries below.
  const {
    data: { session }
  } = await supabase.auth.getSession();
  const user = session?.user ?? null;

  if (!user) redirect("/");

  // Single parallel round-trip instead of 3 sequential requests
  const [{ data: profile }, { data: progress }] = await Promise.all([
    supabase.from("profiles").select("email, full_name, avatar_url").eq("id", user.id).single(),
    supabase
      .from("progress")
      .select(
        "id, status, score, max_score, started_at, completed_at, lessons(title, type, courses(title, slug))"
      )
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
  ]);

  const rows = progress ?? [];
  const completedCount = rows.filter((r) => r.status === "completed").length;
  const latestScored = rows.find((r) => r.score !== null);

  const initials = (profile?.full_name || user.email || "HR")
    .split(" ")
    .map((part: string) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-[80vh] bg-canvas">
      <div className="mx-auto max-w-4xl px-6 py-14">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-6 rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-4">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.full_name || "Profile"}
                className="h-12 w-12 rounded-full border border-slate-200"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-void font-mono text-sm font-semibold text-warp-gold">
                {initials}
              </div>
            )}
            <div>
              <h1 className="text-lg font-semibold text-ink">
                {profile?.full_name || "Research Scholar"}
              </h1>
              <p className="text-sm text-muted">{profile?.email || user.email}</p>
            </div>
          </div>

          <div className="flex gap-8 text-center">
            <div>
              <p className="font-mono text-xl font-semibold text-ink">{completedCount}</p>
              <p className="text-xs text-muted">Completed</p>
            </div>
            <div>
              <p className="font-mono text-xl font-semibold text-cobalt">
                {latestScored
                  ? `${latestScored.score}${latestScored.max_score ? `/${latestScored.max_score}` : ""}`
                  : "—"}
              </p>
              <p className="text-xs text-muted">Latest Quiz</p>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-ink">Progress &amp; Assessments</h2>
            <Link href="/dashboard" className="font-mono text-xs text-cobalt hover:underline">
              ← My Learning
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-surface text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const lesson = row.lessons as unknown as {
                    title: string;
                    type: string;
                    courses: { title: string; slug: string } | null;
                  } | null;
                  return (
                    <tr key={row.id}>
                      <td className="px-5 py-3.5 text-muted">
                        {lesson?.courses?.title ?? "—"}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-ink">
                        {lesson?.title ?? "—"}
                      </td>
                      <td
                        className={`px-5 py-3.5 text-xs font-semibold capitalize ${
                          row.status === "completed"
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        {row.status}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-ink">
                        {row.score !== null
                          ? `${row.score}${row.max_score ? ` / ${row.max_score}` : ""}`
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-muted">
                      No activity yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
