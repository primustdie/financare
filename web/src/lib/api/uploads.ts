import { ApiError } from './error.js';
import { request } from './client.js';

export type UploadedImage = {
	public_id: string;
	mime_type: string;
	size: number;
};

type UploadSign = {
	api_key: string;
	timestamp: number;
	type: string;
	allowed_formats: string;
	upload_url: string;
	signatures: { public_id: string; signature: string }[];
};

export const signUploads = (count: number) =>
	request<UploadSign>('/uploads/sign', { method: 'POST', body: { count } });

export const uploadPhoto = async (blob: Blob): Promise<UploadedImage> => {
	const sign = await signUploads(1);
	const entry = sign.signatures[0];

	const form = new FormData();
	form.append('file', blob, 'receipt.jpg');
	form.append('api_key', sign.api_key);
	form.append('timestamp', String(sign.timestamp));
	form.append('signature', entry.signature);
	form.append('public_id', entry.public_id);
	form.append('type', sign.type);
	form.append('allowed_formats', sign.allowed_formats);

	let res: Response;
	try {
		res = await fetch(sign.upload_url, { method: 'POST', body: form });
	} catch {
		throw new ApiError(0, 'NETWORK', 'Could not upload the photo');
	}

	const json = (await res.json().catch(() => null)) as {
		public_id?: string;
		bytes?: number;
		error?: { message?: string };
	} | null;
	if (!res.ok || !json?.public_id || !json.bytes) {
		throw new ApiError(res.status, 'UPLOAD_FAILED', json?.error?.message ?? 'Upload failed');
	}
	return { public_id: json.public_id, mime_type: 'image/jpeg', size: json.bytes };
};
