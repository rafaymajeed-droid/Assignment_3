<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';

	let otp = '';
	let loading = false;
	let error = '';
	let success = '';
	let email = '';
	let previewUrl = '';

	// Get email and preview URL from URL params if available
	onMount(() => {
		email = $page.url.searchParams.get('email') || '';
		previewUrl = $page.url.searchParams.get('preview') || '';
	});

	async function verifyOTP() {
		if (!otp || otp.length !== 6) {
			error = 'Please enter a valid 6-digit code';
			return;
		}

		loading = true;
		error = '';
		success = '';

		try {
			const response = await fetch('/api/auth/verify-otp', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ otp: otp.trim() })
			});

			const result = await response.json();

			if (response.ok) {
				success = result.message;
				// Redirect to dashboard after successful verification (user is auto-logged in)
				setTimeout(() => {
					goto('/dashboard');
				}, 2000);
			} else {
				error = result.error || 'Verification failed';
			}
		} catch (err) {
			error = 'Network error. Please try again.';
		} finally {
			loading = false;
		}
	}

	function handleInput(event: Event) {
		const target = event.target as HTMLInputElement;
		// Only allow numbers and limit to 6 digits
		target.value = target.value.replace(/\D/g, '').slice(0, 6);
		otp = target.value;
	}

	function handleKeyPress(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			verifyOTP();
		}
	}

	async function resendOTP() {
		if (!email) {
			error = 'Email address not found. Please register again.';
			return;
		}

		loading = true;
		error = '';

		try {
			const response = await fetch('/api/auth/resend-otp', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({ email })
			});

			const result = await response.json();

			if (response.ok) {
				success = 'New verification code sent to your email!';
			} else {
				error = result.error || 'Failed to resend code';
			}
		} catch (err) {
			error = 'Network error. Please try again.';
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Verify Your Email - Auth App</title>
</svelte:head>

<div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h2 class="mt-6 text-center text-3xl font-extrabold text-gray-900">
			Verify Your Email
		</h2>
		<p class="mt-2 text-center text-sm text-gray-600">
			We've sent a 6-digit verification code to
			{#if email}
				<span class="font-medium text-indigo-600">{email}</span>
			{:else}
				your email address
			{/if}
		</p>
		<div class="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
			<div class="flex">
				<div class="flex-shrink-0">
					<svg class="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
						<path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
					</svg>
				</div>
				<div class="ml-3">
					<h3 class="text-sm font-medium text-blue-800">
						Email Sent Successfully!
					</h3>
					<div class="mt-2 text-sm text-blue-700">
						{#if previewUrl}
							<p>✅ A real email has been sent! You can view it here:</p>
							<a href={previewUrl} target="_blank" rel="noopener noreferrer" 
							   class="inline-flex items-center mt-2 px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors">
								📧 View Email
								<svg class="ml-1 h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
								</svg>
							</a>
						{:else}
							<p>If you don't receive the email, check the terminal/console where the server is running. The OTP code will be displayed there for development purposes.</p>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
			<form on:submit|preventDefault={verifyOTP} class="space-y-6">
				<div>
					<label for="otp" class="block text-sm font-medium text-gray-700">
						Verification Code
					</label>
					<div class="mt-1">
						<input
							id="otp"
							name="otp"
							type="text"
							inputmode="numeric"
							pattern="[0-9]*"
							maxlength="6"
							placeholder="000000"
							bind:value={otp}
							on:input={handleInput}
							on:keypress={handleKeyPress}
							class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm text-center text-2xl font-mono tracking-widest"
							disabled={loading}
							required
						/>
					</div>
					<p class="mt-2 text-xs text-gray-500">
						Enter the 6-digit code sent to your email
					</p>
				</div>

				{#if error}
					<div class="rounded-md bg-red-50 p-4">
						<div class="flex">
							<div class="flex-shrink-0">
								<svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
									<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
								</svg>
							</div>
							<div class="ml-3">
								<h3 class="text-sm font-medium text-red-800">
									{error}
								</h3>
							</div>
						</div>
					</div>
				{/if}

				{#if success}
					<div class="rounded-md bg-green-50 p-4">
						<div class="flex">
							<div class="flex-shrink-0">
								<svg class="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
									<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
								</svg>
							</div>
							<div class="ml-3">
								<h3 class="text-sm font-medium text-green-800">
									{success}
								</h3>
							</div>
						</div>
					</div>
				{/if}

				<div>
					<button
						type="submit"
						disabled={loading || otp.length !== 6}
						class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-300 disabled:cursor-not-allowed"
					>
						{#if loading}
							<svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
								<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
								<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
							</svg>
							Verifying...
						{:else}
							Verify Email
						{/if}
					</button>
				</div>

				<div class="text-center">
					<p class="text-sm text-gray-600">
						Didn't receive the code?
						<button
							type="button"
							on:click={resendOTP}
							disabled={loading}
							class="font-medium text-indigo-600 hover:text-indigo-500 disabled:text-gray-400"
						>
							Resend Code
						</button>
					</p>
				</div>

				<div class="text-center">
					<a
						href="/auth"
						class="text-sm text-gray-600 hover:text-gray-900"
					>
						← Back to Sign In
					</a>
				</div>
			</form>
		</div>
	</div>
</div>
