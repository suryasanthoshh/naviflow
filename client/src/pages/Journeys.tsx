import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Clock, Trash2, MapPin, Calendar, Sparkles, Star } from 'lucide-react';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/shared/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/shared/SmartImage';
import { Trips, type Trip } from '@/lib/api';
import { formatDateRange } from '@/lib/utils';
import { useTripStore } from '@/store/useTripStore';
import { NumberRoll } from '@/components/shared/NumberRoll';
import { PullToRefresh } from '@/components/shared/PullToRefresh';

export default function Journeys() {
  const navigate = useNavigate();
  const trips = useTripStore((s) => s.trips);
  const hydrated = useTripStore((s) => s.hydrated);
  const refresh = useTripStore((s) => s.refresh);
  const update = useTripStore((s) => s.update);
  const remove = useTripStore((s) => s.remove);
  const [loading, setLoading] = useState(!hydrated);
  const [filter, setFilter] = useState<'all' | Trip['status']>('all');

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const filtered = useMemo(
    () => (filter === 'all' ? trips : trips.filter((t) => t.status === filter)),
    [trips, filter],
  );

  const insight = useMemo(() => {
    if (trips.length === 0) return null;
    const planned = trips.filter((t) => t.status === 'planning').length;
    const completed = trips.filter((t) => t.status === 'completed').length;
    const ratings = trips.filter((t) => t.rating).map((t) => t.rating!);
    const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : null;
    return { planned, completed, avg };
  }, [trips]);

  const handleDelete = async (id: string) => {
    const before = trips.find((t) => t.id === id);
    if (!before) return;
    remove(id);
    try {
      await Trips.remove(id);
      toast.success('Trip deleted', {
        action: { label: 'Undo', onClick: () => useTripStore.setState((s) => ({ trips: [before, ...s.trips] })) },
      });
    } catch {
      toast.error('Could not delete');
      useTripStore.setState((s) => ({ trips: [before, ...s.trips] }));
    }
  };

  const setRating = async (t: Trip, rating: number) => {
    update({ ...t, rating });
    try {
      await Trips.update(t.id, { rating });
    } catch {
      toast.error('Could not save rating');
    }
  };

  return (
    <PageWrapper
      title="My journeys"
      subtitle="Past trips, current plans, future dreams."
      actions={
        <Button icon={<Sparkles />} onClick={() => navigate('/planner')}>
          New trip
        </Button>
      }
    >
      <PullToRefresh onRefresh={() => refresh().then(() => undefined)}>
      {insight && (
        <Card className="mb-6 flex flex-wrap gap-6 items-center">
          <div>
            <p className="text-xs uppercase tracking-widest text-ink-500">Trips planned</p>
            <p className="font-serif text-3xl">
              <NumberRoll value={insight.planned} />
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-widest text-ink-500">Completed</p>
            <p className="font-serif text-3xl">
              <NumberRoll value={insight.completed} />
            </p>
          </div>
          {insight.avg && (
            <div>
              <p className="text-xs uppercase tracking-widest text-ink-500">Avg rating</p>
              <p className="font-serif text-3xl">
                <NumberRoll value={Number(insight.avg)} format={(n) => n.toFixed(1)} />
                <span className="text-base font-sans">/5</span>
              </p>
            </div>
          )}
        </Card>
      )}

      <div className="mb-5 flex gap-2 overflow-x-auto no-scrollbar">
        {(['all', 'planning', 'upcoming', 'completed'] as const).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)} size="sm">
            {f === 'all' ? 'All' : f.charAt(0).toUpperCase() + f.slice(1)}
          </Chip>
        ))}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Clock />}
          title={filter === 'all' ? 'No trips yet' : `Nothing ${filter}`}
          description="Start with the AI planner — Wanderly will draft you a day-by-day."
          action={
            <Button icon={<Sparkles />} onClick={() => navigate('/planner')}>
              Plan a trip
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((t, i) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.3 }}
            >
              <Card padded={false} className="group overflow-hidden grid md:grid-cols-[180px_1fr]">
                {t.coverImage && (
                  <div className="relative h-40 md:h-full overflow-hidden">
                    <div className="absolute inset-0 transition-transform duration-300 ease-out group-hover:scale-105">
                      <SmartImage
                        src={t.coverImage}
                        alt={t.title}
                        fallbackSeed={t.id}
                        containerClassName="h-full w-full"
                      />
                    </div>
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-900/40 via-forest-900/0 to-transparent opacity-50 group-hover:opacity-80 transition-opacity duration-300" />
                  </div>
                )}
                <div className="p-5 flex flex-col gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-serif text-2xl text-forest-900 dark:text-cream-50">{t.title}</h3>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {t.destinationId ?? 'Multi-stop'}
                        </span>
                        {(t.startDate || t.endDate) && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDateRange(t.startDate, t.endDate)}
                          </span>
                        )}
                        <Chip size="sm" active={t.status === 'completed'}>
                          {t.status}
                        </Chip>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(t.id)}
                      aria-label="Delete trip"
                      className="h-9 w-9 rounded-full inline-flex items-center justify-center text-ink-500 hover:text-danger-500 hover:bg-mist-100 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  {t.notes && <p className="text-sm text-ink-500 dark:text-cream-50/70">{t.notes}</p>}
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={t.rating ?? 0} onChange={(v) => setRating(t, v)} />
                    <div className="flex-1" />
                    <Link to={`/planner/${t.id}`}>
                      <Button size="sm" variant="secondary">
                        Re-plan
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
      </PullToRefresh>
    </PageWrapper>
  );
}

function Stars({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Trip rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          onClick={() => onChange(n === value ? 0 : n)}
          aria-label={`${n} stars`}
          role="radio"
          aria-checked={value === n}
          className="p-1 rounded-md hover:bg-mist-100 transition-colors active:scale-90"
        >
          <Star
            className={`h-4 w-4 ${n <= value ? 'fill-warning-500 text-warning-500' : 'text-sage-300'}`}
          />
        </button>
      ))}
    </div>
  );
}
