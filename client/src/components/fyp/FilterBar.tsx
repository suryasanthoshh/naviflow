import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { ALL_VIBES, BUDGET_TIERS, REGIONS } from '@/lib/destinations';
import { usePreferencesStore } from '@/store/usePreferencesStore';

export function FilterBar() {
  const [open, setOpen] = useState(false);
  const filters = usePreferencesStore((s) => s.feedFilters);
  const setFilters = usePreferencesStore((s) => s.setFeedFilters);
  const reset = usePreferencesStore((s) => s.reset);

  const activeCount =
    (filters.region !== 'all' ? 1 : 0) +
    (filters.budget !== 'all' ? 1 : 0) +
    filters.vibes.length;

  const toggleVibe = (v: string) => {
    setFilters({
      vibes: filters.vibes.includes(v)
        ? filters.vibes.filter((x) => x !== v)
        : [...filters.vibes, v],
    });
  };

  return (
    <>
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-1">
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-white border border-sage-300/40 text-sm font-medium text-forest-900 dark:bg-forest-900/60 dark:text-cream-50 dark:border-sage-300/20 active:scale-95 transition-transform shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
          {activeCount > 0 && (
            <span className="ml-1 h-5 min-w-5 px-1.5 rounded-full bg-sage-700 text-cream-50 text-[10px] inline-flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>
        {REGIONS.map((r) => (
          <Chip
            key={r}
            size="sm"
            active={filters.region === r}
            onClick={() => setFilters({ region: filters.region === r ? 'all' : r })}
            className="shrink-0"
          >
            {r}
          </Chip>
        ))}
        {BUDGET_TIERS.map((b) => (
          <Chip
            key={b.tier}
            size="sm"
            active={filters.budget === b.tier}
            onClick={() => setFilters({ budget: filters.budget === b.tier ? 'all' : b.tier })}
            className="shrink-0 font-mono"
          >
            {b.symbol}
          </Chip>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Refine your feed"
        description="Tap vibes you want more of."
        footer={
          <>
            <Button variant="ghost" onClick={reset}>
              Reset
            </Button>
            <Button onClick={() => setOpen(false)}>Done</Button>
          </>
        }
      >
        <div className="flex flex-wrap gap-2">
          {ALL_VIBES.map((v) => (
            <Chip key={v} size="md" active={filters.vibes.includes(v)} onClick={() => toggleVibe(v)}>
              {v}
            </Chip>
          ))}
        </div>
      </Modal>
    </>
  );
}
