import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Send, Sparkles, Save, Plus, AlertCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/shared/EmptyState';
import { AIStatus, Trips, type ItineraryDay, type Trip } from '@/lib/api';
import { streamClaudeChat, type ChatMessage } from '@/lib/claude';
import { useTripStore } from '@/store/useTripStore';
import { cn, uid } from '@/lib/utils';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  arrayMove,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SUGGEST_PROMPTS = [
  '5 days in Oman — coastal + desert',
  'Family trip to Jaipur on a mid-range budget',
  'Quick weekend in Dubai with toddlers',
  'Solo spiritual trip through Varanasi & Rishikesh',
  '10 days hopping between AlUla and Petra',
];

export default function Planner() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([]);
  const [title, setTitle] = useState('New trip');
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        "I'm your Wanderly co-pilot. Tell me where you want to go, when, and for how long — I'll draft a day-by-day plan and keep refining as we chat.",
    },
  ]);
  const [draft, setDraft] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const addTripToStore = useTripStore((s) => s.add);
  const updateTripInStore = useTripStore((s) => s.update);

  useEffect(() => {
    AIStatus.check().then((s) => setAiEnabled(s.enabled)).catch(() => setAiEnabled(false));
  }, []);

  useEffect(() => {
    if (!tripId) {
      setTrip(null);
      setItinerary([]);
      setTitle('New trip');
      return;
    }
    Trips.get(tripId)
      .then((t) => {
        setTrip(t);
        setItinerary(t.itinerary ?? []);
        setTitle(t.title);
      })
      .catch(() => toast.error('Could not load trip'));
  }, [tripId]);

  useEffect(() => {
    chatScrollRef.current?.scrollTo({ top: chatScrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, streamingText]);

  const send = async (text: string) => {
    if (!text.trim() || streaming) return;
    const next: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setDraft('');
    setStreaming(true);
    setStreamingText('');
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    let accumulated = '';
    await streamClaudeChat(
      next,
      {
        onDelta: (delta) => {
          accumulated += delta;
          setStreamingText(accumulated);
          // Parse itinerary suggestions inline (very light heuristic)
          maybeUpdateItineraryFromText(accumulated);
        },
        onDone: () => {
          setMessages((m) => [...m, { role: 'assistant', content: accumulated }]);
          setStreamingText('');
          setStreaming(false);
        },
        onError: (msg) => {
          toast.error(msg);
          setStreaming(false);
          setStreamingText('');
        },
      },
      abortRef.current.signal,
    );
  };

  const maybeUpdateItineraryFromText = (text: string) => {
    // Very simple parse: look for "Day N: <title>" lines and create a day card per match.
    const re = /Day\s+(\d+)\s*[:\-—]\s*([^\n]+)/gi;
    const found: ItineraryDay[] = [];
    const seen = new Set<number>();
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const n = Number(m[1]);
      if (seen.has(n)) continue;
      seen.add(n);
      found.push({
        id: `auto-day-${n}`,
        label: `Day ${n} — ${m[2].trim()}`,
        blocks: [
          { time: 'morning', title: 'Morning · tap to edit' },
          { time: 'afternoon', title: 'Afternoon · tap to edit' },
          { time: 'evening', title: 'Evening · tap to edit' },
        ],
      });
    }
    if (found.length > 0) setItinerary(found);
  };

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setItinerary((days) => {
      const oldIndex = days.findIndex((d) => d.id === active.id);
      const newIndex = days.findIndex((d) => d.id === over.id);
      return arrayMove(days, oldIndex, newIndex);
    });
  };

  const addDay = () => {
    setItinerary((d) => [
      ...d,
      {
        id: uid(),
        label: `Day ${d.length + 1}`,
        blocks: [
          { time: 'morning', title: 'Add a morning activity' },
          { time: 'afternoon', title: 'Add an afternoon activity' },
          { time: 'evening', title: 'Add an evening activity' },
        ],
      },
    ]);
  };

  const removeDay = (id: string) => {
    setItinerary((d) => d.filter((x) => x.id !== id));
  };

  const updateBlock = (dayId: string, blockIdx: number, value: string) => {
    setItinerary((days) =>
      days.map((d) =>
        d.id === dayId
          ? { ...d, blocks: d.blocks.map((b, i) => (i === blockIdx ? { ...b, title: value } : b)) }
          : d,
      ),
    );
  };

  const saveTrip = async () => {
    try {
      if (trip) {
        const updated = await Trips.update(trip.id, { title, itinerary });
        updateTripInStore(updated);
        toast.success('Trip saved');
      } else {
        const created = await Trips.create({ title, itinerary, status: 'planning' });
        addTripToStore(created);
        toast.success('Trip saved');
        navigate(`/planner/${created.id}`, { replace: true });
      }
    } catch {
      toast.error('Could not save');
    }
  };

  const allMessages = useMemo(() => {
    if (streamingText) {
      return [...messages, { role: 'assistant' as const, content: streamingText, _streaming: true }];
    }
    return messages;
  }, [messages, streamingText]);

  return (
    <PageWrapper bare>
      <div className="grid lg:grid-cols-[1fr_1fr] gap-0 lg:gap-6 px-0 lg:px-8 lg:py-8 max-w-6xl mx-auto">
        {/* CHAT */}
        <section className="flex flex-col h-[calc(100vh-9rem)] lg:h-[calc(100vh-7rem)] border-b lg:border-b-0 lg:border lg:rounded-3xl border-sage-300/30 bg-white dark:bg-forest-900/40">
          <div className="px-5 py-4 border-b border-sage-300/20 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-sage-700" />
            <h2 className="font-serif text-xl text-forest-900 dark:text-cream-50">Co-pilot</h2>
            <div className="flex-1" />
            {aiEnabled === false && (
              <span className="inline-flex items-center gap-1 text-[11px] text-warning-500">
                <AlertCircle className="h-3 w-3" /> Offline mode
              </span>
            )}
          </div>

          <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {allMessages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={cn('max-w-[88%]', m.role === 'user' ? 'ml-auto' : '')}
              >
                <div
                  className={cn(
                    'px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap leading-relaxed',
                    m.role === 'user'
                      ? 'bg-sage-700 text-cream-50 rounded-br-md'
                      : 'bg-mist-100 text-forest-900 dark:bg-forest-700/40 dark:text-cream-50 rounded-bl-md',
                  )}
                >
                  <span className={(m as { _streaming?: boolean })._streaming ? 'typing-cursor' : ''}>
                    {m.content}
                  </span>
                </div>
              </motion.div>
            ))}

            {messages.length === 1 && (
              <div className="pt-2">
                <p className="text-xs uppercase tracking-widest text-ink-500 mb-2">Try one of these</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGEST_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => send(p)}
                      className="px-3 py-1.5 rounded-full bg-cream-200 text-forest-900 text-xs hover:bg-cream-100 transition-colors active:scale-95"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
            className="p-3 border-t border-sage-300/20 flex items-center gap-2 pb-safe"
          >
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Plan 5 days in Oman..."
              className="flex-1"
            />
            <Button type="submit" loading={streaming} icon={<Send />} aria-label="Send">
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </section>

        {/* ITINERARY */}
        <section className="px-4 py-6 lg:px-0 lg:py-0">
          <div className="flex items-center gap-3 mb-4">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              label="Trip title"
              className="flex-1"
            />
          </div>

          {itinerary.length === 0 ? (
            <EmptyState
              icon={<Sparkles />}
              title="No days yet"
              description="Ask the co-pilot to draft a plan, or start adding days manually."
              action={
                <Button icon={<Plus />} onClick={addDay}>
                  Add a day
                </Button>
              }
            />
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={itinerary.map((d) => d.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-3">
                  {itinerary.map((d) => (
                    <SortableDay
                      key={d.id}
                      day={d}
                      onChangeBlock={(idx, v) => updateBlock(d.id, idx, v)}
                      onRemove={() => removeDay(d.id)}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}

          <div className="mt-4 flex gap-2">
            <Button variant="secondary" icon={<Plus />} onClick={addDay}>
              Add day
            </Button>
            <div className="flex-1" />
            <Button icon={<Save />} onClick={saveTrip}>
              Save trip
            </Button>
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}

function SortableDay({
  day,
  onChangeBlock,
  onRemove,
}: {
  day: ItineraryDay;
  onChangeBlock: (idx: number, v: string) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: day.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <Card ref={setNodeRef} style={style} padded={false} className="p-5">
      <header className="flex items-center gap-2 mb-3" {...attributes} {...listeners}>
        <div className="font-serif text-xl text-forest-900 dark:text-cream-50 flex-1 cursor-grab active:cursor-grabbing">
          {day.label}
        </div>
        <button
          onClick={onRemove}
          aria-label="Remove day"
          className="h-8 w-8 rounded-full inline-flex items-center justify-center text-ink-500 hover:text-danger-500 hover:bg-mist-100 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </header>
      <div className="space-y-2">
        {day.blocks.map((b, i) => (
          <div
            key={i}
            className="flex items-start gap-3 py-2 border-t border-sage-300/20 first:border-t-0"
          >
            <span className="mt-0.5 text-[10px] uppercase tracking-widest font-medium text-ink-500 w-20 shrink-0">
              {b.time}
            </span>
            <input
              value={b.title}
              onChange={(e) => onChangeBlock(i, e.target.value)}
              className="flex-1 bg-transparent outline-none text-sm text-forest-900 dark:text-cream-50 focus:bg-mist-100 dark:focus:bg-forest-700/40 rounded-lg px-2 py-1 -mx-2 transition-colors"
            />
          </div>
        ))}
      </div>
    </Card>
  );
}
