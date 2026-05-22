import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Trips, type Trip } from '@/lib/api';

type TripState = {
  trips: Trip[];
  activeTripId: string | null;
  hydrated: boolean;
  setActive: (id: string | null) => void;
  refresh: () => Promise<Trip[]>;
  add: (trip: Trip) => void;
  update: (trip: Trip) => void;
  remove: (id: string) => void;
};

export const useTripStore = create<TripState>()(
  persist(
    (set) => ({
      trips: [],
      activeTripId: null,
      hydrated: false,
      setActive: (id) => set({ activeTripId: id }),
      refresh: async () => {
        const trips = await Trips.list();
        set({ trips, hydrated: true });
        return trips;
      },
      add: (trip) => set((s) => ({ trips: [trip, ...s.trips] })),
      update: (trip) =>
        set((s) => ({
          trips: s.trips.map((t) => (t.id === trip.id ? trip : t)),
        })),
      remove: (id) =>
        set((s) => ({
          trips: s.trips.filter((t) => t.id !== id),
          activeTripId: s.activeTripId === id ? null : s.activeTripId,
        })),
    }),
    { name: 'wanderly.trips', partialize: (s) => ({ activeTripId: s.activeTripId }) },
  ),
);
