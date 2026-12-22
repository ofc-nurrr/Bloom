import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { surpriseMessages } from './schema.ts';

const scryptAsync = promisify(crypto.scrypt);

const CODE_ALPHABET = 'abcdefghijkmnopqrstuvwxyz23456789';
const CODE_LENGTH = 9;

function generateUniqueCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

export function hashCreatorToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateCreatorToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

export async function hashLockCode(pin: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(pin, salt, 32)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyLockCode(pin: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = (await scryptAsync(pin, salt, keyBuf.length)) as Buffer;
    return keyBuf.length === derivedBuf.length && crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

export interface CreateSurpriseInput {
  creatorHash: string;
  message: string;
  lockHash: string | null;
  lockHint: string | null;
  recipientName: string | null;
  senderName: string | null;
}

export async function createSurpriseMessage(input: CreateSurpriseInput) {
  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const uniqueCode = generateUniqueCode();
    try {
      const [created] = await db
        .insert(surpriseMessages)
        .values({
          uniqueCode,
          message: input.message,
          creatorHash: input.creatorHash,
          lockHash: input.lockHash,
          lockHint: input.lockHint,
          recipientName: input.recipientName,
          senderName: input.senderName,
          isActive: true,
        })
        .returning({
          id: surpriseMessages.id,
          uniqueCode: surpriseMessages.uniqueCode,
          message: surpriseMessages.message,
          createdAt: surpriseMessages.createdAt,
          isActive: surpriseMessages.isActive,
          lockHash: surpriseMessages.lockHash,
          lockHint: surpriseMessages.lockHint,
          recipientName: surpriseMessages.recipientName,
          senderName: surpriseMessages.senderName,
        });
      return {
        id: created.id,
        uniqueCode: created.uniqueCode,
        message: created.message,
        createdAt: created.createdAt,
        isActive: created.isActive,
        isLocked: Boolean(created.lockHash),
        lockHint: created.lockHint,
        recipientName: created.recipientName,
        senderName: created.senderName,
      };
    } catch (error: unknown) {
      const pgCode =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as { code?: unknown }).code === 'string'
          ? (error as { code: string }).code
          : '';
      if (pgCode === '23505' && attempt < maxAttempts - 1) {
        continue;
      }
      console.error('Database insert for surprise message failed:', error);
      throw new Error('Could not save your surprise right now. Please try again later.', {
        cause: error,
      });
    }
  }
  throw new Error('Could not generate a unique surprise link. Please try again.');
}

export async function listActiveSurprisesForCreator(creatorHash: string) {
  try {
    const rows = await db
      .select({
        id: surpriseMessages.id,
        uniqueCode: surpriseMessages.uniqueCode,
        message: surpriseMessages.message,
        createdAt: surpriseMessages.createdAt,
        isActive: surpriseMessages.isActive,
        lockHash: surpriseMessages.lockHash,
        lockHint: surpriseMessages.lockHint,
        recipientName: surpriseMessages.recipientName,
        senderName: surpriseMessages.senderName,
      })
      .from(surpriseMessages)
      .where(
        and(
          eq(surpriseMessages.creatorHash, creatorHash),
          eq(surpriseMessages.isActive, true),
        ),
      )
      .orderBy(desc(surpriseMessages.createdAt));

    return rows.map((row) => ({
      id: row.id,
      uniqueCode: row.uniqueCode,
      message: row.message,
      createdAt: row.createdAt,
      isActive: row.isActive,
      isLocked: Boolean(row.lockHash),
      lockHint: row.lockHint,
      recipientName: row.recipientName,
      senderName: row.senderName,
    }));
  } catch (error) {
    console.error('Database query for creator surprises failed:', error);
    throw new Error('Unable to load your links right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function deactivateSurpriseForCreator(id: string, creatorHash: string) {
  try {
    const [updated] = await db
      .update(surpriseMessages)
      .set({ isActive: false })
      .where(
        and(
          eq(surpriseMessages.id, id),
          eq(surpriseMessages.creatorHash, creatorHash),
          eq(surpriseMessages.isActive, true),
        ),
      )
      .returning({
        id: surpriseMessages.id,
        uniqueCode: surpriseMessages.uniqueCode,
      });
    return updated ?? null;
  } catch (error) {
    console.error('Database deactivation for surprise failed:', error);
    throw new Error('Unable to delete this surprise link right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function getPublicSurpriseByCode(uniqueCode: string) {
  try {
    const [row] = await db
      .select({
        uniqueCode: surpriseMessages.uniqueCode,
        message: surpriseMessages.message,
        lockHash: surpriseMessages.lockHash,
        lockHint: surpriseMessages.lockHint,
        recipientName: surpriseMessages.recipientName,
        senderName: surpriseMessages.senderName,
        createdAt: surpriseMessages.createdAt,
      })
      .from(surpriseMessages)
      .where(and(eq(surpriseMessages.uniqueCode, uniqueCode), eq(surpriseMessages.isActive, true)))
      .limit(1);

    if (!row) return null;

    if (row.lockHash) {
      return {
        uniqueCode: row.uniqueCode,
        isLocked: true,
        lockHint: row.lockHint,
        recipientName: row.recipientName,
        createdAt: row.createdAt,
      };
    }

    return {
      uniqueCode: row.uniqueCode,
      isLocked: false,
      message: row.message,
      recipientName: row.recipientName,
      senderName: row.senderName,
      createdAt: row.createdAt,
    };
  } catch (error) {
    console.error('Database lookup for public surprise failed:', error);
    throw new Error('Unable to open this surprise right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function getSurpriseForUnlock(uniqueCode: string) {
  try {
    const [row] = await db
      .select({
        uniqueCode: surpriseMessages.uniqueCode,
        message: surpriseMessages.message,
        lockHash: surpriseMessages.lockHash,
        recipientName: surpriseMessages.recipientName,
        senderName: surpriseMessages.senderName,
        createdAt: surpriseMessages.createdAt,
      })
      .from(surpriseMessages)
      .where(and(eq(surpriseMessages.uniqueCode, uniqueCode), eq(surpriseMessages.isActive, true)))
      .limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database lookup for unlock failed:', error);
    throw new Error('Unable to check the secret code right now. Please try again later.', {
      cause: error,
    });
  }
}
