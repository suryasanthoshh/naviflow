import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, MapPin } from "lucide-react";
import { Button } from "@/components/ui/Button";
import TripOverview from "@/components/trip-detail/TripOverview";
import TripStops from "@/components/trip-detail/TripStops";
import TripChecklist from "@/components/trip-detail/TripChecklist";
import LiveTracker from "@/components/trip-detail/LiveTracker";
import { api } from "@/lib/api";

const statusStyles = {
  planned: "bg-blue-50 text-blue-600 border-blue-200",
  active: "bg-emerald-50 text-emerald-600 border-emerald-200",
  completed: "bg-gray-100 text-gray-500 border-gray-200",
};

export default function TripDetail() {
  const { id } = useParams();
  const qc = useQueryClient();

  const { data: trip, isLoading } = useQuery({
    queryKey: ["trip", id],
    queryFn: () => api.trips.get(id),
    refetchInterval: 10000,
  });

  const updateTrip = useMutation({
    mutationFn: (data) => api.trips.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trip", id] }),
  });

  const update = (data) => updateTrip.mutate(data);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Trip not found.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-2">
              <MapPin className="text-primary w-4 h-4" />
              <span className="font-semibold tracking-tight">{trip.title}</span>
            </div>
          </div>
          <span
            className={`text-xs font-medium px-2.5 py-1 rounded-full border ${statusStyles[trip.status]}`}
          >
            {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
          </span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        {trip.status === "active" && <LiveTracker trip={trip} onUpdate={update} />}

        <TripOverview trip={trip} />

        <div className="grid lg:grid-cols-2 gap-8">
          <TripStops trip={trip} onUpdate={update} />
          <TripChecklist trip={trip} onUpdate={update} />
        </div>

        {trip.status === "planned" && (
          <Button onClick={() => update({ status: "active", progress_percent: 0 })}>
            Start trip
          </Button>
        )}
        {trip.status === "active" && (
          <Button variant="outline" onClick={() => update({ status: "completed", progress_percent: 100 })}>
            Mark as completed
          </Button>
        )}
      </main>
    </div>
  );
}
