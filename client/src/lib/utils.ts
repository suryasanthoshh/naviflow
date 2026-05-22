import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const formatCurrency = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(0)}`;
  }
};

export const formatDate = (iso: string | null | undefined, fmt: 'short' | 'long' = 'short') => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: fmt === 'long' ? 'long' : 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const formatDateRange = (start: string | null | undefined, end: string | null | undefined) => {
  if (!start && !end) return '';
  if (start && !end) return formatDate(start);
  if (!start && end) return formatDate(end);
  return `${formatDate(start)} → ${formatDate(end)}`;
};

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const uid = () => Math.random().toString(36).slice(2, 10);

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');

export const budgetLabel = (tier: number | null | undefined) =>
  tier === 1 ? 'Budget' : tier === 2 ? 'Mid-range' : tier === 3 ? 'Luxury' : 'Not set';

export const budgetTierToSymbol = (tier: number) => '$'.repeat(Math.max(1, Math.min(3, tier)));

export const monthBadge = (months: string[]) => {
  const now = new Date().toLocaleString('en-US', { month: 'short' });
  return months.includes(now) ? `In season — ${now}` : `Best in ${months.slice(0, 3).join(', ')}`;
};
