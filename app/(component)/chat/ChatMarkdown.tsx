"use client";

import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ChatMarkdownProps {
  text: string;
  /** Called when an in-app link is followed (e.g. to close the panel on phones). */
  onNavigate?: () => void;
}

/** Bot replies: markdown with in-app links routed through Next.js. */
export default function ChatMarkdown({ text, onNavigate }: ChatMarkdownProps) {
  return (
    <div className="chat-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href = "", children }) =>
            href.startsWith("/") ? (
              <Link href={href} onClick={onNavigate}>
                {children}
              </Link>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
          table: ({ children }) => (
            <div className="chat-md-table">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
