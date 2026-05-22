import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { useUserStore } from '@/store/useUserStore';
import { ALL_VIBES, BUDGET_TIERS, REGIONS } from '@/lib/destinations';
import { Preferences } from '@/lib/api';
import { cn } from '@/lib/utils';

const STEPS = 3;

export default function Onboarding() {
  const navigate = useNavigate();
  const setPrefs = useUserStore((s) => s.setPrefs);
  const stored = useUserStore.getState();
  const [step, setStep] = useState(0);
  const [region, setRegion] = useState(stored.homeRegion);
  const [vibes, setVibes] = useState<string[]>(stored.vibes);
  const [budget, setBudget] = useState<1 | 2 | 3 | null>(stored.budgetTier);

  const toggleVibe = (v: string) =>
    setVibes((curr) => (curr.includes(v) ? curr.filter((x) => x !== v) : [...curr, v]));

  const finish = async () => {
    setPrefs({ homeRegion: region, vibes: vibes as any, budgetTier: budget, onboarded: true });
    try {
      await Preferences.update({ homeRegion: region, vibes, budgetTier: budget });
    } catch {
      /* offline-tolerant */
    }
    navigate('/');
  };

  const skip = () => {
    setPrefs({ onboarded: true });
    navigate('/');
  };

  const canNext =
    (step === 0 && !!region) || (step === 1 && vibes.length > 0) || (step === 2 && !!budget);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen bg-cream-50 dark:bg-[#1B221A] flex flex-col"
    >
      <header className="px-6 pt-8 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌿</span>
          <span className="font-serif text-2xl text-forest-900 dark:text-cream-50">Wanderly</span>
        </div>
        <button
          onClick={skip}
          className="text-sm text-ink-500 hover:text-forest-900 dark:hover:text-cream-50 transition-colors"
        >
          Skip
        </button>
      </header>

      <div className="px-6 py-3 flex items-center gap-2 max-w-md mx-auto w-full">
        {Array.from({ length: STEPS }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors duration-300',
              i <= step ? 'bg-sage-700' : 'bg-sage-300/30',
            )}
          />
        ))}
      </div>

      <main className="flex-1 px-6 py-10 max-w-md mx-auto w-full flex flex-col">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.section
              key="step-0"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="font-serif text-4xl text-forest-900 dark:text-cream-50">Where do you call home?</h1>
              <p className="text-ink-500 dark:text-cream-50/70 mt-2">
                We'll tailor your feed to favourites near you.
              </p>
              <div className="mt-8 space-y-3">
                {REGIONS.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRegion(r)}
                    className={cn(
                      'w-full p-5 rounded-2xl border text-left transition-all duration-200 active:scale-[0.99]',
                      region === r
                        ? 'border-sage-700 bg-sage-700/10 shadow-soft'
                        : 'border-sage-300/40 hover:border-sage-300 hover:bg-mist-100/60 dark:hover:bg-forest-900/40',
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-serif text-xl text-forest-900 dark:text-cream-50">{r}</span>
                      {region === r && <Check className="h-5 w-5 text-sage-700" />}
                    </div>
                  </button>
                ))}
              </div>
            </motion.section>
          )}

          {step === 1 && (
            <motion.section
              key="step-1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="font-serif text-4xl text-forest-900 dark:text-cream-50">Pick your travel vibes.</h1>
              <p className="text-ink-500 dark:text-cream-50/70 mt-2">Choose at least one. Tap as many as you like.</p>
              <div className="mt-8 flex flex-wrap gap-2">
                {ALL_VIBES.map((v) => (
                  <Chip key={v} active={vibes.includes(v)} onClick={() => toggleVibe(v)}>
                    {v}
                  </Chip>
                ))}
              </div>
            </motion.section>
          )}

          {step === 2 && (
            <motion.section
              key="step-2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
            >
              <h1 className="font-serif text-4xl text-forest-900 dark:text-cream-50">How do you travel?</h1>
              <p className="text-ink-500 dark:text-cream-50/70 mt-2">Pick a default — you can change this anytime.</p>
              <div className="mt-8 space-y-3">
                {BUDGET_TIERS.map((b) => (
                  <button
                    key={b.tier}
                    onClick={() => setBudget(b.tier)}
                    className={cn(
                      'w-full p-5 rounded-2xl border text-left transition-all duration-200 active:scale-[0.99]',
                      budget === b.tier
                        ? 'border-sage-700 bg-sage-700/10 shadow-soft'
                        : 'border-sage-300/40 hover:border-sage-300 hover:bg-mist-100/60 dark:hover:bg-forest-900/40',
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-2xl text-sage-700 w-10 text-center">{b.symbol}</span>
                      <div className="flex-1">
                        <p className="font-serif text-xl text-forest-900 dark:text-cream-50">{b.label}</p>
                        <p className="text-sm text-ink-500 dark:text-cream-50/60">{b.hint}</p>
                      </div>
                      {budget === b.tier && <Check className="h-5 w-5 text-sage-700" />}
                    </div>
                  </button>
                ))}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      <footer className="px-6 py-6 pb-safe max-w-md mx-auto w-full flex gap-3">
        {step > 0 && (
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Back
          </Button>
        )}
        <div className="flex-1" />
        {step < STEPS - 1 ? (
          <Button disabled={!canNext} onClick={() => setStep((s) => s + 1)} trailingIcon={<ArrowRight />}>
            Continue
          </Button>
        ) : (
          <Button disabled={!canNext} onClick={finish} trailingIcon={<ArrowRight />}>
            Start exploring
          </Button>
        )}
      </footer>
    </motion.div>
  );
}
