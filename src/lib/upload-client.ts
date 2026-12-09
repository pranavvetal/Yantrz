// ============================================================
// Yantrz — Client File Upload & Size Validation Helper
// ============================================================

import { MAX_UPLOAD_BYTES } from './constants';

export interface FileReadResult {
  ok: boolean;
  dataUrl?: string;
  error?: string;
}

/**
 * Validate file size/type and read an image/certificate file as a Data URL.
 */
export function readFileAsDataUrl(
  file: File,
  allowedMimeTypes: string[] = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'],
  maxBytes: number = MAX_UPLOAD_BYTES
): Promise<FileReadResult> {
  if (file.size > maxBytes) {
    const maxMb = Math.round((maxBytes / (1024 * 1024)) * 10) / 10;
    return Promise.resolve({
      ok: false,
      error: `File must be under ${maxMb} MB.`,
    });
  }

  if (allowedMimeTypes.length > 0 && file.type && !allowedMimeTypes.includes(file.type)) {
    return Promise.resolve({
      ok: false,
      error: 'Unsupported file format. Please upload a PNG, JPG, or PDF file.',
    });
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve({ ok: true, dataUrl: reader.result });
      } else {
        resolve({ ok: false, error: 'Failed to read file contents.' });
      }
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Error reading selected file.' });
    };
    reader.readAsDataURL(file);
  });
}
