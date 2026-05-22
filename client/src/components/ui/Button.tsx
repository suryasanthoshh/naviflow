import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg' | 'icon';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  trailingIcon?: ReactNode;
};

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-sage-700 text-cream-50 hover:bg-sage-900 shadow-soft',
  secondary: 'bg-mist-100 text-forest-900 hover:bg-cream-200 dark:bg-forest-700/70 dark:text-cream-50 dark:hover:bg-forest-700',
  ghost: 'text-forest-700 hover:bg-mist-100 dark:text-cream-50 dark:hover:bg-forest-700/60',
  danger: 'bg-danger-500 text-cream-50 hover:bg-[#A84738] shadow-soft',
  outline: 'border border-sage-300 text-forest-700 hover:bg-mist-100 dark:border-sage-300/40 dark:text-cream-50',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm rounded-xl',
  md: 'h-11 px-5 text-sm rounded-xl',
  lg: 'h-12 px-6 text-base rounded-2xl',
  icon: 'h-10 w-10 rounded-full',
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { className, variant = 'primary', size = 'md', loading, icon, trailingIcon, disabled, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium select-none',
        'transition-all duration-200 ease-out',
        'active:scale-[0.97]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : icon ? (
        <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      ) : null}
      {children && <span className="truncate">{children}</span>}
      {!loading && trailingIcon && (
        <span className="shrink-0 [&>svg]:h-4 [&>svg]:w-4">{trailingIcon}</span>
      )}
    </button>
  );
});
