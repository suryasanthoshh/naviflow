import { useCallback, useState } from 'react';

type GeoState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; coords: { lat: number; lng: number } }
  | { status: 'error'; message: string };

export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: 'idle' });

  const request = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState({ status: 'error', message: 'Geolocation not supported' });
      return;
    }
    setState({ status: 'loading' });
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setState({
          status: 'ready',
          coords: { lat: pos.coords.latitude, lng: pos.coords.longitude },
        }),
      (err) => setState({ status: 'error', message: err.message }),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, []);

  return { state, request };
}
