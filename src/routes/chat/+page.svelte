<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { marked } from 'marked';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	
	// Type definitions
	interface PageData {
		session: {
			user: {
				id: string;
				email: string;
				name: string | null;
				role: string;
				emailVerified: Date | null;
			};
		};
		conversations: Array<{
			id: string;
			title: string;
			createdAt: Date;
			updatedAt: Date;
		}>;
	}
	
	interface Message {
		id: string;
		role: 'user' | 'assistant';
		content: string;
		createdAt?: Date;
		editedAt?: Date;
	}
	
	interface Conversation {
		id: string;
		title: string;
		createdAt: Date;
		updatedAt: Date;
		messages?: Message[];
	}
	
	export let data: PageData;
	
	let messagesEnd: HTMLDivElement;
	let inputRef: HTMLTextAreaElement;
	let input = '';
	let isLoading = false;
	let error = '';
	let sidebarOpen = true;
	let currentConversationId: string | null = null;
	let conversations: Conversation[] = data.conversations || [];
	let messages: Message[] = [];
	let selectedConversation: Conversation | null = null;
	let refreshingConversations = false;
	
	// Edit message state
	let editingMessageId: string | null = null;
	let editingContent = '';
	let editingRef: HTMLTextAreaElement;
	
	// Auto-scroll to bottom when new messages arrive
	$: if (messages.length > 0) {
		setTimeout(() => {
			messagesEnd?.scrollIntoView({ behavior: 'smooth' });
		}, 100);
	}
	
	// Focus input on mount
	onMount(() => {
		inputRef?.focus();
		// Refresh conversations list to ensure we have the latest data
		loadConversations();
	});
	
	// Start a new chat
	async function startNewChat() {
		currentConversationId = null;
		selectedConversation = null;
		messages = [{
			id: 'welcome',
			role: 'assistant',
			content: `Hello ${data.session.user.name || data.session.user.email}! 👋 I'm your AI assistant. How can I help you today?`
		}];
		input = '';
		error = '';
	}
	
	// Load a conversation
	async function loadConversation(conversation: Conversation) {
		try {
			selectedConversation = conversation;
			currentConversationId = conversation.id;
			
			const response = await fetch(`/api/conversations/${conversation.id}/messages`);
			if (!response.ok) {
				throw new Error('Failed to load conversation');
			}
			
			const data = await response.json();
			messages = data.messages || [];
			
			if (messages.length === 0) {
				messages = [{
					id: 'welcome',
					role: 'assistant',
					content: `Hello ${data.session.user.name || data.session.user.email}! 👋 I'm your AI assistant. How can I help you today?`
				}];
			}
			
			input = '';
			error = '';
		} catch (err) {
			console.error('Error loading conversation:', err);
			error = 'Failed to load conversation';
		}
	}
	
	// Handle form submission
	async function handleFormSubmit(event: Event) {
		event.preventDefault();
		if (!input.trim() || isLoading) return;
		
		const userMessage = input.trim();
		input = '';
		isLoading = true;
		error = '';
		
		// Add user message
		const userMsg: Message = {
			id: Date.now().toString(),
			role: 'user',
			content: userMessage
		};
		messages = [...messages, userMsg];
		
		try {
			const response = await fetch('/api/chat', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					messages: messages.map(msg => ({
						role: msg.role,
						content: msg.content
					})),
					conversationId: currentConversationId,
					newMessage: userMessage
				})
			});
			
			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Failed to get AI response');
			}
			
			// Handle JSON response
			const responseData = await response.json();
			
			if (responseData.success && responseData.response) {
				// Add AI response message
				const aiMsg: Message = {
					id: (Date.now() + 1).toString(),
					role: 'assistant',
					content: responseData.response
				};
				messages = [...messages, aiMsg];
				
				// Update conversation ID if this was a new chat
				if (responseData.conversationId && !currentConversationId) {
					currentConversationId = responseData.conversationId;
					// Refresh conversations list
					await loadConversations();
				}
			} else {
				throw new Error(responseData.error || 'Invalid response format');
			}
			
		} catch (err) {
			console.error('Chat error:', err);
			error = err instanceof Error ? err.message : 'An error occurred';
		} finally {
			isLoading = false;
			setTimeout(() => {
				inputRef?.focus();
			}, 100);
		}
	}
	
	// Load conversations from server
	async function loadConversations() {
		try {
			refreshingConversations = true;
			console.log('🔄 Refreshing conversations...');
			// Add cache-busting parameter to ensure fresh data
			const response = await fetch(`/api/conversations?t=${Date.now()}`);
			if (response.ok) {
				const data = await response.json();
				console.log('📋 Conversations received:', data.conversations);
				conversations = data.conversations || [];
				console.log('✅ Conversations updated:', conversations.length, 'conversations');
			} else {
				console.error('❌ Failed to fetch conversations:', response.status);
			}
		} catch (err) {
			console.error('Error loading conversations:', err);
		} finally {
			refreshingConversations = false;
		}
	}
	
	// Handle Enter key (without Shift)
	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			handleFormSubmit(event);
		}
	}
	
	// Start editing a message
	function startEditMessage(message: Message) {
		editingMessageId = message.id;
		editingContent = message.content;
		setTimeout(() => {
			editingRef?.focus();
			editingRef?.select();
		}, 100);
	}
	
	// Cancel editing
	function cancelEdit() {
		editingMessageId = null;
		editingContent = '';
	}
	
	// Save edited message
	async function saveEdit() {
		if (!editingMessageId || !editingContent.trim()) return;
		
		const messageIndex = messages.findIndex(msg => msg.id === editingMessageId);
		if (messageIndex === -1) return;
		
		const originalMessage = messages[messageIndex];
		const newContent = editingContent.trim();
		
		// If content hasn't changed, just cancel edit
		if (originalMessage.content === newContent) {
			cancelEdit();
			return;
		}
		
		// Update the message locally
		messages[messageIndex] = { ...originalMessage, content: newContent };
		
		// Remove all messages after this one (including AI responses)
		messages = messages.slice(0, messageIndex + 1);
		
		// Update the message in the database
		try {
			await fetch(`/api/conversations/${currentConversationId}/messages/${editingMessageId}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ content: newContent })
			});
			
			// Resend the message to get a new AI response
			await resendMessage(newContent);
			
		} catch (err) {
			console.error('Error updating message:', err);
			error = 'Failed to update message';
			// Revert the change
			messages[messageIndex] = originalMessage;
		}
		
		cancelEdit();
	}
	
	// Resend a message (remove subsequent messages and get new AI response)
	async function resendMessage(messageContent: string) {
		isLoading = true;
		error = '';
		
		try {
			const response = await fetch('/api/chat', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					messages: messages.map(msg => ({
						role: msg.role,
						content: msg.content
					})),
					conversationId: currentConversationId,
					newMessage: messageContent,
					isResend: true
				})
			});
			
			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Failed to get AI response');
			}
			
			const responseData = await response.json();
			
			if (responseData.success && responseData.response) {
				// Add AI response message
				const aiMsg: Message = {
					id: (Date.now() + 1).toString(),
					role: 'assistant',
					content: responseData.response
				};
				messages = [...messages, aiMsg];
			} else {
				throw new Error(responseData.error || 'Invalid response format');
			}
			
		} catch (err) {
			console.error('Resend error:', err);
			error = err instanceof Error ? err.message : 'An error occurred';
		} finally {
			isLoading = false;
		}
	}
	
	// Handle Enter key in edit mode
	function handleEditKeyDown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			saveEdit();
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelEdit();
		}
	}
	
	// Configure marked for better table rendering
	marked.setOptions({
		breaks: true,
		gfm: true,
		mangle: false
	});

	// Function to render markdown content
	function renderMarkdown(content: string): string {
		return marked(content) as string;
	}
	
	// Initialize with welcome message if no conversation is selected
	onMount(() => {
		if (messages.length === 0) {
			messages = [{
				id: 'welcome',
				role: 'assistant',
				content: `Hello ${data.session.user.name || data.session.user.email}! 👋 I'm your AI assistant. How can I help you today?`
			}];
		}
	});
