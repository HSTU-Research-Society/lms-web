import { StarshipHero } from "@/components/StarshipHero";
import { EnterAcademyButton } from "@/components/EnterAcademyButton";

// Heavily Edge-cached public landing page (ISR every 1 hour)
export const revalidate = 3600;

export default function LandingPage() {
  return (
    <div>
      <StarshipHero />

      {/* SECTION 01: WHY RESEARCH MATTERS (60% Pure Canvas, Golden Ratio 1.618 : 1) */}
      <section id="why-research" className="bg-canvas py-28 sm:py-36">
        <div className="mx-auto max-w-6xl px-6">
          <div className="golden-split items-start">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-cobalt">
                01 · The Significance
              </p>
              <h2 className="phi-h2 mt-5 font-semibold text-ink">
                Memorizing answers builds obedience.{" "}
                <span className="font-serif font-normal italic text-cobalt">
                  Research builds the future.
                </span>
              </h2>
              <p className="mt-7 max-w-2xl text-base leading-[1.75] text-muted sm:text-lg">
                Textbooks only record what yesterday&apos;s scholars already settled. Real progress
                happens when a student learns to question assumptions, design clean experiments,
                read primary literature critically, and let evidence—not opinion—decide what is
                true.
              </p>
              <p className="mt-5 max-w-2xl text-base leading-[1.75] text-muted">
                Whether in climate science, biotechnology, artificial intelligence, or fundamental
                physics, institutions that cultivate genuine research culture author tomorrow&apos;s
                tools instead of merely importing them.
              </p>
            </div>

            <div className="space-y-8 border-t border-slate-200 pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-2">
              <div>
                <span className="font-mono text-xs text-warp-gold">I.</span>
                <h3 className="mt-1 text-base font-semibold text-ink">Clarity over noise</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Training the mind to separate rigorous signal from shallow speculation.
                </p>
              </div>
              <div>
                <span className="font-mono text-xs text-warp-gold">II.</span>
                <h3 className="mt-1 text-base font-semibold text-ink">
                  First-principles intuition
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Understanding why a theorem or model holds, rather than treating formulas as black
                  boxes.
                </p>
              </div>
              <div>
                <span className="font-mono text-xs text-warp-gold">III.</span>
                <h3 className="mt-1 text-base font-semibold text-ink">Contribution to humanity</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Moving from consuming knowledge to producing verifiable, peer-reviewed work.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 02: OUR ATTEMPT (30% Calm Slate Surface) */}
      <section className="border-y border-slate-200/80 bg-slate-surface py-28 sm:py-36">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cobalt">
              02 · Our Attempt
            </p>
            <h2 className="phi-h2 mt-5 font-semibold text-ink">
              A quiet, deliberate bridge from classroom theory to real scholarship.
            </h2>
            <p className="mt-6 text-base leading-[1.75] text-muted sm:text-lg">
              Most undergraduates want to do meaningful research—but are rarely taught how to
              formulate a hypothesis, model data mathematically, or write a manuscript that survives
              peer review.
            </p>
          </div>

          <div className="mt-16 grid gap-10 md:grid-cols-3">
            <div className="border-t-2 border-ink pt-6">
              <p className="font-mono text-xs text-muted">PILLAR 01</p>
              <h3 className="phi-h3 mt-3 font-semibold text-ink">Structured Curiosity</h3>
              <p className="mt-3 text-sm leading-[1.7] text-muted">
                Curated cohorts designed by HSTU Research Society mentors—guiding learners
                step-by-step from foundational intuition to independent inquiry.
              </p>
            </div>
            <div className="border-t-2 border-cobalt pt-6">
              <p className="font-mono text-xs text-cobalt">PILLAR 02</p>
              <h3 className="phi-h3 mt-3 font-semibold text-ink">Active Verification</h3>
              <p className="mt-3 text-sm leading-[1.7] text-muted">
                No passive binge-watching. Every module demands engagement through mathematical
                derivations, interactive simulations, and graded problem checks.
              </p>
            </div>
            <div className="border-t-2 border-warp-gold pt-6">
              <p className="font-mono text-xs text-muted">PILLAR 03</p>
              <h3 className="phi-h3 mt-3 font-semibold text-ink">Human Mentorship</h3>
              <p className="mt-3 text-sm leading-[1.7] text-muted">
                Real examiners review your lab reports, datasets, and research drafts—because true
                scholarship is forged through thoughtful critique.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 03: MINIMALIST CLOSING INVITATION */}
      <section className="bg-canvas py-28 sm:py-36">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            03 · Begin Your Cohort
          </p>
          <h2 className="phi-h2 mt-5 font-semibold text-ink">
            Ready to think like a researcher?
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-base leading-[1.7] text-muted">
            Access is granted by cohort invitation through HSTU Research Society. Sign in with your
            registered Google account to enter your active courses.
          </p>
          <div className="mt-10">
            <EnterAcademyButton
              label="Sign in with Google →"
              location="footer_cta"
              className="rounded-md bg-cobalt px-8 py-3.5 text-sm font-semibold tracking-wide text-white shadow-sm transition hover:bg-cobalt-hover disabled:opacity-60"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
