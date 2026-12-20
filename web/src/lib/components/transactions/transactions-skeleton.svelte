<script lang="ts">
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	let { part }: { part: 'timeline' | 'detail' | 'form' } = $props();
</script>

<div role="status" aria-label="Loading">
	{#if part === 'timeline'}
		<ul>
			{#each [0, 1, 2, 3] as item (item)}
				<li class="flex gap-3">
					<div class="flex w-12 shrink-0 justify-end pt-4">
						<Skeleton class="h-4 w-10" />
					</div>
					<div class="flex flex-col items-center">
						<span class="mt-5 size-2.5 bg-muted"></span>
						<span class="w-px flex-1 bg-border"></span>
					</div>
					<div class="mb-3 flex min-w-0 flex-1 items-center gap-3 border bg-card p-4">
						<Skeleton class="size-12 shrink-0" />
						<div class="flex min-w-0 flex-1 flex-col gap-2">
							<Skeleton class="h-4 w-40 max-w-full" />
							<Skeleton class="h-3 w-24 max-w-full" />
						</div>
						<Skeleton class="hidden h-4 w-32 md:block md:flex-1" />
						<Skeleton class="h-5 w-24" />
					</div>
				</li>
			{/each}
		</ul>
	{:else if part === 'detail'}
		<div class="flex flex-col gap-5">
			<div class="flex flex-col items-center gap-3">
				<Skeleton class="size-16" />
				<Skeleton class="h-6 w-48" />
				<Skeleton class="h-5 w-20" />
				<Skeleton class="h-10 w-56" />
			</div>
			<div class="divide-y border bg-card px-4">
				{#each [0, 1, 2, 3, 4] as item (item)}
					<div class="flex items-center justify-between gap-4 py-3">
						<Skeleton class="h-4 w-20" />
						<Skeleton class="h-4 w-32" />
					</div>
				{/each}
			</div>
			<div class="flex flex-col gap-2">
				<Skeleton class="h-5 w-32" />
				<div class="grid grid-cols-3 gap-3 sm:grid-cols-5">
					<Skeleton class="aspect-square w-full" />
					<Skeleton class="aspect-square w-full" />
				</div>
			</div>
			<div class="grid grid-cols-2 gap-2">
				<Skeleton class="h-11" />
				<Skeleton class="h-11" />
			</div>
		</div>
	{:else}
		<div class="flex flex-col gap-8">
			<div class="grid grid-cols-3 gap-3">
				{#each [0, 1, 2] as item (item)}
					<Skeleton class="h-36" />
				{/each}
			</div>
			<div class="flex flex-col items-center gap-3 py-4">
				<Skeleton class="h-4 w-28" />
				<Skeleton class="h-12 w-56" />
			</div>
			<div class="grid gap-8 sm:grid-cols-2 sm:gap-5">
				{#each [0, 1] as item (item)}
					<div class="flex flex-col gap-3">
						<Skeleton class="h-4 w-16" />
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
