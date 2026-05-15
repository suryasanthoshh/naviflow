import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Link2, PenLine, Loader2, Plus, Trash2 } from "lucide-react";

const IMPORT_REGEX = /(?:https?:\/\/)?(?:maps\.google|goo\.gl|waze\.com|maps\.app\.goo\.gl)/i;

export default function NewTripModal({ onClose, onCreated }) {
  const [mode, setMode] = useState("manual");
  const [title, setTitle] = useState("");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [stops, setStops] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [mapUrl, setMapUrl] = useState("");
  const [fuelPrice, setFuelPrice] = useState("1.8");
  const [consumption, setConsumption] = useState("8");
  const [distanceKm, setDistanceKm] = useState("");
  const [durationMin, setDurationMin] = useState("");
  const [generating, setGenerating] = useState(false);

  const qc = useQueryClient();
  const createTrip = useMutation({
    mutationFn: (data) => base44.entities.Trip.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["trips"] }); onCreated(); onClose(); },
  });

  const addStop = () => setStops([...stops, { name: "", address: "", visited: false }]);
  const removeStop = (i) => setStops(stops.filter((_, idx) => idx !== i));
  const updateStop = (i, field, val) => {
    const s = [...stops];
    s[i] = { ...s[i], [field]: val };
    setStops(s);
  };

  const generateChecklist = async (tripTitle, dest) => {
    setGenerating(true);
    const res = await base44.integrations.Core.InvokeLLM({
      prompt: `Generate a practical packing and preparation checklist for a road trip titled "${tripTitle}" going to "${dest}". Return 8-12 concise items. Focus on essentials: documents, safety, comfort, navigation.`,
      response_json_schema: {
        type: "object",
        properties: { items: { type: "array", items: { type: "string" } } }
      }
    });
    setGenerating(false);
    return (res.items || []).map(item => ({ item, checked: false }));
  };

  const calcFuelCost = (km) => {
    if (!km || !fuelPrice || !consumption) return undefined;
    return (parseFloat(km) / 100) * parseFloat(consumption) * parseFloat(fuelPrice);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const checklist = await generateChecklist(title, destination);
    const km = parseFloat(distanceKm) || undefined;
    createTrip.mutate({
      title,
      origin: mode === "import" ? "Imported from map" : origin,
      destination: mode === "import" ? "Imported from map" : destination,
      stops: stops.filter(s => s.name),
      start_date: startDate || undefined,
      maps_import_url: mapUrl || undefined,
      estimated_distance_km: km,
      estimated_duration_minutes: parseFloat(durationMin) || undefined,
      fuel_price_per_liter: parseFloat(fuelPrice),
      vehicle_consumption_per_100km: parseFloat(consumption),
      estimated_fuel_cost: calcFuelCost(km),
      status: "planned",
      trip_checklist: checklist,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <h2 className="font-semibold text-lg">New Trip</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Mode switcher */}
          <div className="flex rounded-xl border border-border p-1 gap-1">
            <button type="button" onClick={() => setMode("manual")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${mode === "manual" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <PenLine className="w-4 h-4" /> Manual
            </button>
            <button type="button" onClick={() => setMode("import")}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${mode === "import" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              <Link2 className="w-4 h-4" /> Import Link
            </button>
          </div>

          <div>
            <Label htmlFor="title">Trip name *</Label>
            <Input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Weekend Coastal Drive" className="mt-1.5 h-10" required />
          </div>

          {mode === "manual" ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="origin">From *</Label>
                  <Input id="origin" value={origin} onChange={e => setOrigin(e.target.value)} placeholder="New York, NY" className="mt-1.5 h-10" required />
                </div>
                <div>
                  <Label htmlFor="destination">To *</Label>
                  <Input id="destination" value={destination} onChange={e => setDestination(e.target.value)} placeholder="Boston, MA" className="mt-1.5 h-10" required />
                </div>
              </div>

              {/* Stops */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Stops</Label>
                  <button type="button" onClick={addStop} className="text-xs text-primary flex items-center gap-1 hover:underline">
                    <Plus className="w-3 h-3" /> Add stop
                  </button>
                </div>
                <div className="space-y-2">
                  {stops.map((stop, i) => (
                    <div key={i} className="flex gap-2">
                      <Input value={stop.name} onChange={e => updateStop(i, "name", e.target.value)} placeholder={`Stop ${i + 1}`} className="h-9 text-sm" />
                      <button type="button" onClick={() => removeStop(i)} className="text-muted-foreground hover:text-destructive shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div>
              <Label htmlFor="mapurl">Maps URL</Label>
              <Input id="mapurl" value={mapUrl} onChange={e => setMapUrl(e.target.value)} placeholder="https://maps.google.com/..." className="mt-1.5 h-10" />
              <p className="text-xs text-muted-foreground mt-1.5">Paste a Google Maps, Apple Maps, or Waze link</p>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dest2">Destination name *</Label>
                  <Input id="dest2" value={destination} onChange={e => setDestination(e.target.value)} placeholder="Boston, MA" className="mt-1.5 h-10" required />
                </div>
                <div>
                  <Label htmlFor="orig2">Origin name *</Label>
                  <Input id="orig2" value={origin} onChange={e => setOrigin(e.target.value)} placeholder="New York, NY" className="mt-1.5 h-10" required />
                </div>
              </div>
            </div>
          )}

          <div>
            <Label htmlFor="startdate">Start date</Label>
            <Input id="startdate" type="datetime-local" value={startDate} onChange={e => setStartDate(e.target.value)} className="mt-1.5 h-10" />
          </div>

          {/* Trip estimates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="dist">Distance (km)</Label>
              <Input id="dist" type="number" value={distanceKm} onChange={e => setDistanceKm(e.target.value)} placeholder="350" className="mt-1.5 h-10" />
            </div>
            <div>
              <Label htmlFor="dur">Duration (min)</Label>
              <Input id="dur" type="number" value={durationMin} onChange={e => setDurationMin(e.target.value)} placeholder="240" className="mt-1.5 h-10" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="fuel">Fuel price ($/L)</Label>
              <Input id="fuel" type="number" step="0.01" value={fuelPrice} onChange={e => setFuelPrice(e.target.value)} className="mt-1.5 h-10" />
            </div>
            <div>
              <Label htmlFor="cons">Consumption (L/100km)</Label>
              <Input id="cons" type="number" step="0.1" value={consumption} onChange={e => setConsumption(e.target.value)} className="mt-1.5 h-10" />
            </div>
          </div>

          {distanceKm && fuelPrice && consumption && (
            <div className="bg-accent rounded-xl px-4 py-3 text-sm text-accent-foreground">
              Estimated fuel cost: <span className="font-semibold">${calcFuelCost(distanceKm)?.toFixed(2)}</span>
            </div>
          )}

          <Button type="submit" className="w-full h-11" disabled={createTrip.isPending || generating}>
            {generating ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Generating checklist...</> : createTrip.isPending ? "Creating..." : "Create Trip"}
          </Button>
        </form>
      </div>
    </div>
  );
}