<script lang="ts">
	import { page } from '$app/state';
	import { auth } from '#lib/auth.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { isActive, NAV } from '#lib/nav.js';
	import { HugeiconsIcon } from '@hugeicons/svelte';
	import LogOut from '@lucide/svelte/icons/log-out';

	let initials = $derived(
		(auth.user?.name ?? '')
			.trim()
			.split(/\s+/)
			.slice(0, 2)
			.map((word) => word.charAt(0).toUpperCase())
			.join('')
	);
</script>

<aside
	class="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col gap-6 border-r border-border bg-background p-4 lg:flex"
>
	<div class="flex items-center gap-2.5 px-3 pt-2">
		<img src="/logo.png" alt="" class="h-6 w-auto dark:invert" />
		<p class="text-xl font-bold tracking-tight">Financare</p>
	</div>

	<nav aria-label="Main" class="flex flex-1 flex-col gap-1">
		{#each NAV as item (item.route)}
			{@const active = isActive(page.route.id, item.route)}
			<a
				href={item.href}
				aria-current={active ? 'page' : undefined}
				class={[
					'flex h-11 items-center gap-3 rounded-none px-3 font-medium transition-colors',
					active
						? 'bg-primary text-primary-foreground'
						: 'text-muted-foreground hover:bg-muted hover:text-foreground'
				]}
			>
				<HugeiconsIcon icon={item.icon} size={20} />
				{item.label}
			</a>
		{/each}
	</nav>

	<div class="flex flex-col gap-3 border-t border-border pt-4">
		<div class="flex items-center gap-3 px-1">
			<div
				class="flex size-10 shrink-0 items-center justify-center rounded-none bg-primary text-sm font-semibold text-primary-foreground"
			>
				{initials}
			</div>
			<div class="min-w-0 flex-1">
				<p class="truncate text-sm font-semibold">{auth.user?.name}</p>
				<p class="truncate text-xs text-muted-foreground">{auth.user?.email}</p>
			</div>
		</div>
		<Button
			variant="ghost"
			class="justify-start text-muted-foreground"
			onclick={() => auth.signOut()}
		>
			<LogOut />
			Sign out
		</Button>
	</div>
</aside>
