"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, isTextUIPart, isToolUIPart, getToolName, type UIMessage } from "ai";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUp,
  CircleHelp,
  Flame,
  Hourglass,
  ListTodo,
  RotateCcw,
  ShieldCheck,
  Square,
  X,
} from "lucide-react";
import Avatar, { type AvatarState } from "../Avatar";
import ChatMarkdown from "./ChatMarkdown";
import { useAuth } from "../../contexts/AuthContext";

/** Set by AuthContext after a successful login; opens the panel once. */
export const OPEN_AFTER_LOGIN_KEY = "itbot:open-after-login";

const SUGGESTIONS = [
  { text: "Number of tickets pending", icon: ListTodo },
  { text: "High Priority Tickets today", icon: Flame },
  { text: "Long Outstanding Ticket", icon: Hourglass },
  { text: "How to create ticket?", icon: CircleHelp },
];

const TOOL_LABELS: Record<string, string> = {
  getTicketStats: "Counting tickets",
  listTickets: "Looking through tickets",
  getTicketDetails: "Opening that ticket",
  listAssets: "Checking assets",
  listRequisitions: "Checking requisitions",
};

const HIDDEN_ON = ["/login", "/register"];

function messageText(message: UIMessage) {
  return message.parts.filter(isTextUIPart).map((p) => p.text).join("");
}

/** The error body is JSON from our API ({ message }) or plain text. */
function readableError(error: Error) {
  try {
    const parsed = JSON.parse(error.message);
    if (parsed?.message) return parsed.message as string;
  } catch {
    /* not JSON */
  }
  return error.message || "Something went wrong. Try again.";
}

