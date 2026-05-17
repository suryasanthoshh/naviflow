import { useEffect, useState } from "react";
import { DollarSign, Plane, Hotel, Utensils, ShoppingBag, Compass, Car, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api } from "@/lib/api";

const CATEGORIES = [
  { key: "flights", label: "Flights", icon: Plane, color: "bg-sky-500" },
  { key: "hotels", label: "Hotels", icon: Hotel, color: "bg-violet-500" },
  { key: "food", label: "Food", icon: Utensils, color: "bg-amber-500" },
  { key: "shopping", label: "Shopping", icon: ShoppingBag, color: "bg-rose-500" },
  { key: "activities", label: "Activities", icon: Compass, color: "bg-emerald-500" },
  { key: "transport", label: "Transport", icon: Car, color: "bg-indigo-500" },
];

const CURRENCIES = ["USD", "EUR", "GBP", "JPY", "INR", "AUD", "CAD", "CHF", "SGD", "AED"];

export default function Budget({ trip, onUpdate }) {
  const budget = trip.budget || { currency: "USD", total: 0, categories: {} };
  const [convFrom, setConvFrom] = useState(budget.currency);
  const [convTo, setConvTo] = useState("EUR");
  const [convAmt, setConvAmt] = useState(100);
  const [conv, setConv] = useState(null);
  const [loading, setLoading] = useState(false);

  const totalSpent = CATEGORIES.reduce((s, c) => s + (Number(budget.categories?.[c.key]) || 0), 0);
  const remaining = (Number(budget.total) || 0) - totalSpent;
  const pct = budget.total > 0 ? Math.min(100, (totalSpent / budget.total) * 100) : 0;

  const setCategory = (key, value) => {
    onUpdate({
      budget: { ...budget, categories: { ...(budget.categories || {}), [key]: Number(value) || 0 } },
    });
  };

  const convert = async () => {
    setLoading(true);
    const r = await api.currency(convFrom, convTo, convAmt).catch(() => null);
    setLoading(false);
    setConv(r);
  };

  useEffect(() => {
    convert();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-2xl p-6 animate-fade-in">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-primary" /> Budget Tracker
          </h2>
          <div className="flex items-center gap-2">
            <select value={budget.currency} onChange={(e) => onUpdate({ budget: { ...budget, currency: e.target.value } })}
              className="text-xs bg-muted border border-border rounded-lg px-2 py-1">
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <Input type="number" value={budget.total || ""} onChange={(e) => onUpdate({ budget: { ...budget, total: Number(e.target.value) } })}
              placeholder="Total budget" className="w-32 h-8 text-sm" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="bg-muted rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="text-xl font-semibold">{budget.currency} {Number(budget.total || 0).toFixed(0)}</p>
          </div>
          <div className="bg-muted rounded-xl p-3">
            <p className="text-xs text-muted-foreground">Spent</p>
            <p className="text-xl font-semibold">{budget.currency} {totalSpent.toFixed(0)}</p>
          </div>
          <div className={`rounded-xl p-3 ${remaining < 0 ? "bg-destructive/10" : "bg-emerald-500/10"}`}>
            <p className="text-xs text-muted-foreground">Remaining</p>
            <p className={`text-xl font-semibold ${remaining < 0 ? "text-destructive" : "text-emerald-600"}`}>
              {budget.currency} {remaining.toFixed(0)}
            </p>
          </div>
        </div>

        <div className="w-full bg-muted rounded-full h-2 mb-6 overflow-hidden flex">
          {CATEGORIES.map((c) => {
            const v = Number(budget.categories?.[c.key]) || 0;
            const w = budget.total > 0 ? (v / budget.total) * 100 : 0;
            return w > 0 ? <div key={c.key} className={c.color} style={{ width: `${w}%` }} title={`${c.label}: ${v}`} /> : null;
          })}
        </div>

        <div className="space-y-2">
          {CATEGORIES.map((c) => {
            const Icon = c.icon;
            const v = Number(budget.categories?.[c.key]) || 0;
            const catPct = totalSpent > 0 ? (v / totalSpent) * 100 : 0;
            return (
              <div key={c.key} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                <div className={`w-8 h-8 rounded-lg ${c.color} bg-opacity-15 flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${c.color.replace("bg-", "text-")}`} />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{c.label}</span>
                    <span className="text-muted-foreground">{catPct.toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1">
                    <div className={`${c.color} h-1 rounded-full transition-all`} style={{ width: `${catPct}%` }} />
                  </div>
                </div>
                <Input type="number" value={v || ""} onChange={(e) => setCategory(c.key, e.target.value)}
                  placeholder="0" className="w-24 h-8 text-sm" />
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 animate-fade-in">
        <h2 className="font-semibold mb-4 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-primary" /> Currency Converter
        </h2>
        <div className="grid grid-cols-[1fr_auto_1fr_auto] gap-2 items-end">
          <div>
            <Input type="number" value={convAmt} onChange={(e) => setConvAmt(Number(e.target.value))} />
            <select value={convFrom} onChange={(e) => setConvFrom(e.target.value)}
              className="w-full mt-1 text-xs bg-muted border border-border rounded-lg px-2 py-1">
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <span className="text-muted-foreground mb-2">→</span>
          <div>
            <div className="h-9 px-3 rounded-md border border-input bg-muted/30 flex items-center text-sm font-medium">
              {conv?.converted != null ? conv.converted.toFixed(2) : "—"}
            </div>
            <select value={convTo} onChange={(e) => setConvTo(e.target.value)}
              className="w-full mt-1 text-xs bg-muted border border-border rounded-lg px-2 py-1">
              {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <Button size="sm" onClick={convert} disabled={loading}>Go</Button>
        </div>
        {conv?.rate && (
          <p className="text-xs text-muted-foreground mt-3">
            1 {convFrom} = {conv.rate.toFixed(4)} {convTo}
          </p>
        )}
      </div>
    </div>
  );
}
