import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Backpack, BookOpen, Bot, Calendar, DollarSign, Download, MapPin, Pencil, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import TripOverview from "@/components/trip-detail/TripOverview";
import TripStops from "@/components/trip-detail/TripStops";
import TripChecklist from "@/components/trip-detail/TripChecklist";
import LiveTracker from "@/components/trip-detail/LiveTracker";
import TripMap from "@/components/trip-detail/TripMap";
import Itinerary from "@/components/trip-detail/Itinerary";
import Budget from "@/components/trip-detail/Budget";
import Journal from "@/components/trip-detail/Journal";
import Assistant from "@/components/trip-detail/Assistant";
import Packing from "@/components/trip-detail/Packing";
import Collaborators from "@/components/trip-detail/Collaborators";
import { WeatherWidget, LocalTimeWidget } from "@/components/trip-detail/Widgets";
import TripFormModal from "@/components/trips/TripFormModal";
import ThemeToggle from "@/components/ThemeToggle";
import { api } from "@/lib/api";

const statusStyles = {
  planned: "bg-blue-50 text-blue-600 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900",
  active: "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900",
  completed: "bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700",
};

const TABS = [
  { id: "overview", label: "Overview", icon: MapPin },
  { id: "itinerary", label: "Itinerary", icon: Calendar },
  { id: "budget", label: "Budget", icon: DollarSign },
  { id: "packing", label: "Packing", icon: Backpack },
  { id: "assistant", label: "Assistant", icon: Bot },
  { id: "journal", label: "Journal", icon: BookOpen },
  { id: "share", label: "Share", icon: Users },
];

const exportPdf = (trip) => {
  const html = `<!doctype html><html><head><title>${trip.title}</title>
<style>body{font-family:Inter,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#111}
h1{margin-bottom:4px}h2{margin-top:32px;border-bottom:1px solid #ddd;padding-bottom:4px}
.muted{color:#666;font-size:14px}.day{margin:16px 0;padding:12px;border:1px solid #eee;border-radius:8px}
.act{display:flex;gap:12px;padding:4px 0;font-size:14px}.time{color:#888;font-family:monospace;width:60px}
</style></head><body>
<h1>${trip.title}</h1>
<p class="muted">${trip.origin} → ${trip.destination}${trip.start_date ? ` · ${new Date(trip.start_date).toLocaleDateString()}` : ""}</p>
${(trip.itinerary || []).length ? `<h2>Itinerary</h2>${trip.itinerary.map((d) => `
<div class="day"><strong>Day ${d.day} · ${d.title}</strong>
${d.activities.map((a) => `<div class="act"><span class="time">${a.time}</span><span>${a.title}</span></div>`).join("")}
</div>`).join("")}` : ""}
${(trip.trip_checklist || []).length ? `<h2>Checklist</h2><ul>${trip.trip_checklist.map((i) => `<li>${i.checked ? "☑" : "☐"} ${i.item}</li>`).join("")}</ul>` : ""}
</body></html>`;
  const w = window.open("", "_blank");
  w.document.write(html);
  w.document.close();
  setTimeout(() => w.print(), 300);
};

export default function TripDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [livePosition, setLivePosition] = useState(null);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState("overview");

  const { data: trip, isLoading } = useQuery({
    queryKey: ["trip", id],
    queryFn: () => api.trips.get(id),
    refetchInterval: 10000,
  });

  const updateTrip = useMutation({
    mutationFn: (data) => api.trips.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trip", id] }),
  });

  const deleteTrip = useMutation({
    mutationFn: () => api.trips.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trips"] });
      navigate("/");
    },
  });

  const update = (data) => updateTrip.mutate(data);
  const handleDelete = () => {
    if (window.confirm("Delete this trip? This cannot be undone.")) deleteTrip.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!trip) {
    return <div className="min-h-screen flex items-center justify-center"><p className="text-muted-foreground">Trip not found.</p></div>;
  }

  const mapLive = livePosition || (trip.current_lat != null ? { lat: trip.current_lat, lng: trip.current_lng } : null);
  const destLat = trip.destination_lat;
  const destLng = trip.destination_lng;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="flex items-center gap-2">
              <MapPin className="text-primary w-4 h-4" />
              <span className="font-semibold tracking-tight">{trip.title}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${statusStyles[trip.status]}`}>
              {trip.status.charAt(0).toUpperCase() + trip.status.slice(1)}
            </span>
            <button onClick={() => exportPdf(trip)} className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted">
              <Download className="w-4 h-4" />
            </button>
            <ThemeToggle />
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 overflow-x-auto scrollbar-thin">
          <div className="flex gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        {tab === "overview" && (
          <>
            {trip.status === "active" && <LiveTracker trip={trip} onUpdate={update} onLivePosition={setLivePosition} />}
            {(destLat != null && destLng != null) && (
              <div className="grid md:grid-cols-2 gap-4">
                <WeatherWidget lat={destLat} lng={destLng} />
                <LocalTimeWidget lat={destLat} lng={destLng} />
              </div>
            )}
            <TripMap trip={trip} livePosition={mapLive} />
            <TripOverview trip={trip} />
            <div className="grid lg:grid-cols-2 gap-6">
              <TripStops trip={trip} onUpdate={update} />
              <TripChecklist trip={trip} onUpdate={update} />
            </div>
            <div className="flex flex-wrap gap-3 items-center justify-between pt-4">
              <div className="flex flex-wrap gap-3">
                {trip.status === "planned" && (
                  <Button onClick={() => update({ status: "active", progress_percent: 0 })}>Start trip</Button>
                )}
                {trip.status === "active" && (
                  <Button variant="outline" onClick={() => update({ status: "completed", progress_percent: 100 })}>
                    Mark as completed
                  </Button>
                )}
                <Button variant="outline" onClick={() => setEditing(true)}>
                  <Pencil className="w-4 h-4" /> Edit trip
                </Button>
              </div>
              <Button variant="outline" onClick={handleDelete} disabled={deleteTrip.isPending}
                className="text-destructive border-destructive/30 hover:bg-destructive/10">
                <Trash2 className="w-4 h-4" />
                {deleteTrip.isPending ? "Deleting..." : "Delete trip"}
              </Button>
            </div>
          </>
        )}

        {tab === "itinerary" && <Itinerary trip={trip} onUpdate={update} />}
        {tab === "budget" && <Budget trip={trip} onUpdate={update} />}
        {tab === "packing" && <Packing trip={trip} onUpdate={update} />}
        {tab === "assistant" && <Assistant trip={trip} onUpdate={update} />}
        {tab === "journal" && <Journal trip={trip} onUpdate={update} />}
        {tab === "share" && <Collaborators trip={trip} onUpdate={update} />}
      </main>

      {editing && <TripFormModal trip={trip} onClose={() => setEditing(false)} />}
    </div>
  );
}
