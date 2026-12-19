"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

interface VerifiedCert {
  certificate_code: string;
  student_name: string;
  course_title: string;
  instructor: string;
  issued_at: string;
}

export function VerifyClient() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";

  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [checkedCode, setCheckedCode] = useState<string | null>(null);
  const [result, setResult] = useState<{ valid: boolean; certificate?: VerifiedCert } | null>(null);

  async function lookup(targetCode: string) {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setCheckedCode(clean);
    try {
      const res = await fetch(`/api/certificates/verify?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ valid: false });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialCode.trim()) {
      void lookup(initialCode);
    }
  }, [initialCode]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void lookup(code);
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row"
      >
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Enter Certificate ID (e.g. HSTURS-2026-8F4A2B1C)"
          className="flex-1 rounded-md border border-slate-300 bg-canvas px-4 py-2.5 font-mono text-sm uppercase text-ink focus:border-cobalt focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-cobalt px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify"}
        </button>
      </form>

      {result && result.valid && result.certificate && (
        <div className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-emerald-200 bg-emerald-50 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                ✓
              </span>
              <span className="text-sm font-semibold text-emerald-900">
                Valid Certificate Verified
              </span>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-800">
              {result.certificate.certificate_code}
            </span>
          </div>

          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Recipient</p>
              <p className="mt-1 text-lg font-semibold text-ink">
                {result.certificate.student_name}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Issuing Institution
              </p>
              <p className="mt-1 text-base font-semibold text-ink">HSTU Research Society</p>
            </div>
            <div className="sm:col-span-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Completed Course / Cohort
              </p>
              <p className="mt-1 text-lg font-semibold text-cobalt">
                {result.certificate.course_title}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Lead Mentor
              </p>
              <p className="mt-1 text-sm font-medium text-ink">
                {result.certificate.instructor || "HSTU Research Society"}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                Date of Issuance
              </p>
              <p className="mt-1 text-sm font-medium text-ink">
                {new Date(result.certificate.issued_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric"
                })}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 bg-canvas px-6 py-4 text-right">
            <a
              href={`/api/certificates/${encodeURIComponent(result.certificate.certificate_code)}/pdf`}
              target="_blank"
              rel="noreferrer"
              className="inline-block rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-slate-surface"
            >
              View Official PDF →
            </a>
          </div>
        </div>
      )}

      {result && !result.valid && (
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-6">
          <p className="text-sm font-semibold text-red-900">Certificate Not Found</p>
          <p className="mt-1 text-xs leading-relaxed text-red-800">
            No valid HSTU Research Society certificate matched{" "}
            <span className="font-mono font-semibold">{checkedCode}</span>. Please double-check the
            ID printed at the bottom of the PDF.
          </p>
        </div>
      )}
    </div>
  );
}
