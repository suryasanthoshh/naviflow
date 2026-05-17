import { useState } from "react";
import { Calendar, CheckCircle2, Circle, Clock, GripVertical, Plus, Sparkles, Trash2, Utensils } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { api } from "@/lib/api";

const colorMap = {
  sky: "bg-sky-500", amber: "bg-amber-500", emerald: "bg-emerald-500",
  violet: "bg-violet-500", rose: "bg-rose-500", indigo: "bg-indigo-500", teal: "bg-teal-500",
};
const typeIcon = { food: Utensils, activity: Sparkles };

export default function Itinerary({ trip, onUpdate }) {
  const itinerary = trip.itinerary || [];
  const [showGen, setShowGen] = useState(itinerary.length === 0);
  const [drag, setDrag] = useState(null);
  const [gen, setGen] = useState({
    days: 3, style: "cultural", pace: "balanced", budget: 1000,
    interests: ["food", "history", "photography"],
  });
  const [busy, setBusy] = useState(false);

  const generate = async () => {
    setBusy(true);
    const { itinerary: newPlan } = await api.ai.itinerary({
      destination: trip.destination, ...gen,
    }).catch(() => ({ itinerary: [] }));
    setBusy(false);
    onUpdate({ itinerary: newPlan });
    setShowGen(false);
  };

  const toggleDone = (di, ai) => {
    const updated = itinerary.map((d, i) =>
      i === di ? { ...d, activities: d.activities.map((a, j) => j === ai ? { ...a, done: !a.done } : a) } : d
    );
    onUpdate({ itinerary: updated });
  };

  const removeActivity = (di, ai) => {
    const updated = itinerary.map((d, i) =>
      i === di ? { ...d, activities: d.activities.filter((_, j) => j !== ai) } : d
    );
    onUpdate({ itinerary: updated });
  };

  const addActivity = (di) => {
    const updated = itinerary.map((d, i) =>
      i === di ? { ...d, activities: [...d.activities, { id: crypto.randomUUID(), time: "12:00", title: "New activity", type: "activity", location: trip.destination, estimatedCost: 0, done: false }] } : d
    );
    onUpdate({ itinerary: updated });
  };

  const onDragStart = (di, ai) => setDrag({ di, ai });
  const onDrop = (di, ai) => {
    if (!drag) return;
    const next = itinerary.map((d) => ({ ...d, activities: [...d.activities] }));
    const [moved] = next[drag.di].activities.splice(drag.ai, 1);
    next[di].activities.splice(ai, 0, moved);
    setDrag(null);
    onUpdate({ itinerary: next });
  };

  const totalCost = itinerary.reduce(
    (s, d) => s + d.activities.reduce((t, a) => t + (a.estimatedCost || 0), 0), 0
  );

  return (
    <div className="bg-card border border-border rounded-2xl p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" /> AI Itinerary
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {itinerary.length} days · est. ${totalCost.toFixed(0)} in activities
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => setShowGen((v) => !v)}>
          {itinerary.length ? "Regenerate" : "Generate"}
        </Button>
      </div>

      {showGen && (
        <div className="bg-muted/50 rounded-xl p-4 mb-5 space-y-3 animate-slide-up">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Days</Label><Input type="number" min="1" max="30" value={gen.days} onChange={(e) => setGen({ ...gen, days: Number(e.target.value) })} /></div>
            <div><Label>Budget ($)</Label><Input type="number" value={gen.budget} onChange={(e) => setGen({ ...gen, budget: Number(e.target.value) })} /></div>
          </div>
          <div>
            <Label>Style</Label>
            <select className="w-full mt-1 px-3 py-2 bg-background border border-input rounded-lg text-sm" value={gen.style} onChange={(e) => setGen({ ...gen, style: e.target.value })}>
              {["luxury", "backpacking", "family", "adventure", "foodie", "romantic", "cultural"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <Label>Pace</Label>
            <div className="flex gap-2 mt-1">
              {["relaxed", "balanced", "packed"].map((p) => (
                <button key={p} type="button" onClick={() => setGen({ ...gen, pace: p })}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm border transition-colors ${gen.pace === p ? "bg-primary text-primary-foreground border-primary" : "bg-background border-input hover:bg-muted"}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label>Interests</Label>
            <div className="flex flex-wrap gap-2 mt-1">
              {["history", "art", "nature", "beach", "nightlife", "shopping", "photography", "hiking", "food", "music", "wellness"].map((i) => (
                <button key={i} type="button" onClick={() => setGen({ ...gen, interests: gen.interests.includes(i) ? gen.interests.filter((x) => x !== i) : [...gen.interests, i] })}
                  className={`px-3 py-1 rounded-full text-xs border transition-colors ${gen.interests.includes(i) ? "bg-accent text-accent-foreground border-accent" : "bg-background border-input hover:bg-muted"}`}>
                  {i}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={generate} disabled={busy} className="w-full">
            <Sparkles className="w-4 h-4" /> {busy ? "Generating..." : "Generate plan"}
          </Button>
        </div>
      )}

      {itinerary.length === 0 ? (
        <div className="text-center py-10 text-sm text-muted-foreground">
          <Calendar className="w-10 h-10 mx-auto mb-3 opacity-30" />
          No itinerary yet. Generate one with AI above.
        </div>
      ) : (
        <div className="space-y-6">
          {itinerary.map((day, di) => (
            <div key={day.id} className="border border-border rounded-xl overflow-hidden">
              <div className={`${colorMap[day.color] || "bg-primary"} px-4 py-2.5 text-white flex items-center justify-between`}>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold bg-white/20 px-2 py-0.5 rounded-full">Day {day.day}</span>
                  <span className="font-medium text-sm">{day.title}</span>
                </div>
                <span className="text-xs opacity-90">
                  ${day.activities.reduce((s, a) => s + (a.estimatedCost || 0), 0).toFixed(0)}
                </span>
              </div>
              <div className="p-3 space-y-2">
                {day.activities.map((a, ai) => {
                  const Icon = typeIcon[a.type] || Sparkles;
                  return (
                    <div key={a.id} draggable onDragStart={() => onDragStart(di, ai)}
                      onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(di, ai)}
                      className={`group flex items-center gap-3 p-2.5 rounded-lg border border-transparent hover:border-border hover:bg-muted/50 transition-all ${a.done ? "opacity-60" : ""}`}>
                      <GripVertical className="w-4 h-4 text-muted-foreground/40 cursor-grab opacity-0 group-hover:opacity-100" />
                      <button onClick={() => toggleDone(di, ai)}>
                        {a.done ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Circle className="w-4 h-4 text-muted-foreground" />}
                      </button>
                      <div className="text-xs text-muted-foreground font-mono w-12">{a.time}</div>
                      <Icon className={`w-4 h-4 ${a.type === "food" ? "text-amber-500" : "text-primary"}`} />
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${a.done ? "line-through" : ""}`}>{a.title}</p>
                        <p className="text-xs text-muted-foreground truncate">{a.location}</p>
                      </div>
                      <span className="text-xs text-muted-foreground">${a.estimatedCost}</span>
                      <button onClick={() => removeActivity(di, ai)} className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                <button onClick={() => addActivity(di)} className="w-full flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors">
                  <Plus className="w-3 h-3" /> Add activity
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
