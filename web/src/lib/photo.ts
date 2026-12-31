export const MAX_PHOTOS = 5;

const MAX_EDGE = 1600;
const QUALITY = 0.7;

export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];

export const PHOTO_ACCEPT = PHOTO_TYPES.join(',');

export const compressPhoto = async (file: File): Promise<Blob> => {
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		throw new Error('This image format is not supported. Use JPG or PNG');
	}

	const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(bitmap.width * scale);
	canvas.height = Math.round(bitmap.height * scale);

	const context = canvas.getContext('2d');
	if (!context) throw new Error('Could not process the image');
	context.fillStyle = '#ffffff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	bitmap.close();

	return new Promise<Blob>((resolve, reject) => {
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('Could not process the image'))),
			'image/jpeg',
			QUALITY
		);
	});
};
