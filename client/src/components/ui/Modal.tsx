import { useEffect, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Props = {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  closeOnBackdrop?: boolean;
};

const SIZES = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' };

export function Modal({ open, onClose, title, description, children, footer, size = 'md', closeOnBackdrop = true }: Props) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handler);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-forest-900/40 backdrop-blur-sm"
          onClick={closeOnBackdrop ? onClose : undefined}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className={cn(
              'w-full bg-white dark:bg-forest-900 rounded-t-3xl sm:rounded-3xl shadow-lift max-h-[90vh] flex flex-col',
              SIZES[size],
            )}
            onClick={(e) => e.stopPropagation()}
          >
            {(title || description) && (
              <div className="px-6 pt-6 pb-3 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  {title && <h2 className="font-serif text-2xl text-forest-900 dark:text-cream-50">{title}</h2>}
                  {description && <p className="text-sm text-ink-500 mt-1">{description}</p>}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close"
                  className="h-9 w-9 inline-flex items-center justify-center rounded-full text-ink-500 hover:bg-mist-100 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="px-6 pb-6 overflow-y-auto">{children}</div>
            {footer && (
              <div className="px-6 py-4 border-t border-sage-300/30 bg-mist-100/50 dark:bg-forest-900/40 rounded-b-3xl flex gap-2 justify-end pb-safe">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
