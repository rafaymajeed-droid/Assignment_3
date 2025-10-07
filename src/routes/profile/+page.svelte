<script lang="ts">
	import { page } from '$app/stores';
	import { invalidateAll, goto } from '$app/navigation';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';

	let isEditing = false;
	let isLoading = false;
	let message = '';
	let name = '';
	let email = '';
	let currentPassword = '';
	let newPassword = '';
	let confirmPassword = '';

	// Initialize form data when page loads
	$: if ($page.data.user) {
		name = $page.data.user.name || '';
		email = $page.data.user.email || '';
	}

	async function handleUpdateProfile(event: SubmitEvent) {
		event.preventDefault();
		isLoading = true;
		message = '';

		try {
			const response = await fetch('/api/profile/update', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ name }),
			});

			const result = await response.json();

			if (response.ok) {
				message = 'Profile updated successfully!';
				isEditing = false;
				await invalidateAll();
			} else {
				message = result.error || 'Failed to update profile';
			}
		} catch (error) {
			message = 'An error occurred. Please try again.';
		} finally {
			isLoading = false;
		}
	}

	async function handleChangePassword(event: SubmitEvent) {
		event.preventDefault();
		isLoading = true;
		message = '';

		if (newPassword !== confirmPassword) {
			message = 'New passwords do not match';
			isLoading = false;
			return;
		}

		try {
			const response = await fetch('/api/profile/change-password', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ 
					currentPassword, 
					newPassword 
				}),
			});

			const result = await response.json();

			if (response.ok) {
				message = 'Password changed successfully!';
				currentPassword = '';
				newPassword = '';
				confirmPassword = '';
			} else {
				message = result.error || 'Failed to change password';
			}
		} catch (error) {
			message = 'An error occurred. Please try again.';
		} finally {
			isLoading = false;
		}
	}

	function startEditing() {
		isEditing = true;
		message = '';
	}

	function cancelEditing() {
		isEditing = false;
		message = '';
		// Reset form data
		if ($page.data.user) {
			name = $page.data.user.name || '';
		}
	}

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
	<title>Profile - Authentication App</title>
</svelte:head>

