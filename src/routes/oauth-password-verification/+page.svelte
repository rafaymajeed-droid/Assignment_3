<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import type { PageData } from './$types';
	
	export let data: PageData;
	
	let isLoading = false;
	let message = '';
	let password = '';
	let confirmPassword = '';
	
	function handleSubmit() {
		isLoading = true;
		message = '';
	}
	
	function handleError() {
		isLoading = false;
	}
	
	function handleCancel() {
		goto('/auth');
	}
</script>

<svelte:head>
	<title>Complete Your Login - {data.oauthData.isNewUser ? 'Set Password' : 'Verify Password'}</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 dark:from-slate-900 dark:via-purple-900 dark:to-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<!-- Theme Toggle -->
	<div class="absolute top-4 right-4">
		<ThemeToggle />
	</div>
	
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h2 class="mt-6 text-center text-3xl font-extrabold text-white dark:text-white">
			{data.oauthData.isNewUser ? 'Set Your Password' : 'Verify Your Password'}
		</h2>
		<p class="mt-2 text-center text-sm text-gray-300 dark:text-gray-300">
			{data.oauthData.isNewUser 
				? 'Complete your account setup by setting a password' 
				: 'Please enter your password to complete the login'}
		</p>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white/10 dark:bg-white/10 backdrop-blur-lg py-8 px-4 shadow-2xl sm:rounded-2xl sm:px-10 border border-white/20 dark:border-white/20">
			<!-- User Info -->
			<div class="mb-6 p-4 bg-blue-500/20 dark:bg-blue-500/20 backdrop-blur-sm rounded-xl border border-blue-400/30 dark:border-blue-400/30">
				<div class="flex items-center">
					{#if data.oauthData.image}
						<img 
							src={data.oauthData.image} 
							alt=""
							class="w-12 h-12 rounded-xl mr-4 shadow-lg"
							on:error={(e) => {
								const target = e.target as HTMLImageElement;
								const fallback = target.nextElementSibling as HTMLElement;
								if (target && fallback) {
									target.style.display = 'none';
									fallback.style.display = 'flex';
								}
							}}
						/>
						<div class="w-12 h-12 rounded-xl mr-4 bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold shadow-lg" style="display: none;">
							{data.oauthData.name?.charAt(0) || data.oauthData.email.charAt(0)}
						</div>
					{:else}
						<div class="w-12 h-12 rounded-xl mr-4 bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold shadow-lg">
							{data.oauthData.name?.charAt(0) || data.oauthData.email.charAt(0)}
						</div>
					{/if}
					<div>
						<p class="text-sm font-semibold text-white dark:text-white">{data.oauthData.name}</p>
						<p class="text-sm text-gray-300 dark:text-gray-300">{data.oauthData.email}</p>
						<p class="text-xs text-blue-300 dark:text-blue-300 font-medium">Signed in with {data.oauthData.provider}</p>
					</div>
				</div>
			</div>

			{#if message}
				<div class="mb-4 p-4 rounded-xl backdrop-blur-sm border {message.includes('success') ? 'bg-green-500/20 text-green-200 border-green-400/30 dark:bg-green-500/20 dark:text-green-200 dark:border-green-400/30' : 'bg-red-500/20 text-red-200 border-red-400/30 dark:bg-red-500/20 dark:text-red-200 dark:border-red-400/30'}">
					{message}
				</div>
			{/if}

			<form 
				method="POST" 
				action="?/verifyPassword"
				on:submit={() => { isLoading = true; }}
				class="space-y-6"
			>
				<div>
					<label for="password" class="block text-sm font-semibold text-white dark:text-white mb-2">
						{data.oauthData.isNewUser ? 'Set Password' : 'Password'}
					</label>
					<div class="mt-1">
						<input
							id="password"
							bind:value={password}
							name="password"
							type="password"
							required
							placeholder="Enter your password"
							class="appearance-none block w-full px-4 py-3 bg-white/10 dark:bg-white/10 border border-white/30 dark:border-white/30 rounded-xl placeholder-gray-400 dark:placeholder-gray-400 text-white dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent backdrop-blur-sm transition-all duration-200"
						/>
					</div>
				</div>

				{#if data.oauthData.isNewUser}
					<div>
						<label for="confirmPassword" class="block text-sm font-semibold text-white dark:text-white mb-2">
							Confirm Password
						</label>
						<div class="mt-1">
							<input
								id="confirmPassword"
								bind:value={confirmPassword}
								type="password"
								required
								placeholder="Confirm your password"
								class="appearance-none block w-full px-4 py-3 bg-white/10 dark:bg-white/10 border border-white/30 dark:border-white/30 rounded-xl placeholder-gray-400 dark:placeholder-gray-400 text-white dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent backdrop-blur-sm transition-all duration-200"
							/>
						</div>
					</div>
				{/if}

				<div class="flex space-x-3">
					<button
						type="submit"
						disabled={isLoading || (data.oauthData.isNewUser && password !== confirmPassword)}
						class="flex-1 flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105"
					>
						{isLoading ? 'Processing...' : (data.oauthData.isNewUser ? 'Set Password & Login' : 'Verify & Login')}
					</button>
					
					<button
						type="button"
						on:click={handleCancel}
						class="flex-1 flex justify-center py-3 px-4 border border-white/30 dark:border-white/30 rounded-xl shadow-lg text-sm font-semibold text-white dark:text-white bg-white/10 dark:bg-white/10 hover:bg-white/20 dark:hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 backdrop-blur-sm transition-all duration-200 transform hover:scale-105"
					>
						Cancel
					</button>
				</div>
			</form>

			{#if data.oauthData.isNewUser && password && confirmPassword && password !== confirmPassword}
				<div class="mt-2 text-sm text-red-300 dark:text-red-300 font-medium">
					Passwords do not match
				</div>
			{/if}

			<div class="mt-6 text-center">
				<p class="text-xs text-gray-400 dark:text-gray-400">
					{data.oauthData.isNewUser 
						? 'Setting a password allows you to login with email/password in the future'
						: 'This password is required for security verification'}
				</p>
			</div>
		</div>
	</div>
</div>
