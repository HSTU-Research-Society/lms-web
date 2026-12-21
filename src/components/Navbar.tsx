"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/ga";

interface NavUser {
  email?: string;
}

interface SearchCourseHit {
  id: number;
  slug: string;
  title: string;
  category: string | null;
  instructor: string | null;
  level: string | null;
  image_url: string | null;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const isLanding = pathname === "/";

  const [user, setUser] = useState<NavUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  // Live database search state
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchCourseHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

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

  // Debounced Supabase search across published courses
  useEffect(() => {
    if (isLanding) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const supabase = createClient();
        const safeTerm = trimmed.replace(/[%_,]/g, " ").trim();
        if (!safeTerm) {
          if (!cancelled) {
            setResults([]);
            setSearching(false);
          }
          return;
        }
        const { data } = await supabase
          .from("courses")
          .select("id, slug, title, category, instructor, level, image_url")
          .eq("published", true)
          .or(
            `title.ilike.%${safeTerm}%,description.ilike.%${safeTerm}%,category.ilike.%${safeTerm}%,instructor.ilike.%${safeTerm}%`
          )
          .order("created_at", { ascending: false })
          .limit(6);

        if (!cancelled) {
          setResults((data as SearchCourseHit[]) ?? []);
          setSearching(false);
        }
      } catch {
        if (!cancelled) {
          setResults([]);
          setSearching(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isLanding]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (isLanding) return;
    function handleClickOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    setDropdownOpen(false);
    if (!trimmed) return;
    router.push(`/dashboard?q=${encodeURIComponent(trimmed)}`);
  }

  const linkClass = "font-medium text-[#5A5E58] transition hover:text-[#156936]";

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCDAD0] bg-[#FCFBF7]/95 backdrop-blur-sm transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6">
        {/* Top-left HSTURS Logo */}
        <Link href={user ? "/dashboard" : "/"} className="flex shrink-0 items-center gap-2.5 text-left">
          <img
            src="/hsturs-logo.svg"
            alt="HSTURS — Progress Through Research"
            className="h-9 w-auto object-contain sm:h-10"
          />
          <span className="hidden text-sm font-bold tracking-tight text-[#141614] lg:inline">
            HSTURS <span className="font-serif text-[1.08em] font-normal italic text-[#156936]">Academy</span>
          </span>
        </Link>

        {/* Database Searchbar */}
        <div ref={searchBoxRef} className="relative flex-1 max-w-md">
          <form onSubmit={handleSearchSubmit} className="relative">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D817A]"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="9" r="6" />
              <path d="M13.5 13.5L17 17" />
            </svg>
            <input
              type="search"
              value={query}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              placeholder="Search courses, tracks, instructors..."
              aria-label="Search courses"
              className="w-full rounded-full border border-[#D4D2C7] bg-[#F2F1EA]/85 py-2 pl-9 pr-8 text-xs text-[#141614] placeholder-[#7D817A] transition focus:border-[#156936] focus:bg-white focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setResults([]);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#7D817A] hover:text-[#141614]"
              >
                ✕
              </button>
            )}
          </form>

          {/* Live Search Results Dropdown */}
          {dropdownOpen && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] shadow-xl">
              {searching ? (
                <div className="px-4 py-3 font-mono text-[11px] uppercase tracking-wider text-[#7D817A]">
                  Searching catalog...
                </div>
              ) : results.length === 0 ? (
                <div className="px-4 py-4 text-xs text-[#5A5E58]">
                  No published courses match <span className="font-semibold text-[#141614]">&ldquo;{query.trim()}&rdquo;</span>.
                </div>
              ) : (
                <div className="divide-y divide-[#ECEAE2]">
                  {results.map((hit) => (
                    <Link
                      key={hit.id}
                      href={`/courses/${hit.slug}`}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-3 px-3.5 py-2.5 transition hover:bg-[#F2F1EA]"
                    >
                      <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md border border-[#E2E0D6] bg-[#141614]">
                        {hit.image_url ? (
                          <img
                            src={hit.image_url}
                            alt={hit.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#141614] to-[#156936] font-mono text-[9px] text-white/80">
                            RS
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#141614]">{hit.title}</p>
                        <p className="truncate font-mono text-[10px] uppercase tracking-wider text-[#5A5E58]">
                          {[hit.category, hit.instructor, hit.level].filter(Boolean).join(" · ") ||
                            "Published Course"}
                        </p>
                      </div>
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full bg-[#F2F1EA]/70 px-4 py-2 text-left font-mono text-[11px] font-medium text-[#156936] transition hover:bg-[#E5F0E8]"
                  >
                    Filter all courses for &ldquo;{query.trim()}&rdquo; →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Navigation Links (Manifesto removed; rest preserved) */}
        <nav className="flex shrink-0 items-center gap-4 text-sm sm:gap-5">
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
                className="rounded-full border border-[#CFCDBB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#141614] transition hover:border-[#141614] hover:bg-[#F2F1EA]"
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
                className="rounded-full bg-[#141614] px-4 py-2 text-xs font-semibold tracking-wide text-[#F7F7F2] transition hover:bg-[#156936]"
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
