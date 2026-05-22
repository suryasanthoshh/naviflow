import { Suspense, useEffect } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { RouteFallback } from '@/components/shared/RouteFallback';
import { useUserStore } from '@/store/useUserStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import {
  HomePage,
  PlannerPage,
  NavigatePage,
  ChecklistsPage,
  JourneysPage,
  DestinationPage,
  BudgetPage,
  SettingsPage,
  OnboardingPage,
  NotFoundPage,
} from '@/lib/routes';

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
    <ErrorBoundary>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/planner" element={<PlannerPage />} />
            <Route path="/planner/:tripId" element={<PlannerPage />} />
            <Route path="/navigate" element={<NavigatePage />} />
            <Route path="/checklists" element={<ChecklistsPage />} />
            <Route path="/journeys" element={<JourneysPage />} />
            <Route path="/destination/:id" element={<DestinationPage />} />
            <Route path="/budget" element={<BudgetPage />} />
            <Route path="/budget/:tripId" element={<BudgetPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
