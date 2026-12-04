import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

function isConfiguredAdminEmail(email: string): boolean {
  const raw = process.env.ADMIN_EMAILS || '';
  const list = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

export async function getOrCreateUser(uid: string, email: string) {
  try {
    const cleanEmail = email.trim();
    const shouldPromoteAdmin = isConfiguredAdminEmail(cleanEmail);

    const result = await db
      .insert(users)
      .values({
        uid,
        email: cleanEmail,
        role: shouldPromoteAdmin ? 'admin' : 'user',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: cleanEmail,
          updatedAt: new Date(),
          ...(shouldPromoteAdmin ? { role: 'admin' } : {}),
        },
      })
      .returning();

    const user = result[0];

    // If no admin exists at all in the system and ADMIN_EMAILS is unset, promote the earliest created account?
    // Wait: safer to check if any admin exists ONLY if explicit ADMIN_EMAILS is unset? No — keep explicit role or ADMIN_EMAILS!
    // Return fresh record
    return user;
  } catch (error) {
    console.error('Failed to upsert user:', error);
    throw new Error('Database user synchronization failed.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Failed to query user by UID:', error);
    throw new Error('Database query failed.', { cause: error });
  }
}

export async function setUserPreferredLanguage(userId: number, lang: string) {
  await db
    .update(users)
    .set({ preferredLanguage: lang, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export async function ensureAdminCount(): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(users)
    .where(eq(users.role, 'admin'));
  return rows[0]?.count ?? 0;
}

