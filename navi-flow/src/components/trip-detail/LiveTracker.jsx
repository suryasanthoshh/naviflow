import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, MapPin, Navigation2, Square } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { haversineKm, reverseGeocode } from "@/lib/geocode";

export default function LiveTracker({ trip, onUpdate, onLivePosition }) {
  const [expanded, setExpanded] = useState(true);
  const [tracking, setTracking] = useState(false);
  const [position, setPosition] = useState(null);
  const [label, setLabel] = useState(trip.current_location || "");
  const [error, setError] = useState("");
  const watchId = useRef(null);
  const lastPush = useRef(0);

  const dest =
    trip.destination_lat != null
      ? { lat: trip.destination_lat, lng: trip.destination_lng }
      : null;
  const origin = trip.origin_lat != null ? { lat: trip.origin_lat, lng: trip.origin_lng } : null;
  const totalDistKm = origin && dest ? haversineKm(origin, dest) : null;

  const computeProgress = (pos) => {
    if (!origin || !dest || !totalDistKm) return null;
    const remaining = haversineKm(pos, dest);
    const pct = Math.max(0, Math.min(100, Math.round((1 - remaining / totalDistKm) * 100)));
    return pct;
  };

  const start = () => {
    if (!("geolocation" in navigator)) {
      setError("Geolocation not supported in this browser");
      return;
    }
    setError("");
    setTracking(true);
    watchId.current = navigator.geolocation.watchPosition(
      async (geo) => {
        const pos = { lat: geo.coords.latitude, lng: geo.coords.longitude };
        setPosition(pos);
        onLivePosition?.(pos);

        const now = Date.now();
        if (now - lastPush.current < 15000) return;
        lastPush.current = now;

        const placeLabel = await reverseGeocode(pos.lat, pos.lng).catch(() => null);
        const progress = computeProgress(pos);
        if (placeLabel) setLabel(placeLabel);
        onUpdate({
          current_location: placeLabel || `${pos.lat.toFixed(4)}, ${pos.lng.toFixed(4)}`,
          current_lat: pos.lat,
          current_lng: pos.lng,
          ...(progress != null ? { progress_percent: progress } : {}),
        });
      },
      (err) => {
        setError(err.message || "Could not get your location");
        setTracking(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
  };

  const stop = () => {
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setTracking(false);
  };

  useEffect(() => () => stop(), []);

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full px-6 py-4"
      >
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2 h-2 rounded-full ${
              tracking ? "bg-emerald-500 animate-pulse" : "bg-emerald-300"
            }`}
          />
          <span className="text-emerald-700 font-semibold text-sm">Live tracking</span>
          {tracking && label && !expanded && (
            <span className="text-emerald-600 text-sm truncate max-w-[280px]">· {label}</span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-emerald-600" />
        ) : (
          <ChevronDown className="w-4 h-4 text-emerald-600" />
        )}
      </button>

      {expanded && (
        <div className="px-6 pb-5 space-y-4">
          {label && (
            <div className="flex items-start gap-2 text-sm text-emerald-800">
              <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{label}</span>
            </div>
          )}
          {position && (
            <p className="text-xs text-emerald-600">
              {position.lat.toFixed(5)}, {position.lng.toFixed(5)}
              {dest && ` · ${haversineKm(position, dest).toFixed(1)} km to destination`}
            </p>
          )}
          {error && <p className="text-xs text-destructive">{error}</p>}
          {!tracking ? (
            <Button
              onClick={start}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              <Navigation2 className="w-3.5 h-3.5" />
              Start live tracking
            </Button>
          ) : (
            <Button
              onClick={stop}
              size="sm"
              variant="outline"
              className="border-emerald-300 text-emerald-700 hover:bg-emerald-100"
            >
              <Square className="w-3.5 h-3.5" />
              Stop tracking
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
