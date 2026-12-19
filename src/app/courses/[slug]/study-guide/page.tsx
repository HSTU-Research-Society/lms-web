import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StudyGuideClient, type StudyGuideEntry } from "@/components/StudyGuideClient";

export default async function CourseStudyGuidePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();

  if (!session?.user) {
    redirect("/dashboard");
  }

  const [{ data: course }, { data: notesRows }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, slug, title, instructor, lessons(id, section_title, title, order_index)")
      .eq("slug", slug)
      .single(),
    supabase
      .from("student_notes")
      .select("lesson_id, content, updated_at")
      .eq("user_id", session.user.id)
  ]);

  if (!course) notFound();

  const noteByLesson = new Map(
    (notesRows ?? [])
      .filter((n) => (n.content ?? "").trim().length > 0)
      .map((n) => [n.lesson_id, n])
  );

  const lessons = (
    (course.lessons as unknown as {
      id: number;
      section_title: string;
      title: string;
      order_index: number;
    }[]) ?? []
  )
    .slice()
    .sort((a, b) => a.order_index - b.order_index);

  const entries: StudyGuideEntry[] = [];
  for (const l of lessons) {
    const note = noteByLesson.get(l.id);
    if (note) {
      entries.push({
        lessonId: l.id,
        sectionTitle: l.section_title,
        lessonTitle: l.title,
        orderIndex: l.order_index,
        content: note.content,
        updatedAt: note.updated_at
      });
    }
  }

  return (
    <StudyGuideClient
      courseSlug={course.slug}
      courseTitle={course.title}
      courseInstructor={course.instructor ?? ""}
      entries={entries}
    />
  );
}
