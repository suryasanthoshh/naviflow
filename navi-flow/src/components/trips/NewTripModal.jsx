import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link2, Loader2, PenLine, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { api } from "@/lib/api";

export default function NewTripModal({ onClose, onCreated }) {
  const [mode, setMode] = useState("manual");
  const [form, setForm] = useState({
    title: "",
    origin: "",
    destination: "",
    startDate: "",
    mapUrl: "",
    fuelPrice: "1.8",
    consumption: "8",
    distanceKm: "",
    durationMin: "",
  });
  const [stops, setStops] = useState([]);
  const [generating, setGenerating] = useState(false);

  const qc = useQueryClient();
  const createTrip = useMutation({
    mutationFn: (data) => api.trips.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trips"] });
      onCreated?.();
      onClose();
    },
  });

  const field = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const addStop = () => setStops([...stops, { name: "", address: "", visited: false }]);
  const removeStop = (i) => setStops(stops.filter((_, idx) => idx !== i));
  const updateStop = (i, key, val) =>
    setStops(stops.map((s, idx) => (idx === i ? { ...s, [key]: val } : s)));

  const calcFuelCost = (km) => {
    if (!km || !form.fuelPrice || !form.consumption) return undefined;
    return (parseFloat(km) / 100) * parseFloat(form.consumption) * parseFloat(form.fuelPrice);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGenerating(true);
    const { items: checklist } = await api.checklist
      .generate(form.title, form.destination)
      .catch(() => ({ items: [] }));
    setGenerating(false);

    const km = parseFloat(form.distanceKm) || undefined;
    createTrip.mutate({
      title: form.title,
      origin: mode === "import" ? form.origin || "Imported from map" : form.origin,
      destination: mode === "import" ? form.destination || "Imported from map" : form.destination,
      stops: stops.filter((s) => s.name),
      start_date: form.startDate || undefined,
      maps_import_url: form.mapUrl || undefined,
      estimated_distance_km: km,
      estimated_duration_minutes: parseFloat(form.durationMin) || undefined,
      fuel_price_per_liter: parseFloat(form.fuelPrice),
      vehicle_consumption_per_100km: parseFloat(form.consumption),
      estimated_fuel_cost: calcFuelCost(km),
      status: "planned",
      trip_checklist: checklist,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <h2 className="font-semibold text-lg">New trip</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex rounded-xl border border-border p-1 gap-1">
            {[
              ["manual", PenLine, "Manual"],
              ["import", Link2, "Import link"],
            ].map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                  mode === key
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title">Trip name *</Label>
            <Input id="title" value={form.title} onChange={field("title")} placeholder="Weekend Coastal Drive" required />
          </div>

          {mode === "manual" ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="origin">From *</Label>
                  <Input id="origin" value={form.origin} onChange={field("origin")} placeholder="New York, NY" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="destination">To *</Label>
                  <Input id="destination" value={form.destination} onChange={field("destination")} placeholder="Boston, MA" required />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Stops</Label>
                  <button
                    type="button"
                    onClick={addStop}
                    className="text-xs text-primary flex items-center gap-1 hover:underline"
                  >
                    <Plus className="w-3 h-3" /> Add stop
                  </button>
                </div>
                <div className="space-y-2">
                  {stops.map((stop, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        value={stop.name}
                        onChange={(e) => updateStop(i, "name", e.target.value)}
                        placeholder={`Stop ${i + 1}`}
                        className="h-9 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => removeStop(i)}
                        className="text-muted-foreground hover:text-destructive shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="mapurl">Maps URL</Label>
                <Input id="mapurl" value={form.mapUrl} onChange={field("mapUrl")} placeholder="https://maps.google.com/..." />
                <p className="text-xs text-muted-foreground">Paste a Google Maps, Apple Maps, or Waze link</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="orig2">Origin name *</Label>
                  <Input id="orig2" value={form.origin} onChange={field("origin")} placeholder="New York, NY" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="dest2">Destination name *</Label>
                  <Input id="dest2" value={form.destination} onChange={field("destination")} placeholder="Boston, MA" required />
                </div>
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="startdate">Start date</Label>
            <Input id="startdate" type="datetime-local" value={form.startDate} onChange={field("startDate")} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="dist">Distance (km)</Label>
              <Input id="dist" type="number" value={form.distanceKm} onChange={field("distanceKm")} placeholder="350" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dur">Duration (min)</Label>
              <Input id="dur" type="number" value={form.durationMin} onChange={field("durationMin")} placeholder="240" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="fuel">Fuel price ($/L)</Label>
              <Input id="fuel" type="number" step="0.01" value={form.fuelPrice} onChange={field("fuelPrice")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cons">Consumption (L/100km)</Label>
              <Input id="cons" type="number" step="0.1" value={form.consumption} onChange={field("consumption")} />
            </div>
          </div>

          {form.distanceKm && (
            <div className="bg-accent rounded-xl px-4 py-3 text-sm text-accent-foreground">
              Estimated fuel cost:{" "}
              <span className="font-semibold">${calcFuelCost(form.distanceKm)?.toFixed(2)}</span>
            </div>
          )}

          <Button type="submit" className="w-full h-11" disabled={createTrip.isPending || generating}>
            {generating ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Generating checklist...</>
            ) : createTrip.isPending ? (
              "Creating..."
            ) : (
              "Create trip"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
