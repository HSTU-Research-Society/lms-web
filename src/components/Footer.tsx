"use client";

import { usePathname } from "next/navigation";

export function Footer() {
  const pathname = usePathname();

  // Homepage is a full-viewport editorial hero with no footer bar
  if (pathname === "/") {
    return null;
  }

  return (
    <footer className="border-t border-[#DCDAD0] bg-[#FCFBF7]">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-6 text-xs text-[#5A5E58] sm:flex-row">
        <p>© {new Date().getFullYear()} HSTU Research Society</p>
        <div className="flex items-center gap-5">
          <a href="/verify" className="transition hover:text-[#156936]">
            Verify Certificate
          </a>
          <a href="/support" className="transition hover:text-[#156936]">
            Contact Support
          </a>
          <span className="hidden font-mono text-[11px] tracking-wider text-[#7D817A] sm:inline">
            AD ASTRA PER SCIENTIAM
          </span>
        </div>
      </div>
    </footer>
  );
}
