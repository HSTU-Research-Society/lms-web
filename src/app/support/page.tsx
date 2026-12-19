import { createClient } from "@/lib/supabase/server";
import { MarkdownKatex } from "@/components/MarkdownKatex";
import { SupportForm, type SupportTopic } from "@/components/SupportForm";

export const revalidate = 300;

const DEFAULT_TOPICS: SupportTopic[] = [
  {
    id: "enrollment",
    title: "Course Access & Enrollment",
    email: "hstu.rs@gmail.com",
    description: "Cohort invitations, missing courses, or Google Sign-In issues."
  },
  {
    id: "academic",
    title: "Lessons, Quizzes & Assignments",
    email: "hstu.rs@gmail.com",
    description: "Questions about readings, formulas, Google Forms scores, or Telegram submissions."
  },
  {
    id: "certificates",
    title: "Certificates & Verification",
    email: "hstu.rs@gmail.com",
    description: "Issues with downloading or verifying a completion certificate."
  }
];

export default async function SupportPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("support_settings")
    .select("page_title, intro_markdown, response_time, topics")
    .eq("id", 1)
    .maybeSingle();

  const pageTitle = data?.page_title || "Contact Support";
  const introMarkdown =
    data?.intro_markdown ||
    "Need help with a course, quiz, assignment, or certificate? Choose a subject header below and send us a message directly via Gmail. You can also format equations with LaTeX (e.g. $E = mc^2$).";
  const responseTime = data?.response_time || "We typically respond within 24 hours.";
  const topics: SupportTopic[] =
    Array.isArray(data?.topics) && data.topics.length > 0
      ? (data.topics as SupportTopic[])
      : DEFAULT_TOPICS;

  return (
    <div className="min-h-[80vh] bg-canvas py-14">
      <div className="mx-auto max-w-3xl space-y-8 px-6">
        <div className="border-b border-slate-200 pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-cobalt">Help Desk</p>
          <h1 className="phi-h2 mt-2 font-semibold text-ink">{pageTitle}</h1>
          <div className="mt-4 text-sm leading-relaxed text-muted">
            <MarkdownKatex content={introMarkdown} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <SupportForm topics={topics} responseTime={responseTime} />
        </div>
      </div>
    </div>
  );
}
