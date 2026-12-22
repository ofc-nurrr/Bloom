import { motion } from 'framer-motion';

interface BloomingRosesSceneProps {
  onRevealed: () => void;
}

const ROSE_LEFT_IMG = '/src/assets/images/rose_bloom_left_1797927445062.jpg';
const ROSE_RIGHT_IMG = '/src/assets/images/rose_bloom_right_1797927445113.jpg';

const BLOOMING_CENTER_ROSES = [
  { id: 'r1', x: -240, y: -110, size: 120, color: '#FFD6E2', center: '#E85D83', delay: 0.05 },
  { id: 'r2', x: 240, y: -90, size: 132, color: '#E85D83', center: '#B02F54', delay: 0.1 },
  { id: 'r3', x: -260, y: 120, size: 112, color: '#FFFFFF', center: '#F48FB1', delay: 0.14 },
  { id: 'r4', x: 255, y: 130, size: 116, color: '#F48FB1', center: '#C9446B', delay: 0.08 },
];

function LayeredRoseSvg({
  size,
  outerColor,
  innerColor,
}: {
  size: number;
  outerColor: string;
  innerColor: string;
}) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      <g transform="translate(60 60)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={`outer-${deg}`}
            cx="0"
            cy="-24"
            rx="22"
            ry="26"
            fill={outerColor}
            fillOpacity="0.92"
            transform={`rotate(${deg})`}
          />
        ))}
        {[36, 108, 180, 252, 324].map((deg) => (
          <ellipse
            key={`mid-${deg}`}
            cx="0"
            cy="-14"
            rx="16"
            ry="20"
            fill={innerColor}
            fillOpacity="0.48"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="11" fill={innerColor} fillOpacity="0.88" />
        <circle cx="-2" cy="-2" r="5" fill="#FFFFFF" fillOpacity="0.35" />
      </g>
    </svg>
  );
}

export function BloomingRosesScene({ onRevealed }: BloomingRosesSceneProps) {
  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ delay: 0.72, duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
      onAnimationComplete={onRevealed}
    >
      {/* Left blooming botanical rose painting parting leftward */}
      <motion.img
        src={ROSE_LEFT_IMG}
        alt=""
        referrerPolicy="no-referrer"
        initial={{ x: '22%', scale: 0.85, opacity: 0, rotate: -5 }}
        animate={{
          x: ['22%', '0%', '-52%'],
          scale: [0.85, 1.04, 1.08],
          opacity: [0, 0.92, 0],
          rotate: [-5, 0, -4],
        }}
        transition={{
          duration: 1.15,
          times: [0, 0.35, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
        className="absolute left-0 top-1/2 h-[82vh] w-auto max-w-none -translate-y-1/2 mix-blend-multiply sm:h-[96vh]"
      />

      {/* Right blooming botanical rose painting parting rightward */}
      <motion.img
        src={ROSE_RIGHT_IMG}
        alt=""
        referrerPolicy="no-referrer"
        initial={{ x: '-22%', scale: 0.85, opacity: 0, rotate: 5 }}
        animate={{
          x: ['-22%', '0%', '52%'],
          scale: [0.85, 1.04, 1.08],
          opacity: [0, 0.92, 0],
          rotate: [5, 0, 4],
        }}
        transition={{
          duration: 1.15,
          times: [0, 0.35, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
        className="absolute right-0 top-1/2 h-[82vh] w-auto max-w-none -translate-y-1/2 mix-blend-multiply sm:h-[96vh]"
      />

      {/* Blooming layered roses fanning outward from center */}
      {BLOOMING_CENTER_ROSES.map((rose) => (
        <motion.div
          key={rose.id}
          initial={{ x: '-50%', y: '-50%', scale: 0.25, opacity: 0, rotate: -25 }}
          animate={{
            x: `calc(-50% + ${rose.x}px)`,
            y: `calc(-50% + ${rose.y}px)`,
            scale: [0.25, 1.05, 0.92],
            opacity: [0, 0.9, 0],
            rotate: 18,
          }}
          transition={{
            duration: 1.05,
            delay: rose.delay * 0.4,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="absolute left-1/2 top-1/2"
        >
          <LayeredRoseSvg
            size={rose.size}
            outerColor={rose.color}
            innerColor={rose.center}
          />
        </motion.div>
      ))}

      {/* Luminous center reveal veil */}
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 2.2, opacity: [0, 0.65, 0] }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        className="absolute left-1/2 top-1/2 h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#FFFFFF_0%,rgba(255,214,226,0.55)_48%,transparent_72%)]"
      />
    </motion.div>
  );
}