</script>

<svelte:head>
	<title>AI Chat - Powered by Gemini AI</title>
</svelte:head>

<div class="flex h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 text-gray-900 dark:text-gray-100">
	<!-- Sidebar -->
	<div class="flex flex-col w-80 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md border-r border-white/20 dark:border-gray-700/50 shadow-xl">
		<!-- Header -->
		<div class="p-6 border-b border-white/20 dark:border-gray-700/50">
			<div class="flex items-center justify-between">
				<div class="flex items-center space-x-3">
					<div class="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
						<svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
						</svg>
					</div>
					<h1 class="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">AI Chat</h1>
				</div>
				<button
					on:click={startNewChat}
					class="group px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center space-x-2"
				>
					<svg class="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path>
					</svg>
					<span>New Chat</span>
				</button>
			</div>
		</div>
		
		<!-- Conversations List -->
		<div class="flex-1 overflow-y-auto p-6">
			<div class="flex items-center justify-between mb-4">
				<h2 class="text-sm font-medium text-gray-600 dark:text-gray-400 flex items-center">
					<svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path>
					</svg>
					Recent Conversations
				</h2>
				<div class="flex items-center space-x-2">
					<button
						on:click={loadConversations}
						disabled={refreshingConversations}
						class="p-2 rounded-lg hover:bg-white/50 dark:hover:bg-gray-700/50 transition-colors duration-200 group disabled:opacity-50 disabled:cursor-not-allowed"
						title="Refresh conversations"
					>
						{#if refreshingConversations}
							<svg class="w-4 h-4 text-blue-600 dark:text-blue-400 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
							</svg>
						{:else}
							<svg class="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
							</svg>
						{/if}
					</button>
					<button
						on:click={async () => {
							try {
								const response = await fetch('/api/debug/conversations');
								const result = await response.json();
								if (response.ok) {
									alert(`📊 Database Status:\n\nConversations: ${result.conversationCount}\nMessages: ${result.messageCount}\n\nConversation IDs:\n${result.conversations.map(c => c.id).join('\n')}`);
								} else {
									alert(`❌ Error: ${result.error}`);
								}
							} catch (error) {
								alert(`❌ Error: ${error.message}`);
							}
						}}
						class="p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-200 group"
						title="Check database status"
					>
						<svg class="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
						</svg>
					</button>
					{#if conversations.length > 0}
						<button
							on:click={() => {
								if (confirm('Are you sure you want to clear all conversations from the list? This will not delete them from the database.')) {
									conversations = [];
									selectedConversation = null;
									currentConversationId = null;
									messages = [];
								}
							}}
							class="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-200 group"
							title="Clear conversations list"
						>
							<svg class="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
							</svg>
						</button>
						<button
							on:click={async () => {
								if (confirm('Are you sure you want to DELETE ALL conversations from the database? This cannot be undone!')) {
									try {
										const response = await fetch('/api/debug/conversations', { method: 'DELETE' });
										const result = await response.json();
										if (response.ok) {
											alert(`✅ Deleted ${result.deletedConversations} conversations and ${result.deletedMessages} messages from database`);
											// Refresh the conversations list
											await loadConversations();
										} else {
											alert(`❌ Error: ${result.error}`);
										}
									} catch (error) {
										alert(`❌ Error: ${error.message}`);
									}
								}
							}}
							class="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors duration-200 group"
							title="Delete all conversations from database"
						>
							<svg class="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-red-700 dark:group-hover:text-red-300 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
							</svg>
						</button>
					{/if}
				</div>
			</div>
			{#if conversations.length === 0}
				<div class="text-center py-8">
					<div class="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-2xl flex items-center justify-center mx-auto mb-4">
						<svg class="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
						</svg>
					</div>
					<p class="text-sm text-gray-500 dark:text-gray-400">No conversations yet</p>
					<p class="text-xs text-gray-400 dark:text-gray-500 mt-1">Start a new chat to begin!</p>
				</div>
			{:else}
				<div class="space-y-2">
					{#each conversations as conversation}
						<button
							on:click={() => loadConversation(conversation)}
							class="group w-full text-left p-4 rounded-xl hover:bg-white/50 dark:hover:bg-gray-700/50 transition-all duration-300 border border-transparent hover:border-white/20 dark:hover:border-gray-600/50 hover:shadow-lg
								{selectedConversation?.id === conversation.id ? 'bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border-blue-200 dark:border-blue-800 shadow-lg' : ''}"
						>
							<div class="font-medium text-sm truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{conversation.title}</div>
							<div class="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center">
								<svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
								</svg>
								{new Date(conversation.updatedAt).toLocaleDateString()}
							</div>
						</button>
					{/each}
				</div>
			{/if}
		</div>
		
		<!-- User Info -->
		<div class="p-6 border-t border-white/20 dark:border-gray-700/50">
			<div class="flex items-center space-x-3">
				<div class="w-10 h-10 rounded-xl overflow-hidden shadow-lg">
					{#if data.session.user.image}
						<img 
							src={data.session.user.image} 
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
						<div class="w-full h-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold" style="display: none;">
							{data.session.user.name ? data.session.user.name.charAt(0).toUpperCase() : (data.session.user.email || 'U').charAt(0).toUpperCase()}
						</div>
					{:else}
						<div class="w-full h-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
							{data.session.user.name ? data.session.user.name.charAt(0).toUpperCase() : (data.session.user.email || 'U').charAt(0).toUpperCase()}
						</div>
					{/if}
				</div>
				<div class="flex-1 min-w-0">
					<div class="text-sm font-semibold truncate text-gray-900 dark:text-gray-100">{data.session.user.name || data.session.user.email}</div>
					<div class="text-xs text-gray-500 dark:text-gray-400 flex items-center">
						<div class="w-2 h-2 bg-green-400 rounded-full mr-2"></div>
						Online
					</div>
				</div>
			</div>
		</div>
	</div>
	
	<!-- Main Chat Area -->
	<div class="flex-1 flex flex-col">
		<!-- Header -->
		<header class="flex items-center justify-between p-6 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md border-b border-white/20 dark:border-gray-700/50 shadow-lg">
			<div class="flex items-center space-x-4">
				<div class="w-12 h-12 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center">
					<svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
					</svg>
				</div>
				<div>
					<h1 class="text-xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">AI Assistant</h1>
					<p class="text-sm text-gray-600 dark:text-gray-400">Powered by Google Gemini</p>
				</div>
			</div>
			<div class="flex items-center space-x-4">
				<ThemeToggle />
				<span class="text-sm text-gray-600 dark:text-gray-400">Welcome, {data.session.user.name || data.session.user.email}</span>
				<a href="/dashboard" class="group inline-flex items-center px-4 py-2 text-blue-600 hover:text-blue-700 text-sm font-medium transition-colors">
					<svg class="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path>
					</svg>
					Back to Dashboard
				</a>
			</div>
		</header>
		
		<!-- Messages -->
		<div class="flex-1 overflow-y-auto p-6 space-y-6">
			{#each messages as message, index}
				<div class="flex {message.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in" style="animation-delay: {index * 100}ms">
					<div class="flex max-w-3xl {message.role === 'user' ? 'flex-row-reverse' : 'flex-row'} space-x-4">
						<!-- Avatar -->
						<div class="flex-shrink-0">
							{#if message.role === 'assistant'}
								<div class="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
									<svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
									</svg>
								</div>
							{:else}
								<div class="w-10 h-10 rounded-2xl overflow-hidden shadow-lg">
									{#if data.session.user.image}
										<img 
											src={data.session.user.image} 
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
										<div class="w-full h-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold" style="display: none;">
											{data.session.user.name ? data.session.user.name.charAt(0).toUpperCase() : (data.session.user.email || 'U').charAt(0).toUpperCase()}
										</div>
									{:else}
										<div class="w-full h-full bg-gradient-to-r from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold">
											{data.session.user.name ? data.session.user.name.charAt(0).toUpperCase() : (data.session.user.email || 'U').charAt(0).toUpperCase()}
										</div>
									{/if}
								</div>
							{/if}
						</div>
						
						<!-- Message Content -->
						<div class="group relative">
							{#if message.role === 'user' && editingMessageId === message.id}
								<!-- Edit Mode -->
								<div class="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-xl border border-white/20 dark:border-gray-700/50">
									<div class="space-y-4">
										<textarea
											bind:this={editingRef}
											bind:value={editingContent}
											on:keydown={handleEditKeyDown}
											class="w-full px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white text-sm bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm"
											rows="3"
											placeholder="Edit your message..."
										></textarea>
										<div class="flex space-x-3">
											<button
												on:click={saveEdit}
												disabled={!editingContent.trim()}
												class="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
											>
												Save Changes
											</button>
											<button
												on:click={cancelEdit}
												class="px-4 py-2 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-xl text-sm font-medium transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
											>
												Cancel
											</button>
										</div>
									</div>
								</div>
							{:else}
								<!-- Normal Message Display -->
								<div class="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-xl border border-white/20 dark:border-gray-700/50 hover:shadow-2xl transition-all duration-300 group-hover:scale-[1.02] {message.editedAt ? 'ring-2 ring-blue-200 dark:ring-blue-800 ring-opacity-50' : ''}">
									{#if message.role === 'assistant'}
										<div class="text-sm text-gray-900 dark:text-gray-100 leading-relaxed prose prose-sm dark:prose-invert max-w-none">
											{@html renderMarkdown(message.content)}
										</div>
									{:else}
										<p class="text-sm whitespace-pre-wrap text-gray-900 dark:text-gray-100 leading-relaxed">{message.content}</p>
										<!-- Edit indicator for user messages -->
										{#if message.editedAt}
											<div class="mt-2 flex items-center text-xs text-gray-500 dark:text-gray-400">
												<svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
													<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
												</svg>
												<span>edited</span>
											</div>
										{/if}
									{/if}
									
									<!-- Edit Button (only for user messages) -->
									{#if message.role === 'user' && message.id !== 'welcome'}
										<button
											on:click={() => startEditMessage(message)}
											class="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-all duration-300 p-2 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 rounded-xl shadow-lg hover:shadow-xl transform hover:scale-110"
											title="Edit message"
											aria-label="Edit message"
										>
											<svg class="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
											</svg>
										</button>
									{/if}
								</div>
							{/if}
						</div>
					</div>
				</div>
			{/each}
			
			<!-- Loading indicator -->
			{#if isLoading}
				<div class="flex justify-start animate-pulse">
					<div class="flex max-w-3xl flex-row space-x-4">
						<div class="flex-shrink-0">
							<div class="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
								<svg class="w-5 h-5 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
								</svg>
							</div>
						</div>
						<div class="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl px-6 py-4 shadow-xl border border-white/20 dark:border-gray-700/50">
							<div class="flex items-center space-x-2">
								<div class="flex space-x-1">
									<div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 0ms"></div>
									<div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 150ms"></div>
									<div class="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style="animation-delay: 300ms"></div>
								</div>
								<span class="text-sm text-gray-600 dark:text-gray-400">AI is thinking...</span>
							</div>
						</div>
					</div>
				</div>
			{/if}
			
			<!-- Error message -->
			{#if error}
				<div class="flex justify-center">
					<div class="bg-red-50/90 dark:bg-red-900/20 backdrop-blur-sm border border-red-200 dark:border-red-800 rounded-2xl px-6 py-4 max-w-md shadow-xl">
						<div class="flex items-center">
							<svg class="w-5 h-5 text-red-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
							</svg>
							<p class="text-sm text-red-800 dark:text-red-200">{error}</p>
						</div>
					</div>
				</div>
			{/if}
			
			<div bind:this={messagesEnd}></div>
		</div>
		
		<!-- Input Area -->
		<div class="p-6 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md border-t border-white/20 dark:border-gray-700/50 shadow-lg">
			<form on:submit={handleFormSubmit} class="flex space-x-4">
				<div class="flex-1">
					<textarea
						bind:this={inputRef}
						bind:value={input}
						on:keydown={handleKeyDown}
						placeholder="Type your message here..."
						disabled={isLoading}
						class="w-full px-6 py-4 border border-gray-200 dark:border-gray-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 placeholder-gray-400 dark:placeholder-gray-500"
						rows="1"
					></textarea>
				</div>
				<button
					type="submit"
					disabled={isLoading || !input.trim()}
					class="group px-6 py-4 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:transform-none"
				>
					{#if isLoading}
						<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
						</svg>
					{:else}
						<svg class="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
						</svg>
					{/if}
				</button>
			</form>
			<p class="text-xs text-gray-500 dark:text-gray-400 mt-3 flex items-center">
				<svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
				</svg>
				Press Enter to send, Shift+Enter for new line
			</p>
		</div>
	</div>
</div>