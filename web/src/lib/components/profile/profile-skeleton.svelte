<script lang="ts">
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	let { part }: { part: 'rows' | 'cards' | 'accounts' | 'form' } = $props();
</script>

<div role="status" aria-label="Loading">
	{#if part === 'rows'}
		<ul class="divide-y divide-border border border-border bg-card">
			{#each [0, 1, 2, 3, 4, 5] as item (item)}
				<li class="flex items-center gap-3 px-4 py-3">
					<Skeleton class="size-10 shrink-0" />
					<Skeleton class="h-4 w-40 max-w-full" />
				</li>
			{/each}
		</ul>
	{:else if part === 'cards'}
		<ul class="flex flex-col gap-3">
			{#each [0, 1, 2] as item (item)}
				<li class="flex flex-col gap-3 border border-border bg-card p-4">
					<div class="flex items-center justify-between gap-3">
						<div class="flex flex-col gap-2">
							<Skeleton class="h-5 w-40" />
							<Skeleton class="h-3 w-52 max-w-full" />
						</div>
						<Skeleton class="h-5 w-24" />
					</div>
					<div class="flex gap-2">
						<Skeleton class="h-9 flex-1" />
						<Skeleton class="h-9 flex-1" />
					</div>
				</li>
			{/each}
		</ul>
	{:else if part === 'accounts'}
		<div class="flex flex-col gap-6">
			<div class="flex flex-col gap-3 border border-border bg-card p-5">
				<Skeleton class="h-4 w-24" />
				<Skeleton class="h-9 w-48" />
			</div>
			<ul class="flex flex-col gap-3">
				{#each [0, 1, 2] as item (item)}
					<li class="flex items-center gap-3 border border-border bg-card p-4">
						<Skeleton class="size-5 shrink-0" />
						<div class="flex flex-1 flex-col gap-2">
							<Skeleton class="h-4 w-32" />
							<Skeleton class="h-3 w-24" />
						</div>
						<Skeleton class="h-5 w-24" />
					</li>
				{/each}
			</ul>
		</div>
	{:else}
		<div class="flex flex-col gap-8">
			{#each [0, 1, 2] as item (item)}
				<div class="flex flex-col gap-3">
					<Skeleton class="h-4 w-24" />
					<Skeleton class="h-11 w-full" />
				</div>
			{/each}
			<Skeleton class="h-11 w-full" />
		</div>
	{/if}
</div>
