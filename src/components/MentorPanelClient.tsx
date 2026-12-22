"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export interface MentorInfoItem {
  id: number;
  name: string;
  title: string;
  email: string;
  bio: string;
  contact_url: string;
  avatar_url: string;
  availability_note: string;
  assignmentNote?: string;
  isAssigned: boolean;
}

export interface AppointmentItem {
  id: number;
  mentor_id: number;
  mentor_name: string;
  appointment_date: string;
  time_slot: string;
  topic: string;
  notes: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  meeting_url: string;
}

export interface MentorTaskItem {
  id: number;
  mentor_id: number;
  mentor_name: string;
  title: string;
  description: string;
  due_date: string | null;
  status: "todo" | "in_progress" | "done";
  submission_url: string;
}

const TIME_SLOTS = [
  "09:30 AM",
  "11:00 AM",
  "02:00 PM",
  "03:30 PM",
  "05:00 PM",
  "07:30 PM"
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function MentorPanelClient({
  userId,
  mentors,
  initialAppointments,
  initialTasks
}: {
  userId: string;
  mentors: MentorInfoItem[];
  initialAppointments: AppointmentItem[];
  initialTasks: MentorTaskItem[];
}) {
  const supabase = createClient();
  const [selectedMentorId, setSelectedMentorId] = useState<number>(mentors[0]?.id ?? 0);
  const [appointments, setAppointments] = useState<AppointmentItem[]>(initialAppointments);
  const [tasks, setTasks] = useState<MentorTaskItem[]>(initialTasks);

  // Calendar month state
  const now = new Date();
  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedSlot, setSelectedSlot] = useState(TIME_SLOTS[0]);
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<string | null>(null);

  // Task submission URL draft map
  const [urlDrafts, setUrlDrafts] = useState<Record<number, string>>(() => {
    const init: Record<number, string> = {};
    initialTasks.forEach((t) => {
      init[t.id] = t.submission_url;
    });
    return init;
  });
  const [taskBusyId, setTaskBusyId] = useState<number | null>(null);

  const activeMentor = useMemo(
    () => mentors.find((m) => m.id === selectedMentorId) ?? mentors[0] ?? null,
    [mentors, selectedMentorId]
  );

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const appointmentDateSet = useMemo(() => {
    return new Set(
      appointments
        .filter((a) => a.status !== "cancelled")
        .map((a) => a.appointment_date)
    );
  }, [appointments]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  async function bookAppointment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMentor || !selectedDate) return;
    setBookingBusy(true);
    setBookingMsg(null);
    const { data, error } = await supabase
      .from("mentor_appointments")
      .insert({
        mentor_id: activeMentor.id,
        student_id: userId,
        appointment_date: selectedDate,
        time_slot: selectedSlot,
        topic: topic.trim() || "Mentorship Session",
        notes: notes.trim(),
        status: "pending"
      })
      .select("id, mentor_id, appointment_date, time_slot, topic, notes, status, meeting_url")
      .single();

    setBookingBusy(false);
    if (error) {
      alert(error.message);
      return;
    }

    if (data) {
      setAppointments((prev) => [
        {
          id: data.id,
          mentor_id: data.mentor_id,
          mentor_name: activeMentor.name,
          appointment_date: data.appointment_date,
          time_slot: data.time_slot,
          topic: data.topic,
          notes: data.notes,
          status: data.status,
          meeting_url: data.meeting_url ?? ""
        },
        ...prev
      ]);
    }
    setTopic("");
    setNotes("");
    setBookingMsg("Appointment requested! Your mentor will confirm the slot.");
  }

  async function cancelAppointment(id: number) {
    const { error } = await supabase
      .from("mentor_appointments")
      .update({ status: "cancelled" })
      .eq("id", id);
    if (error) {
      alert(error.message);
      return;
    }
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a))
    );
  }

  async function updateTaskStatus(taskId: number, status: MentorTaskItem["status"]) {
    setTaskBusyId(taskId);
    const { error } = await supabase
      .from("mentor_tasks")
      .update({ status })
      .eq("id", taskId);
    setTaskBusyId(null);
    if (error) {
      alert(error.message);
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
  }

  async function saveTaskSubmission(taskId: number) {
    setTaskBusyId(taskId);
    const url = (urlDrafts[taskId] ?? "").trim();
    const { error } = await supabase
      .from("mentor_tasks")
      .update({ submission_url: url })
      .eq("id", taskId);
    setTaskBusyId(null);
    if (error) {
      alert(error.message);
      return;
    }
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, submission_url: url } : t)));
  }

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric"
  });

  return (
    <div className="space-y-10">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#156936]">
          HSTURS Mentorship Hub
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-[#141614] sm:text-3xl">
          Mentor Panel
        </h1>
        <p className="mt-1.5 text-sm text-[#5A5E58]">
          Connect with your mentor, schedule 1-on-1 appointments, and track tasks assigned to you.
        </p>
      </div>

      {/* 1. MENTOR CONTACT & INFO DETAILS */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-[#141614]">
            Mentor Contact &amp; Info
          </h2>
          <div className="h-px flex-1 bg-[#DCDAD0]" />
        </div>

        {mentors.length === 0 ? (
          <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-6 text-sm text-[#5A5E58]">
            No mentors are listed yet. Once an admin adds or assigns a mentor, their contact details
            and booking calendar will appear here.
          </div>
        ) : (
          <div className="space-y-4">
            {mentors.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {mentors.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMentorId(m.id)}
                    className={
                      activeMentor?.id === m.id
                        ? "rounded-full bg-[#156936] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-white"
                        : "rounded-full border border-[#DCDAD0] bg-[#FCFBF7] px-3.5 py-1.5 font-mono text-[11px] text-[#5A5E58] hover:border-[#156936]"
                    }
                  >
                    {m.name} {m.isAssigned ? "· Assigned" : ""}
                  </button>
                ))}
              </div>
            )}

            {activeMentor && (
              <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-6 shadow-[0_12px_30px_-22px_rgba(20,22,20,0.22)]">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-4">
                    {activeMentor.avatar_url ? (
                      <img
                        src={activeMentor.avatar_url}
                        alt={activeMentor.name}
                        className="h-14 w-14 shrink-0 rounded-full border border-[#DCDAD0] object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#156936] font-mono text-base font-semibold text-white">
                        {getInitials(activeMentor.name)}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-[#141614]">{activeMentor.name}</h3>
                        {activeMentor.isAssigned && (
                          <span className="rounded-full bg-[#E5F0E8] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#0F4F28]">
                            Your Assigned Mentor
                          </span>
                        )}
                      </div>
                      {activeMentor.title && (
                        <p className="text-sm font-medium text-[#156936]">{activeMentor.title}</p>
                      )}
                      {activeMentor.bio && (
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5A5E58]">
                          {activeMentor.bio}
                        </p>
                      )}
                      {activeMentor.availability_note && (
                        <p className="mt-2 font-mono text-[11px] text-[#141614]">
                          Office Hours: {activeMentor.availability_note}
                        </p>
                      )}
                      {activeMentor.assignmentNote && (
                        <p className="mt-2 rounded-lg border border-[#E5E3D9] bg-[#F2F1EA] px-3 py-1.5 text-xs text-[#141614]">
                          <strong>Focus Note:</strong> {activeMentor.assignmentNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {activeMentor.email && (
                      <a
                        href={`mailto:${activeMentor.email}`}
                        className="rounded-full border border-[#CFCDBB] bg-white px-4 py-2 font-mono text-xs font-medium text-[#141614] transition hover:border-[#156936] hover:text-[#156936]"
                      >
                        {activeMentor.email}
                      </a>
                    )}
                    {activeMentor.contact_url && (
                      <a
                        href={activeMentor.contact_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-[#141614] px-4 py-2 font-mono text-xs font-semibold text-[#F7F7F2] transition hover:bg-[#156936]"
                      >
                        Contact Link →
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. APPOINTMENT CALENDAR */}
      {activeMentor && (
        <section className="space-y-4">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold tracking-[-0.02em] text-[#141614]">
              Appointment Calendar
            </h2>
            <div className="h-px flex-1 bg-[#DCDAD0]" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Monthly Calendar Picker */}
            <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5">
              <div className="mb-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="rounded-lg border border-[#DCDAD0] px-2.5 py-1 text-xs font-medium text-[#141614] hover:bg-[#F2F1EA]"
                >
                  ←
                </button>
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#141614]">
                  {monthLabel}
                </h3>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="rounded-lg border border-[#DCDAD0] px-2.5 py-1 text-xs font-medium text-[#141614] hover:bg-[#F2F1EA]"
                >
                  →
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] uppercase text-[#7D817A]">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell.day || !cell.iso) {
                    return <div key={`empty-${idx}`} className="h-9" />;
                  }
                  const isSelected = cell.iso === selectedDate;
                  const isPast = cell.iso < todayIso;
                  const hasAppt = appointmentDateSet.has(cell.iso);
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      disabled={isPast}
                      onClick={() => setSelectedDate(cell.iso!)}
                      className={`relative flex h-9 items-center justify-center rounded-lg text-xs font-medium transition ${
                        isSelected
                          ? "bg-[#156936] font-bold text-white"
                          : isPast
                            ? "cursor-not-allowed text-[#B5B7B0]"
                            : "text-[#141614] hover:bg-[#E5F0E8]"
                      }`}
                    >
                      {cell.day}
                      {hasAppt && (
                        <span
                          className={`absolute bottom-1 h-1 w-1 rounded-full ${
                            isSelected ? "bg-white" : "bg-[#156936]"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Book Slot Form */}
            <form
              onSubmit={bookAppointment}
              className="flex flex-col justify-between space-y-4 rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5"
            >
              <div className="space-y-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#156936]">
                    Request 1-on-1 Session with {activeMentor.name}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#141614]">
                    Selected Date: {formatDate(selectedDate)}
                  </p>
                </div>

                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[#5A5E58]">
                    Select Time Slot
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setSelectedSlot(slot)}
                        className={
                          selectedSlot === slot
                            ? "rounded-lg bg-[#141614] px-2.5 py-2 font-mono text-[11px] font-semibold text-white"
                            : "rounded-lg border border-[#DCDAD0] bg-white px-2.5 py-2 font-mono text-[11px] text-[#141614] hover:border-[#156936]"
                        }
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Session topic (e.g. Literature review feedback, thesis outline)"
                  className="w-full rounded-xl border border-[#D4D2C7] bg-white px-3.5 py-2 text-sm text-[#141614] focus:border-[#156936] focus:outline-none"
                />

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional agenda or questions..."
                  className="w-full rounded-xl border border-[#D4D2C7] bg-white px-3.5 py-2 text-sm text-[#141614] focus:border-[#156936] focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                {bookingMsg && (
                  <p className="rounded-lg bg-[#E5F0E8] px-3 py-2 text-xs font-medium text-[#0F4F28]">
                    {bookingMsg}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={bookingBusy}
                  className="w-full rounded-full bg-[#156936] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0F4F28] disabled:opacity-50"
                >
                  {bookingBusy ? "Requesting..." : "Book Appointment →"}
                </button>
              </div>
            </form>
          </div>

          {/* Upcoming / Past Appointments List */}
          {appointments.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5A5E58]">
                Your Appointments ({appointments.length})
              </h3>
              <div className="divide-y divide-[#ECEAE2]">
                {appointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-[#141614]">
                        {appt.topic || "Mentorship Session"}{" "}
                        <span className="font-normal text-[#5A5E58]">with {appt.mentor_name}</span>
                      </p>
                      <p className="font-mono text-[11px] text-[#666A63]">
                        {formatDate(appt.appointment_date)} · {appt.time_slot}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          appt.status === "confirmed"
                            ? "bg-[#E5F0E8] text-[#0F4F28]"
                            : appt.status === "completed"
                              ? "bg-zinc-200 text-zinc-700"
                              : appt.status === "cancelled"
                                ? "bg-red-50 text-red-700"
                                : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {appt.status}
                      </span>
                      {appt.meeting_url && appt.status === "confirmed" && (
                        <a
                          href={appt.meeting_url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-full bg-[#141614] px-3 py-1 text-xs font-semibold text-white hover:bg-[#156936]"
                        >
                          Join Meet →
                        </a>
                      )}
                      {appt.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => cancelAppointment(appt.id)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. TASKS ASSIGNED TO STUDENT */}
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-[#141614]">
            Assigned Tasks
          </h2>
          <span className="rounded-full bg-[#E5F0E8] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#156936]">
            {tasks.length}
          </span>
          <div className="h-px flex-1 bg-[#DCDAD0]" />
        </div>

        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-6 text-sm text-[#5A5E58]">
            No mentor tasks assigned yet. Action items and deliverables from your mentor will appear
            here.
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#141614]">{task.title}</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-[#666A63]">
                      Assigned by {task.mentor_name}
                      {task.due_date ? ` · Due ${formatDate(task.due_date)}` : ""}
                    </p>
                  </div>
                  <select
                    value={task.status}
                    disabled={taskBusyId === task.id}
                    onChange={(e) =>
                      updateTaskStatus(task.id, e.target.value as MentorTaskItem["status"])
                    }
                    className="rounded-full border border-[#CFCDBB] bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#141614]"
                  >
                    <option value="todo">To Do</option>
                    <option value="in_progress">In Progress</option>
                    <option value="done">Done ✓</option>
                  </select>
                </div>

                {task.description && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[#5A5E58]">
                    {task.description}
                  </p>
                )}

                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <input
                    value={urlDrafts[task.id] ?? ""}
                    onChange={(e) =>
                      setUrlDrafts((prev) => ({ ...prev, [task.id]: e.target.value }))
                    }
                    placeholder="Paste Google Doc / GitHub / Drive link for this task..."
                    className="flex-1 rounded-full border border-[#D4D2C7] bg-white px-3.5 py-1.5 text-xs text-[#141614] focus:border-[#156936] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={taskBusyId === task.id}
                    onClick={() => saveTaskSubmission(task.id)}
                    className="rounded-full bg-[#141614] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#156936] disabled:opacity-50"
                  >
                    Save Link
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
