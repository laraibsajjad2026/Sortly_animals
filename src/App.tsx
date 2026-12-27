import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, Leaf, Menu, Upload } from 'lucide-react';
import { CATEGORY_LABELS } from './config';
import {
  askAboutImage,
  classifyImageWithAI,
  formatCategoryNames,
  getUniqueCategories,
} from './lib/api';
import { deleteStoredImage, getAllStoredImages, putStoredImage } from './lib/db';
import { createId, validateImageFile } from './lib/validation';
import { EmptyState } from './components/EmptyState';
import { ForestHero } from './components/ForestHero';
import { HabitatStrip } from './components/HabitatStrip';
import { ImageCard } from './components/ImageCard';
import { ImageDetailModal } from './components/ImageDetailModal';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import {
  FilterKey,
  LibraryImage,
  PhotoQuestionEntry,
  StoredLibraryImage,
  ToastMessage,
  ToastTone,
} from './types';

const MAX_CONCURRENT_SORTS = 2;

function toStoredRecord(image: LibraryImage): StoredLibraryImage {
  const { previewUrl: _previewUrl, ...stored } = image;
  return stored;
}

export default function App() {
  const [images, setImages] = useState<LibraryImage[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('All');
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [focusAskInput, setFocusAskInput] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const imagesRef = useRef<LibraryImage[]>([]);
  const queueRef = useRef<string[]>([]);
  const activeWorkersRef = useRef(0);
  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const objectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, tone: ToastTone = 'info', description?: string, durationMs = 4600) => {
      const id = createId();
      const next: ToastMessage = { id, title, description, tone, durationMs };
      setToasts((prev) => [...prev.slice(-3), next]);

      const timer = window.setTimeout(() => {
        toastTimersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, durationMs);
      toastTimersRef.current.set(id, timer);
    },
    []
  );

  // Clean up object URLs and toast timers on unmount
  useEffect(() => {
    return () => {
      for (const url of objectUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      objectUrlsRef.current.clear();

      for (const timer of toastTimersRef.current.values()) {
        window.clearTimeout(timer);
      }
      toastTimersRef.current.clear();
    };
  }, []);

  // Hydrate library from IndexedDB on mount
  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const stored = await getAllStoredImages();
        if (!active) return;

        const hydrated: LibraryImage[] = [];
        for (const item of stored) {
          let normalized = item;
          if (item.status === 'sorting' || item.status === 'queued') {
            normalized = {
              ...item,
              status: 'failed',
              error: 'Previous sorting session was interrupted. Click Retry to sort again.',
            };
            try {
              await putStoredImage(normalized);
            } catch {
              // Keep in memory if recovery write fails
            }
          }
          const previewUrl = URL.createObjectURL(normalized.blob);
          objectUrlsRef.current.add(previewUrl);
          hydrated.push({ ...normalized, previewUrl });
        }

        if (active) {
          imagesRef.current = hydrated;
          setImages(hydrated);
        }
      } catch {
        if (active) {
          pushToast(
            'Could not load saved photos',
            'error',
            'IndexedDB storage may be disabled or full in this browser.'
          );
        }
      } finally {
        if (active) {
          setLoadingLibrary(false);
        }
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, [pushToast]);

  const updateImageRecord = useCallback(
    async (id: string, updater: (prev: LibraryImage) => LibraryImage) => {
      const existing = imagesRef.current.find((item) => item.id === id);
      if (!existing) return;

      const next = updater(existing);
      const nextList = imagesRef.current.map((item) => (item.id === id ? next : item));
      imagesRef.current = nextList;
      setImages(nextList);

      try {
        await putStoredImage(toStoredRecord(next));
      } catch {
        // Non-fatal UI fallback
      }
    },
    []
  );

  // Fast queue processor: runs up to MAX_CONCURRENT_SORTS images concurrently
  const runWorker = useCallback(async () => {
    try {
      while (queueRef.current.length > 0) {
        const nextId = queueRef.current.shift();
        if (!nextId) continue;

        const current = imagesRef.current.find((item) => item.id === nextId);
        if (!current) continue;

        await updateImageRecord(nextId, (prev) => ({
          ...prev,
          status: 'sorting',
          error: undefined,
        }));

        try {
          const classifications = await classifyImageWithAI(
            current.blob,
            current.filename
          );

          const stillExists = imagesRef.current.some((item) => item.id === nextId);
          if (!stillExists) continue;

          await updateImageRecord(nextId, (prev) => ({
            ...prev,
            status: 'sorted',
            classifications,
            error: undefined,
          }));

          const uniqueCategories = getUniqueCategories(classifications);
          const categoryNames = formatCategoryNames(uniqueCategories);
          pushToast(
            `Sorted into ${categoryNames}`,
            'success',
            current.filename,
            4200
          );
        } catch (err) {
          const stillExists = imagesRef.current.some((item) => item.id === nextId);
          if (!stillExists) continue;

          const message =
            err instanceof Error ? err.message : 'Unable to classify photo. Please retry.';

          await updateImageRecord(nextId, (prev) => ({
            ...prev,
            status: 'failed',
            error: message,
          }));

          pushToast('Sorting failed', 'error', `${current.filename}: ${message}`, 5600);
        }
      }
    } finally {
      activeWorkersRef.current = Math.max(0, activeWorkersRef.current - 1);
      if (activeWorkersRef.current === 0) {
        setIsProcessing(false);
      }
    }
  }, [pushToast, updateImageRecord]);

  const enqueueImageIds = useCallback(
    (ids: string[]) => {
      for (const id of ids) {
        if (!queueRef.current.includes(id)) {
          queueRef.current.push(id);
        }
      }
      while (activeWorkersRef.current < MAX_CONCURRENT_SORTS && queueRef.current.length > 0) {
        activeWorkersRef.current += 1;
        setIsProcessing(true);
        void runWorker();
      }
    },
    [runWorker]
  );

  const handleFilesSelected = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const validFiles: File[] = [];
      for (const file of files) {
        const result = validateImageFile(file);
        if (!result.valid) {
          pushToast('File skipped', 'error', result.error, 5500);
          continue;
        }
        validFiles.push(file);
      }

      if (validFiles.length === 0) return;

      setActiveFilter('All');

      const newItems: LibraryImage[] = [];
      for (const file of validFiles) {
        const id = createId();
        const uploadedAt = new Date().toISOString();
        const previewUrl = URL.createObjectURL(file);
        objectUrlsRef.current.add(previewUrl);

        const stored: StoredLibraryImage = {
          id,
          filename: file.name,
          mimeType: file.type || 'image/jpeg',
          size: file.size,
          blob: file,
          uploadedAt,
          status: 'queued',
          classifications: [],
        };

        try {
          await putStoredImage(stored);
        } catch {
          pushToast(
            'Storage warning',
            'error',
            `Could not save "${file.name}" to IndexedDB. It may not survive refresh.`
          );
        }

        newItems.push({ ...stored, previewUrl });
      }

      const nextList = [...newItems.slice().reverse(), ...imagesRef.current];
      imagesRef.current = nextList;
      setImages(nextList);
      enqueueImageIds(newItems.map((item) => item.id));
    },
    [enqueueImageIds, pushToast]
  );

  const handleRetryImage = useCallback(
    async (id: string) => {
      const exists = imagesRef.current.some((item) => item.id === id);
      if (!exists) return;

      await updateImageRecord(id, (prev) => ({
        ...prev,
        status: 'queued',
        error: undefined,
      }));
      enqueueImageIds([id]);
    },
    [enqueueImageIds, updateImageRecord]
  );

  const handleDeleteImage = useCallback(
    async (id: string) => {
      queueRef.current = queueRef.current.filter((queuedId) => queuedId !== id);

      const target = imagesRef.current.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        objectUrlsRef.current.delete(target.previewUrl);
      }

      const nextList = imagesRef.current.filter((item) => item.id !== id);
      imagesRef.current = nextList;
      setImages(nextList);
      setSelectedImageId((prev) => (prev === id ? null : prev));

      try {
        await deleteStoredImage(id);
        pushToast('Photo deleted', 'info', target?.filename, 3200);
      } catch {
        pushToast(
          'Delete error',
          'error',
          'Could not remove this photo from IndexedDB storage.'
        );
      }
    },
    [pushToast]
  );

  const handleAskImage = useCallback(
    async (id: string, question: string) => {
      const target = imagesRef.current.find((item) => item.id === id);
      if (!target) return;

      const existingHistory = target.qaHistory ?? [];
      const result = await askAboutImage(
        target.blob,
        target.filename,
        question,
        existingHistory
      );

      const nextEntry: PhotoQuestionEntry = {
        id: createId(),
        question,
        answer: result.answer,
        askedAt: result.askedAt,
      };

      await updateImageRecord(id, (prev) => ({
        ...prev,
        qaHistory: [...(prev.qaHistory ?? []), nextEntry],
      }));
    },
    [updateImageRecord]
  );

  // Global drag-and-drop listeners
  useEffect(() => {
    const hasFiles = (event: DragEvent) => {
      if (!event.dataTransfer) return false;
      return Array.from(event.dataTransfer.types).includes('Files');
    };

    const handleDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setIsDragging(true);
    };

    const handleDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDragging(false);
      }
    };

    const handleDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);

      if (event.dataTransfer?.files && event.dataTransfer.files.length > 0) {
        void handleFilesSelected(event.dataTransfer.files);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [handleFilesSelected]);

  // Live counts per habitat (one image can belong to multiple categories)
  const counts = useMemo<Record<FilterKey, number>>(() => {
    const tally: Record<FilterKey, number> = {
      All: images.length,
      Pets: 0,
      Birds: 0,
      Ocean_Animals: 0,
      Other: 0,
    };

    for (const img of images) {
      const unique = getUniqueCategories(img.classifications);
      for (const category of unique) {
        tally[category] += 1;
      }
    }

    return tally;
  }, [images]);

  const filteredImages = useMemo(() => {
    if (activeFilter === 'All') {
      return images;
    }
    return images.filter((img) =>
      img.classifications.some((item) => item.category === activeFilter)
    );
  }, [activeFilter, images]);

  const selectedImage = useMemo(
    () => images.find((img) => img.id === selectedImageId) ?? null,
    [images, selectedImageId]
  );

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      void handleFilesSelected(files);
    }
    event.target.value = '';
  };

  const activeCount = counts[activeFilter];
  const itemWord = activeCount === 1 ? 'photo' : 'photos';

  return (
    <div id="top" className="min-h-screen bg-[#F3F5F0] text-[#14211B]">
      {/* Hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label="Choose wildlife photos to upload"
      />

      {/* Forest Sidebar */}
      <Sidebar
        activeFilter={activeFilter}
        counts={counts}
        onSelectFilter={setActiveFilter}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Mobile compact sticky header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between bg-[#163026] px-4 text-[#FFFFFF] lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open habitat menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[#DCE7D7] transition-colors duration-150 hover:bg-[#234739]"
          >
            <Menu className="h-5 w-5" strokeWidth={1.85} />
          </button>
          <span className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[#FFFFFF] whitespace-nowrap shrink-0">
            Sortly
          </span>
        </div>

        <button
          type="button"
          onClick={openFilePicker}
          className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F5F2EA] px-3.5 py-2 text-[13px] font-semibold text-[#142920] transition-transform duration-150 active:scale-[0.97] whitespace-nowrap shrink-0"
        >
          <ImagePlus className="h-4 w-4 text-[#1D4D3E]" strokeWidth={2} />
          <span>Add</span>
        </button>
      </header>

      {/* Main sanctuary canvas */}
      <main className="lg:pl-[258px]">
        <div className="mx-auto max-w-[1220px] px-4 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          {/* Animated Lush Forest Hero Banner */}
          <ForestHero
            activeFilter={activeFilter}
            activeCount={activeCount}
            totalCount={counts.All}
            isProcessing={isProcessing}
            onAddClick={openFilePicker}
          />

          {/* Interactive Wildlife Habitat Cards */}
          <HabitatStrip
            activeFilter={activeFilter}
            counts={counts}
            onSelectFilter={setActiveFilter}
          />

          {/* Collection header */}
          <section aria-label="Uploaded photo collection" className="mt-9">
            <div className="mb-4 flex items-end justify-between gap-4 border-b border-[#DCE2D8] pb-3.5">
              <div>
                <h2 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#14211B]">
                  {activeFilter === 'All'
                    ? 'Your collection'
                    : `${CATEGORY_LABELS[activeFilter]} collection`}
                </h2>
                <p className="mt-0.5 text-[13px] text-[#6C7D73] tabular-nums">
                  {activeCount} {itemWord}
                  {activeFilter !== 'All' && (
                    <>
                      <span aria-hidden="true" className="mx-1.5 text-[#C3CEC0]">
                        ·
                      </span>
                      <span>Showing matches from your library</span>
                    </>
                  )}
                </p>
              </div>

              {images.length > 0 && (
                <button
                  type="button"
                  onClick={openFilePicker}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#DCE2D8] bg-[#FFFFFF] px-3.5 py-2 text-[13px] font-medium text-[#14211B] transition-all duration-150 hover:border-[#1F4A3A]/45 hover:bg-[#E9F0EC] hover:text-[#163026] active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#1F4A3A]" strokeWidth={2} />
                  <span>Add image</span>
                </button>
              )}
            </div>

            {loadingLibrary ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="overflow-hidden rounded-[16px] border border-[#DCE2D8] bg-[#FFFFFF]"
                  >
                    <div className="forest-shimmer-stage aspect-[4/3] w-full">
                      <div className="forest-shimmer-wave" aria-hidden="true" />
                    </div>
                    <div className="space-y-2.5 px-4 py-4">
                      <div className="h-4 w-2/3 rounded-[6px] bg-[#E8EDE4]" />
                      <div className="h-3 w-1/3 rounded-[6px] bg-[#E8EDE4]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredImages.length === 0 ? (
              <EmptyState
                activeFilter={activeFilter}
                totalCount={images.length}
                onAddClick={openFilePicker}
                onViewAll={() => setActiveFilter('All')}
              />
            ) : (
              <div
                key={activeFilter}
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
              >
                {filteredImages.map((image, index) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    index={index}
                    onOpen={(selected) => {
                      setFocusAskInput(false);
                      setSelectedImageId(selected.id);
                    }}
                    onAsk={(selected) => {
                      setFocusAskInput(true);
                      setSelectedImageId(selected.id);
                    }}
                    onRetry={handleRetryImage}
                    onDelete={handleDeleteImage}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Subtle footer note */}
          <footer className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-[#DCE2D8] pt-5 text-[12.5px] text-[#6C7D73] sm:flex-row">
            <span className="inline-flex items-center gap-1.5">
              <Leaf className="h-3.5 w-3.5 text-[#3B6B54]" strokeWidth={1.85} />
              <span>Drag and drop JPG, PNG, or WEBP photos anywhere on this page (up to 10 MB).</span>
            </span>
            <span>Sortly Wildlife Sanctuary</span>
          </footer>
        </div>
      </main>

      {/* Dreamy animated forest drag-and-drop overlay */}
      {isDragging && (
        <div
          aria-hidden="true"
          className="animate-fade-in pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#0F241C]/72 p-6 backdrop-blur-[4px]"
        >
          <div className="animate-drop-breath relative flex w-full max-w-[540px] flex-col items-center justify-center overflow-hidden rounded-[22px] border-2 border-dashed border-[#A6CBA8] bg-[#163026]/95 px-8 py-16 text-center text-[#FFFFFF]">
            <svg
              viewBox="0 0 28 28"
              className="animate-leaf-1 pointer-events-none absolute left-[16%] top-0 h-6 w-6 text-[#D8E8C8]"
            >
              <path
                fill="currentColor"
                d="M23 5C15 5 8 10 5 18c-.5 1.3-.8 2.6-1 4 1.4-.2 2.7-.5 4-1 8-3 13-10 15-16Z"
              />
            </svg>
            <svg
              viewBox="0 0 28 28"
              className="animate-leaf-2 pointer-events-none absolute right-[16%] top-0 h-5 w-5 text-[#F0C882]"
            >
              <path
                fill="currentColor"
                d="M22 6c-7 1-13 6-15 13-.3 1-.5 2-.6 3 1-.1 2-.3 3-.6 7-2 12-8 12.6-15.4Z"
              />
            </svg>

            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#255240] text-[#F2D086]">
              <Upload className="h-6 w-6" strokeWidth={1.9} />
            </div>
            <p className="font-display text-[26px] font-semibold tracking-[-0.02em] text-[#FFFFFF]">
              Release to sort into habitats
            </p>
            <p className="mt-2 text-[14px] text-[#CBE0C2]">
              Multiple photos are analyzed one at a time and saved locally.
            </p>
          </div>
        </div>
      )}

      {/* Detail Lightbox Modal */}
      <ImageDetailModal
        image={selectedImage}
        focusAskInput={focusAskInput}
        onClose={() => {
          setSelectedImageId(null);
          setFocusAskInput(false);
        }}
        onRetry={handleRetryImage}
        onDelete={handleDeleteImage}
        onAskQuestion={handleAskImage}
      />

      {/* Toast Stack */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
