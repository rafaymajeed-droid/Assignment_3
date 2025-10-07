<script lang="ts">
	import { page } from '$app/stores';
	import { invalidateAll, goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	export let data; // Data from +page.server.ts

	// Use server-side data instead of client-side API calls
	let users = data.users || [];
	let statistics = data.statistics || {
		totalUsers: 0,
		adminUsers: 0,
		regularUsers: 0,
		verifiedUsers: 0,
		unverifiedUsers: 0
	};
	let isLoading = false; // Data is already loaded server-side
	let error = '';
	let successMessage = '';
	let actionLoading = false;
	let statsUpdated = false;

	// Verify admin access (client-side only)
	$: if (data && !data.adminAccess && typeof window !== 'undefined') {
		goto('/dashboard');
	}

	// No need for onMount or loadUsers since data comes from server

	async function handleSignOut() {
		const response = await fetch('/api/auth/logout', {
			method: 'POST',
		});
		
		if (response.ok) {
			await invalidateAll();
			goto('/auth');
		}
	}

	function formatDate(dateString: string | Date) {
		const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
		return date.toLocaleString();
	}

	async function performAdminAction(action: string, userId: string, newRole?: string) {
		actionLoading = true;
		error = '';
		successMessage = '';

		try {
			console.log(`🔄 Performing admin action: ${action} on user ${userId}`, { newRole });
			
			const response = await fetch('/api/admin/users', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ action, userId, newRole }),
			});

			const result = await response.json();
			console.log('📋 API Response:', result);

			if (result.success) {
				console.log('✅ Action successful, updating local state...');
				successMessage = result.message || 'Action completed successfully';
				
				// Update local state instead of refreshing the page
				if (action === 'delete') {
					// Remove user from local array
					users = users.filter(user => user.id !== userId);
				} else if (action === 'changeRole') {
					// Update user role in local array
					users = users.map(user => 
						user.id === userId 
							? { ...user, role: newRole || 'user', updatedAt: new Date() }
							: user
					);
				}
				
				// Recalculate statistics
				updateStatistics();
				
				// Clear success message after 3 seconds
				setTimeout(() => {
					successMessage = '';
				}, 3000);
			} else {
				console.error('❌ Action failed:', result.error);
				error = result.error || 'Action failed';
			}
		} catch (err) {
			console.error('❌ Network error:', err);
			error = 'Network error occurred';
		} finally {
			actionLoading = false;
		}
	}

	function updateStatistics() {
		statistics = {
			totalUsers: users.length,
			adminUsers: users.filter(u => u.role === 'admin').length,
			regularUsers: users.filter(u => u.role === 'user').length,
			verifiedUsers: users.filter(u => u.emailVerified).length,
			unverifiedUsers: users.filter(u => !u.emailVerified).length
		};
		
		// Show visual feedback for stats update
		statsUpdated = true;
		setTimeout(() => {
			statsUpdated = false;
		}, 1000);
	}

	async function deleteUser(userId: string, userName: string) {
		if (confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) {
			await performAdminAction('delete', userId);
		}
	}

	async function changeUserRole(userId: string, currentRole: string, userName: string) {
		const newRole = currentRole === 'admin' ? 'user' : 'admin';
		const action = currentRole === 'admin' ? 'remove admin privileges' : 'grant admin privileges';
		
		if (confirm(`Are you sure you want to ${action} for "${userName}"?`)) {
			await performAdminAction('changeRole', userId, newRole);
		}
	}
</script>

