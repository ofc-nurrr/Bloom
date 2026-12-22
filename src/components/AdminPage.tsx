import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  MessageCircle,
  Send,
  Trash2,
} from 'lucide-react';
import type { SurpriseLinkItem } from '../types.ts';

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

function formatCreationDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function buildPublicUrl(code: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/s/${code}`;
}

function buildWhatsAppHref(url: string, isLocked: boolean): string {
  const text = isLocked
    ? `Someone locked a little surprise for you 🔒❤️ Open this and enter your 4-digit secret code: ${url}`
    : `Someone made something special for you ❤️ Open this: ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const [message, setMessage] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [lockEnabled, setLockEnabled] = useState(false);
  const [lockCode, setLockCode] = useState('');
  const [lockHint, setLockHint] = useState('');
  const [showLockCode, setShowLockCode] = useState(false);

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [generated, setGenerated] = useState<(SurpriseLinkItem & { lastPin?: string }) | null>(null);

  const [links, setLinks] = useState<SurpriseLinkItem[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [linksError, setLinksError] = useState('');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const paragraphCount = useMemo(() => {
    const trimmed = message.trim();
    if (!trimmed) return 0;
    return trimmed.replace(/\r\n/g, '\n').split(/\n{2,}/).filter(Boolean).length;
  }, [message]);

  const loadLinks = useCallback(async () => {
    setLoadingLinks(true);
    setLinksError('');
    try {
      const res = await fetch('/api/my-surprises', {
        credentials: 'same-origin',
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? 'Unable to load your links.');
      }
      const data = (await res.json()) as { surprises: SurpriseLinkItem[] };
      setLinks(data.surprises);
    } catch (err) {
      setLinksError(err instanceof Error ? err.message : 'Unable to load your links.');
    } finally {
      setLoadingLinks(false);
    }
  }, []);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!message.trim()) {
      setFormError('Please write a special message before generating your surprise link.');
      return;
    }

    const cleanPin = lockEnabled ? lockCode.replace(/\D/g, '') : '';
    if (lockEnabled && !/^\d{4}$/.test(cleanPin)) {
      setFormError('Please enter a 4-digit secret code to lock your surprise.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/surprises', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'BloomForYou',
        },
        body: JSON.stringify({
          message,
          recipientName: recipientName.trim() || undefined,
          senderName: senderName.trim() || undefined,
          lockCode: lockEnabled ? cleanPin : undefined,
          lockHint: lockEnabled ? lockHint.trim() || undefined : undefined,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        surprise?: SurpriseLinkItem;
        error?: string;
      } | null;

      if (!res.ok || !data?.surprise) {
        throw new Error(data?.error ?? 'Could not generate your surprise link.');
      }

      setGenerated({
        ...data.surprise,
        lastPin: lockEnabled ? cleanPin : undefined,
      });
      setLinks((prev) => [data.surprise!, ...prev]);
      setMessage('');
      setRecipientName('');
      setSenderName('');
      setLockCode('');
      setLockHint('');
      setLockEnabled(false);
      setShowLockCode(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not generate your surprise link.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async (code: string, key: string) => {
    const url = buildPublicUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2200);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2200);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setLinksError('');
    try {
      const res = await fetch(`/api/surprises/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: {
          'X-Requested-With': 'BloomForYou',
        },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? 'Could not remove this link.');
      }
      setLinks((prev) => prev.filter((item) => item.id !== id));
      setGenerated((current) => (current?.id === id ? null : current));
      setConfirmDeleteId(null);
    } catch (err) {
      setLinksError(err instanceof Error ? err.message : 'Could not remove this link.');
    } finally {
      setDeletingId(null);
    }
  };

  const generatedUrl = generated ? buildPublicUrl(generated.uniqueCode) : '';

  return (
    <div className="min-h-screen w-full bg-[#FFF5F7] text-[#53333F]">
      <header className="sticky top-0 z-20 border-b border-[#F4D9E2]/80 bg-[#FFF5F7]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-6 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="cursor-pointer font-serif text-xl font-semibold tracking-tight text-[#53333F] transition-colors hover:text-[#E85D83] whitespace-nowrap shrink-0"
          >
            Bloom For You
          </button>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="cursor-pointer text-xs font-medium text-[#84616F] transition-colors hover:text-[#53333F] whitespace-nowrap shrink-0"
          >
            Back to Home
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 pb-24 pt-10 sm:px-8 sm:pt-14">
        <div className="mb-8 sm:mb-10">
          <h1 className="font-serif text-[clamp(2.2rem,5vw,3.15rem)] leading-[1.1] font-medium text-[#53333F]">
            Write a Romantic Surprise
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#84616F] sm:text-base">
            Anyone can create one — write your message, optionally seal it behind a 4-digit secret heart lock, and share the link.
          </p>
        </div>

        {/* Composer */}
        <section className="rounded-[24px] bg-white p-6 shadow-[0_24px_60px_-38px_rgba(148,47,82,0.3)] sm:p-8">
          <form onSubmit={handleGenerate} noValidate className="space-y-6">
            {/* Optional To / From names */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="recipient-name"
                  className="mb-1.5 block text-xs font-medium text-[#84616F]"
                >
                  For (optional)
                </label>
                <input
                  id="recipient-name"
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  maxLength={60}
                  placeholder="Her name"
                  className="w-full rounded-[12px] border border-[#F2D5DF] bg-[#FFFBFD] px-4 py-2.5 text-sm text-[#53333F] placeholder:text-[#B4919F] focus:border-[#E85D83] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FFD6E2]"
                />
              </div>
              <div>
                <label
                  htmlFor="sender-name"
                  className="mb-1.5 block text-xs font-medium text-[#84616F]"
                >
                  From (optional)
                </label>
                <input
                  id="sender-name"
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  maxLength={60}
                  placeholder="Your name"
                  className="w-full rounded-[12px] border border-[#F2D5DF] bg-[#FFFBFD] px-4 py-2.5 text-sm text-[#53333F] placeholder:text-[#B4919F] focus:border-[#E85D83] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FFD6E2]"
                />
              </div>
            </div>

            {/* Message Textarea */}
            <div>
              <label
                htmlFor="romantic-message"
                className="mb-2 block text-sm font-medium text-[#53333F]"
              >
                Your message
              </label>
              <textarea
                id="romantic-message"
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Write something special for someone you love..."
                rows={7}
                maxLength={10000}
                className="w-full resize-y rounded-[16px] border border-[#F2D5DF] bg-[#FFFBFD] px-5 py-4 font-serif text-xl leading-[1.6] italic text-[#53333F] placeholder:text-[#B4919F] focus:border-[#E85D83] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FFD6E2]"
              />
              <div className="mt-2 flex items-center gap-2 text-xs text-[#84616F] tabular-nums">
                <span>{message.length.toLocaleString()} characters</span>
                <span aria-hidden="true">·</span>
                <span>
                  {paragraphCount} {paragraphCount === 1 ? 'paragraph' : 'paragraphs'}
                </span>
              </div>
            </div>

            {/* Optional 4-Digit Secret Lock */}
            <div className="border-t border-[#F4D9E2] pt-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 text-[#E85D83]" strokeWidth={1.8} />
                  <div>
                    <p className="text-sm font-medium text-[#53333F]">
                      Secret 4-digit lock
                    </p>
                    <p className="text-xs text-[#84616F]">
                      Requires entering your 4-digit code on the heart lock before revealing the letter.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={lockEnabled}
                  aria-label="Enable secret 4-digit lock"
                  onClick={() => {
                    setLockEnabled((prev) => !prev);
                    setFormError('');
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] focus-visible:ring-offset-2 ${
                    lockEnabled ? 'bg-[#E85D83]' : 'bg-[#EAD3DC]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      lockEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <AnimatePresence initial={false}>
                {lockEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-5 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="secret-pin"
                          className="mb-1.5 block text-xs font-medium text-[#53333F]"
                        >
                          4-digit secret code
                        </label>
                        <div className="relative">
                          <input
                            id="secret-pin"
                            type={showLockCode ? 'text' : 'password'}
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={4}
                            value={lockCode}
                            onChange={(e) => {
                              const onlyDigits = e.target.value.replace(/\D/g, '').slice(0, 4);
                              setLockCode(onlyDigits);
                              if (formError) setFormError('');
                            }}
                            placeholder="••••"
                            className="w-full rounded-[12px] border border-[#F2D5DF] bg-[#FFFBFD] py-2.5 pl-4 pr-11 font-mono text-base tracking-[0.35em] text-[#53333F] placeholder:text-[#B4919F] focus:border-[#E85D83] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FFD6E2]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLockCode((v) => !v)}
                            aria-label={showLockCode ? 'Hide secret code' : 'Show secret code'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[#9B7281] hover:text-[#E85D83]"
                          >
                            {showLockCode ? (
                              <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                            ) : (
                              <Eye className="h-4 w-4" strokeWidth={1.75} />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="lock-hint"
                          className="mb-1.5 block text-xs font-medium text-[#53333F]"
                        >
                          Clue / hint (optional)
                        </label>
                        <input
                          id="lock-hint"
                          type="text"
                          maxLength={120}
                          value={lockHint}
                          onChange={(e) => setLockHint(e.target.value)}
                          placeholder="e.g. The day we met (MMDD)"
                          className="w-full rounded-[12px] border border-[#F2D5DF] bg-[#FFFBFD] px-4 py-2.5 text-sm text-[#53333F] placeholder:text-[#B4919F] focus:border-[#E85D83] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FFD6E2]"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#E85D83] px-7 py-3 text-sm font-medium text-white shadow-[0_12px_26px_-12px_rgba(232,93,131,0.72)] transition-colors hover:bg-[#D1476F] disabled:cursor-not-allowed disabled:opacity-65 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E85D83] focus-visible:ring-offset-2 sm:w-auto whitespace-nowrap"
              >
                <Send className="h-4 w-4" strokeWidth={1.75} />
                <span>{submitting ? 'Creating link...' : 'Generate Surprise Link'}</span>
              </button>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl bg-[#FFF0F4] px-4 py-2.5 text-sm text-[#B8325A]"
              >
                {formError}
              </p>
            )}
          </form>

          <AnimatePresence>
            {generated && (
              <motion.div
                key={generated.id}
                initial={{ opacity: 0, y: 14, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="mt-8 border-t border-[#F4D9E2] pt-7"
              >
                <div className="flex items-center gap-3">
                  <motion.div
                    initial={{ scale: 0.4, rotate: -18 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E85D83] text-white"
                  >
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                  </motion.div>
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-[#53333F]">
                      {generated.isLocked
                        ? 'Your locked surprise is ready'
                        : 'Your surprise link is ready'}
                    </h2>
                    <p className="text-xs text-[#84616F]">
                      {generated.lastPin
                        ? `Secret code set: ${generated.lastPin} — remember to keep it safe (it is hashed on our server).`
                        : 'Copy the link below or send it directly on WhatsApp.'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 rounded-[14px] border border-[#F2D5DF] bg-[#FFF8FA] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <a
                    href={`/s/${generated.uniqueCode}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/s/${generated.uniqueCode}`);
                    }}
                    className="truncate font-mono text-sm text-[#53333F] underline-offset-4 hover:text-[#E85D83] hover:underline"
                  >
                    {generatedUrl}
                  </a>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopy(generated.uniqueCode, `gen-${generated.id}`)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#53333F] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#3F252E] whitespace-nowrap"
                    >
                      {copiedKey === `gen-${generated.id}` ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
                          Copy Link
                        </>
                      )}
                    </button>

                    <a
                      href={buildWhatsAppHref(generatedUrl, generated.isLocked)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#25A265] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E8A55] whitespace-nowrap"
                    >
                      <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                      Share on WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => onNavigate(`/s/${generated.uniqueCode}`)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F2D5DF] bg-white px-4 py-2 text-xs font-medium text-[#53333F] transition-colors hover:border-[#E85D83]/50 hover:text-[#E85D83] whitespace-nowrap"
                    >
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.8} />
                      Preview
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Your Generated Links */}
        <section className="mt-14">
          <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[#F2D5DF] pb-3">
            <h2 className="font-serif text-3xl font-medium text-[#53333F]">
              Your Links
            </h2>
            <span className="text-xs text-[#84616F] tabular-nums">
              {links.length} {links.length === 1 ? 'link' : 'links'}
            </span>
          </div>

          {linksError && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-[#FFF0F4] px-4 py-3 text-sm text-[#B8325A]"
            >
              {linksError}
            </p>
          )}

          {loadingLinks ? (
            <div className="py-12 text-center font-serif text-xl italic text-[#84616F]">
              Loading your links...
            </div>
          ) : links.length === 0 ? (
            <div className="rounded-[20px] border border-dashed border-[#EFC9D6] bg-white/55 px-6 py-14 text-center">
              <p className="font-serif text-2xl text-[#53333F]">No surprise links yet</p>
              <p className="mt-2 text-sm text-[#84616F]">
                Links you create from this browser appear here so you can copy, share, or remove them anytime.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#F2D5DF]">
              {links.map((item) => {
                const url = buildPublicUrl(item.uniqueCode);
                const firstLine = item.message.split('\n').find((line) => line.trim()) ?? '';
                const isConfirming = confirmDeleteId === item.id;
                const isDeleting = deletingId === item.id;

                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#84616F]">
                        <button
                          type="button"
                          onClick={() => onNavigate(`/s/${item.uniqueCode}`)}
                          className="cursor-pointer font-mono font-medium text-[#53333F] tabular-nums transition-colors hover:text-[#E85D83]"
                        >
                          {item.uniqueCode}
                        </button>
                        <span aria-hidden="true">·</span>
                        <span>{formatCreationDate(item.createdAt)}</span>
                        {item.isLocked && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#E85D83]">
                              <Lock className="h-3 w-3" strokeWidth={2} />
                              Locked
                            </span>
                          </>
                        )}
                        {item.recipientName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>For {item.recipientName}</span>
                          </>
                        )}
                      </div>
                      <p className="mt-1 truncate font-serif text-lg italic text-[#6D4B58]">
                        {firstLine}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleCopy(item.uniqueCode, item.id)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F2D5DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#53333F] transition-colors hover:border-[#E85D83]/50 hover:text-[#E85D83] whitespace-nowrap"
                      >
                        {copiedKey === item.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#E85D83]" strokeWidth={2.2} />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Copy
                          </>
                        )}
                      </button>

                      <a
                        href={buildWhatsAppHref(url, item.isLocked)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#CDE9DB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1E7B4C] transition-colors hover:bg-[#F2FBF6] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        WhatsApp
                      </a>

                      <button
                        type="button"
                        onClick={() => onNavigate(`/s/${item.uniqueCode}`)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F2D5DF] bg-white px-3.5 py-1.5 text-xs font-medium text-[#53333F] transition-colors hover:border-[#E85D83]/50 hover:text-[#E85D83] whitespace-nowrap"
                      >
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Open
                      </button>

                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDelete(item.id)}
                            className="cursor-pointer rounded-full bg-[#C93B62] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#AD2F52] disabled:opacity-60 whitespace-nowrap"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer px-2 py-1.5 text-xs font-medium text-[#84616F] hover:text-[#53333F] whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete link ${item.uniqueCode}`}
                          className="inline-flex cursor-pointer items-center justify-center rounded-full border border-transparent p-2 text-[#9B7281] transition-colors hover:border-[#F7CCD8] hover:bg-[#FFF0F4] hover:text-[#C93B62]"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
