<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	let { part }: { part: 'accounts' | 'activity' | 'summary' } = $props();
</script>

<div role="status" aria-label="Loading">
	{#if part === 'accounts'}
		<div class="grid gap-6 lg:grid-cols-2 lg:gap-3">
			<Card.Root class="justify-between">
				<Card.Header class="flex flex-col gap-3">
					<Skeleton class="h-4 w-24" />
					<Skeleton class="h-9 w-48" />
				</Card.Header>
				<Card.Content class="flex gap-2">
					<Skeleton class="h-11 flex-1" />
					<Skeleton class="h-11 flex-1" />
				</Card.Content>
			</Card.Root>
			<div class="grid gap-3 sm:grid-cols-2">
				{#each [0, 1] as item (item)}
					<div class="flex flex-col gap-4 bg-muted/50 p-5">
						<Skeleton class="size-11 bg-muted" />
						<div class="flex flex-col gap-2">
							<Skeleton class="h-4 w-28 bg-muted" />
							<Skeleton class="h-3 w-20 bg-muted" />
						</div>
						<Skeleton class="h-5 w-32 bg-muted" />
					</div>
				{/each}
			</div>
		</div>
	{:else if part === 'summary'}
		<div class="flex flex-col gap-6">
			<Card.Root class="gap-3">
				<Card.Header class="flex justify-center">
					<Skeleton class="h-6 w-40" />
				</Card.Header>
				<Card.Content class="grid gap-4 lg:grid-cols-2 lg:gap-6">
					<div class="flex flex-col gap-3">
						<Skeleton class="h-5 w-24" />
						<div class="grid grid-cols-2 gap-3">
							{#each [0, 1, 2, 3] as item (item)}
								<div class="flex flex-col gap-2">
									<Skeleton class="h-4 w-16" />
									<Skeleton class="h-5 w-28" />
								</div>
							{/each}
						</div>
					</div>
					<div class="flex flex-col gap-3">
						<Skeleton class="h-5 w-32" />
						<div class="grid grid-cols-2 gap-3">
							{#each [0, 1] as item (item)}
								<div class="flex flex-col gap-2">
									<Skeleton class="h-4 w-16" />
									<Skeleton class="h-5 w-28" />
								</div>
							{/each}
						</div>
					</div>
				</Card.Content>
			</Card.Root>
			<div class="flex flex-col gap-3">
				<div class="flex items-center justify-between">
					<Skeleton class="h-7 w-52" />
					<Skeleton class="h-5 w-14" />
				</div>
				<ul class="divide-y border bg-card">
					{#each [0, 1, 2, 3, 4] as item (item)}
						<li class="flex items-center gap-3 p-4">
							<Skeleton class="size-12 shrink-0" />
							<div class="flex min-w-0 flex-1 flex-col gap-2">
								<Skeleton class="h-4 w-40 max-w-full" />
								<Skeleton class="h-3 w-28 max-w-full" />
							</div>
							<Skeleton class="hidden h-4 w-32 md:block md:flex-1" />
							<Skeleton class="h-5 w-24" />
						</li>
					{/each}
				</ul>
			</div>
		</div>
	{:else if part === 'activity'}
		<Card.Root class="gap-3">
			<Card.Header>
				<Skeleton class="h-6 w-24" />
			</Card.Header>
			<Card.Content>
				<Skeleton class="h-28 w-full" />
			</Card.Content>
		</Card.Root>
	{/if}
</div>
