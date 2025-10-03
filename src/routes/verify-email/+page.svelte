<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';

	export let data; // Data from +page.server.ts

	let message = data.message || 'Processing email verification...';
	let isSuccess = data.success;
	let user = data.user || null;

	// Redirect to login page after a short delay if successful
	$: if (isSuccess && typeof window !== 'undefined') {
		setTimeout(() => {
			console.log('🔄 Starting redirect to login page...');
			try {
				// Use a simpler redirect without complex URL encoding
				goto('/auth?verified=true&message=Email verified successfully');
				console.log('✅ Redirect initiated successfully');
			} catch (error) {
				console.error('❌ Error during redirect:', error);
				// Fallback: try a simple redirect
				if (typeof window !== 'undefined') {
					window.location.href = '/auth?verified=true';
				}
			}
		}, 3000);
	}

	function manualRedirect() {
		console.log('🔄 Manual redirect to login page...');
		try {
			goto('/auth?verified=true&message=Email verified successfully');
		} catch (error) {
			console.error('❌ Error during manual redirect:', error);
			if (typeof window !== 'undefined') {
				window.location.href = '/auth?verified=true';
			}
		}
	}

	onMount(() => {
		console.log('Verification page loaded with data:', data);
	});

	function goToLogin() {
		try {
			goto('/auth');
		} catch (error) {
			console.error('❌ Error during login redirect:', error);
			if (typeof window !== 'undefined') {
				window.location.href = '/auth';
			}
		}
	}
</script>

<svelte:head>
	<title>Email Verification - Authentication App</title>
</svelte:head>

<div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h1 class="text-center text-3xl font-extrabold text-gray-900">
			Email Verification
		</h1>
		<p class="mt-2 text-center text-sm text-gray-600">
			Verifying your email address
		</p>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
			{#if isSuccess}
				<div class="text-center">
					<div class="mb-4">
						<svg class="mx-auto h-12 w-12 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
						</svg>
					</div>
					<h2 class="text-xl font-semibold text-gray-900 mb-4">
						Email Verified Successfully!
					</h2>
					<p class="text-gray-600 mb-4">
						{message}
					</p>
					{#if user}
						<div class="mb-4 p-3 bg-green-50 rounded-md">
							<p class="text-sm text-green-800">
								<strong>Email:</strong> {user.email}
							</p>
							{#if user.name}
								<p class="text-sm text-green-800">
									<strong>Name:</strong> {user.name}
								</p>
							{/if}
						</div>
					{/if}
					<div class="mb-6">
						<p class="text-sm text-gray-600">Redirecting to login page in 3 seconds...</p>
						<div class="mt-2">
							<div class="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600 mx-auto"></div>
						</div>
						<p class="text-xs text-gray-500 mt-2">If automatic redirect fails, click the button below</p>
					</div>
					<div class="space-y-3">
						<button
							on:click={manualRedirect}
							class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
						>
							Go to Login Now
						</button>
						<button
							on:click={goToLogin}
							class="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							Simple Login Redirect
						</button>
					</div>
				</div>
			{:else}
				<div class="text-center">
					<div class="mb-4">
						<svg class="mx-auto h-12 w-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
						</svg>
					</div>
					<h2 class="text-xl font-semibold text-gray-900 mb-4">
						Verification Failed
					</h2>
					<p class="text-gray-600 mb-6">
						{message}
					</p>
					<div class="space-y-3">
						<button
							on:click={goToLogin}
							class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							Go to Login
						</button>
						<a
							href="/auth"
							class="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							Try Again
						</a>
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>
