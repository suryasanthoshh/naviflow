import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Trash2, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { PageWrapper } from '@/components/shared/PageWrapper';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/shared/EmptyState';
import { Expenses, type Expense, type Trip } from '@/lib/api';
import { useTripStore } from '@/store/useTripStore';
import { cn, formatCurrency } from '@/lib/utils';
import { NumberRoll } from '@/components/shared/NumberRoll';

const CATEGORIES: Array<{ key: Expense['category']; label: string; color: string }> = [
  { key: 'food', label: 'Food', color: '#D4A84B' },
  { key: 'transport', label: 'Transport', color: '#6B8E4E' },
  { key: 'lodging', label: 'Lodging', color: '#3B4A2F' },
  { key: 'activities', label: 'Activities', color: '#8FAF6E' },
  { key: 'shopping', label: 'Shopping', color: '#C75B4A' },
  { key: 'other', label: 'Other', color: '#5C6B4F' },
];

export default function BudgetPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const trips = useTripStore((s) => s.trips);
  const refresh = useTripStore((s) => s.refresh);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<{ category: Expense['category']; amount: string; currency: string; label: string }>({
    category: 'food',
    amount: '',
    currency: 'USD',
    label: '',
  });

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (tripId) {
      const t = trips.find((x) => x.id === tripId);
      if (t) setActiveTrip(t);
    } else if (trips.length > 0) {
      setActiveTrip(trips[0]);
    }
  }, [tripId, trips]);

  useEffect(() => {
    if (!activeTrip) return;
    setLoading(true);
    Expenses.forTrip(activeTrip.id)
      .then(setExpenses)
      .catch(() => toast.error('Could not load expenses'))
      .finally(() => setLoading(false));
  }, [activeTrip]);

  const totals = useMemo(() => {
    const byCat = new Map<string, number>();
    let sum = 0;
    expenses.forEach((e) => {
      byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount);
      sum += e.amount;
    });
    return { byCat, sum };
  }, [expenses]);

  const addExpense = async () => {
    if (!activeTrip || !form.amount) return;
    try {
      const created = await Expenses.create({
        tripId: activeTrip.id,
        category: form.category,
        amount: Number(form.amount),
        currency: form.currency,
        label: form.label || null,
      });
      setExpenses((curr) => [created, ...curr]);
      setForm({ category: 'food', amount: '', currency: form.currency, label: '' });
      setAdding(false);
      toast.success('Expense added');
    } catch {
      toast.error('Could not save');
    }
  };

  const removeExpense = async (id: string) => {
    const before = expenses;
    setExpenses((curr) => curr.filter((e) => e.id !== id));
    try {
      await Expenses.remove(id);
    } catch {
      setExpenses(before);
      toast.error('Could not delete');
    }
  };

  if (trips.length === 0) {
    return (
      <PageWrapper title="Budget">
        <EmptyState
          icon={<Wallet />}
          title="No trips yet"
          description="Create a trip first, then track spending here."
          action={<Button onClick={() => navigate('/planner')}>Plan a trip</Button>}
        />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="Budget"
      subtitle={activeTrip ? activeTrip.title : 'Pick a trip'}
      actions={
        activeTrip && (
          <Button icon={<Plus />} onClick={() => setAdding(true)}>
            Add expense
          </Button>
        )
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {trips.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setActiveTrip(t);
              navigate(`/budget/${t.id}`, { replace: true });
            }}
            className={cn(
              'px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
              activeTrip?.id === t.id
                ? 'bg-sage-700 text-cream-50'
                : 'bg-mist-100 text-forest-700 hover:bg-cream-200 dark:bg-forest-900/40 dark:text-cream-50/80',
            )}
          >
            {t.title}
          </button>
        ))}
      </div>

      {activeTrip && (
        <div className="grid md:grid-cols-[1fr_360px] gap-6">
          <div>
            {loading ? (
              <Card><div className="h-40" /></Card>
            ) : expenses.length === 0 ? (
              <EmptyState
                icon={<Wallet />}
                title="No spend yet"
                description="Log your first expense to start your breakdown."
                action={<Button icon={<Plus />} onClick={() => setAdding(true)}>Add expense</Button>}
              />
            ) : (
              <Card padded={false}>
                <ul className="divide-y divide-sage-300/20">
                  {expenses.map((e) => {
                    const cat = CATEGORIES.find((c) => c.key === e.category)!;
                    return (
                      <motion.li
                        key={e.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-3 px-5 py-3"
                      >
                        <span
                          className="h-9 w-9 rounded-full inline-flex items-center justify-center text-xs font-medium text-cream-50"
                          style={{ background: cat.color }}
                        >
                          {cat.label[0]}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{e.label || cat.label}</p>
                          <p className="text-xs text-ink-500">{cat.label}</p>
                        </div>
                        <p className="font-mono text-sm">{formatCurrency(e.amount, e.currency)}</p>
                        <button
                          onClick={() => removeExpense(e.id)}
                          aria-label="Remove"
                          className="h-8 w-8 rounded-full inline-flex items-center justify-center text-ink-500 hover:text-danger-500 hover:bg-mist-100 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </motion.li>
                    );
                  })}
                </ul>
              </Card>
            )}
          </div>

          <aside>
            <Card>
              <h3 className="font-serif text-xl mb-1">Breakdown</h3>
              <p className="text-xs text-ink-500 mb-4">Across all currencies, summed nominally.</p>
              <Donut totals={totals.byCat} categories={CATEGORIES} />
              <div className="mt-5">
                <p className="text-xs uppercase tracking-widest text-ink-500">Total spend</p>
                <p className="font-serif text-4xl mt-1">
                  <NumberRoll
                    value={totals.sum}
                    format={(n) => formatCurrency(n, expenses[0]?.currency ?? 'USD')}
                  />
                </p>
              </div>
            </Card>
          </aside>
        </div>
      )}

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="New expense"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button onClick={addExpense} disabled={!form.amount}>
              Add
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-widest text-ink-500 mb-2">Category</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setForm((f) => ({ ...f, category: c.key }))}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 active:scale-95',
                    form.category === c.key
                      ? 'bg-sage-700 text-cream-50'
                      : 'bg-mist-100 text-forest-900 hover:bg-cream-200',
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-[1fr_120px] gap-2">
            <Input
              label="Amount"
              type="number"
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            />
            <Input
              label="Currency"
              value={form.currency}
              onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value.toUpperCase() }))}
            />
          </div>
          <Input
            label="Label (optional)"
            value={form.label}
            onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
          />
        </div>
      </Modal>
    </PageWrapper>
  );
}

