import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Memory } from '@/lib/api';

type MemoryState = {
  saved: string[];
  skipped: string[];
  recentSearches: string[];
  toggleSave: (destId: string) => void;
  markSkipped: (destId: string) => void;
  addSearch: (query: string) => void;
  clearSearches: () => void;
  resetAll: () => void;
};

export const useMemoryStore = create<MemoryState>()(
  persist(
    (set, get) => ({
      saved: [],
      skipped: [],
      recentSearches: [],
      toggleSave: (destId) => {
        const has = get().saved.includes(destId);
        set((s) => ({
          saved: has ? s.saved.filter((id) => id !== destId) : [destId, ...s.saved].slice(0, 50),
        }));
        if (!has) Memory.event('saved', destId).catch(() => {});
      },
      markSkipped: (destId) => {
        set((s) => ({
          skipped: [destId, ...s.skipped.filter((id) => id !== destId)].slice(0, 100),
        }));
        Memory.event('swipe_left', destId).catch(() => {});
      },
      addSearch: (query) => {
        const q = query.trim();
        if (!q) return;
        set((s) => ({
          recentSearches: [q, ...s.recentSearches.filter((x) => x !== q)].slice(0, 8),
        }));
      },
      clearSearches: () => set({ recentSearches: [] }),
      resetAll: () => set({ saved: [], skipped: [], recentSearches: [] }),
    }),
    { name: 'wanderly.memory' },
  ),
);
