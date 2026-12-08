interface CloudinaryUploadResponse {
  secure_url?: string;
  error?: { message?: string };
}

async function compressImage(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  let scale = Math.min(1, 800 / Math.max(image.width, image.height));
  let quality = 0.76;
  let result: Blob | null = null;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) {
      image.close();
      throw new Error('Your browser could not prepare the image for upload.');
    }
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    result = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!result) {
      image.close();
      throw new Error('Your browser could not compress the image.');
    }
    if (result.size <= 200_000) break;
    if (quality > 0.46) quality -= 0.1;
    else {
      scale *= 0.82;
      quality = 0.66;
    }
  }
  if (!result) {
    image.close();
    throw new Error('Your browser could not compress the image.');
  }
  image.close();
  return result;
}

/** Compress an image in the browser and upload it using an unsigned Cloudinary preset. */
export async function uploadImage(file: File): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error('Image upload is not configured. Set the Cloudinary cloud name and unsigned upload preset in frontend/.env.local.');
  }

  const compressed = await compressImage(file);
  const body = new FormData();
  body.append('file', compressed);
  body.append('upload_preset', uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: 'POST',
    body,
  });
  const result = await response.json() as CloudinaryUploadResponse;
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || 'Cloudinary image upload failed.');
  }
  return result.secure_url;
}
