import { useEffect, useMemo, useRef } from 'react';

export function useThrottle<Args extends unknown[]>(
  fn: (...args: Args) => void,
  interval = 16,
): (...args: Args) => void {
  const fnRef = useRef(fn);
  const lastRunRef = useRef(0);
  const trailingRef = useRef<number | null>(null);
  const argsRef = useRef<Args | null>(null);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  useEffect(
    () => () => {
      if (trailingRef.current !== null) window.clearTimeout(trailingRef.current);
    },
    [],
  );

  return useMemo(
    () =>
      (...args: Args) => {
        const now = Date.now();
        const remaining = interval - (now - lastRunRef.current);
        argsRef.current = args;
        if (remaining <= 0) {
          lastRunRef.current = now;
          fnRef.current(...args);
        } else if (trailingRef.current === null) {
          trailingRef.current = window.setTimeout(() => {
            lastRunRef.current = Date.now();
            trailingRef.current = null;
            if (argsRef.current) fnRef.current(...argsRef.current);
          }, remaining);
        }
      },
    [interval],
  );
}
