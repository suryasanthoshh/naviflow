import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  fallbackSeed?: string;
  containerClassName?: string;
  eager?: boolean;
};

const seedHue = (seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % 360;
};

const seedGradient = (seed: string) => {
  const hue1 = seedHue(seed);
  const hue2 = (hue1 + 40) % 360;
  return `linear-gradient(135deg, hsl(${hue1} 35% 55%), hsl(${hue2} 40% 35%))`;
};

const seedSolid = (seed: string) => {
  const hue = seedHue(seed);
  return `hsl(${hue} 22% 78%)`;
};

export function SmartImage({
  src,
  alt,
  fallbackSeed,
  className,
  containerClassName,
  eager,
  ...rest
}: Props) {
  const seed = fallbackSeed ?? alt ?? 'wanderly';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [inView, setInView] = useState(eager ?? false);

  useEffect(() => {
    if (eager || inView) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            io.disconnect();
            break;
          }
        }
      },
      { rootMargin: '200px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [eager, inView]);

  return (
    <div
      ref={containerRef}
      className={cn('relative overflow-hidden', containerClassName)}
      style={{
        backgroundColor: errored ? undefined : seedSolid(seed),
        backgroundImage: errored ? seedGradient(seed) : undefined,
      }}
    >
      {!loaded && !errored && (
        <div className="absolute inset-0 skeleton opacity-50" aria-hidden />
      )}
      {!errored && inView && (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={cn(
            'h-full w-full object-cover transition-opacity duration-500',
            loaded ? 'opacity-100' : 'opacity-0',
            className,
          )}
          {...rest}
        />
      )}
      {errored && (
        <div className="absolute inset-0 flex items-end p-4 pointer-events-none">
          <div className="text-cream-50 font-serif text-xl drop-shadow">{alt}</div>
        </div>
      )}
    </div>
  );
}
