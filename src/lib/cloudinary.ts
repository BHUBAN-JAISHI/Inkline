/**
 * Cloudinary unsigned upload helpers for Inkline (Manga pages, covers, and large novel files).
 *
 * Uses Cloudinary's free tier (25 monthly credits, no credit card required) via an
 * Unsigned Upload Preset so no Cloudinary API secret ever touches the browser.
 * Falls back to local Data URLs when VITE_CLOUDINARY_CLOUD_NAME / UPLOAD_PRESET are empty.
 */

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() ?? '';

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function optimizeCloudinaryImageUrl(secureUrl: string): string {
  // Inject f_auto,q_auto so manga panels auto-convert to WebP/AVIF and save free bandwidth
  return secureUrl.includes('/upload/')
    ? secureUrl.replace('/upload/', '/upload/f_auto,q_auto/')
    : secureUrl;
}

export async function uploadMediaToCloudinary(
  file: File,
  folder: 'covers' | 'chapters' | 'novels',
  uid = 'creator'
): Promise<string> {
  if (!isCloudinaryConfigured) {
    return readFileAsDataUrl(file);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/auto/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', `inkline/${folder}/${uid.replace(/[^a-zA-Z0-9_-]/g, '_')}`);

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const err = (await response.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw new Error(err?.error?.message || `Cloudinary upload failed (${response.status})`);
  }

  const data = (await response.json()) as {
    secure_url: string;
    resource_type?: string;
  };

  return data.resource_type === 'image'
    ? optimizeCloudinaryImageUrl(data.secure_url)
    : data.secure_url;
}