function Donut({
  totals,
  categories,
}: {
  totals: Map<string, number>;
  categories: typeof CATEGORIES;
}) {
  const data = categories
    .map((c) => ({ ...c, value: totals.get(c.key) ?? 0 }))
    .filter((c) => c.value > 0);
  const sum = data.reduce((a, b) => a + b.value, 0);
  if (sum === 0) {
    return (
      <div className="h-40 flex items-center justify-center text-sm text-ink-500">
        Add an expense to see the breakdown.
      </div>
    );
  }
  let cumulative = 0;
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative flex flex-col items-center">
      <svg viewBox="0 0 200 200" className="h-44 w-44 -rotate-90">
        {data.map((d, i) => {
          const portion = d.value / sum;
          const dash = portion * circumference;
          const offset = -((cumulative / sum) * circumference);
          cumulative += d.value;
          return (
            <circle
              key={d.key}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={d.color}
              strokeWidth="22"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={offset}
              className="transition-all duration-500"
              style={{ animationDelay: `${i * 50}ms` }}
            />
          );
        })}
      </svg>
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 w-full">
        {data.map((d) => (
          <div key={d.key} className="flex items-center gap-2 text-xs">
            <span className="h-2 w-2 rounded-sm" style={{ background: d.color }} />
            <span className="text-ink-500 flex-1 truncate">{d.label}</span>
            <span className="font-mono">{Math.round((d.value / sum) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
