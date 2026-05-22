import { cn } from '@/lib/utils';

type Props = { className?: string };

export function Skeleton({ className }: Props) {
  return <div className={cn('skeleton rounded-xl', className)} />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn('h-3', i === lines - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-sage-300/30 bg-white p-6 shadow-soft">
      <Skeleton className="h-40 w-full mb-4 rounded-2xl" />
      <Skeleton className="h-5 w-2/3 mb-2" />
      <SkeletonText lines={2} />
    </div>
  );
}
