<script lang="ts">
	import { page } from '$app/stores';
	import { invalidateAll, goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	let mounted = false;

	onMount(() => {
		mounted = true;
	});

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

<div class="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
	<!-- Navigation -->
	<nav class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-lg border-b border-white/20 dark:border-gray-700/50">
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div class="flex justify-between h-16">
				<div class="flex items-center">
					<div class="flex items-center space-x-3">
						<div class="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
							<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
							</svg>
						</div>
						<h1 class="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Dashboard</h1>
					</div>
				</div>
				<div class="flex items-center space-x-3">
					<ThemeToggle />
					<a
						href="/chat"
						class="group relative bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
					>
						<svg class="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
						</svg>
						<span>AI Chat</span>
					</a>
					<a
						href="/profile"
						class="group bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
					>
						Profile
					</a>
					{#if ($page.data.session?.user as any)?.role === 'admin'}
						<a
							href="/admin"
							class="group bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
						>
							Admin
						</a>
					{/if}
					<button
						on:click={handleSignOut}
						class="group bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
					>
						Sign Out
					</button>
				</div>
			</div>
		</div>
	</nav>

	<!-- Main Content -->
	<div class="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
		<div class="px-4 py-6 sm:px-0">
			<!-- Welcome Section -->
			<div class="text-center mb-12">
				<div class="inline-block">
					<h2 class="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-4 transform transition-all duration-1000 {mounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}">
						Welcome back, {$page.data.session?.user?.name || $page.data.session?.user?.email || 'User'}! 👋
					</h2>
					<p class="text-xl text-gray-600 dark:text-gray-400 mb-8 transform transition-all duration-1000 delay-200 {mounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}">
						Your secure dashboard is ready. Explore all the amazing features below.
					</p>
				</div>
			</div>
					
			<!-- User Info Card -->
					{#if $page.data.session?.user}
				<div class="max-w-2xl mx-auto mb-12 transform transition-all duration-1000 delay-400 {mounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}">
					<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20 dark:border-gray-700/50">
						<div class="flex items-center space-x-4 mb-6">
							<div class="w-16 h-16 rounded-2xl overflow-hidden shadow-xl">
								{#if $page.data.session.user.image}
									<img 
										src={$page.data.session.user.image} 
										alt="" 
										class="w-full h-full object-cover"
										on:error={(e) => {
											// Fallback to text avatar if image fails to load
											const target = e.target as HTMLImageElement;
											const fallback = target.nextElementSibling as HTMLElement;
											if (target && fallback) {
												target.style.display = 'none';
												fallback.style.display = 'flex';
											}
										}}
									/>
									<div class="w-full h-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white" style="display: none;">
										{$page.data.session.user.name ? $page.data.session.user.name.charAt(0).toUpperCase() : ($page.data.session.user.email || 'U').charAt(0).toUpperCase()}
									</div>
								{:else}
									<div class="w-full h-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white">
										{$page.data.session.user.name ? $page.data.session.user.name.charAt(0).toUpperCase() : ($page.data.session.user.email || 'U').charAt(0).toUpperCase()}
									</div>
								{/if}
							</div>
							<div>
								<h3 class="text-2xl font-bold text-gray-900 dark:text-gray-100">Your Account</h3>
								<p class="text-gray-600 dark:text-gray-400">Manage your profile and settings</p>
							</div>
						</div>
						<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div class="space-y-3">
								<div class="flex items-center space-x-3">
									<div class="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
										<svg class="w-4 h-4 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"></path>
										</svg>
									</div>
									<div>
										<p class="text-sm text-gray-500 dark:text-gray-400">Email</p>
										<p class="font-medium text-gray-900 dark:text-gray-100">{$page.data.session.user.email}</p>
									</div>
								</div>
								{#if $page.data.session.user.name}
									<div class="flex items-center space-x-3">
									<div class="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
										<svg class="w-4 h-4 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
											</svg>
										</div>
										<div>
											<p class="text-sm text-gray-500 dark:text-gray-400">Name</p>
											<p class="font-medium text-gray-900 dark:text-gray-100">{$page.data.session.user.name}</p>
										</div>
									</div>
								{/if}
							</div>
							<div class="space-y-3">
								<div class="flex items-center space-x-3">
									<div class="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
										<svg class="w-4 h-4 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"></path>
										</svg>
									</div>
									<div>
										<p class="text-sm text-gray-500 dark:text-gray-400">User ID</p>
										<p class="font-mono text-sm text-gray-900 dark:text-gray-100">{$page.data.session.user.id}</p>
									</div>
								</div>
								<div class="flex items-center space-x-3">
									<div class="w-8 h-8 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
										<svg class="w-4 h-4 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
										</svg>
									</div>
									<div>
										<p class="text-sm text-gray-500 dark:text-gray-400">Status</p>
										<p class="font-medium text-green-600 dark:text-green-400">Verified ✓</p>
									</div>
								</div>
							</div>
						</div>
							</div>
						</div>
					{/if}

			<!-- Action Cards -->
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
				<!-- AI Chat Card -->
				<a
					href="/chat"
					class="group bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20 dark:border-gray-700/50 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-105"
				>
					<div class="text-center">
						<div class="w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
							<svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
							</svg>
						</div>
						<h3 class="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">AI Chat Assistant</h3>
						<p class="text-gray-600 dark:text-gray-400 mb-6">Chat with our intelligent AI assistant powered by Google Gemini. Edit messages and get instant responses.</p>
						<div class="inline-flex items-center text-blue-600 dark:text-blue-400 font-medium group-hover:text-blue-700 dark:group-hover:text-blue-300">
							Start Chatting
							<svg class="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
							</svg>
						</div>
					</div>
				</a>

				<!-- Profile Card -->
						<a
							href="/profile"
					class="group bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20 dark:border-gray-700/50 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-105"
				>
					<div class="text-center">
						<div class="w-16 h-16 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
							<svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
							</svg>
						</div>
						<h3 class="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">Profile Management</h3>
						<p class="text-gray-600 dark:text-gray-400 mb-6">Update your personal information, change password, and manage your account settings.</p>
						<div class="inline-flex items-center text-indigo-600 dark:text-indigo-400 font-medium group-hover:text-indigo-700 dark:group-hover:text-indigo-300">
							Manage Profile
							<svg class="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
							</svg>
						</div>
					</div>
						</a>

				<!-- Admin Card (if admin) -->
						{#if ($page.data.session?.user as any)?.role === 'admin'}
							<a
								href="/admin"
						class="group bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20 dark:border-gray-700/50 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 hover:scale-105"
					>
						<div class="text-center">
							<div class="w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
								<svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
								</svg>
							</div>
							<h3 class="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">Admin Panel</h3>
							<p class="text-gray-600 dark:text-gray-400 mb-6">Manage users, roles, and system settings with powerful admin tools.</p>
							<div class="inline-flex items-center text-purple-600 dark:text-purple-400 font-medium group-hover:text-purple-700 dark:group-hover:text-purple-300">
								Access Admin
								<svg class="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
								</svg>
							</div>
						</div>
					</a>
				{:else}
					<!-- Security Card -->
					<div class="group bg-white/70 backdrop-blur-sm shadow-xl rounded-2xl p-8 border border-white/20">
						<div class="text-center">
							<div class="w-16 h-16 bg-gradient-to-r from-green-500 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
								<svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
								</svg>
							</div>
							<h3 class="text-xl font-bold text-gray-900 mb-3">Secure Account</h3>
							<p class="text-gray-600 mb-6">Your account is protected with industry-standard security measures and encryption.</p>
							<div class="inline-flex items-center text-green-600 font-medium">
								Protected ✓
							</div>
						</div>
					</div>
						{/if}
			</div>

			<!-- Back to Home -->
			<div class="text-center mt-12">
						<a
							href="/"
					class="inline-flex items-center px-8 py-3 border border-gray-300 text-base font-medium rounded-xl text-gray-700 bg-white/70 backdrop-blur-sm hover:bg-white hover:shadow-lg transition-all duration-300"
						>
					<svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
					</svg>
					Back to Home
						</a>
			</div>
		</div>
	</div>
</div>
