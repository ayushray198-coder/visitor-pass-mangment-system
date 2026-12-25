import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowUpRight, FiCheck, FiMinus, FiSend, FiX } from "react-icons/fi";
import { RiRobot2Line } from "react-icons/ri";
import { useAuth } from "../../context/AuthContext.jsx";
import { useChatMessage } from "../../hooks/chatbot/useChatMessage.js";

const publicSuggestions = [
  { label: "Find a company", to: "/organizations" },
  { label: "How do visits work?", prompt: "How do I request a visit?" },
  { label: "Sign in", to: "/login" },
];
const launcherTitle = Array.from("Need any help?");

const guestReply = (message) => {
  const normalized = message.toLowerCase();
  if (["request", "visit", "company", "organization", "apply", "find"].some((word) => normalized.includes(word))) {
    return "To request a visit, find the company in the organization directory, choose Request a visit, then sign in or create a visitor account. Add your reason and preferred date so the company can review it.";
  }
  return "Welcome to VisitFlow. Find the organization you want to visit, send a request with your purpose and preferred time, then track approval and your access pass from your visitor account.";
};

const greeting = (user) => user
  ? `Hi ${user.name?.split(" ")[0] || "there"}! I can help with VisitFlow. Ask about your ${user.role === "visitor" ? "visit request or pass" : "workspace activity"}, or choose a shortcut below.`
  : "Hi! I can show you how to find a company and request a visit. What would you like help with?";

const welcomeSuggestions = (user) => user?.role === "security"
  ? [{ label: "Check-in scanner", to: "/dashboard/check-in" }, { label: "Check-out scanner", to: "/dashboard/check-out" }]
  : user && user.role !== "visitor"
    ? [{ label: "Appointments", to: "/dashboard/appointments" }, { label: "Visitors", to: "/dashboard/visitors" }]
    : publicSuggestions.slice(0, 2);

