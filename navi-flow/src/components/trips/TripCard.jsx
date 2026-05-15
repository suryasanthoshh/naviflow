import { Link } from "react-router-dom";
import { MapPin, ArrowRight, Clock, Fuel } from "lucide-react";
import { format } from "date-fns";

const statusStyles = {
  planned: { dot: "bg-blue-500", bg: "bg-blue-50 text-blue-600 border-blue-200", label: "Planned" },
  active: { dot: "bg-emerald-500 animate-pulse", bg: "bg-emerald-50 text-emerald-600 border-emerald-200", label: "Active" },
  completed: { dot: "bg-gray-400", bg: "bg-gray-100 text-gray-500 border-gray-200", label: "Completed" },
};

export default function TripCard({ trip }) {
  const s = statusStyles[trip.status];
  const visitedStops = (trip.stops || []).filter(s => s.visited).length;
  const totalStops = (trip.stops || []).length;

  return (
    <Link to={`/trip/${trip.id}`} className="block group">
      <div className="bg-card border border-border rounded-2xl p-5 hover:border-primary/30 hover:shadow-md transition-all duration-200">
        <div className="flex items-start justify-between mb-3">
          <div>
            <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">{trip.title}</h3>
            {trip.start_date && (
              <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(trip.start_date), "MMM d, yyyy")}</p>
            )}
          </div>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full border flex items-center gap-1.5 ${s.bg}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
            {s.label}
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" />
          <span className="truncate">{trip.origin}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{trip.destination}</span>
        </div>

        {trip.status === "active" && (
          <div className="mb-4">
            <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
              <span>Progress</span>
              <span>{trip.progress_percent || 0}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5">
              <div
                className="bg-primary rounded-full h-1.5 transition-all duration-500"
                style={{ width: `${trip.progress_percent || 0}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {totalStops > 0 && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {trip.status === "active" ? `${visitedStops}/${totalStops}` : totalStops} stops
            </span>
          )}
          {trip.estimated_duration_minutes && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {Math.round(trip.estimated_duration_minutes / 60)}h {trip.estimated_duration_minutes % 60}m
            </span>
          )}
          {trip.estimated_fuel_cost && (
            <span className="flex items-center gap-1">
              <Fuel className="w-3 h-3" />
              ${trip.estimated_fuel_cost.toFixed(0)}
            </span>
          )}
        </div>

        <div className="flex justify-end mt-3">
          <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
        </div>
      </div>
    </Link>
  );
}