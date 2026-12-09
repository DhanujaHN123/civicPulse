import { compressImage } from "./compress";

interface CloudinaryUploadResponse {
  secure_url?: string;
  error?: { message?: string };
}

/** Compress in the browser and upload with Cloudinary's unsigned preset. */
export async function uploadImage(file: File): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  const compressed = await compressImage(file, { maxDimension: 800, targetBytes: 200_000 });

  // Keep the complete local demo usable without a Cloudinary account. The
  // compressed data URL is stored in the local JSON demo database.
  if (!cloudName || !uploadPreset) {
    return blobToDataUrl(compressed);
  }

  const body = new FormData();
  body.append("file", compressed, `${file.name.replace(/\.[^.]+$/, "") || "civicpulse-photo"}.jpg`);
  body.append("upload_preset", uploadPreset);

  let response: Response;
  try {
    response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
      method: "POST",
      body,
    });
  } catch {
    throw new Error("Could not reach Cloudinary. Check your connection and try again.");
  }

  let result: CloudinaryUploadResponse;
  try {
    result = await response.json() as CloudinaryUploadResponse;
  } catch {
    throw new Error("Cloudinary returned an unreadable response.");
  }
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || "Cloudinary image upload failed.");
  }
  return result.secure_url;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string"
      ? resolve(reader.result)
      : reject(new Error("The compressed photo could not be prepared for the local demo."));
    reader.onerror = () => reject(new Error("The compressed photo could not be prepared for the local demo."));
    reader.readAsDataURL(blob);
  });
}
