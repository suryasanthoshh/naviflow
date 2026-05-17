import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { MapPin, Calendar, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { format } from "date-fns";

export default function PublicTrip() {
  const { token } = useParams();
  const [trip, setTrip] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    api.share.get(token).then(setTrip).catch((e) => setErr(e.message));
  }, [token]);

  if (err) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">{err}</div>;
  if (!trip) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="text-primary w-5 h-5" />
            <span className="font-semibold tracking-tight">NaviFlow</span>
          </div>
          <span className="text-xs text-muted-foreground">Public itinerary</span>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{trip.title}</h1>
          <p className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
            <MapPin className="w-4 h-4" /> {trip.origin} → {trip.destination}
          </p>
          {trip.start_date && (
            <p className="text-muted-foreground text-sm flex items-center gap-2 mt-1">
              <Calendar className="w-4 h-4" /> {format(new Date(trip.start_date), "MMM d, yyyy")}
            </p>
          )}
        </div>

        {trip.itinerary?.length > 0 && (
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" /> Itinerary
            </h2>
            <div className="space-y-4">
              {trip.itinerary.map((day) => (
                <div key={day.id} className="border-l-2 border-primary/30 pl-4">
                  <h3 className="font-semibold text-sm mb-2">Day {day.day} · {day.title}</h3>
                  <ul className="space-y-1.5">
                    {day.activities.map((a) => (
                      <li key={a.id} className="text-sm flex gap-3">
                        <span className="text-muted-foreground font-mono">{a.time}</span>
                        <span>{a.title}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
