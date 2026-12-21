"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";

interface ResearchPaper {
  key: "left" | "center" | "right";
  track: string;
  title: string;
  authors: string;
  abstract: string;
  doi: string;
}

const PAPERS: Record<ResearchPaper["key"], ResearchPaper> = {
  left: {
    key: "left",
    track: "HSTURS · AI & Machine Learning Track",
    title: "Sparse Attention & Low-Resource Crop Disease Detection via Edge Vision Transformers",
    authors: "R. Karim, T. Rahman, M. Hasan · Dept. of CSE, HSTU",
    abstract:
      "Demonstrates a 4.2M-parameter quantized vision transformer tailored for agricultural field diagnostics across northern Bangladesh. Token pruning reduces FLOPs by 61% while maintaining 96.4% F1 score at sub-18ms mobile inference.",
    doi: "DOI: 10.5281/hsturs.2026.01"
  },
  center: {
    key: "center",
    track: "HSTURS Flagship Monograph · Research Methodology",
    title: "Reproducible Experimental Design & Causal Inference in Undergraduate Research",
    authors: "HSTU Research Society Curriculum Board · Vol. IV, 2026",
    abstract:
      "Establishes the core HSTURS curriculum framework combining pre-registered hypotheses, anonymized peer review (ORA), and browser-native Python/R verification labs. Tracked cohorts show a +42.8% gain in replication fidelity.",
    doi: "ISSN 2994-HSTURS · OPEN ACCESS"
  },
  right: {
    key: "right",
    track: "HSTURS · Earth & Environmental Engineering Track",
    title: "Hydrological Modeling & Arsenic Transport Kinetics in the Teesta River Basin",
    authors: "N. Sultana, A. Islam, K. Roy · Civil & Environmental Eng., HSTU",
    abstract:
      "Quantifies seasonal iron-oxide desorption dynamics across 18–95m aquifer strata in the Dinajpur-Teesta basin, delivering validated deep-well screening thresholds with R² = 0.98 model agreement.",
    doi: "DOI: 10.5281/hsturs.2026.03"
  }
};

