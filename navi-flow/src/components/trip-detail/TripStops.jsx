import { base44 } from "@/api/base44Client";
import { MapPin, CheckCircle2, Circle } from "lucide-react";

export default function TripStops({ trip, onUpdate }) {
  const stops = trip.stops || [];

  const toggleStop = (index) => {
    const updated = stops.map((s, i) =>
      i === index ? { ...s, visited: !s.visited, visited_at: !s.visited ? new Date().toISOString() : undefined } : s
    );
    const visited = updated.filter(s => s.visited).length;
    const progress = stops.length > 0 ? Math.round((visited / stops.length) * 100) : trip.progress_percent;
    onUpdate({ stops: updated, progress_percent: progress });
  };

  if (stops.length === 0) return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <h2 className="font-semibold mb-2">Stops</h2>
      <p className="text-sm text-muted-foreground">No stops added for this trip.</p>
    </div>
  );

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <h2 className="font-semibold mb-4">Stops</h2>
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-[9px] top-3 bottom-3 w-px bg-border" />
        <div className="space-y-1">
          {/* Origin */}
          <div className="flex items-center gap-3 py-2 pl-1">
            <div className="w-4 h-4 rounded-full bg-primary shrink-0 z-10" />
            <div>
              <p className="text-xs text-muted-foreground">From</p>
              <p className="text-sm font-medium">{trip.origin}</p>
            </div>
          </div>

          {stops.map((stop, i) => (
            <button key={i} onClick={() => trip.status === "active" && toggleStop(i)}
              className={`flex items-center gap-3 py-2 pl-1 w-full text-left rounded-lg ${trip.status === "active" ? "hover:bg-muted transition-colors" : ""}`}>
              <div className="shrink-0 z-10">
                {stop.visited
                  ? <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  : <Circle className="w-4 h-4 text-border" />}
              </div>
              <div>
                <p className={`text-sm font-medium ${stop.visited ? "line-through text-muted-foreground" : ""}`}>{stop.name}</p>
                {stop.address && <p className="text-xs text-muted-foreground">{stop.address}</p>}
                {stop.visited && stop.visited_at && (
                  <p className="text-xs text-emerald-600 mt-0.5">
                    Visited {new Date(stop.visited_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                )}
              </div>
            </button>
          ))}

          {/* Destination */}
          <div className="flex items-center gap-3 py-2 pl-1">
            <MapPin className="w-4 h-4 text-primary shrink-0 z-10" />
            <div>
              <p className="text-xs text-muted-foreground">To</p>
              <p className="text-sm font-medium">{trip.destination}</p>
            </div>
          </div>
        </div>
      </div>
      {trip.status === "active" && stops.length > 0 && (
        <p className="text-xs text-muted-foreground mt-4">Tap a stop to mark it as visited</p>
      )}
    </div>
  );
}