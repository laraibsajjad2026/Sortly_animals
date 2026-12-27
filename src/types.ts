export type CategoryKey = 'Pets' | 'Birds' | 'Ocean_Animals' | 'Other';

export type FilterKey = 'All' | CategoryKey;

export interface ClassificationItem {
  date: string;
  filename: string;
  category: CategoryKey;
  objects: string[];
  checked_by: string;
  reason: string;
}

export interface PhotoQuestionEntry {
  id: string;
  question: string;
  answer: string;
  askedAt: string;
}

export type ImageStatus = 'queued' | 'sorting' | 'sorted' | 'failed';

export interface StoredLibraryImage {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  blob: Blob;
  uploadedAt: string;
  status: ImageStatus;
  classifications: ClassificationItem[];
  qaHistory?: PhotoQuestionEntry[];
  error?: string;
}

export interface LibraryImage extends StoredLibraryImage {
  previewUrl: string;
}

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  durationMs: number;
}
