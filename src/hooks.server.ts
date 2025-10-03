import { SvelteKitAuth } from '@auth/sveltekit';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import CredentialsProvider from '@auth/core/providers/credentials';
import { db } from '$lib/db';
import { users, accounts, sessions, verificationTokens } from '$lib/schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';

export const { handle, signIn, signOut } = SvelteKitAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await db.select().from(users).where(eq(users.email, credentials.email as string)).limit(1);
        
        if (user.length === 0) {
          return null;
        }

        const isValidPassword = await bcrypt.compare(credentials.password as string, user[0].password || '');
        
        if (!isValidPassword) {
          return null;
        }

        return {
          id: user[0].id,
          email: user[0].email,
          name: user[0].name,
          image: user[0].image,
        };
      }
    })
  ],
  session: {
    strategy: 'database',
  },
  pages: {
    signIn: '/auth',
    signOut: '/auth',
  },
  callbacks: {
    async session({ session, user }) {
      if (session?.user && user?.id) {
        session.user.id = user.id;
      }
      return session;
    },
  },
  secret: process.env.SESSION_SECRET || 'your-auth-secret-key-change-this-in-production-make-it-long-and-random',
});
