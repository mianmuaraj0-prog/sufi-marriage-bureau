const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB upload cap before compression
const MAX_DIMENSION = 440;
const MAX_DATA_URL_LENGTH = 140000;

export async function compressCandidatePhoto(file: File): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Please upload a JPG, PNG, or WEBP image.');
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Image file is too large. Maximum size is 10 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const targetW = Math.max(1, Math.round((img.naturalWidth || 400) * scale));
    const targetH = Math.max(1, Math.round((img.naturalHeight || 400) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser image processing is unavailable.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let quality = 0.74;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > MAX_DATA_URL_LENGTH && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (
      dataUrl.length > MAX_DATA_URL_LENGTH ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(dataUrl)
    ) {
      throw new Error(
        'Could not compress photo enough. Please choose a smaller portrait image.'
      );
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
