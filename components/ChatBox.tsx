import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Loader2, Sparkles } from "lucide-react";
import { CHAT_WIDGET_VISIBLE_KEY, fetchSiteSetting } from "../lib/siteSettings";

interface ChatMessage {
  role: "user" | "bot";
  text: string;
}

const GREETING: ChatMessage = {
  role: "bot",
  text:
    "Assalamu Alaikum! I'm here to help with questions about our spiritual services, store products, or Istikhara requests. How can I help you today?",
};

type ChatMode = "closed" | "widget" | "fullpage";

export default function ChatBox() {
  const [mode, setMode] = useState<ChatMode>("closed");
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  // Defaults to visible — admin-controlled from Appearance settings — so
  // the chat widget behaves exactly as before for every visitor until an
  // admin explicitly turns it off, and fails open if the setting can't be
  // read at all (table not migrated yet, network hiccup, etc.).
  const [visible, setVisible] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSiteSetting(CHAT_WIDGET_VISIBLE_KEY, true).then(setVisible);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, mode]);

  // Lets other parts of the site (the "Chat With Us" item under the Contact
  // Us menu in Header.tsx) open this as a full-page popup, separate from the
  // small widget opened by clicking the floating icon. Doesn't fire while
  // the widget is admin-disabled, since there'd be nothing to open.
  useEffect(() => {
    if (!visible) return;
    const handleOpenRequest = () => setMode("fullpage");
    window.addEventListener("open-live-chat", handleOpenRequest);
    return () => window.removeEventListener("open-live-chat", handleOpenRequest);
  }, [visible]);

  if (!visible) return null;

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const nextMessages = [...messages, { role: "user" as const, text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          { role: "bot", text: data?.message || "Sorry, something went wrong. Please try again or contact us on WhatsApp." },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: "bot", text: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "I couldn't connect just now. Please check your connection or reach us on WhatsApp." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const messageList = (
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-slate-50">
      {messages.map((m, i) => (
        <div
          key={i}
          className={`max-w-[85%] text-sm leading-relaxed px-3.5 py-2.5 rounded-2xl ${
            m.role === "user"
              ? "ml-auto bg-[#9e164a] text-white rounded-br-sm"
              : "mr-auto bg-white border border-slate-200 text-slate-700 rounded-bl-sm"
          }`}
        >
          {m.text}
        </div>
      ))}
      {loading && (
        <div className="mr-auto bg-white border border-slate-200 text-slate-400 text-sm px-3.5 py-2.5 rounded-2xl rounded-bl-sm flex items-center gap-2">
          <Loader2 size={14} className="animate-spin" />
          Typing…
        </div>
      )}
    </div>
  );

  const inputForm = (
    <form onSubmit={sendMessage} className="shrink-0 border-t border-slate-100 p-2.5 flex items-center gap-2 bg-white">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Type your question…"
        className="flex-1 min-w-0 text-sm px-3.5 py-2.5 rounded-full border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#9e164a]/30"
      />
      <button
        type="submit"
        disabled={loading || !input.trim()}
        className="shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-[#9e164a] text-white hover:bg-[#7d1139] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        aria-label="Send message"
      >
        <Send size={16} />
      </button>
    </form>
  );

  return (
    <>
      {/* Full-page popup — opened only via "Chat With Us" in the Contact Us menu */}
      {mode === "fullpage" && (
        <div
          className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-0 sm:p-6"
          onClick={() => setMode("closed")}
        >
          <div
            className="relative w-full h-full sm:h-[85vh] sm:max-w-2xl bg-white sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#9e164a] px-5 py-4 flex items-center gap-3 shrink-0">
              <Sparkles size={18} className="text-[#ffd4df]" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold uppercase tracking-wide text-white">Live Chat</p>
                <p className="text-xs text-white/70 -mt-0.5">Improveaura Assistant</p>
              </div>
              <button
                onClick={() => setMode("closed")}
                className="text-white/80 hover:text-white transition-colors"
                aria-label="Close chat"
              >
                <X size={22} />
              </button>
            </div>
            {messageList}
            {inputForm}
          </div>
        </div>
      )}

      {/* Small widget popup — opened by clicking the floating chat icon */}
      {mode === "widget" && (
        <div className="fixed inset-0 z-40 sm:hidden" onClick={() => setMode("closed")} />
      )}

      <div className="fixed bottom-4 left-4 sm:bottom-6 sm:left-6 z-50 flex flex-col items-start gap-3">
        {mode === "widget" && (
          <div className="relative w-[calc(100vw-2.5rem)] sm:w-80 max-w-[340px] h-[440px] max-h-[65vh] rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 overflow-hidden flex flex-col animate-fade-in">
            {/* Header */}
            <div className="bg-[#9e164a] px-4 py-3 flex items-center gap-2 shrink-0">
              <Sparkles size={15} className="text-[#ffd4df]" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-white">
                  Live Chat
                </p>
                <p className="text-[10px] text-white/70 -mt-0.5">Improveaura Assistant</p>
              </div>
              <button
                onClick={() => setMode("closed")}
                className="text-white/80 hover:text-white transition-colors"
                aria-label="Close chat"
              >
                <X size={18} />
              </button>
            </div>

            {messageList}
            {inputForm}
          </div>
        )}

        {/* Chat FAB + "Live Chat" tag */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode((m) => (m === "widget" ? "closed" : "widget"))}
            aria-label="Open chat assistant"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-spirit-900 shadow-xl hover:bg-spirit-800 active:scale-95 transition-all duration-200 ring-4 ring-white cursor-pointer"
          >
            {mode === "widget" ? <X size={20} className="text-white" /> : <MessageCircle size={20} className="text-white" />}
          </button>
          {mode !== "widget" && (
            <span className="hidden sm:inline-flex items-center gap-1.5 bg-white text-spirit-900 text-xs font-bold px-3 py-1.5 rounded-full shadow-lg ring-1 ring-black/5 animate-fade-in whitespace-nowrap">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live Chat
            </span>
          )}
        </div>
      </div>
    </>
  );
}
