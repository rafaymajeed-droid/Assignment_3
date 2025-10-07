<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	let newPassword = '';
	let confirmPassword = '';
	let isLoading = false;
	let message = '';
	let isSuccess = false;
	let token = '';

	onMount(async () => {
		// Get token from URL parameters
		const urlParams = new URLSearchParams($page.url.search);
		token = urlParams.get('token') || '';

		if (!token) {
			message = 'No reset token provided';
			isLoading = false;
		}
	});

	async function handlePasswordReset(event: SubmitEvent) {
		event.preventDefault();
		isLoading = true;
		message = '';

		if (newPassword !== confirmPassword) {
			message = 'Passwords do not match';
			isLoading = false;
			return;
		}

		if (newPassword.length < 6) {
			message = 'Password must be at least 6 characters long';
			isLoading = false;
			return;
		}

		try {
			const response = await fetch('/api/auth/reset-password', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ token, newPassword }),
			});

			const result = await response.json();

			if (response.ok) {
				message = result.message;
				isSuccess = true;
			} else {
				message = result.error || 'Failed to reset password';
				isSuccess = false;
			}
		} catch (error) {
			message = 'An error occurred. Please try again.';
			isSuccess = false;
		} finally {
			isLoading = false;
		}
	}

	function goToLogin() {
		goto('/auth');
	}
</script>

<svelte:head>
	<title>Set New Password - Authentication App</title>
</svelte:head>

<div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h1 class="text-center text-3xl font-extrabold text-gray-900">
			Set New Password
		</h1>
		<p class="mt-2 text-center text-sm text-gray-600">
			Enter your new password below
		</p>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
			{#if message}
				<div class="mb-4 p-4 rounded-md {isSuccess ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}">
					{message}
				</div>
			{/if}

			{#if !token}
				<div class="text-center">
					<svg class="mx-auto h-12 w-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
					</svg>
					<h2 class="text-xl font-semibold text-gray-900 mb-4">
						Invalid Reset Link
					</h2>
					<p class="text-gray-600 mb-6">
						{message}
					</p>
					<button
						on:click={goToLogin}
						class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
					>
						Go to Login
					</button>
				</div>
			{:else if isSuccess}
				<div class="text-center">
					<svg class="mx-auto h-12 w-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
					</svg>
					<h2 class="text-xl font-semibold text-gray-900 mb-4">
						Password Reset Successfully!
					</h2>
					<p class="text-gray-600 mb-6">
						{message}
					</p>
					<button
						on:click={goToLogin}
						class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
					>
						Go to Login
					</button>
				</div>
			{:else}
				<form class="space-y-6" on:submit={handlePasswordReset}>
					<div>
						<label for="newPassword" class="block text-sm font-medium text-gray-700">
							New Password
						</label>
						<div class="mt-1">
							<input
								id="newPassword"
								bind:value={newPassword}
								type="password"
								autocomplete="new-password"
								required
								class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
								placeholder="Enter your new password"
							/>
						</div>
					</div>

					<div>
						<label for="confirmPassword" class="block text-sm font-medium text-gray-700">
							Confirm New Password
						</label>
						<div class="mt-1">
							<input
								id="confirmPassword"
								bind:value={confirmPassword}
								type="password"
								autocomplete="new-password"
								required
								class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
								placeholder="Confirm your new password"
							/>
						</div>
					</div>

					<div>
						<button
							type="submit"
							disabled={isLoading}
							class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{isLoading ? 'Resetting...' : 'Reset Password'}
						</button>
					</div>
				</form>
			{/if}
		</div>
	</div>
</div>




