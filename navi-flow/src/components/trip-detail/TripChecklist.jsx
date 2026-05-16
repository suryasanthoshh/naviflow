import { CheckSquare2, Square } from "lucide-react";

export default function TripChecklist({ trip, onUpdate }) {
  const checklist = trip.trip_checklist || [];
  const checked = checklist.filter((i) => i.checked).length;

  const toggle = (index) => {
    const updated = checklist.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    );
    onUpdate({ trip_checklist: updated });
  };

  if (checklist.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="font-semibold mb-2">Trip checklist</h2>
        <p className="text-sm text-muted-foreground">No checklist generated yet.</p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold">Trip checklist</h2>
        <span className="text-xs text-muted-foreground">
          {checked}/{checklist.length}
        </span>
      </div>

      <div className="w-full bg-muted rounded-full h-1.5 mb-4">
        <div
          className="bg-emerald-500 rounded-full h-1.5 transition-all duration-500"
          style={{ width: `${(checked / checklist.length) * 100}%` }}
        />
      </div>

      <div className="space-y-1">
        {checklist.map((item, i) => (
          <button
            key={i}
            onClick={() => toggle(i)}
            className="flex items-center gap-3 w-full text-left py-2 px-2 rounded-lg hover:bg-muted transition-colors"
          >
            {item.checked ? (
              <CheckSquare2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <Square className="w-4 h-4 text-muted-foreground shrink-0" />
            )}
            <span
              className={`text-sm ${item.checked ? "line-through text-muted-foreground" : ""}`}
            >
              {item.item}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
