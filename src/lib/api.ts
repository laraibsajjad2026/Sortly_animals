import { CATEGORY_SHORT_LABELS, REQUEST_TIMEOUT_MS, VALID_CATEGORIES } from '../config';
import { CategoryKey, ClassificationItem, PhotoQuestionEntry } from '../types';

export class ClassificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ClassificationError';
  }
}

function normalizeCategory(raw: unknown): CategoryKey {
  if (typeof raw !== 'string') return 'Other';
  const cleaned = raw.trim();
  if (VALID_CATEGORIES.includes(cleaned as CategoryKey)) {
    return cleaned as CategoryKey;
  }
  const normalized = cleaned.toLowerCase().replace(/[\s-]+/g, '_');
  if (normalized === 'pets' || normalized === 'pet') return 'Pets';
  if (normalized === 'birds' || normalized === 'bird') return 'Birds';
  if (
    normalized === 'ocean_animals' ||
    normalized === 'ocean_animal' ||
    normalized === 'marine' ||
    normalized === 'sea_animals'
  ) {
    return 'Ocean_Animals';
  }
  return 'Other';
}

function normalizeObjects(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item.trim() : String(item ?? '').trim()))
      .filter(Boolean);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    return trimmed
      .split(/[,;\n]+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return [];
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx !== -1 ? result.slice(commaIdx + 1) : result;
      if (!base64) {
        reject(new Error('Could not read image data.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(blob);
  });
}

function resolveMimeType(blob: Blob, filename: string): string {
  const type = blob.type.toLowerCase();
  if (type === 'image/jpeg' || type === 'image/png' || type === 'image/webp') {
    return type;
  }
  const lower = filename.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/**
 * Downscales a copy of the image solely for fast AI upload/inference
 * while keeping the original full-resolution Blob intact in IndexedDB.
 */
async function prepareFastImagePayload(
  blob: Blob,
  filename: string,
  maxEdge: number,
  quality: number
): Promise<{ imageBase64: string; mimeType: string }> {
  const fallbackMime = resolveMimeType(blob, filename);

  // Skip canvas resizing for already-tiny files
  if (blob.size <= 140 * 1024) {
    return {
      imageBase64: await blobToBase64(blob),
      mimeType: fallbackMime,
    };
  }

  let objectUrl = '';
  try {
    objectUrl = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image for compression.'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) {
      throw new Error('Missing image dimensions.');
    }

    const scale = Math.min(1, maxEdge / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas context unavailable.');
    }

    // Fill warm-white background so transparent PNGs compress cleanly as JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
    const commaIdx = compressedDataUrl.indexOf(',');
    const base64 = commaIdx !== -1 ? compressedDataUrl.slice(commaIdx + 1) : '';
    if (!base64) {
      throw new Error('Compression produced empty payload.');
    }

    return {
      imageBase64: base64,
      mimeType: 'image/jpeg',
    };
  } catch {
    // Graceful fallback to original blob if browser canvas decode fails
    return {
      imageBase64: await blobToBase64(blob),
      mimeType: fallbackMime,
    };
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export async function classifyImageWithAI(
  blob: Blob,
  filename: string
): Promise<ClassificationItem[]> {
  // Fast 768px payload cuts upload & vision tokenization time dramatically
  const { imageBase64, mimeType } = await prepareFastImagePayload(blob, filename, 768, 0.78);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch('/api/classify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageBase64,
        mimeType,
        filename,
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
      const serverMsg =
        data &&
        typeof data === 'object' &&
        'error' in data &&
        typeof (data as { error?: unknown }).error === 'string'
          ? (data as { error: string }).error
          : `Sorting failed with HTTP ${response.status}.`;
      throw new ClassificationError(serverMsg);
    }

    if (!Array.isArray(data) || data.length === 0) {
      throw new ClassificationError('No classification categories were returned. Please retry.');
    }

    return data.map((entry) => {
      const row = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      return {
        date:
          typeof row.date === 'string' && row.date.trim()
            ? row.date.trim()
            : new Date().toISOString(),
        filename:
          typeof row.filename === 'string' && row.filename.trim()
            ? row.filename.trim()
            : filename,
        category: normalizeCategory(row.category),
        objects: normalizeObjects(row.objects),
        checked_by:
          typeof row.checked_by === 'string' && row.checked_by.trim()
            ? row.checked_by.trim()
            : 'Gemini AI',
        reason: typeof row.reason === 'string' ? row.reason.trim() : '',
      };
    });
  } catch (error) {
    if (error instanceof ClassificationError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ClassificationError('Request timed out after 90 seconds. Please retry.');
    }
    throw new ClassificationError('Could not reach the sorting service. Please retry.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function askAboutImage(
  blob: Blob,
  filename: string,
  question: string,
  history: PhotoQuestionEntry[]
): Promise<{ answer: string; askedAt: string }> {
  // Use slightly sharper 1024px copy for detailed Q&A questions
  const { imageBase64, mimeType } = await prepareFastImagePayload(blob, filename, 1024, 0.82);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch('/api/ask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        imageBase64,
        mimeType,
        question,
        history: history.slice(-6).map((item) => ({
          question: item.question,
          answer: item.answer,
        })),
      }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as unknown;

    if (!response.ok) {
      const serverMsg =
        data &&
        typeof data === 'object' &&
        'error' in data &&
        typeof (data as { error?: unknown }).error === 'string'
          ? (data as { error: string }).error
          : `Request failed with HTTP ${response.status}.`;
      throw new ClassificationError(serverMsg);
    }

    if (
      !data ||
      typeof data !== 'object' ||
      !('answer' in data) ||
      typeof (data as { answer?: unknown }).answer !== 'string'
    ) {
      throw new ClassificationError('No answer was returned. Please try again.');
    }

    const row = data as { answer: string; askedAt?: string };
    return {
      answer: row.answer.trim(),
      askedAt: row.askedAt || new Date().toISOString(),
    };
  } catch (error) {
    if (error instanceof ClassificationError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ClassificationError('Request timed out. Please ask again.');
    }
    throw new ClassificationError('Could not reach the assistant right now. Please try again.');
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function getUniqueCategories(classifications: ClassificationItem[]): CategoryKey[] {
  const seen = new Set<CategoryKey>();
  for (const item of classifications) {
    seen.add(item.category);
  }
  return Array.from(seen);
}

export function formatCategoryNames(categories: CategoryKey[]): string {
  return categories.map((key) => CATEGORY_SHORT_LABELS[key]).join(', ');
}
