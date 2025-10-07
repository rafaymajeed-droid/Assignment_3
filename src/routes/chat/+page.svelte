<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	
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
			const response = await fetch('/api/conversations');
			if (response.ok) {
				const data = await response.json();
				conversations = data.conversations || [];
			}
		} catch (err) {
			console.error('Error loading conversations:', err);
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

<div class="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
	<!-- Sidebar -->
	<div class="flex flex-col w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
		<!-- Header -->
		<div class="p-4 border-b border-gray-200 dark:border-gray-700">
			<div class="flex items-center justify-between">
				<h1 class="text-lg font-semibold">AI Chat</h1>
				<button
					on:click={startNewChat}
					class="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
				>
					New Chat
				</button>
			</div>
		</div>
		
		<!-- Conversations List -->
		<div class="flex-1 overflow-y-auto p-4">
			<h2 class="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3">Recent Conversations</h2>
			{#if conversations.length === 0}
				<p class="text-sm text-gray-500 dark:text-gray-400">No conversations yet. Start a new chat!</p>
			{:else}
				<div class="space-y-2">
					{#each conversations as conversation}
						<button
							on:click={() => loadConversation(conversation)}
							class="w-full text-left p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors
								{selectedConversation?.id === conversation.id ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800' : ''}"
						>
							<div class="font-medium text-sm truncate">{conversation.title}</div>
							<div class="text-xs text-gray-500 dark:text-gray-400 mt-1">
								{new Date(conversation.updatedAt).toLocaleDateString()}
							</div>
						</button>
					{/each}
				</div>
			{/if}
		</div>
		
		<!-- User Info -->
		<div class="p-4 border-t border-gray-200 dark:border-gray-700">
			<div class="flex items-center space-x-3">
				<div class="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
					{data.session.user.name ? data.session.user.name.charAt(0).toUpperCase() : data.session.user.email.charAt(0).toUpperCase()}
				</div>
				<div class="flex-1 min-w-0">
					<div class="text-sm font-medium truncate">{data.session.user.name || data.session.user.email}</div>
					<div class="text-xs text-gray-500 dark:text-gray-400">Online</div>
				</div>
			</div>
		</div>
	</div>
	
	<!-- Main Chat Area -->
	<div class="flex-1 flex flex-col">
		<!-- Header -->
		<header class="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
			<div class="flex items-center space-x-3">
				<div class="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
					<svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
					</svg>
				</div>
				<div>
					<h1 class="text-lg font-semibold">AI Chat</h1>
					<p class="text-sm text-gray-500 dark:text-gray-400">Powered by Gemini AI</p>
				</div>
			</div>
			<div class="flex items-center space-x-4">
				<span class="text-sm text-gray-600 dark:text-gray-400">Welcome, {data.session.user.name || data.session.user.email}</span>
				<a href="/dashboard" class="text-blue-600 hover:text-blue-700 text-sm">← Back to Dashboard</a>
			</div>
		</header>
		
		<!-- Messages -->
		<div class="flex-1 overflow-y-auto p-4 space-y-4">
			{#each messages as message}
				<div class="flex {message.role === 'user' ? 'justify-end' : 'justify-start'}">
					<div class="flex max-w-3xl {message.role === 'user' ? 'flex-row-reverse' : 'flex-row'} space-x-3">
						<!-- Avatar -->
						<div class="flex-shrink-0">
							{#if message.role === 'assistant'}
								<div class="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
									<svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
									</svg>
								</div>
							{:else}
								<div class="w-8 h-8 bg-gray-500 rounded-full flex items-center justify-center">
									<span class="text-white text-sm font-medium">
										{data.session.user.name ? data.session.user.name.charAt(0).toUpperCase() : data.session.user.email.charAt(0).toUpperCase()}
									</span>
								</div>
							{/if}
						</div>
						
						<!-- Message Content -->
						<div class="bg-white dark:bg-gray-800 rounded-lg px-4 py-2 shadow-sm border border-gray-200 dark:border-gray-700 group relative">
							{#if message.role === 'user' && editingMessageId === message.id}
								<!-- Edit Mode -->
								<div class="space-y-2">
									<textarea
										bind:this={editingRef}
										bind:value={editingContent}
										on:keydown={handleEditKeyDown}
										class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white text-sm"
										rows="3"
									></textarea>
									<div class="flex space-x-2">
										<button
											on:click={saveEdit}
											disabled={!editingContent.trim()}
											class="px-3 py-1 bg-blue-600 text-white rounded text-xs hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
										>
											Save
										</button>
										<button
											on:click={cancelEdit}
											class="px-3 py-1 bg-gray-500 text-white rounded text-xs hover:bg-gray-600"
										>
											Cancel
										</button>
									</div>
								</div>
							{:else}
								<!-- Normal Message Display -->
								<p class="text-sm whitespace-pre-wrap">{message.content}</p>
								
								<!-- Edit Button (only for user messages) -->
								{#if message.role === 'user' && message.id !== 'welcome'}
									<button
										on:click={() => startEditMessage(message)}
										class="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
										title="Edit message"
										aria-label="Edit message"
									>
										<svg class="w-3 h-3 text-gray-500 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
										</svg>
									</button>
								{/if}
							{/if}
						</div>
					</div>
				</div>
			{/each}
			
			<!-- Loading indicator -->
			{#if isLoading}
				<div class="flex justify-start">
					<div class="flex max-w-3xl flex-row space-x-3">
						<div class="flex-shrink-0">
							<div class="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
								<svg class="w-4 h-4 text-white animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
								</svg>
							</div>
						</div>
						<div class="bg-white dark:bg-gray-800 rounded-lg px-4 py-2 shadow-sm border border-gray-200 dark:border-gray-700">
							<p class="text-sm text-gray-500 dark:text-gray-400">AI is thinking...</p>
						</div>
					</div>
				</div>
			{/if}
			
			<!-- Error message -->
			{#if error}
				<div class="flex justify-center">
					<div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-4 py-3 max-w-md">
						<div class="flex items-center">
							<svg class="w-5 h-5 text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
		<div class="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
			<form on:submit={handleFormSubmit} class="flex space-x-3">
				<div class="flex-1">
					<textarea
						bind:this={inputRef}
						bind:value={input}
						on:keydown={handleKeyDown}
						placeholder="Enter a message..."
						disabled={isLoading}
						class="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white"
						rows="1"
					></textarea>
				</div>
				<button
					type="submit"
					disabled={isLoading || !input.trim()}
					class="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{#if isLoading}
						<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
						</svg>
					{:else}
						<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
						</svg>
					{/if}
				</button>
			</form>
			<p class="text-xs text-gray-500 dark:text-gray-400 mt-2">Press Enter to send, Shift+Enter for new line</p>
		</div>
	</div>
</div>