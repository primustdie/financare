<script lang="ts">
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	let { part }: { part: 'period' | 'trend' } = $props();
</script>

<div role="status" aria-label="Loading" class="contents">
	{#if part === 'period'}
		<section class="flex flex-col gap-3">
			<h2 class="text-lg font-semibold">Summary</h2>
			<div class="grid grid-cols-2 gap-3 md:grid-cols-3">
				{#each [0, 1, 2] as item (item)}
					<div class="flex flex-col gap-2 border bg-card p-4 last:col-span-2 md:last:col-span-1">
						<Skeleton class="h-4 w-16" />
						<Skeleton class="h-6 w-28" />
						<Skeleton class="h-3 w-24" />
					</div>
				{/each}
			</div>
		</section>
		<section class="flex flex-col gap-3">
			<h2 class="text-lg font-semibold">Outcome by category</h2>
			<div class="flex flex-col items-center gap-5 border bg-card p-5 md:flex-row">
				<Skeleton class="size-52 shrink-0 rounded-full" />
				<ul class="flex w-full min-w-0 flex-col gap-3">
					{#each [0, 1, 2, 3] as item (item)}
						<li class="flex items-center gap-3">
							<Skeleton class="size-3 shrink-0" />
							<Skeleton class="h-4 flex-1" />
							<Skeleton class="h-4 w-10" />
							<Skeleton class="h-4 w-20" />
						</li>
					{/each}
				</ul>
			</div>
		</section>
	{:else}
		<div class="flex flex-col gap-4 border bg-card p-5">
			<div class="flex items-center justify-between gap-3">
				<div class="flex gap-4">
					<Skeleton class="h-4 w-20" />
					<Skeleton class="h-4 w-20" />
				</div>
				<Skeleton class="h-8 w-32" />
			</div>
			<Skeleton class="h-64 w-full" />
		</div>
	{/if}
</div>
