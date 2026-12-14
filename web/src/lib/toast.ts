import { ApiError } from '#lib/api/error.js';
import { toast } from 'svelte-sonner';

export { toast };

export const errorMessage = (error: unknown) => {
	if (error instanceof ApiError) {
		if (error.status === 429) {
			return error.retryAfter
				? `Too many attempts. Try again in ${error.retryAfter} seconds`
				: 'Too many attempts. Try again later';
		}
		const first = Object.values(error.errors ?? {})[0]?.[0];
		return first ?? error.message;
	}
	return error instanceof Error ? error.message : 'Something went wrong';
};

export const track = <T>(
	promise: Promise<T>,
	messages: { loading: string; success: string | ((result: T) => string) }
) => {
	toast.promise(promise, {
		loading: messages.loading,
		success: messages.success,
		error: errorMessage
	});
	return promise;
};

export const invalid = (errors: Record<string, string>) => {
	toast.error(Object.values(errors)[0] ?? 'Please check the form');
};
