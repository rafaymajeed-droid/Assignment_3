<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { marked } from 'marked';
	import ThemeToggle from '$lib/components/ThemeToggle.svelte';
	import ChatBubble from '$lib/components/ChatBubble.svelte';
	import FileUpload from '$lib/components/FileUpload.svelte';
	import FileAttachment from '$lib/components/FileAttachment.svelte';
	import { clientFileProcessor } from '$lib/clientFileProcessor';
	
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
		versionNumber?: number;
		isEdited?: boolean;
		parentId?: string;
		versionGroupId?: string;
		isActive?: boolean;
		isStreaming?: boolean;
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
	let activeDocumentId: string | null = null;
	
	// File upload state
	let showFileUpload = false;
	let uploadingFile = false;
	let uploadedFiles: Array<{
		id: string;
		fileName: string;
		fileSize: number;
		fileType: string;
		status: 'uploading' | 'processing' | 'completed' | 'error';
		progress: number;
		error?: string;
		documentId?: string;
	}> = [];
	
	// Edit message state
	let editingMessageId: string | null = null;
	let editingContent = '';
	let editingRef: HTMLTextAreaElement | undefined;
	
	// Forking state
	let regeneratingMessageId: string | null = null;
	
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
		messages = []; // Empty messages array - user starts the conversation
		input = '';
		error = '';
	}
	
	// Load a conversation
	async function loadConversation(conversation: Conversation) {
		try {
			selectedConversation = conversation;
			currentConversationId = conversation.id;
			
            const response = await fetch(`/api/conversations/${conversation.id}/messages?t=${Date.now()}`);
			if (!response.ok) {
				throw new Error('Failed to load conversation');
			}
			
            const data = await response.json();
            const apiMessages = (data.messages || []) as any[];
            // Normalize dates from API (strings) into Date objects for UI helpers
            messages = apiMessages.map((m) => ({
                ...m,
                createdAt: m.createdAt ? new Date(m.createdAt) : undefined
            }));
			
			// No welcome message - user starts the conversation
			input = '';
			error = '';
		} catch (err) {
			console.error('Error loading conversation:', err);
			error = err instanceof Error ? err.message : 'Failed to load conversation';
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
					newMessage: userMessage,
					documentId: activeDocumentId
				})
			});
			
			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || 'Failed to get AI response');
			}
			
            // Handle JSON response
            const responseData = await response.json();
            
            if (responseData.success) {
                // Ensure we have a conversation id and selectedConversation
                if (responseData.conversationId && !currentConversationId) {
                    currentConversationId = responseData.conversationId;
                    selectedConversation = {
                        id: currentConversationId as string,
                        title: userMessage.substring(0, 50),
                        createdAt: new Date(),
                        updatedAt: new Date()
                    };
                }
                // Refresh conversations and reload current conversation to get REAL DB IDs
                await loadConversations();
                if (currentConversationId) {
                    await loadConversation({
                        id: currentConversationId as string,
                        title: (selectedConversation && selectedConversation.title) ? selectedConversation.title : 'Chat',
                        createdAt: selectedConversation?.createdAt || new Date(),
                        updatedAt: new Date()
                    });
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
			console.log('[EDIT] No changes detected, skipping PATCH');
			cancelEdit();
			return;
		}
		
        // Optimistic update locally, then call forking PATCH and finally reload
        const previousMessages = [...messages];
        messages[messageIndex] = { ...originalMessage, content: newContent, isEdited: true };
        messages = [...messages];

        // Update the message in the database via forking PATCH, then reload
		try {
			const res = await fetch(`/api/messages/${editingMessageId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: newContent })
            });
			console.log(`[EDIT] PATCH /api/messages/${editingMessageId} ->`, res.status);
            if (!res.ok) {
				const raw = await res.text();
				console.error('[EDIT] PATCH failed:', res.status, raw);
				let parsed: any = null;
				try { parsed = JSON.parse(raw); } catch {}
				throw new Error(parsed?.error || `Edit failed (${res.status})`);
            }

			const editData = await res.json();
			console.log('[EDIT] PATCH ok, editedMessage:', editData?.editedMessage);
            const newUserMessageId: string | undefined = editData?.editedMessage?.id;

            // Immediately regenerate assistant reply for the edited message
            if (newUserMessageId) {
				const regenRes = await fetch(`/api/messages/${newUserMessageId}/regenerate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                });
				console.log(`[REGEN] POST /api/messages/${newUserMessageId}/regenerate ->`, regenRes.status);
				if (!regenRes.ok) {
					const raw = await regenRes.text();
					console.error('[REGEN] POST failed:', regenRes.status, raw);
				} else {
					try { console.log('[REGEN] Response:', await regenRes.clone().json()); } catch {}
				}
            }

            // After editing/forking, reload conversation to reflect active chain
            if (currentConversationId) {
				console.log('[UI] Reloading conversation after edit…');
                await loadConversation({
                    id: currentConversationId as string,
                    title: (selectedConversation && selectedConversation.title) ? selectedConversation.title : 'Chat',
                    createdAt: selectedConversation?.createdAt || new Date(),
                    updatedAt: new Date()
                });
            }
			
		} catch (err) {
			console.error('Error updating message (frontend):', err);
			error = err instanceof Error ? err.message : 'Failed to update message';
            // Revert optimistically updated UI
            messages = previousMessages;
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
            
            if (responseData.success) {
                // After resend, reload the conversation to align with DB state
                if (currentConversationId) {
                    await loadConversation({ 
                        id: currentConversationId as string, 
                        title: (selectedConversation && selectedConversation.title) ? selectedConversation.title : 'Chat',
                        createdAt: selectedConversation?.createdAt || new Date(),
                        updatedAt: new Date()
                    });
                }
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
		gfm: true
	});

	// Function to render markdown content
	function renderMarkdown(content: string): string {
		return marked(content) as string;
	}
	
	// Forking functionality
	async function handleRegenerate(event: CustomEvent) {
		const { messageId } = event.detail;
		// Resolve to the closest ancestor USER message (some older AI messages may have assistant parents)
		function findMessageById(id: string | null | undefined) {
			return messages.find((m) => m.id === id);
		}
		function resolveUserMessageId(startId: string): string | null {
			let node = findMessageById(startId);
			const visited = new Set<string>();
			while (node && !visited.has(node.id)) {
				visited.add(node.id);
				if (node.role === 'user') return node.id;
				node = node.parentId ? findMessageById(node.parentId) : undefined;
			}
			return null;
		}

		const targetUserId = resolveUserMessageId(messageId);
		if (!targetUserId) {
			console.warn('[REGENERATE] Could not resolve user message for', messageId);
			error = 'User message not found';
			return;
		}

		console.log(`[REGENERATE] Starting regenerate for user message: ${targetUserId}`);
		regeneratingMessageId = targetUserId;
		
		try {
			const response = await fetch(`/api/messages/${targetUserId}/regenerate`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				}
			});
			
			console.log(`[REGENERATE] POST /api/messages/${targetUserId}/regenerate ->`, response.status);
			
			if (!response.ok) {
				const errorData = await response.json();
				console.error('[REGENERATE] Failed:', response.status, errorData);
				throw new Error(errorData.error || 'Failed to regenerate response');
			}
			
			const responseData = await response.json();
			console.log('[REGENERATE] Success:', responseData);
			
			if (responseData.success) {
				// Reload conversation to reflect DB state and newest AI reply
				if (currentConversationId) {
					console.log('[REGENERATE] Reloading conversation after regenerate...');
					await loadConversation({
						id: currentConversationId,
						title: selectedConversation?.title || 'Chat',
						createdAt: selectedConversation?.createdAt || new Date(),
						updatedAt: new Date()
					});
				}
			}
		} catch (err) {
			console.error('Regenerate error:', err);
			error = err instanceof Error ? err.message : 'Failed to regenerate response';
		} finally {
			regeneratingMessageId = null;
		}
	}

	async function handleSwitchVersion(event: CustomEvent) {
		const { messageId, direction } = event.detail;
		console.log(`[VERSION] Switching ${direction} for message: ${messageId}`);
		
		try {
			const response = await fetch(`/api/messages/${messageId}/versions`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({ direction })
			});
			
			console.log(`[VERSION] POST /api/messages/${messageId}/versions ->`, response.status);
			
            if (!response.ok) {
                const errorData = await response.json();
                console.error('[VERSION] Failed:', response.status, errorData);
                // Show friendly info for boundary case where no target version exists
                if (errorData && errorData.error === 'Target version not found') {
                    error = 'No more versions in this direction';
                    return;
                }
                throw new Error(errorData.error || 'Failed to switch version');
            }
			
			const responseData = await response.json();
			console.log('[VERSION] Success:', responseData);
			
            if (responseData.success) {
				// Reload the conversation to get updated messages
				if (currentConversationId) {
					console.log('[VERSION] Reloading conversation after version switch...');
					await loadConversation({ 
						id: currentConversationId, 
						title: selectedConversation?.title || 'Chat',
						createdAt: selectedConversation?.createdAt || new Date(),
						updatedAt: new Date()
					});
				}
			}
		} catch (err) {
			console.error('Switch version error:', err);
			error = err instanceof Error ? err.message : 'Failed to switch version';
		}
	}

	function handleCopy(event: CustomEvent) {
		// Copy functionality is handled in the ChatBubble component
		console.log('Message copied:', event.detail.messageId);
	}

	// File upload handlers
	async function handleFileParsed(event: CustomEvent) {
		const { file, parsedFile, fileName, fileSize, fileType } = event.detail;
		
		const fileId = Date.now().toString();
		
		// Add file to uploaded files list
		uploadedFiles = [...uploadedFiles, {
			id: fileId,
			fileName,
			fileSize,
			fileType,
			status: 'processing',
			progress: 0
		}];

		try {
			uploadingFile = true;
			
			// Process the file through the client file processor
			const result = await clientFileProcessor.processFile(file, data.session.user.id);
			
			if (!result.success) {
				throw new Error(result.error || 'Processing failed');
			}
			
			// Update file status
			uploadedFiles = uploadedFiles.map(f => 
				f.id === fileId 
					? { ...f, status: 'completed', progress: 100, documentId: result.documentId }
					: f
			);

			// Set this uploaded document as the active context for the chat
			activeDocumentId = result.documentId ?? null;

			// UX: hide the upload area after a successful upload
			showFileUpload = false;

			// Add a compact file tile message into the chat on the USER side (ChatGPT-style)
			const fileTileMessage: Message = {
				id: `file-${fileId}`,
				role: 'user',
				// Use documentId in versionGroupId to preserve it for rendering links
				versionGroupId: result.documentId,
				content: `[[file:${fileName}|${fileSize}|${fileType}|${result.documentId}]]`,
				createdAt: new Date()
			};
			messages = [...messages, fileTileMessage];

			// Persist the file tile as a message linked to the conversation so it reappears on reload
			if (currentConversationId) {
				try {
					await fetch(`/api/conversations/${currentConversationId}/messages`, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ role: 'user', content: fileTileMessage.content })
					});
				} catch (e) {
					console.warn('Failed to persist file tile message', e);
				}
			}

			// Remove the bottom-left uploaded-files tile once it has been promoted to chat
			uploadedFiles = uploadedFiles.filter(f => f.id !== fileId);
			
		} catch (err) {
			console.error('File processing error:', err);
			
			// Update file status to error
			uploadedFiles = uploadedFiles.map(f => 
				f.id === fileId 
					? { ...f, status: 'error', error: err instanceof Error ? err.message : 'Processing failed' }
					: f
			);
		} finally {
			uploadingFile = false;
		}
	}

	function toggleFileUpload() {
		showFileUpload = !showFileUpload;
	}

	function removeUploadedFile(fileId: string) {
		uploadedFiles = uploadedFiles.filter(f => f.id !== fileId);
	}
	
	// Initialize with empty messages - user starts the conversation
	onMount(() => {
		if (messages.length === 0) {
			messages = []; // Empty - user starts the conversation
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
									alert(`📊 Database Status:\n\nConversations: ${result.conversationCount}\nMessages: ${result.messageCount}\n\nConversation IDs:\n${result.conversations.map((c: any) => c.id).join('\n')}`);
								} else {
									alert(`❌ Error: ${result.error}`);
								}
							} catch (error) {
								alert(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
							}
						}}
						class="p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors duration-200 group"
						title="Check database status"
						aria-label="Check database status"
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
							aria-label="Clear conversations list"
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
										alert(`❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
									}
								}
							}}
							class="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors duration-200 group"
							title="Delete all conversations from database"
							aria-label="Delete all conversations from database"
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
						<div class="w-full h-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
							{data.session.user.name ? data.session.user.name.charAt(0).toUpperCase() : (data.session.user.email || 'U').charAt(0).toUpperCase()}
						</div>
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
			{#if messages.length === 0}
				<!-- Empty State -->
				<div class="flex flex-col items-center justify-center h-full text-center">
					<div class="mb-6">
						<svg class="w-16 h-16 text-gray-400 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
						</svg>
					</div>
					<h3 class="text-xl font-semibold text-gray-900 dark:text-white mb-2">
						Start a New Conversation
					</h3>
					<p class="text-gray-600 dark:text-gray-400 mb-6 max-w-md">
						Begin by typing your first message below. I'm here to help you with any questions or tasks you have!
					</p>
					<div class="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
						<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
						</svg>
						<span>Powered by Gemini AI</span>
					</div>
				</div>
			{:else}
				{#each messages as message, index}
					<ChatBubble
						{message}
						isEditing={editingMessageId === message.id}
						bind:editingContent={editingContent}
						onEdit={() => startEditMessage(message)}
						onSave={saveEdit}
						onCancel={cancelEdit}
						isFirstMessage={index === 0}
						isParentFirst={message.role === 'assistant' && messages.findIndex(m => m.id === message.parentId) === 0}
						on:regenerate={handleRegenerate}
						on:switchVersion={handleSwitchVersion}
						on:copy={handleCopy}
					/>
				{/each}
			{/if}
			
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
			<!-- File Upload Section -->
			{#if showFileUpload}
				<div class="mb-4">
					<FileUpload
						disabled={isLoading || uploadingFile}
						maxFileSize={10 * 1024 * 1024}
						on:fileParsed={handleFileParsed}
					/>
				</div>
			{/if}

			<!-- Uploaded Files Display -->
			{#if uploadedFiles.length > 0}
				<div class="mb-4 space-y-2">
					{#each uploadedFiles as file}
						<div class="flex items-center space-x-2">
							<FileAttachment
								fileName={file.fileName}
								fileSize={file.fileSize}
								fileType={file.fileType}
								status={file.status}
								progress={file.progress}
								error={file.error}
							/>
							{#if file.status === 'completed'}
								<button
									on:click={() => removeUploadedFile(file.id)}
									class="text-gray-400 hover:text-red-500 transition-colors"
									title="Remove file"
									aria-label="Remove file"
								>
									<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
									</svg>
								</button>
							{/if}
						</div>
					{/each}
				</div>
			{/if}

			<form on:submit={handleFormSubmit} class="flex space-x-4">
				<!-- File Upload Toggle Button -->
				<button
					type="button"
					on:click={toggleFileUpload}
					disabled={isLoading || uploadingFile}
					class="flex-shrink-0 px-3 py-4 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
					title={showFileUpload ? 'Hide file upload' : 'Upload file'}
				>
					{#if showFileUpload}
						<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
						</svg>
					{:else}
						<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"></path>
						</svg>
					{/if}
				</button>

				<div class="flex-1">
					<textarea
						bind:this={inputRef}
						bind:value={input}
						on:keydown={handleKeyDown}
						placeholder="Type your message here..."
						disabled={isLoading || uploadingFile}
						class="w-full px-6 py-4 border border-gray-200 dark:border-gray-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none dark:bg-gray-700 dark:text-white bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 placeholder-gray-400 dark:placeholder-gray-500"
						rows="1"
					></textarea>
				</div>
				<button
					type="submit"
					disabled={isLoading || !input.trim() || uploadingFile}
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
				{#if showFileUpload}
					<span class="ml-2 text-blue-600 dark:text-blue-400">• Upload files to add to knowledge base</span>
				{/if}
			</p>
		</div>
	</div>
</div>