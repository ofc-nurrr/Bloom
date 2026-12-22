import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { FloatingAtmosphere } from './FloatingAtmosphere.tsx';

interface LandingPageProps {
  onNavigate: (path: string) => void;
}

const COUPLE_IMG = '/src/assets/images/couple_romantic_hero_1797927444207.jpg';
const ROSE_LEFT_IMG = '/src/assets/images/rose_bloom_left_1797927445062.jpg';
const ROSE_RIGHT_IMG = '/src/assets/images/rose_bloom_right_1797927445113.jpg';

export function LandingPage({ onNavigate }: LandingPageProps) {
  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#FFF5F7] text-[#53333F]">
      {/* Clean 3-zone top bar */}
      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-5 sm:px-10">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-serif text-2xl font-semibold tracking-tight text-[#53333F] whitespace-nowrap shrink-0"
        >
          Bloom For You
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#84616F] md:flex">
          <a href="#how-it-works" className="transition-colors hover:text-[#53333F] whitespace-nowrap shrink-0">
            How It Works
          </a>
          <a href="#experience" className="transition-colors hover:text-[#53333F] whitespace-nowrap shrink-0">
            The Experience
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/create')}
            className="cursor-pointer rounded-full bg-[#E85D83] px-5 py-2 text-xs font-medium text-white shadow-[0_10px_22px_-12px_rgba(232,93,131,0.75)] transition-colors hover:bg-[#D1476F] whitespace-nowrap shrink-0"
          >
            Create Surprise
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 pb-20 pt-6 sm:px-10 sm:pb-28 sm:pt-12">
        <FloatingAtmosphere variant="petals" density="subtle" />

        <img
          src={ROSE_LEFT_IMG}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute -left-24 top-10 hidden h-[520px] w-auto opacity-30 mix-blend-multiply lg:block"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
        <img
          src={ROSE_RIGHT_IMG}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute -right-24 bottom-0 hidden h-[520px] w-auto opacity-30 mix-blend-multiply lg:block"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />

        <div className="relative z-10 mx-auto grid max-w-5xl items-center gap-12 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-center lg:col-span-7 lg:text-left"
          >
            <h1 className="font-serif text-[clamp(2.75rem,5.5vw,4.5rem)] leading-[1.06] font-medium tracking-tight text-[#53333F]">
              Turn one heartfelt note into a blooming surprise.
            </h1>

            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#84616F] lg:mx-0 sm:text-lg">
              Write a personal message, generate a private link, and share an animated gift box that opens into blooming roses and your letter.
            </p>

            <div className="mt-9 flex items-center justify-center lg:justify-start">
              <button
                type="button"
                onClick={() => onNavigate('/create')}
                className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#E85D83] px-7 py-3.5 text-sm font-medium text-white shadow-[0_14px_30px_-14px_rgba(232,93,131,0.75)] transition-colors hover:bg-[#D1476F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] focus-visible:ring-offset-2 whitespace-nowrap"
              >
                Create a Surprise Link
                <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.95, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="flex justify-center lg:col-span-5"
          >
            <div className="relative aspect-[3/4] w-full max-w-[330px] overflow-hidden rounded-t-[999px] rounded-b-[28px] border border-[#F48FB1]/30 bg-white/70 p-2.5 shadow-[0_28px_64px_-32px_rgba(166,57,92,0.34)]">
              <div className="h-full w-full overflow-hidden rounded-t-[999px] rounded-b-[22px] bg-[#FFF5F7]">
                <img
                  src={COUPLE_IMG}
                  alt="Romantic watercolor couple holding a bouquet of pink and red garden roses"
                  referrerPolicy="no-referrer"
                  className="h-full w-full scale-[1.16] object-cover object-center mix-blend-multiply"
                />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Simple 3-step editorial section */}
      <section
        id="how-it-works"
        className="border-t border-[#F2D5DF]/80 bg-white/45 px-6 py-20 sm:px-10 sm:py-24"
      >
        <div className="mx-auto max-w-5xl">
          <h2 className="font-serif text-3xl font-medium text-[#53333F] sm:text-4xl">
            How it works
          </h2>
          <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-12">
            <div>
              <p className="font-serif text-2xl font-medium text-[#53333F]">
                01. Write your note
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#84616F]">
                Open the creator and write a personal message in your own words — no account needed. Line breaks and paragraphs are kept intact.
              </p>
            </div>
            <div>
              <p className="font-serif text-2xl font-medium text-[#53333F]">
                02. Share one link
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#84616F]">
                Generate a unique link with one click, then copy it or send it straight to her on WhatsApp.
              </p>
            </div>
            <div id="experience">
              <p className="font-serif text-2xl font-medium text-[#53333F]">
                03. Watch it bloom
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#84616F]">
                When she opens the link, a pink gift box opens into blooming roses, revealing your message and a tender closing scene.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#F2D5DF]/80 px-6 py-8 sm:px-10">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 text-xs text-[#84616F] sm:flex-row">
          <span className="font-serif text-base font-medium text-[#53333F]">Bloom For You</span>
          <span>Personalized romantic surprise links</span>
        </div>
      </footer>
    </div>
  );
}
