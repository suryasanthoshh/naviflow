import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckSquare, Plus, Trash2, Sparkles, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/shared/EmptyState';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { Checklists, type Checklist } from '@/lib/api';
import { CHECKLIST_TEMPLATES } from '@/lib/destinations';
import { cn } from '@/lib/utils';
import { playChime } from '@/lib/soundFx';
import { NumberRoll } from '@/components/shared/NumberRoll';
import { PullToRefresh } from '@/components/shared/PullToRefresh';

export default function ChecklistsPage() {
  const [lists, setLists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [chosenTemplate, setChosenTemplate] = useState<typeof CHECKLIST_TEMPLATES[number] | null>(null);
  const [celebrate, setCelebrate] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await Checklists.list();
      setLists(data);
    } catch {
      toast.error('Could not load checklists');
    }
  }, []);

  useEffect(() => {
    Checklists.list()
      .then(setLists)
      .catch(() => toast.error('Could not load checklists'))
      .finally(() => setLoading(false));
  }, []);

  const createFromTemplate = async (t: typeof CHECKLIST_TEMPLATES[number]) => {
    try {
      const list = await Checklists.create({
        title: t.title,
        category: t.category,
        items: t.items,
      });
      setLists((curr) => [list, ...curr]);
      toast.success(`Added ${t.title}`);
      setCreating(false);
      setChosenTemplate(null);
    } catch {
      toast.error('Could not create checklist');
    }
  };

  const createBlank = async () => {
    if (!newTitle.trim()) return;
    try {
      const list = await Checklists.create({ title: newTitle, category: 'custom', items: [] });
      setLists((curr) => [list, ...curr]);
      toast.success('Checklist created');
      setNewTitle('');
      setCreating(false);
    } catch {
      toast.error('Could not create');
    }
  };

  const toggleItem = async (listId: string, itemId: string, done: boolean) => {
    setLists((curr) =>
      curr.map((l) =>
        l.id === listId
          ? { ...l, items: l.items.map((i) => (i.id === itemId ? { ...i, done } : i)) }
          : l,
      ),
    );
    try {
      const updated = await Checklists.updateItem(itemId, { done });
      setLists((curr) => curr.map((l) => (l.id === listId ? updated : l)));
      const allDone = updated.items.length > 0 && updated.items.every((i) => i.done);
      if (allDone && done) {
        setCelebrate(listId);
        setTimeout(() => setCelebrate(null), 2000);
        playChime();
        toast.success(`🎉 ${updated.title} — all done!`);
      }
    } catch {
      toast.error('Could not save');
    }
  };

  const addItem = async (listId: string, label: string) => {
    if (!label.trim()) return;
    try {
      const updated = await Checklists.addItem(listId, label);
      setLists((curr) => curr.map((l) => (l.id === listId ? updated : l)));
    } catch {
      toast.error('Could not add');
    }
  };

  const removeItem = async (listId: string, itemId: string) => {
    try {
      const updated = await Checklists.deleteItem(itemId);
      setLists((curr) => curr.map((l) => (l.id === listId ? updated : l)));
    } catch {
      toast.error('Could not delete');
    }
  };

  const removeList = async (listId: string) => {
    const before = lists;
    setLists((curr) => curr.filter((l) => l.id !== listId));
    try {
      await Checklists.remove(listId);
      toast.success('Checklist deleted', {
        action: { label: 'Undo', onClick: () => setLists(before) },
      });
    } catch {
      toast.error('Could not delete');
      setLists(before);
    }
  };

  const shareList = async (l: Checklist) => {
    const text = `${l.title}\n\n${l.items.map((i) => `${i.done ? '✓' : '☐'} ${i.label}`).join('\n')}`;
    try {
      if (navigator.share) await navigator.share({ title: l.title, text });
      else {
        await navigator.clipboard.writeText(text);
        toast.success('Copied to clipboard');
      }
    } catch {
      /* user dismissed */
    }
  };

  return (
    <PageWrapper
      title="Checklists"
      subtitle="Smart templates plus anything you'd hate to forget."
      actions={
        <Button icon={<Plus />} onClick={() => setCreating(true)}>
          New list
        </Button>
      }
    >
      <PullToRefresh onRefresh={refresh}>
      {loading ? (
        <div className="grid md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : lists.length === 0 ? (
        <EmptyState
          icon={<CheckSquare />}
          title="No checklists yet"
          description="Spin one up from a template — Documents, Packing, Pre-departure, Cultural prep."
          action={
            <Button icon={<Sparkles />} onClick={() => setCreating(true)}>
              Use a template
            </Button>
          }
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {lists.map((l) => (
            <ChecklistCard
              key={l.id}
              list={l}
              celebrating={celebrate === l.id}
              onToggle={(itemId, done) => toggleItem(l.id, itemId, done)}
              onAdd={(label) => addItem(l.id, label)}
              onRemoveItem={(itemId) => removeItem(l.id, itemId)}
              onRemoveList={() => removeList(l.id)}
              onShare={() => shareList(l)}
            />
          ))}
        </div>
      )}

      </PullToRefresh>

      <Modal
        open={creating}
        onClose={() => {
          setCreating(false);
          setChosenTemplate(null);
        }}
        title="New checklist"
        description="Start blank or use a smart template."
      >
        <div className="space-y-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-ink-500 mb-2">Templates</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {CHECKLIST_TEMPLATES.map((t) => (
                <button
                  key={t.title}
                  onClick={() => createFromTemplate(t)}
                  className="p-4 rounded-2xl border border-sage-300/40 text-left hover:border-sage-500 hover:bg-mist-100 transition-all duration-200 active:scale-[0.98]"
                >
                  <p className="font-serif text-lg">{t.title}</p>
                  <p className="text-xs text-ink-500 mt-1">{t.items.length} starter items</p>
                </button>
              ))}
            </div>
          </div>
          <div className="pt-4 border-t border-sage-300/30">
            <p className="text-xs uppercase tracking-widest text-ink-500 mb-2">Or start blank</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createBlank();
              }}
              className="flex gap-2"
            >
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Photography kit"
                className="flex-1"
              />
              <Button type="submit" disabled={!newTitle.trim()}>
                Create
              </Button>
            </form>
          </div>
        </div>
      </Modal>
    </PageWrapper>
  );
}

