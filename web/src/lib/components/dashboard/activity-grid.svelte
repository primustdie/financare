<script lang="ts">
	import { getActivity, type ActivityDay } from '#lib/api/reports.js';
	import { buildGrid, startKeyOf, WEEKS } from '#lib/activity.js';
	import { auth } from '#lib/auth.svelte.js';
	import HomeSkeleton from '#lib/components/dashboard/home-skeleton.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { dayKeyOf, formatDayKey } from '#lib/plan-projection.js';
	import { onMount, tick } from 'svelte';

	const LEVELS = [
		'bg-muted',
		'bg-foreground/25',
		'bg-foreground/50',
		'bg-foreground/75',
		'bg-foreground'
	];

	let days = $state<ActivityDay[] | null>(null);
	let loading = $state(true);
	let scroller = $state<HTMLDivElement>();

	let today = $derived(dayKeyOf({ date: new Date(), timeZone: auth.user?.timezone }));
	let grid = $derived(days ? buildGrid({ today, days }) : null);

	onMount(async () => {
		try {
			days = await getActivity({ from: startKeyOf(today), to: today });
			await tick();
			if (scroller) scroller.scrollLeft = scroller.scrollWidth;
		} catch {
			days = null;
		} finally {
			loading = false;
		}
	});

	const label = (count: number, key: string) =>
		`${count === 0 ? 'No transactions' : `${count} ${count === 1 ? 'transaction' : 'transactions'}`} on ${formatDayKey(key)}`;
</script>

{#if grid}
	<Card.Root class="gap-3">
		<Card.Header>
			<Card.Title class="text-xl font-bold">Activity</Card.Title>
			<Card.Description>
				{grid.total}
				{grid.total === 1 ? 'transaction' : 'transactions'} on {grid.activeDays}
				{grid.activeDays === 1 ? 'day' : 'days'} in the last year
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-3">
			<div bind:this={scroller} class="overflow-x-auto pb-1">
				<div class="flex min-w-190 flex-col gap-1.5">
					<div
						class="grid text-xs text-muted-foreground"
						style:grid-template-columns="repeat({WEEKS}, minmax(0, 1fr))"
					>
						{#each grid.months as month (month.week)}
							<span
								class="overflow-visible whitespace-nowrap"
								style:grid-column="{month.week + 1} / span 3"
							>
								{month.label}
							</span>
						{/each}
					</div>
					<div
						class="grid grid-flow-col grid-rows-7 gap-0.75"
						style:grid-template-columns="repeat({WEEKS}, minmax(0, 1fr))"
					>
						{#each grid.cells as cell, index (index)}
							{#if cell}
								<div
									class={['aspect-square', LEVELS[cell.level]]}
									title={label(cell.count, cell.key)}
									role="img"
									aria-label={label(cell.count, cell.key)}
								></div>
							{:else}
								<div class="aspect-square"></div>
							{/if}
						{/each}
					</div>
				</div>
			</div>
			<div class="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
				Less
				{#each LEVELS as level (level)}
					<span class={['size-3', level]}></span>
				{/each}
				More
			</div>
		</Card.Content>
	</Card.Root>
{:else if loading}
	<HomeSkeleton part="activity" />
{/if}
