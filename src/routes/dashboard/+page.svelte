<script lang="ts">
	import { page } from '$app/stores';
	import { invalidateAll, goto } from '$app/navigation';

	async function handleSignOut() {
		// Clear the session cookie
		const response = await fetch('/api/auth/logout', {
			method: 'POST',
		});
		
		if (response.ok) {
			await invalidateAll();
			goto('/auth');
		}
	}
</script>

<svelte:head>
	<title>Dashboard - Authentication App</title>
</svelte:head>

<div class="min-h-screen bg-gray-50">
	<!-- Navigation -->
	<nav class="bg-white shadow">
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div class="flex justify-between h-16">
				<div class="flex items-center">
					<h1 class="text-xl font-semibold text-gray-900">Dashboard</h1>
				</div>
				<div class="flex items-center space-x-4">
					<a
						href="/chat"
						class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center space-x-2"
					>
						<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
						</svg>
						<span>AI Chat</span>
					</a>
					<a
						href="/profile"
						class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
					>
						Profile
					</a>
					{#if ($page.data.session?.user as any)?.role === 'admin'}
						<a
							href="/admin"
							class="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
						>
							Admin
						</a>
					{/if}
					<button
						on:click={handleSignOut}
						class="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
					>
						Sign Out
					</button>
				</div>
			</div>
		</div>
	</nav>

	<!-- Main Content -->
	<div class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
		<div class="px-4 py-6 sm:px-0">
			<div class="border-4 border-dashed border-gray-200 rounded-lg p-8">
				<div class="text-center">
					<h2 class="text-3xl font-bold text-gray-900 mb-4">
						Welcome back, {$page.data.session?.user?.name || $page.data.session?.user?.email || 'User'}!
					</h2>
					<p class="text-lg text-gray-600 mb-6">
						You have successfully authenticated and are now viewing your dashboard.
					</p>
					
					{#if $page.data.session?.user}
						<div class="bg-white shadow rounded-lg p-6 max-w-md mx-auto mb-8">
							<h3 class="text-lg font-medium text-gray-900 mb-4">Your Account</h3>
							<div class="space-y-2">
								<p><span class="font-medium">Email:</span> {$page.data.session.user.email}</p>
								{#if $page.data.session.user.name}
									<p><span class="font-medium">Name:</span> {$page.data.session.user.name}</p>
								{/if}
								<p><span class="font-medium">User ID:</span> <span class="font-mono text-sm">{$page.data.session.user.id}</span></p>
							</div>
						</div>
					{/if}

					<div class="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-2xl mx-auto">
						<a
							href="/profile"
							class="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
						>
							Manage Profile
						</a>
						{#if ($page.data.session?.user as any)?.role === 'admin'}
							<a
								href="/admin"
								class="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 transition-colors"
							>
								Admin Panel
							</a>
						{/if}
						<a
							href="/"
							class="inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors"
						>
							← Back to Home
						</a>
					</div>
				</div>
			</div>
		</div>
	</div>
</div>
