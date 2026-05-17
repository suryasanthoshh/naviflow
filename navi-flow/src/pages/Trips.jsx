import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Navigation, Plus, Shield } from "lucide-react";
import { Button } from "@/components/ui/Button";
import TripCard from "@/components/trips/TripCard";
import TripFormModal from "@/components/trips/TripFormModal";
import ThemeToggle from "@/components/ThemeToggle";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/AuthContext";

export default function Trips() {
  const [showNew, setShowNew] = useState(false);
  const { user, logout } = useAuth();
  const { data: trips = [], isLoading, refetch } = useQuery({
    queryKey: ["trips"],
    queryFn: () => api.trips.list(),
  });

  const groups = {
    active: trips.filter((t) => t.status === "active"),
    planned: trips.filter((t) => t.status === "planned"),
    completed: trips.filter((t) => t.status === "completed"),
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="text-primary w-5 h-5" />
            <span className="font-semibold text-lg tracking-tight">NaviFlow</span>
          </div>
          <div className="flex items-center gap-3">
            {user?.role === "admin" && (
              <Link
                to="/admin"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
              >
                <Shield className="w-4 h-4" /> Admin
              </Link>
            )}
            <ThemeToggle />
            <Button onClick={() => setShowNew(true)} size="sm">
              <Plus className="w-4 h-4" /> New Trip
            </Button>
            <button
              onClick={logout}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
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
            <Button onClick={() => setShowNew(true)}>
              <Plus className="w-4 h-4" /> Create your first trip
            </Button>
          </div>
        ) : (
          <div className="space-y-10">
            {[
              ["Active", groups.active],
              ["Upcoming", groups.planned],
              ["Completed", groups.completed],
            ].map(([label, items]) =>
              items.length > 0 ? (
                <section key={label}>
                  <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
                    {label}
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {items.map((trip) => (
                      <TripCard key={trip.id} trip={trip} />
                    ))}
                  </div>
                </section>
              ) : null
            )}
          </div>
        )}
      </main>

      {showNew && <TripFormModal onClose={() => setShowNew(false)} onSaved={refetch} />}
    </div>
  );
}
