import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
  leadingIcon?: ReactNode;
  size?: 'sm' | 'md';
};

export function Chip({ className, active, leadingIcon, children, size = 'md', ...rest }: Props) {
  const isButton = !!rest.onClick || rest.type === 'submit' || rest.type === 'button';
  const Tag = isButton ? 'button' : 'div';
  return (
    <Tag
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium transition-all duration-200',
        size === 'sm' ? 'h-7 px-3 text-xs' : 'h-9 px-4 text-sm',
        active
          ? 'bg-sage-700 text-cream-50 shadow-soft'
          : 'bg-mist-100 text-forest-700 hover:bg-cream-200 dark:bg-forest-700/60 dark:text-cream-50 dark:hover:bg-forest-700',
        isButton && 'active:scale-95 cursor-pointer',
        className,
      )}
      {...(rest as Record<string, unknown>)}
    >
      {leadingIcon && <span className="[&>svg]:h-3.5 [&>svg]:w-3.5">{leadingIcon}</span>}
      {children}
    </Tag>
  );
}
