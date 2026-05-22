import { useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useUserStore } from '@/store/useUserStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import Onboarding from '@/pages/Onboarding';
import Home from '@/pages/Home';
import Planner from '@/pages/Planner';
import Navigate_ from '@/pages/Navigate';
import Checklists from '@/pages/Checklists';
import Journeys from '@/pages/Journeys';
import Destination from '@/pages/Destination';
import Budget from '@/pages/Budget';
import Settings from '@/pages/Settings';
import NotFound from '@/pages/NotFound';

export default function App() {
  const location = useLocation();
  const onboarded = useUserStore((s) => s.onboarded);
  const darkMode = useUserStore((s) => s.darkMode);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useKeyboardShortcuts();

  if (!onboarded && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <Routes>
      <Route path="/onboarding" element={<Onboarding />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/planner/:tripId" element={<Planner />} />
        <Route path="/navigate" element={<Navigate_ />} />
        <Route path="/checklists" element={<Checklists />} />
        <Route path="/journeys" element={<Journeys />} />
        <Route path="/destination/:id" element={<Destination />} />
        <Route path="/budget" element={<Budget />} />
        <Route path="/budget/:tripId" element={<Budget />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
