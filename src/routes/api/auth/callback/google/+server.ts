import { json, redirect } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { env } from '$lib/env';
import { createDatabaseSession } from '$lib/session-utils';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  
  console.log('🔵 Google OAuth Callback:', { code: !!code, state: !!state, error });
  
  if (error) {
    console.error('Google OAuth error:', error);
    throw redirect(302, '/auth?error=oauth_error');
  }
  
  if (!code) {
    console.error('No authorization code received');
    throw redirect(302, '/auth?error=oauth_error');
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        code: code,
        grant_type: 'authorization_code',
        redirect_uri: `${url.origin}/api/auth/callback/google`,
      }),
    });

    const tokenData = await tokenResponse.json();
    console.log('🔵 Token Response:', { 
      hasAccessToken: !!tokenData.access_token, 
      hasError: !!tokenData.error,
      error: tokenData.error 
    });
    
    if (!tokenData.access_token) {
      console.error('❌ Failed to get access token:', tokenData);
      throw new Error('Failed to get access token');
    }

    // Get user info from Google
    const userResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    const userData = await userResponse.json();
    console.log('🔵 User Data from Google:', { 
      email: userData.email, 
      name: userData.name,
      hasEmail: !!userData.email 
    });
    
    if (!userData.email) {
      console.error('❌ Failed to get user email:', userData);
      throw new Error('Failed to get user email');
    }

    // Check if user exists
    const existingUser = await db.select().from(users).where(eq(users.email, userData.email)).limit(1);
    
    let userId;
    let isNewUser = false;
    
    if (existingUser.length === 0) {
      // Create new user
      userId = nanoid();
      await db.insert(users).values({
        id: userId,
        email: userData.email,
        name: userData.name,
        image: userData.picture,
        role: 'user',
        emailVerified: new Date(),
        password: null, // No password set yet
      });
      console.log(`✅ New Google OAuth user created: ${userData.email}`);
      isNewUser = true;
    } else {
      // Update existing user
      userId = existingUser[0].id;
      await db.update(users)
        .set({ 
          name: userData.name,
          image: userData.picture,
          emailVerified: new Date(),
          updatedAt: new Date()
        })
        .where(eq(users.id, userId));
      console.log(`✅ Existing user updated with Google OAuth: ${userData.email}`);
    }

    // Store temporary OAuth data in cookie for password verification
    const oauthData = {
      userId: userId,
      email: userData.email,
      name: userData.name,
      image: userData.picture,
      isNewUser: isNewUser,
      provider: 'google'
    };

    console.log('🔵 Storing OAuth data for password verification:', { 
      userId, 
      email: userData.email, 
      isNewUser 
    });

    // Set temporary OAuth cookie (expires in 10 minutes)
    cookies.set('oauth-temp', JSON.stringify(oauthData), {
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 10 * 60 // 10 minutes
    });

    console.log('✅ OAuth data stored, redirecting to password verification');
    
    // Redirect to password verification page
    throw redirect(302, '/oauth-password-verification');
    
  } catch (error: any) {
    // Only catch actual errors, not redirects
    if (error.status === 302) {
      // This is a redirect, re-throw it
      throw error;
    }
    
    console.error('❌ Google OAuth callback error:', error);
    console.error('❌ Error details:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack available',
      fullErrorObject: error
    });
    throw redirect(302, '/auth?error=oauth_error&message=' + encodeURIComponent(error instanceof Error ? error.message : 'Unknown OAuth error'));
  }
};