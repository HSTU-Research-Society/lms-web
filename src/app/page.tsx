import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold text-zinc-900">Invite-Only Learning Portal</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Sign in with your invited Google account to access your courses.
        </p>
      </div>
    );
  }

  // RLS automatically restricts this query to courses the student is invited to.
  const { data: courses } = await supabase
    .from("courses")
    .select("id, slug, title, description")
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-zinc-900">Your Courses</h1>

      {!courses || courses.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-6 text-sm text-zinc-600">
          You aren&apos;t enrolled in any courses yet ({user.email}). Contact your instructor to
          get invited.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {courses.map((course) => (
            <Link
              key={course.id}
              href={`/courses/${course.slug}`}
              className="block rounded-lg border border-zinc-200 bg-white p-5 transition hover:border-zinc-400"
            >
              <h2 className="font-semibold text-zinc-900">{course.title}</h2>
              {course.description && (
                <p className="mt-1 line-clamp-2 text-sm text-zinc-600">{course.description}</p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
