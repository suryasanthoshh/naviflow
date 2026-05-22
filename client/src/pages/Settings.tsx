import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, Sun, Download, Trash2, RefreshCcw, User } from 'lucide-react';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Chip } from '@/components/ui/Chip';
import { Modal } from '@/components/ui/Modal';
import { useUserStore } from '@/store/useUserStore';
import { useMemoryStore } from '@/store/useMemoryStore';
import { useTripStore } from '@/store/useTripStore';
import { Preferences } from '@/lib/api';
import { ALL_VIBES, BUDGET_TIERS, REGIONS } from '@/lib/destinations';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const navigate = useNavigate();
  const user = useUserStore();
  const memoryReset = useMemoryStore((s) => s.resetAll);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [busy, setBusy] = useState(false);

  const updatePrefs = async (patch: Partial<typeof user>) => {
    user.setPrefs(patch);
    try {
      await Preferences.update(patch as Record<string, unknown>);
    } catch {
      /* offline-tolerant */
    }
  };

  const toggleVibe = (v: string) => {
    const next = user.vibes.includes(v as any)
      ? user.vibes.filter((x) => x !== v)
      : [...user.vibes, v as any];
    updatePrefs({ vibes: next as any });
  };

  const exportData = async () => {
    setBusy(true);
    try {
      const data = await Preferences.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wanderly-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Exported');
    } catch {
      toast.error('Could not export');
    } finally {
      setBusy(false);
    }
  };

  const wipeEverything = async () => {
    setBusy(true);
    try {
      await Preferences.wipe();
      memoryReset();
      useTripStore.setState({ trips: [], hydrated: true });
      user.reset();
      toast.success('Everything cleared');
      setConfirmWipe(false);
      navigate('/onboarding');
    } catch {
      toast.error('Could not clear');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageWrapper title="Settings" subtitle="Your preferences, your data.">
      <div className="space-y-5">
        <Card>
          <div className="flex items-center gap-3 mb-4">
            <User className="h-4 w-4 text-sage-700" />
            <h3 className="font-serif text-xl">Profile</h3>
          </div>
          <Input
            label="Display name"
            value={user.name}
            onChange={(e) => user.setPrefs({ name: e.target.value })}
            onBlur={() => updatePrefs({ name: user.name })}
          />
        </Card>

        <Card>
          <h3 className="font-serif text-xl mb-3">Home region</h3>
          <div className="flex flex-wrap gap-2">
            {REGIONS.map((r) => (
              <Chip key={r} active={user.homeRegion === r} onClick={() => updatePrefs({ homeRegion: r })}>
                {r}
              </Chip>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-serif text-xl mb-3">Budget</h3>
          <div className="grid sm:grid-cols-3 gap-2">
            {BUDGET_TIERS.map((b) => (
              <button
                key={b.tier}
                onClick={() => updatePrefs({ budgetTier: b.tier })}
                className={cn(
                  'p-4 rounded-2xl border text-left transition-all duration-200 active:scale-[0.98]',
                  user.budgetTier === b.tier
                    ? 'border-sage-700 bg-sage-700/10'
                    : 'border-sage-300/40 hover:border-sage-300',
                )}
              >
                <span className="font-mono text-xl text-sage-700">{b.symbol}</span>
                <p className="font-serif text-lg mt-1">{b.label}</p>
                <p className="text-xs text-ink-500">{b.hint}</p>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-serif text-xl mb-3">Your vibes</h3>
          <div className="flex flex-wrap gap-2">
            {ALL_VIBES.map((v) => (
              <Chip key={v} active={user.vibes.includes(v)} onClick={() => toggleVibe(v)} size="sm">
                {v}
              </Chip>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-xl">Dark mode</h3>
              <p className="text-sm text-ink-500">Easy on the eyes at night.</p>
            </div>
            <button
              onClick={user.toggleDark}
              aria-pressed={user.darkMode}
              className={cn(
                'h-7 w-12 rounded-full relative transition-colors duration-200',
                user.darkMode ? 'bg-sage-700' : 'bg-sage-300/40',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow-soft inline-flex items-center justify-center transition-transform duration-200',
                  user.darkMode && 'translate-x-5',
                )}
              >
                {user.darkMode ? <Moon className="h-3 w-3 text-forest-900" /> : <Sun className="h-3 w-3 text-warning-500" />}
              </span>
            </button>
          </div>
        </Card>

        <Card>
          <h3 className="font-serif text-xl mb-1">Your data</h3>
          <p className="text-sm text-ink-500 mb-4">Everything is stored locally on this device.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Download />} onClick={exportData} loading={busy}>
              Export as JSON
            </Button>
            <Button
              variant="outline"
              icon={<RefreshCcw />}
              onClick={() => {
                memoryReset();
                toast.success('Local memory reset');
              }}
            >
              Reset swipe memory
            </Button>
            <Button variant="danger" icon={<Trash2 />} onClick={() => setConfirmWipe(true)}>
              Delete all data
            </Button>
          </div>
        </Card>
      </div>

      <Modal
        open={confirmWipe}
        onClose={() => setConfirmWipe(false)}
        title="Delete everything?"
        description="Trips, checklists, expenses, and preferences will all be cleared. This can't be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmWipe(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={wipeEverything} loading={busy}>
              Yes, delete it all
            </Button>
          </>
        }
      />
    </PageWrapper>
  );
}
