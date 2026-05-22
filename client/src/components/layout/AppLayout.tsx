import { Suspense, useEffect } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { TopBar } from './TopBar';
import { RouteFallback } from '@/components/shared/RouteFallback';

export function AppLayout() {
  const { pathname } = useLocation();
  const outlet = useOutlet();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="min-h-screen flex bg-cream-50 dark:bg-[#1B221A]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />
        <div className="flex-1 pb-20 md:pb-0">
          <AnimatePresence mode="wait" initial={false}>
            <div key={pathname}>
              <Suspense fallback={<RouteFallback />}>{outlet}</Suspense>
            </div>
          </AnimatePresence>
        </div>
        <BottomNav />
      </div>
    </div>
  );
}
