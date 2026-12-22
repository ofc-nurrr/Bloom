import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Delete, Heart, LockKeyholeOpen } from 'lucide-react';
import type { PublicSurpriseData } from '../types.ts';
import { FloatingAtmosphere } from './FloatingAtmosphere.tsx';
import { playErrorChime, playKeyChime, playUnlockChord } from '../lib/chimes.ts';

interface SecretLockSceneProps {
  uniqueCode: string;
  lockHint?: string | null;
  recipientName?: string | null;
  soundMuted: boolean;
  onUnlocked: (surprise: PublicSurpriseData) => void;
}

const GIFT_STAGE_BG = '/src/assets/images/gift_stage_backdrop_1797927445766.jpg';
const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function SecretLockScene({
  uniqueCode,
  lockHint,
  recipientName,
  soundMuted,
  onUnlocked,
}: SecretLockSceneProps) {
  const [padOpen, setPadOpen] = useState(false);
  const [digits, setDigits] = useState('');
  const [checking, setChecking] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [unlocking, setUnlocking] = useState(false);

  const burstParticles = useMemo(() => {
    const colors = ['#E85D83', '#F48FB1', '#FFD6E2', '#FFFFFF', '#E9B97C'];
    return Array.from({ length: 34 }, (_, i) => {
      const angle = (i / 34) * Math.PI * 2 + (i % 3) * 0.09;
      const distance = 120 + (i % 5) * 44;
      return {
        id: i,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance * 0.85 - 40,
        rotate: ((i * 61) % 360) - 180,
        size: i % 4 === 0 ? 18 : 11 + (i % 3) * 4,
        isHeart: i % 4 === 0,
        isSparkle: i % 3 === 1,
        color: colors[i % colors.length],
        delay: (i % 6) * 0.03,
      };
    });
  }, []);

  const submitPin = useCallback(
    async (pin: string) => {
      if (checking || unlocking || pin.length !== 4) return;
      setChecking(true);
      setErrorMsg('');

      try {
        const res = await fetch(`/api/surprises/${encodeURIComponent(uniqueCode)}/unlock`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ pin }),
        });

        const data = (await res.json().catch(() => null)) as {
          surprise?: PublicSurpriseData;
          error?: string;
          attemptsRemaining?: number;
        } | null;

        if (!res.ok || !data?.surprise) {
          playErrorChime(soundMuted);
          setShakeCount((c) => c + 1);
          setErrorMsg(data?.error ?? 'That secret code did not match. Try again.');
          window.setTimeout(() => {
            setDigits('');
            setChecking(false);
          }, 520);
          return;
        }

        playUnlockChord(soundMuted);
        setUnlocking(true);
        window.setTimeout(() => {
          onUnlocked(data.surprise!);
        }, 620);
      } catch {
        playErrorChime(soundMuted);
        setShakeCount((c) => c + 1);
        setErrorMsg('Please check your connection and try again.');
        window.setTimeout(() => {
          setDigits('');
          setChecking(false);
        }, 520);
      }
    },
    [checking, onUnlocked, soundMuted, uniqueCode, unlocking],
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (!padOpen) setPadOpen(true);
      if (checking || unlocking || digits.length >= 4) return;
      const next = digits + digit;
      playKeyChime(next.length - 1, soundMuted);
      setErrorMsg('');
      setDigits(next);
      if (next.length === 4) {
        void submitPin(next);
      }
    },
    [checking, digits, padOpen, soundMuted, submitPin, unlocking],
  );

  const handleBackspace = useCallback(() => {
    if (checking || unlocking || digits.length === 0) return;
    setErrorMsg('');
    setDigits((prev) => prev.slice(0, -1));
  }, [checking, digits.length, unlocking]);

  const handleClear = useCallback(() => {
    if (checking || unlocking) return;
    setErrorMsg('');
    setDigits('');
  }, [checking, unlocking]);

  useEffect(() => {
    if (!padOpen || unlocking) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleClear, handleDigit, padOpen, unlocking]);

  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } }}
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#FFF5F7] px-6 py-12"
      aria-label="Secret lock"
    >
      {/* Dreamy background */}
      <img
        src={GIFT_STAGE_BG}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = 'none';
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,245,247,0.45)_0%,rgba(255,214,226,0.46)_60%,rgba(244,143,177,0.2)_100%)]"
      />
      <FloatingAtmosphere variant="mixed" density="subtle" />

      {/* Warm radiant expansion when unlocked */}
      <AnimatePresence>
        {unlocking && (
          <motion.div
            initial={{ scale: 0.25, opacity: 0 }}
            animate={{ scale: 3.4, opacity: [0, 0.95, 0.85] }}
            transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#FFFFFF_0%,rgba(255,214,226,0.92)_38%,rgba(244,143,177,0)_75%)]"
          />
        )}
      </AnimatePresence>

      {/* Center Content */}
      <div className="relative z-30 mx-auto flex w-full max-w-md flex-col items-center text-center">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: unlocking ? 0 : 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="font-sans text-xs font-medium tracking-[0.22em] text-[#84616F] uppercase"
        >
          {recipientName ? `Locked for ${recipientName}` : 'Sealed With a Secret'}
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: unlocking ? 0 : 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 font-serif text-[clamp(2rem,5vw,2.9rem)] leading-[1.12] font-medium text-[#53333F]"
        >
          {padOpen ? 'Enter the 4-digit secret code' : 'Tap the lock to unlock your letter'}
        </motion.h1>

        {lockHint && !unlocking && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16 }}
            className="mt-2.5 max-w-xs font-serif text-lg italic text-[#84616F]"
          >
            Clue: “{lockHint}”
          </motion.p>
        )}

        {/* Sculpted Interactive Heart Padlock */}
        <motion.div
          key={`shake-${shakeCount}`}
          animate={
            shakeCount > 0 && !unlocking
              ? { x: [0, -12, 12, -8, 8, -4, 4, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.46, ease: 'easeInOut' }}
          className="relative mt-8 flex items-center justify-center"
        >
          {/* Unlock Burst Particles */}
          <AnimatePresence>
            {unlocking &&
              burstParticles.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 }}
                  animate={{
                    x: p.x,
                    y: p.y,
                    scale: [0.2, 1.2, 0.9],
                    opacity: [0, 1, 0],
                    rotate: p.rotate,
                  }}
                  transition={{
                    duration: 1.15,
                    delay: p.delay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 z-40 -translate-x-1/2 -translate-y-1/2"
                >
                  {p.isHeart ? (
                    <svg viewBox="0 0 24 24" width={p.size} height={p.size}>
                      <path
                        d="M12 21.2L10.55 19.88C5.4 15.22 2 12.14 2 8.35C2 5.26 4.42 2.85 7.5 2.85C9.24 2.85 10.91 3.66 12 4.94C13.09 3.66 14.76 2.85 16.5 2.85C19.58 2.85 22 5.26 22 8.35C22 12.14 18.6 15.22 13.45 19.89L12 21.2Z"
                        fill={p.color}
                      />
                    </svg>
                  ) : p.isSparkle ? (
                    <svg viewBox="0 0 24 24" width={p.size * 1.4} height={p.size * 1.4}>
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

          {/* Heart Locket Button */}
          <motion.button
            type="button"
            onClick={() => {
              if (!padOpen) {
                playKeyChime(1, soundMuted);
                setPadOpen(true);
              }
            }}
            whileHover={padOpen || unlocking ? undefined : { scale: 1.05, y: -3 }}
            whileTap={padOpen || unlocking ? undefined : { scale: 0.96 }}
            animate={
              unlocking
                ? { scale: [1, 1.14, 0.9], opacity: [1, 1, 0] }
                : padOpen
                  ? { scale: 0.86 }
                  : { y: [0, -5, 0] }
            }
            transition={
              unlocking
                ? { duration: 1.05, ease: [0.16, 1, 0.3, 1] }
                : padOpen
                  ? { duration: 0.4, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
            }
            aria-label={padOpen ? 'Heart padlock' : 'Tap to enter the 4-digit secret code'}
            className="group relative flex h-[132px] w-[124px] cursor-pointer flex-col items-center justify-end rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] focus-visible:ring-offset-4 focus-visible:ring-offset-[#FFF5F7]"
          >
            {/* Golden ambient halo */}
            <div
              aria-hidden="true"
              className="glow-orb pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.9)_0%,rgba(255,214,226,0.55)_52%,transparent_76%)]"
            />

            {/* Animated Padlock Shackle */}
            <motion.svg
              viewBox="0 0 80 56"
              width="70"
              height="49"
              aria-hidden="true"
              animate={
                unlocking
                  ? { y: -22, rotate: -26, x: -6 }
                  : padOpen
                    ? { y: -4, rotate: 0, x: 0 }
                    : { y: 0, rotate: 0, x: 0 }
              }
              style={{ transformOrigin: '20px 50px' }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-0 -mb-[14px]"
            >
              <defs>
                <linearGradient id="shackleGold" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FBE7D0" />
                  <stop offset="48%" stopColor="#E6B29C" />
                  <stop offset="100%" stopColor="#C97F86" />
                </linearGradient>
              </defs>
              <path
                d="M19 52V28C19 15.8 28.4 6 40 6C51.6 6 61 15.8 61 28V52"
                fill="none"
                stroke="url(#shackleGold)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              <path
                d="M23 44V28C23 18.4 30.6 10.6 40 10.6"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity="0.6"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </motion.svg>

            {/* Sculpted Rose-Gold Heart Body */}
            <div className="relative z-10 flex h-[96px] w-[106px] items-center justify-center drop-shadow-[0_18px_28px_rgba(181,71,106,0.38)]">
              <svg viewBox="0 0 120 108" className="h-full w-full" aria-hidden="true">
                <defs>
                  <linearGradient id="heartLockGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFDBE6" />
                    <stop offset="45%" stopColor="#F48FB1" />
                    <stop offset="100%" stopColor="#D65279" />
                  </linearGradient>
                  <linearGradient id="heartRimGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="50%" stopColor="#F3D2C1" />
                    <stop offset="100%" stopColor="#C97F86" />
                  </linearGradient>
                </defs>
                <path
                  d="M60 101C58 101 10 70 10 35C10 18 23 7 38 7C48 7 56 13 60 22C64 13 72 7 82 7C97 7 110 18 110 35C110 70 62 101 60 101Z"
                  fill="url(#heartLockGrad)"
                  stroke="url(#heartRimGold)"
                  strokeWidth="3.5"
                />
                {/* Soft inner highlight arc */}
                <path
                  d="M22 36C22 25 29 17 39 17"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity="0.65"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>

              {/* Keyhole emblem inside heart */}
              <div className="absolute inset-0 flex items-center justify-center pt-1">
                {unlocking ? (
                  <LockKeyholeOpen className="h-7 w-7 text-white drop-shadow-sm" strokeWidth={1.8} />
                ) : (
                  <svg viewBox="0 0 28 36" width="24" height="30" aria-hidden="true">
                    <circle cx="14" cy="11" r="7.5" fill="#53333F" fillOpacity="0.82" />
                    <path
                      d="M11 16L8.5 31C8.3 32.1 9.1 33 10.2 33H17.8C18.9 33 19.7 32.1 19.5 31L17 16H11Z"
                      fill="#53333F"
                      fillOpacity="0.82"
                    />
                    <circle cx="12" cy="9" r="2" fill="#FFD6E2" fillOpacity="0.45" />
                  </svg>
                )}
              </div>
            </div>
          </motion.button>
        </motion.div>

        {/* Prompt button before keypad opens */}
        <AnimatePresence mode="wait">
          {!padOpen ? (
            <motion.button
              key="open-pad-cta"
              type="button"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }}
              transition={{ duration: 0.55, delay: 0.16 }}
              onClick={() => {
                playKeyChime(1, soundMuted);
                setPadOpen(true);
              }}
              className="mt-7 cursor-pointer rounded-full border border-[#E85D83]/32 bg-white/80 px-7 py-2.5 text-sm font-medium text-[#53333F] shadow-[0_10px_24px_-12px_rgba(232,93,131,0.35)] backdrop-blur-xs transition-colors hover:border-[#E85D83]/60 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] whitespace-nowrap"
            >
              Tap to enter secret code
            </motion.button>
          ) : (
            <motion.div
              key="keypad-panel"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{
                opacity: unlocking ? 0 : 1,
                y: unlocking ? 12 : 0,
                scale: unlocking ? 0.94 : 1,
              }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 w-full max-w-[300px]"
            >
              {/* 4 Glowing Crystal PIN Dots */}
              <div
                className="mb-5 flex items-center justify-center gap-4"
                aria-label={`${digits.length} of 4 digits entered`}
              >
                {[0, 1, 2, 3].map((slot) => {
                  const filled = slot < digits.length;
                  const isError = Boolean(errorMsg);
                  return (
                    <motion.span
                      key={slot}
                      animate={
                        filled
                          ? { scale: [0.85, 1.22, 1] }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.25 }}
                      className={`flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                        isError
                          ? 'border-[#C93B62] bg-[#C93B62]/80'
                          : filled
                            ? 'border-[#E85D83] bg-[#E85D83] shadow-[0_0_16px_rgba(232,93,131,0.55)]'
                            : 'border-[#E2B4C5] bg-white/75'
                      }`}
                    >
                      {filled && !isError && (
                        <Heart className="h-2.5 w-2.5 fill-white text-white" strokeWidth={0} />
                      )}
                    </motion.span>
                  );
                })}
              </div>

              {/* Error feedback */}
              <div className="mb-4 min-h-[22px]">
                {errorMsg && (
                  <p role="alert" className="text-xs font-medium text-[#B8325A]">
                    {errorMsg}
                  </p>
                )}
              </div>

              {/* Porcelain Touch Keypad */}
              <div className="grid grid-cols-3 gap-3">
                {KEYPAD_ROWS.flat().map((num) => (
                  <motion.button
                    key={num}
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    disabled={checking || unlocking}
                    onClick={() => handleDigit(num)}
                    className="flex h-[58px] cursor-pointer items-center justify-center rounded-full border border-[#F2D5DF] bg-white/88 font-serif text-2xl font-medium text-[#53333F] shadow-[0_10px_22px_-14px_rgba(148,47,82,0.3)] backdrop-blur-xs transition-colors hover:border-[#E85D83]/45 hover:bg-white active:bg-[#FFD6E2]/55 disabled:opacity-55 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83]"
                  >
                    {num}
                  </motion.button>
                ))}

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  disabled={checking || unlocking || digits.length === 0}
                  onClick={handleClear}
                  className="flex h-[58px] cursor-pointer items-center justify-center rounded-full text-xs font-medium tracking-wide text-[#84616F] transition-colors hover:bg-white/60 hover:text-[#53333F] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83]"
                >
                  Clear
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  disabled={checking || unlocking}
                  onClick={() => handleDigit('0')}
                  className="flex h-[58px] cursor-pointer items-center justify-center rounded-full border border-[#F2D5DF] bg-white/88 font-serif text-2xl font-medium text-[#53333F] shadow-[0_10px_22px_-14px_rgba(148,47,82,0.3)] backdrop-blur-xs transition-colors hover:border-[#E85D83]/45 hover:bg-white active:bg-[#FFD6E2]/55 disabled:opacity-55 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83]"
                >
                  0
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  disabled={checking || unlocking || digits.length === 0}
                  onClick={handleBackspace}
                  aria-label="Delete last digit"
                  className="flex h-[58px] cursor-pointer items-center justify-center rounded-full text-[#84616F] transition-colors hover:bg-white/60 hover:text-[#53333F] disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83]"
                >
                  <Delete className="h-5 w-5" strokeWidth={1.75} />
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
