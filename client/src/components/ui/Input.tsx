import { forwardRef, useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  label?: string;
  error?: string | null;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  hint?: string;
};

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { className, label, error, leadingIcon, trailingIcon, hint, id, value, defaultValue, onFocus, onBlur, placeholder, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [focused, setFocused] = useState(false);
  const [shaking, setShaking] = useState(false);
  const prevError = useRef(error);

  useEffect(() => {
    if (error && !prevError.current) {
      setShaking(true);
      const t = setTimeout(() => setShaking(false), 320);
      prevError.current = error;
      return () => clearTimeout(t);
    }
    prevError.current = error;
  }, [error]);
  const hasValue =
    (value !== undefined && value !== null && String(value).length > 0) ||
    (defaultValue !== undefined && defaultValue !== null && String(defaultValue).length > 0);
  const float = focused || hasValue;

  return (
    <div className="w-full">
      <div
        className={cn(
          'relative flex items-center gap-2 rounded-xl border bg-white dark:bg-forest-900/40 transition-all duration-150',
          error
            ? 'border-danger-500 focus-within:ring-2 focus-within:ring-danger-500/30'
            : 'border-sage-300/40 focus-within:border-sage-500 focus-within:ring-2 focus-within:ring-sage-500/30',
          'px-3.5',
          shaking && 'motion-safe:animate-shake-x',
          className,
        )}
      >
        {leadingIcon && (
          <span className="text-ink-500 dark:text-cream-50/60 [&>svg]:h-4 [&>svg]:w-4 shrink-0">{leadingIcon}</span>
        )}
        <div className="flex-1 relative">
          {label && (
            <label
              htmlFor={inputId}
              className={cn(
                'absolute left-0 pointer-events-none transition-all duration-150',
                float
                  ? 'top-1 text-[10px] font-medium uppercase tracking-wider text-ink-500 dark:text-cream-50/60'
                  : 'top-1/2 -translate-y-1/2 text-sm text-ink-500 dark:text-cream-50/50',
              )}
            >
              {label}
            </label>
          )}
          <input
            ref={ref}
            id={inputId}
            value={value}
            defaultValue={defaultValue}
            placeholder={label ? (float ? placeholder : undefined) : placeholder}
            className={cn(
              'w-full bg-transparent outline-none text-sm text-forest-900 dark:text-cream-50 placeholder:text-ink-500/50',
              label ? 'pt-5 pb-1.5' : 'py-3',
            )}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            {...rest}
          />
        </div>
        {trailingIcon && (
          <span className="text-ink-500 dark:text-cream-50/60 [&>svg]:h-4 [&>svg]:w-4 shrink-0">{trailingIcon}</span>
        )}
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-danger-500 animate-slide-down">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-500 dark:text-cream-50/60">{hint}</p>
      ) : null}
    </div>
  );
});
