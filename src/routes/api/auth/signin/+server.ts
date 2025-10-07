import { redirect } from '@sveltejs/kit';
import { env } from '$lib/env';
import { nanoid } from 'nanoid';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => {
  const provider = url.searchParams.get('provider');
  
  console.log('🔵 OAuth Signin Request:', { provider, url: url.toString() });
  
  if (provider === 'google') {
    // Redirect to Google OAuth
    const redirectUri = `${url.origin}/api/auth/callback/google`;
    const state = nanoid(32) + '_' + Date.now(); // Generate unique state with timestamp
    
    const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    googleAuthUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID);
    googleAuthUrl.searchParams.set('redirect_uri', redirectUri);
    googleAuthUrl.searchParams.set('response_type', 'code');
    googleAuthUrl.searchParams.set('scope', 'openid email profile');
    googleAuthUrl.searchParams.set('state', state);
    googleAuthUrl.searchParams.set('prompt', 'select_account'); // Force account selection every time
    googleAuthUrl.searchParams.set('access_type', 'offline'); // Force fresh consent
    
    throw redirect(302, googleAuthUrl.toString());
  }
  
  if (provider === 'github') {
    // Redirect to GitHub OAuth
    const redirectUri = `${url.origin}/api/auth/callback/github`;
    const state = nanoid(32); // Generate unique state parameter
    
    const githubAuthUrl = new URL('https://github.com/login/oauth/authorize');
    githubAuthUrl.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
    githubAuthUrl.searchParams.set('redirect_uri', redirectUri);
    githubAuthUrl.searchParams.set('scope', 'user:email');
    githubAuthUrl.searchParams.set('state', state);
    
    throw redirect(302, githubAuthUrl.toString());
  }
  
  throw redirect(302, '/auth');
};
