import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as dotenv from 'dotenv';
import {
  createSurpriseMessage,
  deactivateSurpriseForCreator,
  generateCreatorToken,
  getPublicSurpriseByCode,
  getSurpriseForUnlock,
  hashCreatorToken,
  hashLockCode,
  listActiveSurprisesForCreator,
  verifyLockCode,
} from './src/db/queries.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UNIQUE_CODE_PATTERN = /^[a-zA-Z0-9]{6,20}$/;
const PIN_PATTERN = /^\d{4}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MESSAGE_LENGTH = 10000;
const MAX_HINT_LENGTH = 120;
const MAX_NAME_LENGTH = 60;
const CREATOR_COOKIE_NAME = 'bloom_creator';
const CREATOR_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

// In-memory rate limiters
const CREATE_WINDOW_MS = 15 * 60 * 1000;
const CREATE_MAX_PER_WINDOW = 40;
const createBuckets = new Map<string, { count: number; resetAt: number }>();

const UNLOCK_WINDOW_MS = 10 * 60 * 1000;
const UNLOCK_MAX_ATTEMPTS = 8;
const unlockBuckets = new Map<string, { count: number; resetAt: number }>();

function consumeBucket(
  map: Map<string, { count: number; resetAt: number }>,
  key: string,
  windowMs: number,
  max: number,
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const bucket = map.get(key);
  if (!bucket || now >= bucket.resetAt) {
    if (map.size > 5000) {
      for (const [k, v] of map) {
        if (now >= v.resetAt) map.delete(k);
      }
    }
    map.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, max - 1) };
  }
  if (bucket.count >= max) {
    return { allowed: false, remaining: 0 };
  }
  bucket.count += 1;
  return { allowed: true, remaining: Math.max(0, max - bucket.count) };
}

function getBucketRemaining(
  map: Map<string, { count: number; resetAt: number }>,
  key: string,
  max: number,
): number {
  const now = Date.now();
  const bucket = map.get(key);
  if (!bucket || now >= bucket.resetAt) return max;
  return Math.max(0, max - bucket.count);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    try {
      result[key] = decodeURIComponent(rawValue);
    } catch {
      result[key] = rawValue;
    }
  }
  return result;
}

function getCreatorTokenFromRequest(req: Request): string | null {
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[CREATOR_COOKIE_NAME];
  if (raw && CREATOR_TOKEN_PATTERN.test(raw)) {
    return raw;
  }
  return null;
}

