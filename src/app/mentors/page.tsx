import { createClient } from "@/lib/supabase/server";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";
import {
  MentorPanelClient,
  type AppointmentItem,
  type MentorInfoItem,
  type MentorTaskItem
} from "@/components/MentorPanelClient";

export default async function MentorsPage() {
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
            Mentor Panel
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#141614]">Sign in to access Mentors</h1>
          <p className="mt-3 text-sm text-[#5A5E58]">
            View mentor details, book appointments, and manage your assigned mentorship tasks.
          </p>
          <div className="mt-6">
            <EnterAcademyButton
              label="Sign in with Google →"
              location="mentors_gate"
              className="btn-editorial-primary inline-flex cursor-pointer items-center justify-center rounded-full px-7 py-3 text-sm font-semibold"
            />
          </div>
        </div>
      </div>
    );
  }

  const [
    { data: assignedMentorRows },
    { data: allMentorRows },
    { data: appointmentRows },
    { data: taskRows }
  ] = await Promise.all([
    supabase
      .from("student_mentors")
      .select("mentor_id, note")
      .eq("student_id", user.id),
    supabase
      .from("mentors")
      .select("id, name, title, email, bio, contact_url, avatar_url, availability_note")
      .order("name", { ascending: true }),
    supabase
      .from("mentor_appointments")
      .select("id, mentor_id, appointment_date, time_slot, topic, notes, status, meeting_url, mentors(name)")
      .eq("student_id", user.id)
      .order("appointment_date", { ascending: true }),
    supabase
      .from("mentor_tasks")
      .select("id, mentor_id, title, description, due_date, status, submission_url, mentors(name)")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
  ]);

  const assignedMap = new Map<number, string>();
  ((assignedMentorRows as Array<{ mentor_id: number; note: string }>) ?? []).forEach((r) => {
    assignedMap.set(r.mentor_id, r.note ?? "");
  });

  const mentors: MentorInfoItem[] = (
    (allMentorRows as Array<{
      id: number;
      name: string;
      title: string | null;
      email: string | null;
      bio: string | null;
      contact_url: string | null;
      avatar_url: string | null;
      availability_note: string | null;
    }>) ?? []
  )
    .map((m) => ({
      id: m.id,
      name: m.name,
      title: m.title ?? "",
      email: m.email ?? "",
      bio: m.bio ?? "",
      contact_url: m.contact_url ?? "",
      avatar_url: m.avatar_url ?? "",
      availability_note: m.availability_note ?? "",
      assignmentNote: assignedMap.get(m.id),
      isAssigned: assignedMap.has(m.id)
    }))
    .sort((a, b) => Number(b.isAssigned) - Number(a.isAssigned));

  const appointments: AppointmentItem[] = (
    (appointmentRows as unknown as Array<
      Omit<AppointmentItem, "mentor_name"> & { mentors: { name: string } | null }
    >) ?? []
  ).map((a) => ({
    id: a.id,
    mentor_id: a.mentor_id,
    mentor_name: a.mentors?.name ?? "Mentor",
    appointment_date: a.appointment_date,
    time_slot: a.time_slot,
    topic: a.topic ?? "",
    notes: a.notes ?? "",
    status: a.status,
    meeting_url: a.meeting_url ?? ""
  }));

  const tasks: MentorTaskItem[] = (
    (taskRows as unknown as Array<
      Omit<MentorTaskItem, "mentor_name"> & { mentors: { name: string } | null }
    >) ?? []
  ).map((t) => ({
    id: t.id,
    mentor_id: t.mentor_id,
    mentor_name: t.mentors?.name ?? "Mentor",
    title: t.title,
    description: t.description ?? "",
    due_date: t.due_date ?? null,
    status: t.status,
    submission_url: t.submission_url ?? ""
  }));

  return (
    <div className="editorial-hero-canvas min-h-[82vh] bg-[#F2F1EA]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <MentorPanelClient
          userId={user.id}
          mentors={mentors}
          initialAppointments={appointments}
          initialTasks={tasks}
        />
      </div>
    </div>
  );
}
