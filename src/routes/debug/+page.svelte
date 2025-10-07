<script lang="ts">
	import { page } from '$app/stores';
	import { onMount } from 'svelte';

	let sessionInfo = '';
	let cookieInfo = '';

	onMount(() => {
		// Get session info
		if ($page.data.session) {
			sessionInfo = JSON.stringify($page.data.session, null, 2);
		} else {
			sessionInfo = 'No session found';
		}

		// Get cookie info
		cookieInfo = document.cookie || 'No cookies found';
	});

	async function clearAllCookies() {
		// Clear all cookies
		document.cookie.split(";").forEach(function(c) { 
			document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
		});
		
		// Reload page
		window.location.reload();
	}

	async function testLogout() {
		try {
			const response = await fetch('/api/auth/logout', {
				method: 'POST',
			});
			
			if (response.ok) {
				alert('Logout successful! Reloading page...');
				window.location.reload();
			} else {
				alert('Logout failed!');
			}
		} catch (error) {
			alert('Logout error: ' + error);
		}
	}
</script>

<svelte:head>
	<title>Session Debug</title>
</svelte:head>

<div class="min-h-screen bg-gray-100 p-8">
	<div class="max-w-4xl mx-auto">
		<h1 class="text-3xl font-bold mb-8">Session Debug Page</h1>
		
		<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
			<!-- Session Info -->
			<div class="bg-white p-6 rounded-lg shadow">
				<h2 class="text-xl font-semibold mb-4">Session Data</h2>
				<pre class="bg-gray-100 p-4 rounded text-sm overflow-auto">{sessionInfo}</pre>
			</div>

			<!-- Cookie Info -->
			<div class="bg-white p-6 rounded-lg shadow">
				<h2 class="text-xl font-semibold mb-4">Cookie Data</h2>
				<pre class="bg-gray-100 p-4 rounded text-sm overflow-auto">{cookieInfo}</pre>
			</div>
		</div>

		<!-- Action Buttons -->
		<div class="mt-8 flex gap-4">
			<button 
				on:click={testLogout}
				class="bg-red-600 text-white px-6 py-3 rounded hover:bg-red-700"
			>
				Test Logout API
			</button>
			
			<button 
				on:click={clearAllCookies}
				class="bg-orange-600 text-white px-6 py-3 rounded hover:bg-orange-700"
			>
				Clear All Cookies
			</button>
			
			<a 
				href="/auth"
				class="bg-blue-600 text-white px-6 py-3 rounded hover:bg-blue-700"
			>
				Go to Auth Page
			</a>
		</div>

		<!-- Instructions -->
		<div class="mt-8 bg-yellow-50 p-6 rounded-lg">
			<h3 class="text-lg font-semibold mb-2">Instructions:</h3>
			<ol class="list-decimal list-inside space-y-2">
				<li>Check if session data exists above</li>
				<li>Click "Test Logout API" to test logout</li>
				<li>Click "Clear All Cookies" to clear browser cookies</li>
				<li>Go to Auth Page to test Google OAuth</li>
			</ol>
		</div>
	</div>
</div>
