"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SelfEnrollButton({
  courseId,
  courseSlug,
  redirectAfter = false,
  className = "rounded-full bg-[#156936] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#0F4F28] disabled:opacity-50"
}: {
  courseId: number;
  courseSlug: string;
  redirectAfter?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleEnroll() {
    setBusy(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("self_enroll_in_course", {
      target_course_id: courseId
    });
    setBusy(false);

    if (error) {
      alert(error.message);
      return;
    }

    if (redirectAfter) {
      router.push(`/courses/${courseSlug}`);
    }
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleEnroll}
      disabled={busy}
      className={className}
    >
      {busy ? "Enrolling..." : "Enroll Now →"}
    </button>
  );
}
