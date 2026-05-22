import { NavLink } from 'react-router-dom';
import { Compass, Sparkles, Map, CheckSquare, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { preloadRoute } from '@/lib/routes';

const items = [
  { to: '/', label: 'Discover', icon: Compass },
  { to: '/planner', label: 'Plan', icon: Sparkles },
  { to: '/navigate', label: 'Go', icon: Map },
  { to: '/checklists', label: 'Lists', icon: CheckSquare },
  { to: '/settings', label: 'You', icon: User },
];

export function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-sage-300/30 dark:border-sage-300/10 bg-cream-50/85 dark:bg-forest-900/85 backdrop-blur-md pb-safe">
      <div className="grid grid-cols-5">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onTouchStart={() => preloadRoute(to)}
            onMouseEnter={() => preloadRoute(to)}
            onFocus={() => preloadRoute(to)}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors min-h-[56px]',
                isActive
                  ? 'text-sage-700 dark:text-sage-300'
                  : 'text-ink-500 dark:text-cream-50/60',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('h-5 w-5 transition-transform', isActive && 'scale-110')} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
