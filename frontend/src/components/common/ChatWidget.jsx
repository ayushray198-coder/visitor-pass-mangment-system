import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowUpRight,
  FiCornerDownLeft,
  FiPlus,
  FiSend,
  FiShield,
  FiX,
} from "react-icons/fi";
import { RiRobot2Line } from "react-icons/ri";
import { useAuth } from "../../context/AuthContext.jsx";
import { useChatMessage } from "../../hooks/chatbot/useChatMessage.js";

const publicSuggestions = [
  { label: "Find an organization", to: "/organizations" },
  { label: "How do visits work?", prompt: "How do I request a visit?" },
  { label: "Create an account", to: "/signup" },
];

const launcherTitle = Array.from("Need any help?");
const messageId = () => globalThis.crypto?.randomUUID?.()
  || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const greeting = (user) => {
  const name = user?.name?.trim().split(/\s+/)[0];
  if (!user) return "Hi, I'm Flow. I can guide you through creating an account, finding a company, requesting a visit, and understanding your pass.";
  const helpArea = user.role === "visitor" ? "your account, visit requests, and passes" : "your workspace, visitors, and access flow";
  return `Hi${name ? ` ${name}` : ""}, I'm Flow. I can help with ${helpArea}. Ask me anything or start with a shortcut.`;
};

const welcomeSuggestions = (user) => {
  if (!user) return publicSuggestions;
  if (user.role === "visitor") {
    return [
      { label: "Find a company", to: "/organizations" },
      { label: "Request status", prompt: "Show my visit request status" },
      { label: "My passes", prompt: "Show my pass status" },
    ];
  }
  if (user.role === "security") {
    return [
      { label: "Check in", to: "/dashboard/check-in" },
      { label: "Check out", to: "/dashboard/check-out" },
      { label: "Access logs", to: "/dashboard/check-logs" },
    ];
  }
  if (user.role === "admin") {
    return [
      { label: "Appointments", to: "/dashboard/appointments" },
      { label: "Visitors", to: "/dashboard/visitors" },
      { label: "Manage staff", to: "/dashboard/manage-users" },
    ];
  }
  return [
    { label: "Appointments", to: "/dashboard/appointments" },
    { label: "Visitors", to: "/dashboard/visitors" },
    { label: "Passes", prompt: "Show pass status" },
  ];
};

const welcomeMessage = (user) => ({
  id: "welcome",
  role: "assistant",
  text: greeting(user),
  suggestions: welcomeSuggestions(user),
  createdAt: Date.now(),
});

const timeLabel = (timestamp) => new Date(timestamp).toLocaleTimeString([], {
  hour: "numeric",
  minute: "2-digit",
});

