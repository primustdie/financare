<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import {
		getOneTimePlan,
		getRecurringPlan,
		type OneTimePlan,
		type RecurringPlan
	} from '#lib/api/plans.js';
	import PlansSkeleton from '#lib/components/plans/plans-skeleton.svelte';
	import PlanForm from '#lib/components/plans/plan-form.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { onMount } from 'svelte';

	let recurringPlan = $state<RecurringPlan>();
	let oneTimePlan = $state<OneTimePlan>();
	let failed = $state(false);

	const load = async () => {
		failed = false;
		try {
			if (page.params.kind === 'one-time') oneTimePlan = await getOneTimePlan(page.params.id!);
			else recurringPlan = await getRecurringPlan(page.params.id!);
		} catch {
			failed = true;
		}
	};

	onMount(load);
</script>

{#if recurringPlan || oneTimePlan}
	<PlanForm {recurringPlan} {oneTimePlan} />
{:else if failed}
	<div class="flex flex-col items-center gap-3 rounded-none border p-6">
		<p class="text-muted-foreground">Failed to load the plan</p>
		<Button variant="outline" size="sm" onclick={load}>Try again</Button>
	</div>
{:else}
	<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
		<div class="flex items-center gap-2">
			<Button
				variant="ghost"
				size="icon"
				href={`${resolve('/(app)/plans/[kind]/[id]', { kind: page.params.kind!, id: page.params.id! })}`}
				aria-label="Back"
			>
				<ArrowLeft />
			</Button>
			<h1 class="text-xl font-bold">Edit plan</h1>
		</div>
		<PlansSkeleton part="form" />
	</div>
{/if}
