<script lang="ts">
	import { page } from '$app/stores';
	import { invalidateAll, goto } from '$app/navigation';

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

<div class="min-h-screen bg-gray-50">
	<!-- Navigation -->
	<nav class="bg-white shadow">
		<div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
			<div class="flex justify-between h-16">
				<div class="flex items-center">
					<h1 class="text-xl font-semibold text-gray-900">Profile Management</h1>
				</div>
				<div class="flex items-center space-x-4">
					<a
						href="/dashboard"
						class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
					>
						Dashboard
					</a>
					<a
						href="/"
						class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium"
					>
						Home
					</a>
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
	<div class="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
		<div class="px-4 py-6 sm:px-0">
			{#if message}
				<div class="mb-6 p-4 rounded-md {message.includes('successfully') ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}">
					{message}
				</div>
			{/if}

			<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<!-- Profile Information Card -->
				<div class="bg-white shadow rounded-lg p-6">
					<div class="flex items-center justify-between mb-6">
						<h2 class="text-lg font-medium text-gray-900">Profile Information</h2>
						{#if !isEditing}
							<button
								on:click={startEditing}
								class="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors"
							>
								Edit Profile
							</button>
						{/if}
					</div>

					{#if isEditing}
						<form on:submit={handleUpdateProfile} class="space-y-4">
							<div>
								<label for="name" class="block text-sm font-medium text-gray-700">
									Full Name
								</label>
								<input
									id="name"
									bind:value={name}
									type="text"
									class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
								/>
							</div>

							<div>
								<label class="block text-sm font-medium text-gray-700">
									Email Address
								</label>
								<input
									type="email"
									value={email}
									disabled
									class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50 text-gray-500 sm:text-sm"
								/>
								<p class="mt-1 text-xs text-gray-500">Email cannot be changed</p>
							</div>

							<div class="flex space-x-3">
								<button
									type="submit"
									disabled={isLoading}
									class="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
								>
									{isLoading ? 'Saving...' : 'Save Changes'}
								</button>
								<button
									type="button"
									on:click={cancelEditing}
									class="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-2 rounded-md text-sm font-medium transition-colors"
								>
									Cancel
								</button>
							</div>
						</form>
					{:else}
						<div class="space-y-4">
							<div>
								<label class="block text-sm font-medium text-gray-700">Full Name</label>
								<p class="mt-1 text-sm text-gray-900">{name || 'Not provided'}</p>
							</div>
							<div>
								<label class="block text-sm font-medium text-gray-700">Email Address</label>
								<p class="mt-1 text-sm text-gray-900">{email}</p>
							</div>
							<div>
								<label class="block text-sm font-medium text-gray-700">User ID</label>
								<p class="mt-1 text-sm text-gray-900 font-mono">{$page.data.user?.id}</p>
							</div>
						</div>
					{/if}
				</div>

				<!-- Change Password Card -->
				<div class="bg-white shadow rounded-lg p-6">
					<h2 class="text-lg font-medium text-gray-900 mb-6">Change Password</h2>
					
					<form on:submit={handleChangePassword} class="space-y-4">
						<div>
							<label for="currentPassword" class="block text-sm font-medium text-gray-700">
								Current Password
							</label>
							<input
								id="currentPassword"
								bind:value={currentPassword}
								type="password"
								required
								class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
							/>
						</div>

						<div>
							<label for="newPassword" class="block text-sm font-medium text-gray-700">
								New Password
							</label>
							<input
								id="newPassword"
								bind:value={newPassword}
								type="password"
								required
								minlength="6"
								class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
							/>
						</div>

						<div>
							<label for="confirmPassword" class="block text-sm font-medium text-gray-700">
								Confirm New Password
							</label>
							<input
								id="confirmPassword"
								bind:value={confirmPassword}
								type="password"
								required
								minlength="6"
								class="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
							/>
						</div>

						<button
							type="submit"
							disabled={isLoading}
							class="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
						>
							{isLoading ? 'Changing Password...' : 'Change Password'}
						</button>
					</form>
				</div>
			</div>
		</div>
	</div>
</div>
