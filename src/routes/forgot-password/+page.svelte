<script lang="ts">
	import { goto } from '$app/navigation';

	let email = '';
	let isLoading = false;
	let message = '';
	let isSuccess = false;

	async function handlePasswordReset(event: SubmitEvent) {
		event.preventDefault();
		isLoading = true;
		message = '';

		try {
			const response = await fetch('/api/auth/request-password-reset', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ email }),
			});

			const result = await response.json();

			if (response.ok) {
				message = result.message;
				isSuccess = true;
			} else {
				message = result.error || 'Failed to send reset email';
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
	<title>Reset Password - Authentication App</title>
</svelte:head>

<div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h1 class="text-center text-3xl font-extrabold text-gray-900">
			Reset Password
		</h1>
		<p class="mt-2 text-center text-sm text-gray-600">
			Enter your email address to receive a password reset link
		</p>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
			{#if message}
				<div class="mb-4 p-4 rounded-md {isSuccess ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}">
					{message}
				</div>
			{/if}

			{#if !isSuccess}
				<form class="space-y-6" on:submit={handlePasswordReset}>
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
								class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
								placeholder="Enter your email address"
							/>
						</div>
					</div>

					<div>
						<button
							type="submit"
							disabled={isLoading}
							class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
						>
							{isLoading ? 'Sending...' : 'Send Reset Link'}
						</button>
					</div>
				</form>
			{/if}

			<div class="mt-6">
				<div class="relative">
					<div class="absolute inset-0 flex items-center">
						<div class="w-full border-t border-gray-300"></div>
					</div>
					<div class="relative flex justify-center text-sm">
						<span class="px-2 bg-white text-gray-500">Remember your password?</span>
					</div>
				</div>

				<div class="mt-6">
					<button
						on:click={goToLogin}
						class="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
					>
						Back to Login
					</button>
				</div>
			</div>
		</div>
	</div>
</div>
