import { useState, type ImgHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  fallbackSeed?: string;
  containerClassName?: string;
};

const gradient = (seed: string) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const hue1 = h % 360;
  const hue2 = (hue1 + 40) % 360;
  return `linear-gradient(135deg, hsl(${hue1} 35% 55%), hsl(${hue2} 40% 35%))`;
};

export function SmartImage({ src, alt, fallbackSeed, className, containerClassName, ...rest }: Props) {
  const [errored, setErrored] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const seed = fallbackSeed ?? alt ?? 'wanderly';

  return (
    <div
      className={cn('relative overflow-hidden bg-mist-100', containerClassName)}
      style={errored ? { backgroundImage: gradient(seed) } : undefined}
    >
      {!loaded && !errored && (
        <div className="absolute inset-0 skeleton" />
      )}
      {!errored && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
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
