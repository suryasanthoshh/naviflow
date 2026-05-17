import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { fetchRoute } from "@/lib/geocode";

const makeIcon = (color, label) =>
  L.divIcon({
    className: "",
    html: `<div style="background:${color};width:28px;height:28px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;border:2px solid white;"><span style="color:white;font-weight:600;font-size:12px;transform:rotate(45deg);">${label}</span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
  });

const liveIcon = L.divIcon({
  className: "",
  html: `<div style="background:#10b981;width:18px;height:18px;border-radius:50%;border:3px solid white;box-shadow:0 0 0 6px rgba(16,185,129,0.3);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const FitBounds = ({ bounds }) => {
  const map = useMap();
  useEffect(() => {
    if (bounds && bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [bounds, map]);
  return null;
};

export default function TripMap({ trip, livePosition }) {
  const [route, setRoute] = useState(null);

  const origin = trip.origin_lat != null ? { lat: trip.origin_lat, lng: trip.origin_lng } : null;
  const destination =
    trip.destination_lat != null ? { lat: trip.destination_lat, lng: trip.destination_lng } : null;
  const stops = (trip.stops || []).filter((s) => s.lat != null && s.lng != null);

  useEffect(() => {
    if (!origin || !destination) return;
    let cancelled = false;
    fetchRoute([origin, ...stops, destination]).then((r) => {
      if (!cancelled) setRoute(r);
    });
    return () => {
      cancelled = true;
    };
  }, [
    origin?.lat,
    origin?.lng,
    destination?.lat,
    destination?.lng,
    JSON.stringify(stops.map((s) => [s.lat, s.lng])),
  ]);

  if (!origin || !destination) {
    return (
      <div className="bg-card border border-border rounded-2xl p-6">
        <h2 className="font-semibold mb-2">Map</h2>
        <p className="text-sm text-muted-foreground">
          No coordinates on this trip. Edit it and pick origin + destination from the place search.
        </p>
      </div>
    );
  }

  const points = [origin, ...stops, destination, livePosition].filter(Boolean);
  const bounds = points.map((p) => [p.lat, p.lng]);

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-border flex items-center justify-between">
        <h2 className="font-semibold">Map</h2>
        {route && (
          <span className="text-xs text-muted-foreground">
            {route.distanceKm.toFixed(0)} km · {Math.round(route.durationMin)} min driving
          </span>
        )}
      </div>
      <div className="h-[420px]">
        <MapContainer center={[origin.lat, origin.lng]} zoom={6} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitBounds bounds={bounds} />

          <Marker position={[origin.lat, origin.lng]} icon={makeIcon("#3b82f6", "A")}>
            <Popup>
              <strong>From:</strong> {trip.origin}
            </Popup>
          </Marker>

          {stops.map((s, i) => (
            <Marker
              key={i}
              position={[s.lat, s.lng]}
              icon={makeIcon(s.visited ? "#10b981" : "#f59e0b", String(i + 1))}
            >
              <Popup>{s.name}</Popup>
            </Marker>
          ))}

          <Marker
            position={[destination.lat, destination.lng]}
            icon={makeIcon("#ef4444", "B")}
          >
            <Popup>
              <strong>To:</strong> {trip.destination}
            </Popup>
          </Marker>

          {livePosition && (
            <Marker position={[livePosition.lat, livePosition.lng]} icon={liveIcon}>
              <Popup>You are here</Popup>
            </Marker>
          )}

          {route && <Polyline positions={route.coordinates} color="#3b82f6" weight={4} opacity={0.7} />}
        </MapContainer>
      </div>
    </div>
  );
}
