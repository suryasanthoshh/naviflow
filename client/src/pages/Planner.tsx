import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Save,
  Sparkles,
  RefreshCw,
  Pencil,
  AlertTriangle,
  Info as InfoIcon,
  Lightbulb,
  X,
  GripVertical,
} from 'lucide-react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/shared/EmptyState';
import {
  Assistant,
  Destinations,
  Trips,
  type Destination,
  type Experience,
  type ItineraryBlock,
  type ItineraryDay,
  type PlanningTip,
  type Trip,
} from '@/lib/api';
import { useTripStore } from '@/store/useTripStore';
import { cn } from '@/lib/utils';

const VIBE_CATALOG = [
  'Cultural',
  'Heritage',
  'Adventure',
  'Nature',
  'Beach',
  'Coastal',
  'Food',
  'Luxury',
  'Budget',
  'Family',
  'Romantic',
  'Spiritual',
  'Off-beat',
  'Nightlife',
  'Wellness',
];

const TRAVELER_TYPES: Array<{ id: BuilderState['travelers']; label: string }> = [
  { id: 'solo', label: 'Solo' },
  { id: 'couple', label: 'Couple' },
  { id: 'family', label: 'Family' },
  { id: 'group', label: 'Group' },
];

const BUDGET_TIERS: Array<{ value: 1 | 2 | 3; label: string; sub: string }> = [
  { value: 1, label: 'Budget', sub: 'Hostels, street food, public transit' },
  { value: 2, label: 'Mid-range', sub: '3-4★ hotels, sit-down dining' },
  { value: 3, label: 'Luxury', sub: 'Resorts, private guides, indulgent' },
];

type BuilderState = {
  destinationId: string | null;
  destinationQuery: string;
  days: number;
  vibes: string[];
  budgetTier: 1 | 2 | 3;
  travelers: 'solo' | 'couple' | 'family' | 'group';
  startDate: string;
};

const defaultBuilder = (seed?: Partial<BuilderState>): BuilderState => ({
  destinationId: null,
  destinationQuery: '',
  days: 5,
  vibes: [],
  budgetTier: 2,
  travelers: 'couple',
  startDate: '',
  ...seed,
});

