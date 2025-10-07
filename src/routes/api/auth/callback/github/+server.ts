import { json, redirect } from '@sveltejs/kit';
import { db } from '$lib/db';
import { users } from '$lib/schema';
import { eq } from 'drizzle-orm';
import { nanoid } from 'nanoid';
import { env } from '$lib/env';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url, cookies }) => {
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  
  console.log('🔵 GitHub OAuth Callback:', { code: !!code, state: !!state, error });
  
  if (error) {
    console.error('GitHub OAuth error:', error);
    throw redirect(302, '/auth?error=oauth_error');
  }
  
  if (!code) {
    console.error('No authorization code received');
    throw redirect(302, '/auth?error=oauth_error');
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code: code,
      }),
    });

    const tokenData = await tokenResponse.json();
    console.log('🔵 GitHub Token Response:', { 
      hasAccessToken: !!tokenData.access_token, 
      hasError: !!tokenData.error,
      error: tokenData.error 
    });
    
    if (!tokenData.access_token) {
      console.error('❌ Failed to get GitHub access token:', tokenData);
      throw new Error('Failed to get GitHub access token');
    }

    // Get user info from GitHub
    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'SvelteKit-Auth-App'
      },
    });

    const userData = await userResponse.json();
    
    // Get user email (GitHub's /user endpoint might not include primary email)
    const emailsResponse = await fetch('https://api.github.com/user/emails', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'SvelteKit-Auth-App'
      },
    });
    const emailsData = await emailsResponse.json();
    const primaryEmail = emailsData.find((e: any) => e.primary && e.verified)?.email;
    
    console.log('🔵 GitHub User Data:', { 
      login: userData.login,
      name: userData.name,
      email: primaryEmail,
      hasEmail: !!primaryEmail 
    });
    
    if (!primaryEmail) {
      console.error('❌ Failed to get primary user email from GitHub:', emailsData);
      throw new Error('Failed to get primary user email from GitHub');
    }

    // Check if user exists
    const existingUser = await db.select().from(users).where(eq(users.email, primaryEmail)).limit(1);
    
    let userId;
    let isNewUser = false;
    
    if (existingUser.length === 0) {
      // Create new user
      userId = nanoid();
      await db.insert(users).values({
        id: userId,
        email: primaryEmail,
        name: userData.name || userData.login,
        image: userData.avatar_url,
        role: 'user',
        emailVerified: new Date(),
        password: null, // No password set yet
      });
      console.log(`✅ New GitHub OAuth user created: ${primaryEmail}`);
      isNewUser = true;
    } else {
      // Update existing user
      userId = existingUser[0].id;
      await db.update(users)
        .set({ 
          name: userData.name || userData.login,
          image: userData.avatar_url,
          emailVerified: new Date(),
          updatedAt: new Date()
        })
        .where(eq(users.id, userId));
      console.log(`✅ Existing user updated with GitHub OAuth: ${primaryEmail}`);
    }

    // Store temporary OAuth data in cookie for password verification
    const oauthData = {
      userId: userId,
      email: primaryEmail,
      name: userData.name || userData.login,
      image: userData.avatar_url,
      isNewUser: isNewUser,
      provider: 'github'
    };

    console.log('🔵 Storing GitHub OAuth data for password verification:', { 
      userId, 
      email: primaryEmail, 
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

    console.log('✅ GitHub OAuth data stored, redirecting to password verification');
    
    // Redirect to password verification page
    throw redirect(302, '/oauth-password-verification');
    
  } catch (error: any) {
    // Only catch actual errors, not redirects
    if (error.status === 302) {
      // This is a redirect, re-throw it
      throw error;
    }
    
    console.error('❌ GitHub OAuth callback error:', error);
    console.error('❌ Error details:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : 'No stack available',
      fullErrorObject: error
    });
    throw redirect(302, '/auth?error=oauth_error&message=' + encodeURIComponent(error instanceof Error ? error.message : 'Unknown OAuth error'));
  }
};
