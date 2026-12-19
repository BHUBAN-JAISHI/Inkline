/**
 * Cloudinary unsigned upload + client-side WebP compression & duplicate fingerprinting.
 *
 * Uses Cloudinary's free tier (25 monthly credits, no credit card required) via an
 * Unsigned Upload Preset so no Cloudinary API secret ever touches the browser.
 * Falls back to local Data URLs when VITE_CLOUDINARY_CLOUD_NAME / UPLOAD_PRESET are empty.
 */
import { PageFingerprint } from '../types';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() ?? '';
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_MANGA_WIDTH = 1280;

export const isCloudinaryConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

export interface UploadedMediaResult {
  url: string;
  fingerprint: PageFingerprint;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to decode image ${file.name}`));
    };
    img.src = objectUrl;
  });
}

async function computeFileSha256(file: File): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buffer = await file.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${file.name}:${file.size}:${file.lastModified}`;
}

async function computeImageDHash(img: HTMLImageElement): Promise<string | undefined> {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 9;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  if (!ctx) return undefined;

  ctx.drawImage(img, 0, 0, 9, 8);
  const data = ctx.getImageData(0, 0, 9, 8).data;

  let bits = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const i1 = (y * 9 + x) * 4;
      const i2 = (y * 9 + x + 1) * 4;
      const l1 = data[i1] * 0.299 + data[i1 + 1] * 0.587 + data[i1 + 2] * 0.114;
      const l2 = data[i2] * 0.299 + data[i2 + 1] * 0.587 + data[i2 + 2] * 0.114;
      bits += l1 > l2 ? '1' : '0';
    }
  }

  let hex = '';
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex;
}

async function compressImageToWebP(
  file: File,
  img: HTMLImageElement,
  maxWidth = MAX_MANGA_WIDTH
): Promise<File> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) return file;
  const targetWidth = Math.min(img.naturalWidth || maxWidth, maxWidth);
  const scale = img.naturalWidth ? targetWidth / img.naturalWidth : 1;
  const targetHeight = Math.max(1, Math.round((img.naturalHeight || 1) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((result) => resolve(result), 'image/webp', 0.8)
  );
  if (!blob || blob.size >= file.size) return file;

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'page';
  return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
}

function optimizeCloudinaryImageUrl(secureUrl: string): string {
  // Inject f_auto,q_auto so manga panels auto-convert to WebP/AVIF and save free bandwidth
  return secureUrl.includes('/upload/')
    ? secureUrl.replace('/upload/', '/upload/f_auto,q_auto/')
    : secureUrl;
}

export async function uploadMediaWithFingerprint(
  file: File,
  folder: 'covers' | 'chapters' | 'novels',
  uid = 'creator'
): Promise<UploadedMediaResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`${file.name} is not an image file. Please upload JPG, PNG, or WebP images.`);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`${file.name} exceeds the 15 MB per-page limit.`);
  }

  const rawSha256 = await computeFileSha256(file);
  let dhash: string | undefined;
  let uploadFile = file;

  try {
    const img = await loadImageElement(file);
    dhash = await computeImageDHash(img);
    uploadFile = await compressImageToWebP(file, img);
  } catch {
    // Fallback safely to original file if canvas decode/compression isn't available
  }

  const fingerprint: PageFingerprint = { sha256: rawSha256, dhash };

  if (!isCloudinaryConfigured) {
    const url = await readFileAsDataUrl(uploadFile);
    return { url, fingerprint };
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/auto/upload`;
  const formData = new FormData();
  formData.append('file', uploadFile);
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

  const url =
    data.resource_type === 'image'
      ? optimizeCloudinaryImageUrl(data.secure_url)
      : data.secure_url;

  return { url, fingerprint };
}

export async function uploadMediaToCloudinary(
  file: File,
  folder: 'covers' | 'chapters' | 'novels',
  uid = 'creator'
): Promise<string> {
  const result = await uploadMediaWithFingerprint(file, folder, uid);
  return result.url;
}
