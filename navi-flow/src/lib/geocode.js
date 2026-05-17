const NOMINATIM = "https://nominatim.openstreetmap.org";
const OSRM = "https://router.project-osrm.org";

export const searchPlaces = async (query, signal) => {
  if (!query || query.trim().length < 2) return [];
  const params = new URLSearchParams({
    q: query,
    format: "json",
    addressdetails: "1",
    limit: "6",
  });
  const res = await fetch(`${NOMINATIM}/search?${params}`, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  return data.map((r) => ({
    label: r.display_name,
    short: r.name || r.display_name.split(",")[0],
    lat: parseFloat(r.lat),
    lng: parseFloat(r.lon),
    type: r.type,
  }));
};

export const reverseGeocode = async (lat, lng) => {
  const res = await fetch(`${NOMINATIM}/reverse?format=json&lat=${lat}&lon=${lng}&zoom=14`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.display_name || null;
};

export const fetchRoute = async (coords) => {
  const valid = coords.filter((c) => c && Number.isFinite(c.lat) && Number.isFinite(c.lng));
  if (valid.length < 2) return null;
  const path = valid.map((c) => `${c.lng},${c.lat}`).join(";");
  const res = await fetch(
    `${OSRM}/route/v1/driving/${path}?overview=full&geometries=geojson`
  );
  if (!res.ok) return null;
  const data = await res.json();
  const route = data.routes?.[0];
  if (!route) return null;
  return {
    coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    distanceKm: route.distance / 1000,
    durationMin: route.duration / 60,
  };
};

export const haversineKm = (a, b) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};
