import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  active: boolean;
  pulse?: number;
  className?: string;
  size?: number;
};

const BURST_ANGLES = [-65, -25, 25, 65];

export function SaveHeart({ active, pulse, className, size = 20 }: Props) {
  const [burstId, setBurstId] = useState(0);
  const wasActive = useRef(active);
  const prevPulse = useRef(pulse ?? 0);

  useEffect(() => {
    if (pulse !== undefined) {
      if (pulse !== prevPulse.current) {
        prevPulse.current = pulse;
        setBurstId((id) => id + 1);
      }
      return;
    }
    if (active && !wasActive.current) setBurstId((id) => id + 1);
    wasActive.current = active;
  }, [active, pulse]);

  return (
    <span
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <motion.span
        key={`heart-${burstId}`}
        initial={burstId > 0 ? { scale: 0.6 } : false}
        animate={burstId > 0 ? { scale: [0.6, 1.3, 1] } : { scale: 1 }}
        transition={
          burstId > 0
            ? { duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }
            : { duration: 0.2 }
        }
        className="inline-flex"
      >
        <Heart
          className={cn(
            'transition-colors duration-200',
            active && 'fill-current',
          )}
          style={{ width: size, height: size }}
        />
      </motion.span>
      {burstId > 0 && (
        <span key={`burst-${burstId}`} className="pointer-events-none absolute inset-0">
          {BURST_ANGLES.map((angle, i) => {
            const radius = size * 0.9;
            const rad = (angle * Math.PI) / 180;
            const dx = Math.cos(rad) * radius;
            const dy = Math.sin(rad) * radius;
            return (
              <motion.span
                key={`${burstId}-${i}`}
                initial={{ x: 0, y: 0, opacity: 1, scale: 0.6 }}
                animate={{ x: dx, y: dy, opacity: 0, scale: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sage-500"
              />
            );
          })}
        </span>
      )}
    </span>
  );
}
