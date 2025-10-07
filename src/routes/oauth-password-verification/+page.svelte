<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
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

<div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h2 class="mt-6 text-center text-3xl font-extrabold text-gray-900">
			{data.oauthData.isNewUser ? 'Set Your Password' : 'Verify Your Password'}
		</h2>
		<p class="mt-2 text-center text-sm text-gray-600">
			{data.oauthData.isNewUser 
				? 'Complete your account setup by setting a password' 
				: 'Please enter your password to complete the login'}
		</p>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
			<!-- User Info -->
			<div class="mb-6 p-4 bg-blue-50 rounded-md">
				<div class="flex items-center">
					{#if data.oauthData.image}
						<img 
							src={data.oauthData.image} 
							alt={data.oauthData.name}
							class="w-10 h-10 rounded-full mr-3"
						/>
					{:else}
						<div class="w-10 h-10 bg-gray-300 rounded-full mr-3 flex items-center justify-center">
							<span class="text-gray-600 font-medium">
								{data.oauthData.name?.charAt(0) || data.oauthData.email.charAt(0)}
							</span>
						</div>
					{/if}
					<div>
						<p class="text-sm font-medium text-gray-900">{data.oauthData.name}</p>
						<p class="text-sm text-gray-600">{data.oauthData.email}</p>
						<p class="text-xs text-blue-600">Signed in with {data.oauthData.provider}</p>
					</div>
				</div>
			</div>

			{#if message}
				<div class="mb-4 p-4 rounded-md {message.includes('success') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}">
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
					<label for="password" class="block text-sm font-medium text-gray-700">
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
							class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
						/>
					</div>
				</div>

				{#if data.oauthData.isNewUser}
					<div>
						<label for="confirmPassword" class="block text-sm font-medium text-gray-700">
							Confirm Password
						</label>
						<div class="mt-1">
							<input
								id="confirmPassword"
								bind:value={confirmPassword}
								type="password"
								required
								placeholder="Confirm your password"
								class="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
							/>
						</div>
					</div>
				{/if}

				<div class="flex space-x-3">
					<button
						type="submit"
						disabled={isLoading || (data.oauthData.isNewUser && password !== confirmPassword)}
						class="flex-1 flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{isLoading ? 'Processing...' : (data.oauthData.isNewUser ? 'Set Password & Login' : 'Verify & Login')}
					</button>
					
					<button
						type="button"
						on:click={handleCancel}
						class="flex-1 flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
					>
						Cancel
					</button>
				</div>
			</form>

			{#if data.oauthData.isNewUser && password && confirmPassword && password !== confirmPassword}
				<div class="mt-2 text-sm text-red-600">
					Passwords do not match
				</div>
			{/if}

			<div class="mt-6 text-center">
				<p class="text-xs text-gray-500">
					{data.oauthData.isNewUser 
						? 'Setting a password allows you to login with email/password in the future'
						: 'This password is required for security verification'}
				</p>
			</div>
		</div>
	</div>
</div>