<div class="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
	<!-- Navigation -->
	<nav class="bg-white/80 dark:bg-gray-800/80 backdrop-blur-md shadow-lg border-b border-white/20 dark:border-gray-700/50">
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div class="flex justify-between h-16">
				<div class="flex items-center">
					<div class="flex items-center space-x-3">
						<div class="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center">
							<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
							</svg>
						</div>
						<h1 class="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Profile Management</h1>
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
						href="/"
						class="group px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center space-x-2"
					>
						<svg class="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
						</svg>
						<span>Home</span>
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
	<div class="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
		<div class="px-4 py-6 sm:px-0">
			{#if message}
				<div class="mb-6 p-4 rounded-2xl {message.includes('successfully') ? 'bg-green-50/90 dark:bg-green-900/20 backdrop-blur-sm border border-green-200 dark:border-green-800' : 'bg-red-50/90 dark:bg-red-900/20 backdrop-blur-sm border border-red-200 dark:border-red-800'} shadow-xl">
					<div class="flex items-center">
						{#if message.includes('successfully')}
							<svg class="w-5 h-5 text-green-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
							</svg>
							<span class="text-green-800 dark:text-green-200">{message}</span>
						{:else}
							<svg class="w-5 h-5 text-red-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
							</svg>
							<span class="text-red-800 dark:text-red-200">{message}</span>
						{/if}
					</div>
				</div>
			{/if}

			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<!-- Profile Information Card -->
				<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/50">
					<div class="flex items-center justify-between mb-6">
						<div class="flex items-center space-x-4">
							<div class="w-16 h-16 rounded-2xl overflow-hidden shadow-xl">
								{#if $page.data.user?.image}
									<img 
										src={$page.data.user.image} 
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
									<div class="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold" style="display: none;">
										{$page.data.user.name ? $page.data.user.name.charAt(0).toUpperCase() : ($page.data.user.email || 'U').charAt(0).toUpperCase()}
									</div>
								{:else}
									<div class="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold">
										{$page.data.user?.name ? $page.data.user.name.charAt(0).toUpperCase() : ($page.data.user?.email || 'U').charAt(0).toUpperCase()}
									</div>
								{/if}
							</div>
							<div>
								<h2 class="text-lg font-medium text-gray-900 dark:text-gray-100">Profile Information</h2>
								<p class="text-sm text-gray-500 dark:text-gray-400">Manage your account details</p>
							</div>
						</div>
						{#if !isEditing}
							<button
								on:click={startEditing}
								class="bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
							>
								Edit Profile
							</button>
						{/if}
					</div>

					{#if isEditing}
						<form on:submit={handleUpdateProfile} class="space-y-4">
							<div>
								<label for="name" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
									Full Name
								</label>
								<input
									id="name"
									bind:value={name}
									type="text"
									class="mt-1 block w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100"
								/>
							</div>

							<div>
								<label for="email-display" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
									Email Address
								</label>
								<input
									id="email-display"
									type="email"
									value={email}
									disabled
									class="mt-1 block w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg bg-gray-50 dark:bg-gray-800/50 text-gray-500 dark:text-gray-400 sm:text-sm backdrop-blur-sm"
								/>
								<p class="mt-1 text-xs text-gray-500 dark:text-gray-400">Email cannot be changed</p>
							</div>

							<div class="flex space-x-3">
								<button
									type="submit"
									disabled={isLoading}
									class="flex-1 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white px-4 py-3 rounded-xl text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
								>
									{isLoading ? 'Saving...' : 'Save Changes'}
								</button>
								<button
									type="button"
									on:click={cancelEditing}
									class="flex-1 bg-gradient-to-r from-gray-400 to-gray-500 hover:from-gray-500 hover:to-gray-600 text-white px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
								>
									Cancel
								</button>
							</div>
						</form>
					{:else}
						<div class="space-y-4">
							<div>
								<label for="name-display" class="block text-sm font-medium text-gray-700 dark:text-gray-300">Full Name</label>
								<p id="name-display" class="mt-1 text-sm text-gray-900 dark:text-gray-100">{name || 'Not provided'}</p>
							</div>
							<div>
								<label for="email-display-readonly" class="block text-sm font-medium text-gray-700 dark:text-gray-300">Email Address</label>
								<p id="email-display-readonly" class="mt-1 text-sm text-gray-900 dark:text-gray-100">{email}</p>
							</div>
							<div>
								<label for="user-id-display" class="block text-sm font-medium text-gray-700 dark:text-gray-300">User ID</label>
								<p id="user-id-display" class="mt-1 text-sm text-gray-900 dark:text-gray-100 font-mono">{$page.data.user?.id}</p>
							</div>
						</div>
					{/if}
				</div>

				<!-- Change Password Card -->
				<div class="bg-white/70 dark:bg-gray-800/70 backdrop-blur-sm shadow-xl rounded-2xl p-6 border border-white/20 dark:border-gray-700/50">
					<h2 class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-6">Change Password</h2>
					
					<form on:submit={handleChangePassword} class="space-y-4">
						<div>
							<label for="currentPassword" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
								Current Password
							</label>
							<input
								id="currentPassword"
								bind:value={currentPassword}
								type="password"
								required
								class="mt-1 block w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100"
							/>
						</div>

						<div>
							<label for="newPassword" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
								New Password
							</label>
							<input
								id="newPassword"
								bind:value={newPassword}
								type="password"
								required
								minlength="6"
								class="mt-1 block w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100"
							/>
						</div>

						<div>
							<label for="confirmPassword" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
								Confirm New Password
							</label>
							<input
								id="confirmPassword"
								bind:value={confirmPassword}
								type="password"
								required
								minlength="6"
								class="mt-1 block w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent sm:text-sm bg-white/50 dark:bg-gray-700/50 backdrop-blur-sm text-gray-900 dark:text-gray-100"
							/>
						</div>

						<button
							type="submit"
							disabled={isLoading}
							class="w-full bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-4 py-3 rounded-xl text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
						>
							{isLoading ? 'Changing Password...' : 'Change Password'}
						</button>
					</form>
				</div>
			</div>
		</div>
	</div>
</div>
