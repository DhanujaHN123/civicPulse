/** Browser-only image compression for CivicPulse report photos. */
export interface CompressImageOptions {
  maxDimension?: number;
  targetBytes?: number;
  initialQuality?: number;
}

const DEFAULTS: Required<CompressImageOptions> = {
  maxDimension: 800,
  targetBytes: 200_000,
  initialQuality: 0.76,
};

function canvasToJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error("Your browser could not compress this image.")),
      "image/jpeg",
      quality,
    );
  });
}

/**
 * Resize to at most 800 px on the longest edge and encode as JPEG. The encoder
 * aims for 200 KB; very detailed images may remain slightly larger to avoid
 * making the evidence unreadable.
 */
export async function compressImage(
  file: File,
  options: CompressImageOptions = {},
): Promise<Blob> {
  if (typeof window === "undefined") throw new Error("Image compression must run in a browser.");
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file to upload.");

  const settings = { ...DEFAULTS, ...options };
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This image could not be opened. Try another photo format.");
  }

  try {
    let scale = Math.min(1, settings.maxDimension / Math.max(bitmap.width, bitmap.height));
    let quality = settings.initialQuality;
    let output: Blob | undefined;
    for (let attempt = 0; attempt < 14; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) throw new Error("Your browser could not prepare the image for upload.");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      output = await canvasToJpeg(canvas, quality);
      if (output.size <= settings.targetBytes) return output;

      if (quality > 0.48) quality = Math.max(0.48, quality - 0.08);
      else {
        scale *= 0.82;
        quality = 0.68;
      }
    }
    if (!output) throw new Error("Your browser could not compress the image.");
    return output;
  } finally {
    bitmap.close();
  }
}
