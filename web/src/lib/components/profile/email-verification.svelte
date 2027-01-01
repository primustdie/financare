<script lang="ts">
	import { ApiError } from '#lib/api/error.js';
	import { sendEmailCode } from '#lib/api/profile.js';
	import { auth } from '#lib/auth.svelte.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { fromApi } from '#lib/forms.js';
	import { toast, track } from '#lib/toast.js';
	import BadgeCheck from '@lucide/svelte/icons/badge-check';
	import { onDestroy } from 'svelte';

	const COOLDOWN = 60;

	let verified = $derived(auth.user?.email_verified ?? false);
	let sent = $state(false);
	let code = $state('');
	let cooldown = $state(0);
	let sending = $state(false);
	let verifying = $state(false);
	let error = $state<string | null>(null);
	let timer: ReturnType<typeof setInterval> | undefined;

	const startCooldown = (seconds: number) => {
		cooldown = seconds;
		clearInterval(timer);
		timer = setInterval(() => {
			cooldown -= 1;
			if (cooldown <= 0) clearInterval(timer);
		}, 1000);
	};

	onDestroy(() => clearInterval(timer));

	const send = async () => {
		sending = true;
		error = null;
		try {
			await track(sendEmailCode(), {
				loading: 'Sending code...',
				success: 'Code sent to your email'
			});
			sent = true;
			code = '';
			startCooldown(COOLDOWN);
		} catch (cause) {
			if (cause instanceof ApiError && cause.status === 429 && cause.retryAfter) {
				sent = true;
				startCooldown(cause.retryAfter);
			}
			error = fromApi(cause, []).form;
		} finally {
			sending = false;
		}
	};

	const verify = async (event: SubmitEvent) => {
		event.preventDefault();
		if (!/^\d{6}$/.test(code)) {
			error = 'Enter the 6 digit code';
			return;
		}
		verifying = true;
		error = null;
		try {
			await auth.verifyEmail(code);
			toast.success('Email verified');
			sent = false;
			code = '';
		} catch (cause) {
			const result = fromApi(cause, ['code']);
			error = result.fields.code ?? result.form;
		} finally {
			verifying = false;
		}
	};
</script>

<div class="flex flex-col gap-3 rounded-none border bg-card p-4">
	<div class="flex items-center justify-between gap-3">
		<div class="min-w-0">
			<p class="font-medium">Email</p>
			<p class="truncate text-sm text-muted-foreground">{auth.user?.email}</p>
		</div>
		{#if verified}
			<p class="flex items-center gap-1 text-sm font-medium">
				<BadgeCheck class="size-4" />
				Verified
			</p>
		{:else if !sent}
			<Button type="button" size="sm" variant="outline" disabled={sending} onclick={send}>
				{sending ? 'Sending...' : 'Send code'}
			</Button>
		{/if}
	</div>

	{#if !verified && !sent}
		<p class="text-sm text-muted-foreground">
			Verify your email to receive reminders by email. We will send you a 6 digit code.
		</p>
	{/if}

	{#if !verified && sent}
		<form onsubmit={verify} novalidate class="flex flex-col gap-3">
			<Field.Field>
				<Field.Label for="email-code">Verification code</Field.Label>
				<Input
					id="email-code"
					inputmode="numeric"
					autocomplete="one-time-code"
					maxlength={6}
					placeholder="123456"
					bind:value={code}
				/>
				<Field.Description>The code is valid for 15 minutes.</Field.Description>
			</Field.Field>
			{#if error}
				<Field.Error>{error}</Field.Error>
			{/if}
			<div class="flex gap-2">
				<Button type="submit" disabled={verifying || code.length !== 6}>
					{verifying ? 'Verifying...' : 'Verify'}
				</Button>
				<Button type="button" variant="outline" disabled={sending || cooldown > 0} onclick={send}>
					{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}
				</Button>
			</div>
		</form>
	{:else if !verified && error}
		<p class="text-sm text-destructive">{error}</p>
	{/if}
</div>
