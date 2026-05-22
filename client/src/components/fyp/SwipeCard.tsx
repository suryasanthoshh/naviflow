import { memo, useState } from 'react';
import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { X, Plus, Map as MapIcon } from 'lucide-react';
import { Chip } from '@/components/ui/Chip';
import { SmartImage } from '@/components/shared/SmartImage';
import { SaveHeart } from '@/components/shared/SaveHeart';
import { budgetTierToSymbol, monthBadge } from '@/lib/utils';
import type { Destination } from '@/lib/api';

type Props = {
  dest: Destination;
  onSave: () => void;
  onSkip: () => void;
  onAddToPlan: () => void;
  onOpen: () => void;
  onNavigate: () => void;
  isTop?: boolean;
};

function SwipeCardBase({ dest, onSave, onSkip, onAddToPlan, onOpen, onNavigate, isTop }: Props) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-15, 0, 15]);
  const likeOpacity = useTransform(x, [40, 140], [0, 1]);
  const skipOpacity = useTransform(x, [-140, -40], [1, 0]);
  const saveTint = useTransform(x, [40, 220], [0, 0.5]);
  const skipTint = useTransform(x, [-220, -40], [0.5, 0]);
  const cardOpacity = useTransform(x, [-280, -100, 0, 100, 280], [0, 1, 1, 1, 0]);
  const [exiting, setExiting] = useState<'left' | 'right' | null>(null);
  const [savePulse, setSavePulse] = useState(0);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 120) {
      setExiting('right');
      setTimeout(onSave, 220);
    } else if (info.offset.x < -120) {
      setExiting('left');
      setTimeout(onSkip, 220);
    }
  };

  return (
    <motion.div
      style={{ x, rotate, opacity: isTop ? cardOpacity : 1 }}
      drag={isTop && !exiting ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.6}
      onDragEnd={handleDragEnd}
      animate={
        exiting === 'right'
          ? { x: 600, rotate: 30, opacity: 0 }
          : exiting === 'left'
          ? { x: -600, rotate: -30, opacity: 0 }
          : undefined
      }
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className="absolute inset-0 select-none"
    >
      <div className="relative h-full w-full rounded-3xl overflow-hidden shadow-lift bg-forest-900">
        <SmartImage
          src={dest.image}
          alt={dest.name}
          fallbackSeed={dest.id}
          containerClassName="absolute inset-0"
          className="h-full w-full"
          eager={isTop}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-900/85 via-forest-900/20 to-transparent" />
        {isTop && (
          <>
            <motion.div
              aria-hidden
              style={{ opacity: saveTint }}
              className="absolute inset-0 bg-sage-700 mix-blend-multiply pointer-events-none"
            />
            <motion.div
              aria-hidden
              style={{ opacity: skipTint }}
              className="absolute inset-0 bg-danger-500 mix-blend-multiply pointer-events-none"
            />
          </>
        )}

        <motion.div
          style={{ opacity: likeOpacity }}
          className="absolute top-6 left-6 px-3 py-1.5 rounded-full border-2 border-sage-300 text-sage-300 font-serif text-lg rotate-[-12deg]"
        >
          Save
        </motion.div>
        <motion.div
          style={{ opacity: skipOpacity }}
          className="absolute top-6 right-6 px-3 py-1.5 rounded-full border-2 border-danger-500 text-danger-500 font-serif text-lg rotate-[12deg]"
        >
          Skip
        </motion.div>

        <div className="absolute top-4 right-4 flex flex-wrap gap-1.5 justify-end max-w-[60%]">
          <Chip size="sm" className="bg-white/85 backdrop-blur text-forest-900">
            {monthBadge(dest.bestMonths)}
          </Chip>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={onOpen}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpen();
            }
          }}
          aria-label={`Open ${dest.name}`}
          className="absolute inset-x-0 bottom-0 p-6 pb-28 text-left text-cream-50 cursor-pointer focus:outline-none"
        >
          <p className="text-xs uppercase tracking-widest text-cream-100/80 mb-1">{dest.country} · {dest.region}</p>
          <h2 className="font-serif text-4xl leading-tight">{dest.name}</h2>
          <p className="mt-2 text-sm text-cream-50/90 line-clamp-2 max-w-md">{dest.tagline}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {dest.vibes.slice(0, 4).map((v) => (
              <span key={v} className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur text-xs">
                {v}
              </span>
            ))}
            <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-mono">
              {budgetTierToSymbol(dest.budgetTier)}
            </span>
          </div>
        </div>

        <div className="absolute bottom-4 inset-x-4 flex items-center justify-center gap-3 z-10">
          <ActionButton onClick={onSkip} aria-label="Skip" tone="danger">
            <X />
          </ActionButton>
          <ActionButton onClick={onNavigate} aria-label="Navigate" tone="neutral">
            <MapIcon />
          </ActionButton>
          <ActionButton onClick={onAddToPlan} aria-label="Add to plan" tone="neutral">
            <Plus />
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSavePulse((p) => p + 1);
              onSave();
            }}
            aria-label="Save"
            tone="primary"
          >
            <SaveHeart active pulse={savePulse} size={20} />
          </ActionButton>
        </div>
      </div>
    </motion.div>
  );
}

export const SwipeCard = memo(SwipeCardBase, (a, b) => a.dest.id === b.dest.id && a.isTop === b.isTop);

function ActionButton({
  onClick,
  children,
  tone,
  'aria-label': label,
}: {
  onClick: () => void;
  children: React.ReactNode;
  tone: 'primary' | 'danger' | 'neutral';
  'aria-label': string;
}) {
  const styles =
    tone === 'primary'
      ? 'bg-sage-700 text-cream-50 hover:bg-sage-900'
      : tone === 'danger'
      ? 'bg-white/85 text-danger-500 hover:bg-white'
      : 'bg-white/85 text-forest-900 hover:bg-white';
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={label}
      className={`h-12 w-12 rounded-full inline-flex items-center justify-center shadow-lift transition-all duration-200 active:scale-90 ${styles}`}
    >
      <span className="[&>svg]:h-5 [&>svg]:w-5">{children}</span>
    </button>
  );
}
