import { Link, useLocation } from 'react-router-dom';
import { Search, Heart, Sparkles } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { useUserStore } from '@/store/useUserStore';
import { useMemoryStore } from '@/store/useMemoryStore';
import { preloadRoute } from '@/lib/routes';
import { NumberRoll } from '@/components/shared/NumberRoll';

export function TopBar() {
  const name = useUserStore((s) => s.name);
  const savedCount = useMemoryStore((s) => s.saved.length);
  const location = useLocation();
  const onHome = location.pathname === '/';

  return (
    <header className="sticky top-0 z-20 backdrop-blur-md bg-cream-50/70 dark:bg-forest-900/70 border-b border-sage-300/20 dark:border-sage-300/10">
      <div className="px-4 md:px-8 py-3 flex items-center gap-3 max-w-6xl mx-auto">
        {onHome ? (
          <div className="flex items-center gap-1.5 text-forest-900 dark:text-cream-50 md:hidden">
            <span className="text-xl">🌿</span>
            <span className="font-serif text-xl">Wanderly</span>
          </div>
        ) : (
          <Link
            to="/"
            className="md:hidden inline-flex items-center gap-1.5 text-sm text-forest-700 dark:text-cream-50/80 hover:text-forest-900"
          >
            <span>🌿</span>
            <span className="font-serif">Wanderly</span>
          </Link>
        )}
        <div className="flex-1" />
        <Link
          to="/navigate"
          onMouseEnter={() => preloadRoute('/navigate')}
          onFocus={() => preloadRoute('/navigate')}
          className="h-10 w-10 inline-flex items-center justify-center rounded-full text-forest-700 dark:text-cream-50/80 hover:bg-mist-100 dark:hover:bg-forest-700/60 transition-colors"
          aria-label="Search places (Cmd+K)"
        >
          <Search className="h-4 w-4" />
        </Link>
        <Link
          to="/journeys"
          onMouseEnter={() => preloadRoute('/journeys')}
          onFocus={() => preloadRoute('/journeys')}
          className="h-10 w-10 inline-flex items-center justify-center rounded-full text-forest-700 dark:text-cream-50/80 hover:bg-mist-100 dark:hover:bg-forest-700/60 transition-colors relative"
          aria-label="Saved"
        >
          <Heart className="h-4 w-4" />
          {savedCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-sage-700 text-cream-50 text-[10px] font-medium inline-flex items-center justify-center">
              <NumberRoll value={savedCount} duration={400} />
            </span>
          )}
        </Link>
        <Link
          to="/planner"
          onMouseEnter={() => preloadRoute('/planner')}
          onFocus={() => preloadRoute('/planner')}
          className="hidden sm:inline-flex h-10 px-4 items-center gap-2 rounded-full bg-sage-700 text-cream-50 text-sm font-medium hover:bg-sage-900 transition-colors shadow-soft active:scale-[0.97]"
        >
          <Sparkles className="h-3.5 w-3.5" />
          New trip
        </Link>
        <Link
          to="/settings"
          aria-label="Settings"
          onMouseEnter={() => preloadRoute('/settings')}
          onFocus={() => preloadRoute('/settings')}
          className="active:scale-95 transition-transform"
        >
          <Avatar name={name} size="sm" />
        </Link>
      </div>
    </header>
  );
}
