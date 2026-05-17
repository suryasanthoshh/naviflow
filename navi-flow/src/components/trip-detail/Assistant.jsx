import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";

const SUGGESTIONS = [
  "Visa requirements?",
  "Local etiquette tips",
  "Hidden gems",
  "Safety advice",
  "Best food to try",
  "How to get around",
];

export default function Assistant({ trip, onUpdate }) {
  const [messages, setMessages] = useState(trip.chat || []);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (text) => {
    const msg = text ?? input.trim();
    if (!msg) return;
    const next = [...messages, { role: "user", content: msg, at: Date.now() }];
    setMessages(next);
    setInput("");
    setBusy(true);
    const { reply } = await api.ai.chat(msg, trip.id).catch(() => ({ reply: "Sorry, I had trouble responding." }));
    const final = [...next, { role: "assistant", content: reply, at: Date.now() }];
    setMessages(final);
    setBusy(false);
    onUpdate({ chat: final });
  };

  return (
    <div className="bg-card border border-border rounded-2xl flex flex-col h-[600px] animate-fade-in">
      <div className="p-5 border-b border-border flex items-center justify-between">
        <div>
          <h2 className="font-semibold flex items-center gap-2">
            <Bot className="w-4 h-4 text-primary" /> AI Travel Assistant
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">Ask anything about {trip.destination}</p>
        </div>
        <button onClick={() => { setMessages([]); onUpdate({ chat: [] }); }} className="text-xs text-muted-foreground hover:text-foreground">
          Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-3 scrollbar-thin">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <Sparkles className="w-10 h-10 text-primary/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-4">Hi! I'm your AI travel companion. Try:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)}
                  className="text-xs px-3 py-1.5 bg-accent text-accent-foreground rounded-full hover:bg-accent/80">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`flex gap-3 animate-slide-up ${m.role === "user" ? "flex-row-reverse" : ""}`}>
              <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground"}`}>
                {m.role === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>
              <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${m.role === "user" ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted rounded-tl-sm"}`}>
                {m.content}
              </div>
            </div>
          ))
        )}
        {busy && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center"><Bot className="w-3.5 h-3.5 text-accent-foreground" /></div>
            <div className="bg-muted px-4 py-2.5 rounded-2xl flex gap-1">
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-pulse" />
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-pulse" style={{ animationDelay: "0.15s" }} />
              <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-pulse" style={{ animationDelay: "0.3s" }} />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="p-4 border-t border-border flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about visas, food, hidden gems..."
          className="flex-1 px-4 py-2 bg-muted border border-input rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
        <Button type="submit" size="sm" disabled={busy || !input.trim()} className="rounded-full px-4">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}
