import { SvelteKitAuth } from '@auth/sveltekit';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import CredentialsProvider from '@auth/core/providers/credentials';
import GoogleProvider from '@auth/core/providers/google';
import GitHubProvider from '@auth/core/providers/github';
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
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID || '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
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
    async signIn({ user, account, profile }) {
      // For OAuth providers, automatically verify email and set default role
      if (account?.provider === 'google' || account?.provider === 'github') {
        try {
          // Check if user already exists
          const existingUser = await db.select().from(users).where(eq(users.email, user.email!)).limit(1);
          
          if (existingUser.length === 0) {
            // Create new user with verified email and default role
            await db.insert(users).values({
              id: user.id!,
              email: user.email!,
              name: user.name,
              image: user.image,
              role: 'user', // Default role for OAuth users
              emailVerified: new Date(), // OAuth emails are pre-verified
              password: null, // No password for OAuth users
            });
            console.log(`✅ New OAuth user created: ${user.email} via ${account.provider}`);
          } else {
            // Update existing user with OAuth info if needed
            await db.update(users)
              .set({ 
                name: user.name,
                image: user.image,
                emailVerified: new Date(), // Mark as verified
                updatedAt: new Date()
              })
              .where(eq(users.id, user.id!));
            console.log(`✅ Existing user updated with OAuth: ${user.email} via ${account.provider}`);
          }
        } catch (error) {
          console.error('OAuth sign-in error:', error);
          return false;
        }
      }
      return true;
    },
  },
  secret: process.env.SESSION_SECRET || 'your-auth-secret-key-change-this-in-production-make-it-long-and-random',
});
