"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

/**
 * Converts LaTeX \( ... \) and \[ ... \] delimiters to $ ... $ and $$ ... $$
 * outside fenced code blocks so remark-math + KaTeX always render them.
 */
function normalizeMathDelimiters(raw: string): string {
  const parts = raw.split(/(```[\s\S]*?```)/g);
  return parts
    .map((part, idx) => {
      if (idx % 2 === 1) return part; // leave fenced code blocks untouched
      return part
        .replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => `$$\n${inner.trim()}\n$$`)
        .replace(/\\\((.+?)\\\)/g, (_m, inner: string) => `$${inner.trim()}$`);
    })
    .join("");
}

export function MarkdownKatex({ content }: { content: string }) {
  const normalized = normalizeMathDelimiters(content ?? "");

  return (
    <div className="markdown-katex space-y-4 text-[15px] leading-relaxed text-[#141614]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-6 border-b border-[#DCDAD0] pb-2 text-2xl font-bold tracking-tight text-[#141614] first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-6 text-xl font-bold tracking-tight text-[#141614] first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 text-lg font-semibold text-[#141614] first:mt-0">{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 className="mt-4 text-base font-semibold text-[#141614] first:mt-0">{children}</h4>
          ),
          p: ({ children }) => <p className="leading-relaxed text-[#262925]">{children}</p>,
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 pl-6 text-[#262925]">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 pl-6 text-[#262925]">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-[#156936] bg-[#F2F1EA]/70 px-4 py-2.5 italic text-[#3B3F39]">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-6 border-[#DCDAD0]" />,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#156936] underline underline-offset-2 hover:text-[#0F4F28]"
            >
              {children}
            </a>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-[#141614]">{children}</strong>
          ),
          pre: ({ children }) => (
            <pre className="overflow-x-auto rounded-xl border border-[#DCDAD0] bg-[#141614] p-4 font-mono text-xs leading-relaxed text-[#F7F7F2]">
              {children}
            </pre>
          ),
          code: ({ className, children }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return <code className={className}>{children}</code>;
            }
            return (
              <code className="rounded bg-[#ECEAE2] px-1.5 py-0.5 font-mono text-[0.86em] text-[#0F4F28]">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-xl border border-[#DCDAD0] bg-[#FCFBF7]">
              <table className="min-w-full divide-y divide-[#DCDAD0] text-left text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#F2F1EA] font-mono text-xs uppercase tracking-wider text-[#141614]">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-[#ECEAE2] bg-[#FCFBF7]">{children}</tbody>
          ),
          tr: ({ children }) => <tr className="transition hover:bg-[#F2F1EA]/50">{children}</tr>,
          th: ({ children }) => (
            <th className="px-4 py-2.5 font-semibold text-[#141614]">{children}</th>
          ),
          td: ({ children }) => (
            <td className="px-4 py-2.5 align-top text-[#262925]">{children}</td>
          )
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