<svelte:head>
	<title>Admin Dashboard - User Management</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
	<!-- Navigation -->
	<nav class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-lg border-b border-white/20 dark:border-gray-700/50">
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div class="flex justify-between h-16">
				<div class="flex items-center">
					<div class="flex items-center space-x-3">
						<div class="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl flex items-center justify-center">
							<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
							</svg>
						</div>
						<h1 class="text-xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">Admin Dashboard</h1>
					</div>
				</div>
				<div class="flex items-center space-x-3">
					<ThemeToggle />
					<a
						href="/dashboard"
						class="group px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center space-x-2"
					>
						<svg class="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z"></path>
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5a2 2 0 012-2h4a2 2 0 012 2v2H8V5z"></path>
						</svg>
						<span>Dashboard</span>
					</a>
					<a
						href="/profile"
						class="group px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center space-x-2"
					>
						<svg class="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
						</svg>
						<span>Profile</span>
					</a>
					<button
						on:click={handleSignOut}
						class="group px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center space-x-2"
					>
						<svg class="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
						</svg>
						<span>Sign Out</span>
					</button>
				</div>
			</div>
		</div>
	</nav>

	<!-- Main Content -->
	<div class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
		<div class="px-4 py-6 sm:px-0">
			<!-- Admin Access Verification Banner -->
			{#if data && data.adminAccess}
				<div class="mb-6 p-4 rounded-2xl bg-green-50/90 dark:bg-green-900/20 backdrop-blur-sm border border-green-200 dark:border-green-800 shadow-xl">
					<div class="flex items-center">
						<div class="flex-shrink-0">
							<svg class="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
								<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
							</svg>
						</div>
						<div class="ml-3">
							<h3 class="text-sm font-medium text-green-800 dark:text-green-200">
								Admin Access Verified
							</h3>
							<div class="mt-1 text-sm text-green-700 dark:text-green-300">
								<p>Welcome, {data.session?.user?.name || data.session?.user?.email}! You have full administrative privileges.</p>
							</div>
						</div>
					</div>
				</div>
			{/if}

			<!-- Header -->
			<div class="mb-8">
				<h2 class="text-3xl font-bold text-gray-900 dark:text-gray-100">User Management</h2>
				<p class="mt-2 text-gray-600 dark:text-gray-400">View and manage all registered users</p>
			</div>

			{#if error}
				<div class="mb-6 p-4 rounded-2xl bg-red-50/90 dark:bg-red-900/20 backdrop-blur-sm border border-red-200 dark:border-red-800 shadow-xl">
					<div class="flex items-center">
						<svg class="w-5 h-5 text-red-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
						</svg>
						<span class="text-red-800 dark:text-red-200">❌ {error}</span>
					</div>
				</div>
			{/if}

			{#if successMessage}
				<div class="mb-6 p-4 rounded-2xl bg-green-50/90 dark:bg-green-900/20 backdrop-blur-sm border border-green-200 dark:border-green-800 shadow-xl">
					<div class="flex items-center">
						<svg class="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
						</svg>
						<span class="text-green-800 dark:text-green-200">✅ {successMessage}</span>
					</div>
				</div>
			{/if}

			{#if isLoading}
				<div class="flex justify-center items-center py-12">
					<div class="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
				</div>
			{:else}
				<!-- Stats Cards -->
				<div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
					<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/50 transition-all duration-300 {statsUpdated ? 'ring-2 ring-green-400 scale-105' : ''}">
						<div class="flex items-center">
							<div class="flex-shrink-0">
								<div class="w-12 h-12 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-xl flex items-center justify-center">
									<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
									</svg>
								</div>
							</div>
							<div class="ml-4 w-0 flex-1">
								<dl>
									<dt class="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Total Users</dt>
									<dd class="text-lg font-medium text-gray-900 dark:text-gray-100">{statistics.totalUsers}</dd>
								</dl>
							</div>
						</div>
					</div>

					<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/50 transition-all duration-300 {statsUpdated ? 'ring-2 ring-green-400 scale-105' : ''}">
						<div class="flex items-center">
							<div class="flex-shrink-0">
								<div class="w-12 h-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
									<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path>
									</svg>
								</div>
							</div>
							<div class="ml-4 w-0 flex-1">
								<dl>
									<dt class="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Admin Users</dt>
									<dd class="text-lg font-medium text-gray-900 dark:text-gray-100">{statistics.adminUsers}</dd>
								</dl>
							</div>
						</div>
					</div>

					<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/50 transition-all duration-300 {statsUpdated ? 'ring-2 ring-green-400 scale-105' : ''}">
						<div class="flex items-center">
							<div class="flex-shrink-0">
								<div class="w-12 h-12 bg-gradient-to-r from-green-500 to-green-600 rounded-xl flex items-center justify-center">
									<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
									</svg>
								</div>
							</div>
							<div class="ml-4 w-0 flex-1">
								<dl>
									<dt class="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Verified Users</dt>
									<dd class="text-lg font-medium text-gray-900 dark:text-gray-100">{statistics.verifiedUsers}</dd>
								</dl>
							</div>
						</div>
					</div>

					<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/50 transition-all duration-300 {statsUpdated ? 'ring-2 ring-green-400 scale-105' : ''}">
						<div class="flex items-center">
							<div class="flex-shrink-0">
								<div class="w-12 h-12 bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center">
									<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
									</svg>
								</div>
							</div>
							<div class="ml-4 w-0 flex-1">
								<dl>
									<dt class="text-sm font-medium text-gray-500 dark:text-gray-400 truncate">Unverified Users</dt>
									<dd class="text-lg font-medium text-gray-900 dark:text-gray-100">{statistics.unverifiedUsers}</dd>
								</dl>
							</div>
						</div>
					</div>
				</div>

				<!-- Users Table -->
				<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl border border-white/20 dark:border-gray-700/50 overflow-hidden">
					<div class="px-6 py-5">
						<h3 class="text-lg leading-6 font-medium text-gray-900 dark:text-gray-100">All Registered Users</h3>
						<p class="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">Complete list of users in the system</p>
					</div>
					<div class="border-t border-gray-200 dark:border-gray-700">
						{#if users.length === 0}
							<div class="text-center py-12">
								<svg class="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"></path>
								</svg>
								<h3 class="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No users found</h3>
								<p class="mt-1 text-sm text-gray-500 dark:text-gray-400">No users have registered yet.</p>
							</div>
						{:else}
							<ul class="divide-y divide-gray-200 dark:divide-gray-700">
								{#each users as user, index (user.id)}
									<li class="px-6 py-4 transition-all duration-300 ease-in-out hover:bg-gray-50 dark:hover:bg-gray-700/50">
										<div class="flex items-center justify-between">
											<div class="flex items-center">
												<div class="flex-shrink-0 h-12 w-12">
													<div class="h-12 w-12 rounded-2xl overflow-hidden shadow-lg">
														{#if user.image}
															<img 
																src={user.image} 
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
															<div class="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold" style="display: none;">
																{user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
															</div>
														{:else}
															<div class="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white text-lg font-bold">
																{user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
															</div>
														{/if}
													</div>
												</div>
												<div class="ml-4">
													<div class="text-sm font-medium text-gray-900 dark:text-gray-100">
														{user.name || 'No name provided'}
													</div>
													<div class="text-sm text-gray-500 dark:text-gray-400">{user.email}</div>
													<div class="text-xs text-gray-400 dark:text-gray-500">ID: {user.id}</div>
												</div>
											</div>
											<div class="flex items-center space-x-4">
												<div class="text-right">
													<div class="text-xs text-gray-500 dark:text-gray-400">Role</div>
													<div class="text-sm text-gray-900 dark:text-gray-100">
														<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium {user.role === 'admin' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200'}">
															{user.role === 'admin' ? '👑 Admin' : '👤 User'}
														</span>
													</div>
												</div>
												<div class="text-right">
													<div class="text-xs text-gray-500 dark:text-gray-400">Status</div>
													<div class="text-sm text-gray-900 dark:text-gray-100">
														<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium {user.emailVerified ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200' : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200'}">
															{user.emailVerified ? '✅ Verified' : '⚠️ Unverified'}
														</span>
													</div>
												</div>
												<div class="text-right">
													<div class="text-xs text-gray-500 dark:text-gray-400">Created</div>
													<div class="text-sm text-gray-900 dark:text-gray-100">{formatDate(user.createdAt)}</div>
												</div>
												<div class="text-right">
													<div class="text-xs text-gray-500 dark:text-gray-400">Updated</div>
													<div class="text-sm text-gray-900 dark:text-gray-100">{formatDate(user.updatedAt)}</div>
												</div>
												<!-- Administrative Controls -->
												<div class="flex items-center space-x-2">
													{#if user.id !== data.session?.user?.id}
														<button
															on:click={() => changeUserRole(user.id, user.role, user.name)}
															disabled={actionLoading}
															class="inline-flex items-center px-3 py-2 border border-transparent text-xs font-medium rounded-xl text-white {user.role === 'admin' ? 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700' : 'bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700'} disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all duration-300"
														>
															{#if actionLoading}
																<svg class="animate-spin -ml-1 mr-1 h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
																	<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
																	<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
																</svg>
															{/if}
															{user.role === 'admin' ? '👤 Remove Admin' : '👑 Make Admin'}
														</button>
														<button
															on:click={() => deleteUser(user.id, user.name)}
															disabled={actionLoading}
															class="inline-flex items-center px-3 py-2 border border-transparent text-xs font-medium rounded-xl text-white bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transition-all duration-300"
														>
															{#if actionLoading}
																<svg class="animate-spin -ml-1 mr-1 h-3 w-3 text-white" fill="none" viewBox="0 0 24 24">
																	<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
																	<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
																</svg>
															{/if}
															🗑️ Delete
														</button>
													{:else}
														<span class="text-xs text-gray-400 dark:text-gray-500 italic">Current User</span>
													{/if}
												</div>
											</div>
										</div>
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				</div>

				<!-- Refresh Button -->
				<div class="mt-6 flex justify-center">
					<button
						on:click={() => invalidateAll()}
						class="inline-flex items-center px-6 py-3 border border-transparent text-sm font-medium rounded-xl shadow-lg text-white bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-300 hover:shadow-xl transform hover:-translate-y-0.5"
					>
						<svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
						</svg>
						Refresh Data
					</button>
				</div>
			{/if}
		</div>
	</div>
</div>
