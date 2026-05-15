import { Fuel, Clock, ExternalLink } from "lucide-react";

export default function TripOverview({ trip }) {
  const durationH = trip.estimated_duration_minutes ? Math.floor(trip.estimated_duration_minutes / 60) : null;
  const durationM = trip.estimated_duration_minutes ? trip.estimated_duration_minutes % 60 : null;

  const mapsUrl = trip.maps_import_url || `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(trip.origin)}&destination=${encodeURIComponent(trip.destination)}`;
  const wazeUrl = `https://waze.com/ul?ll=&navigate=yes&to=${encodeURIComponent(trip.destination)}`;
  const appleMapsUrl = `https://maps.apple.com/?daddr=${encodeURIComponent(trip.destination)}&dirflg=d`;

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <h2 className="font-semibold mb-5">Trip Overview</h2>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        {trip.estimated_fuel_cost && (
          <div className="bg-muted rounded-xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Fuel className="w-3.5 h-3.5" /> Fuel Cost
            </div>
            <p className="text-2xl font-semibold">${trip.estimated_fuel_cost.toFixed(0)}</p>
            {trip.estimated_distance_km && (
              <p className="text-xs text-muted-foreground mt-0.5">{trip.estimated_distance_km} km</p>
            )}
          </div>
        )}

        {trip.estimated_duration_minutes && (
          <div className="bg-muted rounded-xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              <Clock className="w-3.5 h-3.5" /> Duration
            </div>
            <p className="text-2xl font-semibold">{durationH}h {durationM}m</p>
            <p className="text-xs text-muted-foreground mt-0.5">Estimated</p>
          </div>
        )}

        {trip.status === "active" && (
          <div className="bg-muted rounded-xl p-4">
            <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
              Progress
            </div>
            <p className="text-2xl font-semibold">{trip.progress_percent || 0}%</p>
            <div className="w-full bg-background rounded-full h-1 mt-2">
              <div className="bg-primary h-1 rounded-full transition-all" style={{ width: `${trip.progress_percent || 0}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Navigation deeplinks */}
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Open in</p>
        <div className="flex flex-wrap gap-2">
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 px-3.5 py-2 bg-muted hover:bg-accent text-sm font-medium rounded-lg transition-colors">
            <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="" />
            Google Maps <ExternalLink className="w-3 h-3 ml-0.5 text-muted-foreground" />
          </a>
          <a href={wazeUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 px-3.5 py-2 bg-muted hover:bg-accent text-sm font-medium rounded-lg transition-colors">
            <span className="text-base">🗺️</span>
            Waze <ExternalLink className="w-3 h-3 ml-0.5 text-muted-foreground" />
          </a>
          <a href={appleMapsUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 px-3.5 py-2 bg-muted hover:bg-accent text-sm font-medium rounded-lg transition-colors">
            <span className="text-base">🍎</span>
            Apple Maps <ExternalLink className="w-3 h-3 ml-0.5 text-muted-foreground" />
          </a>
        </div>
      </div>
    </div>
  );
}