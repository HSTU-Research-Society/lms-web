"use client";

import { useState } from "react";
import { MarkdownKatex } from "@/components/MarkdownKatex";
import { trackEvent } from "@/lib/ga";

export interface SupportTopic {
  id: string;
  title: string;
  email: string;
  description: string;
}

interface SupportFormProps {
  topics: SupportTopic[];
  responseTime: string;
}

export function SupportForm({ topics, responseTime }: SupportFormProps) {
  const [selectedId, setSelectedId] = useState<string>(topics[0]?.id ?? "");
  const [senderName, setSenderName] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [copied, setCopied] = useState(false);

  const selectedTopic = topics.find((t) => t.id === selectedId) ?? topics[0];

  function buildEmailParts() {
    const to = selectedTopic?.email || "hstu.rs@gmail.com";
    const prefix = selectedTopic ? `[${selectedTopic.title}]` : "[Support]";
    const subject = customSubject.trim() ? `${prefix} ${customSubject.trim()}` : prefix;
    const header = senderName.trim() ? `From: ${senderName.trim()}\n\n` : "";
    const body = `${header}${message.trim()}`;
    return { to, subject, body };
  }

  function handleSendGmail(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    const { to, subject, body } = buildEmailParts();
    trackEvent("support_open_gmail", { topic: selectedTopic?.title ?? "general" });

    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      to,
      su: subject,
      body
    });
    const host = process.env.NEXT_PUBLIC_GMAIL_COMPOSE_HOST || "mail.google.com";
    const gmailUrl = `${window.location.protocol}//${host}/mail/?${params.toString()}`;

    window.open(gmailUrl, "_blank", "noopener,noreferrer");
  }

  function handleMailto() {
    const { to, subject, body } = buildEmailParts();
    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  }

  function handleCopy() {
    const { to, subject, body } = buildEmailParts();
    void navigator.clipboard.writeText(`To: ${to}\nSubject: ${subject}\n\n${body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <form onSubmit={handleSendGmail} className="space-y-7">
      {/* 1. Subject Header Selector */}
      <div className="space-y-3">
        <label className="block font-mono text-xs uppercase tracking-[0.16em] text-cobalt">
          01 · Choose a Subject Header
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          {topics.map((topic) => {
            const active = topic.id === selectedTopic?.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedId(topic.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  active
                    ? "border-cobalt bg-cobalt/[0.04] ring-1 ring-cobalt"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">{topic.title}</span>
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      active ? "bg-cobalt" : "border border-slate-300"
                    }`}
                  />
                </div>
                {topic.description && (
                  <p className="mt-1 text-xs leading-relaxed text-muted">{topic.description}</p>
                )}
                <p className="mt-2 font-mono text-[11px] text-cobalt">{topic.email}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Sender & Optional Subject Detail */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">Your Name</label>
          <input
            value={senderName}
            onChange={(e) => setSenderName(e.target.value)}
            placeholder="e.g. Sadiq Rahman"
            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink focus:border-cobalt focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-ink">
            Subject Detail (Optional)
          </label>
          <input
            value={customSubject}
            onChange={(e) => setCustomSubject(e.target.value)}
            placeholder="e.g. Issue with Module 2 Quiz"
            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm text-ink focus:border-cobalt focus:outline-none"
          />
        </div>
      </div>

      {/* 3. KaTeX-Supported Message Textbox */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="font-mono text-xs uppercase tracking-[0.16em] text-cobalt">
            02 · Your Message (Markdown &amp; KaTeX Supported)
          </label>
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-surface p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab("write")}
              className={
                tab === "write"
                  ? "rounded bg-white px-3 py-1 font-semibold text-ink shadow-2xs"
                  : "rounded px-3 py-1 text-muted hover:text-ink"
              }
            >
              Write
            </button>
            <button
              type="button"
              onClick={() => setTab("preview")}
              className={
                tab === "preview"
                  ? "rounded bg-white px-3 py-1 font-semibold text-cobalt shadow-2xs"
                  : "rounded px-3 py-1 text-muted hover:text-ink"
              }
            >
              KaTeX Preview
            </button>
          </div>
        </div>

        {tab === "write" ? (
          <textarea
            required
            rows={6}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={
              "Describe your question or issue...\n\nTip: You can include LaTeX math like $E = mc^2$ or block equations:\n$$\\int_0^1 x^2 \\, dx = \\frac{1}{3}$$"
            }
            className="w-full rounded-lg border border-slate-300 bg-white p-3.5 font-mono text-xs leading-relaxed text-ink focus:border-cobalt focus:outline-none"
          />
        ) : (
          <div className="min-h-[168px] rounded-lg border border-slate-200 bg-canvas p-4 text-sm text-ink">
            {message.trim() ? (
              <MarkdownKatex content={message} />
            ) : (
              <p className="text-xs italic text-muted">
                Nothing to preview yet. Switch to Write and type your message or LaTeX equations.
              </p>
            )}
          </div>
        )}
      </div>

      {/* 4. Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
        <p className="text-xs text-muted">{responseTime}</p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-ink transition hover:bg-slate-surface"
          >
            {copied ? "Copied!" : "Copy Text"}
          </button>
          <button
            type="button"
            onClick={handleMailto}
            className="rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-ink transition hover:bg-slate-surface"
          >
            Default Mail App
          </button>
          <button
            type="submit"
            className="rounded-md bg-cobalt px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-cobalt-hover"
          >
            Send via Gmail →
          </button>
        </div>
      </div>
    </form>
  );
}
