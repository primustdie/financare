<script lang="ts">
	import './layout.css';
	import favicon from '#lib/assets/favicon.svg';
	import { auth } from '#lib/auth.svelte.js';
	import { pressFeedback } from '#lib/motion.js';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { ModeWatcher } from 'mode-watcher';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		auth.restore();
		return pressFeedback();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Financare</title>
</svelte:head>

<ModeWatcher />
<Toaster position="bottom-center" />
{@render children()}
