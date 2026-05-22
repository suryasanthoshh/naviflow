import { cn, initialsOf } from '@/lib/utils';

type Props = {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-base',
};

export function Avatar({ name, size = 'md', className }: Props) {
  return (
    <div
      className={cn(
        'rounded-full inline-flex items-center justify-center font-medium bg-sage-300 text-forest-900 shrink-0',
        SIZES[size],
        className,
      )}
      aria-label={name}
    >
      {initialsOf(name) || '🌿'}
    </div>
  );
}
