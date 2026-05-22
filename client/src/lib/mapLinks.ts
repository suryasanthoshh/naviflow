type Coords = { lat: number; lng: number };

export const mapLinks = {
  google: ({ lat, lng }: Coords) =>
    `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  waze: ({ lat, lng }: Coords) =>
    `https://waze.com/ul?ll=${lat}%2C${lng}&navigate=yes`,
  apple: ({ lat, lng }: Coords) =>
    `http://maps.apple.com/?daddr=${lat},${lng}`,
  rideshare: ({ lat, lng }: Coords) =>
    `https://m.uber.com/?action=setPickup&dropoff[latitude]=${lat}&dropoff[longitude]=${lng}`,
};

export type MapProvider = keyof typeof mapLinks;

export const providerLabel: Record<MapProvider, string> = {
  google: 'Google Maps',
  waze: 'Waze',
  apple: 'Apple Maps',
  rideshare: 'Uber / Careem',
};
