import { motion } from 'framer-motion';
import { SwipeCard } from './SwipeCard';
import type { Destination } from '@/lib/api';

type Props = {
  items: Destination[];
  onSave: (d: Destination) => void;
  onSkip: (d: Destination) => void;
  onAddToPlan: (d: Destination) => void;
  onOpen: (d: Destination) => void;
  onNavigate: (d: Destination) => void;
};

export function CardStack({ items, onSave, onSkip, onAddToPlan, onOpen, onNavigate }: Props) {
  const visible = items.slice(0, 3);

  return (
    <div className="relative h-[560px] sm:h-[620px] w-full max-w-md mx-auto">
      {visible.map((d, i) => {
        const isTop = i === 0;
        return (
          <motion.div
            key={d.id}
            initial={{ scale: 0.94, y: 16, opacity: 0 }}
            animate={{ scale: 1 - i * 0.04, y: i * 8, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0"
            style={{ zIndex: visible.length - i }}
          >
            <SwipeCard
              dest={d}
              isTop={isTop}
              onSave={() => onSave(d)}
              onSkip={() => onSkip(d)}
              onAddToPlan={() => onAddToPlan(d)}
              onOpen={() => onOpen(d)}
              onNavigate={() => onNavigate(d)}
            />
          </motion.div>
        );
      })}
    </div>
  );
}
