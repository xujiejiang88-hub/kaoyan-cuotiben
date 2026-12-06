const MAX_EDGE = 1600;
const MAX_INPUT_BYTES = 15 * 1024 * 1024;

export class ImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageError';
  }
}

export async function compressImage(file: File): Promise<{ blob: Blob; mime: string }> {
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('原图超过 15MB，请先裁小或换一张');
  if (file.type === 'image/heic' || file.type === 'image/heif' || /\.heic$/i.test(file.name)) {
    throw new ImageError('这张是 HEIC。请在相册里用「兼容格式」再导出，或截一张图上传。');
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageError('这张图读不出来，换一张 JPG 或 PNG 试试');
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new ImageError('浏览器不能压缩这张图');
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  if (!blob) throw new ImageError('压缩失败');
  return { blob, mime: 'image/jpeg' };
}
