import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Leaf,
  Loader2,
  MessageCircle,
  RotateCw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORY_ACCENTS, CATEGORY_SHORT_LABELS } from '../config';
import { getUniqueCategories } from '../lib/api';
import { formatDisplayDateTime, formatFileSize } from '../lib/validation';
import { LibraryImage } from '../types';

interface ImageDetailModalProps {
  image: LibraryImage | null;
  focusAskInput: boolean;
  onClose: () => void;
  onRetry: (id: string) => void;
  onDelete: (id: string) => void;
  onAskQuestion: (id: string, question: string) => Promise<void>;
}

const STARTER_PROMPTS = [
  'What species or breed is this?',
  'Describe the habitat and mood',
  'How many animals are visible?',
];

export function ImageDetailModal({
  image,
  focusAskInput,
  onClose,
  onRetry,
  onDelete,
  onAskQuestion,
}: ImageDetailModalProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setConfirmingDelete(false);
    setQuestion('');
    setAskError('');
    setAsking(false);
  }, [image?.id]);

  useEffect(() => {
    if (image && focusAskInput) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 160);
      return () => window.clearTimeout(timer);
    }
  }, [image, focusAskInput]);

  useEffect(() => {
    if (!image) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [image, onClose]);

  const qaCount = image?.qaHistory?.length ?? 0;
  useEffect(() => {
    if (qaCount > 0) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [qaCount]);

  if (!image) return null;

  const uniqueCategories = getUniqueCategories(image.classifications);
  const qaHistory = image.qaHistory ?? [];

  const submitQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || asking) return;

    setAsking(true);
    setAskError('');
    setQuestion('');

    try {
      await onAskQuestion(image.id, trimmed);
    } catch (err) {
      setAskError(
        err instanceof Error ? err.message : 'Could not answer right now. Please try again.'
      );
      setQuestion(trimmed);
    } finally {
      setAsking(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitQuestion(question);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-[#0D1E17]/60 backdrop-blur-[3px]"
        onClick={onClose}
      />

      <div className="animate-modal-enter relative z-10 flex max-h-[90vh] w-full max-w-[1020px] flex-col overflow-hidden rounded-[20px] border border-[#DCE2D8] bg-[#FFFFFF] lg:flex-row">
        {/* Media pane */}
        <div className="relative flex min-h-[220px] flex-1 items-center justify-center bg-[#E8EDE4] p-4 sm:p-6 lg:min-h-[540px]">
          <img
            src={image.previewUrl}
            alt={image.filename}
            referrerPolicy="no-referrer"
            className="max-h-[42vh] w-auto max-w-full rounded-[12px] object-contain lg:max-h-[78vh]"
          />

          {image.status === 'sorting' && (
            <div className="forest-shimmer-stage absolute inset-0 flex items-center justify-center bg-[#163026]/28">
              <div className="forest-shimmer-wave" aria-hidden="true" />
              <div className="animate-gentle-bob relative z-10 inline-flex items-center gap-2 rounded-[12px] border border-[#DCE2D8] bg-[#FFFFFF] px-4 py-2.5 text-[#163026]">
                <Leaf className="h-4 w-4 text-[#1F4A3A]" strokeWidth={2} />
                <span className="text-[13.5px] font-semibold">
                  Identifying wildlife...
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Details + Prompt pane */}
        <div className="flex w-full flex-col border-t border-[#DCE2D8] bg-[#FFFFFF] lg:w-[420px] lg:border-l lg:border-t-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-[#E8EDE4] px-6 py-4">
            <div className="min-w-0 flex-1">
              <h2
                id="detail-modal-title"
                className="font-display truncate text-[20px] font-semibold tracking-[-0.015em] text-[#14211B]"
                title={image.filename}
              >
                {image.filename}
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#6C7D73] tabular-nums">
                {formatFileSize(image.size)}
                <span aria-hidden="true" className="mx-1.5 text-[#C3CEC0]">
                  ·
                </span>
                {formatDisplayDateTime(image.uploadedAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close detail view"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[#485950] transition-colors duration-150 hover:bg-[#E8EDE4] hover:text-[#14211B]"
            >
              <X className="h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {image.status === 'sorted' && image.classifications.length > 0 && (
              <div>
                <div className="mb-3.5">
                  <div className="text-[12px] font-medium text-[#6C7D73]">
                    Habitats
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px]">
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
                  </div>
                </div>

                <div className="space-y-3 border-t border-[#E8EDE4] pt-3.5">
                  {image.classifications.map((item, idx) => {
                    const accent = CATEGORY_ACCENTS[item.category];
                    return (
                      <section
                        key={`${item.category}-${idx}`}
                        style={{
                          backgroundColor: accent.bg,
                          borderColor: accent.border,
                        }}
                        className="rounded-[12px] border p-3.5"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <h3
                            style={{ color: accent.text }}
                            className="font-display text-[16px] font-semibold"
                          >
                            {CATEGORY_SHORT_LABELS[item.category]}
                          </h3>
                          {item.checked_by && (
                            <span className="shrink-0 text-[11.5px] text-[#6C7D73]">
                              {item.checked_by}
                            </span>
                          )}
                        </div>

                        {item.objects.length > 0 && (
                          <p className="mt-1.5 text-[13px] font-medium leading-[1.5] text-[#14211B]">
                            {item.objects.join(', ')}
                          </p>
                        )}

                        {item.reason && (
                          <p className="mt-1 text-[12.5px] leading-[1.5] text-[#485950]">
                            {item.reason}
                          </p>
                        )}
                      </section>
                    );
                  })}
                </div>
              </div>
            )}

            {image.status === 'sorting' && (
              <div className="py-4">
                <p className="font-display text-[18px] font-medium text-[#14211B]">
                  Sorting in progress
                </p>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-[#485950]">
                  Quickly matching this photo to its animal habitats.
                </p>
              </div>
            )}

            {image.status === 'queued' && (
              <div className="py-4">
                <p className="font-display text-[18px] font-medium text-[#14211B]">
                  Queued for sorting
                </p>
                <p className="mt-1 text-[13.5px] leading-[1.55] text-[#485950]">
                  This photo will start sorting in a moment.
                </p>
              </div>
            )}

            {image.status === 'failed' && (
              <div className="rounded-[12px] border border-[#EAC8C5] bg-[#FBF1F0] p-4">
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#9B3028]"
                    strokeWidth={1.9}
                  />
                  <div>
                    <p className="text-[13.5px] font-semibold text-[#9B3028]">
                      Unable to classify photo
                    </p>
                    <p className="mt-1 text-[13px] leading-[1.5] text-[#9B3028]">
                      {image.error || 'Classification could not finish.'}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5">
                  <button
                    type="button"
                    onClick={() => onRetry(image.id)}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#163026] px-3.5 py-2 text-[13px] font-medium text-[#FFFFFF] transition-colors duration-150 hover:bg-[#1F4A3A] active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="h-3.5 w-3.5" strokeWidth={1.9} />
                    <span>Retry</span>
                  </button>
                </div>
              </div>
            )}

            {/* Ask your own prompt section */}
            <div className="mt-5 border-t border-[#E8EDE4] pt-5">
              <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[#14211B]">
                <MessageCircle className="h-4 w-4 text-[#1F4A3A]" strokeWidth={1.9} />
                <span>Ask about this photo</span>
              </div>
              <p className="mt-1 text-[12.5px] text-[#6C7D73]">
                Write your own prompt in English or Roman Urdu to ask anything.
              </p>

              {/* Starter prompts when empty */}
              {qaHistory.length === 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {STARTER_PROMPTS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      disabled={asking}
                      onClick={() => void submitQuestion(starter)}
                      className="rounded-[8px] border border-[#DCE2D8] bg-[#F3F5F0] px-2.5 py-1.5 text-left text-[12px] font-medium text-[#163026] transition-colors duration-150 hover:border-[#1F4A3A]/45 hover:bg-[#E9F0EC] disabled:opacity-50"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              )}

              {/* Saved Q&A conversation */}
              {qaHistory.length > 0 && (
                <div className="mt-3.5 space-y-3">
                  {qaHistory.map((entry) => (
                    <div key={entry.id} className="space-y-1.5">
                      <div className="ml-6 rounded-[10px] bg-[#163026] px-3 py-2 text-[12.5px] leading-[1.45] text-[#FFFFFF]">
                        {entry.question}
                      </div>
                      <div className="mr-4 rounded-[10px] border border-[#DCE2D8] bg-[#F3F5F0] px-3 py-2.5 text-[13px] leading-[1.55] text-[#14211B]">
                        {entry.answer}
                      </div>
                    </div>
                  ))}
                  {asking && (
                    <div className="mr-4 flex items-center gap-2 rounded-[10px] border border-[#DCE2D8] bg-[#F3F5F0] px-3 py-2.5 text-[12.5px] text-[#485950]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1F4A3A]" />
                      <span>Thinking...</span>
                    </div>
                  )}
                  <div ref={threadEndRef} />
                </div>
              )}

              {qaHistory.length === 0 && asking && (
                <div className="mt-3 flex items-center gap-2 rounded-[10px] border border-[#DCE2D8] bg-[#F3F5F0] px-3 py-2.5 text-[12.5px] text-[#485950]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1F4A3A]" />
                  <span>Thinking...</span>
                </div>
              )}

              {askError && (
                <p className="mt-2.5 text-[12.5px] text-[#9B3028]">{askError}</p>
              )}
            </div>
          </div>

          {/* Prompt input bar */}
          <form
            onSubmit={handleFormSubmit}
            className="border-t border-[#E8EDE4] bg-[#F9FAF7] px-5 py-3.5"
          >
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={question}
                onChange={(e) => {
                  setQuestion(e.target.value);
                  if (askError) setAskError('');
                }}
                placeholder="Ask anything about this photo..."
                maxLength={800}
                disabled={asking}
                className="min-w-0 flex-1 rounded-[10px] border border-[#DCE2D8] bg-[#FFFFFF] px-3.5 py-2 text-[13.5px] text-[#14211B] placeholder:text-[#6C7D73] transition-colors duration-150 focus:border-[#1F4A3A] focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                aria-label="Send prompt"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#163026] text-[#F2D086] transition-all duration-150 hover:bg-[#1F4A3A] active:scale-[0.95] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {asking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" strokeWidth={1.9} />
                )}
              </button>
            </div>
          </form>

          {/* Footer actions */}
          <div className="flex items-center justify-between gap-3 border-t border-[#E8EDE4] px-5 py-3">
            {!confirmingDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#DCE2D8] bg-[#FFFFFF] px-3 py-1.5 text-[12.5px] font-medium text-[#9B3028] transition-colors duration-150 hover:border-[#EAC8C5] hover:bg-[#FBF1F0] active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.85} />
                  <span>Delete</span>
                </button>

                {image.status === 'sorted' && (
                  <button
                    type="button"
                    onClick={() => onRetry(image.id)}
                    className="inline-flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[12.5px] font-medium text-[#485950] transition-colors duration-150 hover:bg-[#E8EDE4] hover:text-[#14211B] active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <RotateCw className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Re-sort</span>
                  </button>
                )}
              </>
            ) : (
              <div className="flex w-full items-center justify-between gap-3">
                <span className="text-[12.5px] font-medium text-[#14211B]">
                  Delete this photo?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded-[8px] border border-[#DCE2D8] bg-[#FFFFFF] px-2.5 py-1 text-[12.5px] font-medium text-[#485950] transition-colors duration-150 hover:bg-[#E8EDE4] whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(image.id);
                      onClose();
                    }}
                    className="rounded-[8px] bg-[#9B3028] px-2.5 py-1 text-[12.5px] font-medium text-[#FFFFFF] transition-opacity duration-150 hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
