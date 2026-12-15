export const INPUT_LIMITS = {
  taskTitle: 200,
  taskDescription: 2000,
  habitName: 200,
  habitDescription: 2000,
  category: 60,
  noteTitle: 300,
  noteContent: 50000,
  profileName: 100,
  profileEmail: 254,
  avatarMaxBytes: 2 * 1024 * 1024, // 2 MB
} as const;

export const ALLOWED_AVATAR_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

/**
 * Trims and clamps text to a safe maximum length, stripping null bytes.
 */
export function clampText(value: string, maxLength: number): string {
  return value.replace(/\0/g, '').trim().slice(0, maxLength);
}

/**
 * Validates an optional email address format.
 */
export function isValidOptionalEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return true;
  if (trimmed.length > INPUT_LIMITS.profileEmail) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Validates an uploaded avatar file for allowed image MIME types and size.
 */
export function validateAvatarFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'Only PNG, JPEG, or WebP images are allowed.',
    };
  }
  if (file.size > INPUT_LIMITS.avatarMaxBytes) {
    return {
      valid: false,
      error: 'Image must be 2 MB or smaller.',
    };
  }
  return { valid: true };
}

/**
 * Validates a data URL for avatar images before rendering or storing.
 */
export function isSafeAvatarDataUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(url);
}
