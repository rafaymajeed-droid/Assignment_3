<script lang="ts">
	export let fileName: string;
	export let fileSize: number;
	export let fileType: string;
export let status: 'uploading' | 'processing' | 'completed' | 'error' | 'ready' = 'completed';
	export let progress = 0;
	export let error: string | undefined = undefined;

	function formatFileSize(bytes: number): string {
		if (bytes === 0) return '0 Bytes';
		const k = 1024;
		const sizes = ['Bytes', 'KB', 'MB', 'GB'];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
	}

	function getFileIcon(fileType: string): string {
		if (fileType.includes('PDF')) return '📄';
		if (fileType.includes('Word')) return '📝';
		if (fileType.includes('PowerPoint')) return '📊';
		if (fileType.includes('Text')) return '📄';
		return '📎';
	}

	function getStatusColor(status: string): string {
    switch (status) {
			case 'uploading':
			case 'processing':
				return 'text-blue-600 dark:text-blue-400';
			case 'completed':
				return 'text-green-600 dark:text-green-400';
        case 'ready':
            return 'text-green-600 dark:text-green-400';
			case 'error':
				return 'text-red-600 dark:text-red-400';
			default:
				return 'text-gray-600 dark:text-gray-400';
		}
	}

	function getStatusText(status: string): string {
    switch (status) {
			case 'uploading':
				return 'Uploading...';
			case 'processing':
				return 'Processing...';
			case 'completed':
				return 'Ready';
        case 'ready':
            return 'Ready';
			case 'error':
				return 'Error';
			default:
				return 'Unknown';
		}
	}
</script>

<div class="file-attachment">
	<div class="file-icon">
		<span class="text-2xl">{getFileIcon(fileType)}</span>
	</div>
	
	<div class="file-info">
		<div class="file-name" title={fileName}>
			{fileName}
		</div>
		<div class="file-details">
			<span class="file-size">{formatFileSize(fileSize)}</span>
			<span class="file-separator">•</span>
			<span class="file-type">{fileType}</span>
		</div>
	</div>

	<div class="file-status">
		{#if status === 'uploading' || status === 'processing'}
			<div class="status-indicator">
				<div class="progress-bar">
					<div class="progress-fill" style="width: {progress}%"></div>
				</div>
				<span class="status-text {getStatusColor(status)}">
					{getStatusText(status)}
				</span>
			</div>
		{:else if status === 'completed'}
			<div class="status-indicator">
				<svg class="status-icon {getStatusColor(status)}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
				</svg>
				<span class="status-text {getStatusColor(status)}">
					{getStatusText(status)}
				</span>
			</div>
		{:else if status === 'error'}
			<div class="status-indicator">
				<svg class="status-icon {getStatusColor(status)}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
				</svg>
				<span class="status-text {getStatusColor(status)}">
					{getStatusText(status)}
				</span>
			</div>
		{/if}
	</div>

	{#if error}
		<div class="error-message">
			{error}
		</div>
	{/if}
</div>

<style>
	.file-attachment {
		@apply flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 max-w-sm;
	}

	.file-icon {
		@apply flex-shrink-0;
	}

	.file-info {
		@apply flex-1 min-w-0;
	}

	.file-name {
		@apply text-sm font-medium text-gray-900 dark:text-gray-100 truncate;
	}

	.file-details {
		@apply text-xs text-gray-500 dark:text-gray-400 flex items-center space-x-1;
	}

	.file-separator {
		@apply text-gray-400;
	}

	.file-status {
		@apply flex-shrink-0;
	}

	.status-indicator {
		@apply flex items-center space-x-2;
	}

	.progress-bar {
		@apply w-16 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden;
	}

	.progress-fill {
		@apply h-full bg-blue-500 transition-all duration-300;
	}

	.status-icon {
		@apply w-4 h-4;
	}

	.status-text {
		@apply text-xs font-medium;
	}

	.error-message {
		@apply mt-2 text-xs text-red-600 dark:text-red-400;
	}
</style>
