"use client";

import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();

  // Homepage is a full-viewport editorial hero with no footer bar
  if (pathname === "/") {
    return null;
  }

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-7 text-xs text-muted sm:flex-row">
        <p>© {new Date().getFullYear()} HSTU Research Society</p>
        <div className="flex items-center gap-5">
          <a href="/verify" className="hover:text-cobalt">
            Verify Certificate
          </a>
          <a href="/support" className="hover:text-cobalt">
            Contact Support
          </a>
          <span className="hidden font-mono text-[11px] tracking-wider text-slate-400 sm:inline">
            AD ASTRA PER SCIENTIAM
          </span>
        </div>
      </div>
    </footer>
  );
}