function ChatWidgetSession({ user }) {
  const mutation = useChatMessage();
  const [open, setOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [draft, setDraft] = useState("");
  const [assistantMode, setAssistantMode] = useState("");
  const [messages, setMessages] = useState(() => [welcomeMessage(user)]);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const dialogRef = useRef(null);
  const launcherRef = useRef(null);
  const wasOpen = useRef(false);
  const scrollingRef = useRef(false);

  useEffect(() => {
    if (open) return undefined;
    let idleTimer;
    const onScroll = () => {
      if (!scrollingRef.current) {
        scrollingRef.current = true;
        setIsScrolling(true);
      }
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        scrollingRef.current = false;
        setIsScrolling(false);
      }, 620);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.clearTimeout(idleTimer);
      scrollingRef.current = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      if (wasOpen.current) launcherRef.current?.focus();
      wasOpen.current = false;
      return undefined;
    }

    wasOpen.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const elements = [...(dialogRef.current?.querySelectorAll(
        'button:not(:disabled), textarea:not(:disabled), a[href]',
      ) || [])];
      if (!elements.length) return;
      const first = elements[0];
      const last = elements.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [messages, open, mutation.isPending]);

  const resetConversation = () => {
    setMessages([welcomeMessage(user)]);
    setDraft("");
    setAssistantMode("");
  };

  const send = async (value, { retry = false } = {}) => {
    const text = value.trim();
    if (!text || mutation.isPending) return;
    if (!retry) {
      setDraft("");
      setMessages((current) => [...current, {
        id: messageId(),
        role: "user",
        text,
        createdAt: Date.now(),
      }]);
    }

    try {
      const history = messages
        .filter((item) => item.id !== "welcome" && !item.retry && ["assistant", "user"].includes(item.role))
        .slice(-8)
        .map(({ role, text: previousText }) => ({ role, text: previousText }));
      const response = await mutation.mutateAsync({ message: text, history, isGuest: !user });
      const result = response.data || response;
      setAssistantMode(result.mode || "gemini");
      setMessages((current) => [...current, {
        id: messageId(),
        role: "assistant",
        text: result.message || "I couldn't find an answer for that. Try one of the shortcuts below.",
        suggestions: result.suggestions || welcomeSuggestions(user),
        createdAt: Date.now(),
      }]);
    } catch (error) {
      const timedOut = error.code === "ECONNABORTED" || error.code === "ETIMEDOUT";
      const aiUnavailable = error.response?.data?.code === "CHATBOT_AI_UNAVAILABLE";
      const description = timedOut || aiUnavailable
        ? "Flow is taking longer than expected. Please try again shortly."
        : error.response?.data?.message || "I couldn't reach VisitFlow just now. Check your connection and try again.";
      setAssistantMode("unavailable");
      setMessages((current) => [...current, {
        id: messageId(),
        role: "assistant",
        text: description,
        retry: text,
        createdAt: Date.now(),
      }]);
    }
  };

  return <>
    {!open && <button
      ref={launcherRef}
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Open VisitFlow assistant"
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-controls="visitflow-chat-dialog"
      className={`chat-launcher group fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-4 z-[70] inline-flex min-h-[62px] items-center gap-3 rounded-2xl border border-indigo-200/15 bg-[#111827]/95 px-3 py-2 text-left text-white shadow-[0_16px_42px_rgba(2,6,23,.55),0_0_30px_rgba(79,70,229,.12)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-indigo-300/30 hover:bg-[#151d2d] hover:shadow-[0_22px_50px_rgba(2,6,23,.62),0_0_34px_rgba(79,70,229,.2)] sm:bottom-5 sm:right-5 ${isScrolling ? "chat-launcher--scrolling" : ""}`}
    >
      <span className="chat-launcher-icon relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 text-[22px] text-white shadow-lg shadow-indigo-950/50 ring-1 ring-white/10">
        <RiRobot2Line />
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#111827] bg-emerald-400" />
      </span>
      <span aria-hidden="true" className="chat-launcher-copy pr-1">
        <span className="chat-launcher-title block text-[13px] font-semibold tracking-tight">
          {launcherTitle.map((character, index) => <span
            key={`${character}-${index}`}
            className="chat-launcher-letter"
            style={{
              "--intro-delay": `${index * 28}ms`,
              "--hide-delay": `${index * 12}ms`,
              "--show-delay": `${(launcherTitle.length - index) * 14}ms`,
            }}
          >{character === " " ? "\u00a0" : character}</span>)}
        </span>
        <span className="chat-launcher-subtitle mt-0.5 block text-[10px] text-slate-400">VisitFlow concierge</span>
      </span>
      <span aria-hidden="true" className="chat-launcher-sparkle pointer-events-none absolute -right-1 -top-1 h-2 w-2 rounded-full bg-indigo-300/70" />
    </button>}

    {open && <section
      id="visitflow-chat-dialog"
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="visitflow-chat-title"
      className="fixed inset-0 z-[80] flex flex-col overflow-hidden border border-white/10 bg-[#080c15]/95 shadow-2xl shadow-black/60 backdrop-blur-2xl sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(700px,calc(100dvh-2.5rem))] sm:w-[min(430px,calc(100vw-2.5rem))] sm:rounded-[28px]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-64 w-64 rounded-full bg-indigo-600/[0.12] blur-[90px]" />
      <header className="relative flex shrink-0 items-center gap-3 border-b border-white/[0.07] bg-[#101522]/90 px-4 py-4 sm:px-5">
        <span className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-indigo-400/25 to-violet-700/25 text-xl text-indigo-100 ring-1 ring-indigo-300/20 shadow-lg shadow-indigo-950/30">
          <RiRobot2Line />
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#101522] bg-emerald-400" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 id="visitflow-chat-title" className="text-sm font-semibold tracking-tight text-white">Flow assistant</h2>
            <span className={`rounded-full border px-2 py-0.5 text-[9px] font-medium ${assistantMode === "unavailable" ? "border-amber-300/15 bg-amber-300/[0.06] text-amber-200" : "border-emerald-300/15 bg-emerald-300/[0.06] text-emerald-200"}`}>
              {assistantMode === "gemini" ? "AI powered" : assistantMode === "unavailable" ? "AI unavailable" : "Ready"}
            </span>
          </div>
          <p className="mt-1 truncate text-[10px] text-slate-500">{user ? `${user.role} workspace guide` : "Your VisitFlow guide"}</p>
        </div>
        {messages.length > 1 && <button
          type="button"
          onClick={resetConversation}
          aria-label="Start a new chat"
          title="New chat"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.06] text-slate-400 transition hover:border-indigo-300/20 hover:bg-indigo-400/[0.08] hover:text-indigo-100"
        ><FiPlus /></button>}
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close chat"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.06] text-slate-400 transition hover:border-white/15 hover:bg-white/[0.06] hover:text-white"
        ><FiX /></button>
      </header>

      <div className="relative flex shrink-0 items-center justify-between border-b border-white/[0.045] bg-white/[0.015] px-4 py-2.5 sm:px-5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-400"><FiShield className="text-emerald-300" />{user ? "Private account guidance" : "Public VisitFlow help"}</span>
        <span className="text-[9px] text-slate-600">Never share passwords or OTPs</span>
      </div>

      <div ref={listRef} aria-live="polite" aria-relevant="additions text" className="relative min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5">
        {messages.map((message) => <article key={message.id} className={`flex gap-2.5 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
          {message.role === "assistant" && <span aria-hidden="true" className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-indigo-300/10 bg-indigo-400/[0.08] text-xs text-indigo-200"><RiRobot2Line /></span>}
          <div className={`flex max-w-[84%] flex-col ${message.role === "user" ? "items-end" : "items-start"}`}>
            <div className={`rounded-[20px] px-3.5 py-3 text-[12px] leading-[1.65] shadow-sm sm:text-[12.5px] ${message.role === "user" ? "rounded-br-md bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-indigo-950/20" : "rounded-bl-md border border-white/[0.07] bg-[#111827]/90 text-slate-200 shadow-black/10"}`}>
              <p className="whitespace-pre-wrap">{message.id === "welcome" ? greeting(user) : message.text}</p>
            </div>
            <div className={`mt-1.5 flex items-center gap-1.5 px-1 text-[9px] text-slate-600 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
              <span>{message.role === "user" ? "You" : "Flow"}</span>
              <span aria-hidden="true" className="h-0.5 w-0.5 rounded-full bg-slate-700" />
              <time dateTime={new Date(message.createdAt).toISOString()}>{timeLabel(message.createdAt)}</time>
            </div>
            {message.retry && <button
              type="button"
              onClick={() => void send(message.retry, { retry: true })}
              disabled={mutation.isPending}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold text-indigo-300 transition hover:bg-indigo-400/[0.08] hover:text-white disabled:opacity-50"
            ><FiCornerDownLeft /> Try again</button>}
            {message.suggestions?.length > 0 && <div className="mt-2.5 flex flex-wrap gap-1.5">
              {message.suggestions.map((suggestion) => suggestion.to
                ? <Link
                  key={`${message.id}-${suggestion.label}`}
                  onClick={() => setOpen(false)}
                  to={suggestion.to}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-indigo-300/15 bg-indigo-500/[0.055] px-2.5 py-1.5 text-[10px] font-medium text-indigo-100 transition hover:border-indigo-300/30 hover:bg-indigo-500/[0.12]"
                >{suggestion.label}<FiArrowUpRight className="text-[10px] text-indigo-300" /></Link>
                : <button
                  key={`${message.id}-${suggestion.label}`}
                  type="button"
                  onClick={() => void send(suggestion.prompt)}
                  disabled={mutation.isPending || !suggestion.prompt}
                  className="min-h-8 rounded-xl border border-white/[0.08] bg-white/[0.025] px-2.5 py-1.5 text-[10px] font-medium text-slate-300 transition hover:border-indigo-300/25 hover:bg-indigo-500/[0.08] hover:text-white disabled:opacity-50"
                >{suggestion.label}</button>)}
            </div>}
          </div>
        </article>)}
        {mutation.isPending && <div className="flex items-center gap-2.5" role="status" aria-label="Flow is preparing a reply">
          <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-indigo-300/10 bg-indigo-400/[0.08] text-xs text-indigo-200"><RiRobot2Line /></span>
          <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-white/[0.07] bg-[#111827]/90 px-3.5 py-3">
            <span className="chat-dot" /><span className="chat-dot chat-dot-delay-1" /><span className="chat-dot chat-dot-delay-2" />
            <span className="ml-1 text-[10px] text-slate-500">Working through your question...</span>
          </div>
        </div>}
      </div>

      <form onSubmit={(event) => { event.preventDefault(); void send(draft); }} className="relative shrink-0 border-t border-white/[0.07] bg-[#0b0f19]/95 p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] sm:p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-white/[0.09] bg-[#080b14] p-1.5 pl-3 transition focus-within:border-indigo-300/35 focus-within:shadow-[0_0_0_3px_rgba(99,102,241,.08)]">
          <textarea
            ref={inputRef}
            rows={1}
            maxLength={500}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void send(draft);
              }
            }}
            placeholder="Ask about visits, requests, or passes..."
            aria-label="Message Flow assistant"
            className="max-h-24 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-xs text-white outline-none placeholder:text-slate-600"
          />
          <button
            type="submit"
            disabled={!draft.trim() || mutation.isPending}
            aria-label="Send message"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-lg shadow-indigo-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          ><FiSend /></button>
        </div>
        <div className="mt-2 flex items-center justify-between px-1">
          <p className="text-[9px] text-slate-600">Press Enter to send; Shift + Enter for a new line.</p>
          {draft.length > 380 && <span className="text-[9px] text-slate-500">{draft.length}/500</span>}
        </div>
      </form>
    </section>}
  </>;
}

export default function ChatWidget() {
  const { user } = useAuth();
  const identity = user ? `${user.id || user._id}:${user.role}` : "guest";
  return <ChatWidgetSession key={identity} user={user} />;
}
