import { useEffect, useState } from 'react';
import { Skeleton, SkeletonCard } from '@/components/ui/Skeleton';

export function TopProgressBar() {
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    const step = () => {
      if (cancelled) return;
      setProgress((p) => (p < 88 ? p + (90 - p) * 0.08 : p));
      raf = window.setTimeout(step, 120) as unknown as number;
    };
    raf = window.setTimeout(step, 120) as unknown as number;
    return () => {
      cancelled = true;
      window.clearTimeout(raf);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="fixed top-0 inset-x-0 z-[60] h-[3px] bg-transparent pointer-events-none"
    >
      <div
        className="h-full w-full origin-left bg-sage-700 shadow-[0_0_8px_rgba(107,142,78,0.6)]"
        style={{
          transform: `scaleX(${progress / 100})`,
          transition: 'transform 200ms cubic-bezier(0.4, 0, 0.2, 1)',
          willChange: 'transform',
        }}
      />
    </div>
  );
}

export function RouteFallback() {
  return (
    <>
      <TopProgressBar />
      <div className="px-4 md:px-8 py-6 md:py-10 max-w-6xl mx-auto">
        <div className="mb-8 space-y-3">
          <Skeleton className="h-9 w-2/3 max-w-md" />
          <Skeleton className="h-4 w-1/2 max-w-sm" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    </>
  );
}
