"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/ga";

interface EnterAcademyButtonProps {
  label?: string;
  location: string;
  className?: string;
}

export function EnterAcademyButton({
  label = "Enter the Academy →",
  location,
  className = "rounded-md bg-cobalt px-7 py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_0_28px_rgba(0,86,210,0.42)] transition hover:bg-cobalt-hover disabled:opacity-60"
}: EnterAcademyButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    trackEvent("cta_enter_academy", { location });

    try {
      const supabase = createClient();
      const {
        data: { session }
      } = await supabase.auth.getSession();

      if (session?.user) {
        router.push("/dashboard");
        return;
      }

      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` }
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button onClick={handleClick} disabled={loading} className={className}>
      {loading ? "Connecting..." : label}
    </button>
  );
}