export default function ChatWidget() {
  const { user } = useAuth();
  const mutation = useChatMessage();
  const [open, setOpen] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(() => [{ id: "welcome", role: "assistant", text: greeting(user), suggestions: welcomeSuggestions(user) }]);
  const listRef = useRef(null);
  const inputRef = useRef(null);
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
    if (open) {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [messages, open, mutation.isPending]);

  const send = async (value) => {
    const text = value.trim();
    if (!text || mutation.isPending) return;
    setDraft("");
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", text }]);
    if (!user) {
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: guestReply(text), suggestions: publicSuggestions }]);
      return;
    }
    try {
      const response = await mutation.mutateAsync(text);
      const result = response.data || response;
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: result.message, suggestions: result.suggestions || [] }]);
    } catch (error) {
      const description = error.response?.data?.message || "I couldn't reach the VisitFlow service. Please try again.";
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", text: description, retry: text }]);
    }
  };

  return <>
    {!open && <button type="button" onClick={() => setOpen(true)} aria-label="Open VisitFlow assistant: Need any help?" className={`chat-launcher group fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] right-4 z-[70] inline-flex min-h-[62px] items-center gap-3 rounded-2xl border border-indigo-200/15 bg-[#111827]/95 px-3 py-2 text-left text-white shadow-[0_16px_42px_rgba(2,6,23,.55),0_0_30px_rgba(79,70,229,.12)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-indigo-300/30 hover:bg-[#151d2d] hover:shadow-[0_22px_50px_rgba(2,6,23,.62),0_0_34px_rgba(79,70,229,.2)] sm:bottom-5 sm:right-5 ${isScrolling ? "chat-launcher--scrolling" : ""}`}>
      <span className="chat-launcher-icon relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-700 text-[22px] text-white shadow-lg shadow-indigo-950/50 ring-1 ring-white/10"><RiRobot2Line /><span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#111827] bg-emerald-400" /></span>
      <span aria-hidden={isScrolling} className="chat-launcher-copy pr-1"><span className="chat-launcher-title block text-[13px] font-semibold tracking-tight">{launcherTitle.map((character, index) => <span key={`${character}-${index}`} aria-hidden="true" className="chat-launcher-letter" style={{ "--intro-delay": `${index * 28}ms`, "--hide-delay": `${index * 12}ms`, "--show-delay": `${(launcherTitle.length - index) * 14}ms` }}>{character === " " ? "\u00a0" : character}</span>)}</span><span className="chat-launcher-subtitle mt-0.5 block text-[10px] text-slate-400">VisitFlow assistant</span></span>
      <span className="chat-launcher-sparkle pointer-events-none absolute -right-1 -top-1 h-2 w-2 rounded-full bg-indigo-300/70" />
    </button>}

    {open && <section aria-label="VisitFlow assistant" className="fixed inset-0 z-[80] flex flex-col overflow-hidden border border-white/10 bg-[#0b0f19] shadow-2xl shadow-black/50 sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(680px,calc(100dvh-2.5rem))] sm:w-[min(410px,calc(100vw-2.5rem))] sm:rounded-3xl">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.07] bg-[#101522] px-4 py-3.5 sm:px-5">
        <span className="relative grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500/25 to-violet-700/20 text-xl text-indigo-200 ring-1 ring-indigo-400/20"><RiRobot2Line /><span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#101522] bg-emerald-400" /></span>
        <div className="min-w-0 flex-1"><h2 className="text-sm font-semibold text-white">VisitFlow assistant</h2><p className="mt-0.5 text-[11px] text-slate-500">{user ? `${user.role} workspace help` : "Visit and account help"}</p></div>
        <button type="button" onClick={() => setOpen(false)} aria-label="Minimize chat" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/[0.06] hover:text-white"><FiMinus /></button>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/[0.06] hover:text-white"><FiX /></button>
      </header>

      <div ref={listRef} aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
        <div className="mx-auto mb-2 flex w-fit items-center gap-1.5 rounded-full border border-white/[0.06] bg-white/[0.025] px-3 py-1.5 text-[10px] text-slate-500"><FiCheck className="text-emerald-400" /> Role-aware VisitFlow help</div>
        {messages.map((message) => <article key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
          <div className={`max-w-[88%] ${message.role === "user" ? "items-end" : "items-start"}`}>
            <div className={`rounded-2xl px-3.5 py-3 text-[13px] leading-5 ${message.role === "user" ? "rounded-br-md bg-indigo-600 text-white" : "rounded-bl-md border border-white/[0.07] bg-white/[0.035] text-slate-200"}`}>{message.id === "welcome" ? greeting(user) : message.text}</div>
            {message.retry && <button type="button" onClick={() => send(message.retry)} className="mt-2 text-xs font-medium text-indigo-300 hover:text-white">Try again</button>}
            {(message.id === "welcome" ? welcomeSuggestions(user) : message.suggestions)?.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{(message.id === "welcome" ? welcomeSuggestions(user) : message.suggestions).map((suggestion) => suggestion.to
              ? <Link key={suggestion.label} onClick={() => setOpen(false)} to={suggestion.to} className="inline-flex items-center gap-1 rounded-full border border-indigo-300/15 bg-indigo-500/[0.06] px-3 py-1.5 text-[10px] font-medium text-indigo-200 transition hover:border-indigo-300/30 hover:bg-indigo-500/[0.12]">{suggestion.label}<FiArrowUpRight /></Link>
              : <button key={suggestion.label} type="button" onClick={() => send(suggestion.prompt)} disabled={mutation.isPending} className="rounded-full border border-white/[0.08] bg-white/[0.025] px-3 py-1.5 text-[10px] font-medium text-slate-300 transition hover:border-indigo-300/25 hover:bg-indigo-500/[0.08] disabled:opacity-50">{suggestion.label}</button>)}</div>}
          </div>
        </article>)}
        {mutation.isPending && <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-white/[0.07] bg-white/[0.035] px-4 py-3"><span className="chat-dot" /><span className="chat-dot chat-dot-delay-1" /><span className="chat-dot chat-dot-delay-2" /><span className="ml-1 text-[10px] text-slate-500">Checking VisitFlow…</span></div>}
      </div>

      <form onSubmit={(event) => { event.preventDefault(); void send(draft); }} className="shrink-0 border-t border-white/[0.07] bg-[#0d111c] p-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] sm:p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-white/[0.09] bg-[#080b14] p-1.5 pl-3 transition focus-within:border-white/20 focus-within:ring-0">
          <textarea ref={inputRef} rows={1} maxLength={500} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(draft); } }} placeholder="Ask about visits, requests, or passes…" aria-label="Message VisitFlow assistant" className="max-h-24 min-h-10 flex-1 resize-none bg-transparent py-2.5 text-xs text-white outline-none placeholder:text-slate-600" />
          <button type="submit" disabled={!draft.trim() || mutation.isPending} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"><FiSend /></button>
        </div>
        <p className="mt-2 px-1 text-[9px] text-slate-600">VisitFlow help · Don’t share passwords or one-time codes.</p>
      </form>
    </section>}
  </>;
}
