import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Region, Vibe } from '@/lib/destinations';

export type UserPrefs = {
  name: string;
  homeRegion: Region | null;
  budgetTier: 1 | 2 | 3 | null;
  vibes: Vibe[];
  darkMode: boolean;
  onboarded: boolean;
  setPrefs: (patch: Partial<Omit<UserPrefs, 'setPrefs' | 'reset' | 'toggleDark'>>) => void;
  toggleDark: () => void;
  reset: () => void;
};

const initial: Omit<UserPrefs, 'setPrefs' | 'reset' | 'toggleDark'> = {
  name: 'Traveler',
  homeRegion: null,
  budgetTier: null,
  vibes: [],
  darkMode: false,
  onboarded: false,
};

export const useUserStore = create<UserPrefs>()(
  persist(
    (set) => ({
      ...initial,
      setPrefs: (patch) => set((s) => ({ ...s, ...patch })),
      toggleDark: () => set((s) => ({ darkMode: !s.darkMode })),
      reset: () => set({ ...initial }),
    }),
    { name: 'wanderly.user' },
  ),
);
