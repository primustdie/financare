<script lang="ts">
	import { page } from '$app/state';
	import { isActive, NAV } from '#lib/nav.js';
	import { HugeiconsIcon } from '@hugeicons/svelte';
</script>

<nav
	aria-label="Main"
	class="fixed lg:hidden bottom-[calc(env(safe-area-inset-bottom)+1rem)] left-1/2 z-50 flex max-w-[94%] -translate-x-1/2 items-center rounded-none bg-primary px-2 py-3"
>
	{#each NAV as tab (tab.route)}
		{@const active = isActive(page.route.id, tab.route)}
		<a
			href={tab.href}
			aria-label={tab.label}
			aria-current={active ? 'page' : undefined}
			class={[
				'flex h-9 items-center justify-center rounded-none px-3 transition-colors duration-200',
				active
					? 'bg-primary-foreground text-primary'
					: 'text-primary-foreground hover:bg-primary-foreground/15'
			]}
		>
			<HugeiconsIcon icon={tab.icon} size={18} />
			{#if active}
				<span class="ml-2 text-[13px] font-medium whitespace-nowrap">{tab.label}</span>
			{/if}
		</a>
	{/each}
</nav>
