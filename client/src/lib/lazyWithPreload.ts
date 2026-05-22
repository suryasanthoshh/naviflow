import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

export type LazyComponent<T extends ComponentType<unknown>> = LazyExoticComponent<T> & {
  preload: () => Promise<{ default: T }>;
};

export function lazyWithPreload<T extends ComponentType<unknown>>(
  factory: () => Promise<{ default: T }>,
): LazyComponent<T> {
  let cached: Promise<{ default: T }> | null = null;
  const load = () => (cached ??= factory());
  const Component = lazy(load) as LazyComponent<T>;
  Component.preload = load;
  return Component;
}
