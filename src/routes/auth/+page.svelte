<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	let isLogin = true;
	let isLoading = false;
	let message = '';
	let email = '';
	let password = '';
	let name = '';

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

	// Redirect if already logged in (client-side only)
	onMount(() => {
		if ($page.data.session) {
			goto('/dashboard');
		}
	});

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

<div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h2 class="mt-6 text-center text-3xl font-extrabold text-gray-900">
			{isLogin ? 'Sign in to your account' : 'Create your account'}
		</h2>
		<p class="mt-2 text-center text-sm text-gray-600">
			{isLogin ? "Don't have an account?" : 'Already have an account?'}
			<button
				type="button"
				class="font-medium text-indigo-600 hover:text-indigo-500 ml-1"
				on:click={() => { isLogin = !isLogin; message = ''; }}
			>
				{isLogin ? 'Sign up' : 'Sign in'}
			</button>
		</p>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
			{#if message}
				<div class="mb-4 p-4 rounded-md {message.includes('successful') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}">
					{message}
				</div>
			{/if}

			<form class="space-y-6" on:submit={handleSubmit}>
				{#if !isLogin}
					<div>
						<label for="name" class="block text-sm font-medium text-gray-700">
							Full Name
						</label>
						<div class="mt-1">
							<input
								id="name"
								bind:value={name}
								type="text"
								autocomplete="name"
								placeholder="Enter your full name"
								class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
							/>
						</div>
					</div>
				{/if}

				<div>
					<label for="email" class="block text-sm font-medium text-gray-700">
						Email address
					</label>
					<div class="mt-1">
						<input
							id="email"
							bind:value={email}
							type="email"
							autocomplete="email"
							required
							placeholder="Enter your email"
							on:input={() => console.log('Email input event')}
							on:focus={() => console.log('Email focused')}
							class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
						/>
					</div>
				</div>

				<div>
					<label for="password" class="block text-sm font-medium text-gray-700">
						Password
					</label>
					<div class="mt-1">
						<input
							id="password"
							bind:value={password}
							type="password"
							autocomplete={isLogin ? 'current-password' : 'new-password'}
							required
							placeholder="Enter your password"
							on:input={() => console.log('Password input event')}
							on:focus={() => console.log('Password focused')}
							class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
						/>
					</div>
				</div>

				<div>
					<button
						type="submit"
						disabled={isLoading}
						class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{isLoading ? 'Processing...' : (isLogin ? 'Sign in' : 'Sign up')}
					</button>
				</div>

				{#if isLogin}
					<div class="text-center">
						<a
							href="/forgot-password"
							class="text-sm text-indigo-600 hover:text-indigo-500"
						>
							Forgot your password?
						</a>
					</div>
				{/if}
			</form>
		</div>
	</div>
</div>
