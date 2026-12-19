import { Suspense } from "react";
import { VerifyClient } from "@/components/VerifyClient";

export default function VerifyCertificatePage() {
  return (
    <div className="min-h-[80vh] bg-canvas py-16">
      <div className="mx-auto max-w-2xl space-y-8 px-6">
        <div className="border-b border-slate-200 pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-cobalt">
            Credential Registry
          </p>
          <h1 className="phi-h2 mt-2 font-semibold text-ink">Verify a Certificate</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Enter the unique Certificate ID printed on any HSTU Research Society completion
            certificate to confirm its authenticity.
          </p>
        </div>

        <Suspense
          fallback={
            <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
          }
        >
          <VerifyClient />
        </Suspense>
      </div>
    </div>
  );
}
