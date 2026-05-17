import { useEffect, useRef, useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";

const SUGGESTIONS = [
  "Best stops along this route?",
  "Where should I sleep on a multi-day drive?",
  "When should I leave to avoid traffic?",
  "What should I keep in the car?",
  "Are there scenic detours worth taking?",
  "Anything I should check on the car before leaving?",
];

export default function Copilot({ trip }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState("");
  const endRef = useRef(null);

  useEffect(() => {
    api.ai
      .chatHistory(trip.id)
      .then(setMessages)
      .catch(() => {});
  }, [trip.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const send = async (text) => {
    const msg = text ?? input.trim();
    if (!msg || busy) return;

    setInput("");
    setBusy(true);
    setStreaming("");
    const userMsg = { role: "user", content: msg, createdAt: Date.now() };
    setMessages((prev) => [...prev, userMsg]);

    let full = "";
    try {
      for await (const delta of api.ai.chatStream(trip.id, msg)) {
        full += delta;
        setStreaming(full);
      }
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: full, createdAt: Date.now() },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: e.message || "Co-pilot is having trouble right now. Try again in a minute.",
          createdAt: Date.now(),
        },
      ]);
    } finally {
      setStreaming("");
      setBusy(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl flex flex-col h-[600px] animate-fade-in">
      <div className="p-5 border-b border-border">
        <h2 className="font-semibold flex items-center gap-2">
          <Bot className="w-4 h-4 text-primary" /> Road Trip Co-pilot
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Routes, stops, driving, fuel, gear — for {trip.destination}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {messages.length === 0 && !streaming ? (
          <div className="text-center py-8">
            <Sparkles className="w-10 h-10 text-primary/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-4">Try one of these:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="text-xs px-3 py-1.5 bg-accent text-accent-foreground rounded-full hover:bg-accent/80"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              <Message key={i} role={m.role} content={m.content} />
            ))}
            {streaming && <Message role="assistant" content={streaming} streaming />}
          </>
        )}
        <div ref={endRef} />
      </div>

      <div className="p-4 border-t border-border flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKey}
          disabled={busy}
          placeholder="Ask about your route, stops, fuel…"
          className="flex-1 px-3 py-2 bg-background border border-input rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <Button onClick={() => send()} disabled={busy || !input.trim()} size="sm">
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

const Message = ({ role, content, streaming }) => (
  <div className={`flex gap-3 ${role === "user" ? "flex-row-reverse" : ""}`}>
    <div
      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
        role === "user"
          ? "bg-primary text-primary-foreground"
          : "bg-accent text-accent-foreground"
      }`}
    >
      {role === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
    </div>
    <div
      className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap ${
        role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
      }`}
    >
      {content}
      {streaming && <span className="animate-pulse">▌</span>}
    </div>
  </div>
);
