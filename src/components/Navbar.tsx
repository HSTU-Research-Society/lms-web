"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

interface NavbarProps {
  user: { email?: string; full_name?: string; avatar_url?: string } | null;
}

export function Navbar({ user }: NavbarProps) {
  const supabase = createClient();
  const communityUrl = process.env.NEXT_PUBLIC_TELEGRAM_COMMUNITY_URL;

  async function signInWithGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    });
  }

  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-semibold tracking-tight text-zinc-900">
          LMS
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          {communityUrl && (
            <a
              href={communityUrl}
              target="_blank"
              rel="noreferrer"
              className="text-zinc-600 hover:text-zinc-900"
            >
              Community
            </a>
          )}

          {user ? (
            <>
              <Link href="/profile" className="text-zinc-700 hover:text-zinc-900">
                Profile
              </Link>
              <button
                onClick={signOut}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-zinc-700 hover:bg-zinc-50"
              >
                Sign out
              </button>
            </>
          ) : (
            <button
              onClick={signInWithGoogle}
              className="rounded-md bg-zinc-900 px-3 py-1.5 font-medium text-white hover:bg-zinc-800"
            >
              Sign in with Google
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
