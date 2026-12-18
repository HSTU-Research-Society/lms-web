import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("profiles")
    .select("email, full_name, avatar_url")
    .eq("id", user.id)
    .single();

  const { data: progress } = await supabase
    .from("progress")
    .select(
      "id, status, score, max_score, started_at, completed_at, lessons(title, type, courses(title, slug))"
    )
    .eq("user_id", user.id)
    .order("started_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 rounded-lg border border-zinc-200 bg-white p-5">
        {profile?.avatar_url && (
          <img
            src={profile.avatar_url}
            alt={profile.full_name || "Profile"}
            className="h-12 w-12 rounded-full"
          />
        )}
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">
            {profile?.full_name || "Learner"}
          </h1>
          <p className="text-sm text-zinc-600">{profile?.email || user.email}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-zinc-900">Your Progress & Marks</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase text-zinc-500">
            <tr>
              <th className="px-4 py-2">Course</th>
              <th className="px-4 py-2">Lesson</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Score</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {(progress ?? []).map((row) => {
              const lesson = row.lessons as unknown as {
                title: string;
                type: string;
                courses: { title: string } | null;
              } | null;
              return (
                <tr key={row.id}>
                  <td className="px-4 py-2.5 text-zinc-600">{lesson?.courses?.title ?? "—"}</td>
                  <td className="px-4 py-2.5 font-medium text-zinc-900">
                    {lesson?.title ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 capitalize text-zinc-700">{row.status}</td>
                  <td className="px-4 py-2.5 text-zinc-700">
                    {row.score !== null
                      ? `${row.score}${row.max_score ? ` / ${row.max_score}` : ""}`
                      : "—"}
                  </td>
                </tr>
              );
            })}
            {(!progress || progress.length === 0) && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                  No activity yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
