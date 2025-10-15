<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';

	interface Document {
		id: string;
		fileName: string;
		fileSize: number;
		mimeType: string;
		status: string;
		createdAt: string;
		processedAt?: string;
		chunkCount: number;
		embeddingCount: number;
	}

	let documents: Document[] = [];
	let loading = true;
	let uploading = false;
	let searchQuery = '';
	let searchResults: any[] = [];
	let searching = false;

	onMount(async () => {
		await loadDocuments();
	});

	async function loadDocuments() {
		try {
			loading = true;
			const response = await fetch('/api/documents');
			const data = await response.json();
			
			if (data.success) {
				documents = data.documents;
			} else {
				console.error('Failed to load documents');
			}
		} catch (error) {
			console.error('Error loading documents:', error);
		} finally {
			loading = false;
		}
	}

	async function handleFileUpload(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		
		if (!file) return;

		// Validate file type
		if (!file.type.startsWith('text/') && !file.name.endsWith('.txt')) {
			alert('Only text files (.txt) are currently supported');
			return;
		}

		// Validate file size (max 10MB)
		const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
		if (file.size > MAX_FILE_SIZE) {
			alert('File size too large. Maximum size is 10MB');
			return;
		}

		try {
			uploading = true;
			const formData = new FormData();
			formData.append('file', file);

			const response = await fetch('/api/documents/upload', {
				method: 'POST',
				body: formData
			});

			const result = await response.json();

			if (result.success) {
				alert(`Document processed successfully!\nChunks: ${result.chunkCount}\nEmbeddings: ${result.embeddingCount}`);
				await loadDocuments(); // Refresh the list
			} else {
				alert('Failed to process document');
			}
		} catch (error) {
			console.error('Upload error:', error);
			alert('Failed to upload document');
		} finally {
			uploading = false;
			target.value = ''; // Clear the input
		}
	}

	async function deleteDocument(documentId: string) {
		if (!confirm('Are you sure you want to delete this document?')) {
			return;
		}

		try {
			const response = await fetch(`/api/documents?id=${documentId}`, {
				method: 'DELETE'
			});

			const result = await response.json();

			if (result.success) {
				await loadDocuments(); // Refresh the list
			} else {
				alert('Failed to delete document');
			}
		} catch (error) {
			console.error('Delete error:', error);
			alert('Failed to delete document');
		}
	}

	async function searchDocuments() {
		if (!searchQuery.trim()) {
			searchResults = [];
			return;
		}

		try {
			searching = true;
			const response = await fetch('/api/documents/search', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					query: searchQuery,
					limit: 10
				})
			});

			const result = await response.json();

			if (result.success) {
				searchResults = result.results;
			} else {
				console.error('Search failed');
				searchResults = [];
			}
		} catch (error) {
			console.error('Search error:', error);
			searchResults = [];
		} finally {
			searching = false;
		}
	}

	function formatFileSize(bytes: number): string {
		if (bytes === 0) return '0 Bytes';
		const k = 1024;
		const sizes = ['Bytes', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
	}

	function formatDate(dateString: string): string {
		return new Date(dateString).toLocaleString();
	}
</script>

<svelte:head>
	<title>Document Management</title>
</svelte:head>

<div class="container mx-auto px-4 py-8">
	<h1 class="text-3xl font-bold mb-8">Document Management</h1>

	<!-- Upload Section -->
	<div class="bg-white rounded-lg shadow-md p-6 mb-8">
		<h2 class="text-xl font-semibold mb-4">Upload Document</h2>
		<div class="flex items-center space-x-4">
			<input
				type="file"
				accept=".txt,text/*"
				on:change={handleFileUpload}
				disabled={uploading}
				class="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
			/>
			{#if uploading}
				<div class="text-blue-600">Processing...</div>
			{/if}
		</div>
		<p class="text-sm text-gray-600 mt-2">
			Currently supports: .txt files (max 10MB)
		</p>
	</div>

	<!-- Search Section -->
	<div class="bg-white rounded-lg shadow-md p-6 mb-8">
		<h2 class="text-xl font-semibold mb-4">Search Documents</h2>
		<div class="flex space-x-4">
			<input
				type="text"
				bind:value={searchQuery}
				placeholder="Enter search query..."
				class="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
			/>
			<button
				on:click={searchDocuments}
				disabled={searching || !searchQuery.trim()}
				class="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
			>
				{#if searching}
					Searching...
				{:else}
					Search
				{/if}
			</button>
		</div>

		{#if searchResults.length > 0}
			<div class="mt-6">
				<h3 class="text-lg font-medium mb-4">Search Results</h3>
				<div class="space-y-4">
					{#each searchResults as result}
						<div class="border border-gray-200 rounded-lg p-4">
							<div class="flex justify-between items-start mb-2">
								<h4 class="font-medium text-blue-600">{result.fileName}</h4>
								<span class="text-sm text-gray-500">Similarity: {(result.similarity * 100).toFixed(1)}%</span>
							</div>
							<p class="text-gray-700 text-sm mb-2">Chunk {result.chunkIndex + 1}</p>
							<p class="text-gray-600 text-sm bg-gray-50 p-3 rounded">{result.chunkContent}</p>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</div>

	<!-- Documents List -->
	<div class="bg-white rounded-lg shadow-md p-6">
		<h2 class="text-xl font-semibold mb-4">Your Documents</h2>
		
		{#if loading}
			<div class="text-center py-8">
				<div class="text-gray-500">Loading documents...</div>
			</div>
		{:else if documents.length === 0}
			<div class="text-center py-8">
				<div class="text-gray-500">No documents uploaded yet.</div>
			</div>
		{:else}
			<div class="overflow-x-auto">
				<table class="min-w-full divide-y divide-gray-200">
					<thead class="bg-gray-50">
						<tr>
							<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">File</th>
							<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Size</th>
							<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
							<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Chunks</th>
							<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Embeddings</th>
							<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
							<th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
						</tr>
					</thead>
					<tbody class="bg-white divide-y divide-gray-200">
						{#each documents as doc}
							<tr>
								<td class="px-6 py-4 whitespace-nowrap">
									<div class="text-sm font-medium text-gray-900">{doc.fileName}</div>
									<div class="text-sm text-gray-500">{doc.mimeType}</div>
								</td>
								<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{formatFileSize(doc.fileSize)}
								</td>
								<td class="px-6 py-4 whitespace-nowrap">
									<span class="inline-flex px-2 py-1 text-xs font-semibold rounded-full {
										doc.status === 'processed' ? 'bg-green-100 text-green-800' :
										doc.status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
										doc.status === 'error' ? 'bg-red-100 text-red-800' :
										'bg-gray-100 text-gray-800'
									}">
										{doc.status}
									</span>
								</td>
								<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{doc.chunkCount}
								</td>
								<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
									{doc.embeddingCount}
								</td>
								<td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
									{formatDate(doc.createdAt)}
								</td>
								<td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
									<button
										on:click={() => deleteDocument(doc.id)}
										class="text-red-600 hover:text-red-900"
									>
										Delete
									</button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</div>
</div>
