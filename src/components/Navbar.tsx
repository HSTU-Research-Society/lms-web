"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/ga";

interface NavUser {
  email?: string;
}

export function Navbar() {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const [user, setUser] = useState<NavUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  const communityUrl = process.env.NEXT_PUBLIC_TELEGRAM_COMMUNITY_URL;

  useEffect(() => {
    if (isLanding) return;
    const supabase = createClient();
    let mounted = true;

    // Instant local session check (no network round-trip)
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setUser(data.session?.user ? { email: data.session.user.email } : null);
        setAuthLoaded(true);
      })
      .catch(() => {
        if (mounted) setAuthLoaded(true);
      });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ? { email: session.user.email } : null);
      setAuthLoaded(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [isLanding]);

  // Homepage uses the dedicated full-bleed EditorialHero with its own top lockup
  if (isLanding) {
    return null;
  }

  async function signInWithGoogle() {
    trackEvent("login_click", { location: "navbar" });
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` }
    });
  }

  async function signOut() {
    trackEvent("logout_click");
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  // Avoid backdrop-blur over live WebGL canvas to prevent Chromium full-frame compositor readbacks
  const headerClass = isLanding
    ? "sticky top-0 z-40 border-b border-white/10 bg-void/95 transition-colors duration-200"
    : "sticky top-0 z-40 border-b border-slate-200 bg-white/95 transition-colors duration-200";

  const brandClass = isLanding
    ? "text-sm font-semibold tracking-tight text-white"
    : "text-sm font-semibold tracking-tight text-ink";

  const linkClass = isLanding
    ? "font-medium text-slate-300 transition hover:text-white"
    : "font-medium text-muted transition hover:text-cobalt";

  return (
    <header className={headerClass}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-3 text-left">
          <span className="flex h-7 w-7 items-center justify-center rounded-sm border border-warp-gold/50 bg-void-surface font-mono text-[11px] font-medium text-warp-gold">
            HR
          </span>
          <span className={brandClass}>HSTU Research Society</span>
        </Link>

        <nav className="flex items-center gap-6 text-sm">
          <Link href="/" className={`hidden sm:inline ${linkClass}`}>
            Manifesto
          </Link>

          {communityUrl && (
            <a
              href={communityUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackEvent("community_click")}
              className={`hidden md:inline ${linkClass}`}
            >
              Community
            </a>
          )}

          {authLoaded && user ? (
            <>
              <Link href="/dashboard" className={linkClass}>
                My Learning
              </Link>
              <Link href="/certificates" className={`hidden sm:inline ${linkClass}`}>
                Certificates
              </Link>
              <Link href="/profile" className={`hidden md:inline ${linkClass}`}>
                Profile
              </Link>
              <Link href="/support" className={`hidden md:inline ${linkClass}`}>
                Support
              </Link>
              <button
                onClick={signOut}
                className={
                  isLanding
                    ? "rounded-md border border-white/20 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/40 hover:bg-white/10"
                    : "rounded-md border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-ink transition hover:bg-slate-surface"
                }
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/verify" className={`hidden sm:inline ${linkClass}`}>
                Verify
              </Link>
              <Link href="/support" className={`hidden sm:inline ${linkClass}`}>
                Support
              </Link>
              <button
                onClick={signInWithGoogle}
                className="rounded-md bg-cobalt px-4 py-2 text-xs font-semibold tracking-wide text-white transition hover:bg-cobalt-hover"
              >
                Sign in with Google
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
