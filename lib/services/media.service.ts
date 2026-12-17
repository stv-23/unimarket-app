import { v2 as cloudinary } from "cloudinary";
import { env } from "@/lib/config/env";
import { AppError, ValidationError } from "@/lib/http/errors";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function configureCloudinary(): void {
  const cfg = env.cloudinary;
  if (!cfg.isConfigured) {
    throw new AppError("El servicio de almacenamiento de imágenes no está configurado", 503, "SERVICE_UNAVAILABLE");
  }
  cloudinary.config({
    cloud_name: cfg.cloudName,
    api_key: cfg.apiKey,
    api_secret: cfg.apiSecret,
  });
}

/**
 * Verifies image magic bytes so spoofed MIME types (e.g., SVG/HTML renamed to .png) are rejected.
 */
function hasValidImageSignature(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // GIF: GIF87a or GIF89a
  if (
    buffer[0] === 0x47 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x38
  ) {
    return true;
  }
  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return true;
  }

  return false;
}

export async function validateAndReadImageFile(file: File | null): Promise<Buffer> {
  if (!file || !(file instanceof File) || file.size === 0) {
    throw new ValidationError("La imagen es obligatoria");
  }

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new ValidationError("Formato no permitido. Usa JPG, PNG, WEBP o GIF.");
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new ValidationError("La imagen no debe superar los 5 MB");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidImageSignature(buffer)) {
    throw new ValidationError("El archivo no corresponde a una imagen válida");
  }

  return buffer;
}

export async function uploadProductImage(file: File | null): Promise<string> {
  const buffer = await validateAndReadImageFile(file);
  configureCloudinary();

  const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "unimarket/products",
          resource_type: "image",
          transformation: [
            { width: 1200, height: 1200, crop: "limit" },
            { quality: "auto", fetch_format: "auto" },
          ],
        },
        (error, uploaded) => {
          if (error || !uploaded?.secure_url) {
            reject(error || new Error("Cloudinary upload failed"));
          } else {
            resolve({ secure_url: uploaded.secure_url });
          }
        }
      )
      .end(buffer);
  });

  return result.secure_url;
}

export async function uploadProfilePicture(file: File | null): Promise<string> {
  const buffer = await validateAndReadImageFile(file);
  configureCloudinary();

  const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: "unimarket/profile-pictures",
          resource_type: "image",
          transformation: [
            { width: 400, height: 400, crop: "fill", gravity: "face" },
            { quality: "auto", fetch_format: "auto" },
          ],
        },
        (error, uploaded) => {
          if (error || !uploaded?.secure_url) {
            reject(error || new Error("Cloudinary upload failed"));
          } else {
            resolve({ secure_url: uploaded.secure_url });
          }
        }
      )
      .end(buffer);
  });

  return result.secure_url;
}

/**
 * Extracts the Cloudinary `public_id` from a secure delivery URL.
 * Example: `https://res.cloudinary.com/demo/image/upload/v1234/unimarket/products/abc.jpg` -> `unimarket/products/abc`
 */
export function extractCloudinaryPublicId(url: string | null | undefined): string | null {
  if (!url || !url.startsWith("https://res.cloudinary.com/")) return null;
  try {
    const { pathname } = new URL(url);
    const marker = "/upload/";
    const idx = pathname.indexOf(marker);
    if (idx === -1) return null;

    let rest = pathname.slice(idx + marker.length);
    // Strip optional version prefix like `v1700000000/`
    rest = rest.replace(/^v\d+\//, "");
    // Strip file extension
    const dotIdx = rest.lastIndexOf(".");
    if (dotIdx > 0) {
      rest = rest.slice(0, dotIdx);
    }
    return rest || null;
  } catch {
    return null;
  }
}

/**
 * Best-effort deletion of an orphaned Cloudinary asset. Never throws so DB lifecycle stays uninterrupted.
 */
export async function deleteCloudinaryImageByUrl(url: string | null | undefined): Promise<void> {
  const publicId = extractCloudinaryPublicId(url);
  if (!publicId || !env.cloudinary.isConfigured) return;

  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.warn("Failed to delete orphaned Cloudinary image:", publicId, error);
  }
}
