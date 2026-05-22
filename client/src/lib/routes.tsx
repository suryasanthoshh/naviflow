import { lazyWithPreload } from './lazyWithPreload';

export const HomePage = lazyWithPreload(() => import('@/pages/Home'));
export const PlannerPage = lazyWithPreload(() => import('@/pages/Planner'));
export const NavigatePage = lazyWithPreload(() => import('@/pages/Navigate'));
export const ChecklistsPage = lazyWithPreload(() => import('@/pages/Checklists'));
export const JourneysPage = lazyWithPreload(() => import('@/pages/Journeys'));
export const DestinationPage = lazyWithPreload(() => import('@/pages/Destination'));
export const BudgetPage = lazyWithPreload(() => import('@/pages/Budget'));
export const SettingsPage = lazyWithPreload(() => import('@/pages/Settings'));
export const OnboardingPage = lazyWithPreload(() => import('@/pages/Onboarding'));
export const NotFoundPage = lazyWithPreload(() => import('@/pages/NotFound'));

export const ROUTE_PRELOAD: Record<string, () => Promise<unknown>> = {
  '/': HomePage.preload,
  '/planner': PlannerPage.preload,
  '/navigate': NavigatePage.preload,
  '/checklists': ChecklistsPage.preload,
  '/journeys': JourneysPage.preload,
  '/budget': BudgetPage.preload,
  '/settings': SettingsPage.preload,
  '/onboarding': OnboardingPage.preload,
};

export function preloadRoute(path: string) {
  const base = path.replace(/\/.+$/, '') || '/';
  ROUTE_PRELOAD[path]?.();
  ROUTE_PRELOAD[base]?.();
}
