import React from 'react';
import { ImagePlus, Leaf, Upload } from 'lucide-react';
import { CATEGORY_SHORT_LABELS } from '../config';
import { FilterKey } from '../types';

interface EmptyStateProps {
  activeFilter: FilterKey;
  totalCount: number;
  onAddClick: () => void;
  onViewAll: () => void;
}

export function EmptyState({
  activeFilter,
  totalCount,
  onAddClick,
  onViewAll,
}: EmptyStateProps) {
  const isLibraryEmpty = totalCount === 0;
  const label = CATEGORY_SHORT_LABELS[activeFilter];

  return (
    <div className="animate-card-reveal relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-[18px] border border-dashed border-[#B6C5B4] bg-[#FFFFFF] px-6 py-14 text-center">
      {/* Soft drifting decorative leaf */}
      <svg
        aria-hidden="true"
        viewBox="0 0 28 28"
        className="animate-leaf-1 pointer-events-none absolute left-[18%] top-0 h-5 w-5 text-[#7CA083]/45"
      >
        <path
          fill="currentColor"
          d="M23 5C15 5 8 10 5 18c-.5 1.3-.8 2.6-1 4 1.4-.2 2.7-.5 4-1 8-3 13-10 15-16Z"
        />
      </svg>

      <div className="animate-gentle-bob mb-5 flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#E9F0EC] text-[#1F4A3A]">
        {isLibraryEmpty ? (
          <Upload className="h-6 w-6" strokeWidth={1.75} />
        ) : (
          <Leaf className="h-6 w-6" strokeWidth={1.75} />
        )}
      </div>

      <h3 className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[#14211B] text-balance">
        {isLibraryEmpty
          ? 'Bring your sanctuary to life'
          : `No ${label.toLowerCase()} photos yet`}
      </h3>

      <p className="mt-2.5 max-w-[430px] text-[14px] leading-[1.6] text-[#485950]">
        {isLibraryEmpty
          ? 'Upload or drag and drop JPG, PNG, or WEBP photos anywhere on this page. Each image is automatically sorted into Pets, Birds, Ocean Animals, or Other.'
          : 'Upload a new wildlife photo to sort it automatically, or browse all photos currently saved in your forest library.'}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex items-center gap-2 rounded-[12px] bg-[#163026] px-5 py-2.5 text-[14px] font-medium text-[#FFFFFF] transition-all duration-150 hover:-translate-y-0.5 hover:bg-[#1F4A3A] active:translate-y-0 active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <ImagePlus className="h-4 w-4 text-[#F2D086]" strokeWidth={1.9} />
          <span>Add image</span>
        </button>

        {!isLibraryEmpty && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center rounded-[12px] border border-[#DCE2D8] bg-[#FFFFFF] px-5 py-2.5 text-[14px] font-medium text-[#14211B] transition-colors duration-150 hover:border-[#B6C5B4] hover:bg-[#F3F5F0] active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            View all photos
          </button>
        )}
      </div>

      <p className="mt-6 text-[12px] text-[#6C7D73]">
        JPG, PNG, WEBP · Up to 10 MB each · Stored locally in your browser
      </p>
    </div>
  );
}
