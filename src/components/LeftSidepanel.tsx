"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function LeftSidepanel() {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const [open, setOpen] = useState(false);

  if (isLanding) {
    return null;
  }

  const isProjects = pathname === "/projects" || pathname.startsWith("/projects/");
  const isMentors = pathname === "/mentors" || pathname.startsWith("/mentors/");

  return (
    <aside
      aria-label="Research hub sidebar"
      className={`hidden shrink-0 border-r border-[#DCDAD0] bg-[#FCFBF7] transition-all duration-200 md:flex md:flex-col ${
        open ? "w-60" : "w-14"
      }`}
    >
      <div className="sticky top-16 flex flex-col gap-2 p-2.5">
        {/* Toggle Button */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? "Collapse side panel" : "Expand side panel"}
          title={open ? "Collapse panel" : "Open side panel"}
          className={`flex items-center rounded-xl border border-[#DCDAD0] bg-[#F2F1EA]/80 text-[#141614] transition hover:border-[#156936] hover:text-[#156936] ${
            open ? "justify-between px-3 py-2" : "h-9 w-9 justify-center self-center"
          }`}
        >
          {open && (
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#5A5E58]">
              Research Hub
            </span>
          )}
          <svg
            className={`h-4 w-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 4l6 6-6 6" />
          </svg>
        </button>

        {/* Projects Button */}
        <Link
          href="/projects"
          title="Projects (Recruiting & Completed)"
          className={`group flex items-center rounded-xl transition ${
            open ? "gap-3 px-3 py-2.5" : "h-10 w-10 justify-center self-center"
          } ${
            isProjects
              ? "bg-[#156936] text-white shadow-xs"
              : "text-[#141614] hover:bg-[#F2F1EA] hover:text-[#156936]"
          }`}
        >
          <svg
            className="h-4.5 w-4.5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
          </svg>
          {open && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">Projects</p>
              <p
                className={`truncate font-mono text-[10px] ${
                  isProjects ? "text-white/80" : "text-[#666A63]"
                }`}
              >
                Recruiting &amp; Completed
              </p>
            </div>
          )}
        </Link>

        {/* Mentors Button */}
        <Link
          href="/mentors"
          title="Mentor Panel (Contact, Calendar & Tasks)"
          className={`group flex items-center rounded-xl transition ${
            open ? "gap-3 px-3 py-2.5" : "h-10 w-10 justify-center self-center"
          } ${
            isMentors
              ? "bg-[#156936] text-white shadow-xs"
              : "text-[#141614] hover:bg-[#F2F1EA] hover:text-[#156936]"
          }`}
        >
          <svg
            className="h-4.5 w-4.5 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20a8 8 0 0 1 16 0" />
          </svg>
          {open && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">Mentors</p>
              <p
                className={`truncate font-mono text-[10px] ${
                  isMentors ? "text-white/80" : "text-[#666A63]"
                }`}
              >
                Contact, Calendar &amp; Tasks
              </p>
            </div>
          )}
        </Link>
      </div>
    </aside>
  );
}
