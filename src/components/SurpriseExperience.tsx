import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown, Heart, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { PublicSurpriseData } from '../types.ts';
import { GiftBoxScene } from './GiftBoxScene.tsx';
import { BloomingRosesScene } from './BloomingRosesScene.tsx';
import { SecretLockScene } from './SecretLockScene.tsx';
import { FloatingAtmosphere } from './FloatingAtmosphere.tsx';
import { RomanticText } from './RomanticText.tsx';
import { playHeartChime, playUnlockChord } from '../lib/chimes.ts';

gsap.registerPlugin(ScrollTrigger);

interface SurpriseExperienceProps {
  uniqueCode: string;
  onNavigate: (path: string) => void;
}

const COUPLE_IMG = '/src/assets/images/couple_romantic_hero_1797927444207.jpg';
const ROSE_LEFT_IMG = '/src/assets/images/rose_bloom_left_1797927445062.jpg';
const ROSE_RIGHT_IMG = '/src/assets/images/rose_bloom_right_1797927445113.jpg';
const PETAL_HORIZON_IMG = '/src/assets/images/rose_petal_horizon_1797927446380.jpg';

type LoadState = 'loading' | 'ready' | 'not_found' | 'error';

interface HeartBurst {
  id: number;
  x: number;
  size: number;
  delay: number;
}

function CornerFlourish({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="44"
      height="44"
      aria-hidden="true"
      className={`pointer-events-none text-[#E4A6BA]/70 ${className}`}
    >
      <path
        d="M4 40V14C4 8.5 8.5 4 14 4H40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M11 32V16C11 13.2 13.2 11 16 11H32"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
      <circle cx="14" cy="14" r="2.2" fill="#E85D83" fillOpacity="0.55" />
    </svg>
  );
}

