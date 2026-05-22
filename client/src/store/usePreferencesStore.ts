import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type PreferencesState = {
  feedFilters: {
    region: 'Middle East' | 'India' | 'Other' | 'all';
    budget: 1 | 2 | 3 | 'all';
    vibes: string[];
  };
  setFeedFilters: (patch: Partial<PreferencesState['feedFilters']>) => void;
  reset: () => void;
};

const initialFilters: PreferencesState['feedFilters'] = {
  region: 'all',
  budget: 'all',
  vibes: [],
};

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      feedFilters: initialFilters,
      setFeedFilters: (patch) =>
        set((s) => ({ feedFilters: { ...s.feedFilters, ...patch } })),
      reset: () => set({ feedFilters: initialFilters }),
    }),
    { name: 'wanderly.prefs' },
  ),
);