function setCreatorCookie(req: Request, res: Response, token: string): void {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  const attributes = [
    `${CREATOR_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=31536000',
  ];
  if (isHttps) {
    attributes.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attributes.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attributes.join('; '));
}

function isTrustedSameOriginMutation(req: Request): boolean {
  if (req.headers['x-requested-with'] === 'BloomForYou') {
    return true;
  }
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') {
    return false;
  }
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const forwardedHost = String(req.headers['x-forwarded-host'] ?? '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const host = String(req.headers.host ?? '').trim().toLowerCase();
    return Boolean(originHost && (originHost === forwardedHost || originHost === host));
  } catch {
    return false;
  }
}

function cleanOptionalText(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed.length > 0 ? trimmed : null;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.path.startsWith('/src/assets/images/')) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
  next();
});

// Public route: list only the active surprises created by this browser
app.get('/api/my-surprises', async (req, res) => {
  const token = getCreatorTokenFromRequest(req);
  if (!token) {
    res.json({ surprises: [] });
    return;
  }

  try {
    const surprises = await listActiveSurprisesForCreator(hashCreatorToken(token));
    res.json({ surprises });
  } catch (error) {
    console.error('Failed to list creator surprises:', error);
    const message = error instanceof Error ? error.message : 'Unable to load your links.';
    res.status(500).json({ error: message });
  }
});

// Public route: retrieve a single active romantic surprise (hides message if locked)
app.get('/api/surprises/:uniqueCode', async (req, res) => {
  const uniqueCode = String(req.params.uniqueCode ?? '').trim();
  if (!UNIQUE_CODE_PATTERN.test(uniqueCode)) {
    res.status(404).json({ error: 'Surprise not found.' });
    return;
  }

  try {
    const surprise = await getPublicSurpriseByCode(uniqueCode);
    if (!surprise) {
      res.status(404).json({ error: 'Surprise not found.' });
      return;
    }
    res.json({ surprise });
  } catch (error) {
    console.error('Failed to retrieve public surprise:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to load surprise right now.';
    res.status(500).json({ error: message });
  }
});

// Public route: verify 4-digit secret code and reveal locked message
app.post('/api/surprises/:uniqueCode/unlock', async (req, res) => {
  const uniqueCode = String(req.params.uniqueCode ?? '').trim();
  if (!UNIQUE_CODE_PATTERN.test(uniqueCode)) {
    res.status(404).json({ error: 'Surprise not found.' });
    return;
  }

  const clientIp = req.ip || 'unknown';
  const bucketKey = `${clientIp}:${uniqueCode}`;
  const remainingBefore = getBucketRemaining(unlockBuckets, bucketKey, UNLOCK_MAX_ATTEMPTS);
  if (remainingBefore <= 0) {
    res.status(429).json({
      error: 'Too many tries. Please wait a few minutes before entering the code again.',
      attemptsRemaining: 0,
    });
    return;
  }

  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!PIN_PATTERN.test(pin)) {
    res.status(400).json({ error: 'Please enter a 4-digit secret code.' });
    return;
  }

  try {
    const row = await getSurpriseForUnlock(uniqueCode);
    if (!row) {
      res.status(404).json({ error: 'Surprise not found.' });
      return;
    }

    if (!row.lockHash) {
      res.json({
        surprise: {
          uniqueCode: row.uniqueCode,
          isLocked: false,
          message: row.message,
          recipientName: row.recipientName,
          senderName: row.senderName,
          createdAt: row.createdAt,
        },
      });
      return;
    }

    const matched = await verifyLockCode(pin, row.lockHash);
    if (!matched) {
      const attempt = consumeBucket(unlockBuckets, bucketKey, UNLOCK_WINDOW_MS, UNLOCK_MAX_ATTEMPTS);
      if (!attempt.allowed) {
        res.status(429).json({
          error: 'Too many tries. Please wait a few minutes before entering the code again.',
          attemptsRemaining: 0,
        });
        return;
      }
      res.status(401).json({
        error: 'That secret code did not match. Try again.',
        attemptsRemaining: attempt.remaining,
      });
      return;
    }

    unlockBuckets.delete(bucketKey);
    res.json({
      surprise: {
        uniqueCode: row.uniqueCode,
        isLocked: false,
        message: row.message,
        recipientName: row.recipientName,
        senderName: row.senderName,
        createdAt: row.createdAt,
      },
    });
  } catch (error) {
    console.error('Failed to unlock surprise:', error);
    const message =
      error instanceof Error ? error.message : 'Unable to unlock this surprise right now.';
    res.status(500).json({ error: message });
  }
});

// Public route: anyone can create their own personalized surprise link
app.post('/api/surprises', async (req, res) => {
  if (!isTrustedSameOriginMutation(req)) {
    res.status(403).json({ error: 'Request origin could not be verified.' });
    return;
  }

  const clientIp = req.ip || 'unknown';
  if (!consumeBucket(createBuckets, clientIp, CREATE_WINDOW_MS, CREATE_MAX_PER_WINDOW).allowed) {
    res.status(429).json({
      error: 'Too many links created right now. Please wait a few minutes and try again.',
    });
    return;
  }

  const rawMessage = typeof req.body?.message === 'string' ? req.body.message : '';
  if (!rawMessage.trim()) {
    res.status(400).json({ error: 'Please write a romantic message before generating a link.' });
    return;
  }

  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({
      error: `Messages must be ${MAX_MESSAGE_LENGTH.toLocaleString()} characters or fewer.`,
    });
    return;
  }

  const rawLockCode = typeof req.body?.lockCode === 'string' ? req.body.lockCode.trim() : '';
  let lockHash: string | null = null;
  let lockHint: string | null = null;

  if (rawLockCode.length > 0) {
    if (!PIN_PATTERN.test(rawLockCode)) {
      res.status(400).json({ error: 'The secret lock code must be exactly 4 digits.' });
      return;
    }
    lockHash = await hashLockCode(rawLockCode);
    lockHint = cleanOptionalText(req.body?.lockHint, MAX_HINT_LENGTH);
  }

  const recipientName = cleanOptionalText(req.body?.recipientName, MAX_NAME_LENGTH);
  const senderName = cleanOptionalText(req.body?.senderName, MAX_NAME_LENGTH);
  const preservedMessage = rawMessage.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '');

  let creatorToken = getCreatorTokenFromRequest(req);
  if (!creatorToken) {
    creatorToken = generateCreatorToken();
    setCreatorCookie(req, res, creatorToken);
  }

  try {
    const created = await createSurpriseMessage({
      creatorHash: hashCreatorToken(creatorToken),
      message: preservedMessage,
      lockHash,
      lockHint,
      recipientName,
      senderName,
    });
    res.status(201).json({ surprise: created });
  } catch (error) {
    console.error('Failed to create surprise:', error);
    const message = error instanceof Error ? error.message : 'Unable to generate link.';
    res.status(500).json({ error: message });
  }
});

// Public route: delete (deactivate) only a surprise link owned by this browser
app.delete('/api/surprises/:id', async (req, res) => {
  if (!isTrustedSameOriginMutation(req)) {
    res.status(403).json({ error: 'Request origin could not be verified.' });
    return;
  }

  const id = String(req.params.id ?? '').trim();
  if (!UUID_PATTERN.test(id)) {
    res.status(400).json({ error: 'Invalid link identifier.' });
    return;
  }

  const creatorToken = getCreatorTokenFromRequest(req);
  if (!creatorToken) {
    res.status(404).json({ error: 'This surprise link was not found in your browser.' });
    return;
  }

  try {
    const deleted = await deactivateSurpriseForCreator(id, hashCreatorToken(creatorToken));
    if (!deleted) {
      res.status(404).json({ error: 'This surprise link was already removed or not found.' });
      return;
    }
    res.json({ deleted });
  } catch (error) {
    console.error('Failed to delete surprise:', error);
    const message = error instanceof Error ? error.message : 'Unable to delete link.';
    res.status(500).json({ error: message });
  }
});

// Unknown API routes return clean JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env['PORT'] ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Bloom For You server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
