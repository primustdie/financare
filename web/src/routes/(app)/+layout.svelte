<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '#lib/auth.svelte.js';
	import { enter, enterOnMount } from '#lib/motion.js';
	import Sidebar from '#lib/components/sidebar.svelte';
	import TabBar from '#lib/components/tab-bar.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	let main = $state<HTMLElement>();

	afterNavigate((navigation) => {
		if (navigation.type !== 'enter' && main) enter(main);
	});

	$effect(() => {
		if (auth.status === 'signedOut') goto(resolve('/(auth)/login'));
	});
</script>

{#if auth.status === 'signedIn'}
	<div class="min-h-svh bg-background lg:pl-64">
		<Sidebar />
		<main
			bind:this={main}
			use:enterOnMount
			class="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-10"
		>
			{@render children()}
		</main>
		<TabBar />
	</div>
{/if}
