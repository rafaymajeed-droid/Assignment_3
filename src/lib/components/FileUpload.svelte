<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { FileParser } from '$lib/fileParser';

	const dispatch = createEventDispatcher();

	export let disabled = false;
	export let maxFileSize = 10 * 1024 * 1024; // 10MB default

	let fileInput: HTMLInputElement;
	let isDragOver = false;
	let isUploading = false;
	let uploadProgress = 0;
	let error = '';

const supportedTypes = FileParser.getSupportedTypes();
const acceptTypes = 'text/plain';

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		isDragOver = true;
	}

	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		isDragOver = false;
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		isDragOver = false;

		const files = event.dataTransfer?.files;
		if (files && files.length > 0) {
			handleFile(files[0]);
		}
	}

	function handleFileSelect(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		if (file) {
			handleFile(file);
		}
	}

	async function handleFile(file: File) {
		if (disabled || isUploading) return;

		// Validate file type (strict .txt only)
		if (!(file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt'))) {
			error = 'Only .txt files are supported';
			return;
		}

		// Validate file size
		if (file.size > maxFileSize) {
			error = `File too large. Maximum size: ${Math.round(maxFileSize / (1024 * 1024))}MB`;
			return;
		}

		try {
			isUploading = true;
			error = '';
			uploadProgress = 0;

			// Simulate progress
			const progressInterval = setInterval(() => {
				if (uploadProgress < 90) {
					uploadProgress += Math.random() * 10;
				}
			}, 200);

			// Parse the file
			const parsedFile = await FileParser.parseFile(file);
			
			clearInterval(progressInterval);
			uploadProgress = 100;

			// Dispatch the parsed file
			dispatch('fileParsed', {
				file,
				parsedFile,
				fileName: file.name,
				fileSize: file.size,
				fileType: FileParser.getFileTypeDescription(file)
			});

			// Reset after a short delay
			setTimeout(() => {
				isUploading = false;
				uploadProgress = 0;
				if (fileInput) {
					fileInput.value = '';
				}
			}, 1000);

		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to process file';
			isUploading = false;
			uploadProgress = 0;
		}
	}

	function formatFileSize(bytes: number): string {
		if (bytes === 0) return '0 Bytes';
		const k = 1024;
		const sizes = ['Bytes', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
	}
</script>

<div class="file-upload-container">
	<!-- Hidden file input -->
	<input
		bind:this={fileInput}
		type="file"
		accept={acceptTypes}
		on:change={handleFileSelect}
		class="hidden"
		{disabled}
	/>

	<!-- Upload area -->
	<div
		class="upload-area"
		class:drag-over={isDragOver}
		class:disabled={disabled || isUploading}
		on:dragover={handleDragOver}
		on:dragleave={handleDragLeave}
		on:drop={handleDrop}
		on:click={() => !disabled && !isUploading && fileInput?.click()}
		role="button"
		tabindex="0"
		on:keydown={(e) => {
			if (e.key === 'Enter' || e.key === ' ') {
				e.preventDefault();
				if (!disabled && !isUploading) {
					fileInput?.click();
				}
			}
		}}
	>
		{#if isUploading}
			<!-- Upload progress -->
			<div class="upload-progress">
				<svg class="progress-circle" viewBox="0 0 36 36">
					<path
						class="circle-bg"
						d="M18 2.0845
							a 15.9155 15.9155 0 0 1 0 31.831
							a 15.9155 15.9155 0 0 1 0 -31.831"
					/>
					<path
						class="circle-progress"
						stroke-dasharray="{uploadProgress}, 100"
						d="M18 2.0845
							a 15.9155 15.9155 0 0 1 0 31.831
							a 15.9155 15.9155 0 0 1 0 -31.831"
					/>
				</svg>
				<div class="progress-text">
					<div class="progress-percentage">{Math.round(uploadProgress)}%</div>
					<div class="progress-label">Processing file...</div>
				</div>
			</div>
		{:else}
			<!-- Upload prompt -->
			<div class="upload-prompt">
				<svg class="upload-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
				</svg>
				<div class="upload-text">
					<div class="upload-title">Upload Document</div>
					<div class="upload-subtitle">
						Drag & drop a file here or click to browse
					</div>
					<div class="upload-types">Supported: .txt</div>
					<div class="upload-limit">
						Max size: {Math.round(maxFileSize / (1024 * 1024))}MB
					</div>
				</div>
			</div>
		{/if}
	</div>

	<!-- Error message -->
	{#if error}
		<div class="error-message">
			<svg class="error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
			</svg>
			<span>{error}</span>
		</div>
	{/if}
</div>

<style>
	.file-upload-container {
		@apply w-full;
	}

	.upload-area {
		@apply relative border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl p-6 text-center cursor-pointer transition-all duration-300 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-900/20;
	}

	.upload-area.drag-over {
		@apply border-blue-500 dark:border-blue-400 bg-blue-50 dark:bg-blue-900/30;
	}

	.upload-area.disabled {
		@apply cursor-not-allowed opacity-50;
	}

	.upload-prompt {
		@apply flex flex-col items-center space-y-3;
	}

	.upload-icon {
		@apply w-12 h-12 text-gray-400 dark:text-gray-500;
	}

	.upload-text {
		@apply space-y-1;
	}

	.upload-title {
		@apply text-lg font-medium text-gray-900 dark:text-gray-100;
	}

	.upload-subtitle {
		@apply text-sm text-gray-600 dark:text-gray-400;
	}

	.upload-types {
		@apply text-xs text-gray-500 dark:text-gray-500 font-mono;
	}

	.upload-limit {
		@apply text-xs text-gray-400 dark:text-gray-600;
	}

	.upload-progress {
		@apply flex items-center justify-center space-x-4;
	}

	.progress-circle {
		@apply w-16 h-16 transform -rotate-90;
	}

	.circle-bg {
		@apply fill-none stroke-gray-200 dark:stroke-gray-700;
		stroke-width: 2;
	}

	.circle-progress {
		@apply fill-none stroke-blue-500;
		stroke-width: 2;
		stroke-linecap: round;
		transition: stroke-dasharray 0.3s ease;
	}

	.progress-text {
		@apply text-center;
	}

	.progress-percentage {
		@apply text-lg font-semibold text-blue-600 dark:text-blue-400;
	}

	.progress-label {
		@apply text-sm text-gray-600 dark:text-gray-400;
	}

	.error-message {
		@apply flex items-center space-x-2 mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-800 dark:text-red-200 text-sm;
	}

	.error-icon {
		@apply w-5 h-5 flex-shrink-0;
	}
</style>