export function EditorialHero() {
  const [activePaper, setActivePaper] = useState<ResearchPaper | null>(null);
  const stageSlotRef = useRef<HTMLDivElement | null>(null);
  const [fanScale, setFanScale] = useState<number | null>(null);
  const [isCompact, setIsCompact] = useState(false);

  // Dynamically fit the 3-paper fan into the exact remaining viewport space (zero scrollbar on any ratio)
  useEffect(() => {
    const slot = stageSlotRef.current;
    if (!slot) return;

    const updateScale = () => {
      const w = slot.clientWidth;
      const h = slot.clientHeight;
      if (w <= 0 || h <= 0) return;

      const compact = w < 640;
      setIsCompact(compact);

      // Design bounding box of the 3-paper fan:
      // Desktop spread: ~860px wide x 450px tall
      // Mobile compact spread: ~600px wide x 445px tall (larger, bolder papers on portrait phones)
      const baseW = compact ? 590 : 860;
      const baseH = compact ? 445 : 455;
      const nextScale = Math.min(w / baseW, h / baseH, 1.18);
      setFanScale(Math.max(0.32, Number(nextScale.toFixed(4))));
    };

    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(slot);
    window.addEventListener("resize", updateScale);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, []);

  useEffect(() => {
    if (!activePaper) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setActivePaper(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePaper]);

  return (
    <div className="editorial-hero-canvas relative flex h-[100dvh] w-full flex-col justify-between overflow-hidden bg-[#F2F1EA] text-[#141614] selection:bg-[#156936] selection:text-white">
      {/* Full-bleed static topographic contour backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <svg
          className="h-full w-full object-cover"
          viewBox="0 0 1440 900"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M-120 260 C 160 120, 420 340, 720 210 C 1020 80, 1280 280, 1580 140"
            stroke="#141614"
            strokeOpacity="0.055"
            strokeWidth="1.2"
          />
          <path
            d="M-140 315 C 180 165, 440 395, 740 260 C 1040 125, 1300 330, 1600 195"
            stroke="#141614"
            strokeOpacity="0.05"
            strokeWidth="1"
          />
          <path
            d="M-100 375 C 210 220, 470 455, 760 315 C 1060 175, 1320 385, 1620 250"
            stroke="#156936"
            strokeOpacity="0.11"
            strokeWidth="1.2"
          />
          <path
            d="M-120 440 C 220 280, 500 510, 790 375 C 1090 240, 1350 445, 1640 320"
            stroke="#141614"
            strokeOpacity="0.045"
            strokeWidth="1"
          />
          <path
            d="M-110 520 C 240 365, 530 580, 820 450 C 1110 320, 1360 515, 1650 395"
            stroke="#141614"
            strokeOpacity="0.04"
            strokeWidth="1"
          />
          <ellipse
            cx="140"
            cy="760"
            rx="340"
            ry="210"
            transform="rotate(-14 140 760)"
            stroke="#141614"
            strokeOpacity="0.045"
            strokeWidth="1"
          />
          <ellipse
            cx="140"
            cy="760"
            rx="250"
            ry="150"
            transform="rotate(-14 140 760)"
            stroke="#156936"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
          <ellipse
            cx="1320"
            cy="180"
            rx="320"
            ry="190"
            transform="rotate(18 1320 180)"
            stroke="#141614"
            strokeOpacity="0.045"
            strokeWidth="1"
          />
          <ellipse
            cx="1320"
            cy="180"
            rx="225"
            ry="130"
            transform="rotate(18 1320 180)"
            stroke="#156936"
            strokeOpacity="0.08"
            strokeWidth="1"
          />
          <line
            x1="720"
            y1="0"
            x2="720"
            y2="900"
            stroke="#141614"
            strokeOpacity="0.035"
            strokeDasharray="4 6"
          />
        </svg>
      </div>

      {/* Minimalist Corner Metadata Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl shrink-0 items-center justify-between px-4 pt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#5A5E58] sm:px-8 sm:pt-4 sm:text-[11px]">
        <div className="flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#156936]" />
          <span>HSTU Research Society</span>
          <span className="hidden text-[#B3B1A6] sm:inline">/</span>
          <span className="hidden text-[#7D817A] sm:inline">25.6279° N, 88.6332° E</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[#7D817A]">Invite-Only Cohort</span>
        </div>
      </div>

      {/* Main Single-Viewport Hero Stage */}
      <section className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-between px-3 pb-4 pt-2 sm:px-6 sm:pb-6 sm:pt-3">
        {/* 1. Top Brand Lockup — fluidly scaled to viewport height & width */}
        <div className="editorial-animate-in flex shrink-0 flex-col items-center text-center">
          <div className="mb-1.5 sm:mb-2">
            <img
              src="/hsturs-logo.svg"
              alt="HSTURS — Progress Through Research"
              className="h-[clamp(3.6rem,11dvh,6.75rem)] w-auto select-none object-contain drop-shadow-[0_4px_12px_rgba(20,22,20,0.06)]"
            />
          </div>

          <h1 className="text-[clamp(1.65rem,4.6vw,3.3rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-[#141614]">
            HSTURS{" "}
            <span className="font-serif text-[1.08em] font-normal italic tracking-[-0.01em] text-[#156936]">
              Learning
            </span>{" "}
            Academy
          </h1>

          <div className="mt-1.5 flex items-center gap-2.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#666A63] sm:mt-2 sm:gap-3 sm:text-[11px]">
            <span className="h-px w-4 bg-[#C9C7BC] sm:w-6" />
            <span>Research · Methodology · Publication</span>
            <span className="h-px w-4 bg-[#C9C7BC] sm:w-6" />
          </div>
        </div>

        {/* 2. Middle-to-Bottom Centerpiece: 3 Research Papers Spread Like a Maple Leaf */}
        <div
          ref={stageSlotRef}
          className="relative mt-2 flex min-h-0 w-full flex-1 items-center justify-center sm:items-end"
          aria-label="Featured Research Monographs"
        >
          <div
            className={`editorial-papers-stage ${isCompact ? "editorial-papers-compact" : ""}`}
            style={
              fanScale !== null
                ? ({ "--fan-scale": fanScale } as React.CSSProperties)
                : undefined
            }
          >
            {/* LEFT PAPER (-18deg) */}
            <article
              className="editorial-research-paper editorial-paper-left flex flex-col justify-between p-6"
              role="button"
              tabIndex={0}
              onClick={() => setActivePaper(PAPERS.left)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActivePaper(PAPERS.left);
                }
              }}
              aria-label="Inspect research paper on Edge Vision Transformers"
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between border-b border-[#E5E3D9] pb-1.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#6A6E67]">
                  <span>HSTURS · AI / ML TRACK</span>
                  <span className="font-semibold text-[#156936]">PAPER 01</span>
                </div>

                <h2 className="mb-1.5 font-serif text-[19px] leading-[1.15] text-[#141614]">
                  Sparse Attention &amp; Low-Resource Crop Disease Detection via Edge Vision
                  Transformers
                </h2>
                <p className="mb-3 font-mono text-[8.5px] text-[#6A6E67]">
                  R. Karim, T. Rahman, M. Hasan · Dept. of CSE, HSTU
                </p>

                <div className="mb-3 border-l-2 border-[#156936] bg-[#F4F3EC] px-2.5 py-2">
                  <div className="mb-0.5 font-mono text-[7.5px] font-semibold uppercase tracking-[0.12em] text-[#156936]">
                    Abstract
                  </div>
                  <p className="text-[8.5px] leading-[1.45] text-[#353833]">
                    We introduce a quantized 4.2M-parameter vision backbone achieving 96.4% F1 on
                    northern Bangladesh field imagery under 18ms mobile latency.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-[7.8px] leading-[1.48] text-[#4C5049]">
                  <div>
                    <div className="mb-1 text-[7px] font-bold uppercase tracking-wider text-[#141614]">
                      1. Methodology
                    </div>
                    <p>
                      Token pruning removes redundant soil patches prior to multi-head
                      self-attention, cutting FLOPs by 61% without recall decay.
                    </p>
                    <div className="mt-2 rounded border border-[#E5E3D9] bg-[#F7F6F0] px-1.5 py-1 text-center font-mono text-[7.5px] text-[#141614]">
                      L = −α(1 − p<sub>t</sub>)
                      <sup>γ</sup> log(p<sub>t</sub>)
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 text-[7px] font-bold uppercase tracking-wider text-[#141614]">
                      2. Precision-Recall
                    </div>
                    <svg
                      viewBox="0 0 110 72"
                      className="h-auto w-full rounded border border-[#E5E3D9] bg-white p-1"
                    >
                      <line x1="14" y1="60" x2="102" y2="60" stroke="#C5C3B8" strokeWidth="0.8" />
                      <line x1="14" y1="8" x2="14" y2="60" stroke="#C5C3B8" strokeWidth="0.8" />
                      <path
                        d="M14 14 Q 65 14, 86 24 T 100 54"
                        fill="none"
                        stroke="#156936"
                        strokeWidth="1.8"
                      />
                      <path
                        d="M14 22 Q 58 24, 78 36 T 98 58"
                        fill="none"
                        stroke="#9A9E96"
                        strokeWidth="1.2"
                        strokeDasharray="3 2"
                      />
                      <circle cx="86" cy="24" r="2.2" fill="#156936" />
                      <text x="58" y="13" fontSize="6.5" fill="#156936" fontFamily="monospace">
                        AUC 0.981
                      </text>
                    </svg>
                    <p className="mt-1 text-[7px] italic text-[#6A6E67]">
                      Fig. 2 — ROC comparison vs. MobileNetV3.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E3D9] pt-2 font-mono text-[7.5px] text-[#6A6E67]">
                <span>DOI: 10.5281/hsturs.2026.01</span>
                <span className="text-[#156936]">CLICK TO INSPECT →</span>
              </div>
            </article>

            {/* RIGHT PAPER (+18deg) */}
            <article
              className="editorial-research-paper editorial-paper-right flex flex-col justify-between p-6"
              role="button"
              tabIndex={0}
              onClick={() => setActivePaper(PAPERS.right)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActivePaper(PAPERS.right);
                }
              }}
              aria-label="Inspect research paper on Teesta River Basin Hydrological Modeling"
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between border-b border-[#E5E3D9] pb-1.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#6A6E67]">
                  <span>HSTURS · EARTH &amp; ENG.</span>
                  <span className="font-semibold text-[#156936]">PAPER 03</span>
                </div>

                <h2 className="mb-1.5 font-serif text-[19px] leading-[1.15] text-[#141614]">
                  Hydrological Modeling &amp; Arsenic Transport Kinetics in the Teesta River Basin
                </h2>
                <p className="mb-3 font-mono text-[8.5px] text-[#6A6E67]">
                  N. Sultana, A. Islam, K. Roy · Civil &amp; Env. Eng., HSTU
                </p>

                <div className="mb-3 overflow-hidden rounded border border-[#E5E3D9]">
                  <div className="flex justify-between bg-[#F4F3EC] px-2 py-1 font-mono text-[7px] font-semibold uppercase tracking-wider text-[#5A5E58]">
                    <span>Aquifer Depth</span>
                    <span>As (μg/L)</span>
                    <span>R² Fit</span>
                  </div>
                  <div className="divide-y divide-[#ECEAE2] bg-white font-mono text-[7.8px]">
                    <div className="flex justify-between px-2 py-1">
                      <span>18–30 m</span>
                      <span className="font-semibold text-[#156936]">41.2 ± 3.1</span>
                      <span>0.94</span>
                    </div>
                    <div className="flex justify-between px-2 py-1">
                      <span>31–60 m</span>
                      <span>19.8 ± 2.4</span>
                      <span>0.96</span>
                    </div>
                    <div className="flex justify-between px-2 py-1">
                      <span>61–95 m</span>
                      <span>4.6 ± 0.9</span>
                      <span>0.98</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-[7.8px] leading-[1.48] text-[#4C5049]">
                  <div>
                    <div className="mb-1 text-[7px] font-bold uppercase tracking-wider text-[#141614]">
                      3. Field Kinetics
                    </div>
                    <svg
                      viewBox="0 0 110 68"
                      className="h-auto w-full rounded border border-[#E5E3D9] bg-white p-1"
                    >
                      <line x1="12" y1="58" x2="102" y2="58" stroke="#C5C3B8" strokeWidth="0.8" />
                      <line x1="12" y1="8" x2="12" y2="58" stroke="#C5C3B8" strokeWidth="0.8" />
                      <rect x="20" y="20" width="12" height="38" fill="#156936" fillOpacity="0.85" rx="1" />
                      <rect x="38" y="31" width="12" height="27" fill="#156936" fillOpacity="0.6" rx="1" />
                      <rect x="56" y="42" width="12" height="16" fill="#156936" fillOpacity="0.4" rx="1" />
                      <rect x="74" y="49" width="12" height="9" fill="#156936" fillOpacity="0.25" rx="1" />
                      <path
                        d="M26 18 L44 29 L62 40 L80 47"
                        stroke="#141614"
                        strokeWidth="1.1"
                        fill="none"
                        strokeDasharray="2 2"
                      />
                    </svg>
                    <p className="mt-1 text-[7px] italic text-[#6A6E67]">
                      Fig. 4 — Seasonal sorption decay.
                    </p>
                  </div>
                  <div>
                    <div className="mb-1 text-[7px] font-bold uppercase tracking-wider text-[#141614]">
                      4. Discussion
                    </div>
                    <p>
                      Monsoon recharge dilutes shallow Fe-oxide desorption by 38%, validating
                      deep-well screening protocols across Dinajpur.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#E5E3D9] pt-2 font-mono text-[7.5px] text-[#6A6E67]">
                <span>DOI: 10.5281/hsturs.2026.03</span>
                <span className="text-[#156936]">CLICK TO INSPECT →</span>
              </div>
            </article>

            {/* CENTER PAPER (0deg, Front & Tallest) */}
            <article
              className="editorial-research-paper editorial-paper-center flex flex-col justify-between p-7"
              role="button"
              tabIndex={0}
              onClick={() => setActivePaper(PAPERS.center)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActivePaper(PAPERS.center);
                }
              }}
              aria-label="Inspect featured monograph on Reproducible Experimental Design"
            >
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-[#DEDCD2] pb-2 font-mono text-[9px] uppercase tracking-[0.14em] text-[#5A5E58]">
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#156936]" />
                    HSTURS MONOGRAPH SERIES
                  </span>
                  <span className="rounded bg-[#E5F0E8] px-1.5 py-0.5 text-[8px] font-semibold text-[#156936]">
                    PEER REVIEWED
                  </span>
                </div>

                <h2 className="mb-1.5 font-serif text-[23px] leading-[1.12] text-[#141614]">
                  Reproducible Experimental Design &amp; Causal Inference in Undergraduate Research
                </h2>
                <p className="mb-3.5 font-mono text-[9px] text-[#666A63]">
                  HSTU Research Society Curriculum Board · Vol. IV, 2026
                </p>

                <div className="mb-3.5 rounded border border-[#E2E0D6] bg-white p-2.5">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[7.5px] uppercase tracking-wider text-[#666A63]">
                    <span>Fig 1. Replication Rate Across Cohorts</span>
                    <span className="font-semibold text-[#156936]">+42.8% Gain</span>
                  </div>
                  <svg viewBox="0 0 240 82" className="h-auto w-full">
                    <line x1="18" y1="16" x2="230" y2="16" stroke="#EFECE3" strokeWidth="0.8" />
                    <line x1="18" y1="36" x2="230" y2="36" stroke="#EFECE3" strokeWidth="0.8" />
                    <line x1="18" y1="56" x2="230" y2="56" stroke="#EFECE3" strokeWidth="0.8" />
                    <line x1="18" y1="70" x2="230" y2="70" stroke="#C5C3B8" strokeWidth="1" />
                    <line x1="18" y1="8" x2="18" y2="70" stroke="#C5C3B8" strokeWidth="1" />
                    <path
                      d="M18 62 C 65 56, 115 36, 165 24 C 195 17, 215 14, 230 12 L 230 24 C 215 26, 195 30, 165 37 C 115 48, 65 64, 18 68 Z"
                      fill="#156936"
                      fillOpacity="0.12"
                    />
                    <path
                      d="M18 65 C 65 60, 115 42, 165 30 C 195 23, 215 20, 230 18"
                      fill="none"
                      stroke="#156936"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M18 65 C 75 62, 135 58, 230 52"
                      fill="none"
                      stroke="#8C9088"
                      strokeWidth="1.3"
                      strokeDasharray="4 3"
                    />
                    <circle cx="72" cy="54" r="2.5" fill="#156936" />
                    <circle cx="128" cy="39" r="2.5" fill="#156936" />
                    <circle cx="182" cy="26" r="2.5" fill="#156936" />
                    <circle cx="230" cy="18" r="3" fill="#141614" stroke="#FCFBF7" strokeWidth="1" />
                    <text
                      x="155"
                      y="14"
                      fontSize="7"
                      fill="#156936"
                      fontFamily="monospace"
                      fontWeight="600"
                    >
                      Pre-Registered
                    </text>
                    <text x="172" y="49" fontSize="6.5" fill="#7A7E77" fontFamily="monospace">
                      Unstructured
                    </text>
                  </svg>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[8.2px] leading-[1.52] text-[#3F433D]">
                  <div>
                    <div className="mb-1 text-[7.2px] font-bold uppercase tracking-wider text-[#141614]">
                      I. Open Science Protocol
                    </div>
                    <p>
                      Structured hypothesis registration, blinded peer review, and browser-native
                      Python &amp; R verification notebooks form the backbone of every HSTURS track.
                    </p>
                  </div>
                  <div>
                    <div className="mb-1 text-[7.2px] font-bold uppercase tracking-wider text-[#141614]">
                      II. Causal Estimator
                    </div>
                    <div className="mb-1.5 rounded border border-[#E2E0D6] bg-[#F4F3EC] px-2 py-1.5 text-center font-mono text-[8px] text-[#141614]">
                      τ̂ = E[Y(1) − Y(0) | X]
                    </div>
                    <p>
                      Verified cohorts demonstrate 91.2% manuscript readiness upon certificate
                      issuance.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#DEDCD2] pt-2.5 font-mono text-[8px] text-[#5A5E58]">
                <span>ISSN 2994-HSTURS · OPEN ACCESS</span>
                <span className="font-semibold text-[#156936]">INSPECT PAPER →</span>
              </div>
            </article>
          </div>
        </div>

        {/* 3. Bottom Center: Exactly Two Buttons ("Enter Academy" & "Verify") */}
        <div className="editorial-bottom-fade relative z-30 -mt-5 flex w-full shrink-0 flex-col items-center pt-5 sm:-mt-8 sm:pt-8">
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <EnterAcademyButton
              label="Enter Academy →"
              location="hero_primary"
              className="btn-editorial-primary inline-flex cursor-pointer items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-[-0.01em] disabled:opacity-60 sm:px-9 sm:py-3.5 sm:text-[15px]"
            />

            <Link
              href="/verify"
              className="btn-editorial-secondary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-[-0.01em] sm:px-9 sm:py-3.5 sm:text-[15px]"
            >
              <svg
                className="h-4 w-4 text-[#156936]"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 2.5l6 2.5v4.8c0 3.7-2.5 6.8-6 7.7-3.5-.9-6-4-6-7.7V5l6-2.5z" />
                <path d="M7.5 10.2l1.7 1.7 3.5-3.6" />
              </svg>
              <span>Verify</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Paper Abstract Inspector Modal */}
      {activePaper && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141614]/45 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePaper(null);
          }}
        >
          <div className="relative w-full max-w-lg rounded-2xl border border-[#DCDAD0] bg-[#FCFBF7] p-6 shadow-2xl sm:p-7">
            <button
              type="button"
              onClick={() => setActivePaper(null)}
              className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#666A63] hover:bg-[#ECEAE2] hover:text-[#141614]"
              aria-label="Close paper preview"
            >
              ✕
            </button>
            <div className="mb-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#156936]">
              {activePaper.track}
            </div>
            <h3 className="mb-2 font-serif text-2xl leading-tight text-[#141614] sm:text-3xl">
              {activePaper.title}
            </h3>
            <p className="mb-4 font-mono text-xs text-[#666A63]">{activePaper.authors}</p>
            <p className="mb-5 text-sm leading-relaxed text-[#353833]">{activePaper.abstract}</p>
            <div className="flex items-center justify-between border-t border-[#E5E3D9] pt-4">
              <span className="font-mono text-[11px] text-[#666A63]">{activePaper.doi}</span>
              <EnterAcademyButton
                label="Enter Academy →"
                location="hero_paper_modal"
                className="cursor-pointer rounded-full bg-[#141614] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#156936] disabled:opacity-60"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
