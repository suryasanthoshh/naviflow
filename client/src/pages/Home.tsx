import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { FilterBar } from '@/components/fyp/FilterBar';
import { CardStack } from '@/components/fyp/CardStack';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/Button';
import { PullToRefresh } from '@/components/shared/PullToRefresh';
import { Assistant, Memory, Trips, type Destination } from '@/lib/api';
import { useMemoryStore } from '@/store/useMemoryStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useUserStore } from '@/store/useUserStore';
import { mapLinks } from '@/lib/mapLinks';
import { useTripStore } from '@/store/useTripStore';

export default function Home() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const filters = usePreferencesStore((s) => s.feedFilters);
  const userVibes = useUserStore((s) => s.vibes);
  const memorySkipped = useMemoryStore((s) => s.skipped);
  const toggleSave = useMemoryStore((s) => s.toggleSave);
  const markSkipped = useMemoryStore((s) => s.markSkipped);
  const saved = useMemoryStore((s) => s.saved);
  const addTrip = useTripStore((s) => s.add);

  const requestParams = useMemo(
    () => ({
      vibes: [...new Set([...userVibes, ...filters.vibes])],
      region: filters.region === 'all' ? undefined : filters.region,
      budget: filters.budget === 'all' ? undefined : (filters.budget as number),
      exclude: memorySkipped.slice(0, 30),
    }),
    [userVibes, filters, memorySkipped],
  );

  const loadFeed = useCallback(async () => {
    try {
      const data = await Assistant.feed(requestParams);
      setItems(data);
    } catch {
      toast.error('Could not load your feed');
    }
  }, [requestParams]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Assistant.feed(requestParams)
      .then((data) => {
        if (!cancelled) setItems(data);
      })
      .catch(() => {
        if (!cancelled) toast.error('Could not load your feed');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [requestParams]);

  const next = () => setItems((curr) => curr.slice(1));

  const onSave = (d: Destination) => {
    const wasSaved = saved.includes(d.id);
    toggleSave(d.id);
    if (!wasSaved) {
      toast.success(`Saved ${d.name}`, {
        action: { label: 'Undo', onClick: () => toggleSave(d.id) },
      });
    }
    next();
  };

  const onSkip = (d: Destination) => {
    markSkipped(d.id);
    next();
    toast(`Skipped ${d.name}`, {
      action: { label: 'Undo', onClick: () => setItems((curr) => [d, ...curr]) },
    });
  };

  const onAddToPlan = async (d: Destination) => {
    try {
      const trip = await Trips.create({
        title: `Trip to ${d.name}`,
        destinationId: d.id,
        coverImage: d.image,
        status: 'planning',
      });
      addTrip(trip);
      Memory.event('planned', d.id).catch(() => {});
      toast.success(`Added ${d.name} to a new plan`, {
        action: { label: 'Open', onClick: () => navigate(`/planner/${trip.id}`) },
      });
      next();
    } catch {
      toast.error('Could not start a plan');
    }
  };

  const onOpen = (d: Destination) => {
    Memory.event('viewed', d.id).catch(() => {});
    navigate(`/destination/${d.id}`);
  };

  const onNavigate = (d: Destination) => {
    window.open(mapLinks.google(d.coords), '_blank', 'noopener');
  };

  return (
    <PageWrapper bare>
      <PullToRefresh onRefresh={loadFeed}>
      <div className="px-4 md:px-8 py-5 max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-5"
        >
          <h1 className="font-serif text-3xl md:text-4xl text-forest-900 dark:text-cream-50">For you, today.</h1>
          <p className="text-sm md:text-base text-ink-500 dark:text-cream-50/60 mt-1.5">
            Swipe right to save · left to skip · tap to dive in.
          </p>
        </motion.div>

        <div className="mb-5">
          <FilterBar />
        </div>

        {loading ? (
          <div className="max-w-md mx-auto">
            <SkeletonCard />
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<Sparkles />}
            title="Out of suggestions"
            description="Adjust your filters or reset skipped destinations to see them again."
            action={
              <Button
                variant="secondary"
                icon={<RotateCcw />}
                onClick={() => {
                  useMemoryStore.setState({ skipped: [] });
                  Memory.reset().catch(() => {});
                  toast.success('Fresh start — your feed is reset');
                }}
              >
                Reset skipped
              </Button>
            }
          />
        ) : (
          <CardStack
            items={items}
            onSave={onSave}
            onSkip={onSkip}
            onAddToPlan={onAddToPlan}
            onOpen={onOpen}
            onNavigate={onNavigate}
          />
        )}
      </div>
      </PullToRefresh>
    </PageWrapper>
  );
}
