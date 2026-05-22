import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type Props = {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
  className?: string;
  bare?: boolean;
};

export function PageWrapper({ children, title, subtitle, actions, className, bare }: Props) {
  return (
    <motion.main
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
      className={cn(bare ? '' : 'px-4 md:px-8 py-6 md:py-10 max-w-6xl mx-auto', className)}
    >
      {title && !bare && (
        <header className="mb-8 flex items-start gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <h1 className="font-serif text-3xl md:text-4xl text-forest-900 dark:text-cream-50">{title}</h1>
            {subtitle && <p className="text-sm md:text-base text-ink-500 dark:text-cream-50/60 mt-1.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>
      )}
      {children}
    </motion.main>
  );
}
