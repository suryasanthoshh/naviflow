import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Plus, MapPin, Navigation } from "lucide-react";
import TripCard from "@/components/trips/TripCard";
import NewTripModal from "@/components/trips/NewTripModal";

export default function Trips() {
  const [showNew, setShowNew] = useState(false);

  const { data: trips = [], isLoading, refetch } = useQuery({
    queryKey: ["trips"],
    queryFn: () => base44.entities.Trip.list("-created_date"),
  });

  const active = trips.filter(t => t.status === "active");
  const planned = trips.filter(t => t.status === "planned");
  const completed = trips.filter(t => t.status === "completed");

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="text-primary w-5 h-5" />
            <span className="font-semibold text-lg tracking-tight">RouteTrail</span>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={() => setShowNew(true)} size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              New Trip
            </Button>
            <button onClick={() => { base44.auth.logout(); window.location.href = "/login"; }} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : trips.length === 0 ? (
          <div className="text-center py-24">
            <Navigation className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No trips yet</h2>
            <p className="text-muted-foreground text-sm mb-6">Plan your first route to get started.</p>
            <Button onClick={() => setShowNew(true)} className="gap-2">
              <Plus className="w-4 h-4" /> Create your first trip
            </Button>
          </div>
        ) : (
          <div className="space-y-10">
            {active.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Active</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {active.map(trip => <TripCard key={trip.id} trip={trip} onUpdate={refetch} />)}
                </div>
              </section>
            )}
            {planned.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Upcoming</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {planned.map(trip => <TripCard key={trip.id} trip={trip} onUpdate={refetch} />)}
                </div>
              </section>
            )}
            {completed.length > 0 && (
              <section>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Completed</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {completed.map(trip => <TripCard key={trip.id} trip={trip} onUpdate={refetch} />)}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {showNew && <NewTripModal onClose={() => setShowNew(false)} onCreated={refetch} />}
    </div>
  );
}