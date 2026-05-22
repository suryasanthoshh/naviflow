import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { MapPin, Plus, Globe, Calendar, ScrollText, Lightbulb, Sun } from 'lucide-react';
import { SaveHeart } from '@/components/shared/SaveHeart';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/shared/SmartImage';
import { Assistant, Destinations, Trips, type Destination, Memory } from '@/lib/api';
import { useMemoryStore } from '@/store/useMemoryStore';
import { useTripStore } from '@/store/useTripStore';
import { mapLinks } from '@/lib/mapLinks';
import { budgetTierToSymbol, cn, formatCurrency } from '@/lib/utils';

type Tab = 'overview' | 'highlights' | 'tips' | 'climate';

export default function DestinationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [dest, setDest] = useState<Destination | null>(null);
  const [related, setRelated] = useState<Destination[]>([]);
  const [tab, setTab] = useState<Tab>('overview');
  const saved = useMemoryStore((s) => s.saved);
  const toggleSave = useMemoryStore((s) => s.toggleSave);
  const addTrip = useTripStore((s) => s.add);
  const { scrollY } = useScroll();
  const parallaxY = useTransform(scrollY, [0, 400], [0, 80]);
  const parallaxScale = useTransform(scrollY, [0, 400], [1, 1.1]);

  useEffect(() => {
    if (!id) return;
    Destinations.get(id)
      .then((d) => {
        setDest(d);
        Memory.event('viewed', d.id).catch(() => {});
        Assistant.related(d.id)
          .then((items) => setRelated(items.slice(0, 6)))
          .catch(() => {});
      })
      .catch(() => toast.error('Could not find destination'));
  }, [id]);

  const isSaved = dest ? saved.includes(dest.id) : false;

  const addToPlan = async () => {
    if (!dest) return;
    try {
      const trip = await Trips.create({
        title: `Trip to ${dest.name}`,
        destinationId: dest.id,
        coverImage: dest.image,
        status: 'planning',
      });
      addTrip(trip);
      Memory.event('planned', dest.id).catch(() => {});
      toast.success(`Plan started — ${dest.name}`, {
        action: { label: 'Open', onClick: () => navigate(`/planner/${trip.id}`) },
      });
    } catch {
      toast.error('Could not start plan');
    }
  };

  if (!dest) {
    return (
      <PageWrapper bare>
        <div className="max-w-4xl mx-auto p-6">
          <Skeleton className="h-72 w-full mb-6 rounded-3xl" />
          <Skeleton className="h-8 w-1/2 mb-3" />
          <SkeletonText lines={4} />
        </div>
      </PageWrapper>
    );
  }

  const tabs: Array<{ key: Tab; label: string; icon: typeof MapPin }> = [
    { key: 'overview', label: 'Overview', icon: Globe },
    { key: 'highlights', label: 'Highlights', icon: MapPin },
    { key: 'tips', label: 'Tips', icon: Lightbulb },
    { key: 'climate', label: 'When to go', icon: Sun },
  ];

  return (
    <PageWrapper bare>
      <div className="relative h-[60vh] min-h-[360px] overflow-hidden">
        <motion.div style={{ y: parallaxY, scale: parallaxScale }} className="absolute inset-0">
          <SmartImage
            src={dest.image}
            alt={dest.name}
            fallbackSeed={dest.id}
            containerClassName="h-full w-full"
            eager
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-forest-900/80 via-forest-900/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 md:p-12 text-cream-50">
          <p className="text-xs uppercase tracking-widest text-cream-100/80">
            {dest.country} · {dest.region}
          </p>
          <h1 className="font-serif text-5xl md:text-6xl">{dest.name}</h1>
          <p className="mt-2 text-base md:text-lg text-cream-50/90 max-w-2xl">{dest.tagline}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {dest.vibes.slice(0, 5).map((v) => (
              <span key={v} className="px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs">
                {v}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="sticky top-[57px] z-10 bg-cream-50/95 dark:bg-[#1B221A]/95 backdrop-blur-md border-b border-sage-300/30">
        <div className="px-4 md:px-12 max-w-5xl mx-auto flex items-center gap-1 overflow-x-auto no-scrollbar">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                'inline-flex items-center gap-2 px-3 py-3 text-sm font-medium border-b-2 transition-colors shrink-0',
                tab === key
                  ? 'border-sage-700 text-forest-900 dark:text-cream-50'
                  : 'border-transparent text-ink-500 hover:text-forest-900 dark:hover:text-cream-50',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
          <div className="flex-1" />
          <div className="hidden sm:flex items-center gap-2 py-2">
            <Button
              variant={isSaved ? 'secondary' : 'outline'}
              size="sm"
              icon={<SaveHeart active={isSaved} size={16} />}
              onClick={() => toggleSave(dest.id)}
            >
              {isSaved ? 'Saved' : 'Save'}
            </Button>
            <Button size="sm" icon={<Plus />} onClick={addToPlan}>
              Plan
            </Button>
          </div>
        </div>
      </div>

      <div className="px-4 md:px-12 max-w-5xl mx-auto py-8 grid md:grid-cols-[1fr_280px] gap-8">
        <article>
          {tab === 'overview' && (
            <motion.section
              key="overview"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <Card>
                <p className="text-base leading-relaxed text-forest-700 dark:text-cream-50/80">
                  {dest.tagline}. {dest.name} sits in {dest.country} where {dest.vibes.slice(0, 2).join(' and ').toLowerCase()} travel meets {dest.vibes.slice(2, 4).join(' and ').toLowerCase() || 'authentic discovery'}.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <Info label="Currency" value={dest.currency} mono />
                  <Info label="Languages" value={dest.language.join(', ')} />
                  <Info label="Budget tier" value={`${budgetTierToSymbol(dest.budgetTier)} ${dest.budgetTier === 1 ? 'Budget' : dest.budgetTier === 2 ? 'Mid' : 'Luxury'}`} />
                  <Info label="Visa" value={dest.visaInfo} />
                </div>
              </Card>

              <Card>
                <h3 className="font-serif text-xl mb-3">Daily costs</h3>
                <div className="grid grid-cols-3 gap-3">
                  {(['budget', 'mid', 'luxury'] as const).map((tier) => (
                    <div key={tier} className="rounded-2xl bg-mist-100/70 dark:bg-forest-900/40 p-4 text-center">
                      <p className="text-[10px] uppercase tracking-widest text-ink-500">{tier}</p>
                      <p className="font-serif text-2xl mt-1">
                        {formatCurrency(dest.avgDailyCost[tier], 'USD')}
                      </p>
                      <p className="text-[10px] text-ink-500">per day</p>
                    </div>
                  ))}
                </div>
              </Card>
            </motion.section>
          )}

          {tab === 'highlights' && (
            <motion.section
              key="highlights"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Card>
                <h3 className="font-serif text-xl mb-3">Must-do</h3>
                <ul className="space-y-3">
                  {dest.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <span className="mt-0.5 h-6 w-6 rounded-full bg-sage-700 text-cream-50 inline-flex items-center justify-center text-xs font-mono">
                        {i + 1}
                      </span>
                      <span className="text-sm text-forest-700 dark:text-cream-50/80 leading-relaxed">{h}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </motion.section>
          )}

          {tab === 'tips' && (
            <motion.section
              key="tips"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Card>
                <h3 className="font-serif text-xl mb-3">Local know-how</h3>
                <ul className="space-y-3">
                  {dest.tips.map((t, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <Lightbulb className="h-4 w-4 text-warning-500 mt-0.5 shrink-0" />
                      <span className="text-sm leading-relaxed">{t}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </motion.section>
          )}

          {tab === 'climate' && (
            <motion.section
              key="climate"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Card>
                <h3 className="font-serif text-xl mb-1">Best months to visit</h3>
                <p className="text-sm text-ink-500 mb-4">Based on weather, crowds, and seasonal events.</p>
                <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                  {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m) => {
                    const good = dest.bestMonths.includes(m);
                    return (
                      <div
                        key={m}
                        className={cn(
                          'aspect-square rounded-lg flex items-center justify-center text-[10px] font-medium',
                          good
                            ? 'bg-sage-700 text-cream-50'
                            : 'bg-mist-100 text-ink-500 dark:bg-forest-900/40',
                        )}
                      >
                        {m}
                      </div>
                    );
                  })}
                </div>
              </Card>
            </motion.section>
          )}
        </article>

        <aside className="space-y-4">
          <Card>
            <h4 className="font-serif text-lg mb-2">Quick actions</h4>
            <div className="space-y-2">
              <a
                href={mapLinks.google(dest.coords)}
                target="_blank"
                rel="noopener"
                className="flex items-center justify-between p-3 rounded-xl bg-mist-100 hover:bg-cream-200 text-sm font-medium transition-colors dark:bg-forest-900/40"
              >
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-sage-700" /> Open in Google Maps
                </span>
                <span className="text-xs text-ink-500">→</span>
              </a>
              <a
                href={mapLinks.waze(dest.coords)}
                target="_blank"
                rel="noopener"
                className="flex items-center justify-between p-3 rounded-xl bg-mist-100 hover:bg-cream-200 text-sm font-medium transition-colors dark:bg-forest-900/40"
              >
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-sage-700" /> Drive with Waze
                </span>
                <span className="text-xs text-ink-500">→</span>
              </a>
              <Button className="w-full" icon={<Plus />} onClick={addToPlan}>
                Add to a new plan
              </Button>
              <Button
                variant={isSaved ? 'secondary' : 'outline'}
                className="w-full"
                icon={<SaveHeart active={isSaved} size={16} />}
                onClick={() => toggleSave(dest.id)}
              >
                {isSaved ? 'Saved' : 'Save'}
              </Button>
            </div>
          </Card>

          <Card>
            <h4 className="font-serif text-lg mb-2 inline-flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-sage-700" />
              Visa
            </h4>
            <p className="text-sm text-ink-500 dark:text-cream-50/70">{dest.visaInfo}</p>
          </Card>
        </aside>
      </div>

      {related.length > 0 && (
        <div className="px-4 md:px-12 max-w-6xl mx-auto pb-16">
          <h3 className="font-serif text-2xl mb-4">You might also love</h3>
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {related.map((r) => (
              <Link
                key={r.id}
                to={`/destination/${r.id}`}
                className="group shrink-0 w-56 rounded-2xl overflow-hidden bg-white dark:bg-forest-900/40 border border-sage-300/30 hover:shadow-lift hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="relative h-32 overflow-hidden">
                  <div className="absolute inset-0 transition-transform duration-300 ease-out group-hover:scale-105">
                    <SmartImage src={r.image} alt={r.name} containerClassName="h-full w-full" fallbackSeed={r.id} />
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-900/40 via-forest-900/0 to-transparent opacity-60 group-hover:opacity-90 transition-opacity duration-300" />
                  <span
                    aria-hidden
                    className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-white/90 text-forest-900 text-[10px] font-medium tracking-wider uppercase opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                  >
                    View
                  </span>
                </div>
                <div className="p-3">
                  <p className="font-serif text-lg leading-tight">{r.name}</p>
                  <p className="text-xs text-ink-500">{r.country}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </PageWrapper>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-ink-500">{label}</p>
      <p className={cn('mt-0.5', mono && 'font-mono')}>{value}</p>
    </div>
  );
}
