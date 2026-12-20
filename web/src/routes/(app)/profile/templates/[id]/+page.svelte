<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { listTemplates, type Template } from '#lib/api/templates.js';
	import TemplateForm from '#lib/components/profile/template-form.svelte';
	import ProfileSkeleton from '#lib/components/profile/profile-skeleton.svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { Button } from '#lib/components/ui/button/index.js';
	import { onMount } from 'svelte';

	let template = $state<Template | null>(null);
	let message = $state<string | null>(null);

	onMount(async () => {
		try {
			template = (await listTemplates()).find((item) => item.id === page.params.id) ?? null;
			message = template ? null : 'Template not found';
		} catch {
			message = 'Failed to load the template';
		}
	});
</script>

<svelte:head>
	<title>Edit template · Financare</title>
</svelte:head>

{#if template}
	<TemplateForm existing={template} />
{:else if !message}
	<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
		<div class="flex items-center gap-2">
			<Button
				variant="ghost"
				size="icon"
				href={resolve('/(app)/profile/templates')}
				aria-label="Back"
			>
				<ArrowLeft />
			</Button>
			<h1 class="text-xl font-bold">Edit template</h1>
		</div>
		<ProfileSkeleton part="form" />
	</div>
{:else}
	<div class="flex flex-col items-center gap-3">
		<p class="text-muted-foreground">{message}</p>
		<Button variant="outline" href={resolve('/(app)/profile/templates')}>Back</Button>
	</div>
{/if}
