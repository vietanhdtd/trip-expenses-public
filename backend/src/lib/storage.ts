import type { R2Bucket } from '@cloudflare/workers-types';
import { generateId } from './utils';

export interface UploadResult {
  url: string;
  key: string;
  size: number;
}

function buildPublicFileUrl(publicBaseUrl: string, key: string): string {
  const normalizedBaseUrl = publicBaseUrl.endsWith('/')
    ? publicBaseUrl
    : `${publicBaseUrl}/`;

  return new URL(key, normalizedBaseUrl).toString();
}

// Upload a file to R2
export async function uploadFile(
  bucket: R2Bucket,
  file: ArrayBuffer,
  filename: string,
  publicBaseUrl: string,
  contentType?: string
): Promise<UploadResult> {
  // Generate unique key
  const fileExt = filename.split('.').pop() || 'bin';
  const key = `receipts/${generateId('file')}.${fileExt}`;

  // Upload to R2
  await bucket.put(key, file, {
    httpMetadata: {
      contentType: contentType || 'application/octet-stream',
    },
  });

  const url = buildPublicFileUrl(publicBaseUrl, key);

  return {
    url,
    key,
    size: file.byteLength,
  };
}

// Delete a file from R2
export async function deleteFile(bucket: R2Bucket, key: string): Promise<void> {
  await bucket.delete(key);
}

// Get a file from R2
export async function getFile(bucket: R2Bucket, key: string): Promise<ArrayBuffer | null> {
  const object = await bucket.get(key);

  if (!object) {
    return null;
  }

  return object.arrayBuffer();
}

// Check if a file exists in R2
export async function fileExists(bucket: R2Bucket, key: string): Promise<boolean> {
  const object = await bucket.head(key);
  return object !== null;
}

// Extract key from URL
export function getKeyFromUrl(url: string): string | null {
  try {
    const urlObj = new URL(url);
    const pathname = urlObj.pathname;
    // Remove leading slash
    return pathname.startsWith('/') ? pathname.substring(1) : pathname;
  } catch {
    return null;
  }
}
