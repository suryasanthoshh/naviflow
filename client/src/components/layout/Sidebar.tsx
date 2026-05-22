import { NavLink } from 'react-router-dom';
import { Compass, Sparkles, Map, CheckSquare, Clock, Wallet, Settings as SettingsIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { preloadRoute } from '@/lib/routes';

const nav = [
  { to: '/', label: 'Discover', icon: Compass },
  { to: '/planner', label: 'Planner', icon: Sparkles },
  { to: '/navigate', label: 'Navigate', icon: Map },
  { to: '/checklists', label: 'Checklists', icon: CheckSquare },
  { to: '/journeys', label: 'Journeys', icon: Clock },
  { to: '/budget', label: 'Budget', icon: Wallet },
];

export function Sidebar() {
  return (
    <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-sage-300/30 dark:border-sage-300/10 bg-mist-100/60 dark:bg-forest-900/60 backdrop-blur-md">
      <div className="px-6 py-7 flex items-center gap-2">
        <span className="text-2xl">🌿</span>
        <span className="font-serif text-2xl text-forest-900 dark:text-cream-50">Wanderly</span>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onMouseEnter={() => preloadRoute(to)}
            onFocus={() => preloadRoute(to)}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-sage-700 text-cream-50 shadow-soft'
                  : 'text-forest-700 dark:text-cream-50/80 hover:bg-cream-200/70 dark:hover:bg-forest-700/60',
              )
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <NavLink
        to="/settings"
        onMouseEnter={() => preloadRoute('/settings')}
        onFocus={() => preloadRoute('/settings')}
        className={({ isActive }) =>
          cn(
            'mx-3 mb-4 flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
            isActive
              ? 'bg-sage-700 text-cream-50 shadow-soft'
              : 'text-forest-700 dark:text-cream-50/80 hover:bg-cream-200/70 dark:hover:bg-forest-700/60',
          )
        }
      >
        <SettingsIcon className="h-4 w-4" />
        Settings
      </NavLink>
    </aside>
  );
}
