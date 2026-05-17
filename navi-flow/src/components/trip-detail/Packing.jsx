import { useState } from "react";
import { Backpack, CheckSquare2, Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";

export default function Packing({ trip, onUpdate }) {
  const list = trip.packing || [];
  const [busy, setBusy] = useState(false);
  const [climate, setClimate] = useState(trip.climate || "mild");

  const generate = async () => {
    setBusy(true);
    const days = Math.max(1, (trip.itinerary || []).length || 3);
    const { categories } = await api.ai.pack({
      destination: trip.destination, days, climate,
      activities: ((trip.itinerary || []).flatMap((d) => d.activities.map((a) => a.title.toLowerCase()))),
    }).catch(() => ({ categories: [] }));
    onUpdate({ packing: categories, climate });
    setBusy(false);
  };

  const toggle = (ci, ii) => {
    const next = list.map((c, i) =>
      i === ci ? { ...c, items: c.items.map((it, j) => j === ii ? { ...it, checked: !it.checked } : it) } : c
    );
    onUpdate({ packing: next });
  };

  const totalItems = list.reduce((s, c) => s + c.items.length, 0);
  const checked = list.reduce((s, c) => s + c.items.filter((i) => i.checked).length, 0);

  return (
    <div className="bg-card border border-border rounded-2xl p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold flex items-center gap-2">
            <Backpack className="w-4 h-4 text-primary" /> AI Packing List
          </h2>
          {totalItems > 0 && (
            <p className="text-xs text-muted-foreground mt-0.5">{checked}/{totalItems} packed</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <select value={climate} onChange={(e) => setClimate(e.target.value)}
            className="text-xs bg-muted border border-border rounded-lg px-2 py-1">
            {["mild", "cold", "hot", "tropical"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <Button size="sm" variant="outline" onClick={generate} disabled={busy}>
            <Sparkles className="w-3.5 h-3.5" /> {busy ? "Generating..." : list.length ? "Regenerate" : "Generate"}
          </Button>
        </div>
      </div>

      {totalItems > 0 && (
        <div className="w-full bg-muted rounded-full h-1.5 mb-5">
          <div className="bg-emerald-500 rounded-full h-1.5 transition-all" style={{ width: `${(checked / totalItems) * 100}%` }} />
        </div>
      )}

      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">Generate a smart packing list above.</p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {list.map((cat, ci) => (
            <div key={cat.category} className="bg-muted/40 rounded-xl p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">{cat.category}</h3>
              <div className="space-y-1">
                {cat.items.map((it, ii) => (
                  <button key={ii} onClick={() => toggle(ci, ii)}
                    className="flex items-center gap-2 w-full text-left py-1 px-2 rounded hover:bg-background transition-colors">
                    {it.checked ? <CheckSquare2 className="w-4 h-4 text-emerald-500" /> : <Square className="w-4 h-4 text-muted-foreground" />}
                    <span className={`text-sm ${it.checked ? "line-through text-muted-foreground" : ""}`}>{it.item}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
