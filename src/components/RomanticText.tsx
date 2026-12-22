import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface RomanticTextProps {
  message: string;
}

const HIGHLIGHT_WORDS = new Set([
  'love',
  'loved',
  'loving',
  'heart',
  'hearts',
  'forever',
  'always',
  'rose',
  'roses',
  'bloom',
  'blooms',
  'beautiful',
  'smile',
  'dream',
  'dreams',
  'soul',
  'darling',
  'precious',
  'adore',
  'cherish',
  'cherished',
  'magic',
  'magical',
  'special',
  'together',
  'forevermore',
  'sunshine',
  'sweetheart',
  'beloved',
  'miss',
  'happiness',
  'happy',
  'warmth',
]);

function renderHighlightedLine(line: string, lineKey: string) {
  // Split preserving whitespace and punctuation verbatim so the original text is never modified
  const tokens = line.split(/(\s+)/);
  return (
    <span key={lineKey} className="block min-h-[0.9em]">
      {tokens.map((token, idx) => {
        if (/^\s+$/.test(token) || token.length === 0) {
          return token;
        }
        const cleaned = token.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/gi, '');
        if (cleaned && HIGHLIGHT_WORDS.has(cleaned)) {
          return (
            <span
              key={`${lineKey}-${idx}`}
              className="text-[#E85D83] transition-colors"
            >
              {token}
            </span>
          );
        }
        return <span key={`${lineKey}-${idx}`}>{token}</span>;
      })}
    </span>
  );
}

export function RomanticText({ message }: RomanticTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const paragraphs = useMemo(() => {
    const normalized = message.replace(/\r\n/g, '\n');
    return normalized.split(/\n{2,}/);
  }, [message]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const blocks = gsap.utils.toArray<HTMLElement>('.love-paragraph', container);
      blocks.forEach((block) => {
        gsap.fromTo(
          block,
          { opacity: 0.82, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.48,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: block,
              start: 'top 96%',
              toggleActions: 'play none none none',
              once: true,
            },
          },
        );
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, [paragraphs]);

  return (
    <div
      ref={containerRef}
      className="mx-auto w-full max-w-[44rem] space-y-8 text-center sm:space-y-10"
    >
      {paragraphs.map((paragraph, pIdx) => {
        const lines = paragraph.split('\n');
        return (
          <p
            key={pIdx}
            className="love-paragraph font-serif text-[clamp(1.5rem,3.6vw,2.25rem)] leading-[1.62] italic font-normal text-[#53333F] whitespace-pre-wrap break-words"
          >
            {lines.map((line, lIdx) => renderHighlightedLine(line, `${pIdx}-${lIdx}`))}
          </p>
        );
      })}
    </div>
  );
}
