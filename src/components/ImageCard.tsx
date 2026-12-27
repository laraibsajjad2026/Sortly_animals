import React, { useState } from 'react';
import { AlertCircle, Leaf, MessageCircle, RotateCw, Trash2 } from 'lucide-react';
import { CATEGORY_ACCENTS, CATEGORY_SHORT_LABELS } from '../config';
import { getUniqueCategories } from '../lib/api';
import { formatDisplayDate } from '../lib/validation';
import { LibraryImage } from '../types';

interface ImageCardProps {
  image: LibraryImage;
  index: number;
  onOpen: (image: LibraryImage) => void;
  onAsk: (image: LibraryImage) => void;
  onRetry: (id: string) => void;
  onDelete: (id: string) => void;
}

export function ImageCard({
  image,
  index,
  onOpen,
  onAsk,
  onRetry,
  onDelete,
}: ImageCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const uniqueCategories = getUniqueCategories(image.classifications);
  const primaryDate = image.classifications[0]?.date || image.uploadedAt;
  const firstReason = image.classifications[0]?.reason ?? '';
  const isSorting = image.status === 'sorting';
  const isQueued = image.status === 'queued';
  const isFailed = image.status === 'failed';

  const staggerDelay = Math.min(index * 45, 320);

  return (
    <article
      style={{ animationDelay: `${staggerDelay}ms` }}
      className="animate-card-reveal group flex flex-col overflow-hidden rounded-[16px] border border-[#DCE2D8] bg-[#FFFFFF] transition-all duration-200 hover:-translate-y-1 hover:border-[#B6C5B4] hover:shadow-[0_14px_30px_-18px_rgba(22,48,38,0.28)]"
    >
      {/* Image stage */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8EDE4]">
        <button
          type="button"
          onClick={() => onOpen(image)}
          aria-label={`View details for ${image.filename}`}
          className="block h-full w-full cursor-pointer text-left focus-visible:outline-offset-[-2px]"
        >
          {!imgFailed ? (
            <img
              src={image.previewUrl}
              alt={image.filename}
              referrerPolicy="no-referrer"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgFailed(true)}
              className={`h-full w-full object-cover transition-all duration-700 ease-out ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              } ${
                isSorting
                  ? 'scale-[1.03] opacity-65'
                  : 'group-hover:scale-[1.05]'
              }`}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center">
              <span className="max-w-full truncate text-[13px] font-medium text-[#485950]">
                {image.filename}
              </span>
              <span className="mt-1 text-[12px] text-[#6C7D73]">
                Preview unavailable
              </span>
            </div>
          )}

          {/* Canopy shimmer while AI sorts */}
          {isSorting && (
            <div
              aria-live="polite"
              className="forest-shimmer-stage absolute inset-0 flex flex-col items-center justify-center bg-[#163026]/28"
            >
              <div className="forest-shimmer-wave" aria-hidden="true" />
              <div className="animate-gentle-bob relative z-10 inline-flex items-center gap-2 rounded-[12px] border border-[#DCE2D8] bg-[#FFFFFF]/95 px-4 py-2 text-[#163026]">
                <Leaf className="h-4 w-4 text-[#1F4A3A]" strokeWidth={2} />
                <span className="text-[13px] font-semibold">
                  Identifying wildlife...
                </span>
              </div>
            </div>
          )}

          {/* Queued state */}
          {isQueued && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#163026]/24">
              <div className="rounded-[12px] border border-[#DCE2D8] bg-[#FFFFFF]/95 px-4 py-2">
                <span className="text-[13px] font-medium text-[#485950]">
                  Waiting in queue
                </span>
              </div>
            </div>
          )}
        </button>

        {/* Delete affordance */}
        {!isSorting && !confirmingDelete && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmingDelete(true);
            }}
            aria-label={`Delete ${image.filename}`}
            title="Delete photo"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#DCE2D8] bg-[#FFFFFF]/95 text-[#485950] opacity-100 transition-all duration-150 hover:border-[#EAC8C5] hover:bg-[#FBF1F0] hover:text-[#9B3028] active:scale-[0.94] lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
          </button>
        )}

        {/* Inline confirmation overlay */}
        {confirmingDelete && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-in absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#14211B]/80 p-4 text-center backdrop-blur-[2px]"
          >
            <p className="font-display text-[16px] font-medium text-[#FFFFFF]">
              Remove this photo?
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDelete(image.id)}
                className="rounded-[10px] bg-[#9B3028] px-3.5 py-1.5 text-[12.5px] font-medium text-[#FFFFFF] transition-opacity duration-150 hover:opacity-90 active:scale-[0.96] whitespace-nowrap shrink-0"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-[10px] border border-[#FFFFFF]/35 bg-[#FFFFFF]/10 px-3.5 py-1.5 text-[12.5px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#FFFFFF]/20 active:scale-[0.96] whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col justify-between px-4 py-4">
        <div>
          <button
            type="button"
            onClick={() => onOpen(image)}
            className="block w-full truncate text-left text-[15px] font-semibold tracking-[-0.01em] text-[#14211B] transition-colors duration-150 hover:text-[#1F4A3A]"
            title={image.filename}
          >
            {image.filename}
          </button>

          {/* Clean unboxed category metadata */}
          {image.status === 'sorted' && uniqueCategories.length > 0 && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px]">
              {uniqueCategories.map((cat, idx) => (
                <React.Fragment key={cat}>
                  {idx > 0 && (
                    <span aria-hidden="true" className="text-[#C3CEC0]">
                      ·
                    </span>
                  )}
                  <span
                    style={{ color: CATEGORY_ACCENTS[cat].text }}
                    className="font-semibold"
                  >
                    {CATEGORY_SHORT_LABELS[cat]}
                  </span>
                </React.Fragment>
              ))}
              {primaryDate && (
                <>
                  <span aria-hidden="true" className="text-[#C3CEC0]">
                    ·
                  </span>
                  <span className="text-[#6C7D73] tabular-nums">
                    {formatDisplayDate(primaryDate)}
                  </span>
                </>
              )}
            </div>
          )}

          {image.status === 'sorted' && firstReason && (
            <p className="mt-2 line-clamp-2 text-[12.5px] leading-[1.5] text-[#485950]">
              {firstReason}
            </p>
          )}

          {image.status === 'sorted' && (
            <div className="mt-3 flex items-center justify-between border-t border-[#F0F2EC] pt-2.5">
              <button
                type="button"
                onClick={() => onAsk(image)}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#1F4A3A] transition-colors duration-150 hover:text-[#163026] whitespace-nowrap shrink-0"
              >
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.9} />
                <span>
                  {image.qaHistory && image.qaHistory.length > 0
                    ? `Ask (${image.qaHistory.length})`
                    : 'Ask about photo'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onOpen(image)}
                className="text-[12px] font-medium text-[#6C7D73] transition-colors duration-150 hover:text-[#14211B] whitespace-nowrap shrink-0"
              >
                Details
              </button>
            </div>
          )}

          {isSorting && (
            <p className="mt-1.5 text-[12.5px] text-[#6C7D73]">
              Finding matching animal habitats...
            </p>
          )}

          {isQueued && (
            <p className="mt-1.5 text-[12.5px] text-[#6C7D73]">
              Ready to classify next
            </p>
          )}
        </div>

        {/* Inline error with Retry */}
        {isFailed && (
          <div className="mt-3 rounded-[10px] border border-[#EAC8C5] bg-[#FBF1F0] px-3 py-2.5">
            <div className="flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#9B3028]"
                strokeWidth={1.9}
              />
              <p className="text-[12px] leading-[1.45] text-[#9B3028]">
                {image.error || 'Could not classify this photo.'}
              </p>
            </div>
            <div className="mt-2.5">
              <button
                type="button"
                onClick={() => onRetry(image.id)}
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#163026] px-3 py-1.5 text-[12px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1F4A3A] active:scale-[0.97] whitespace-nowrap shrink-0"
              >
                <RotateCw className="h-3 w-3" strokeWidth={2} />
                <span>Retry</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
