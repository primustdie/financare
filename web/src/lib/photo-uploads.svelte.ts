import { uploadPhoto, type UploadedImage } from '#lib/api/uploads.js';
import { compressPhoto, MAX_PHOTOS } from '#lib/photo.js';

export type PhotoItem = {
	key: number;
	file: File;
	preview: string;
	status: 'uploading' | 'done' | 'failed';
	image?: UploadedImage;
	error?: string;
};

export class PhotoUploads {
	items = $state<PhotoItem[]>([]);
	private counter = 0;

	get uploaded() {
		return this.items.flatMap((item) => (item.image ? [item.image] : []));
	}

	get uploading() {
		return this.items.some((item) => item.status === 'uploading');
	}

	get failed() {
		return this.items.filter((item) => item.status === 'failed').length;
	}

	get room() {
		return MAX_PHOTOS - this.items.length;
	}

	private patch(key: number, change: Partial<PhotoItem>) {
		this.items = this.items.map((item) => (item.key === key ? { ...item, ...change } : item));
	}

	private async upload(key: number, file: File) {
		this.patch(key, { status: 'uploading', error: undefined });
		try {
			const image = await uploadPhoto(await compressPhoto(file));
			this.patch(key, { status: 'done', image });
		} catch (error) {
			this.patch(key, {
				status: 'failed',
				error: error instanceof Error ? error.message : 'Upload failed'
			});
		}
	}

	add(files: File[]) {
		const added = files.slice(0, this.room).map((file) => ({
			key: ++this.counter,
			file,
			preview: URL.createObjectURL(file),
			status: 'uploading' as const
		}));
		this.items = [...this.items, ...added];
		for (const item of added) this.upload(item.key, item.file);
	}

	retry(key: number) {
		const item = this.items.find((entry) => entry.key === key);
		if (item) this.upload(key, item.file);
	}

	remove(key: number) {
		const item = this.items.find((entry) => entry.key === key);
		if (item) URL.revokeObjectURL(item.preview);
		this.items = this.items.filter((entry) => entry.key !== key);
	}

	destroy() {
		for (const item of this.items) URL.revokeObjectURL(item.preview);
	}
}