export default function Planner() {
  const { tripId } = useParams();
  const navigate = useNavigate();

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [title, setTitle] = useState('New trip');
  const [builder, setBuilder] = useState<BuilderState>(defaultBuilder());
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);
  const [pool, setPool] = useState<Experience[]>([]);
  const [tips, setTips] = useState<PlanningTip[]>([]);
  const [dismissedTips, setDismissedTips] = useState<Set<string>>(new Set());
  const [editingSlot, setEditingSlot] = useState<
    { dayId: string; blockIndex: number; time: ItineraryBlock['time'] } | null
  >(null);
  const [generating, setGenerating] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState<number | undefined>();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const addTripToStore = useTripStore((s) => s.add);
  const updateTripInStore = useTripStore((s) => s.update);

  // ── Load destinations + (optionally) trip ─────────────────────────────────
  useEffect(() => {
    Destinations.list().then(setDestinations).catch(() => toast.error('Could not load destinations'));
  }, []);

  useEffect(() => {
    if (!tripId) {
      setTrip(null);
      setItinerary([]);
      setTitle('New trip');
      setBuilder(defaultBuilder());
      return;
    }
    Trips.get(tripId)
      .then((t) => {
        setTrip(t);
        setTitle(t.title);
        const dayCount = t.itinerary?.length || 5;
        setBuilder((b) => ({
          ...b,
          destinationId: t.destinationId,
          days: dayCount,
          startDate: t.startDate ?? '',
        }));
        setItinerary(t.itinerary ?? []);
      })
      .catch(() => toast.error('Could not load trip'));
  }, [tripId]);

  // ── Auto-regenerate itinerary when the form changes ───────────────────────
  const regenerate = useCallback(
    async (opts: { reshuffle?: boolean } = {}) => {
      if (!builder.destinationId) return;
      setGenerating(true);
      const seed = opts.reshuffle ? Math.floor(Math.random() * 1_000_000) : shuffleSeed;
      if (opts.reshuffle) setShuffleSeed(seed);
      try {
        const result = await Assistant.itinerary({
          destinationId: builder.destinationId,
          days: builder.days,
          vibes: builder.vibes,
          budgetTier: builder.budgetTier,
          shuffleSeed: seed,
        });
        setItinerary(result.itinerary);
        setPool(result.pool);
      } catch {
        toast.error('Could not build itinerary');
      } finally {
        setGenerating(false);
      }
    },
    [builder.destinationId, builder.days, builder.vibes, builder.budgetTier, shuffleSeed],
  );

  useEffect(() => {
    if (!builder.destinationId) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => regenerate(), 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [builder.destinationId, builder.days, builder.vibes, builder.budgetTier, regenerate]);

  // Title autocompletes when destination is picked & user hasn't customised it.
  useEffect(() => {
    if (!builder.destinationId || trip) return;
    const dest = destinations.find((d) => d.id === builder.destinationId);
    if (!dest) return;
    setTitle((current) =>
      current === 'New trip' || current.startsWith('Trip to ') ? `Trip to ${dest.name}` : current,
    );
  }, [builder.destinationId, destinations, trip]);

  // Tips refresh whenever destination/dates/budget change.
  useEffect(() => {
    if (!builder.destinationId) {
      setTips([]);
      return;
    }
    Assistant.tips({
      destinationId: builder.destinationId,
      startDate: builder.startDate || null,
      days: builder.days,
      budgetTier: builder.budgetTier,
    })
      .then(setTips)
      .catch(() => setTips([]));
  }, [builder.destinationId, builder.startDate, builder.days, builder.budgetTier]);

  const filteredDestinations = useMemo(() => {
    const q = builder.destinationQuery.trim().toLowerCase();
    if (!q) return destinations.slice(0, 8);
    return destinations.filter((d) =>
      [d.name, d.country, d.region].some((s) => s.toLowerCase().includes(q)),
    ).slice(0, 8);
  }, [destinations, builder.destinationQuery]);

  const suggestedChips = useMemo(() => destinations.slice(0, 6), [destinations]);

  const setVibe = (vibe: string) => {
    setBuilder((b) => ({
      ...b,
      vibes: b.vibes.includes(vibe) ? b.vibes.filter((v) => v !== vibe) : [...b.vibes, vibe],
    }));
  };

  const pickDestination = (d: Destination) => {
    setBuilder((b) => ({ ...b, destinationId: d.id, destinationQuery: d.name }));
  };

  const updateBlock = (dayId: string, blockIdx: number, patch: Partial<ItineraryBlock>) => {
    setItinerary((days) =>
      days.map((d) =>
        d.id === dayId
          ? { ...d, blocks: d.blocks.map((b, i) => (i === blockIdx ? { ...b, ...patch } : b)) }
          : d,
      ),
    );
  };

  const replaceBlockWithExperience = (
    dayId: string,
    blockIdx: number,
    time: ItineraryBlock['time'],
    exp: Experience,
  ) => {
    updateBlock(dayId, blockIdx, {
      title: exp.name,
      experienceId: exp.id,
      category: exp.category,
      time,
    });
    setEditingSlot(null);
  };

  const clearBlock = (dayId: string, blockIdx: number, time: ItineraryBlock['time']) => {
    updateBlock(dayId, blockIdx, {
      title: `Open ${time} · tap to fill`,
      experienceId: null,
      category: undefined,
    });
    setEditingSlot(null);
  };

  const saveTrip = async () => {
    try {
      if (trip) {
        const updated = await Trips.update(trip.id, {
          title,
          itinerary,
          destinationId: builder.destinationId,
          startDate: builder.startDate || null,
        });
        updateTripInStore(updated);
        toast.success('Trip saved');
      } else {
        const created = await Trips.create({
          title,
          itinerary,
          destinationId: builder.destinationId ?? undefined,
          startDate: builder.startDate || null,
          status: 'planning',
        });
        addTripToStore(created);
        toast.success('Trip saved');
        navigate(`/planner/${created.id}`, { replace: true });
      }
    } catch {
      toast.error('Could not save');
    }
  };

  const visibleTips = tips.filter((t) => !dismissedTips.has(t.id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [activeDayId, setActiveDayId] = useState<string | null>(null);
  const activeDay = useMemo(
    () => itinerary.find((d) => d.id === activeDayId) ?? null,
    [activeDayId, itinerary],
  );

  const onDragStart = useCallback((e: DragStartEvent) => {
    setActiveDayId(String(e.active.id));
  }, []);

  const onDragEnd = useCallback((e: DragEndEvent) => {
    setActiveDayId(null);
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setItinerary((days) => {
      const oldIndex = days.findIndex((d) => d.id === active.id);
      const newIndex = days.findIndex((d) => d.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return days;
      const moved = arrayMove(days, oldIndex, newIndex);
      return moved.map((d, i) => ({ ...d, label: `Day ${i + 1}` }));
    });
  }, []);

  return (
    <PageWrapper bare>
      <div className="grid lg:grid-cols-[440px_1fr] gap-0 lg:gap-6 px-0 lg:px-8 lg:py-8 max-w-6xl mx-auto">
        {/* LEFT — guided builder */}
        <section className="flex flex-col gap-5 px-4 lg:px-0 py-5 lg:py-0 lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto pb-safe">
          <header className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sage-700" />
            <h2 className="font-serif text-xl text-forest-900 dark:text-cream-50">Trip builder</h2>
          </header>

          <Card>
            <p className="text-[10px] uppercase tracking-widest text-ink-500 mb-2">Where to?</p>
            <Input
              value={builder.destinationQuery}
              placeholder="Search a destination"
              onChange={(e) => setBuilder((b) => ({ ...b, destinationQuery: e.target.value, destinationId: null }))}
            />
            {!builder.destinationId && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(builder.destinationQuery ? filteredDestinations : suggestedChips).map((d) => (
                  <Chip key={d.id} onClick={() => pickDestination(d)} size="sm">
                    {d.name}
                  </Chip>
                ))}
                {filteredDestinations.length === 0 && (
                  <p className="text-xs text-ink-500">No matches — try another name.</p>
                )}
              </div>
            )}
            {builder.destinationId && (
              <div className="mt-3 inline-flex items-center gap-2 text-xs text-sage-700">
                <span className="h-1.5 w-1.5 rounded-full bg-sage-700" />
                Picked · tap again to change
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] uppercase tracking-widest text-ink-500">How long?</p>
              <span className="font-mono text-sm">{builder.days} days</span>
            </div>
            <input
              type="range"
              min={1}
              max={30}
              value={builder.days}
              onChange={(e) => setBuilder((b) => ({ ...b, days: Number(e.target.value) }))}
              className="w-full accent-sage-700"
            />
            <div className="flex justify-between text-[10px] text-ink-500 mt-1">
              <span>1</span>
              <span>15</span>
              <span>30</span>
            </div>
          </Card>

          <Card>
            <p className="text-[10px] uppercase tracking-widest text-ink-500 mb-2">Travel style</p>
            <div className="flex flex-wrap gap-1.5">
              {VIBE_CATALOG.map((v) => (
                <Chip key={v} active={builder.vibes.includes(v)} onClick={() => setVibe(v)} size="sm">
                  {v}
                </Chip>
              ))}
            </div>
          </Card>

          <Card>
            <p className="text-[10px] uppercase tracking-widest text-ink-500 mb-2">Budget</p>
            <div className="grid grid-cols-3 gap-2">
              {BUDGET_TIERS.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setBuilder((b) => ({ ...b, budgetTier: t.value }))}
                  className={cn(
                    'rounded-xl p-3 text-left border transition-all duration-150',
                    builder.budgetTier === t.value
                      ? 'border-sage-700 bg-sage-700/10'
                      : 'border-sage-300/30 hover:border-sage-500/60',
                  )}
                >
                  <p className="text-sm font-medium">{t.label}</p>
                  <p className="text-[10px] text-ink-500 mt-0.5 leading-snug">{t.sub}</p>
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <p className="text-[10px] uppercase tracking-widest text-ink-500 mb-2">Travelers</p>
            <div className="flex flex-wrap gap-1.5">
              {TRAVELER_TYPES.map((t) => (
                <Chip
                  key={t.id}
                  active={builder.travelers === t.id}
                  onClick={() => setBuilder((b) => ({ ...b, travelers: t.id }))}
                  size="sm"
                >
                  {t.label}
                </Chip>
              ))}
            </div>
          </Card>

          <Card>
            <p className="text-[10px] uppercase tracking-widest text-ink-500 mb-2">Start date</p>
            <input
              type="date"
              value={builder.startDate}
              onChange={(e) => setBuilder((b) => ({ ...b, startDate: e.target.value }))}
              className="w-full bg-transparent border border-sage-300/40 rounded-xl px-3.5 py-3 text-sm text-forest-900 dark:text-cream-50 focus:outline-none focus:border-sage-500"
            />
          </Card>

          <AnimatePresence>
            {visibleTips.length > 0 && (
              <motion.div
                key="tips"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                <p className="text-[10px] uppercase tracking-widest text-ink-500">Smart tips</p>
                {visibleTips.map((t) => (
                  <TipCard key={t.id} tip={t} onDismiss={() => setDismissedTips((s) => new Set(s).add(t.id))} />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* RIGHT — live itinerary */}
        <section className="px-4 lg:px-0 py-6 lg:py-0">
          <div className="flex items-center gap-3 mb-5">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              label="Trip title"
              className="flex-1"
            />
            <Button
              variant="secondary"
              icon={<RefreshCw className={cn(generating && 'animate-spin')} />}
              onClick={() => regenerate({ reshuffle: true })}
              disabled={!builder.destinationId}
            >
              Regenerate
            </Button>
            <Button icon={<Save />} onClick={saveTrip} disabled={!builder.destinationId && !trip}>
              Save
            </Button>
          </div>

          {!builder.destinationId && itinerary.length === 0 ? (
            <EmptyState
              icon={<Sparkles />}
              title="Pick a destination to begin"
              description="The right side will fill in instantly with a day-by-day plan you can edit. No waiting, no API calls — fully offline."
            />
          ) : itinerary.length === 0 && generating ? (
            <ItinerarySkeleton days={builder.days} />
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={onDragStart}
              onDragEnd={onDragEnd}
              onDragCancel={() => setActiveDayId(null)}
            >
              <SortableContext items={itinerary.map((d) => d.id)} strategy={verticalListSortingStrategy}>
                <motion.div
                  key={itinerary.map((d) => d.id).join('|')}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  {itinerary.map((day) => (
                    <SortableDayCard
                      key={day.id}
                      day={day}
                      onEditSlot={(blockIndex, time) => setEditingSlot({ dayId: day.id, blockIndex, time })}
                      onClearSlot={(blockIndex, time) => clearBlock(day.id, blockIndex, time)}
                    />
                  ))}
                </motion.div>
              </SortableContext>
              <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
                {activeDay && (
                  <div className="rotate-[2deg] shadow-lift">
                    <DayCard
                      day={activeDay}
                      onEditSlot={() => {}}
                      onClearSlot={() => {}}
                      dragHandle={
                        <span className="text-ink-500/70 inline-flex">
                          <GripVertical className="h-4 w-4" />
                        </span>
                      }
                    />
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          )}
        </section>
      </div>

      {/* Slot picker sheet */}
      <AnimatePresence>
        {editingSlot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-forest-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
            onClick={() => setEditingSlot(null)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="bg-white dark:bg-forest-900 rounded-3xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="flex items-center justify-between p-5 border-b border-sage-300/30">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-ink-500">Pick for {editingSlot.time}</p>
                  <h3 className="font-serif text-xl">Alternative experiences</h3>
                </div>
                <button
                  onClick={() => setEditingSlot(null)}
                  className="h-9 w-9 rounded-full inline-flex items-center justify-center hover:bg-mist-100 dark:hover:bg-forest-700/40"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </header>
              <div className="overflow-y-auto p-3 space-y-1.5">
                {pool
                  .filter((e) => e.timeOfDay.includes(editingSlot.time))
                  .map((e) => (
                    <button
                      key={e.id}
                      onClick={() =>
                        replaceBlockWithExperience(editingSlot.dayId, editingSlot.blockIndex, editingSlot.time, e)
                      }
                      className="w-full text-left p-3 rounded-xl hover:bg-mist-100 dark:hover:bg-forest-700/40 transition-colors"
                    >
                      <p className="text-sm font-medium">{e.name}</p>
                      <p className="text-[11px] text-ink-500 mt-0.5">
                        {e.category} · {e.duration}h · {e.vibes.slice(0, 3).join(' · ')}
                      </p>
                    </button>
                  ))}
                {pool.filter((e) => e.timeOfDay.includes(editingSlot.time)).length === 0 && (
                  <p className="text-xs text-ink-500 p-4 text-center">No alternatives for this time slot.</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageWrapper>
  );
}

type DayCardProps = {
  day: ItineraryDay;
  onEditSlot: (blockIndex: number, time: ItineraryBlock['time']) => void;
  onClearSlot: (blockIndex: number, time: ItineraryBlock['time']) => void;
  dragHandle?: React.ReactNode;
  isDropTarget?: boolean;
};

const DayCard = memo(function DayCard({ day, onEditSlot, onClearSlot, dragHandle, isDropTarget }: DayCardProps) {
  return (
    <Card
      padded={false}
      className={cn(
        'p-5 transition-shadow duration-200',
        isDropTarget && 'ring-2 ring-sage-500/60 shadow-[0_0_24px_-4px_rgba(143,175,110,0.45)]',
      )}
    >
      <header className="font-serif text-xl text-forest-900 dark:text-cream-50 mb-3 flex items-center gap-2">
        {dragHandle}
        <span>{day.label}</span>
      </header>
      <div className="space-y-1.5">
        {day.blocks.map((b, i) => (
          <div
            key={i}
            className="group flex items-start gap-3 py-2 border-t border-sage-300/20 first:border-t-0"
          >
            <span className="mt-0.5 text-[10px] uppercase tracking-widest font-medium text-ink-500 w-20 shrink-0">
              {b.time}
            </span>
            <div className="flex-1 min-w-0">
              <p className={cn('text-sm', !b.experienceId && 'text-ink-500 italic')}>{b.title}</p>
              {b.category && (
                <p className="text-[10px] text-ink-500 mt-0.5">{b.category}</p>
              )}
            </div>
            <button
              onClick={() => onEditSlot(i, b.time)}
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 h-7 w-7 rounded-full inline-flex items-center justify-center text-ink-500 hover:bg-mist-100 dark:hover:bg-forest-700/40 transition-opacity"
              aria-label={`Edit ${b.time}`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            {b.experienceId && (
              <button
                onClick={() => onClearSlot(i, b.time)}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 h-7 w-7 rounded-full inline-flex items-center justify-center text-ink-500 hover:bg-mist-100 dark:hover:bg-forest-700/40 transition-opacity"
                aria-label={`Clear ${b.time}`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}, (a, b) => a.day === b.day && a.isDropTarget === b.isDropTarget && a.dragHandle === b.dragHandle);

function SortableDayCard({
  day,
  onEditSlot,
  onClearSlot,
}: {
  day: ItineraryDay;
  onEditSlot: (blockIndex: number, time: ItineraryBlock['time']) => void;
  onClearSlot: (blockIndex: number, time: ItineraryBlock['time']) => void;
}) {
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id: day.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition: transition ?? 'transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1)',
    opacity: isDragging ? 0 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <DayCard
        day={day}
        onEditSlot={onEditSlot}
        onClearSlot={onClearSlot}
        isDropTarget={isOver && !isDragging}
        dragHandle={
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${day.label}`}
            className="h-7 w-7 rounded-md inline-flex items-center justify-center text-ink-500 hover:bg-mist-100 dark:hover:bg-forest-700/40 cursor-grab active:cursor-grabbing touch-none transition-colors"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        }
      />
    </div>
  );
}

function ItinerarySkeleton({ days }: { days: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: Math.min(days, 6) }).map((_, i) => (
        <Card key={i} padded={false} className="p-5">
          <div className="h-6 w-24 rounded bg-mist-100 dark:bg-forest-700/40 animate-pulse mb-3" />
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-3 py-2 border-t border-sage-300/20 first:border-t-0">
              <div className="h-3 w-16 rounded bg-mist-100 dark:bg-forest-700/40 animate-pulse" />
              <div className="h-3 flex-1 rounded bg-mist-100 dark:bg-forest-700/40 animate-pulse" />
            </div>
          ))}
        </Card>
      ))}
    </div>
  );
}

function TipCard({ tip, onDismiss }: { tip: PlanningTip; onDismiss: () => void }) {
  const Icon = tip.severity === 'warning' ? AlertTriangle : tip.severity === 'tip' ? Lightbulb : InfoIcon;
  const tone =
    tip.severity === 'warning'
      ? 'border-warning-500/50 bg-warning-500/10 text-forest-900'
      : tip.severity === 'tip'
        ? 'border-sage-500/40 bg-sage-300/15 text-forest-900'
        : 'border-sage-300/40 bg-mist-100 text-forest-900';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={cn('relative rounded-2xl border px-4 py-3 pr-9 text-sm dark:text-cream-50/90 dark:bg-forest-900/40', tone)}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="h-4 w-4 shrink-0 mt-0.5 text-sage-700 dark:text-sage-300" />
        <p className="leading-relaxed">{tip.message}</p>
      </div>
      <button
        onClick={onDismiss}
        aria-label="Dismiss"
        className="absolute top-2 right-2 h-7 w-7 rounded-full inline-flex items-center justify-center text-ink-500 hover:bg-white/60 dark:hover:bg-forest-700/40"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
}
