<script lang="ts">
	import { page } from '$app/stores';
	import { onMount } from 'svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	let mounted = false;

	onMount(() => {
		mounted = true;
	});
</script>

<svelte:head>
	<title>Home - Authentication App</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
	<!-- Theme Toggle -->
	<div class="absolute top-4 right-4">
		<ThemeToggle />
	</div>
	<div class="sm:mx-auto sm:w-full sm:max-w-md">
		<!-- Logo and Header -->
		<div class="text-center mb-8">
			<div class="w-24 h-24 bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl transform transition-all duration-1000 {mounted ? 'scale-100 opacity-100' : 'scale-75 opacity-0'}">
				<svg class="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
				</svg>
			</div>
			<h1 class="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-4 transform transition-all duration-1000 delay-200 {mounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}">
				Authentication App
			</h1>
			<p class="text-xl text-gray-600 dark:text-gray-400 transform transition-all duration-1000 delay-400 {mounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}">
				Welcome to the authentication application
			</p>
		</div>
	</div>

	<div class="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
		<div class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md py-8 px-6 shadow-2xl rounded-3xl border border-white/20 dark:border-gray-700/50 transform transition-all duration-1000 delay-600 {mounted ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}">
			{#if $page.data.session}
				<!-- Logged In State -->
				<div class="text-center">
					<div class="w-16 h-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
						<svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
						</svg>
					</div>
					<h2 class="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
						Welcome back, {$page.data.session.user?.name || $page.data.session.user?.email || 'User'}! 👋
					</h2>
					<p class="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed">
						You are successfully logged in and can access all features. Your secure dashboard awaits!
					</p>
					<div class="space-y-4">
						<a
							href="/dashboard"
							class="group w-full flex justify-center items-center py-4 px-6 border border-transparent rounded-2xl shadow-lg text-base font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-0.5"
						>
							<svg class="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z"></path>
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5a2 2 0 012-2h4a2 2 0 012 2v2H8V5z"></path>
							</svg>
							Go to Dashboard
						</a>
						<a
							href="/profile"
							class="group w-full flex justify-center items-center py-4 px-6 border border-gray-200 dark:border-gray-600 rounded-2xl shadow-lg text-base font-semibold text-gray-700 dark:text-gray-300 bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-0.5"
						>
							<svg class="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
							</svg>
							Manage Profile
						</a>
					</div>
					
					<!-- Additional Features -->
					<div class="mt-8 pt-6 border-t border-gray-200 dark:border-gray-600">
						<p class="text-sm text-gray-500 dark:text-gray-400 mb-4">Quick Access</p>
						<div class="grid grid-cols-2 gap-3">
							<a
								href="/chat"
								class="group flex items-center justify-center py-3 px-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl hover:shadow-lg transition-all duration-300"
							>
								<svg class="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
								</svg>
								<span class="text-sm font-medium text-blue-600 dark:text-blue-400">AI Chat</span>
							</a>
							{#if ($page.data.session.user as any)?.role === 'admin'}
								<a
									href="/admin"
									class="group flex items-center justify-center py-3 px-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl hover:shadow-lg transition-all duration-300"
								>
									<svg class="w-4 h-4 mr-2 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
									</svg>
									<span class="text-sm font-medium text-purple-600 dark:text-purple-400">Admin</span>
								</a>
							{/if}
						</div>
					</div>
				</div>
			{:else}
				<!-- Not Logged In State -->
				<div class="text-center">
					<div class="w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
						<svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
						</svg>
					</div>
					<h2 class="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">
						Get Started 🚀
					</h2>
					<p class="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed">
						Please sign in or create an account to continue. Join thousands of users who trust our secure platform.
					</p>
					<div class="space-y-4">
						<a
							href="/auth"
							class="group w-full flex justify-center items-center py-4 px-6 border border-transparent rounded-2xl shadow-lg text-base font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-0.5"
						>
							<svg class="w-5 h-5 mr-3 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"></path>
							</svg>
							Sign In / Register
						</a>
					</div>
					
					<!-- Features Preview -->
					<div class="mt-8 pt-6 border-t border-gray-200 dark:border-gray-600">
						<p class="text-sm text-gray-500 dark:text-gray-400 mb-4">What you'll get</p>
						<div class="grid grid-cols-1 gap-3">
							<div class="flex items-center justify-center py-2 px-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl">
								<svg class="w-4 h-4 mr-2 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
								</svg>
								<span class="text-sm font-medium text-green-600 dark:text-green-400">Secure Authentication</span>
							</div>
							<div class="flex items-center justify-center py-2 px-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl">
								<svg class="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
								</svg>
								<span class="text-sm font-medium text-blue-600 dark:text-blue-400">AI Chat Assistant</span>
							</div>
							<div class="flex items-center justify-center py-2 px-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl">
								<svg class="w-4 h-4 mr-2 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
								</svg>
								<span class="text-sm font-medium text-purple-600 dark:text-purple-400">Profile Management</span>
							</div>
						</div>
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>


