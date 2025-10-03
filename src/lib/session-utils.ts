import { db } from './db';
import { sessions, users } from './schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';

/**
 * Create a secure database session
 */
export async function createDatabaseSession(userId: string): Promise<string> {
  const sessionId = nanoid(32);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

  await db.insert(sessions).values({
    sessionToken: sessionId,
    userId,
    expires: expiresAt
  });

  return sessionId;
}

/**
 * Get session from database with user data
 */
export async function getSession(sessionId: string): Promise<{
  session: any;
  user: any;
} | null> {
  try {
    const sessionData = await db.select({
      session: sessions,
      user: users
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.sessionToken, sessionId))
    .limit(1);

    if (sessionData.length === 0) {
      return null;
    }

    const data = sessionData[0];
    
    // Check if session is expired
    if (new Date() > data.session.expires) {
      await db.delete(sessions).where(eq(sessions.sessionToken, sessionId));
      return null;
    }

    return {
      session: data.session,
      user: data.user
    };
  } catch (error) {
    console.error('Failed to get session:', error);
    return null;
  }
}

/**
 * Revoke a session (logout)
 */
export async function revokeSession(sessionId: string): Promise<boolean> {
  try {
    await db.delete(sessions).where(eq(sessions.sessionToken, sessionId));
    return true;
  } catch (error) {
    console.error('Failed to revoke session:', error);
    return false;
  }
}

/**
 * Clean up expired sessions
 */
export async function cleanupExpiredSessions(): Promise<number> {
  try {
    const now = new Date();
    const result = await db.delete(sessions)
      .where(eq(sessions.expires, now));
    return result.rowCount || 0;
  } catch (error) {
    console.error('Failed to cleanup expired sessions:', error);
    return 0;
  }
}

/**
 * Extend session expiration
 */
export async function extendSession(sessionId: string, days: number = 7): Promise<boolean> {
  try {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + days);
    
    const result = await db.update(sessions)
      .set({ expires: expiresAt })
      .where(eq(sessions.sessionToken, sessionId));
    
    return (result.rowCount || 0) > 0;
  } catch (error) {
    console.error('Failed to extend session:', error);
    return false;
  }
}
