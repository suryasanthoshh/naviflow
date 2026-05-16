import { Clock, ExternalLink, Fuel } from "lucide-react";

export default function TripOverview({ trip }) {
  const duration = trip.estimated_duration_minutes;
  const mapsUrl =
    trip.maps_import_url ||
    `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
      trip.origin
    )}&destination=${encodeURIComponent(trip.destination)}`;
  const wazeUrl = `https://waze.com/ul?navigate=yes&to=${encodeURIComponent(trip.destination)}`;
  const appleUrl = `https://maps.apple.com/?daddr=${encodeURIComponent(trip.destination)}&dirflg=d`;

  const stats = [
    trip.estimated_fuel_cost && {
      icon: Fuel,
      label: "Fuel cost",
      value: `$${trip.estimated_fuel_cost.toFixed(0)}`,
      sub: trip.estimated_distance_km && `${trip.estimated_distance_km} km`,
    },
    duration && {
      icon: Clock,
      label: "Duration",
      value: `${Math.floor(duration / 60)}h ${duration % 60}m`,
      sub: "Estimated",
    },
    trip.status === "active" && {
      label: "Progress",
      value: `${trip.progress_percent || 0}%`,
      progress: trip.progress_percent || 0,
    },
  ].filter(Boolean);

  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <h2 className="font-semibold mb-5">Trip overview</h2>

      {stats.length > 0 && (
        <div className="grid sm:grid-cols-3 gap-4 mb-6">
          {stats.map((s, i) => (
            <div key={i} className="bg-muted rounded-xl p-4">
              <div className="flex items-center gap-2 text-muted-foreground text-xs mb-1">
                {s.icon && <s.icon className="w-3.5 h-3.5" />} {s.label}
              </div>
              <p className="text-2xl font-semibold">{s.value}</p>
              {s.sub && <p className="text-xs text-muted-foreground mt-0.5">{s.sub}</p>}
              {s.progress != null && (
                <div className="w-full bg-background rounded-full h-1 mt-2">
                  <div
                    className="bg-primary h-1 rounded-full transition-all"
                    style={{ width: `${s.progress}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
          Open in
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            ["Google Maps", mapsUrl],
            ["Waze", wazeUrl],
            ["Apple Maps", appleUrl],
          ].map(([label, url]) => (
            <a
              key={label}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3.5 py-2 bg-muted hover:bg-accent text-sm font-medium rounded-lg transition-colors"
            >
              {label}
              <ExternalLink className="w-3 h-3 text-muted-foreground" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
