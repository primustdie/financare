<script lang="ts">
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	let { part }: { part: 'list' | 'detail' | 'form' } = $props();
</script>

<div role="status" aria-label="Loading">
	{#if part === 'list'}
		<ul class="grid items-start gap-3 md:grid-cols-2">
			{#each [0, 1, 2, 3] as item (item)}
				<li class="flex flex-col gap-3 border bg-card p-4">
					<div class="flex items-center justify-between gap-3">
						<div class="flex items-center gap-2">
							<Skeleton class="h-5 w-36" />
							<Skeleton class="h-5 w-16" />
						</div>
						<Skeleton class="h-5 w-24" />
					</div>
					<Skeleton class="h-4 w-48 max-w-full" />
					<Skeleton class="h-4 w-28" />
				</li>
			{/each}
		</ul>
	{:else if part === 'detail'}
		<div class="flex flex-col gap-5">
			<div class="flex flex-col gap-3 border bg-card p-5">
				<div class="flex items-center gap-2">
					<Skeleton class="h-5 w-16" />
					<Skeleton class="h-5 w-20" />
				</div>
				<Skeleton class="h-9 w-48" />
				<Skeleton class="h-4 w-40" />
			</div>
			<div class="divide-y border bg-card px-4">
				{#each [0, 1, 2, 3] as item (item)}
					<div class="flex items-center justify-between gap-4 py-3">
						<Skeleton class="h-4 w-20" />
						<Skeleton class="h-4 w-32" />
					</div>
				{/each}
			</div>
			<div class="grid grid-cols-2 gap-2">
				<Skeleton class="h-11" />
				<Skeleton class="h-11" />
			</div>
		</div>
	{:else}
		<div class="flex flex-col gap-8">
			<div class="grid grid-cols-2 gap-2">
				<Skeleton class="h-11" />
				<Skeleton class="h-11" />
			</div>
			<div class="grid gap-8 sm:grid-cols-2 sm:gap-5">
				{#each [0, 1, 2, 3] as item (item)}
					<div class="flex flex-col gap-3">
						<Skeleton class="h-4 w-20" />
						<Skeleton class="h-11 w-full" />
					</div>
				{/each}
			</div>
			<div class="flex flex-col gap-3">
				<Skeleton class="h-4 w-24" />
				<div class="flex flex-wrap gap-2">
					{#each [0, 1, 2] as item (item)}
						<Skeleton class="h-8 w-28" />
					{/each}
				</div>
			</div>
			<Skeleton class="h-11 w-full" />
		</div>
	{/if}
</div>
