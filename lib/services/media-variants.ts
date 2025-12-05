/**
 * Client-side variants builder for photos (preview vs quality).
 * Videos/audio return the original blob as both variants (transcoding omitted for perf).
 */

interface PhotoVariantOptions {
  previewMax?: number;
  previewQuality?: number;
  qualityMax?: number;
  qualityQuality?: number;
}

function clampQuality(value: number) {
  return Math.min(1, Math.max(0.1, value));
}

async function resizeImage(
  blob: Blob,
  targetMax: number,
  quality: number,
): Promise<Blob> {
  // Safari/iOS fallback: createImageBitmap may not exist
  const bitmap =
    typeof createImageBitmap === 'function'
      ? await createImageBitmap(blob)
      : await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = URL.createObjectURL(blob);
        });

  const ratio = Math.min(targetMax / bitmap.width, targetMax / bitmap.height, 1);
  const targetWidth = Math.round(bitmap.width * ratio);
  const targetHeight = Math.round(bitmap.height * ratio);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context not available');
  ctx.drawImage(bitmap as any, 0, 0, targetWidth, targetHeight);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (out) => {
        if (!out) return reject(new Error('Failed to create blob'));
        resolve(out);
      },
      'image/jpeg',
      clampQuality(quality),
    );
  });
}

export async function buildPhotoVariants(
  blob: Blob,
  options: PhotoVariantOptions = {},
): Promise<{ preview: Blob; quality: Blob }> {
  const {
    previewMax = 1600,
    previewQuality = 0.75,
    qualityMax = 2600,
    qualityQuality = 0.88,
  } = options;

  const [preview, quality] = await Promise.all([
    resizeImage(blob, previewMax, previewQuality),
    resizeImage(blob, qualityMax, qualityQuality),
  ]);

  return { preview, quality };
}

export async function buildVideoVariants(blob: Blob) {
  // Placeholder: keep original for both variants (transcoding not handled here).
  return { preview: blob, quality: blob };
}

export async function buildAudioVariants(blob: Blob) {
  // Placeholder: keep original for both variants (transcoding not handled here).
  return { preview: blob, quality: blob };
}