function ChecklistCard({
  list,
  onToggle,
  onAdd,
  onRemoveItem,
  onRemoveList,
  onShare,
  celebrating,
}: {
  list: Checklist;
  onToggle: (itemId: string, done: boolean) => void;
  onAdd: (label: string) => void;
  onRemoveItem: (itemId: string) => void;
  onRemoveList: () => void;
  onShare: () => void;
  celebrating: boolean;
}) {
  const [adding, setAdding] = useState('');
  const progress = useMemo(() => {
    const total = list.items.length;
    if (!total) return 0;
    return Math.round((list.items.filter((i) => i.done).length / total) * 100);
  }, [list.items]);

  return (
    <Card padded={false} className="overflow-hidden relative">
      {celebrating && <Confetti />}
      <div className="px-5 pt-5 pb-3 border-b border-sage-300/20">
        <div className="flex items-center gap-2">
          <h3 className="font-serif text-xl text-forest-900 dark:text-cream-50 flex-1 truncate">{list.title}</h3>
          <button
            onClick={onShare}
            aria-label="Share"
            className="h-8 w-8 inline-flex items-center justify-center rounded-full text-ink-500 hover:bg-mist-100 hover:text-forest-900 transition-colors"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            onClick={onRemoveList}
            aria-label="Delete checklist"
            className="h-8 w-8 inline-flex items-center justify-center rounded-full text-ink-500 hover:bg-mist-100 hover:text-danger-500 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-ink-500 mb-1.5">
            <span>
              <NumberRoll value={list.items.filter((i) => i.done).length} /> / {list.items.length}
            </span>
            <span className="font-mono">
              <NumberRoll value={progress} />%
            </span>
          </div>
          <div
            className="h-1.5 rounded-full bg-sage-300/30 overflow-hidden"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <motion.div
              initial={false}
              animate={{ scaleX: progress / 100 }}
              transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
              style={{ transformOrigin: 'left' }}
              className="h-full w-full bg-sage-700"
            />
          </div>
        </div>
      </div>

      <ul className="px-2 py-2 max-h-80 overflow-y-auto">
        <AnimatePresence initial={false}>
          {list.items.map((i) => (
            <motion.li
              key={i.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className="group flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-mist-100 dark:hover:bg-forest-900/40 transition-colors"
            >
              <button
                onClick={() => onToggle(i.id, !i.done)}
                className={cn(
                  'h-5 w-5 rounded-md border-2 inline-flex items-center justify-center shrink-0 transition-all duration-200',
                  i.done
                    ? 'bg-sage-700 border-sage-700 text-cream-50'
                    : 'border-sage-300 hover:border-sage-500',
                )}
                aria-label={i.done ? 'Mark not done' : 'Mark done'}
              >
                {i.done && (
                  <motion.svg
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.2 }}
                    viewBox="0 0 16 16"
                    className="h-3 w-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                  >
                    <path d="M3 8.5L6.5 12 13 4.5" />
                  </motion.svg>
                )}
              </button>
              <span className="flex-1 text-sm relative">
                <span
                  className={cn(
                    'transition-opacity duration-200',
                    i.done && 'opacity-60 text-ink-500',
                  )}
                >
                  {i.label}
                </span>
                <motion.span
                  aria-hidden
                  initial={false}
                  animate={{ scaleX: i.done ? 1 : 0 }}
                  transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                  style={{ transformOrigin: 'left' }}
                  className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-px bg-current"
                />
              </span>
              <button
                onClick={() => onRemoveItem(i.id)}
                aria-label="Remove"
                className="opacity-0 group-hover:opacity-100 h-7 w-7 rounded-full inline-flex items-center justify-center text-ink-500 hover:text-danger-500 transition-all"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(adding);
          setAdding('');
        }}
        className="px-3 pb-3 pt-1 flex gap-2"
      >
        <input
          value={adding}
          onChange={(e) => setAdding(e.target.value)}
          placeholder="Add an item…"
          className="flex-1 h-9 px-3 rounded-xl bg-mist-100 dark:bg-forest-900/40 text-sm outline-none focus:ring-2 focus:ring-sage-500/30"
        />
        <Button type="submit" size="sm" disabled={!adding.trim()}>
          Add
        </Button>
      </form>
    </Card>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 24 });
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((_, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 1, x: '50%', y: '50%' }}
          animate={{
            opacity: 0,
            x: `${50 + (Math.random() - 0.5) * 200}%`,
            y: `${50 + (Math.random() - 0.5) * 200}%`,
            rotate: Math.random() * 360,
          }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          className="absolute h-2 w-2 rounded-sm"
          style={{
            background: ['#8FAF6E', '#D4A84B', '#C2D4A0', '#C75B4A'][i % 4],
            left: 0,
            top: 0,
          }}
        />
      ))}
    </div>
  );
}
