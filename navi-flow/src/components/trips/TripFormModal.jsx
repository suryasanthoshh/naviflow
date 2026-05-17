import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import PlaceSearch from "@/components/PlaceSearch";
import { api } from "@/lib/api";
import { fetchRoute } from "@/lib/geocode";

const placeFromTrip = (trip, key) => {
  if (!trip || trip[`${key}_lat`] == null) return null;
  return { short: trip[key], label: trip[key], lat: trip[`${key}_lat`], lng: trip[`${key}_lng`] };
};

const stopToPlace = (s) =>
  s.lat != null ? { short: s.name, label: s.address || s.name, lat: s.lat, lng: s.lng } : null;

const toLocalInputDate = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function TripFormModal({ trip, onClose, onSaved }) {
  const isEdit = Boolean(trip);
  const [title, setTitle] = useState(trip?.title || "");
  const [origin, setOrigin] = useState(placeFromTrip(trip, "origin"));
  const [destination, setDestination] = useState(placeFromTrip(trip, "destination"));
  const [stops, setStops] = useState(
    (trip?.stops || []).map((s) => ({
      place: stopToPlace(s),
      visited: s.visited,
      visited_at: s.visited_at,
    }))
  );
  const [startDate, setStartDate] = useState(toLocalInputDate(trip?.start_date));
  const [fuelPrice, setFuelPrice] = useState(String(trip?.fuel_price_per_liter ?? "1.8"));
  const [consumption, setConsumption] = useState(
    String(trip?.vehicle_consumption_per_100km ?? "8")
  );
  const [computing, setComputing] = useState(false);
  const [generating, setGenerating] = useState(false);

  const qc = useQueryClient();
  const save = useMutation({
    mutationFn: (data) =>
      isEdit ? api.trips.update(trip.id, data) : api.trips.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trips"] });
      if (isEdit) qc.invalidateQueries({ queryKey: ["trip", trip.id] });
      onSaved?.();
      onClose();
    },
  });

  const addStop = () => setStops([...stops, { place: null, visited: false }]);
  const removeStop = (i) => setStops(stops.filter((_, idx) => idx !== i));
  const setStopPlace = (i, place) =>
    setStops(stops.map((s, idx) => (idx === i ? { ...s, place } : s)));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!origin || !destination) return;

    setComputing(true);
    const stopCoords = stops.filter((s) => s.place).map((s) => s.place);
    const route = await fetchRoute([origin, ...stopCoords, destination]).catch(() => null);
    setComputing(false);

    let checklist = trip?.trip_checklist;
    if (!isEdit) {
      setGenerating(true);
      const { items } = await api.checklist
        .generate(title, destination.short)
        .catch(() => ({ items: [] }));
      checklist = items;
      setGenerating(false);
    }

    const km = route?.distanceKm;
    const durationMin = route?.durationMin;
    const fuelCost =
      km && parseFloat(fuelPrice) && parseFloat(consumption)
        ? (km / 100) * parseFloat(consumption) * parseFloat(fuelPrice)
        : undefined;

    save.mutate({
      title,
      origin: origin.short,
      origin_lat: origin.lat,
      origin_lng: origin.lng,
      destination: destination.short,
      destination_lat: destination.lat,
      destination_lng: destination.lng,
      stops: stops
        .filter((s) => s.place)
        .map((s) => ({
          name: s.place.short,
          address: s.place.label,
          lat: s.place.lat,
          lng: s.place.lng,
          visited: s.visited || false,
          visited_at: s.visited_at,
        })),
      start_date: startDate || undefined,
      estimated_distance_km: km ? Math.round(km) : undefined,
      estimated_duration_minutes: durationMin ? Math.round(durationMin) : undefined,
      fuel_price_per_liter: parseFloat(fuelPrice),
      vehicle_consumption_per_100km: parseFloat(consumption),
      estimated_fuel_cost: fuelCost,
      ...(isEdit ? {} : { status: "planned", trip_checklist: checklist }),
      ...(checklist && isEdit ? {} : {}),
    });
  };

  const busy = computing || generating || save.isPending;
  const busyLabel = computing
    ? "Calculating route..."
    : generating
    ? "Generating checklist..."
    : save.isPending
    ? isEdit
      ? "Saving..."
      : "Creating..."
    : null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <h2 className="font-semibold text-lg">{isEdit ? "Edit trip" : "New trip"}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="title">Trip name *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Weekend Coastal Drive"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="origin">From *</Label>
            <PlaceSearch
              id="origin"
              value={origin?.short}
              onSelect={setOrigin}
              placeholder="Search a city or address..."
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="destination">To *</Label>
            <PlaceSearch
              id="destination"
              value={destination?.short}
              onSelect={setDestination}
              placeholder="Search a city or address..."
              required
            />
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
                <div key={i} className="flex gap-2 items-start">
                  <div className="flex-1">
                    <PlaceSearch
                      value={stop.place?.short}
                      onSelect={(p) => setStopPlace(i, p)}
                      placeholder={`Stop ${i + 1}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStop(i)}
                    className="text-muted-foreground hover:text-destructive shrink-0 mt-2"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="startdate">Start date</Label>
            <Input
              id="startdate"
              type="datetime-local"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="fuel">Fuel price ($/L)</Label>
              <Input
                id="fuel"
                type="number"
                step="0.01"
                value={fuelPrice}
                onChange={(e) => setFuelPrice(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cons">Consumption (L/100km)</Label>
              <Input
                id="cons"
                type="number"
                step="0.1"
                value={consumption}
                onChange={(e) => setConsumption(e.target.value)}
              />
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Distance, duration, and fuel cost are recomputed from the route when you save.
          </p>

          <Button
            type="submit"
            className="w-full h-11"
            disabled={busy || !origin || !destination || !title}
          >
            {busyLabel ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> {busyLabel}</>
            ) : isEdit ? (
              "Save changes"
            ) : (
              "Create trip"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
