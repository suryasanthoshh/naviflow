import { useCallback, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  onRefresh: () => Promise<void> | void;
  children: ReactNode;
  threshold?: number;
  className?: string;
  disabled?: boolean;
};

const DAMPING = 0.55;
const MAX_PULL = 140;

export function PullToRefresh({ onRefresh, children, threshold = 72, className, disabled }: Props) {
  const startY = useRef<number | null>(null);
  const tracking = useRef(false);
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const reset = () => {
    startY.current = null;
    tracking.current = false;
    setPull(0);
  };

  const onTouchStart = useCallback((e: TouchEvent<HTMLDivElement>) => {
    if (disabled || refreshing) return;
    if (window.scrollY > 0) return;
    startY.current = e.touches[0].clientY;
    tracking.current = true;
  }, [disabled, refreshing]);

  const onTouchMove = useCallback((e: TouchEvent<HTMLDivElement>) => {
    if (!tracking.current || startY.current === null) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy <= 0) {
      setPull(0);
      return;
    }
    if (window.scrollY > 0) {
      reset();
      return;
    }
    const damped = Math.min(MAX_PULL, dy * DAMPING);
    setPull(damped);
  }, []);

  const onTouchEnd = useCallback(async () => {
    if (!tracking.current) return reset();
    const distance = pull;
    tracking.current = false;
    startY.current = null;
    if (distance >= threshold) {
      setRefreshing(true);
      setPull(threshold);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  }, [pull, threshold, onRefresh]);

  const progress = Math.min(1, pull / threshold);

  return (
    <div
      className={cn('relative md:contents', className)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={reset}
    >
      <div
        aria-hidden
        className="pointer-events-none md:hidden absolute inset-x-0 top-0 z-20 flex justify-center"
        style={{
          height: pull,
          opacity: pull > 4 ? 1 : 0,
          transition: tracking.current ? 'none' : 'height 240ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms',
        }}
      >
        <div
          className="mt-3 h-9 w-9 rounded-full bg-white/90 dark:bg-forest-900/80 shadow-soft inline-flex items-center justify-center"
          style={{
            transform: `scale(${0.6 + progress * 0.4}) rotate(${pull * 4}deg)`,
            transition: tracking.current ? 'none' : 'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          <Loader2
            className={cn('h-4 w-4 text-sage-700', refreshing && 'animate-spin')}
            style={{ opacity: 0.4 + progress * 0.6 }}
          />
        </div>
      </div>
      <div
        style={{
          transform: `translateY(${pull}px)`,
          transition: tracking.current ? 'none' : 'transform 240ms cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
}