export default function ChatSidebar() {
  const { user } = useAuth();
  const pathname = usePathname();
  const reduce = useReducedMotion();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [celebrate, setCelebrate] = useState(false);

  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/chat" }), []);
  const { messages, sendMessage, status, stop, error, setMessages, clearError, regenerate } =
    useChat({ transport });

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevStatus = useRef(status);

  const busy = status === "submitted" || status === "streaming";
  const visible = !!user && !HIDDEN_ON.includes(pathname);

  // Open once right after login.
  useEffect(() => {
    if (user && sessionStorage.getItem(OPEN_AFTER_LOGIN_KEY)) {
      sessionStorage.removeItem(OPEN_AFTER_LOGIN_KEY);
      setOpen(true);
    }
  }, [user]);

  // A new person must never see the previous person's conversation.
  useEffect(() => {
    if (!user) {
      setOpen(false);
      setMessages([]);
      setInput("");
    }
  }, [user, setMessages]);

  // On wide screens the page makes room for the panel (see globals.css).
  useEffect(() => {
    document.documentElement.dataset.chat = open && visible ? "open" : "closed";
  }, [open, visible]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 250);
  }, [open]);

  // Keep the latest message in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages, status, reduce]);

  // Smile when a reply finishes.
  useEffect(() => {
    if (prevStatus.current === "streaming" && status === "ready") {
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 1800);
      prevStatus.current = status;
      return () => clearTimeout(t);
    }
    prevStatus.current = status;
  }, [status]);

  const last = messages[messages.length - 1];
  const lastIsBot = last?.role === "assistant";
  const runningTool = lastIsBot
    ? last.parts.find(
        (p) => isToolUIPart(p) && (p.state === "input-streaming" || p.state === "input-available")
      )
    : undefined;
  const botHasText = lastIsBot && messageText(last).length > 0;
  const waiting = status === "submitted" || (status === "streaming" && (!lastIsBot || (!botHasText && !runningTool)));

  const avatarState: AvatarState = error
    ? "idle"
    : status === "submitted" || runningTool || (status === "streaming" && !botHasText)
      ? "thinking"
      : status === "streaming"
        ? "speaking"
        : celebrate
          ? "happy"
          : "idle";

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    clearError();
    sendMessage({ text: trimmed });
    setInput("");
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
    if (e.key === "Escape") setOpen(false);
  };

  // Grow the box with its text, up to a limit.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  const closeOnPhone = () => {
    if (window.matchMedia("(max-width: 1023px)").matches) setOpen(false);
  };

  if (!visible) return null;

  return (
    <>
      {/* Launcher */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="launcher"
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open IT Bot Assistant"
            className="itbot-launcher fixed bottom-5 right-5 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-cyan-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-cyan-400"
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 20 }}
            whileHover={reduce ? undefined : { y: -2 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 300, damping: 22 }}
          >
            <Avatar size={54} state="idle" glow={false} />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {open && (
          <motion.aside
            key="panel"
            role="complementary"
            aria-label="IT Bot Assistant chat"
            className="fixed inset-0 z-50 flex flex-col bg-white lg:inset-y-0 lg:left-auto lg:right-0 lg:w-[420px] lg:border-l lg:border-slate-200 lg:shadow-[-12px_0_40px_-24px_rgba(15,23,42,0.35)]"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
          >
            {/* Header */}
            <header className="flex items-center gap-3 bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-3 text-white">
              <div className="rounded-full bg-white/15 p-0.5">
                <Avatar size={40} state={avatarState} glow={false} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-tight">IT Bot Assistant</p>
                <p className="flex items-center gap-1.5 text-xs text-white/85" aria-live="polite">
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full ${busy ? "animate-pulse bg-yellow-300" : "bg-emerald-300"}`}
                  />
                  {busy ? "Thinking it over" : "Online and ready"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  stop();
                  setMessages([]);
                  clearError();
                }}
                disabled={messages.length === 0}
                aria-label="Start a new chat"
                title="New chat"
                className="itbot-icon-btn"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                title="Close"
                className="itbot-icon-btn"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            {/* Conversation */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <motion.div
                    initial={reduce ? false : { opacity: 0, scale: 0.85, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 200, damping: 18, delay: 0.1 }}
                  >
                    <Avatar size={148} state={avatarState} />
                  </motion.div>
                  <motion.h2
                    className="mt-3 text-[26px] font-semibold leading-tight tracking-tight text-slate-900"
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.4 }}
                  >
                    Hey, I&apos;m your IT Bot Assistant👋
                  </motion.h2>
                  <motion.p
                    className="mt-2 max-w-[30ch] text-[15px] leading-relaxed text-slate-500"
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.35, duration: 0.4 }}
                  >
                    {user?.name ? `${user.name.split(" ")[0]}, ask` : "Ask"} me about tickets,
                    assets or requests. I only see what your role can see.
                  </motion.p>
                </div>
              ) : (
                <ul className="space-y-5" aria-live="polite">
                  {messages.map((m) => (
                    <MessageRow key={m.id} message={m} onNavigate={closeOnPhone} />
                  ))}

                  {(waiting || runningTool) && (
                    <li className="flex items-start justify-end gap-2">
                      <div className="itbot-bubble flex items-center gap-2 px-4 py-3 text-sm text-slate-500">
                        {runningTool && isToolUIPart(runningTool) ? (
                          <>
                            <TypingDots />
                            <span>{TOOL_LABELS[getToolName(runningTool)] ?? "Working on it"}</span>
                          </>
                        ) : (
                          <TypingDots />
                        )}
                      </div>
                      <Avatar size={30} state={avatarState} glow={false} className="mt-0.5 shrink-0" />
                    </li>
                  )}

                  {error && (
                    <li className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      <p>{readableError(error)}</p>
                      <button
                        type="button"
                        onClick={() => {
                          clearError();
                          regenerate();
                        }}
                        className="mt-2 font-medium text-red-800 underline underline-offset-2 hover:no-underline"
                      >
                        Try again
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </div>

            {/* Suggestions */}
            <AnimatePresence>
              {messages.length === 0 && (
                <motion.div
                  className="px-4 pb-3"
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <p className="mb-2 text-xs text-slate-400">Try asking</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map(({ text, icon: Icon }, i) => (
                      <motion.button
                        key={text}
                        type="button"
                        onClick={() => send(text)}
                        className="itbot-chip"
                        initial={reduce ? false : { opacity: 0, y: 12 }}
                        animate={
                          reduce
                            ? { opacity: 1 }
                            : { opacity: 1, y: [0, -3, 0] }
                        }
                        transition={
                          reduce
                            ? undefined
                            : {
                                opacity: { delay: 0.45 + i * 0.08, duration: 0.3 },
                                y: {
                                  delay: 0.45 + i * 0.08,
                                  duration: 3 + i * 0.4,
                                  repeat: Infinity,
                                  ease: "easeInOut",
                                },
                              }
                        }
                        whileHover={reduce ? undefined : { scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                      >
                        <Icon className="h-4 w-4 text-cyan-600" aria-hidden />
                        {text}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input */}
            <form onSubmit={onSubmit} className="border-t border-slate-100 px-4 pb-4 pt-3">
              <div className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm transition focus-within:border-cyan-400 focus-within:ring-4 focus-within:ring-cyan-100">
                <label htmlFor="itbot-input" className="sr-only">
                  Message the IT Bot
                </label>
                <textarea
                  id="itbot-input"
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  placeholder="Ask me anything about IT tickets…"
                  maxLength={2000}
                  className="max-h-[140px] flex-1 resize-none bg-transparent py-1.5 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                {busy ? (
                  <button type="button" onClick={stop} aria-label="Stop the reply" className="itbot-send bg-slate-800 hover:bg-slate-900">
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="itbot-send bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                Answers use live data your role can see. The bot can&apos;t change anything.
              </p>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

function MessageRow({ message, onNavigate }: { message: UIMessage; onNavigate: () => void }) {
  const text = messageText(message);
  if (!text) return null;

  if (message.role === "user") {
    return (
      <motion.li
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="whitespace-pre-wrap pr-10 text-[15px] leading-relaxed text-slate-800"
      >
        {text}
      </motion.li>
    );
  }

  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start justify-end gap-2 pl-6"
    >
      <div className="itbot-bubble min-w-0 px-4 py-3 text-[15px] leading-relaxed text-slate-800">
        <ChatMarkdown text={text} onNavigate={onNavigate} />
      </div>
      <Avatar size={30} state="idle" glow={false} className="mt-0.5 shrink-0" />
    </motion.li>
  );
}

function TypingDots() {
  return (
    <span className="flex items-center gap-1" aria-label="The bot is typing">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="itbot-dot h-1.5 w-1.5 rounded-full bg-cyan-500"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  );
}
