import { boolean, pgTable, serial, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  isAdmin: boolean('is_admin').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const surpriseMessages = pgTable('surprise_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  uniqueCode: text('unique_code').notNull().unique(),
  message: text('message').notNull(),
  createdByUid: text('created_by_uid').references(() => users.uid, {
    onDelete: 'set null',
  }),
  creatorHash: text('creator_hash'),
  lockHash: text('lock_hash'),
  lockHint: text('lock_hint'),
  recipientName: text('recipient_name'),
  senderName: text('sender_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export type UserRecord = typeof users.$inferSelect;
export type SurpriseMessageRecord = typeof surpriseMessages.$inferSelect;
