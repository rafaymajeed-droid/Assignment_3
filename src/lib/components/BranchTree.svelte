<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	interface TreeMessage {
		id: string;
		role: 'user' | 'assistant';
		content: string;
		parentId?: string | null;
		versionGroupId?: string;
		versionNumber?: number;
		createdAt?: Date;
		isActive?: boolean;
	}

	export let messages: TreeMessage[] = [];

	const dispatch = createEventDispatcher();

	// Group messages by versionGroupId
	$: groups = (() => {
		const map = new Map<string, TreeMessage[]>();
		for (const m of messages) {
			if (!m.versionGroupId) continue;
			if (!map.has(m.versionGroupId)) map.set(m.versionGroupId, []);
			map.get(m.versionGroupId)!.push(m);
		}
		for (const [, arr] of map) {
			arr.sort((a, b) => (a.versionNumber || 0) - (b.versionNumber || 0));
		}
		return Array.from(map.entries());
	})();

	function switchTo(messageId: string) {
		dispatch('switchVersion', { targetMessageId: messageId });
	}
</script>

<div class="space-y-3 w-96">
	<div class="text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">Branches</div>
	{#if groups.length === 0}
		<div class="text-xs text-gray-400">No branches yet</div>
	{:else}
		<div class="space-y-2">
			{#each groups as [groupId, arr]}
				<div class="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
					<div class="px-3 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center justify-between">
						<span>Group {groupId.slice(0, 6)}</span>
						<span class="text-[10px] text-gray-400">{arr.length} versions</span>
					</div>
					<div class="divide-y divide-gray-100 dark:divide-gray-800">
						{#each arr as m}
							<button
								class="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center justify-between"
								on:click={() => switchTo(m.id)}
								aria-label={`Switch to version ${m.versionNumber}`}
							>
								<span class="truncate">v{m.versionNumber || 1} · {m.role}</span>
								{#if m.isActive}
									<span class="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">active</span>
								{/if}
							</button>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>


