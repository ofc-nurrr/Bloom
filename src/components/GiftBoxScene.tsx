import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FloatingAtmosphere } from './FloatingAtmosphere.tsx';

interface GiftBoxSceneProps {
  onOpened: () => void;
}

const GIFT_STAGE_BG = '/src/assets/images/gift_stage_backdrop_1797927445766.jpg';

export function GiftBoxScene({ onOpened }: GiftBoxSceneProps) {
  const [opening, setOpening] = useState(false);

  const burstParticles = useMemo(() => {
    const colors = ['#E85D83', '#F48FB1', '#FFD6E2', '#FFFFFF', '#F7A8C4'];
    return Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.08;
      const distance = 110 + (i % 5) * 42;
      const x = Math.cos(angle) * distance;
      const y = Math.sin(angle) * distance * 0.8 - 95;
      const rotate = ((i * 53) % 360) - 180;
      const isHeart = i % 5 === 0;
      const isSparkle = i % 3 === 1;
      const size = isSparkle ? 7 + (i % 3) * 3 : 14 + (i % 4) * 5;
      return {
        id: i,
        x,
        y,
        rotate,
        size,
        isHeart,
        isSparkle,
        color: colors[i % colors.length],
        delay: (i % 6) * 0.04,
      };
    });
  }, []);

  const sparkles = useMemo(
    () => [
      { top: '24%', left: '22%', size: 8, delay: '0s' },
      { top: '31%', left: '76%', size: 10, delay: '0.8s' },
      { top: '62%', left: '19%', size: 7, delay: '1.6s' },
      { top: '67%', left: '78%', size: 9, delay: '0.4s' },
      { top: '44%', left: '12%', size: 6, delay: '2.1s' },
      { top: '48%', left: '88%', size: 6, delay: '1.2s' },
    ],
    [],
  );

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    window.setTimeout(() => {
      onOpened();
    }, 560);
  };

  return (
    <motion.section
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } }}
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#FFF5F7] px-6 py-12"
      aria-label="Gift box surprise"
    >
      {/* Dreamy background image with soft fallback */}
      <img
        src={GIFT_STAGE_BG}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,245,247,0.35)_0%,rgba(255,214,226,0.45)_58%,rgba(244,143,177,0.22)_100%)]"
      />

      {/* Ambient central halo */}
      <div
        aria-hidden="true"
        className="glow-orb pointer-events-none absolute h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.92)_0%,rgba(255,214,226,0.48)_45%,transparent_72%)] sm:h-[540px] sm:w-[540px]"
      />

      {/* Ambient floating petals & hearts */}
      <FloatingAtmosphere variant="mixed" density="subtle" />

      {/* Subtle twinkling sparkles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {sparkles.map((s, idx) => (
          <svg
            key={idx}
            viewBox="0 0 24 24"
            width={s.size * 1.8}
            height={s.size * 1.8}
            className="sparkle-twinkle absolute"
            style={{ top: s.top, left: s.left, animationDelay: s.delay }}
          >
            <path
              d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z"
              fill="#FFFFFF"
            />
          </svg>
        ))}
      </div>

      {/* Center content */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: opening ? 0 : 1, y: opening ? -12 : 0 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 font-serif text-[clamp(1.75rem,4.5vw,2.75rem)] leading-[1.2] font-medium tracking-tight text-[#53333F] sm:mb-12"
        >
          Someone has a little surprise for you...
        </motion.p>

        {/* Interactive 3D-inspired gift box */}
        <div className="gift-perspective relative flex h-[230px] w-[240px] items-end justify-center sm:h-[260px] sm:w-[270px]">
          {/* Soft ground shadow */}
          <motion.div
            animate={
              opening
                ? { scaleX: 1.25, opacity: 0.14 }
                : { scaleX: [1, 1.05, 1], opacity: [0.22, 0.16, 0.22] }
            }
            transition={
              opening
                ? { duration: 0.6 }
                : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
            }
            aria-hidden="true"
            className="absolute bottom-2 h-6 w-44 rounded-full bg-[#C96B8C]/40 blur-lg sm:w-52"
          />

          {/* Burst light beam from inside the opened box */}
          <AnimatePresence>
            {opening && (
              <motion.div
                initial={{ opacity: 0, scale: 0.3 }}
                animate={{ opacity: [0, 1, 0.9], scale: [0.3, 2.2, 3.1] }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-16 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,1)_0%,rgba(255,214,226,0.9)_38%,rgba(244,143,177,0)_74%)]"
              />
            )}
          </AnimatePresence>

          {/* Burst petals, hearts, and sparkles */}
          <AnimatePresence>
            {opening &&
              burstParticles.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: -60, scale: 0.2, opacity: 0, rotate: 0 }}
                  animate={{
                    x: p.x,
                    y: p.y,
                    scale: [0.2, 1.15, 0.95],
                    opacity: [0, 1, 0],
                    rotate: p.rotate,
                  }}
                  transition={{
                    duration: 1.05,
                    delay: p.delay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-20 left-1/2 z-30 -translate-x-1/2"
                >
                  {p.isHeart ? (
                    <svg viewBox="0 0 24 24" width={p.size} height={p.size}>
                      <path
                        d="M12 21.2L10.55 19.88C5.4 15.22 2 12.14 2 8.35C2 5.26 4.42 2.85 7.5 2.85C9.24 2.85 10.91 3.66 12 4.94C13.09 3.66 14.76 2.85 16.5 2.85C19.58 2.85 22 5.26 22 8.35C22 12.14 18.6 15.22 13.45 19.89L12 21.2Z"
                        fill={p.color}
                      />
                    </svg>
                  ) : p.isSparkle ? (
                    <svg viewBox="0 0 24 24" width={p.size * 1.6} height={p.size * 1.6}>
                      <path
                        d="M12 1L14.2 9.8L23 12L14.2 14.2L12 23L9.8 14.2L1 12L9.8 9.8L12 1Z"
                        fill="#FFFFFF"
                      />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 28 32" width={p.size} height={p.size * 1.1}>
                      <path
                        d="M14 2C21 4 27 12 24 21C22 27 17 30 14 30C11 30 5 25 3 19C1 11 7 4 14 2Z"
                        fill={p.color}
                      />
                    </svg>
                  )}
                </motion.div>
              ))}
          </AnimatePresence>

          {/* Clickable Gift Box Button */}
          <motion.button
            type="button"
            onClick={handleOpen}
            disabled={opening}
            aria-label="Open your romantic gift box"
            whileHover={opening ? undefined : { scale: 1.045, y: -4 }}
            whileTap={opening ? undefined : { scale: 0.97 }}
            animate={
              opening
                ? { scale: [1, 1.06, 0.96], opacity: [1, 1, 0.45] }
                : { y: [0, -6, 0] }
            }
            transition={
              opening
                ? { duration: 0.95, ease: [0.16, 1, 0.3, 1] }
                : { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="gift-preserve-3d group relative mb-6 h-[168px] w-[184px] cursor-pointer rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FFF5F7] sm:h-[188px] sm:w-[208px]"
          >
            {/* Box Base */}
            <div className="relative h-full w-full overflow-hidden rounded-b-[10px] rounded-t-[4px] bg-[linear-gradient(135deg,#F9AFC8_0%,#F48FB1_48%,#E56D92_100%)] shadow-[0_22px_45px_-14px_rgba(181,71,106,0.45),inset_0_2px_0_rgba(255,255,255,0.42)]">
              {/* Subtle vertical shading giving 3D cylindrical softness */}
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.22)_0%,transparent_24%,transparent_70%,rgba(148,47,82,0.22)_100%)]" />

              {/* Soft inner top rim glow */}
              <div className="absolute inset-x-0 top-0 h-5 bg-[linear-gradient(180deg,rgba(140,42,74,0.26)_0%,transparent_100%)]" />

              {/* Vertical satin ivory ribbon */}
              <div className="absolute inset-y-0 left-1/2 w-[26px] -translate-x-1/2 bg-[linear-gradient(90deg,#F5E6EC_0%,#FFFFFF_42%,#FBEFF3_78%,#E9CDD7_100%)] shadow-[0_0_12px_rgba(140,42,74,0.16)] sm:w-[30px]" />

              {/* Horizontal satin ivory ribbon */}
              <div className="absolute inset-x-0 top-[56%] h-[22px] -translate-y-1/2 bg-[linear-gradient(180deg,#FBEFF3_0%,#FFFFFF_48%,#F0DCE3_100%)] shadow-[0_3px_10px_rgba(140,42,74,0.12)] sm:h-[24px]" />

              {/* Subtle paper grain sheen */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.24)_0%,transparent_55%)]" />
            </div>

            {/* 3D Animated Gift Lid + Bow */}
            <motion.div
              animate={
                opening
                  ? {
                      y: -150,
                      x: 18,
                      rotateZ: 14,
                      rotateX: 48,
                      opacity: 0,
                    }
                  : { y: 0, x: 0, rotateZ: 0, rotateX: 0, opacity: 1 }
              }
              transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'center bottom' }}
              className="absolute -left-[9px] -right-[9px] -top-[28px] z-20 h-[44px] sm:-left-[10px] sm:-right-[10px] sm:-top-[32px] sm:h-[48px]"
            >
              {/* Sculpted Satin Bow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-[42px] left-1/2 h-[48px] w-[118px] -translate-x-1/2 sm:-top-[46px] sm:h-[52px] sm:w-[130px]"
              >
                {/* Left bow loop */}
                <div className="absolute bottom-1 left-[8px] h-[36px] w-[54px] -rotate-[18deg] rounded-[50%_50%_18%_50%] border border-white/80 bg-[linear-gradient(145deg,#FFFFFF_0%,#FFD6E2_55%,#F48FB1_100%)] shadow-[0_8px_16px_-6px_rgba(181,71,106,0.32),inset_0_-6px_12px_rgba(232,93,131,0.28)]" />
                {/* Right bow loop */}
                <div className="absolute bottom-1 right-[8px] h-[36px] w-[54px] rotate-[18deg] rounded-[50%_50%_50%_18%] border border-white/80 bg-[linear-gradient(215deg,#FFFFFF_0%,#FFD6E2_55%,#F48FB1_100%)] shadow-[0_8px_16px_-6px_rgba(181,71,106,0.32),inset_0_-6px_12px_rgba(232,93,131,0.28)]" />
                {/* Center knot */}
                <div className="absolute bottom-[4px] left-1/2 h-[22px] w-[26px] -translate-x-1/2 rounded-[8px] bg-[linear-gradient(160deg,#FFFFFF_0%,#FDE8EF_52%,#E9BBCB_100%)] shadow-[0_4px_10px_rgba(140,42,74,0.22)]" />
                {/* Delicate ribbon tails */}
                <div className="absolute -bottom-[6px] left-[40%] h-[18px] w-[12px] -rotate-[22deg] rounded-b-sm bg-[linear-gradient(180deg,#FFFFFF_0%,#FFD6E2_100%)] opacity-90" />
                <div className="absolute -bottom-[6px] right-[40%] h-[18px] w-[12px] rotate-[22deg] rounded-b-sm bg-[linear-gradient(180deg,#FFFFFF_0%,#FFD6E2_100%)] opacity-90" />
              </div>

              {/* Lid body */}
              <div className="relative h-full w-full overflow-hidden rounded-[8px] bg-[linear-gradient(135deg,#FBC2D4_0%,#F693B5_50%,#E85D83_100%)] shadow-[0_12px_24px_-10px_rgba(166,57,92,0.45),inset_0_2px_0_rgba(255,255,255,0.56)]">
                <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.26)_0%,transparent_28%,transparent_72%,rgba(148,47,82,0.18)_100%)]" />
                {/* Ribbon band across lid */}
                <div className="absolute inset-y-0 left-1/2 w-[28px] -translate-x-1/2 bg-[linear-gradient(90deg,#F5E6EC_0%,#FFFFFF_42%,#FBEFF3_78%,#E9CDD7_100%)] sm:w-[32px]" />
              </div>
            </motion.div>
          </motion.button>
        </div>

        <motion.button
          type="button"
          onClick={handleOpen}
          disabled={opening}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: opening ? 0 : 1, y: opening ? 10 : 0 }}
          transition={{ duration: 0.7, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mt-5 cursor-pointer rounded-full border border-[#E85D83]/30 bg-white/75 px-7 py-2.5 text-sm font-medium tracking-wide text-[#53333F] shadow-[0_8px_24px_-12px_rgba(232,93,131,0.35)] backdrop-blur-xs transition-colors hover:border-[#E85D83]/60 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] whitespace-nowrap"
        >
          Tap to open your gift
        </motion.button>
      </div>
    </motion.section>
  );
}
