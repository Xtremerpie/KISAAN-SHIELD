const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_RAW_BYTES = 8 * 1024 * 1024; // 8 MB input limit

export async function validateAndCompressImage(file: File): Promise<File> {
  if (!ALLOWED_MIME.includes(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP images are allowed.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Image file must be under 8 MB.');
  }

  // Compress for low-end Android phones & slower rural internet
  const bitmap = await createImageBitmap(file);
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const targetW = Math.round(bitmap.width * scale);
  const targetH = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;

  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/webp', 0.8)
  );
  if (!blob) return file;

  const cleanName = file.name.replace(/\.[^.]+$/, '') + '.webp';
  return new File([blob], cleanName, { type: 'image/webp' });
}
