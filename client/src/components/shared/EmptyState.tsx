import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type Props = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({ icon, title, description, action, className }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'flex flex-col items-center justify-center text-center px-6 py-16 rounded-3xl border border-dashed border-sage-300/50 bg-mist-100/40 dark:bg-forest-900/30',
        className,
      )}
    >
      {icon && (
        <div className="h-16 w-16 rounded-full bg-sage-300/30 flex items-center justify-center text-sage-700 mb-4 [&>svg]:h-7 [&>svg]:w-7 motion-safe:animate-float-y">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-xl text-forest-900 dark:text-cream-50">{title}</h3>
      {description && <p className="text-sm text-ink-500 dark:text-cream-50/60 mt-1.5 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}
