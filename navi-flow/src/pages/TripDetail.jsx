import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, MapPin } from "lucide-react";
import TripOverview from "@/components/trip-detail/TripOverview";
import TripStops from "@/components/trip-detail/TripStops";
import TripChecklist from "@/components/trip-detail/TripChecklist";
import LiveTracker from "@/components/trip-detail/LiveTracker";

export default function TripDetail() {
  const { id } = useParams();
  const qc = useQueryClient();

  const { data: trip, isLoading } = useQuery({
    queryKey: ["trip", id],
    queryFn: () => base44.entities.Trip.get(id),
    refetchInterval: 10000,
  });

  const updateTrip = useMutation({
    mutationFn: (data) => base44.entities.Trip.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trip", id] }),
  });

  if (isLoading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!trip) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <p className="text-muted-foreground">Trip not found.</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-2">
              <MapPin className="text-primary w-4 h-4" />
              <span className="font-semibold tracking-tight">{trip.title}</span>
            </div>
          </div>
          <StatusBadge status={trip.status} />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        {trip.status === "active" && (
          <LiveTracker trip={trip} onUpdate={(data) => updateTrip.mutate(data)} />
        )}

        <TripOverview trip={trip} onUpdate={(data) => updateTrip.mutate(data)} />

        <div className="grid lg:grid-cols-2 gap-8">
          <TripStops trip={trip} onUpdate={(data) => updateTrip.mutate(data)} />
          <TripChecklist trip={trip} onUpdate={(data) => updateTrip.mutate(data)} />
        </div>

        {trip.status === "planned" && (
          <div className="flex gap-3">
            <Button onClick={() => updateTrip.mutate({ status: "active", progress_percent: 0 })} className="gap-2">
              Start Trip
            </Button>
          </div>
        )}
        {trip.status === "active" && (
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => updateTrip.mutate({ status: "completed", progress_percent: 100 })}>
              Mark as Completed
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    planned: "bg-blue-50 text-blue-600 border-blue-200",
    active: "bg-emerald-50 text-emerald-600 border-emerald-200",
    completed: "bg-gray-100 text-gray-500 border-gray-200",
  };
  const labels = { planned: "Planned", active: "Active", completed: "Completed" };
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${map[status]}`}>
      {labels[status]}
    </span>
  );
}