<script lang="ts">
	import { page } from '$app/stores';
</script>

<svelte:head>
	<title>Home - Authentication App</title>
</svelte:head>

<div class="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<h1 class="text-center text-3xl font-extrabold text-gray-900">
			Authentication App
		</h1>
		<p class="mt-2 text-center text-sm text-gray-600">
			Welcome to the authentication application
		</p>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
			{#if $page.data.session}
				<div class="text-center">
					<h2 class="text-xl font-semibold text-gray-900 mb-4">
						Welcome back, {$page.data.session.user?.name || $page.data.session.user?.email || 'User'}!
					</h2>
					<p class="text-gray-600 mb-6">
						You are successfully logged in and can access all features.
					</p>
					<div class="space-y-3">
						<a
							href="/dashboard"
							class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							Go to Dashboard
						</a>
						<a
							href="/profile"
							class="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							Manage Profile
						</a>
					</div>
				</div>
			{:else}
				<div class="text-center">
					<h2 class="text-xl font-semibold text-gray-900 mb-4">
						Get Started
					</h2>
					<p class="text-gray-600 mb-6">
						Please sign in or create an account to continue
					</p>
					<div class="space-y-3">
						<a
							href="/auth"
							class="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
						>
							Sign In / Register
						</a>
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>