export function SurpriseExperience({ uniqueCode, onNavigate }: SurpriseExperienceProps) {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [surprise, setSurprise] = useState<PublicSurpriseData | null>(null);
  const [unlockedSurprise, setUnlockedSurprise] = useState<PublicSurpriseData | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [giftOpened, setGiftOpened] = useState(false);
  const [showBloomOverlay, setShowBloomOverlay] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [keptCloseCount, setKeptCloseCount] = useState(0);
  const [heartBursts, setHeartBursts] = useState<HeartBurst[]>([]);
  const storyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Prefetch floral & portrait artwork in background so transitions are instant
    const urls = [COUPLE_IMG, ROSE_LEFT_IMG, ROSE_RIGHT_IMG, PETAL_HORIZON_IMG];
    urls.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, []);

  useEffect(() => {
    let active = true;
    setLoadState('loading');
    setGiftOpened(false);
    setShowBloomOverlay(false);
    setUnlockedSurprise(null);
    setErrorMsg('');
    setKeptCloseCount(0);

    fetch(`/api/surprises/${encodeURIComponent(uniqueCode)}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          setLoadState('not_found');
          return;
        }
        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as { error?: string } | null;
          setErrorMsg(data?.error ?? 'Unable to open this surprise right now.');
          setLoadState('error');
          return;
        }
        const data = (await res.json()) as { surprise: PublicSurpriseData };
        setSurprise(data.surprise);
        if (!data.surprise.isLocked) {
          setUnlockedSurprise(data.surprise);
        }
        setLoadState('ready');
      })
      .catch(() => {
        if (!active) return;
        setErrorMsg('Please check your connection and try again.');
        setLoadState('error');
      });

    return () => {
      active = false;
    };
  }, [uniqueCode]);

  const showStory = Boolean(giftOpened && unlockedSurprise && !unlockedSurprise.isLocked);
  const showLockGate = Boolean(giftOpened && surprise?.isLocked && !unlockedSurprise);

  useEffect(() => {
    if (!showStory || !storyRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const revealItems = gsap.utils.toArray<HTMLElement>('.scene-reveal', storyRef.current!);
      revealItems.forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0.72, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.55,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 95%',
              toggleActions: 'play none none none',
              once: true,
            },
          },
        );
      });
    }, storyRef);

    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, [showStory]);

  const handleGiftOpened = () => {
    if (!surprise?.isLocked) {
      playUnlockChord(soundMuted);
      setShowBloomOverlay(true);
    }
    setGiftOpened(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleUnlocked = (revealed: PublicSurpriseData) => {
    setUnlockedSurprise(revealed);
    setShowBloomOverlay(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleReplay = () => {
    setShowBloomOverlay(false);
    setGiftOpened(false);
    if (surprise?.isLocked) {
      setUnlockedSurprise(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleKeepClose = () => {
    playHeartChime(soundMuted);
    setKeptCloseCount((c) => c + 1);
    const seed = Date.now();
    const newHearts: HeartBurst[] = Array.from({ length: 12 }, (_, i) => ({
      id: seed + i,
      x: (i - 5.5) * 26 + ((i % 3) - 1) * 10,
      size: 14 + (i % 4) * 5,
      delay: (i % 4) * 0.05,
    }));
    setHeartBursts((prev) => [...prev.slice(-24), ...newHearts]);
    window.setTimeout(() => {
      setHeartBursts((prev) => prev.filter((item) => !newHearts.some((h) => h.id === item.id)));
    }, 1700);
  };

  if (loadState === 'loading') {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-[#FFF5F7] px-6 text-center">
        <motion.div
          animate={{ scale: [0.95, 1.08, 0.95], opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#FFD6E2]/60"
        >
          <Heart className="h-7 w-7 fill-[#E85D83]/60 text-[#E85D83]" strokeWidth={1.5} />
        </motion.div>
        <p className="font-serif text-2xl italic text-[#53333F]">Preparing your surprise...</p>
      </div>
    );
  }

  if (loadState === 'not_found' || loadState === 'error') {
    return (
      <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#FFF5F7] px-6 py-16 text-center">
        <FloatingAtmosphere variant="petals" density="subtle" />
        <img
          src={ROSE_LEFT_IMG}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute -left-24 bottom-0 h-[55vh] w-auto opacity-30 mix-blend-multiply sm:-left-12 sm:opacity-45"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        <div className="relative z-10 mx-auto max-w-md">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full border border-[#F48FB1]/40 bg-white/80">
            <Heart className="h-6 w-6 text-[#E85D83]" strokeWidth={1.5} />
          </div>
          <h1 className="font-serif text-[clamp(2.25rem,5vw,3.25rem)] leading-tight font-medium text-[#53333F]">
            {loadState === 'not_found' ? 'Surprise Not Found' : 'Something Went Wrong'}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#84616F]">
            {loadState === 'not_found'
              ? 'This surprise link may have expired, been removed, or was mistyped.'
              : errorMsg}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-8 cursor-pointer rounded-full bg-[#E85D83] px-7 py-3 text-sm font-medium text-white shadow-[0_10px_24px_-12px_rgba(232,93,131,0.7)] transition-colors hover:bg-[#D1476F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFF5F7]"
          >
            Return to Bloom For You
          </button>
        </div>
      </div>
    );
  }

  const displayRecipient = unlockedSurprise?.recipientName ?? surprise?.recipientName ?? null;
  const displaySender = unlockedSurprise?.senderName ?? null;

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#FFF5F7] text-[#53333F]">
      {/* Subtle sound chime toggle */}
      <button
        type="button"
        onClick={() => setSoundMuted((m) => !m)}
        aria-label={soundMuted ? 'Unmute gentle chimes' : 'Mute gentle chimes'}
        className="fixed right-4 top-4 z-50 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#F2D5DF] bg-white/75 text-[#84616F] shadow-[0_6px_18px_-10px_rgba(148,47,82,0.3)] backdrop-blur-xs transition-colors hover:border-[#E85D83]/50 hover:text-[#E85D83] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83]"
      >
        {soundMuted ? (
          <VolumeX className="h-4 w-4" strokeWidth={1.8} />
        ) : (
          <Volume2 className="h-4 w-4" strokeWidth={1.8} />
        )}
      </button>

      {/* Scene 1: Magical Gift Box */}
      <AnimatePresence mode="wait">
        {!giftOpened && <GiftBoxScene key="scene-gift" onOpened={handleGiftOpened} />}
      </AnimatePresence>

      {/* Scene 2: Blooming Roses parting overlay */}
      {showBloomOverlay && (
        <BloomingRosesScene onRevealed={() => setShowBloomOverlay(false)} />
      )}

      {/* Scene 2.5: Secret Heart Padlock (when protected with a 4-digit code) */}
      <AnimatePresence mode="wait">
        {showLockGate && surprise && (
          <SecretLockScene
            key="scene-lock"
            uniqueCode={surprise.uniqueCode}
            lockHint={surprise.lockHint}
            recipientName={surprise.recipientName}
            soundMuted={soundMuted}
            onUnlocked={handleUnlocked}
          />
        )}
      </AnimatePresence>

      {/* Scenes 3, 4, and 5 */}
      {showStory && unlockedSurprise?.message && (
        <div ref={storyRef} className="relative w-full">
          {/* Scene 3: Romantic Hero Section */}
          <section className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-6 pb-16 pt-14 sm:pt-16">
            <FloatingAtmosphere variant="petals" density="subtle" />

            <img
              src={ROSE_LEFT_IMG}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute -left-24 top-1/2 hidden h-[68vh] w-auto -translate-y-1/2 opacity-40 mix-blend-multiply md:block lg:-left-10 lg:h-[78vh] lg:opacity-65"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <img
              src={ROSE_RIGHT_IMG}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute -right-24 top-1/2 hidden h-[68vh] w-auto -translate-y-1/2 opacity-40 mix-blend-multiply md:block lg:-right-10 lg:h-[78vh] lg:opacity-65"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.92)_0%,rgba(255,214,226,0.36)_50%,transparent_72%)] sm:h-[620px] sm:w-[620px]"
            />

            <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                className="font-sans text-xs font-medium tracking-[0.22em] text-[#84616F] uppercase"
              >
                {displayRecipient ? `For ${displayRecipient}` : 'Bloom For You'}
              </motion.p>

              <motion.h1
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="mt-4 font-serif text-[clamp(2.6rem,6.5vw,4.75rem)] leading-[1.08] font-medium tracking-tight text-[#53333F]"
              >
                Every Rose Reminds Me of You.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="mt-5 font-serif text-[clamp(1.25rem,2.6vw,1.65rem)] italic text-[#84616F]"
              >
                Today, I have something special to tell you.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="relative mt-10 flex w-full max-w-[300px] items-center justify-center sm:mt-12 sm:max-w-[340px]"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[999px] rounded-b-[28px] border border-[#F48FB1]/30 bg-[#FFF9FA]/80 p-2 shadow-[0_28px_60px_-28px_rgba(166,57,92,0.34)]">
                  <div className="relative h-full w-full overflow-hidden rounded-t-[999px] rounded-b-[22px] bg-[#FFF5F7]">
                    <img
                      src={COUPLE_IMG}
                      alt="Watercolor illustration of a romantic couple holding a bouquet of pink, ivory, and deep red roses"
                      referrerPolicy="no-referrer"
                      loading="eager"
                      className="h-full w-full scale-[1.16] object-cover object-center mix-blend-multiply"
                    />
                  </div>
                </div>
              </motion.div>

              <motion.a
                href="#love-letter"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.3 }}
                className="mt-10 flex flex-col items-center gap-1.5 text-xs font-medium tracking-[0.14em] text-[#84616F] transition-colors hover:text-[#E85D83] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83]"
              >
                <span>Read your letter</span>
                <motion.span
                  animate={{ y: [0, 5, 0] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <ChevronDown className="h-4 w-4 text-[#E85D83]" strokeWidth={1.7} />
                </motion.span>
              </motion.a>
            </div>
          </section>

          {/* Scene 4: Personalized Love Message — Filigree Wax-Seal Stationery Card */}
          <section
            id="love-letter"
            className="relative flex min-h-[78vh] w-full flex-col items-center justify-center overflow-hidden px-6 py-24 sm:py-32"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,245,247,0)_0%,rgba(255,214,226,0.28)_50%,rgba(255,245,247,0)_100%)]"
            />
            <FloatingAtmosphere variant="petals" density="subtle" />

            <div className="relative z-10 mx-auto w-full max-w-3xl">
              <div className="scene-reveal mb-12 flex items-center justify-center gap-5 sm:mb-16">
                <span className="h-px w-16 bg-[#F48FB1]/55 sm:w-28" />
                <Heart className="h-4 w-4 fill-[#F48FB1]/55 text-[#E85D83]" strokeWidth={1.4} />
                <span className="h-px w-16 bg-[#F48FB1]/55 sm:w-28" />
              </div>

              <div className="relative rounded-[28px] bg-white/70 px-7 py-14 shadow-[0_30px_76px_-40px_rgba(148,47,82,0.3)] backdrop-blur-xs sm:px-16 sm:py-20">
                <CornerFlourish className="absolute left-4 top-4" />
                <CornerFlourish className="absolute right-4 top-4 rotate-90" />
                <CornerFlourish className="absolute bottom-4 right-4 rotate-180" />
                <CornerFlourish className="absolute bottom-4 left-4 -rotate-90" />

                {displayRecipient && (
                  <p className="mb-8 text-center font-serif text-2xl italic text-[#E85D83]">
                    Dearest {displayRecipient},
                  </p>
                )}

                <RomanticText message={unlockedSurprise.message} />

                {/* Wax heart seal sign-off */}
                <div className="mt-12 flex flex-col items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#F693B5_0%,#E85D83_62%,#BA3B62_100%)] shadow-[0_10px_22px_-8px_rgba(186,59,98,0.6),inset_0_2px_4px_rgba(255,255,255,0.4)]">
                    <Heart className="h-5 w-5 fill-white/90 text-white/90" strokeWidth={1} />
                  </div>
                  {displaySender && (
                    <p className="font-serif text-xl italic text-[#53333F]">
                      Always yours, <span className="text-[#E85D83]">{displaySender}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="scene-reveal mt-12 flex items-center justify-center gap-5 sm:mt-16">
                <span className="h-px w-16 bg-[#F48FB1]/55 sm:w-28" />
                <span className="font-serif text-lg italic text-[#E85D83]">Forever</span>
                <span className="h-px w-16 bg-[#F48FB1]/55 sm:w-28" />
              </div>
            </div>
          </section>

          {/* Scene 5: Final Romantic Ending with Interactive Heart Shower */}
          <section className="relative flex min-h-[82vh] w-full flex-col items-center justify-center overflow-hidden px-6 py-24 text-center sm:py-32">
            <img
              src={PETAL_HORIZON_IMG}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-75 mix-blend-multiply"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,245,247,0.9)_0%,rgba(255,245,247,0.68)_48%,rgba(255,214,226,0.42)_100%)]"
            />
            <div
              aria-hidden="true"
              className="glow-orb pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.9)_0%,rgba(255,214,226,0.45)_50%,transparent_75%)] sm:h-[520px] sm:w-[520px]"
            />

            <FloatingAtmosphere variant="mixed" density="rich" />

            <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center">
              <div className="relative mb-6 flex items-center justify-center">
                <AnimatePresence>
                  {heartBursts.map((b) => (
                    <motion.span
                      key={b.id}
                      initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                      animate={{
                        x: b.x,
                        y: -140 - (b.id % 5) * 20,
                        scale: [0.3, 1.15, 0.9],
                        opacity: [0, 1, 0],
                      }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 1.45, delay: b.delay, ease: [0.16, 1, 0.3, 1] }}
                      aria-hidden="true"
                      className="pointer-events-none absolute"
                    >
                      <Heart
                        style={{ width: b.size, height: b.size }}
                        className="fill-[#E85D83] text-[#E85D83]"
                        strokeWidth={0}
                      />
                    </motion.span>
                  ))}
                </AnimatePresence>

                <motion.button
                  type="button"
                  onClick={handleKeepClose}
                  whileTap={{ scale: 0.88 }}
                  whileHover={{ scale: 1.08 }}
                  aria-label="Send a shower of floating hearts"
                  className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-white/85 shadow-[0_14px_30px_-14px_rgba(232,93,131,0.52)] transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83]"
                >
                  <Heart className="h-7 w-7 fill-[#E85D83] text-[#E85D83]" strokeWidth={1.4} />
                </motion.button>
              </div>

              <p className="mb-5 text-xs font-medium tracking-wide text-[#84616F]">
                {keptCloseCount > 0 ? 'Held close in your heart' : 'Tap the heart to send a wish'}
              </p>

              <h2 className="scene-reveal font-serif text-[clamp(2.25rem,5.5vw,4rem)] leading-[1.15] font-medium text-[#53333F]">
                Some feelings are too beautiful to keep unspoken.
              </h2>

              <p className="scene-reveal mt-8 font-sans text-xs font-medium tracking-[0.24em] text-[#84616F] uppercase">
                Bloom For You
              </p>

              <div className="scene-reveal mt-10 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E85D83]/28 bg-white/75 px-6 py-2.5 text-sm font-medium text-[#53333F] transition-colors hover:border-[#E85D83]/60 hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4 text-[#E85D83]" strokeWidth={1.75} />
                  {surprise?.isLocked ? 'Lock & replay surprise' : 'Open gift again'}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
