import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Props = HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean;
  padded?: boolean;
};

export const Card = forwardRef<HTMLDivElement, Props>(function Card(
  { className, interactive, padded = true, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'bg-white dark:bg-forest-900/60 rounded-2xl border border-sage-300/30 dark:border-sage-300/10 shadow-soft',
        padded && 'p-6',
        interactive &&
          'transition-all duration-200 hover:shadow-lift hover:-translate-y-0.5 cursor-pointer',
        className,
      )}
      {...rest}
    />
  );
});
