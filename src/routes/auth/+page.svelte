<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	let isLogin = true;
	let isLoading = false;
	let message = '';
	let email = '';
	let password = '';
	let name = '';
	let isLoggedIn = false;

	// Debug: Log when inputs change
	$: if (email) console.log('Email changed:', email);
	$: if (password) console.log('Password changed:', password);

	// Check for verification success message from URL parameters
	$: if ($page.url.searchParams.get('verified') === 'true') {
		try {
			const successMessage = $page.url.searchParams.get('message') || 'Email verified successfully!';
			message = successMessage;
			isLogin = true; // Switch to login form
		} catch (error) {
			console.error('Error handling verification message:', error);
			message = 'Email verified successfully!';
			isLogin = true;
		}
	}

	// Check for OAuth error message from URL parameters
	$: if ($page.url.searchParams.get('error') === 'oauth_error') {
		const errorMessage = $page.url.searchParams.get('message') || 'OAuth login failed. Please try again.';
		message = errorMessage;
		isLoggedIn = false; // Make sure OAuth buttons are visible
	}


	// Manual cookie clearing function for debugging
	function clearAllCookies() {
		// Clear all cookies manually
		document.cookie.split(";").forEach(function(c) { 
			document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
		});
		window.location.reload();
	}

	async function logout() {
		try {
			const response = await fetch('/api/auth/logout', {
				method: 'POST',
			});
			
			if (response.ok) {
				// Clear all state immediately
				isLoggedIn = false;
				message = 'Logged out successfully. You can now sign in with Google or another account.';
				
				// Invalidate all data to refresh session state
				await invalidateAll();
				
				// Clear the message after a short delay
				setTimeout(() => {
					message = '';
				}, 3000);
			}
		} catch (error) {
			message = 'Error logging out. Please try again.';
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		isLoading = true;
		message = '';
		
		try {
			if (isLogin) {
				// Login via our custom API route
				const response = await fetch('/api/auth/login', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({ email, password }),
				});
				
				const result = await response.json();
				
				if (response.ok) {
					message = 'Login successful! Redirecting...';
					await invalidateAll();
					// Use SvelteKit's goto for better navigation
					goto('/dashboard');
				} else {
					message = result.error || 'Invalid email or password';
					
					// Check if user needs email verification
					if (result.needsVerification) {
						message = 'Please verify your email address before logging in.';
						// Redirect to OTP verification page
						setTimeout(() => {
							goto(`/verify-otp?email=${encodeURIComponent(email)}`);
						}, 2000);
					}
				}
			} else {
				// Register new user
				const response = await fetch('/api/auth/register', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
					},
					body: JSON.stringify({ email, password, name }),
				});
				
				const result = await response.json();
				
				if (response.ok) {
					// Show preview URL if available
					if (result.previewUrl) {
						console.log('📧 Email preview available at:', result.previewUrl);
						message = `Registration successful! Check your email or view it at: ${result.previewUrl}`;
						setTimeout(() => {
							goto(`/verify-otp?email=${encodeURIComponent(email)}&preview=${encodeURIComponent(result.previewUrl)}`);
						}, 3000);
					} else {
						// Redirect to OTP verification page with email parameter
						goto(`/verify-otp?email=${encodeURIComponent(email)}`);
					}
				} else {
					message = result.error || 'Registration failed';
				}
			}
		} catch (error) {
			message = 'An error occurred. Please try again.';
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Authentication - {isLogin ? 'Login' : 'Register'}</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<!-- Theme Toggle -->
	<div class="absolute top-4 right-4">
		<ThemeToggle />
	</div>
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<!-- Logo and Header -->
		<div class="text-center">
			<div class="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
				<svg class="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
				</svg>
			</div>
			<h2 class="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
				{isLogin ? 'Welcome Back' : 'Get Started'}
			</h2>
			<p class="text-gray-600 dark:text-gray-400 mb-6">
				{isLogin ? 'Sign in to your account' : 'Create your account'}
			</p>
			<p class="text-sm text-gray-500 dark:text-gray-400">
				{isLogin ? "Don't have an account?" : 'Already have an account?'}
				<button
					type="button"
					class="font-medium text-blue-600 hover:text-blue-500 ml-1 transition-colors"
					on:click={() => { isLogin = !isLogin; message = ''; }}
				>
					{isLogin ? 'Sign up' : 'Sign in'}
				</button>
			</p>
		</div>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md py-8 px-6 shadow-2xl rounded-3xl border border-white/20 dark:border-gray-700/50">
			{#if message}
				<div class="mb-6 p-4 rounded-2xl {message.includes('successful') || message.includes('already logged in') ? 'bg-green-50/90 dark:bg-green-900/20 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-800' : 'bg-red-50/90 dark:bg-red-900/20 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800'} backdrop-blur-sm">
					<div class="flex items-center">
						{#if message.includes('successful') || message.includes('already logged in')}
							<svg class="w-5 h-5 mr-3 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
							</svg>
						{:else}
							<svg class="w-5 h-5 mr-3 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
							</svg>
						{/if}
						<span class="font-medium">{message}</span>
					</div>
					{#if isLoggedIn}
						<div class="mt-3 flex space-x-2">
							<button
								type="button"
								on:click={logout}
								class="text-sm bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-2 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
							>
								Logout
							</button>
							<button
								type="button"
								on:click={clearAllCookies}
								class="text-sm bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-4 py-2 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
							>
								Clear Cookies
							</button>
						</div>
					{/if}
				</div>
			{/if}

			<form class="space-y-6" on:submit={handleSubmit}>
				{#if !isLogin}
					<div>
						<label for="name" class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
							Full Name
						</label>
						<input
							id="name"
							bind:value={name}
							type="text"
							autocomplete="name"
							placeholder="Enter your full name"
							class="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 placeholder-gray-400 dark:placeholder-gray-500"
						/>
					</div>
				{/if}

				<div>
					<label for="email" class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
						Email Address
					</label>
					<input
						id="email"
						bind:value={email}
						type="email"
						autocomplete="email"
						required
						placeholder="Enter your email"
						class="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 placeholder-gray-400 dark:placeholder-gray-500"
					/>
				</div>

				<div>
					<label for="password" class="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
						Password
					</label>
					<input
						id="password"
						bind:value={password}
						type="password"
						autocomplete={isLogin ? 'current-password' : 'new-password'}
						required
						placeholder="Enter your password"
						class="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 placeholder-gray-400 dark:placeholder-gray-500"
					/>
				</div>

				<div>
					<button
						type="submit"
						disabled={isLoading}
						class="group w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
					>
						{#if isLoading}
							<svg class="w-5 h-5 mr-2 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
							</svg>
							Processing...
						{:else}
							<svg class="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								{#if isLogin}
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path>
								{:else}
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path>
								{/if}
							</svg>
							{isLogin ? 'Sign In' : 'Create Account'}
						{/if}
					</button>
				</div>

				{#if isLogin}
					<div class="text-center">
						<a
							href="/forgot-password"
							class="text-sm text-blue-600 hover:text-blue-500 font-medium transition-colors"
						>
							Forgot your password?
						</a>
					</div>
				{/if}
			</form>

			<!-- OAuth Login Section -->
			{#if !isLoggedIn}
				<div class="mt-8">
					<div class="relative">
						<div class="absolute inset-0 flex items-center">
							<div class="w-full border-t border-gray-200 dark:border-gray-600"></div>
						</div>
						<div class="relative flex justify-center text-sm">
							<span class="px-4 bg-white/80 dark:bg-gray-800/80 text-gray-500 dark:text-gray-400 font-medium">Or continue with</span>
						</div>
					</div>

					<div class="mt-6 grid grid-cols-2 gap-4">
						<!-- Google OAuth -->
						<a
							href="/api/auth/signin?provider=google"
							class="group w-full inline-flex justify-center items-center py-3 px-4 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-0.5"
						>
							<svg class="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
								<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
								<path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
								<path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
								<path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
							</svg>
							<span class="ml-2">Google</span>
						</a>

						<!-- GitHub OAuth -->
						<a
							href="/api/auth/signin?provider=github"
							class="group w-full inline-flex justify-center items-center py-3 px-4 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-0.5"
						>
							<svg class="w-5 h-5 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 24 24">
								<path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
							</svg>
							<span class="ml-2">GitHub</span>
						</a>
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>
