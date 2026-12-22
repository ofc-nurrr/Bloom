import { useMemo } from 'react';

interface FloatingAtmosphereProps {
  variant?: 'petals' | 'hearts' | 'mixed';
  density?: 'subtle' | 'rich';
  className?: string;
}

const PETAL_COLORS = ['#F48FB1', '#FFD6E2', '#E85D83', '#FFFFFF', '#F8BBD0'];

export function FloatingAtmosphere({
  variant = 'mixed',
  density = 'subtle',
  className = '',
}: FloatingAtmosphereProps) {
  const petals = useMemo(() => {
    const count = density === 'rich' ? 16 : 9;
    return Array.from({ length: count }, (_, i) => {
      const left = ((i * 17.3 + 5) % 94) + 3;
      const delay = -((i * 1.9) % 14);
      const duration = 12 + (i % 5) * 2.6;
      const size = 14 + (i % 4) * 5;
      const driftX = (i % 2 === 0 ? 1 : -1) * (24 + (i % 4) * 14);
      const rotate = (i * 37) % 180;
      const color = PETAL_COLORS[i % PETAL_COLORS.length];
      return { id: i, left, delay, duration, size, driftX, rotate, color };
    });
  }, [density]);

  const hearts = useMemo(() => {
    const count = density === 'rich' ? 10 : 5;
    return Array.from({ length: count }, (_, i) => {
      const left = ((i * 21.7 + 9) % 88) + 6;
      const bottom = 6 + (i % 4) * 12;
      const delay = -((i * 1.7) % 9);
      const duration = 7 + (i % 4) * 1.8;
      const size = 11 + (i % 3) * 5;
      const floatX = (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 8);
      return { id: i, left, bottom, delay, duration, size, floatX };
    });
  }, [density]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      {(variant === 'petals' || variant === 'mixed') &&
        petals.map((petal) => (
          <svg
            key={`petal-${petal.id}`}
            viewBox="0 0 28 32"
            width={petal.size}
            height={petal.size * 1.14}
            className="petal-fall absolute -top-10"
            style={
              {
                left: `${petal.left}%`,
                animationDuration: `${petal.duration}s`,
                animationDelay: `${petal.delay}s`,
                '--drift-x': `${petal.driftX}px`,
                transform: `rotate(${petal.rotate}deg)`,
              } as React.CSSProperties
            }
          >
            <path
              d="M14 2C21 4 27 12 24 21C22 27 17 30 14 30C11 30 5 25 3 19C1 11 7 4 14 2Z"
              fill={petal.color}
              fillOpacity={petal.color === '#FFFFFF' ? 0.72 : 0.62}
            />
            <path
              d="M14 5C17 11 16 20 14 27"
              stroke="#FFFFFF"
              strokeOpacity="0.35"
              strokeWidth="0.9"
              fill="none"
            />
          </svg>
        ))}

      {(variant === 'hearts' || variant === 'mixed') &&
        hearts.map((heart) => (
          <svg
            key={`heart-${heart.id}`}
            viewBox="0 0 24 24"
            width={heart.size}
            height={heart.size}
            className="heart-rise absolute"
            style={
              {
                left: `${heart.left}%`,
                bottom: `${heart.bottom}%`,
                animationDuration: `${heart.duration}s`,
                animationDelay: `${heart.delay}s`,
                '--float-x': `${heart.floatX}px`,
              } as React.CSSProperties
            }
          >
            <path
              d="M12 21.2L10.55 19.88C5.4 15.22 2 12.14 2 8.35C2 5.26 4.42 2.85 7.5 2.85C9.24 2.85 10.91 3.66 12 4.94C13.09 3.66 14.76 2.85 16.5 2.85C19.58 2.85 22 5.26 22 8.35C22 12.14 18.6 15.22 13.45 19.89L12 21.2Z"
              fill="#E85D83"
              fillOpacity="0.36"
            />
          </svg>
        ))}
    </div>
  );
}
