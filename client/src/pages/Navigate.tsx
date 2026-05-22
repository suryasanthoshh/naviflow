import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, MapPin, Locate, Clock, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/shared/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/shared/SmartImage';
import { Destinations, type Destination } from '@/lib/api';
import { mapLinks, providerLabel, type MapProvider } from '@/lib/mapLinks';
import { useDebounce } from '@/hooks/useDebounce';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useMemoryStore } from '@/store/useMemoryStore';
import { cn } from '@/lib/utils';

const PROVIDERS: MapProvider[] = ['google', 'waze', 'apple', 'rideshare'];

const PRAYER_TIMES = [
  { name: 'Fajr', time: '5:08' },
  { name: 'Dhuhr', time: '12:18' },
  { name: 'Asr', time: '15:42' },
  { name: 'Maghrib', time: '18:34' },
  { name: 'Isha', time: '19:55' },
];

export default function NavigatePage() {
  const [all, setAll] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const dq = useDebounce(q, 150);
  const [selected, setSelected] = useState<Destination | null>(null);
  const { state: geoState, request: requestGeo } = useGeolocation();
  const recent = useMemoryStore((s) => s.recentSearches);
  const addSearch = useMemoryStore((s) => s.addSearch);
  const saved = useMemoryStore((s) => s.saved);

  useEffect(() => {
    Destinations.list()
      .then(setAll)
      .catch(() => toast.error('Could not load places'))
      .finally(() => setLoading(false));
  }, []);

  const matches = useMemo(() => {
    if (!dq.trim()) return [];
    const needle = dq.toLowerCase();
    return all
      .filter(
        (d) =>
          d.name.toLowerCase().includes(needle) ||
          d.country.toLowerCase().includes(needle) ||
          d.highlights.some((h) => h.toLowerCase().includes(needle)),
      )
      .slice(0, 8);
  }, [dq, all]);

  const savedPlaces = useMemo(() => all.filter((d) => saved.includes(d.id)), [all, saved]);

  const localTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const openProvider = (p: MapProvider, d: Destination) => {
    const url = mapLinks[p](d.coords);
    window.open(url, '_blank', 'noopener');
    addSearch(d.name);
  };

  return (
    <PageWrapper title="Navigate" subtitle="Search a place, then launch your favourite map app.">
      <div className="grid lg:grid-cols-[1fr_320px] gap-6">
        <div>
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            leadingIcon={<Search />}
            label="Search any destination"
            hint="Try 'Petra' or 'Lake Pichola'"
          />

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              icon={<Locate />}
              onClick={() => {
                requestGeo();
                toast('Asking the browser for your location…');
              }}
              loading={geoState.status === 'loading'}
            >
              Use my location
            </Button>
            {geoState.status === 'ready' && (
              <span className="text-xs text-ink-500 dark:text-cream-50/60 font-mono">
                {geoState.coords.lat.toFixed(3)}, {geoState.coords.lng.toFixed(3)}
              </span>
            )}
            {geoState.status === 'error' && (
              <span className="text-xs text-danger-500">{geoState.message}</span>
            )}
          </div>

          {dq.trim() && (
            <div className="mt-5">
              <p className="text-xs uppercase tracking-widest text-ink-500 mb-2">Results</p>
              {loading ? (
                <Skeleton className="h-20" />
              ) : matches.length === 0 ? (
                <EmptyState title="No matches" description="Try a city or famous landmark." />
              ) : (
                <div className="space-y-2">
                  {matches.map((d) => (
                    <PlaceRow key={d.id} d={d} onClick={() => setSelected(d)} />
                  ))}
                </div>
              )}
            </div>
          )}

          {!dq.trim() && recent.length > 0 && (
            <section className="mt-6">
              <p className="text-xs uppercase tracking-widest text-ink-500 mb-2">Recent</p>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button
                    key={r}
                    onClick={() => setQ(r)}
                    className="px-3 py-1.5 rounded-full bg-mist-100 text-forest-900 text-xs hover:bg-cream-200 transition-colors"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </section>
          )}

          {!dq.trim() && savedPlaces.length > 0 && (
            <section className="mt-6">
              <p className="text-xs uppercase tracking-widest text-ink-500 mb-2">Saved places</p>
              <div className="space-y-2">
                {savedPlaces.slice(0, 6).map((d) => (
                  <PlaceRow key={d.id} d={d} onClick={() => setSelected(d)} />
                ))}
              </div>
            </section>
          )}

          {selected && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6"
            >
              <Card padded={false} className="overflow-hidden">
                <div className="relative h-40">
                  <SmartImage
                    src={selected.image}
                    alt={selected.name}
                    containerClassName="absolute inset-0"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-forest-900/70 to-transparent" />
                  <div className="absolute bottom-3 left-4 text-cream-50">
                    <h3 className="font-serif text-2xl">{selected.name}</h3>
                    <p className="text-xs">{selected.country}</p>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-sm text-ink-500 dark:text-cream-50/70">{selected.tagline}</p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {PROVIDERS.map((p) => (
                      <button
                        key={p}
                        onClick={() => openProvider(p, selected)}
                        className="group flex items-center justify-between p-3 rounded-xl border border-sage-300/40 hover:border-sage-500 hover:bg-mist-100 dark:hover:bg-forest-700/40 transition-all duration-200 active:scale-[0.98]"
                      >
                        <div className="flex items-center gap-2.5">
                          <MapPin className="h-4 w-4 text-sage-700" />
                          <span className="text-sm font-medium">{providerLabel[p]}</span>
                        </div>
                        <span className="text-xs text-ink-500 group-hover:text-forest-900 dark:group-hover:text-cream-50 transition-colors">
                          Open →
                        </span>
                      </button>
                    ))}
                  </div>
                  <Link
                    to={`/destination/${selected.id}`}
                    className="mt-4 inline-flex items-center text-sm text-sage-700 font-medium hover:underline"
                  >
                    Full destination guide →
                  </Link>
                </div>
              </Card>
            </motion.div>
          )}
        </div>

        {/* SIDE PANEL */}
        <aside className="space-y-4">
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="h-4 w-4 text-sage-700" />
              <h3 className="font-serif text-lg">Right now</h3>
            </div>
            <p className="font-mono text-3xl text-forest-900 dark:text-cream-50">{localTime}</p>
            <p className="text-xs text-ink-500 mt-1">
              {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </p>
          </Card>

          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Sun className="h-4 w-4 text-warning-500" />
              <h3 className="font-serif text-lg">Prayer times</h3>
            </div>
            <ul className="space-y-2">
              {PRAYER_TIMES.map((p) => (
                <li key={p.name} className="flex items-center justify-between text-sm">
                  <span className="text-ink-500">{p.name}</span>
                  <span className="font-mono text-forest-900 dark:text-cream-50">{p.time}</span>
                </li>
              ))}
            </ul>
            <p className="text-[10px] text-ink-500 mt-3">Static reference times — connect to your local mosque app for accurate timing.</p>
          </Card>

          <Card>
            <h3 className="font-serif text-lg mb-2">Currency cheat-sheet</h3>
            <ul className="text-sm space-y-1.5 font-mono">
              <li className="flex justify-between"><span>1 USD</span><span>3.67 AED</span></li>
              <li className="flex justify-between"><span>1 USD</span><span>3.75 SAR</span></li>
              <li className="flex justify-between"><span>1 USD</span><span>83.5 INR</span></li>
              <li className="flex justify-between"><span>1 USD</span><span>0.71 JOD</span></li>
              <li className="flex justify-between"><span>1 USD</span><span>49 EGP</span></li>
            </ul>
            <p className="text-[10px] text-ink-500 mt-3">Indicative rates only.</p>
          </Card>
        </aside>
      </div>
    </PageWrapper>
  );
}

function PlaceRow({ d, onClick }: { d: Destination; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 p-3 rounded-2xl border border-sage-300/30 bg-white dark:bg-forest-900/40',
        'hover:shadow-soft hover:-translate-y-0.5 transition-all duration-200 text-left active:scale-[0.99]',
      )}
    >
      <div className="h-12 w-12 rounded-xl overflow-hidden shrink-0">
        <SmartImage src={d.image} alt={d.name} containerClassName="h-full w-full" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-forest-900 dark:text-cream-50">{d.name}</p>
        <p className="text-xs text-ink-500 truncate">{d.country} · {d.tagline}</p>
      </div>
      <span className="text-xs text-sage-700 font-medium">Open →</span>
    </button>
  );
}
